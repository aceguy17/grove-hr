import { AlertTriangle, BadgeCheck, BookOpen, BriefcaseBusiness, CalendarClock, Compass, HeartHandshake, Inbox, Palmtree, RefreshCw, UserRoundPlus, Users, Wallet } from 'lucide-react'
import { active, credStatus, emp, gaps, loc, onLeave, posOf, shiftCost, teamOf, turnover, workedHours } from '../domain'
import { day, fmt, fmtLong, money, pct, sum } from '../lib'
import { PERSONAS } from '../seed'
import { go, ROLE_LABEL, useS, useUi } from '../store'
import { Btn, Card, Grid, Stat, Status, Who, Empty, Badge, openModal } from '../ui'
import { pendingApprovals } from './approvals'
import { LeaveForm } from './people'
import { Feed } from './hub'

function Hero({ name, children }: { name: string; children?: React.ReactNode }) {
  const { role } = useUi()
  return (
    <div className="hero relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#c9c6ff] via-[#f3d9f0] to-[#ffe0b8] px-7 py-7 mb-6">
      <svg className="absolute right-0 bottom-0 h-full opacity-70" viewBox="0 0 400 160" aria-hidden="true"><path d="M0 160 L80 90 L130 120 L210 50 L280 110 L330 80 L400 120 V160Z" fill="#9d97e6" /><path d="M120 160 L200 100 L260 130 L340 70 L400 100 V160Z" fill="#6f69d2" /><circle cx="300" cy="40" r="22" fill="#fff6d8" /></svg>
      <div className="relative">
        <p className="text-[12.5px] font-semibold text-brand-700">{fmt(day(0), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · {ROLE_LABEL[role]} view</p>
        <h1 className="mt-1">Good to see you, {name.split(' ')[0]}</h1>
        <div className="flex flex-wrap gap-2 mt-4">{children}</div>
      </div>
    </div>
  )
}

export default function Home() {
  const { role } = useUi()
  return (
    <>
      {role === 'employee' ? <EmployeeHome /> : role === 'manager' ? <ManagerHome /> : role === 'payroll' ? <PayrollHome /> : <HrHome />}
      <div className="mt-6 max-w-3xl">
        <div className="flex items-center justify-between mb-2"><h2>Company feed</h2><Btn kind="link" onClick={() => go('feed')}>Open feed</Btn></div>
        <Feed compact />
      </div>
    </>
  )
}

function EmployeeHome() {
  const s = useS()
  const me = emp(s, PERSONAS.employee)!
  const shifts = s.shifts.filter((x) => x.employeeId === me.id && x.date >= day(0)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const learning = s.enrolments.filter((x) => x.employeeId === me.id && x.status !== 'Complete')
  const review = s.reviews.find((r) => r.employeeId === me.id)
  const kudos = s.posts.filter((p) => p.to === me.id)
  return (
    <>
      <Hero name={me.name}>
        <Btn kind="primary" onClick={() => openModal('Request leave', <LeaveForm employeeId={me.id} />)}><Palmtree size={15} /> Request leave</Btn>
        <Btn onClick={() => go('me')}>Update my details</Btn>
        <Btn onClick={() => go('roster')}>Swap a shift</Btn>
        <Btn onClick={() => go('engage', 'wellbeing')}><HeartHandshake size={15} /> Wellbeing support</Btn>
      </Hero>
      <Grid cols={3}>
        <Card title="My next shifts" action={<Btn kind="link" onClick={() => go('roster')}>Roster</Btn>}>
          {shifts.length ? shifts.slice(0, 4).map((x) => (
            <div key={x.id} className="flex justify-between py-2 border-b border-line last:border-0 text-[13.5px]">
              <span><b>{fmt(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}</b> · {x.start}–{x.end}</span>
              <span className="text-muted">{loc(x.locationId)?.name}</span>
            </div>
          )) : <Empty>No upcoming shifts.</Empty>}
        </Card>
        <Card title="To do">
          <div className="space-y-2.5 text-[13.5px]">
            {learning.map((l) => <button key={l.id} type="button" onClick={() => go('learning')} className="w-full flex justify-between text-left hover:text-brand-700"><span><BookOpen size={14} className="inline mr-1.5" />{s.courses.find((c) => c.id === l.courseId)?.title}</span><span className={l.due < day(0) ? 'text-rose-700 font-semibold' : 'text-muted'}>Due {fmt(l.due)}</span></button>)}
            {review && review.stage === 1 && <button type="button" onClick={() => go('performance')} className="w-full text-left hover:text-brand-700">Complete your self-assessment</button>}
            {s.surveys.filter((x) => x.status === 'Live').slice(0, 1).map((x) => <button key={x.id} type="button" onClick={() => go('engage')} className="w-full text-left hover:text-brand-700">Answer “{x.title}”</button>)}
          </div>
        </Card>
        <Card title="Recognition for you">
          {kudos.length ? kudos.map((p) => <div key={p.id} className="text-[13.5px]"><Badge tone={2}>{p.badge}</Badge><p className="mt-2">“{p.text}”</p><p className="text-muted text-[12px] mt-1">from {emp(s, p.from)?.name}</p></div>) : <Empty>No recognition yet.</Empty>}
        </Card>
      </Grid>
    </>
  )
}

function ManagerHome() {
  const s = useS()
  const me = emp(s, PERSONAS.manager)!
  const team = teamOf(s, me.id)
  const ids = new Set(team.map((e) => e.id))
  const open = s.shifts.filter((x) => !x.employeeId && x.locationId === posOf(s, me).locationId && x.date >= day(0))
  const expiring = team.flatMap((e) => e.credentials.filter((c) => credStatus(c.expires) !== 'Current').map((c) => ({ e, c })))
  const approvals = pendingApprovals(s, 'manager')
  const week = s.shifts.filter((x) => x.locationId === posOf(s, me).locationId)
  const cost = sum(week.map((x) => shiftCost(s, x, emp(s, x.employeeId)).total))
  const overdue = s.enrolments.filter((x) => ids.has(x.employeeId) && x.status !== 'Complete' && x.due < day(0))
  return (
    <>
      <Hero name={me.name}>
        <Btn kind="primary" onClick={() => go('roster')}><CalendarClock size={15} /> Open roster</Btn>
        <Btn onClick={() => go('approvals')}><Inbox size={15} /> Approvals ({approvals.length})</Btn>
        <Btn onClick={() => go('tour')}><Compass size={15} /> Guided demo</Btn>
      </Hero>
      <Grid cols={4} className="mb-4">
        <Stat label="My team" value={team.length} sub={`${team.filter((e) => onLeave(s, e.id, day(0))).length} on leave today`} icon={<Users size={18} />} onClick={() => go('people')} />
        <Stat label="Open shifts" value={open.length} sub="Need cover this week" icon={<CalendarClock size={18} />} tone={1} onClick={() => go('roster')} />
        <Stat label="Roster cost this week" value={money(cost)} sub={`Budget ${money(9000)}`} icon={<Wallet size={18} />} tone={cost > 9000 ? 4 : 2} onClick={() => go('roster')} />
        <Stat label="Overdue learning" value={overdue.length} sub="Assignments past due" icon={<BookOpen size={18} />} tone={overdue.length ? 4 : 2} onClick={() => go('learning')} />
      </Grid>
      <Grid cols={2}>
        <Card title="Credentials needing action" action={<Btn kind="link" onClick={() => go('compliance')}>Compliance</Btn>}>
          {expiring.length ? expiring.map(({ e, c }) => {
            const rostered = s.shifts.some((x) => x.employeeId === e.id && x.needs === c.name && x.date >= (c.expires ?? '') )
            return (
              <div key={e.id + c.name} className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0">
                <Who id={e.id} sub={`${c.name} · expires ${fmtLong(c.expires)}`} />
                <div className="text-right">
                  <Status s={credStatus(c.expires)} />
                  {rostered && <div className="text-[11.5px] text-rose-700 mt-1 flex items-center gap-1"><AlertTriangle size={12} /> Rostered after expiry</div>}
                </div>
              </div>
            )
          }) : <Empty>All team credentials are current.</Empty>}
        </Card>
        <Card title="Waiting for you" action={<Btn kind="link" onClick={() => go('approvals')}>View all</Btn>}>
          {approvals.length ? approvals.slice(0, 5).map((a) => <div key={a.id} className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0"><Who id={a.employeeId} sub={a.kind} /><span className="text-[13px] text-muted text-right">{a.title}</span></div>) : <Empty>Nothing waiting.</Empty>}
        </Card>
      </Grid>
    </>
  )
}

function HrHome() {
  const s = useS()
  const me = emp(s, PERSONAS.hr)!
  const act = active(s)
  const t = turnover(s, 90, false)
  const gapCount = act.reduce((a, e) => a + gaps(s, e).filter((g) => g.status !== 'Current').length, 0)
  const approvals = pendingApprovals(s, 'hr')
  return (
    <>
      <Hero name={me.name}>
        <Btn kind="primary" onClick={() => go('tour')}><Compass size={15} /> Start the guided demo</Btn>
        <Btn onClick={() => go('recruit')}><BriefcaseBusiness size={15} /> Recruitment</Btn>
        <Btn onClick={() => go('insights')}>Management pack</Btn>
      </Hero>
      <Grid cols={4} className="mb-4">
        <Stat label="Headcount" value={act.length} sub={`${new Set(act.map((e) => posOf(s, e).locationId)).size} sites · ${act.filter((e) => e.type === 'Casual').length} casual`} icon={<Users size={18} />} onClick={() => go('people')} />
        <Stat label="Departures (90 days)" value={t.count} sub={`${pct(t.rate)} annualised turnover`} icon={<Users size={18} />} tone={4} onClick={() => go('insights')} />
        <Stat label="Open vacancies" value={s.vacancies.filter((v) => v.status === 'Open').length} sub={`${s.candidates.filter((c) => !['Hired', 'Rejected', 'Pool'].includes(c.stage)).length} active candidates`} icon={<BriefcaseBusiness size={18} />} tone={3} onClick={() => go('recruit')} />
        <Stat label="Compliance gaps" value={gapCount} sub="Missing, expired or expiring" icon={<BadgeCheck size={18} />} tone={1} onClick={() => go('compliance')} />
      </Grid>
      <Grid cols={2}>
        <Card title="Waiting for HR" action={<Btn kind="link" onClick={() => go('approvals')}>View all</Btn>}>
          {approvals.length ? approvals.slice(0, 6).map((a) => <div key={a.id} className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0"><Who id={a.employeeId} sub={a.kind} /><span className="text-[13px] text-muted text-right">{a.title}</span></div>) : <Empty>Nothing waiting.</Empty>}
        </Card>
        <Card title="Starters in progress" action={<Btn kind="link" onClick={() => go('onboarding')}>Onboarding</Btn>}>
          {s.onboarding.filter((o) => o.status === 'Active').map((o) => {
            const done = o.tasks.filter((t) => t.status === 'Done').length
            return <div key={o.id} className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0"><Who id={o.employeeId} sub={`${o.start > day(0) ? 'Starts' : 'Started'} ${fmtLong(o.start)}`} /><span className="text-[13px] text-muted"><UserRoundPlus size={14} className="inline" /> {done}/{o.tasks.length} tasks</span></div>
          })}
          {!s.onboarding.some((o) => o.status === 'Active') && <Empty>No active starters.</Empty>}
        </Card>
      </Grid>
    </>
  )
}

function PayrollHome() {
  const s = useS()
  const me = emp(s, PERSONAS.payroll)!
  const ex = s.sync.filter((x) => ['Conflict', 'Failed', 'Queued'].includes(x.status))
  const approved = s.timesheets.filter((t) => t.status === 'Approved')
  const next = s.runs.find((r) => !r.outputs.length)
  return (
    <>
      <Hero name={me.name}>
        <Btn kind="primary" onClick={() => go('payroll')}><Wallet size={15} /> Prepare pay run</Btn>
        <Btn onClick={() => go('payroll', 'integration')}><RefreshCw size={15} /> Integration dashboard</Btn>
      </Hero>
      <Grid cols={4} className="mb-4">
        <Stat label="Next pay date" value={fmt(next?.paidOn)} sub={`Cut-off ${fmt(day(0))} 5pm`} icon={<Wallet size={18} />} />
        <Stat label="Sync exceptions" value={ex.length} sub="Conflicts, failures and queued" tone={ex.length ? 4 : 2} icon={<RefreshCw size={18} />} onClick={() => go('payroll', 'integration')} />
        <Stat label="Approved hours ready" value={approved.reduce((a, t) => a + workedHours(t), 0).toFixed(1)} sub={`${approved.length} timesheets`} tone={2} icon={<CalendarClock size={18} />} onClick={() => go('time')} />
        <Stat label="Pending corrections" value={s.corrections.filter((c) => c.status === 'Pending').length} sub="Backdated adjustments" tone={1} icon={<Inbox size={18} />} onClick={() => go('payroll')} />
      </Grid>
      <Card title="Integration exceptions">
        {ex.length ? ex.map((x) => <div key={x.id} className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0"><Who id={x.employeeId} sub={`${s.fieldMap.find((f) => f.field === x.field)?.label} · ${x.direction}`} /><Status s={x.status} /></div>) : <Empty>No exceptions.</Empty>}
      </Card>
    </>
  )
}
