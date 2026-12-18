import { useState } from 'react'
import { Lock, LogOut, Plus } from 'lucide-react'
import { active, annual, balances, emp, hourly, teamOf } from '../domain'
import { addDays, day, fmt, fmtLong, money, stamp, uid } from '../lib'
import { PERSONAS } from '../seed'
import type { Case, Offboard } from '../seed-extra'
import { update, useS, useUi } from '../store'
import { Badge, Bar, Btn, Callout, Card, closeModal, Empty, Field, Form, Grid, openModal, PageHead, Select, Status, Table, Who } from '../ui'

export function Relations() {
  const s = useS()
  const { role } = useUi()
  const team = new Set(teamOf(s, PERSONAS.manager).map((e) => e.id))
  const list = s.cases.filter((c) => role === 'hr' || (team.has(c.employeeId) && !c.confidential) || c.raisedBy === PERSONAS[role])
  const [sel, setSel] = useState<string>()
  const c = s.cases.find((x) => x.id === sel)
  return (
    <>
      <PageHead title="Employee relations" sub="Complaints, grievances, warnings, disciplinary matters and commendations, with notes and outcomes kept on one confidential timeline.">
        <Btn kind="primary" onClick={() => openModal('Open a case', <NewCase />)}><Plus size={15} /> Open case</Btn>
      </PageHead>
      {role === 'manager' && <Callout tone="lock" className="mb-4">Confidential cases are visible to HR only. You see non-confidential cases for your team and cases you raised.</Callout>}
      <div className="grid lg:grid-cols-[1fr_420px] gap-4">
        <Card pad={false}>
          <Table head={['Employee', 'Type', 'Summary', 'Opened', 'Status']} rows={list.map((x) => [<button type="button" className="text-left" onClick={() => setSel(x.id)}><Who id={x.employeeId} size={28} /></button>, <span className="flex items-center gap-1"><Badge tone={x.kind === 'Commendation' ? 2 : x.kind === 'Warning' || x.kind === 'Disciplinary' ? 4 : 1}>{x.kind}</Badge>{x.confidential && <Lock size={12} className="text-muted" />}</span>, <button type="button" className="text-left hover:text-brand-700 max-w-72 truncate block" onClick={() => setSel(x.id)}>{x.summary}</button>, fmt(x.opened), <Status s={x.status === 'Investigating' ? 'In progress' : x.status === 'Closed' ? 'Closed' : 'Open'} />])} empty="No cases." />
        </Card>
        {c ? <CaseView c={c} /> : <Card><Empty>Select a case to see its timeline.</Empty></Card>}
      </div>
    </>
  )
}

function NewCase() {
  const s = useS()
  const { role } = useUi()
  const people = role === 'hr' ? active(s) : teamOf(s, PERSONAS.manager)
  return (
    <Form submit="Open case" onSubmit={(a) => {
      update((d) => { d.cases.unshift({ id: uid('cs'), kind: a.kind as Case['kind'], employeeId: a.employeeId, raisedBy: PERSONAS[role], summary: a.summary, status: 'Open', opened: day(0), confidential: a.confidential === 'on', notes: [] }) }, { action: 'Opened employee relations case', target: a.employeeId, detail: a.kind }, 'Case opened')
      closeModal()
    }}>
      <Grid cols={2}>
        <Field label="Employee"><Select name="employeeId" options={people.map((e) => [e.id, e.name])} /></Field>
        <Field label="Type"><Select name="kind" options={['Complaint', 'Grievance', 'Warning', 'Disciplinary', 'Commendation']} /></Field>
      </Grid>
      <Field label="Summary"><textarea name="summary" rows={3} required /></Field>
      <label className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name="confidential" defaultChecked /> Confidential (HR only)</label>
    </Form>
  )
}

function CaseView({ c }: { c: Case }) {
  const { role } = useUi()
  const s = useS()
  const [note, setNote] = useState('')
  const set = (fn: (x: Case) => void, action: string, toast?: string) => update((d) => fn(d.cases.find((y) => y.id === c.id)!), { action, target: c.employeeId }, toast)
  return (
    <Card title={`${c.kind} · ${emp(s, c.employeeId)?.name}`}>
      <p className="text-[13.5px]">{c.summary}</p>
      <p className="text-[12px] text-muted mt-1">Raised by {emp(s, c.raisedBy)?.name} on {fmtLong(c.opened)}</p>
      <h3 className="mt-4 mb-2">Timeline</h3>
      <div className="space-y-2">{c.notes.map((n, i) => <div key={i} className="border-l-2 border-brand-200 pl-3 text-[13px]"><span className="text-muted text-[11.5px]">{fmt(n.at.slice(0, 10))}</span><p>{n.text}</p></div>)}{!c.notes.length && <p className="text-muted text-[13px]">No notes yet.</p>}</div>
      {c.status !== 'Closed' && (
        <div className="mt-3 space-y-2">
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note (interview, evidence, decision)" />
          <div className="flex flex-wrap gap-2">
            <Btn disabled={!note.trim()} onClick={() => { set((x) => { x.notes.push({ at: stamp(), text: note }); if (x.status === 'Open') x.status = 'Investigating' }, 'Added case note'); setNote('') }}>Add note</Btn>
            {role === 'hr' && <Btn kind="primary" onClick={() => openModal('Close case', <Form submit="Close case" onSubmit={(a) => { set((x) => { x.status = 'Closed'; x.outcome = a.outcome; x.notes.push({ at: stamp(), text: `Closed: ${a.outcome}` }) }, 'Closed case', 'Case closed'); closeModal() }}><Field label="Outcome"><Select name="outcome" options={['No further action', 'Informal counselling', 'First written warning, valid 12 months', 'Final written warning', 'Mediation agreed', 'Placed on file']} /></Field></Form>)}>Close with outcome</Btn>}
          </div>
        </div>
      )}
      {c.outcome && <Callout className="mt-3">Outcome: {c.outcome}</Callout>}
    </Card>
  )
}

