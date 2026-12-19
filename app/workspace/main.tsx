import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react'
import './workspace.css'

type Person = {
  id: string
  name: string
  job: string
  role: string
  email: string
  joined: boolean
  imported: boolean
}
type Workspace = {
  user: Person
  company: { slug: string; name: string; plan: string; status: string; trialEnd: number; seats: number }
  admin: boolean
  owner: boolean
  payroll: boolean
  canReview: boolean
  active: boolean
  billing: boolean
  portal: boolean
  people: Person[]
  requests: {
    id: string
    name: string
    person: string
    kind: string
    start: string
    end: string
    status: string
  }[]
  xero: { enabled: boolean; name: string; synced: number } | null
  audit: { actor: string; at: number; action: string }[]
}
type Choice = { name: string; id: string }
const params = new URLSearchParams(location.search)
const invite = new URLSearchParams(location.hash.slice(1)).get('invite')
const date = (value: number | string) =>
  new Date(value).toLocaleDateString('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Australia/Sydney',
  })
const cash = (amount: number) => amount.toLocaleString('en-AU', { style: 'currency', currency: 'AUD' })
const form = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget))
}
let sessionUser = ''
async function api(path: string, data?: object) {
  const response = await fetch(
    '/api/' + path,
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Grove-User': sessionUser },
          body: JSON.stringify(data),
        }
      : {},
  )
  if (response.status === 401 && path === 'workspace') return null
  const result = await response.json()
  if (!response.ok) throw Error(result.error || 'Request failed')
  return result
}
function Brand() {
  return (
    <div className="brand">
      <svg width="36" height="36" viewBox="0 0 34 34">
        <path fill="currentColor" d="M2 24Q2 5 19 2q3 15-17 22M6 30Q11 14 32 12 32 33 6 30" />
        <path fill="#f5765a" d="M22 9Q22 2 30 1q1 8-8 8" />
      </svg>
      Grove
    </div>
  )
}
function Harbour() {
  return (
    <svg
      className="harbour"
      viewBox="0 0 650 410"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <circle cx="437" cy="147" r="89" fill="#ffcf61" />
      <g fill="none" stroke="#fff4dd" strokeWidth="3" strokeLinecap="round">
        <path d="M260 69q11-1 16 9 4-10 14-10m-80 29q9 0 12 7 3-8 10-8m84-59q9 0 13 8 3-8 11-9" />
      </g>
      <path fill="#708bad" d="M0 170Q96 79 215 170T447 184T650 145V410H0" />
      <path fill="#315884" d="M0 134Q95 119 213 200T478 219T650 160V410H0" />
      <path fill="#accfd7" d="M0 230H650V410H0" />
      <path
        fill="#fff0c1"
        d="M344 235h189l-102 5 65 5-136 6 99 2-80 8 103 4-66 6 37 3-50 5 56 9-95-8 32-10-33-6 72-7-113-5 84-10z"
      />
      <path fill="#102d53" d="M0 184Q92 169 170 221L257 253H0M650 184Q589 189 523 241L467 260H650" />
      <path fill="#fff7e7" d="M323 213v82h-51zm8 25v57h29z" />
      <path fill="#e8664e" d="M268 300h96l-18 13h-62z" />
      <path fill="#457e88" d="M0 270Q100 279 239 351T599 371L650 410H0" />
      <path fill="#0e294a" d="M0 333Q104 288 300 372Q482 421 650 281V410H0" />
      {[
        [48, 342, 1],
        [114, 349, 0.63],
        [580, 352, 0.76],
        [637, 328, 1.2],
      ].map(([x, y, z]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${z})`} fill="#0e294a">
          <path d="M0 0l-5-95h10L8 0" />
          <ellipse cy="-94" rx="35" ry="74" />
          <ellipse cx="-27" cy="-72" rx="25" ry="41" />
          <ellipse cx="26" cy="-89" rx="22" ry="39" />
        </g>
      ))}
    </svg>
  )
}
function Input({
  label,
  name,
  type = 'text',
  ...rest
}: {
  label: string
  name: string
  type?: string
  placeholder?: string
  pattern?: string
  minLength?: number
  maxLength?: number
  autoComplete?: string
}) {
  return (
    <label>
      {label}
      <input required type={type} name={name} {...rest} />
    </label>
  )
}
function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  )
}
function App() {
  const [w, set] = useState<Workspace | null>(),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [notice, say] = useState('')
  const [mode, change] = useState(invite ? 'accept' : params.has('login') ? 'login' : 'signup')
  const [page, goto] = useState(
    params.has('billing') ? 'Billing' : params.has('xero') ? 'Xero Payroll' : 'Overview',
  )
  const [show, toggle] = useState(false),
    [add, adding] = useState(false),
    [link, share] = useState(''),
    [choices, choose] = useState<Choice[]>([])
  const [plan, select] = useState('Workforce'),
    [annual, cycle] = useState(false),
    [seats, count] = useState(20)
  const [q, search] = useState('')
  const reload = async () => {
    const data: Workspace | null = await api('workspace')
    sessionUser = data?.user.id || ''
    set(data)
    if (data) count((n) => Math.max(n, data.people.length))
  }
  async function run(fn: () => Promise<void>) {
    wait(true)
    fail('')
    say('')
    try {
      await fn()
    } catch (e) {
      fail((e as Error).message)
      if ((e as Error).message === 'Please sign in.') set(null)
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    if (invite) set(null)
    else void run(reload)
  }, [])
  useEffect(() => {
    if (page === 'Xero Payroll' && w?.xero?.enabled && !w.xero.name) {
      api('xero/organisations', {})
        .then((v) => choose(v.choices))
        .catch((e) => fail(e.message))
    }
  }, [page, w])
  function navigate(name: string) {
    goto(name)
    say('')
    fail('')
    share('')
    adding(false)
    search('')
    window.scrollTo(0, 0)
  }
  const submit = async (path: string, body: object, message: string) =>
    run(async () => {
      const result = await api(path, body)
      if (path === 'invite') share(result.url)
      else if (result.url) {
        location.assign(result.url)
        return
      } else share('')
      if (path === 'xero/import')
        message = `${result.added} added, ${result.updated} updated, ${result.skipped} skipped.`
      adding(false)
      say(message)
      await reload()
    })
  const alert = (
    <>
      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
    </>
  )
  if (w === undefined)
    return (
      <div className="loading">
        <Brand />
        {alert}
        {error && <button onClick={() => run(reload)}>Retry</button>}
      </div>
    )
  if (!w) {
    const signup = mode === 'signup',
      join = mode === 'accept'
    return (
      <div className="auth">
        <aside>
          <Brand />
          <div className="pitch">
            <span className="tag">GROVE HR &nbsp; / &nbsp; AUSTRALIA</span>
            <h1>
              One home for
              <br />
              your <em>people.</em>
            </h1>
            <p>Bring employee records, leave and payroll connections together for your team.</p>
          </div>
          <Harbour />
        </aside>
        <main>
          <div className="switch">
            {signup ? 'Already have a workspace?' : 'New to Grove?'}{' '}
            <button
              className="text"
              onClick={() => {
                change(signup ? 'login' : 'signup')
                fail('')
                toggle(false)
                history.replaceState(null, '', '/')
              }}
            >
              {signup ? 'Sign in' : 'Create a workspace'}
            </button>
          </div>
          <form
            className="authform"
            key={mode}
            onSubmit={(e) => {
              const data = form(e)
              void run(async () => {
                await api(mode, { ...data, token: invite })
                history.replaceState(null, '', '/')
                navigate('Overview')
                await reload()
              })
            }}
          >
            <div>
              <h1>{signup ? 'Create your workspace' : join ? 'Join your team' : 'Welcome back'}</h1>
              <p>
                {signup
                  ? 'Start a 14-day trial. No credit card needed.'
                  : join
                    ? 'Set your password to accept the invitation.'
                    : 'Sign in with your work account.'}
              </p>
            </div>
            {alert}
            {signup && (
              <div className="pair">
                <Input name="name" label="Your name" placeholder="Alex Morgan" autoComplete="name" />
                <Input
                  name="company"
                  label="Company"
                  placeholder="Harbour Health"
                  autoComplete="organization"
                />
              </div>
            )}
            {!join && (
              <>
                <Input
                  name="email"
                  label="Work email"
                  type="email"
                  autoComplete="username"
                  placeholder="alex@example.com"
                />
                <Input
                  name="slug"
                  label="Workspace ID"
                  placeholder="harbour-health"
                  pattern="[a-zA-Z][a-zA-Z0-9\-]{2,47}"
                />
              </>
            )}
            <div className="password">
              <Input
                label="Password"
                type={show ? 'text' : 'password'}
                name="password"
                minLength={12}
                maxLength={256}
                placeholder="At least 12 characters"
                autoComplete={signup || join ? 'new-password' : 'current-password'}
              />
              <button type="button" aria-label="Show or hide password" onClick={() => toggle(!show)}>
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
            <button disabled={busy} className="primary">
              {busy
                ? 'Please wait…'
                : signup
                  ? 'Create workspace'
                  : join
                    ? 'Accept invitation'
                    : 'Sign in'}{' '}
              <ArrowRight />
            </button>
            <small className="footnote">
              <ShieldCheck />
              Pilot environment. Use fictional data only.
            </small>
          </form>
          <a href="/demo" className="walk">
            <BookOpen /> Explore the interactive demo <ChevronRight />
          </a>
        </main>
      </div>
    )
  }
  const c = w.company,
    me = w.user,
    days = Math.max(0, Math.ceil((c.trialEnd - Date.now()) / 86400000))
  const navigation = [
    ['Overview', LayoutDashboard],
    ['People', Users],
    ['Leave', CalendarDays],
    ['Xero Payroll', Wallet],
    ['Billing', CreditCard],
    ['Audit log', ClipboardList],
  ] as const
  const visible = navigation.filter(([key]) =>
    key === 'Billing' || key === 'Audit log' ? w.owner : key === 'Xero Payroll' ? w.payroll : true,
  )
  const total = ({ Core: 6, Workforce: 12, Complete: 18 }[plan] || 0) * seats * (annual ? 10.2 : 1)
  const pending = w.requests.filter((r) => r.status === 'Pending')
  const invites = w.people.filter((p) => !p.joined)
  const trial = c.status === 'trial' ? days + ' days left in trial' : c.status
  const leaveTable = (list: Workspace['requests']) =>
    list.length ? (
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Leave</th>
              <th>Dates</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td>{r.kind}</td>
                <td>
                  {date(r.start)} – {date(r.end)}
                </td>
                <td>
                  {w.canReview && w.active && r.status === 'Pending' && me.id !== r.person ? (
                    <div className="actions">
                      {['Approved', 'Declined'].map((s) => (
                        <button
                          disabled={busy}
                          key={s}
                          onClick={() =>
                            submit('decision', { id: r.id, status: s }, 'Decision recorded')
                          }
                        >
                          {s.slice(0, -1)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    r.status
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <p className="empty">No leave requests to show.</p>
    )
  return (
    <div className="shell">
      <aside>
        <Brand />
        <div className="company">
          <Building2 />
          <strong>
            {c.name}
            <small>{c.slug}</small>
          </strong>
        </div>
        <nav>
          {visible.map(([key, Icon]) => (
            <button
              key={key}
              aria-current={page === key ? 'page' : undefined}
              onClick={() => navigate(key)}
            >
              <Icon />
              {key}
            </button>
          ))}
        </nav>
        <div className="account">
          <strong>{me.name}</strong>
          <small>{me.role}</small>
          <button
            onClick={() =>
              run(async () => {
                await api('logout', {})
                location.assign('/?login')
              })
            }
          >
            <LogOut /> Sign out
          </button>
        </div>
      </aside>
      <main>
        <header>
          <span>{page}</span>
          <div className="actions">
            <span className="badge">{trial}</span>
            <button aria-label="Refresh records" disabled={busy} onClick={() => run(reload)}>
              <RefreshCw />
            </button>
          </div>
        </header>
        <div className="body">
          <div className="title">
            <h1>{page === 'Overview' ? 'Welcome, ' + me.name.split(' ')[0] : page}</h1>
            {w.admin && ['People', 'Overview'].includes(page) && w.active && (
              <button
                className="primary"
                onClick={() => {
                  navigate('People')
                  adding(true)
                }}
              >
                <Plus /> Add employee
              </button>
            )}
          </div>
          {alert}
          {!w.active && (
            <p className="alert">This workspace is read-only. Ask the owner to review billing.</p>
          )}
          {page === 'Overview' && (
            <>
              <div className="metrics">
                {[
                  [
                    w.admin || w.payroll ? 'Employees' : 'My profile',
                    w.admin || w.payroll ? w.people.length : me.role,
                    'People',
                  ],
                  ['Pending leave', pending.length, 'Leave'],
                  [
                    w.payroll ? 'Payroll connection' : 'Leave requests',
                    w.payroll ? w.xero?.name || 'Not connected' : w.requests.length,
                    w.payroll ? 'Xero Payroll' : 'Leave',
                  ],
                ].map(([name, n, dest]) => (
                  <button key={name} onClick={() => navigate(String(dest))}>
                    <small>
                      {name}
                      <ChevronRight />
                    </small>
                    <strong>{n}</strong>
                  </button>
                ))}
              </div>
              {w.admin && (
                <Card title="Workspace setup">
                  {[
                    [true, 'Create your company workspace', 'People'],
                    [w.people.length > 1, 'Add your first employee', 'People'],
                    [w.people.length - invites.length > 1, 'Invite a teammate to sign in', 'People'],
                    ...(w.owner ? [[!!w.xero?.name, 'Connect Xero Payroll AU', 'Xero Payroll']] : []),
                  ].map(([done, title, dest]) => (
                    <button className="step" key={String(title)} onClick={() => navigate(String(dest))}>
                      <span className={done ? 'tick' : ''}>{done && <Check />}</span>
                      {title}
                      <ChevronRight />
                    </button>
                  ))}
                </Card>
              )}
              <Card title="Pending leave">{leaveTable(pending)}</Card>
            </>
          )}
          {page === 'People' && (
            <>
              {add && w.admin && (
                <Card title="Employee details">
                  <form
                    onSubmit={(e) =>
                      submit(
                        'people',
                        form(e),
                        'Employee saved. Generate an invitation to grant access.',
                      )
                    }
                  >
                    <div className="pair">
                      <Input name="name" label="Full name" />
                      <Input name="email" type="email" label="Work email" />
                      <Input name="job" label="Position" />
                      <label>
                        Access
                        <select name="role">
                          {(w.owner ? ['Employee', 'Manager', 'Payroll', 'HR'] : ['Employee']).map(
                            (s) => (
                              <option key={s}>{s}</option>
                            ),
                          )}
                        </select>
                      </label>
                    </div>
                    <div className="actions">
                      <button className="primary" disabled={busy}>
                        Save employee
                      </button>
                      <button type="button" onClick={() => adding(false)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                </Card>
              )}
              {link && (
                <Card title="One-time invitation">
                  <p>
                    Share privately with the named employee. This link grants access for 24 hours and
                    replaces any earlier link. No email was sent.
                  </p>
                  <input
                    readOnly
                    aria-label="Invitation link"
                    value={link}
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    onClick={() =>
                      run(async () => {
                        await navigator.clipboard.writeText(link)
                        say('Link copied')
                      })
                    }
                  >
                    Copy link
                  </button>
                </Card>
              )}
              <Card title={w.admin || w.payroll ? 'Company directory' : 'My profile'}>
                <input
                  type="search"
                  placeholder="Search by name or position"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
                {w.people
                  .filter((p) => (p.name + ' ' + p.job).toLowerCase().includes(q.toLowerCase()))
                  .map((p) => (
                    <div className="person" key={p.id}>
                      <span className="initial">{p.name[0]}</span>
                      <div>
                        <strong>
                          {p.name} · {p.job}
                        </strong>
                        <small>
                          {p.email} {p.imported ? ' · Xero' : ''}
                        </small>
                      </div>
                      <span>{p.role}</span>
                      {w.owner && p.role !== 'Owner' && (
                        <button
                          disabled={busy}
                          onClick={() => {
                            if (
                              confirm(
                                'Sign out ' + p.name + ' and invalidate their password and invitations?',
                              )
                            )
                              void submit(
                                'revoke',
                                { id: p.id },
                                'Access revoked. Send a new invitation to restore access.',
                              )
                          }}
                        >
                          {p.joined ? 'Revoke access' : 'Cancel invitations'}
                        </button>
                      )}
                      {!p.joined && w.active && w.admin && (w.owner || p.role === 'Employee') && (
                        <button
                          disabled={busy}
                          onClick={() => submit('invite', { id: p.id }, 'Invitation for ' + p.name)}
                        >
                          Invite
                        </button>
                      )}
                    </div>
                  ))}
              </Card>
            </>
          )}
          {page === 'Leave' && (
            <>
              {w.active && (
                <Card title="Request time off">
                  <form onSubmit={(e) => submit('leave', form(e), 'Leave submitted for review')}>
                    <label>
                      Leave type
                      <select name="kind">
                        <option>Annual</option>
                        <option>Personal</option>
                        <option>Unpaid</option>
                      </select>
                    </label>
                    <div className="pair">
                      <Input name="start" label="First day" type="date" />
                      <Input name="end" label="Last day" type="date" />
                    </div>
                    <button disabled={busy} className="primary">
                      Request leave
                    </button>
                  </form>
                </Card>
              )}
              <Card title="Leave history">{leaveTable(w.requests)}</Card>
            </>
          )}
          {page === 'Audit log' && w.owner && (
            <Card title="Latest activity">
              {w.audit.map((a, i) => (
                <div className="person" key={i}>
                  <div>
                    {a.action}
                    <small>
                      {a.actor} · {new Date(a.at).toLocaleString('en-AU')}
                    </small>
                  </div>
                </div>
              ))}
            </Card>
          )}
          {page === 'Billing' && w.owner && (
            <>
              <Card title="Subscription">
                <p>
                  {c.plan || 'Free trial'} ·{' '}
                  {c.status === 'trial' ? 'Ends ' + date(c.trialEnd) : c.status} · {w.people.length}{' '}
                  employees {c.seats ? 'of ' + c.seats + ' seats' : ''}
                </p>
                {!w.billing && (
                  <p className="notice">
                    Stripe is offline. You can estimate costs. Checkout requires server-side test
                    credentials.
                  </p>
                )}
                {w.portal && (
                  <div className="actions">
                    <button onClick={() => submit('billing/portal', {}, '')}>Open billing portal</button>
                    {c.status === 'trial' && (
                      <button onClick={() => submit('billing/resume', {}, '')}>Resume checkout</button>
                    )}
                  </div>
                )}
              </Card>
              {['trial', 'canceled', 'incomplete_expired'].includes(c.status) && (
                <Card title="Plan calculator">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      void submit('billing/checkout', { plan, seats, annual }, '')
                    }}
                  >
                    <div className="pair">
                      <label>
                        Plan
                        <select value={plan} onChange={(e) => select(e.target.value)}>
                          {['Core', 'Workforce', 'Complete'].map((p, i) => (
                            <option key={p} value={p}>
                              {p} · A${6 * (i + 1)} / seat per month
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Employee seats
                        <input
                          type="number"
                          min={w.people.length}
                          max="5000"
                          value={seats || ''}
                          required
                          onChange={(e) => count(Number(e.target.value))}
                        />
                      </label>
                    </div>
                    <label className="actions">
                      <input
                        type="checkbox"
                        checked={annual}
                        onChange={(e) => cycle(e.target.checked)}
                      />
                      Annual billing · save 15%
                    </label>
                    <p>
                      {cash(total)} + {cash(total * 0.1)} GST
                    </p>
                    <h2>
                      {cash(total * 1.1)} AUD per {annual ? 'year' : 'month'}
                    </h2>
                    <button className="primary" disabled={!w.billing || busy}>
                      Continue to Stripe test checkout <ArrowRight />
                    </button>
                  </form>
                </Card>
              )}
            </>
          )}
          {page === 'Xero Payroll' && w.xero && (
            <Card title="Xero Payroll AU">
              <p>
                Import active employee names and work emails. Existing Grove email matches are skipped.
                Repeated imports refresh names for linked employees. No pay runs are sent.
              </p>
              {!w.xero.enabled ? (
                <p className="notice">
                  Connection unavailable. Configure Xero OAuth and the server encryption key to enable
                  it.
                </p>
              ) : (
                <>
                  {w.xero.name ? (
                    <>
                      <h2>{w.xero.name}</h2>
                      <p>{w.xero.synced ? 'Last import ' + date(w.xero.synced) : 'No imports yet'}</p>
                      <button
                        className="primary"
                        disabled={!w.active || busy}
                        onClick={() => submit('xero/import', {}, '')}
                      >
                        <Download /> Import employees
                      </button>
                    </>
                  ) : choices.length ? (
                    choices.map((x) => (
                      <button
                        key={x.id}
                        disabled={busy}
                        onClick={() => submit('xero/select', { id: x.id }, 'Connected')}
                      >
                        Connect {x.name}
                      </button>
                    ))
                  ) : (
                    <button
                      className="primary"
                      disabled={busy || !w.active}
                      onClick={() => submit('xero/connect', {}, '')}
                    >
                      Connect Xero
                    </button>
                  )}
                  {(w.xero.name || choices.length > 0) && (
                    <button
                      onClick={() => {
                        choose([])
                        void submit(
                          'xero/disconnect',
                          {},
                          'Local credentials removed. Revoke access separately in Xero.',
                        )
                      }}
                    >
                      Remove local connection
                    </button>
                  )}
                </>
              )}
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
