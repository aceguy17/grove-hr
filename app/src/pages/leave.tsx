import { useState } from 'react'
import { ChevronLeft, ChevronRight, Palmtree, Plus } from 'lucide-react'
import { active, balances, emp, loc, onLeave, posOf, teamOf, visible } from '../domain'
import { addDays, day, fmt, stamp, uid, weekStart, weekday } from '../lib'
import { locations, PERSONAS } from '../seed'
import { update, useS, useUi } from '../store'
import { Avatar, Badge, Btn, Card, closeModal, cx, Field, Form, Grid, IconBtn, openModal, PageHead, Select, Stat, Status, Table, Tabs, Who } from '../ui'
import { LeaveForm } from './people'

export function Leave() {
  const { role } = useUi()
  const tabs = role === 'employee' ? ['My leave', 'Who’s out'] : role === 'hr' ? ['My leave', 'Who’s out', 'Balances', 'Policies'] : ['My leave', 'Who’s out', 'Balances']
  const [tab, setTab] = useState(role === 'manager' || role === 'hr' ? 'Who’s out' : 'My leave')
  return (
    <>
      <PageHead title="Leave" sub="Balances, requests, who’s out and the policies behind them. Approved leave opens any rostered shifts so they can be covered." />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'My leave' && <Mine />}
      {tab === 'Who’s out' && <WhosOut />}
      {tab === 'Balances' && <Balances />}
      {tab === 'Policies' && <Policies />}
    </>
  )
}

function Mine() {
  const s = useS()
  const { role } = useUi()
  const me = emp(s, PERSONAS[role])!
  const b = balances(s, me)
  const mine = s.leave.filter((l) => l.employeeId === me.id).sort((a, c) => c.from.localeCompare(a.from))
  return (
    <>
      <Grid cols={4} className="mb-4">
        <Stat label="Annual leave" value={`${b.annual} days`} sub={b.pendingAnnual ? `${b.pendingAnnual} days pending approval` : 'Available now'} icon={<Palmtree size={18} />} />
        <Stat label="Personal leave" value={`${b.personal} days`} tone={3} />
        <Stat label="Long service leave" value={b.lsl ? `${b.lsl} days` : 'Not yet'} tone={5} />
        <div className="flex items-center"><Btn kind="primary" onClick={() => openModal('Request leave', <LeaveForm employeeId={me.id} />)}><Plus size={15} /> Request leave</Btn></div>
      </Grid>
      {me.type === 'Casual' && <p className="text-[13px] text-muted mb-3">As a casual you don’t accrue paid leave. You can still record unavailable days so you aren’t rostered.</p>}
      <Card pad={false}>
        <Table head={['Type', 'From', 'Days', 'Note', 'Status', '']} rows={mine.map((l) => [l.kind, fmt(l.from, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), l.days, l.note ?? '—', <Status s={l.status} />,
          l.status === 'Pending' ? <Btn kind="link" onClick={() => update((d) => { d.leave = d.leave.filter((x) => x.id !== l.id) }, { action: 'Cancelled leave request' }, 'Request cancelled')}>Cancel</Btn> : null])} empty="No leave requests yet." />
      </Card>
    </>
  )
}

