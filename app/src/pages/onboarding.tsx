import { useState } from 'react'
import { CalendarClock, Plus, UserX, Eye } from 'lucide-react'
import { emp, loc, managerOf, posOf, teamOf } from '../domain'
import { addDays, day, fmt, fmtLong, stamp, uid } from '../lib'
import { PERSONAS } from '../seed'
import { update, useS, useUi } from '../store'
import type { Onboarding as OB, StepTemplate } from '../types'
import { Badge, Bar, Btn, Callout, Card, closeModal, Empty, Field, Form, Grid, openModal, PageHead, Select, Status, Tabs, Who } from '../ui'

const ASSIGNEES: StepTemplate['assignee'][] = ['Starter', 'Manager', 'HR', 'IT team', 'Payroll']

export default function Onboarding() {
  const s = useS()
  const { role } = useUi()
  const [tab, setTab] = useState<'Starters' | 'Workflows'>('Starters')
  const team = new Set(teamOf(s, PERSONAS.manager).map((e) => e.id))
  const list = s.onboarding.filter((o) => role === 'hr' || team.has(o.employeeId))
  const [sel, setSel] = useState(list.find((o) => o.status === 'Active')?.id ?? list[0]?.id)
  const ob = s.onboarding.find((o) => o.id === sel)
  return (
    <>
      <PageHead title="Onboarding" sub="Workflows vary by department, location and entity. Each step goes to the starter, manager or a team, with due dates relative to the start date." />
      <Tabs tabs={role === 'hr' ? ['Starters', 'Workflows'] as const : ['Starters'] as const} value={tab} onChange={setTab} />
      {tab === 'Starters' ? (
        <div className="grid lg:grid-cols-[320px_1fr] gap-4">
          <Card pad={false} className="self-start">
            {list.length ? list.map((o) => {
              const done = o.tasks.filter((t) => t.status === 'Done').length
              const overdue = o.tasks.filter((t) => t.status === 'Open' && t.dueDate < day(0)).length
              return (
                <button key={o.id} type="button" onClick={() => setSel(o.id)} className={'w-full text-left px-4 py-3 border-b border-line last:border-0 ' + (sel === o.id ? 'bg-brand-50' : 'hover:bg-slate-50')}>
                  <Who id={o.employeeId} sub={`${o.start > day(0) ? 'Starts' : 'Started'} ${fmtLong(o.start)}`} />
                  <div className="flex items-center gap-2 mt-2"><Bar value={(done / o.tasks.length) * 100} className="flex-1" /><span className="text-[12px] text-muted">{done}/{o.tasks.length}</span></div>
                  <div className="flex gap-1.5 mt-1.5"><Status s={o.status} />{overdue > 0 && o.status === 'Active' && <Badge tone={4}>{overdue} overdue</Badge>}</div>
                </button>
              )
            }) : <Empty>No starters.</Empty>}
          </Card>
          {ob ? <Detail ob={ob} /> : <Card><Empty>Select a starter.</Empty></Card>}
        </div>
      ) : <Workflows />}
    </>
  )
}

