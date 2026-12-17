import { useState, type ReactNode } from 'react'
import { CalendarClock, RefreshCw, Save, Send, Sparkles, Trash2 } from 'lucide-react'
import { active, annual, departures, emp, fte, loc, posOf, shiftHours, teamOf, turnover, visible } from '../domain'
import { day, fmt, fmtStamp, money, pct, stamp, sum, uid } from '../lib'
import { locations, PERSONAS, type State } from '../seed'
import { update, useS, useUi } from '../store'
import type { Employee, Role } from '../types'
import { AiTag, Badge, Btn, Callout, Card, Columns, Donut, Field, Grid, HBars, Line, PageHead, Select, Stat, Table, Tabs } from '../ui'

type Row = { label: string; value: number }

const scopeOf = (s: State, role: Role) => (role === 'manager' ? [emp(s, PERSONAS.manager)!, ...teamOf(s, PERSONAS.manager)] : s.employees)

export default function Insights() {
  const s = useS()
  const [tab, setTab] = useState('Management pack')
  return (
    <>
      <PageHead title="Insights" sub={<>Data refreshed {fmtStamp(s.lastRefresh)} (hourly). Filters respond instantly but use the last refresh.</>}>
        <Btn onClick={() => update((d) => { d.lastRefresh = stamp() }, { action: 'Refreshed insights data' }, 'Data refreshed')}><RefreshCw size={15} /> Refresh now</Btn>
      </PageHead>
      <Tabs tabs={['Management pack', 'Ask a question', 'Report builder']} value={tab} onChange={setTab} />
      {tab === 'Management pack' && <Pack />}
      {tab === 'Ask a question' && <Assistant />}
      {tab === 'Report builder' && <Builder />}
    </>
  )
}

function Pack() {
  const s = useS()
  const { role } = useUi()
  const [withTransfers, setWithTransfers] = useState(false)
  const [site, setSite] = useState(role === 'manager' ? posOf(s, emp(s, PERSONAS.manager)!).locationId : 'All')
  const scope = new Set(scopeOf(s, role).map((e) => e.id))
  const f = (e: Employee) => scope.has(e.id) && (site === 'All' || posOf(s, e).locationId === site)
  const act = active(s).filter(f)
  const t = turnover(s, 90, withTransfers, f)
  const leavers = departures(s, day(-90), withTransfers).leavers.filter(f)
  const casualsIdle = act.filter((e) => e.type === 'Casual' && !s.shifts.some((x) => x.employeeId === e.id))
  const twoRoles = act.filter((e) => e.secondary)
  const overdue = s.enrolments.filter((x) => { const e = emp(s, x.employeeId); return e && f(e) && e.status !== 'Terminated' && x.status !== 'Complete' && x.due < day(0) })
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setMonth(d.getMonth() - 5 + i); return { label: d.toLocaleDateString('en-AU', { month: 'short' }), end: d.toISOString().slice(0, 10) } })
  const hcTrend = months.map((m) => ({ label: m.label, value: s.employees.filter((e) => f(e) && e.start <= m.end && (!e.end || e.end > m.end)).length }))
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="w-52"><Select value={site} onChange={setSite} options={role === 'manager' ? [[site, loc(site)!.name]] : [['All', 'All sites'], ...locations.map((l) => [l.id, l.name] as [string, string])]} /></div>
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={withTransfers} onChange={(e) => setWithTransfers(e.target.checked)} /> Count internal transfers as departures</label>
        {role === 'manager' && <Badge tone={3}>Row-level access: your team only</Badge>}
      </div>
      <Grid cols={4} className="mb-4">
        <Stat label="Headcount" value={act.length} sub={`${sum(act.map(fte)).toFixed(1)} FTE · ${act.length + twoRoles.length} positions filled`} />
        <Stat label="Departures, last 90 days" value={t.count} sub={`Average headcount ${t.avg.toFixed(1)}`} tone={4} />
        <Stat label="Annualised turnover" value={pct(t.rate)} sub={withTransfers ? 'Includes internal transfers' : 'Excludes internal transfers'} tone={1} />
        <Stat label="Overdue learning" value={overdue.length} tone={overdue.length ? 4 : 2} />
      </Grid>
      <Grid cols={2}>
        <Card title="Headcount, last 6 months"><Line data={hcTrend} /></Card>
        <Card title="Departures by site and reason">
          <HBars data={locations.map((l) => ({ label: l.name, value: leavers.filter((e) => posOf(s, e).locationId === l.id).length }))} />
          <div className="flex flex-wrap gap-1.5 mt-3">{[...new Set(leavers.map((e) => e.exitReason))].map((r) => <Badge key={r}>{r} · {leavers.filter((e) => e.exitReason === r).length}</Badge>)}</div>
        </Card>
        <Card title="Hiring activity">
          <Table head={['Vacancy', 'Applicants', 'Interviewing', 'Offers', 'Hired']} rows={s.vacancies.filter((v) => site === 'All' || s.positions.find((p) => p.id === v.positionId)?.locationId === site).map((v) => { const c = s.candidates.filter((x) => x.vacancyId === v.id); return [v.title, c.length, c.filter((x) => x.stage === 'Interview').length, c.filter((x) => x.stage === 'Offer').length, c.filter((x) => x.stage === 'Hired').length] })} />
        </Card>
        <Card title="Before you circulate this pack">
          <ul className="text-[13px] space-y-1.5 list-disc pl-4">
            <li>Headcount counts people once. {twoRoles.length} {twoRoles.length === 1 ? 'person holds' : 'people hold'} two positions ({twoRoles.map((e) => e.name).join(', ') || 'none'}).</li>
            <li>{casualsIdle.length} casual{casualsIdle.length === 1 ? '' : 's'} with no shifts this period {casualsIdle.length === 1 ? 'is' : 'are'} still counted as active: {casualsIdle.map((e) => e.name).join(', ') || 'none'}.</li>
            <li>Departures use the employment end date. Turnover = departures ÷ average headcount, annualised.</li>
            <li>A high rate shows where to look. Survey results, roster changes and exit reasons help explain why.</li>
          </ul>
        </Card>
      </Grid>
    </>
  )
}

