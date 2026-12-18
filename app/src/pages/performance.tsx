import { useState } from 'react'
import { Bell, ChevronRight, MessageSquarePlus, Plus, RotateCcw, Settings2 } from 'lucide-react'
import { emp, managerOf, teamOf, active } from '../domain'
import { day, fmtLong, stamp, uid } from '../lib'
import { AdHocReview } from './hub'
import { PERSONAS } from '../seed'
import { update, useS, useUi } from '../store'
import type { Review } from '../types'
import { Badge, Bar, Btn, Callout, Card, closeModal, Columns, cx, Field, Form, Grid, openModal, PageHead, Select, Table, Who } from '../ui'

const RATING = ['', 'Below expectations', 'Partly meets', 'Meets', 'Exceeds', 'Outstanding']

export default function Performance() {
  const s = useS()
  const { role, param } = useUi()
  const me = PERSONAS[role]
  const scope = role === 'hr' ? s.reviews : role === 'manager' ? s.reviews.filter((r) => teamOf(s, me).some((e) => e.id === r.employeeId) || r.employeeId === me) : s.reviews.filter((r) => r.employeeId === me)
  const [sel, setSel] = useState(param ?? (role === 'employee' || role === 'payroll' ? scope[0]?.id : undefined))
  const r = s.reviews.find((x) => x.id === sel)
  if (r) return <ReviewView r={r} back={role === 'employee' || role === 'payroll' ? undefined : () => setSel(undefined)} />
  const live = scope.filter((x) => emp(s, x.employeeId)?.status !== 'Terminated')
  return (
    <>
      <PageHead title="Performance" sub={`${s.cycle.name} · ${s.cycle.timing.toLowerCase()} · ${s.cycle.method.toLowerCase()} overall rating`}>
        {(role === 'hr' || role === 'manager') && <Btn onClick={() => { const late = live.filter((x) => x.stage < 4); update((d) => { d.notices.unshift({ id: uid('no'), at: stamp(), to: 'employee', text: 'Reminder: your performance review has steps waiting for you.', page: 'performance' }); d.notices.unshift({ id: uid('no'), at: stamp(), to: 'manager', text: `Reminder: ${late.length} reviews are not yet complete.`, page: 'performance' }) }, { action: 'Sent review reminders', detail: `${late.length} reviews` }, `Reminders sent for ${late.length} open reviews`) }}><Bell size={15} /> Send reminders</Btn>}
        {(role === 'hr' || role === 'manager') && <Btn onClick={() => openModal('Start an ad hoc review', <AdHocReview />)}><Plus size={15} /> Ad hoc review</Btn>}
        {role === 'hr' && <Btn onClick={() => openModal('Review cycle settings', <CycleForm />)}><Settings2 size={15} /> Cycle settings</Btn>}
      </PageHead>
      <Grid cols={2} className="mb-4">
        <Card title="Progress by stage"><Columns data={s.cycle.stages.map((st, i) => ({ label: st, value: live.filter((x) => x.stage === i).length }))} /></Card>
        <Card title="Completion by department">
          {[...new Set(live.map((x) => s.positions.find((p) => p.id === emp(s, x.employeeId)?.positionId)?.dept))].map((d) => {
            const list = live.filter((x) => s.positions.find((p) => p.id === emp(s, x.employeeId)?.positionId)?.dept === d)
            const done = list.filter((x) => x.stage >= 4).length
            return <div key={d} className="mb-2"><div className="flex justify-between text-[13px]"><span>{d}</span><span className="text-muted">{done}/{list.length}</span></div><Bar value={(done / list.length) * 100} /></div>
          })}
        </Card>
      </Grid>
      <Card pad={false}>
        <Table head={['Employee', 'Stage', 'Goal progress', 'Self', 'Manager', 'Overall', '']} rows={live.map((x) => {
          const prog = Math.round(x.goals.flatMap((g) => g.krs).reduce((a, k) => a + k.progress, 0) / Math.max(1, x.goals.flatMap((g) => g.krs).length))
          return [<Who id={x.employeeId} size={30} />, <Badge tone={x.stage >= 5 ? 2 : 3}>{s.cycle.stages[x.stage]}</Badge>, <div className="w-32"><Bar value={prog} /><span className="text-[11px] text-muted">{prog}%</span></div>, x.self ?? '—', x.manager ?? '—', overall(s.cycle.method, x) ?? '—', <Btn kind="link" onClick={() => setSel(x.id)}>Open <ChevronRight size={13} /></Btn>]
        })} />
      </Card>
    </>
  )
}

const overall = (method: string, r: Review) => method === 'Manual' ? r.overall : r.manager !== undefined && r.self !== undefined ? Math.round((r.manager * 0.7 + r.self * 0.3) * 10) / 10 : undefined