function Detail({ ob }: { ob: OB }) {
  const s = useS()
  const { role } = useUi()
  const e = emp(s, ob.employeeId)!
  const p = posOf(s, e)
  const wf = s.workflows.find((w) => w.id === ob.workflowId)
  const mgr = managerOf(s, e)
  const toggle = (taskId: string) => update((d) => {
    const o = d.onboarding.find((x) => x.id === ob.id)!
    const t = o.tasks.find((x) => x.id === taskId)!
    t.status = t.status === 'Done' ? 'Open' : 'Done'
    o.history.unshift(`${stamp()} · ${t.title} ${t.status === 'Done' ? 'completed' : 'reopened'}`)
    const x = emp(d, o.employeeId)!
    const cred = /Upload (.+?) (certificate|licence)/i.exec(t.title)
    if (cred && t.status === 'Done') x.credentials.forEach((c) => { if (t.title.toLowerCase().includes(c.name.toLowerCase().split(' ')[0])) c.evidence = true })
    if (o.tasks.every((y) => y.status !== 'Open')) {
      o.status = 'Complete'
      x.status = 'Active'
      o.history.unshift(`${stamp()} · All tasks complete. Record is now active.`)
    }
  }, { action: 'Updated onboarding task', target: e.name })
  const canTick = (a: StepTemplate['assignee']) => role === 'hr' || (role === 'manager' && a === 'Manager')
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Who id={e.id} size={44} />
            <p className="text-[13px] text-muted mt-2">{wf?.name} workflow · {loc(p.locationId)?.name} · Manager {mgr?.name ?? '—'}</p>
          </div>
          {ob.status === 'Active' && role === 'hr' && (
            <div className="flex flex-wrap gap-2">
              <Btn onClick={() => openModal('Starter’s dashboard preview', <StarterPreview ob={ob} />, true)}><Eye size={15} /> Starter view</Btn>
              <Btn onClick={() => openModal('Delay start date', <Delay ob={ob} />)}><CalendarClock size={15} /> Delay start</Btn>
              <Btn kind="danger" onClick={() => openModal('Withdraw offer', <Withdraw ob={ob} />)}><UserX size={15} /> Withdraw</Btn>
            </div>
          )}
        </div>
      </Card>
      {ob.status === 'Withdrawn' && <Callout tone="warn">The offer was withdrawn. Open tasks were cancelled and access requests revoked. The record and history are kept for audit.</Callout>}
      {ASSIGNEES.map((a) => {
        const tasks = ob.tasks.filter((t) => t.assignee === a)
        if (!tasks.length) return null
        return (
          <Card key={a} title={<span>{a === 'Starter' ? e.name.split(' ')[0] + ' (starter)' : a === 'Manager' ? `${mgr?.name ?? 'Manager'} (manager)` : a}</span>}>
            {tasks.map((t) => (
              <label key={t.id} className="flex items-center gap-3 py-2 border-b border-line last:border-0 text-ink font-normal text-[13.5px]">
                <input type="checkbox" checked={t.status === 'Done'} disabled={t.status === 'Cancelled' || !canTick(t.assignee) || ob.status !== 'Active'} onChange={() => toggle(t.id)} />
                <span className={'flex-1 ' + (t.status !== 'Open' ? 'line-through text-muted' : '')}>{t.title}</span>
                <Badge tone={t.kind === 'learning' ? 0 : t.kind === 'document' ? 3 : 5}>{t.kind}</Badge>
                <span className={'text-[12px] w-24 text-right ' + (t.status === 'Open' && t.dueDate < day(0) ? 'text-rose-700 font-semibold' : 'text-muted')}>Due {fmt(t.dueDate)}</span>
              </label>
            ))}
          </Card>
        )
      })}
      <Card title="History">
        <ul className="text-[12.5px] text-muted space-y-1">{ob.history.map((h, i) => <li key={i}>{h.includes('T') && h.includes('·') ? new Date(h.split(' · ')[0]).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + ' · ' + h.split(' · ').slice(1).join(' · ') : h}</li>)}</ul>
      </Card>
    </div>
  )
}

function StarterPreview({ ob }: { ob: OB }) {
  const s = useS()
  const e = emp(s, ob.employeeId)!
  const mine = ob.tasks.filter((t) => t.assignee === 'Starter')
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-gradient-to-br from-brand-100 to-amber-50 p-5">
        <h2>Welcome to Grove, {e.name.split(' ')[0]}!</h2>
        <p className="text-[13.5px] text-muted mt-1">You start on {fmtLong(ob.start)} at {loc(posOf(s, e).locationId)?.name}. Your manager is {managerOf(s, e)?.name}.</p>
      </div>
      <h3>Your actions</h3>
      {mine.map((t) => <div key={t.id} className="flex justify-between text-[13.5px] py-1.5 border-b border-line"><span>{t.title}</span><Status s={t.status === 'Done' ? 'Complete' : t.dueDate < day(0) ? 'Overdue' : 'Open'} /></div>)}
      <p className="text-[12.5px] text-muted">Forms and documents are requested through secure upload. Assigned courses appear in Learning from the first day.</p>
    </div>
  )
}