interface Answer { title: string; rows: Row[]; how: string[]; chart: 'bars' | 'columns' | 'donut' }

function answer(s: State, role: Role, q: string): Answer | string {
  const t = q.toLowerCase()
  const people = scopeOf(s, role)
  const ids = new Set(people.map((e) => e.id))
  const act = active(s).filter((e) => ids.has(e.id))
  const period = /year|12 months/.test(t) ? 365 : /month/.test(t) && !/quarter|3 months/.test(t) ? 30 : 90
  const periodText = period === 365 ? 'last 12 months' : period === 30 ? 'last 30 days' : 'last quarter (90 days)'
  const dim: 'location' | 'dept' | 'type' = /department|team|dept/.test(t) ? 'dept' : /type|casual|contract/.test(t) ? 'type' : 'location'
  const key = (e: Employee) => (dim === 'location' ? loc(posOf(s, e).locationId)!.name : dim === 'dept' ? posOf(s, e).dept : e.type)
  const group = (list: Employee[]) => { const m: Record<string, number> = {}; list.forEach((e) => { m[key(e)] = (m[key(e)] ?? 0) + 1 }); return Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value) }
  const scopeNote = role === 'manager' ? 'Limited to your team by row-level access.' : 'All employees you can access.'
  if (/salary|pay|wage|earn/.test(t) && role === 'manager') return 'Pay data isn’t available to your role. HR and payroll can run pay questions.'
  if (/depart|left|leav|turnover|exit|resign/.test(t)) {
    const l = departures(s, day(-period), false).leavers.filter((e) => ids.has(e.id))
    return { title: `Departures by ${dim === 'location' ? 'location' : dim}, ${periodText}`, rows: group(l), chart: 'bars', how: [`Counted employees with an end date in the ${periodText}.`, 'Internal transfers are not counted as departures.', scopeNote] }
  }
  if (/overdue|learning|training|course/.test(t)) {
    const late = s.enrolments.filter((x) => ids.has(x.employeeId) && x.status !== 'Complete' && x.due < day(0)).map((x) => emp(s, x.employeeId)!).filter((e) => e.status !== 'Terminated')
    return { title: `Overdue learning assignments by ${dim}`, rows: group(late), chart: 'columns', how: ['Assignments not complete and past their due date, counted per assignment.', scopeNote] }
  }
  if (/hire|hiring|candidate|applicant|recruit/.test(t)) {
    const rows = (['Job board', 'Careers site', 'Referral', 'Agency'] as const).map((x) => ({ label: x, value: s.candidates.filter((c) => c.source === x).length }))
    return { title: 'Applicants by source', rows, chart: 'donut', how: ['All candidates across open and closed vacancies.'] }
  }
  if (/hour|shift|roster|overtime/.test(t)) {
    const rows = locations.map((l) => ({ label: l.name, value: Math.round(sum(s.shifts.filter((x) => x.locationId === l.id && (!x.employeeId || ids.has(x.employeeId))).map(shiftHours))) }))
    return { title: 'Rostered hours this week by location', rows, chart: 'columns', how: ['Sum of rostered shift hours less unpaid breaks, this roster week.', scopeNote] }
  }
  if (/pay|salary/.test(t) && /gender|women|men/.test(t)) {
    const avg = (g: 'F' | 'M') => { const a = act.filter((e) => e.gender === g).map(annual); return a.length ? Math.round(sum(a) / a.length) : 0 }
    return { title: 'Average annualised pay by gender', rows: [{ label: 'Women', value: avg('F') }, { label: 'Men', value: avg('M') }], chart: 'bars', how: ['Hourly rates annualised at 1,976 hours.', 'See Pay reviews → Pay equity for like-for-like gaps by grade.'] }
  }
  if (/head|how many|count|staff|employee|people/.test(t)) return { title: `Headcount by ${dim}`, rows: group(act), chart: 'bars', how: ['Current employees, counted once each, as at the last refresh.', scopeNote] }
  return 'I couldn’t match that to the workforce data. Try asking about departures, headcount, overdue learning, hiring sources or rostered hours.'
}

