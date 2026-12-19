import { Router } from 'express'
import Stripe from 'stripe'
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto'
import { check, digest, token } from './db.mjs'

const prices = { Core: 600, Workforce: 1200, Complete: 1800 }
const tokenUrl = 'https://identity.xero.com/connect/token'
const api = 'https://api.xero.com'
export function integrations({ env, db, origin, request = fetch, stripeClient }) {
  const billingRouter = Router(),
    xeroRouter = Router()
  const billing = !!(env.STRIPE_SECRET_KEY?.startsWith('sk_test_') && env.STRIPE_WEBHOOK_SECRET)
  const stripe = stripeClient || (billing ? new Stripe(env.STRIPE_SECRET_KEY, { timeout: 15000 }) : null)
  const xero = !!(
    env.XERO_CLIENT_ID &&
    env.XERO_CLIENT_SECRET &&
    /^[0-9a-f]{64}$/i.test(env.GROVE_TOKEN_KEY)
  )
  const callback = origin + '/api/xero/callback'
  const locks = new Set()
  async function exclusive(key, fn) {
    check(!locks.has(key), 'A request is already running.', 409)
    locks.add(key)
    try {
      return await fn()
    } finally {
      locks.delete(key)
    }
  }
  billingRouter.use((req, res, next) => {
    check(req.owner, 'Owner access required.', 403)
    check(billing, 'Stripe test credentials required.', 503)
    next()
  })
  billingRouter.post('/checkout', async (req, res) => {
    const {
      company: c,
      body: { plan, seats, annual },
      user: p,
    } = req
    check(
      Object.hasOwn(prices, plan) &&
        typeof annual === 'boolean' &&
        Number.isInteger(seats) &&
        seats <= 5000 &&
        seats >= db.one('SELECT count(*) n FROM people WHERE org=?', c.id).n,
      'Choose a plan and enough seats for everyone.',
    )
    check(
      !c.subscription || ['canceled', 'incomplete_expired'].includes(c.status),
      'Use the billing portal to manage your subscription.',
      409,
    )
    await exclusive('checkout' + c.id, async () => {
      let customer = c.customer
      if (!customer) {
        const created = await stripe.customers.create(
          { name: c.name, email: p.email, metadata: { workspace: c.id } },
          { idempotencyKey: 'org-' + c.id },
        )
        customer = created.id
        db.run('UPDATE companies SET customer=? WHERE id=?', customer, c.id)
      }
      const open = await stripe.checkout.sessions.list({ customer, status: 'open', limit: 1 })
      check(!open.data.length, 'An open checkout already exists. Resume it from Billing.', 409)
      const net = prices[plan] * (annual ? 12 * 0.85 : 1)
      const checkout = await stripe.checkout.sessions.create(
        {
          customer,
          mode: 'subscription',
          client_reference_id: c.id,
          subscription_data: { metadata: { workspace: c.id, plan } },
          line_items: [
            {
              quantity: seats,
              price_data: {
                currency: 'aud',
                unit_amount: Math.round(net * 1.1),
                recurring: { interval: annual ? 'year' : 'month' },
                product_data: { name: 'Grove ' + plan + ' seat (includes 10% GST)' },
              },
            },
          ],
          success_url: origin + '/?billing=returned',
          cancel_url: origin + '/?billing=cancelled',
        },
        { idempotencyKey: [c.id, plan, seats, annual, Math.floor(Date.now() / 60000)].join('-') },
      )
      db.log(c.id, p.name, 'Opened Stripe test checkout')
      res.json({ url: checkout.url })
    })
  })
  billingRouter.post('/resume', async ({ company: c }, res) => {
    check(c.customer, 'No checkout yet.')
    const sessions = await stripe.checkout.sessions.list({
      customer: c.customer,
      status: 'open',
      limit: 1,
    })
    check(sessions.data.length, 'No open checkout.')
    res.json({ url: sessions.data[0].url })
  })
  billingRouter.post('/portal', async ({ company: c }, res) => {
    check(c.customer, 'No Stripe customer.')
    const portal = await stripe.billingPortal.sessions.create({
      customer: c.customer,
      return_url: origin + '/?billing=returned',
    })
    res.json({ url: portal.url })
  })
  async function webhook(req, res) {
    check(billing, 'Stripe disabled', 503)
    let event
    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        req.get('stripe-signature'),
        env.STRIPE_WEBHOOK_SECRET,
      )
    } catch {
      check(false, 'Invalid signature.')
    }
    check(!event.livemode, 'Test mode only.')
    if (
      [
        'customer.subscription.created',
        'customer.subscription.updated',
        'customer.subscription.deleted',
      ].includes(event.type)
    ) {
      const id = event.data.object.id
      await exclusive('stripe' + id, async () => {
        if (db.one('SELECT id FROM events WHERE id=?', event.id)) return
        const s = await stripe.subscriptions.retrieve(id)
        const c = db.one(
          'SELECT * FROM companies WHERE customer=? AND id=?',
          s.customer,
          s.metadata.workspace || '',
        )
        if (!c || !Object.hasOwn(prices, s.metadata.plan)) return
        if (
          c.subscription &&
          c.subscription !== id &&
          (!['canceled', 'incomplete_expired'].includes(c.status) || s.status === 'canceled')
        )
          return
        db.transaction(() => {
          db.run(
            'UPDATE companies SET plan=?,subscription=?,seats=?,status=? WHERE id=?',
            s.metadata.plan,
            id,
            s.items.data[0].quantity,
            s.status,
            c.id,
          )
          db.run('INSERT INTO events VALUES(?)', event.id)
          db.log(c.id, 'Stripe', 'Subscription ' + s.status)
        })
      })
    }
    res.json({ received: true })
  }

  function encrypt(org, value) {
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', Buffer.from(env.GROVE_TOKEN_KEY, 'hex'), iv)
    cipher.setAAD(Buffer.from(org))
    const body = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()])
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64')
  }
  function decrypt(c) {
    const data = Buffer.from(c.credentials, 'base64')
    const cipher = createDecipheriv(
      'aes-256-gcm',
      Buffer.from(env.GROVE_TOKEN_KEY, 'hex'),
      data.subarray(0, 12),
    )
    cipher.setAAD(Buffer.from(c.id))
    cipher.setAuthTag(data.subarray(12, 28))
    return JSON.parse(Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString())
  }
  async function json(url, options) {
    const response = await request(url, { ...options, signal: AbortSignal.timeout(15000) })
    check(response.ok, 'Xero request failed. Check authorisation and Payroll AU access.', 502)
    return response.json()
  }
  async function exchange(params) {
    const result = await json(tokenUrl, {
      method: 'POST',
      headers: {
        Authorization:
          'Basic ' + Buffer.from(env.XERO_CLIENT_ID + ':' + env.XERO_CLIENT_SECRET).toString('base64'),
      },
      body: new URLSearchParams(params),
    })
    check(result.access_token && result.refresh_token, 'Xero did not grant offline access.', 502)
    return {
      access: result.access_token,
      refresh: result.refresh_token,
      expires: Date.now() + result.expires_in * 1000,
    }
  }
  xeroRouter.use((req, res, next) => {
    check(req.payroll, 'Payroll access required.', 403)
    check(xero, 'Xero credentials required.', 503)
    next()
  })
  xeroRouter.post('/connect', (req, res) => {
    check(!req.company.credentials, 'Remove the existing connection first.', 409)
    const state = token()
    db.run(
      'UPDATE sessions SET oauth=?,deadline=? WHERE hash=?',
      digest(state),
      Date.now() + 600000,
      req.sid,
    )
    const params = new URLSearchParams({
      state,
      client_id: env.XERO_CLIENT_ID,
      redirect_uri: callback,
      response_type: 'code',
      scope: 'offline_access payroll.employees.read',
    })
    res.json({ url: 'https://login.xero.com/identity/connect/authorize?' + params })
  })
  xeroRouter.get('/callback', async (req, res) => {
    const { state, code } = req.query,
      c = req.company
    check(
      typeof state === 'string' &&
        db.run(
          'UPDATE sessions SET oauth=NULL WHERE hash=? AND oauth=? AND deadline>?',
          req.sid,
          digest(state),
          Date.now(),
        ).changes,
      'Expired or invalid connection request.',
    )
    if (typeof code !== 'string') return res.redirect('/?xero=cancelled')
    const credentials = await exchange({
      grant_type: 'authorization_code',
      redirect_uri: callback,
      code,
    })
    const connections = await json(api + '/connections', {
      headers: { Authorization: 'Bearer ' + credentials.access },
    })
    const choices = connections
      .filter((x) => x.tenantType === 'ORGANISATION')
      .map((x) => ({ id: x.tenantId, name: x.tenantName }))
    check(choices.length, 'No organisations available.')
    check(
      db.run(
        'UPDATE companies SET credentials=? WHERE id=? AND credentials IS NULL',
        encrypt(c.id, { ...credentials, choices }),
        c.id,
      ).changes,
      'Already connected.',
      409,
    )
    res.redirect('/?xero=select')
  })
  xeroRouter.post('/organisations', ({ company: c }, res) => {
    res.json({ choices: c.credentials ? decrypt(c).choices || [] : [] })
  })
  xeroRouter.post('/select', ({ company: c, body, user }, res) => {
    check(c.credentials && !c.xero_id)
    const auth = decrypt(c),
      choice = auth.choices.find((x) => x.id === body.id)
    check(choice, 'Select an authorised organisation.')
    delete auth.choices
    db.run(
      'UPDATE companies SET xero_id=?,xero_name=?,credentials=? WHERE id=?',
      choice.id,
      choice.name,
      encrypt(c.id, auth),
      c.id,
    )
    db.log(c.id, user.name, 'Connected Xero organisation ' + choice.name)
    res.json({ ok: true })
  })
  xeroRouter.post('/disconnect', ({ company: c, user }, res) => {
    check(!locks.has(c.id), 'Wait for the import to finish.', 409)
    db.run(
      'UPDATE companies SET credentials=NULL,xero_id=NULL,xero_name=NULL,synced=NULL WHERE id=?',
      c.id,
    )
    db.log(c.id, user.name, 'Removed local Xero connection')
    res.json({ ok: true })
  })
  xeroRouter.post('/import', async ({ company: c, user }, res) => {
    check(c.xero_id, 'Select an organisation first.')
    await exclusive(c.id, async () => {
      let auth = decrypt(c)
      if (auth.expires < Date.now() + 90000) {
        auth = await exchange({ grant_type: 'refresh_token', refresh_token: auth.refresh })
        db.run('UPDATE companies SET credentials=? WHERE id=?', encrypt(c.id, auth), c.id)
      }
      const records = []
      for (let page = 1; page <= 51; page++) {
        const data = await json(
          api +
            '/payroll.xro/1.0/Employees?' +
            new URLSearchParams({ page: String(page), where: 'Status=="ACTIVE"' }),
          {
            headers: {
              Authorization: 'Bearer ' + auth.access,
              'xero-tenant-id': c.xero_id,
              Accept: 'application/json',
            },
          },
        )
        check(Array.isArray(data.Employees), 'Unexpected Xero format.', 502)
        records.push(...data.Employees)
        check(records.length <= 5000, 'Too many employees for this import.')
        if (data.Employees.length < 100) break
      }
      let added = 0,
        updated = 0,
        skipped = 0
      db.transaction(() => {
        for (const r of records) {
          const name = [r.FirstName, r.LastName].filter(Boolean).join(' ').trim()
          const email = r.Email?.trim().toLowerCase() || null
          if (!r.EmployeeID || !name || r.Status === 'TERMINATED') {
            skipped++
            continue
          }
          const key = c.xero_id + ':' + r.EmployeeID
          const existing = db.one('SELECT id FROM people WHERE org=? AND external=?', c.id, key)
          if (existing) {
            db.run('UPDATE people SET name=? WHERE org=? AND id=?', name, c.id, existing.id)
            updated++
            continue
          }
          if (!email || db.one('SELECT id FROM people WHERE org=? AND email=?', c.id, email)) {
            skipped++
            continue
          }
          db.run(
            "INSERT INTO people(id,org,name,email,job,external) VALUES(?,?,?,?,'Payroll employee',?)",
            randomUUID(),
            c.id,
            name,
            email,
            key,
          )
          added++
        }
        const current = db.one('SELECT seats FROM companies WHERE id=?', c.id)
        check(
          !current.seats || db.one('SELECT count(*) n FROM people WHERE org=?', c.id).n <= current.seats,
          'Insufficient seats. Import rolled back.',
          409,
        )
        db.run('UPDATE companies SET synced=? WHERE id=?', Date.now(), c.id)
        db.log(
          c.id,
          user.name,
          'Xero import: ' + added + ' added, ' + updated + ' updated, ' + skipped + ' skipped',
        )
      })
      res.json({ added, updated, skipped })
    })
  })
  return { billingRouter, xeroRouter, webhook, billing, xero }
}