function Delay({ ob }: { ob: OB }) {
  return (
    <Form submit="Move start date" onSubmit={(a) => {
      const n = Number(a.days)
      update((d) => {
        const o = d.onboarding.find((x) => x.id === ob.id)!
        o.start = addDays(o.start, n)
        o.tasks.forEach((t) => { if (t.status === 'Open') t.dueDate = addDays(t.dueDate, n) })
        emp(d, o.employeeId)!.start = o.start
        o.history.unshift(`${stamp()} · Start delayed by ${n} days. Open task dates moved.`)
      }, { action: 'Delayed start date', target: ob.employeeId }, 'Start date moved. Open tasks were rescheduled.')
      closeModal()
    }}>
      <Field label="Delay by (days)"><input type="number" name="days" min="1" max="90" defaultValue="7" /></Field>
      <Callout>Completed tasks stay complete. Open tasks keep their offset from the new start date.</Callout>
    </Form>
  )
}

function Withdraw({ ob }: { ob: OB }) {
  return (
    <Form submit="Withdraw offer" onSubmit={(a) => {
      if (!a.reason) return 'Record a reason.'
      update((d) => {
        const o = d.onboarding.find((x) => x.id === ob.id)!
        o.status = 'Withdrawn'
        o.tasks.forEach((t) => { if (t.status === 'Open') t.status = 'Cancelled' })
        o.history.unshift(`${stamp()} · Offer withdrawn: ${a.reason}. Open tasks cancelled.`)
        const e = emp(d, o.employeeId)!
        e.status = 'Terminated'; e.end = day(0); e.exitReason = 'Offer withdrawn before start'
        d.shifts.forEach((sh) => { if (sh.employeeId === e.id) sh.employeeId = undefined })
        d.enrolments = d.enrolments.filter((x) => x.employeeId !== e.id || x.status === 'Complete')
        d.deliveries.unshift({ id: uid('dl'), at: stamp(), hook: 'wh-2', event: 'employee.terminated', status: 'Delivered', code: 202 })
      }, { action: 'Withdrew offer', target: ob.employeeId, detail: a.reason }, 'Offer withdrawn. Tasks cancelled and IT notified.')
      closeModal()
    }}>
      <Field label="Reason"><input name="reason" placeholder="e.g. Candidate accepted another role" /></Field>
      <Callout tone="warn">Open tasks are cancelled, rostered shifts are released, unfinished learning is removed and the IT provisioning webhook receives a termination event. The record stays for audit.</Callout>
    </Form>
  )
}

function Workflows() {
  const s = useS()
  return (
    <div className="space-y-4">
      <Callout>The first workflow whose conditions match the starter’s position is used. Steps are due relative to the start date (negative means before day one).</Callout>
      {s.workflows.map((w) => (
        <Card key={w.id} title={w.name} action={<Btn onClick={() => openModal(`Add step to ${w.name}`, <AddStep wid={w.id} />)}><Plus size={15} /> Add step</Btn>}>
          <p className="text-[13px] text-muted mb-3">Applies when {[w.when.dept && `department is ${w.when.dept}`, w.when.locationId && `location is ${loc(w.when.locationId)?.name}`, w.when.entityId && 'entity matches'].filter(Boolean).join(' and ') || 'nothing else matches'}.</p>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2">
            {w.steps.map((st, i) => (
              <div key={i} className="rounded-xl border border-line px-3 py-2 text-[13px]">
                <div className="font-semibold">{st.title}</div>
                <div className="text-muted text-[12px]">{st.assignee} · day {st.due >= 0 ? '+' + st.due : st.due} · {st.kind}</div>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}

function AddStep({ wid }: { wid: string }) {
  return (
    <Form onSubmit={(a) => {
      update((d) => { d.workflows.find((w) => w.id === wid)!.steps.push({ title: a.title, assignee: a.assignee as StepTemplate['assignee'], due: Number(a.due), kind: a.kind as StepTemplate['kind'] }) }, { action: 'Added workflow step', target: wid }, 'Step added. It applies to new starters.')
      closeModal()
    }}>
      <Field label="Step"><input name="title" required /></Field>
      <Grid cols={2}>
        <Field label="Assigned to"><Select name="assignee" options={ASSIGNEES} /></Field>
        <Field label="Due (days from start)"><input type="number" name="due" defaultValue="-2" /></Field>
        <Field label="Type"><Select name="kind" options={['task', 'form', 'document', 'learning']} /></Field>
      </Grid>
    </Form>
  )
}