function Chart({ a }: { a: Answer }): ReactNode {
  const money_ = a.title.includes('pay')
  return a.chart === 'donut' ? <Donut data={a.rows} /> : a.chart === 'columns' ? <Columns data={a.rows} /> : <HBars data={a.rows} format={money_ ? (n) => money(n) : undefined} />
}

function Assistant() {
  const s = useS()
  const { role } = useUi()
  const [q, setQ] = useState('Which locations saw the most departures last quarter?')
  const [a, setA] = useState<Answer | string>()
  if (!(s.ai.enabled && s.ai.features.insights)) return <Callout>The data assistant is switched off in Administration. The management pack and report builder still work.</Callout>
  const ask = (text = q) => {
    const res = answer(s, role, text)
    setA(res)
    update((d) => { d.ai.log.unshift({ id: uid('ai'), at: stamp(), feature: 'Data assistant', user: emp(d, PERSONAS[role])!.name, suggestion: `Q: ${text} → ${typeof res === 'string' ? res : res.title + ': ' + res.rows.map((r) => `${r.label} ${r.value}`).join(', ')}` }) })
  }
  return (
    <div className="space-y-4">
      <Card>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask() }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about your workforce in plain English" />
          <Btn kind="primary" type="submit"><Sparkles size={15} /> Ask</Btn>
        </form>
        <div className="flex flex-wrap gap-2 mt-3">{['How many staff by department?', 'Overdue training by site', 'Departures by team in the last 12 months', 'Rostered hours this week', 'Where do applicants come from?'].map((x) => <button key={x} type="button" onClick={() => { setQ(x); ask(x) }} className="rounded-full border border-line px-3 py-1 text-[12.5px] hover:bg-brand-50">{x}</button>)}</div>
      </Card>
      {a && (typeof a === 'string' ? <Callout tone="warn">{a}</Callout> : (
        <Card title={<span className="flex items-center gap-2">{a.title} <AiTag /></span>}>
          <Chart a={a} />
          <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[12.5px]"><b>How this was worked out</b><ul className="list-disc pl-4 mt-1 text-muted">{a.how.map((h) => <li key={h}>{h}</li>)}<li>Data as at {fmtStamp(s.lastRefresh)}.</li></ul></div>
          <p className="text-[12px] text-muted mt-2">Check dates, filters and definitions against a known report before sharing.</p>
        </Card>
      ))}
    </div>
  )
}

type Ds = 'Employees' | 'Learning' | 'Candidates' | 'Shifts'
interface Saved { id: string; name: string; ds: Ds; by: string; chart: string; schedule?: string }