function CycleForm() {
  const s = useS()
  return (
    <Form onSubmit={(a) => {
      update((d) => { d.cycle.name = a.name; d.cycle.timing = a.timing as typeof d.cycle.timing; d.cycle.method = a.method as typeof d.cycle.method; d.cycle.stages = a.stages.split(',').map((x) => x.trim()).filter(Boolean) }, { action: 'Changed review cycle' }, 'Cycle updated')
      closeModal()
    }}>
      <Field label="Cycle name"><input name="name" defaultValue={s.cycle.name} /></Field>
      <Grid cols={2}>
        <Field label="Timing"><Select name="timing" value={s.cycle.timing} options={['Fixed dates', 'Relative to start date']} /></Field>
        <Field label="Overall rating"><Select name="method" value={s.cycle.method} options={[['Calculated', 'Calculated (70% manager, 30% self)'], ['Manual', 'Manual by manager']]} /></Field>
      </Grid>
      <Field label="Stages (in order)"><input name="stages" defaultValue={s.cycle.stages.join(', ')} /></Field>
    </Form>
  )
}

function ReviewView({ r, back }: { r: Review; back?: () => void }) {
  const s = useS()
  const { role } = useUi()
  const e = emp(s, r.employeeId)!
  const mgr = managerOf(s, e)
  const isSelf = r.employeeId === PERSONAS[role]
  const isMgr = role === 'manager' && !isSelf || role === 'hr'
  const stage = s.cycle.stages[r.stage]
  const set = (fn: (x: Review) => void, action: string, toast?: string) => update((d) => fn(d.reviews.find((y) => y.id === r.id)!), { action, target: e.name }, toast)
  const proposal = s.proposals.find((p) => p.employeeId === e.id && p.status === 'Approved')
  const visibleFeedback = r.feedback.filter((f) => !isSelf || f.shared)
  const ov = overall(s.cycle.method, r)
  return (
    <>
      {!back && <h1 className="mb-4">My review</h1>}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">{back && <Btn kind="ghost" onClick={back}>← All reviews</Btn>}<Who id={e.id} size={44} sub={`${s.cycle.name} · manager ${mgr?.name ?? '—'}`} /></div>
        <div className="flex gap-2">
          {role === 'hr' && r.stage >= 4 && <Btn onClick={() => set((x) => { x.stage = 2 }, 'Reopened review', proposal ? 'Review reopened. The approved pay proposal is unchanged; review it separately.' : 'Review reopened')}><RotateCcw size={15} /> Reopen</Btn>}
          {r.stage < s.cycle.stages.length - 1 && (isMgr || (isSelf && r.stage <= 1)) && <Btn kind="primary" onClick={() => set((x) => { x.stage++ }, `Moved review to ${s.cycle.stages[r.stage + 1]}`, `Moved to ${s.cycle.stages[r.stage + 1]}`)}>Submit {stage.toLowerCase()} <ChevronRight size={15} /></Btn>}
        </div>
      </div>
      <div className="flex gap-1 mb-5 overflow-x-auto">{s.cycle.stages.map((st, i) => <div key={st} className={cx('flex-1 min-w-24 text-center text-[12px] font-semibold rounded-lg py-1.5', i < r.stage ? 'bg-emerald-50 text-emerald-700' : i === r.stage ? 'bg-brand-600 text-white' : 'bg-slate-100 text-muted')}>{st}</div>)}</div>
      {proposal && role === 'hr' && <Callout className="mb-4">A pay change linked to this review was approved on the pay review cycle. Reopening the review won’t change it automatically.</Callout>}
      <Grid cols={2}>
        <div className="space-y-4">
          {r.goals.map((g) => (
            <Card key={g.id} title={g.title}>
              {g.krs.map((k, i) => (
                <div key={i} className="mb-3">
                  <div className="flex justify-between text-[13px] mb-1"><span>{k.text}</span><b>{k.progress}%</b></div>
                  <input type="range" min="0" max="100" step="5" value={k.progress} disabled={!(isSelf || isMgr)} onChange={(ev) => set((x) => { x.goals.find((y) => y.id === g.id)!.krs[i].progress = Number(ev.target.value) }, 'Updated key result')} className="w-full" />
                </div>
              ))}
            </Card>
          ))}
          <Btn onClick={() => openModal('Add objective', <Form onSubmit={(a) => { set((x) => { x.goals.push({ id: uid('g'), title: a.title, krs: [{ text: a.kr, progress: 0 }] }) }, 'Added objective', 'Objective added'); closeModal() }}><Field label="Objective"><input name="title" required /></Field><Field label="Key result"><input name="kr" required /></Field></Form>)}><Plus size={15} /> Add objective</Btn>
        </div>
        <div className="space-y-4">
          <Card title="Ratings">
            <Grid cols={2}>
              <Field label="Self-assessment"><Select value={String(r.self ?? '')} onChange={(v) => set((x) => { x.self = v ? Number(v) : undefined }, 'Recorded self rating')} options={[['', isSelf ? 'Choose…' : 'Not yet'], ...RATING.slice(1).map((t, i) => [String(i + 1), `${i + 1} · ${t}`] as [string, string])]} /></Field>
              <Field label="Manager rating">{isSelf ? <div className="py-2 text-[13.5px]">{r.stage >= 4 && r.manager ? `${r.manager} · ${RATING[r.manager]}` : <span className="text-muted">Shared after approval</span>}</div> : <Select value={String(r.manager ?? '')} onChange={(v) => set((x) => { x.manager = v ? Number(v) : undefined }, 'Recorded manager rating')} options={[['', 'Not yet'], ...RATING.slice(1).map((t, i) => [String(i + 1), `${i + 1} · ${t}`] as [string, string])]} />}</Field>
            </Grid>
            <p className="text-[13px] mt-3">Overall: <b>{ov ?? '—'}</b> <span className="text-muted">({s.cycle.method === 'Manual' ? 'set by manager' : '70% manager, 30% self'})</span></p>
            {s.cycle.method === 'Manual' && isMgr && <Field label="Manual overall"><Select value={String(r.overall ?? '')} onChange={(v) => set((x) => { x.overall = Number(v) }, 'Set overall rating')} options={[['', '—'], '1', '2', '3', '4', '5']} /></Field>}
          </Card>
          <Card title="360 feedback" action={isMgr && <Btn onClick={() => openModal('Add feedback', <FeedbackForm r={r} />)}><MessageSquarePlus size={15} /> Add</Btn>}>
            {visibleFeedback.length ? visibleFeedback.map((f, i) => <div key={i} className="py-2 border-b border-line last:border-0 text-[13.5px]"><Badge>{f.relation}</Badge> {!f.shared && <Badge tone={1}>Manager only</Badge>}<p className="mt-1">“{f.text}”</p></div>) : <p className="text-muted text-[13px]">No feedback {isSelf ? 'shared with you ' : ''}yet.</p>}
            {isSelf && r.feedback.length > visibleFeedback.length && <p className="text-[12px] text-muted mt-2">Some comments are visible to your manager only, as set before they were collected.</p>}
          </Card>
          <Card title="Check-ins" action={(isMgr || isSelf) && <Btn onClick={() => openModal('Record check-in', <Form onSubmit={(a) => { set((x) => { x.checkins.unshift({ date: day(0), note: a.note, evidence: a.evidence || undefined }) }, 'Recorded check-in', 'Check-in saved'); closeModal() }}><Field label="Notes"><textarea name="note" rows={3} required /></Field><Field label="Evidence (file name)"><input name="evidence" placeholder="e.g. Reviewed cases sample.pdf" /></Field></Form>)}><Plus size={15} /> Add</Btn>}>
            {r.checkins.length ? r.checkins.map((c, i) => <div key={i} className="py-2 border-b border-line last:border-0 text-[13.5px]"><b>{fmtLong(c.date)}</b><p>{c.note}</p>{c.evidence && <p className="text-[12px] text-brand-700">📎 {c.evidence}</p>}</div>) : <p className="text-muted text-[13px]">No check-ins yet.</p>}
          </Card>
        </div>
      </Grid>
    </>
  )
}

function FeedbackForm({ r }: { r: Review }) {
  const s = useS()
  return (
    <Form onSubmit={(a) => {
      update((d) => { d.reviews.find((x) => x.id === r.id)!.feedback.push({ from: a.from, relation: a.relation as 'Peer', text: a.text, shared: a.shared === 'on' }) }, { action: 'Recorded 360 feedback', target: r.employeeId }, 'Feedback recorded')
      closeModal()
    }}>
      <Grid cols={2}>
        <Field label="From"><Select name="from" options={active(s).filter((e) => e.id !== r.employeeId).map((e) => [e.id, e.name])} /></Field>
        <Field label="Relationship"><Select name="relation" options={['Peer', 'Direct report', 'Manager']} /></Field>
      </Grid>
      <Field label="Comment"><textarea name="text" rows={3} required /></Field>
      <label className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name="shared" /> Share verbatim with the employee</label>
      <Callout>Decide visibility before collecting comments, and tell reviewers whether their words will be shown.</Callout>
    </Form>
  )
}