function WhosOut() {
  const s = useS()
  const { role } = useUi()
  const [week, setWeek] = useState(0)
  const [site, setSite] = useState('All')
  const ws = addDays(weekStart(day(0)), week * 7)
  const dates = Array.from({ length: 14 }, (_, i) => addDays(ws, i))
  const people = (role === 'employee' ? [emp(s, PERSONAS.employee)!, ...teamOf(s, PERSONAS.manager).filter((e) => posOf(s, e).locationId === posOf(s, emp(s, PERSONAS.employee)!).locationId)] : visible(s, role)).filter((e) => e.status !== 'Terminated' && (site === 'All' || posOf(s, e).locationId === site))
  const uniq = [...new Map(people.map((e) => [e.id, e])).values()]
  const leaveOn = (id: string, d: string) => s.leave.find((l) => l.employeeId === id && l.status !== 'Declined' && d >= l.from && d <= addDays(l.from, l.days - 1))
  const hol = (d: string) => s.holidays.find((h) => h.date === d)
  const outToday = uniq.filter((e) => onLeave(s, e.id, day(0)))
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <IconBtn label="Previous fortnight" onClick={() => setWeek(week - 2)}><ChevronLeft size={18} /></IconBtn>
        <b className="text-[13.5px]">{fmt(dates[0])} – {fmt(dates[13])}</b>
        <IconBtn label="Next fortnight" onClick={() => setWeek(week + 2)}><ChevronRight size={18} /></IconBtn>
        {role !== 'employee' && <div className="w-48"><Select value={site} onChange={setSite} options={[['All', 'All sites'], ...locations.map((l) => [l.id, l.name] as [string, string])]} /></div>}
        <span className="text-[13px] text-muted">{outToday.length ? `Out today: ${outToday.map((e) => e.name).join(', ')}` : 'Nobody is out today.'}</span>
      </div>
      <Card pad={false}>
        <div className="scroll-x">
          <table className="min-w-[1000px]">
            <thead><tr><th className="w-48">Person</th>{dates.map((d) => <th key={d} className={cx('!px-1 text-center', d === day(0) && '!text-brand-700', (weekday(d) === 0 || weekday(d) === 6) && 'bg-slate-50')}>{fmt(d, { weekday: 'narrow' })}<br />{fmt(d, { day: 'numeric' })}</th>)}</tr></thead>
            <tbody>
              {uniq.map((e) => (
                <tr key={e.id}>
                  <td><Who id={e.id} size={26} /></td>
                  {dates.map((d) => {
                    const l = leaveOn(e.id, d), h = hol(d)
                    return <td key={d} className="!px-1 !py-2 text-center" title={l ? `${l.kind} (${l.status})` : h?.name}>{l ? <span className={cx('block h-6 rounded', l.status === 'Approved' ? (l.kind.startsWith('Personal') ? 'bg-rose-300' : 'bg-brand-400') : 'bg-brand-100 border border-dashed border-brand-400')} /> : h && (!h.state || h.state === loc(posOf(s, e).locationId)?.state) ? <span className="block h-6 rounded bg-amber-100" /> : null}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-4 px-5 py-3 text-[12px] text-muted border-t border-line">
          <span><span className="inline-block w-3 h-3 rounded bg-brand-400 mr-1 align-middle" />Annual leave</span><span><span className="inline-block w-3 h-3 rounded bg-rose-300 mr-1 align-middle" />Personal leave</span><span><span className="inline-block w-3 h-3 rounded bg-brand-100 border border-dashed border-brand-400 mr-1 align-middle" />Pending</span><span><span className="inline-block w-3 h-3 rounded bg-amber-100 mr-1 align-middle" />Public holiday</span>
        </div>
      </Card>
    </>
  )
}

function Balances() {
  const s = useS()
  const { role } = useUi()
  const list = (role === 'manager' ? teamOf(s, PERSONAS.manager) : active(s))
  return (
    <Card pad={false}>
      <Table head={['Employee', 'Type', 'Annual', 'Pending', 'Personal', 'Long service']} rows={list.map((e) => { const b = balances(s, e); return [<Who id={e.id} size={28} />, e.type, e.type === 'Casual' ? '—' : <span className={b.annual > 30 ? 'text-amber-700 font-semibold' : ''}>{b.annual} d</span>, b.pendingAnnual || '—', e.type === 'Casual' ? '—' : `${b.personal} d`, b.lsl ? `${b.lsl} d` : '—'] })} />
      <p className="text-[12.5px] text-muted p-4">Balances over 30 days are highlighted so managers can plan leave before the holiday period. Figures are illustrative; the payroll engine holds the official balances.</p>
    </Card>
  )
}

function Policies() {
  const s = useS()
  return (
    <>
      <div className="mb-4"><Btn kind="primary" onClick={() => openModal('New leave policy', (
        <Form onSubmit={(a) => { update((d) => { d.leavePolicies.push({ id: uid('lp'), name: a.name, entityId: a.entityId, daysPerYear: Number(a.days), carryOver: Number(a.carry), paid: a.paid === 'on', note: a.note }) }, { action: 'Created leave policy', target: a.name }, 'Policy created'); closeModal() }}>
          <Field label="Name"><input name="name" required defaultValue="Volunteer leave" /></Field>
          <Grid cols={2}>
            <Field label="Applies to"><Select name="entityId" options={[['all', 'All entities'], ['ent-hold', 'Grove Holdings'], ['ent-venues', 'Grove Venues']]} /></Field>
            <Field label="Days per year"><input type="number" name="days" defaultValue="2" /></Field>
            <Field label="Maximum carry-over (days)"><input type="number" name="carry" defaultValue="0" /></Field>
          </Grid>
          <label className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name="paid" defaultChecked /> Paid leave</label>
          <Field label="Notes"><input name="note" defaultValue="" /></Field>
        </Form>
      ))}><Plus size={15} /> New policy</Btn></div>
      <Grid cols={2}>
        <Card title="Leave types" pad={false}>
          <Table head={['Policy', 'Entitlement', 'Carry-over', 'Paid', 'Notes']} rows={s.leavePolicies.map((p) => [<b>{p.name}</b>, p.daysPerYear ? `${p.daysPerYear} days/yr` : '—', p.carryOver >= 999 ? 'Unlimited' : `${p.carryOver} days`, p.paid ? 'Yes' : 'No', <span className="text-[12.5px] text-muted">{p.note}</span>])} />
        </Card>
        <Card title="Public holidays" action={<Btn kind="link" onClick={() => openModal('Add public holiday', <Form onSubmit={(a) => { update((d) => { d.holidays.push({ date: a.date, name: a.name, state: a.state || undefined }); d.holidays.sort((x, y) => x.date.localeCompare(y.date)) }, { action: 'Added public holiday', target: a.name }, 'Holiday added'); closeModal() }}><Field label="Name"><input name="name" required /></Field><Field label="Date"><input type="date" name="date" required /></Field><Field label="State only (optional)"><Select name="state" options={[['', 'National'], 'NSW', 'VIC']} /></Field></Form>)}><Plus size={13} /> Add</Btn>}>
          {s.holidays.map((h) => <div key={h.date + h.name} className="flex justify-between py-1.5 border-b border-line last:border-0 text-[13.5px]"><span>{h.name}</span><span className="text-muted">{fmt(h.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}{h.state && <Badge className="ml-2">{h.state}</Badge>}</span></div>)}
        </Card>
      </Grid>
    </>
  )
}

export function CalendarPage() {
  const s = useS()
  const { role } = useUi()
  const [month, setMonth] = useState(0)
  const first = new Date(); first.setDate(1); first.setMonth(first.getMonth() + month); first.setHours(12)
  const start = weekStart(first.toISOString().slice(0, 10))
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
  const people = visible(s, role === 'employee' ? 'manager' : role).filter((e) => e.status !== 'Terminated')
  const mmdd = (d: string) => d.slice(5)
  const items = (d: string) => [
    ...s.holidays.filter((h) => h.date === d).map((h) => ({ t: h.name + (h.state ? ` (${h.state})` : ''), c: 'bg-amber-100 text-amber-900' })),
    ...s.events.filter((e) => e.date === d).map((e) => ({ t: `${e.time} ${e.title}`, c: 'bg-sky-100 text-sky-900' })),
    ...people.filter((e) => onLeave(s, e.id, d)).map((e) => ({ t: `${e.name.split(' ')[0]} on leave`, c: 'bg-brand-100 text-brand-800' })),
    ...people.filter((e) => mmdd(e.start) === mmdd(d) && e.start < d).map((e) => ({ t: `🎉 ${e.name.split(' ')[0]} · ${Number(d.slice(0, 4)) - Number(e.start.slice(0, 4))} yrs`, c: 'bg-emerald-100 text-emerald-900' })),
  ]
  const monthNum = first.getMonth()
  return (
    <>
      <PageHead title="Calendar" sub="Company events, public holidays, leave and work anniversaries in one view.">
        {role !== 'employee' && <Btn kind="primary" onClick={() => openModal('Add event', <Form onSubmit={(a) => { update((d) => { d.events.push({ id: uid('ev'), date: a.date, time: a.time, title: a.title, kind: a.kind as 'Meeting' }); d.notices.unshift({ id: uid('no'), at: stamp(), to: 'all', text: `New event: ${a.title} on ${fmt(a.date)}`, page: 'calendar' }) }, { action: 'Added calendar event', target: a.title }, 'Event added and staff notified'); closeModal() }}><Field label="Title"><input name="title" required /></Field><Grid cols={2}><Field label="Date"><input type="date" name="date" defaultValue={day(2)} /></Field><Field label="Time"><input type="time" name="time" defaultValue="10:00" /></Field><Field label="Type"><Select name="kind" options={['Meeting', 'Training', 'Social', 'Deadline']} /></Field></Grid></Form>)}><Plus size={15} /> Add event</Btn>}
      </PageHead>
      <div className="flex items-center gap-2 mb-3">
        <IconBtn label="Previous month" onClick={() => setMonth(month - 1)}><ChevronLeft size={18} /></IconBtn>
        <h2 className="w-44 text-center">{first.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}</h2>
        <IconBtn label="Next month" onClick={() => setMonth(month + 1)}><ChevronRight size={18} /></IconBtn>
      </div>
      <Card pad={false}>
        <div className="grid grid-cols-7 text-[11px] font-semibold text-muted uppercase border-b border-line">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="px-2 py-2">{d}</div>)}</div>
        <div className="grid grid-cols-7">
          {days.map((d) => (
            <div key={d} className={cx('min-h-24 border-b border-r border-line p-1.5 text-[11.5px]', new Date(d + 'T12:00').getMonth() !== monthNum && 'bg-slate-50/70 text-slate-400', d === day(0) && 'ring-2 ring-inset ring-brand-400')}>
              <div className="font-semibold mb-1">{Number(d.slice(8))}</div>
              <div className="space-y-0.5">{items(d).slice(0, 4).map((x, i) => <div key={i} className={cx('rounded px-1 truncate', x.c)} title={x.t}>{x.t}</div>)}{items(d).length > 4 && <div className="text-muted">+{items(d).length - 4} more</div>}</div>
            </div>
          ))}
        </div>
      </Card>
      <div className="flex gap-3 mt-3 text-[12px] text-muted"><Avatar e={emp(s, PERSONAS[role])} size={20} /> Showing {role === 'hr' || role === 'payroll' ? 'everyone' : 'your team'}.</div>
    </>
  )
}

export function LeaveBalances({ employeeId }: { employeeId: string }) {
  const s = useS()
  const e = emp(s, employeeId)!
  const b = balances(s, e)
  return (
    <>
      <Grid cols={3} className="mb-4">
        <Stat label="Annual leave" value={e.type === 'Casual' ? '—' : `${b.annual} days`} sub={b.pendingAnnual ? `${b.pendingAnnual} days pending` : undefined} />
        <Stat label="Personal leave" value={e.type === 'Casual' ? '—' : `${b.personal} days`} tone={3} />
        <Stat label="Long service leave" value={b.lsl ? `${b.lsl} days` : 'Not yet'} tone={5} />
      </Grid>
      <Card pad={false}><Table head={['Type', 'From', 'Days', 'Status']} rows={s.leave.filter((l) => l.employeeId === e.id).map((l) => [l.kind, fmt(l.from), l.days, <Status s={l.status} />])} empty="No leave taken." /></Card>
    </>
  )
}
