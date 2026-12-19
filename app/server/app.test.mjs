import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import Stripe from 'stripe'
import { createApp } from './app.mjs'

const origin = 'http://localhost:4177'
const password = 'Sample password for tests'
const owner = { name: 'Admin', company: 'Lake', email: 'owner@example.com', slug: 'lake', password }
async function setup(t, providers = {}, env = {}) {
  const app = createApp({ path: ':memory:', origin, providers, env })
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
    app.locals.db.close()
  })
  function client() {
    let cookie = '',
      user = ''
    return async (path, body, status = 200, headers = {}) => {
      const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
        method: body ? 'POST' : 'GET',
        redirect: 'manual',
        headers: {
          origin,
          cookie,
          'x-grove-user': user,
          'content-type': 'application/json',
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
      })
      const data = response.status === 302 ? response.headers.get('location') : await response.json()
      assert.equal(response.status, status, path + ' ' + JSON.stringify(data))
      if (response.headers.has('set-cookie')) {
        cookie = response.headers.get('set-cookie').split(';')[0]
        user = data.id || ''
      }
      return data
    }
  }
  return { client, db: app.locals.db }
}
test('Authentication, role checks, invitation lifecycle, isolation and approvals', async (t) => {
  const { client } = await setup(t)
  const a = client(),
    b = client(),
    employee = client()
  await a('workspace', null, 401)
  await a('signup', owner)
  await b('signup', { ...owner, slug: 'pine' })
  await a('signup', owner, 409)
  await a('people', {}, 409, { 'x-grove-user': 'wrong' })
  await a('people', {}, 403, { origin: 'https://wrong.example' })
  const { id } = await a('people', {
    name: 'Amy',
    job: 'Nurse',
    role: 'Employee',
    email: 'amy@example.com',
  })
  await b('invite', { id }, 403)
  const { url } = await a('invite', { id })
  const invite = { token: url.split('=')[1], password }
  await employee('accept', invite)
  await employee('accept', invite, 410)
  assert.equal((await employee('workspace')).people.length, 1)
  await employee('people', {}, 403)
  await employee('billing/checkout', {}, 403)
  await employee('xero/connect', {}, 403)
  const request = { start: '2027-01-01', end: '2027-01-02', kind: 'Annual' }
  await employee('leave', request)
  await employee('leave', request, 409)
  const decision = { id: (await a('workspace')).requests[0].id, status: 'Approved' }
  await employee('decision', decision, 403)
  await b('decision', decision, 409)
  assert.equal((await b('workspace')).requests.length, 0)
  await a('decision', decision)
  await a('decision', decision, 409)
  assert.equal((await employee('workspace')).requests[0].status, 'Approved')
  await b('revoke', { id }, 404)
  await a('revoke', { id })
  await employee('workspace', null, 401)
  await employee('login', { slug: 'lake', email: 'amy@example.com', password }, 401)
  await a('logout', {})
  await a('workspace', null, 401)
  await a('login', { ...owner, password: 'incorrect password' }, 401)
  await a('login', owner)
  await a('billing/checkout', {}, 503)
  await a('xero/connect', {}, 503)
})
test('Stripe test checkout pricing, signature checks, deduplication, cancellation', async (t) => {
  const stripeClient = new Stripe('sk_test_mock')
  const env = { STRIPE_SECRET_KEY: 'sk_test_mock', STRIPE_WEBHOOK_SECRET: 'whsec_test' }
  let subscription
  stripeClient.customers.create = async () => ({ id: 'cus_1' })
  stripeClient.checkout.sessions.list = async () => ({ data: [] })
  stripeClient.checkout.sessions.create = async (params) => {
    assert.equal(params.line_items[0].price_data.unit_amount, 13464)
    subscription = {
      customer: 'cus_1',
      metadata: params.subscription_data.metadata,
      status: 'active',
      items: { data: [{ quantity: 20 }] },
    }
    return { url: 'https://checkout.stripe.com/test' }
  }
  stripeClient.subscriptions.retrieve = async () => subscription
  const { client } = await setup(t, { stripeClient }, env)
  const a = client()
  await a('signup', owner)
  await a('billing/checkout', { plan: 'Workforce', seats: 20, annual: true })
  const event = {
    id: 'evt_test',
    type: 'customer.subscription.created',
    livemode: false,
    data: { object: { id: 'sub_1' } },
  }
  const send = () =>
    a('stripe/webhook', event, 200, {
      'stripe-signature': stripeClient.webhooks.generateTestHeaderString({
        payload: JSON.stringify(event),
        secret: env.STRIPE_WEBHOOK_SECRET,
      }),
    })
  await a('stripe/webhook', event, 400)
  await send()
  await send()
  const w = await a('workspace')
  assert.equal(w.company.seats, 20)
  assert.equal(w.audit.filter((x) => x.actor === 'Stripe').length, 1)
  subscription.status = 'canceled'
  event.id = 'evt_end'
  event.type = 'customer.subscription.deleted'
  await send()
  await a('leave', {}, 403)
})
test('Xero session binding, encryption, import and token rotation', async (t) => {
  let refreshes = 0
  const request = async (url, opt) => {
    if (url.endsWith('/token')) {
      if (opt.body.has('refresh_token')) refreshes++
      return Response.json({
        access_token: 'private-access',
        refresh_token: 'private-refresh',
        expires_in: 1,
      })
    }
    if (url.endsWith('/connections'))
      return Response.json([{ tenantId: 'tenant-1', tenantName: 'Lake AU', tenantType: 'ORGANISATION' }])
    assert.equal(opt.headers['xero-tenant-id'], 'tenant-1')
    assert.match(url, /payroll.xro\/1.0\/Employees/)
    return Response.json({
      Employees: [
        { EmployeeID: '1', FirstName: 'Amelia', Email: 'amy@example.com' },
        { EmployeeID: '2', FirstName: 'Duplicate', Email: owner.email },
      ],
    })
  }
  const { client, db } = await setup(
    t,
    { request },
    { XERO_CLIENT_ID: 'test', XERO_CLIENT_SECRET: 'test', GROVE_TOKEN_KEY: 'ef'.repeat(32) },
  )
  const a = client(),
    b = client()
  await a('signup', owner)
  await b('signup', { ...owner, slug: 'other' })
  const url = new URL((await a('xero/connect', {})).url)
  const callback = 'xero/callback?code=abc&state=' + url.searchParams.get('state')
  await b(callback, null, 400)
  await a(callback, null, 302)
  await a(callback, null, 400)
  assert.ok(
    !db.one("SELECT credentials FROM companies WHERE slug='lake'").credentials.includes('private'),
  )
  await a('xero/select', { id: 'tenant-2' }, 400)
  await a('xero/select', { id: 'tenant-1' })
  assert.deepEqual(await a('xero/import', {}), { added: 1, updated: 0, skipped: 1 })
  assert.deepEqual(await a('xero/import', {}), { added: 0, updated: 1, skipped: 1 })
  assert.equal(refreshes, 2)
  assert.equal((await b('workspace')).people.length, 1)
  assert.equal((await a('workspace')).people.find((x) => x.role === 'Owner').name, 'Admin')
  await a('xero/disconnect', {})
  await a('xero/import', {}, 400)
})