/* ----------------------------- Offboarding ----------------------------- */

export function Offboarding() {
  const s = useS()
  const { role } = useUi()
  const [sel, setSel] = useState(s.offboarding[0]?.id)
  const team = new Set(teamOf(s, PERSONAS.manager).map((e) => e.id))
  const list = s.offboarding.filter((o) => role === 'hr' || role === 'payroll' || team.has(o.employeeId))
  const o = s.offboarding.find((x) => x.id === sel)
  const me = emp(s, PERSONAS[role])!
  const mineOpen = s.offboarding.some((x) => x.employeeId === me.id && x.status === 'Active')
  return (
    <>
      <PageHead title="Offboarding" sub="Resignations and exits: notice, handover, asset returns, access removal, exit interview and final pay, tracked to completion.">
        {role === 'hr' && <Btn kind="primary" onClick={() => openModal('Start offboarding', <StartExit />)}><LogOut size={15} /> Start offboarding</Btn>}
        {role === 'employee' && !mineOpen && <Btn onClick={() => openModal('Resign', <StartExit self />)}>Submit resignation</Btn>}
      </PageHead>
      {role === 'employee' ? <Callout>{mineOpen ? 'Your resignation has been received. HR will contact you about handover and your last day.' : 'If you decide to leave, you can submit your resignation here. Your manager and HR are notified.'}</Callout> : (
        <div className="grid lg:grid-cols-[300px_1fr] gap-4">
          <Card pad={false}>{list.length ? list.map((x) => { const done = x.tasks.filter((t) => t.done).length; return <button key={x.id} type="button" onClick={() => setSel(x.id)} className={'w-full text-left px-4 py-3 border-b border-line last:border-0 ' + (sel === x.id ? 'bg-brand-50' : 'hover:bg-slate-50')}><Who id={x.employeeId} sub={`${x.reason} · last day ${fmt(x.lastDay)}`} /><div className="flex items-center gap-2 mt-2"><Bar value={(done / x.tasks.length) * 100} className="flex-1" /><span className="text-[12px] text-muted">{done}/{x.tasks.length}</span></div></button> }) : <Empty>No exits in progress.</Empty>}</Card>
          {o ? <ExitView o={o} /> : <Card><Empty>Select an exit.</Empty></Card>}
        </div>
      )}
    </>
  )
}

const EXIT_TASKS = ['Accept resignation in writing', 'Hand over open work', 'Return company assets', 'Revoke system access on last day', 'Exit interview', 'Final pay calculation', 'Issue separation certificate']
const OWNERS = ['Manager', 'Employee', 'Employee', 'IT team', 'HR', 'Payroll', 'HR']

function StartExit({ self = false }: { self?: boolean }) {
  const s = useS()
  return (
    <Form submit={self ? 'Submit resignation' : 'Start'} onSubmit={(a) => {
      const id = self ? PERSONAS.employee : a.employeeId
      update((d) => {
        d.offboarding.unshift({ id: uid('of'), employeeId: id, reason: (a.reason || 'Resignation') as Offboard['reason'], noticeDate: day(0), lastDay: a.lastDay, status: 'Active', tasks: EXIT_TASKS.map((t, i) => ({ title: t, owner: OWNERS[i], done: false })) })
        d.notices.unshift({ id: uid('no'), at: stamp(), to: 'manager', text: `${emp(d, id)!.name} is leaving. Last day ${fmt(a.lastDay)}.`, page: 'offboarding' })
        d.notices.unshift({ id: uid('no'), at: stamp(), to: 'hr', text: `${emp(d, id)!.name} is leaving. Offboarding checklist created.`, page: 'offboarding' })
      }, { action: self ? 'Submitted resignation' : 'Started offboarding', target: id }, self ? 'Resignation submitted' : 'Offboarding started')
      closeModal()
    }}>
      {!self && <Grid cols={2}><Field label="Employee"><Select name="employeeId" options={active(s).map((e) => [e.id, e.name])} /></Field><Field label="Reason"><Select name="reason" options={['Resignation', 'Termination', 'Retirement', 'Contract end']} /></Field></Grid>}
      <Field label="Last day"><input type="date" name="lastDay" defaultValue={addDays(day(0), 28)} /></Field>
      {self && <Field label="Message to your manager (optional)"><textarea name="msg" rows={3} /></Field>}
    </Form>
  )
}

