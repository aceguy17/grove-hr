import { readFileSync } from 'node:fs'
import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { randomUUID as uuid } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { database, hash, matches, check, digest, token } from './db.mjs'
import { integrations } from './providers.mjs'

const day = 86400000
const text = (s, max = 100) => {
  check(
    typeof s === 'string' && s.trim().length > 0 && s.trim().length <= max,
    'Check required fields and lengths.',
  )
  return s.trim()
}
function address(value) {
  const email = text(value, 254).toLowerCase()
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid email.')
  return email
}
function password(value) {
  check(
    typeof value === 'string' && value.length >= 12 && value.length <= 256,
    'Use a password of 12–256 characters.',
  )
  return value
}
export function createApp({ path, origin, env = process.env, providers = {} }) {
  check(new URL(origin).origin === origin, 'Invalid origin')
  const app = express(),
    db = database(path)
  app.locals.db = db
  const secure = origin.startsWith('https:'),
    cookie = secure ? '__Host-grove' : 'grove'
  const options = { httpOnly: true, sameSite: 'lax', secure, path: '/' }
  const services = integrations({ env, db, origin, ...providers })
  app.use(
    helmet({
      strictTransportSecurity: secure ? undefined : false,
      contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': secure ? [] : null } },
    }),
  )
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), services.webhook)
  app.use(
    '/api',
    (req, res, next) => {
      if (req.method !== 'GET')
        check(req.get('origin') === origin && req.is('application/json'), 'Invalid request origin', 403)
      next()
    },
    express.json({ limit: '24kb' }),
  )
  const limited = rateLimit({
    limit: 25,
    windowMs: 900000,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many attempts. Try again later.' },
  })
  function session(res, id) {
    const value = token()
    db.run('DELETE FROM sessions WHERE expires<=?', Date.now())
    db.run(
      'INSERT INTO sessions(hash,person,expires) VALUES(?,?,?)',
      digest(value),
      id,
      Date.now() + day / 2,
    )
    res.cookie(cookie, value, { ...options, maxAge: day / 2 }).json({ ok: true, id })
  }
  app.post('/api/signup', limited, async ({ body: b }, res) => {
    const name = text(b.name),
      email = address(b.email),
      company = text(b.company)
    const slug = text(b.slug, 48).toLowerCase()
    check(
      /^[a-z][a-z0-9-]{2,47}$/.test(slug),
      'Use a workspace ID of 3–48 letters, numbers or hyphens starting with a letter.',
    )
    const encoded = await hash(password(b.password)),
      id = uuid(),
      org = uuid()
    db.transaction(() => {
      db.run(
        'INSERT INTO companies(id,name,slug,trial_end) VALUES(?,?,?,?)',
        org,
        company,
        slug,
        Date.now() + 14 * day,
      )
      db.run(
        "INSERT INTO people(id,org,name,email,job,role,password) VALUES(?,?,?,?,'Administrator','Owner',?)",
        id,
        org,
        name,
        email,
        encoded,
      )
      db.log(org, name, 'Created workspace')
    })
    session(res, id)
  })
  app.post('/api/login', limited, async ({ body: b }, res) => {
    const row = db.one(
      'SELECT p.id,password FROM people p JOIN companies c ON p.org=c.id WHERE slug=? AND email=?',
      text(b.slug).toLowerCase(),
      address(b.email),
    )
    const ok = await matches(password(b.password), row?.password || 'dummy:' + '00'.repeat(64))
    check(ok && row?.password, 'Check workspace, email and password.', 401)
    check(
      db.one('SELECT id FROM people WHERE id=? AND password=?', row.id, row.password),
      'Account changed. Sign in again.',
      401,
    )
    session(res, row.id)
  })
  app.post('/api/accept', limited, async ({ body: b }, res) => {
    const encoded = await hash(password(b.password))
    const id = db.transaction(() => {
      const invite = db.one(
        'DELETE FROM invites WHERE hash=? AND expires>? RETURNING person',
        digest(text(b.token)),
        Date.now(),
      )
      check(invite, 'Invitation has expired or was already used.', 410)
      const p = db.one(
        'UPDATE people SET password=? WHERE id=? AND password IS NULL RETURNING org,name',
        encoded,
        invite.person,
      )
      check(p, 'Account already active.', 409)
      db.log(p.org, p.name, 'Accepted invitation')
      return invite.person
    })
    session(res, id)
  })
  app.use('/api', (req, res, next) => {
    req.sid = digest(
      (req.get('cookie') || '')
        .split(/;\s*/)
        .find((s) => s.startsWith(cookie + '='))
        ?.slice(cookie.length + 1) || '',
    )
    const p = db.one(
      'SELECT p.id,p.org,p.role,p.name,p.email FROM people p JOIN sessions s ON s.person=p.id WHERE s.hash=? AND s.expires>?',
      req.sid,
      Date.now(),
    )
    check(p, 'Please sign in.', 401)
    if (req.method !== 'GET')
      check(
        req.get('x-grove-user') === p.id,
        'Session changed. Refresh the workspace before continuing.',
        409,
      )
    req.user = p
    req.company = db.one('SELECT * FROM companies WHERE id=?', p.org)
    req.admin = ['Owner', 'HR'].includes(p.role)
    req.owner = p.role === 'Owner'
    req.payroll = req.owner || p.role === 'Payroll'
    req.canReview = req.admin || p.role === 'Manager'
    req.active =
      ['active', 'trialing'].includes(req.company.status) ||
      (req.company.status === 'trial' && req.company.trial_end > Date.now())
    next()
  })
  app.post('/api/logout', (req, res) => {
    db.run('DELETE FROM sessions WHERE hash=?', req.sid)
    res.clearCookie(cookie, options).json({ ok: true })
  })
  app.get('/api/workspace', (req, res) => {
    const { company: c, user: p, admin, owner, payroll, canReview, active } = req
    const directory = admin || payroll
    const people = db.all(
      'SELECT id,name,job,role,email,password IS NOT NULL AS joined,external IS NOT NULL AS imported FROM people WHERE org=?' +
        (directory ? '' : ' AND id=?') +
        ' ORDER BY name',
      p.org,
      ...(directory ? [] : [p.id]),
    )
    const requests = db.all(
      'SELECT r.*,p.name FROM requests r JOIN people p ON p.org=r.org AND p.id=r.person WHERE r.org=?' +
        (canReview ? '' : ' AND person=?') +
        ' ORDER BY r.rowid DESC',
      p.org,
      ...(canReview ? [] : [p.id]),
    )
    res.json({
      user: p,
      company: {
        name: c.name,
        slug: c.slug,
        trialEnd: c.trial_end,
        status: c.status,
        plan: c.plan,
        seats: c.seats,
      },
      admin,
      owner,
      payroll,
      canReview,
      active,
      people,
      requests,
      audit: owner
        ? db.all('SELECT actor,action,at FROM audit WHERE org=? ORDER BY id DESC LIMIT 100', p.org)
        : [],
      billing: owner && services.billing,
      portal: owner && !!c.customer,
      xero: payroll ? { enabled: services.xero, name: c.xero_name, synced: c.synced } : null,
    })
  })
  app.use('/api/billing', services.billingRouter)
  app.use('/api', (req, res, next) => {
    check(
      req.active || req.method === 'GET' || ['/revoke', '/xero/disconnect'].includes(req.path),
      'Workspace is read-only. Review billing.',
      403,
    )
    next()
  })
  app.use('/api/xero', services.xeroRouter)
  app.post('/api/people', (req, res) => {
    const { user: p, body: b, company: c } = req
    check(req.admin, 'HR access required', 403)
    check(
      ['Employee', 'Manager', 'HR', 'Payroll'].includes(b.role) && (req.owner || b.role === 'Employee'),
      'Only the owner can assign elevated access.',
      403,
    )
    check(
      !c.seats || db.one('SELECT count(*) n FROM people WHERE org=?', p.org).n < c.seats,
      'No free seats.',
      409,
    )
    const id = uuid(),
      name = text(b.name)
    db.run(
      'INSERT INTO people(id,org,name,email,role,job) VALUES(?,?,?,?,?,?)',
      id,
      p.org,
      name,
      address(b.email),
      b.role,
      text(b.job),
    )
    db.log(p.org, p.name, 'Added ' + name)
    res.json({ id })
  })
  app.post('/api/invite', (req, res) => {
    const { user: p } = req
    const row = db.one(
      'SELECT * FROM people WHERE id=? AND org=? AND password IS NULL',
      text(req.body.id),
      p.org,
    )
    check(row && req.admin && (req.owner || row.role === 'Employee'), 'Invitation unavailable.', 403)
    check(row.email, 'An email address is required to invite this employee.')
    const value = token()
    db.run('INSERT OR REPLACE INTO invites VALUES(?,?,?)', digest(value), row.id, Date.now() + day)
    db.log(p.org, p.name, 'Generated invitation for ' + row.name)
    res.json({ url: origin + '/#invite=' + value })
  })
  app.post('/api/revoke', (req, res) => {
    const p = req.user
    check(req.owner, 'Only the owner can revoke access.', 403)
    db.transaction(() => {
      const row = db.one(
        "UPDATE people SET password=NULL WHERE id=? AND org=? AND role!='Owner' RETURNING id,name",
        text(req.body.id),
        p.org,
      )
      check(row, 'Account unavailable.', 404)
      db.run('DELETE FROM sessions WHERE person=?', row.id)
      db.run('DELETE FROM invites WHERE person=?', row.id)
      db.log(p.org, p.name, 'Revoked access and cancelled invitations for ' + row.name)
    })
    res.json({ ok: true })
  })
  app.post('/api/leave', (req, res) => {
    const {
      user: p,
      body: { start, end, kind },
    } = req
    for (const d of [start, end])
      check(
        /^\d{4}-\d{2}-\d{2}$/.test(d) &&
          Number.isFinite(Date.parse(d)) &&
          new Date(d).toISOString().slice(0, 10) === d,
        'Invalid date.',
      )
    check(
      start <= end && ['Annual', 'Personal', 'Unpaid'].includes(kind),
      'Check dates and leave category.',
    )
    check(
      !db.one(
        "SELECT id FROM requests WHERE org=? AND person=? AND status!='Declined' AND start<=? AND end>=?",
        p.org,
        p.id,
        end,
        start,
      ),
      'Leave dates overlap.',
      409,
    )
    db.run(
      'INSERT INTO requests(id,org,person,start,end,kind) VALUES(?,?,?,?,?,?)',
      uuid(),
      p.org,
      p.id,
      start,
      end,
      kind,
    )
    db.log(p.org, p.name, 'Requested leave')
    res.json({ ok: true })
  })
  app.post('/api/decision', (req, res) => {
    const {
      user: p,
      body: { status, id },
    } = req
    check(req.canReview, 'Reviewer access required.', 403)
    check(['Approved', 'Declined'].includes(status))
    check(
      db.run(
        "UPDATE requests SET status=? WHERE org=? AND id=? AND person!=? AND status='Pending'",
        status,
        p.org,
        text(id),
        p.id,
      ).changes,
      'No eligible pending request.',
      409,
    )
    db.log(p.org, p.name, status + ' leave ' + id)
    res.json({ ok: true })
  })
  app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown endpoint' }))
  const folder = (path) => fileURLToPath(new URL(path, import.meta.url))
  app.use('/demo', (_req, res) => res.redirect('https://aceguy17.github.io/grove-hr/'))
  // Keep trial links local to the server build. The public Pages demo has no API.
  app.get(
    ['/site/', '/site/index.html', '/site/pricing.html', '/site/features.html', '/site/demo.html'],
    (req, res) => {
      if (req.path === '/site') return res.redirect('/site/')
      const filename = req.path.endsWith('/') ? 'index.html' : req.path.split('/').at(-1)
      const html = readFileSync(folder('../../site/' + filename), 'utf8')
        .replaceAll('href="../"', 'href="/demo"')
        .replace(
          'href="/demo">Try the live demo</a><a class="btn btn-primary btn-sm" href="demo.html">Book a demo</a>',
          'href="/?login">Sign in</a><a class="btn btn-primary btn-sm" href="/">Start free trial</a>',
        )
        .replace(/<script>[^<]*<\/script>/g, '')
      res.type('html').send(html)
    },
  )
  app.use('/site', express.static(folder('../../site')))
  app.use(express.static(folder('../dist-workspace')))
  app.use((err, req, res, _next) => {
    if (err.publicStatus) return res.status(err.publicStatus).json({ error: err.message })
    if (err.errcode === 2067)
      return res.status(409).json({ error: 'Workspace ID, email or connection already in use.' })
    if (err.status === 400 || err.status === 413)
      return res.status(err.status).json({ error: 'Invalid request body.' })
    console.error('Request failed', req.path, err.code || err.name)
    res
      .status(500)
      .json({ error: 'Could not complete the request. Check the server and provider settings.' })
  })
  return app
}