function Builder() {
  const s = useS()
  const { role } = useUi()
  const [ds, setDs] = useState<Ds>('Employees')
  const [by, setBy] = useState('location')
  const [chart, setChart] = useState('bars')
  const [saved, setSaved] = useState<Saved[]>(() => { try { return JSON.parse(localStorage.getItem('grove-reports') ?? '[]') } catch { return [] } })
  const persist = (x: Saved[]) => { setSaved(x); localStorage.setItem('grove-reports', JSON.stringify(x)) }
  const rows = build(s, role, ds, by)
  const dims: Record<Ds, string[]> = { Employees: ['location', 'department', 'type', 'entity'], Learning: ['course', 'status', 'location'], Candidates: ['source', 'stage', 'vacancy'], Shifts: ['location', 'day'] }
  return (
    <div className="grid lg:grid-cols-[300px_1fr] gap-4">
      <Card title="Build">
        <div className="space-y-3">
          <Field label="Data"><Select value={ds} onChange={(v) => { setDs(v as Ds); setBy(dims[v as Ds][0]) }} options={['Employees', 'Learning', 'Candidates', 'Shifts']} /></Field>
          <Field label="Group by"><Select value={by} onChange={setBy} options={dims[ds]} /></Field>
          <Field label="Visualisation"><Select value={chart} onChange={setChart} options={[['bars', 'Horizontal bars'], ['columns', 'Columns'], ['donut', 'Donut'], ['table', 'Table']]} /></Field>
          <Btn kind="primary" onClick={() => persist([...saved, { id: uid('rp'), name: `${ds} by ${by}`, ds, by, chart }])}><Save size={15} /> Save to dashboard</Btn>
        </div>
      </Card>
      <div className="space-y-4">
        <Card title={`${ds} by ${by}`}>{chart === 'table' ? <Table head={[by, 'Count']} rows={rows.map((r) => [r.label, r.value])} /> : <Chart a={{ title: '', rows, how: [], chart: chart as Answer['chart'] }} />}</Card>
        {saved.length > 0 && <h2>My dashboard</h2>}
        <Grid cols={2}>
          {saved.map((r) => (
            <Card key={r.id} title={r.name} action={<span className="flex gap-1">
              <Btn kind="ghost" title="Schedule" onClick={() => { persist(saved.map((x) => x.id === r.id ? { ...x, schedule: x.schedule ? undefined : 'Mondays 8am' } : x)); update(() => {}, { action: 'Scheduled report', target: r.name }, r.schedule ? 'Schedule removed' : 'Emailed every Monday at 8am to people with access') }}><CalendarClock size={14} /></Btn>
              <Btn kind="ghost" title="Share" onClick={() => update(() => {}, { action: 'Shared dashboard report', target: r.name }, 'Shared. Viewers see only rows their role allows.')}><Send size={14} /></Btn>
              <Btn kind="ghost" title="Remove" onClick={() => persist(saved.filter((x) => x.id !== r.id))}><Trash2 size={14} /></Btn>
            </span>}>
              {r.schedule && <Badge tone={3} className="mb-2">Scheduled {r.schedule}</Badge>}
              {r.chart === 'table' ? <Table head={[r.by, 'Count']} rows={build(s, role, r.ds, r.by).map((x) => [x.label, x.value])} /> : <Chart a={{ title: '', rows: build(s, role, r.ds, r.by), how: [], chart: r.chart as Answer['chart'] }} />}
            </Card>
          ))}
        </Grid>
      </div>
    </div>
  )
}

function build(s: State, role: Role, ds: Ds, by: string): Row[] {
  const ids = new Set(visible(s, role).map((e) => e.id))
  const count = (keys: string[]) => { const m: Record<string, number> = {}; keys.forEach((k) => { m[k] = (m[k] ?? 0) + 1 }); return Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value) }
  if (ds === 'Employees') return count(active(s).filter((e) => ids.has(e.id)).map((e) => by === 'location' ? loc(posOf(s, e).locationId)!.name : by === 'department' ? posOf(s, e).dept : by === 'type' ? e.type : posOf(s, e).entityId === 'ent-hold' ? 'Grove Holdings' : 'Grove Venues'))
  if (ds === 'Learning') return count(s.enrolments.filter((x) => ids.has(x.employeeId)).map((x) => by === 'course' ? s.courses.find((c) => c.id === x.courseId)!.title : by === 'status' ? (x.status !== 'Complete' && x.due < day(0) ? 'Overdue' : x.status) : loc(posOf(s, emp(s, x.employeeId)!).locationId)!.name))
  if (ds === 'Candidates') return role === 'payroll' ? [] : count(s.candidates.map((c) => by === 'source' ? c.source : by === 'stage' ? c.stage : s.vacancies.find((v) => v.id === c.vacancyId)!.title))
  return count(s.shifts.filter((x) => !x.employeeId || ids.has(x.employeeId)).map((x) => by === 'location' ? loc(x.locationId)!.name : fmt(x.date, { weekday: 'short' })))
}