function ExitView({ o }: { o: Offboard }) {
  const s = useS()
  const { role } = useUi()
  const e = emp(s, o.employeeId)!
  const assets = s.assets.filter((a) => a.employeeId === e.id)
  const b = balances(s, e)
  const leavePayout = Math.max(0, b.annual) * hourly(e) * 7.6
  const set = (fn: (x: Offboard) => void, action: string, toast?: string) => update((d) => fn(d.offboarding.find((y) => y.id === o.id)!), { action, target: e.id }, toast)
  const complete = () => update((d) => {
    const x = d.offboarding.find((y) => y.id === o.id)!
    x.status = 'Complete'
    const em = emp(d, e.id)!
    em.status = 'Terminated'; em.end = o.lastDay; em.exitReason = o.reason + (o.interview ? `: ${o.interview}` : '')
    d.shifts.forEach((sh) => { if (sh.employeeId === e.id && sh.date > o.lastDay) { sh.employeeId = undefined; sh.note = `Opened: ${em.name} left` } })
    d.deliveries.unshift({ id: uid('dl'), at: stamp(), hook: 'wh-2', event: 'employee.terminated', status: 'Delivered', code: 202 })
  }, { action: 'Completed offboarding', target: e.id }, 'Exit complete. Record closed, shifts released and IT notified.')
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap justify-between gap-3"><Who id={e.id} size={44} sub={`${o.reason} · notice given ${fmtLong(o.noticeDate)} · last day ${fmtLong(o.lastDay)}`} /><Status s={o.status === 'Complete' ? 'Complete' : 'Active'} /></div>
      </Card>
      <Grid cols={2}>
        <Card title="Checklist">
          {o.tasks.map((t, i) => <label key={i} className="flex items-center gap-3 py-1.5 text-ink font-normal text-[13.5px]"><input type="checkbox" checked={t.done} disabled={o.status === 'Complete'} onChange={() => set((x) => { x.tasks[i].done = !x.tasks[i].done }, 'Updated exit task')} /><span className={'flex-1 ' + (t.done ? 'line-through text-muted' : '')}>{t.title}</span><Badge>{t.owner}</Badge></label>)}
          {role === 'hr' && o.status === 'Active' && <Btn kind="primary" className="mt-3" disabled={o.tasks.some((t) => !t.done) || assets.length > 0} onClick={complete}>Complete exit</Btn>}
          {assets.length > 0 && <p className="text-[12px] text-amber-700 mt-2">{assets.length} asset(s) still issued. Mark them returned under Assets.</p>}
        </Card>
        <div className="space-y-4">
          <Card title="Assets to return">{assets.length ? assets.map((a) => <div key={a.id} className="flex justify-between items-center py-1.5 text-[13.5px]"><span>{a.name} <span className="text-muted">{a.tag}</span></span><Btn kind="link" onClick={() => update((d) => { const x = d.assets.find((y) => y.id === a.id)!; x.history.unshift(`${day(0)} · Returned by ${e.name}`); x.employeeId = undefined; x.issued = undefined }, { action: 'Asset returned', target: a.tag }, `${a.tag} returned to stock`)}>Mark returned</Btn></div>) : <p className="text-muted text-[13px]">All assets returned.</p>}</Card>
          {(role === 'hr' || role === 'payroll') && <Card title="Final pay estimate">
            <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-[13.5px]">
              <dt>Unused annual leave ({Math.max(0, b.annual)} days)</dt><dd>{money(leavePayout, 2)}</dd>
              <dt>Pay to last day</dt><dd>Normal pay run</dd>
              <dt>Outstanding loan or advance</dt><dd>−{money(s.payComponents.filter((p) => p.employeeId === e.id && p.kind === 'Loan repayment').reduce((a, p) => a + p.amount * 4, 0), 2)}</dd>
            </dl>
            <p className="text-[12px] text-muted mt-2">Annualised pay {money(annual(e))}. The payroll engine calculates tax and final figures.</p>
          </Card>}
          <Card title="Exit interview">
            {o.interview ? <p className="text-[13.5px]">“{o.interview}”</p> : role === 'hr' ? <Form submit="Save" onSubmit={(a) => { set((x) => { x.interview = a.reason; const t = x.tasks.find((y) => y.title === 'Exit interview'); if (t) t.done = true }, 'Recorded exit interview', 'Exit interview saved') }}><Field label="Main reason for leaving"><Select name="reason" options={['Better pay elsewhere', 'Career progression', 'Roster conflicts', 'Relocation', 'Study commitments', 'Manager relationship', 'Other']} /></Field></Form> : <p className="text-muted text-[13px]">Not done yet.</p>}
          </Card>
        </div>
      </Grid>
    </div>
  )
}
