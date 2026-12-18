import { useState } from 'react'
import { CircleCheck, Download, PlugZap, RefreshCw, Unplug, Play } from 'lucide-react'
import { active, emp, ent, hourly, posOf, workedHours } from '../domain'
import { day, downloadText, fmt, fmtStamp, money, stamp, sum, uid } from '../lib'
import { entities } from '../seed'
import { update, useS, useUi } from '../store'
import type { PayRun } from '../types'
import { Payslips, PayComponents } from './hub'
import { Badge, Btn, Callout, Card, closeModal, Grid, openModal, PageHead, Select, Stat, Status, Table, Tabs, Who } from '../ui'

export default function Payroll() {
  const { param } = useUi()
  const [tab, setTab] = useState<'Pay run' | 'Payslips' | 'Pay components' | 'Integration' | 'Field ownership' | 'History' | 'Engine'>(param === 'integration' ? 'Integration' : 'Pay run')
  return (
    <>
      <PageHead title="Payroll" sub="Grove holds the people data. A connected payroll engine calculates pay, tax, leave and super. This screen shows what moves between them and what needs a person." />
      <Tabs tabs={['Pay run', 'Payslips', 'Pay components', 'Integration', 'Field ownership', 'History', 'Engine'] as const} value={tab} onChange={setTab} />
      {tab === 'Payslips' && <SlipBrowser />}
      {tab === 'Pay components' && <PayComponents />}
      {tab === 'Pay run' && <PayRunPrep />}
      {tab === 'Integration' && <Integration />}
      {tab === 'Field ownership' && <Mapping />}
      {tab === 'History' && <History />}
      {tab === 'Engine' && <Engine />}
    </>
  )
}

const TAX = 0.21, SUPER = 0.12

function useLines(entityId: string) {
  const s = useS()
  const people = active(s).filter((e) => posOf(s, e).entityId === entityId && e.status === 'Active')
  return people.map((e) => {
    const ts = s.timesheets.filter((t) => t.employeeId === e.id && t.status === 'Approved')
    const hours = sum(ts.map(workedHours))
    const corr = s.corrections.filter((c) => c.employeeId === e.id && c.status === 'Pending')
    const base = e.payType === 'Salary' ? e.rate / 26 : hours * hourly(e) * (e.type === 'Casual' ? 1 + s.rules.casualLoading : 1)
    const gross = base + sum(corr.map((c) => c.amount))
    return { e, hours, gross, ts, corr, note: corr.length ? corr.map((c) => c.description).join('; ') : e.payType === 'Salary' ? 'Salary, fortnightly' : `${hours.toFixed(2)} approved hours` }
  }).filter((l) => l.gross > 0)
}

function PayRunPrep() {
  const s = useS()
  const [entityId, setEntityId] = useState('ent-venues')
  const lines = useLines(entityId)
  const inEntity = (id: string) => { const e = emp(s, id); return e && posOf(s, e).entityId === entityId }
  const openTs = s.timesheets.filter((t) => t.status === 'Open' && inEntity(t.employeeId))
  const starters = s.onboarding.filter((o) => o.status === 'Active' && inEntity(o.employeeId) && o.tasks.some((t) => t.assignee === 'Payroll' && t.status === 'Open'))
  const exceptions = s.sync.filter((x) => ['Conflict', 'Failed', 'Queued'].includes(x.status) && inEntity(x.employeeId))
  const gross = sum(lines.map((l) => l.gross))
  const checks = [
    { ok: !exceptions.length, text: exceptions.length ? `${exceptions.length} integration exception(s) for this entity` : 'Employee data in sync with the payroll engine' },
    { ok: !openTs.length, text: openTs.length ? `${openTs.length} timesheet(s) not yet approved. They miss this run unless approved before cut-off.` : 'All timesheets resolved' },
    { ok: !starters.length, text: starters.length ? `${starters.length} starter(s) missing tax or super declarations` : 'Starter declarations complete' },
    { ok: true, text: `${s.corrections.filter((c) => c.status === 'Pending' && inEntity(c.employeeId)).length} backdated correction(s) will be included` },
  ]
  const finalise = () => {
    update((d) => {
      const run: PayRun = { id: uid('pr'), period: `${day(-14)} – ${day(-1)}`, paidOn: day(1), entityId, gross, tax: gross * TAX, super: gross * SUPER, net: gross * (1 - TAX), lines: lines.map((l) => ({ employeeId: l.e.id, hours: l.hours, gross: l.gross, note: l.note })), outputs: ['STP Phase 2 pay event', 'ABA bank file', 'SuperStream contribution'] }
      d.runs = d.runs.filter((r) => r.outputs.length)
      d.runs.unshift(run)
      const ids = new Set(lines.flatMap((l) => l.ts.map((t) => t.id)))
      d.timesheets.forEach((t) => { if (ids.has(t.id)) t.status = 'Paid' })
      const cids = new Set(lines.flatMap((l) => l.corr.map((c) => c.id)))
      d.corrections.forEach((c) => { if (cids.has(c.id)) c.status = 'Included' })
    }, { action: 'Authorised pay run', target: ent(entityId)?.name, detail: money(gross) }, 'Pay run authorised. STP, bank and super files generated (simulated).')
    closeModal()
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="w-64"><Select value={entityId} onChange={setEntityId} options={entities.map((e) => [e.id, e.name])} /></div>
        <span className="text-muted text-[13px]">Fortnight {fmt(day(-14))} – {fmt(day(-1))} · Pay date {fmt(day(1))} · Cut-off today 5pm</span>
      </div>
      <Grid cols={4} className="mb-4">
        <Stat label="Employees in run" value={lines.length} />
        <Stat label="Gross (estimate)" value={money(gross)} tone={3} />
        <Stat label={`Super (${SUPER * 100}%)`} value={money(gross * SUPER)} tone={2} />
        <Stat label="PAYG withheld (approx.)" value={money(gross * TAX)} tone={1} />
      </Grid>
      <Grid cols={2}>
        <Card title="Before you run">
          <ul className="space-y-2">{checks.map((c) => <li key={c.text} className="flex gap-2 text-[13.5px]"><CircleCheck size={16} className={c.ok ? 'text-emerald-600 mt-0.5' : 'text-amber-500 mt-0.5'} />{c.text}</li>)}</ul>
          <Btn kind="primary" className="mt-4" onClick={() => openModal('Authorise pay run', (
            <div className="space-y-3 text-[13.5px]">
              <p>Send {lines.length} pay lines totalling <b>{money(gross)}</b> to {ent(entityId)?.payrollEngine} for {ent(entityId)?.name}?</p>
              {checks.some((c) => !c.ok) && <Callout tone="warn">Some checks are not clear. You can still continue, and the exceptions stay on the dashboard.</Callout>}
              <p className="text-muted">The engine calculates final tax, leave and super. This demo uses flat estimates and moves no money.</p>
              <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" onClick={finalise}><Play size={15} /> Authorise</Btn></div>
            </div>
          ))}><Play size={15} /> Review and authorise</Btn>
        </Card>
        <Card title="Pay lines" pad={false}>
          <Table head={['Employee', 'Basis', 'Gross']} rows={lines.map((l) => [<Who id={l.e.id} size={28} />, <span className="text-[12.5px] text-muted">{l.note}</span>, money(l.gross, 2)])} empty="No approved time or salaried staff for this entity." />
        </Card>
      </Grid>
    </>
  )
}

function Integration() {
  const s = useS()
  const label = (f: string) => s.fieldMap.find((x) => x.field === f)?.label ?? f
  const setStatus = (id: string, status: 'Synced' | 'Resolved', note?: string) => update((d) => { const x = d.sync.find((y) => y.id === id)!; x.status = status; x.attempts++; if (note) x.note = note }, { action: status === 'Resolved' ? 'Resolved sync conflict' : 'Retried sync', target: id }, status === 'Resolved' ? 'Conflict resolved' : 'Update delivered')
  const toggle = () => update((d) => {
    d.payrollOnline = !d.payrollOnline
    if (d.payrollOnline) d.sync.forEach((x) => { if (x.status === 'Queued') { x.status = 'Synced'; x.attempts++; x.note = 'Replayed after reconnection' } })
  }, { action: s.payrollOnline ? 'Simulated payroll outage' : 'Payroll engine reconnected' }, s.payrollOnline ? 'Payroll engine is now offline. New changes will queue.' : 'Reconnected. Queued updates were replayed once each.')
  const replayAll = () => update((d) => {
    let sent = 0, skipped = 0
    const seen = new Set(d.sync.filter((x) => x.status === 'Synced').map((x) => x.key))
    d.sync.forEach((x) => { if (x.status === 'Failed' || x.status === 'Queued') { if (seen.has(x.key)) { skipped++; x.status = 'Resolved'; x.note = 'Duplicate skipped (already delivered)' } else if (d.payrollOnline) { x.status = 'Synced'; x.attempts++; seen.add(x.key); sent++ } } })
    d.notices.unshift({ id: uid('no'), at: stamp(), to: 'payroll', text: `Replay finished: ${sent} sent, ${skipped} duplicates skipped.` })
  }, { action: 'Replayed failed and queued updates' }, 'Replay complete. Idempotency keys prevent duplicate employees or changes.')
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Badge tone={s.payrollOnline ? 2 : 4}>{s.payrollOnline ? <PlugZap size={12} /> : <Unplug size={12} />} Ledgerline Payroll {s.payrollOnline ? 'connected' : 'unavailable'}</Badge>
        <Btn onClick={toggle}>{s.payrollOnline ? 'Simulate outage' : 'Reconnect'}</Btn>
        <Btn onClick={replayAll}><RefreshCw size={15} /> Replay failed & queued</Btn>
        <span className="text-[12.5px] text-muted">Two-way sync for mapped fields. Each change carries an idempotency key, so retrying can’t create a second employee or apply a change twice.</span>
      </div>
      <Card pad={false}>
        <Table head={['When', 'Employee', 'Field', 'Change', 'Direction', 'Attempts', 'Status', '']} rows={s.sync.map((x) => [
          <span className="text-[12.5px] whitespace-nowrap">{fmtStamp(x.at)}</span>, <Who id={x.employeeId} size={26} />, label(x.field), <span className="text-[12.5px]">{x.from} → <b>{x.to}</b>{x.note && <span className="block text-muted">{x.note}</span>}</span>, <span className="text-[12px]">{x.direction}</span>, x.attempts, <Status s={x.status} />,
          x.status === 'Conflict' ? <span className="flex gap-1"><Btn kind="link" onClick={() => setStatus(x.id, 'Resolved', 'Kept Grove value (Grove owns this field)')}>Keep Grove</Btn><Btn kind="link" onClick={() => setStatus(x.id, 'Resolved', 'Kept payroll value')}>Keep payroll</Btn></span>
            : x.status === 'Failed' && s.payrollOnline ? <Btn kind="link" onClick={() => setStatus(x.id, 'Synced')}>Retry</Btn> : null,
        ])} />
      </Card>
    </>
  )
}

function Mapping() {
  const s = useS()
  return (
    <Card title="Which system owns each field" pad={false}>
      <Table head={['Field', 'Owner', 'Two-way updates', '']} rows={s.fieldMap.map((f) => [f.label, <Badge tone={f.owner === 'Grove' ? 0 : 3}>{f.owner}</Badge>, f.twoWay ? 'Yes, with conflict detection' : 'One way from owner',
        <Btn kind="link" onClick={() => update((d) => { const x = d.fieldMap.find((y) => y.field === f.field)!; x.owner = x.owner === 'Grove' ? 'Payroll' : 'Grove' }, { action: 'Changed field owner', target: f.label }, `${f.label} is now owned by ${f.owner === 'Grove' ? 'Payroll' : 'Grove'}`)}>Switch owner</Btn>])} />
      <p className="text-[12.5px] text-muted p-4">Changes to Payroll-owned fields made in Grove go to the payroll officer for verification first.</p>
    </Card>
  )
}

function History() {
  const s = useS()
  const aba = (r: PayRun) => ['0                 01GBK       GROVE VENUES PTY LTD      301500DEMO PAY  ' + r.paidOn.replaceAll('-', '').slice(2), ...r.lines.map((l) => `1***-***  ****  50${String(Math.round(l.gross * 0.79 * 100)).padStart(10, '0')}${(emp(s, l.employeeId)?.name ?? '').toUpperCase().padEnd(32)}DEMO`), '7999-999            (simulated file, not a real bank format)'].join('\n')
  return (
    <Card pad={false}>
      <Table head={['Period', 'Entity', 'Paid on', 'Gross', 'Super', 'Outputs', '']} rows={s.runs.filter((r) => r.outputs.length).map((r) => [r.period.split(' – ').map((x) => fmt(x)).join(' – '), ent(r.entityId)?.name, fmt(r.paidOn), money(r.gross), money(r.super), <span className="flex flex-wrap gap-1">{r.outputs.map((o) => <Badge key={o} tone={2}>{o}</Badge>)}</span>,
        r.lines.length ? <Btn kind="link" onClick={() => downloadText(`bank-file-${r.paidOn}.aba.txt`, aba(r))}><Download size={13} /> Bank file</Btn> : null])} />
    </Card>
  )
}

function Engine() {
  return (
    <Grid cols={2}>
      <Card title="Engines by employing entity">
        <Table head={['Entity', 'Engine', 'Connection']} rows={entities.map((e) => [e.name, e.payrollEngine, <Status s="Active" />])} />
        <p className="text-[12.5px] text-muted mt-3">Grove doesn’t calculate pay itself. Each entity connects to an engine chosen for its awards, shift patterns and reporting needs.</p>
      </Card>
      <Card title="Regional outputs confirmed for this setup">
        <Table head={['Output', 'Who submits', 'Status']} rows={[
          ['STP Phase 2 (ATO)', 'Payroll engine', <Status s="Active" />], ['ABA bank payment file', 'Payroll officer uploads', <Status s="Active" />], ['SuperStream contributions', 'Payroll engine via clearing house', <Status s="Active" />],
          ['Payday filing (NZ)', '—', <Badge>Not used</Badge>], ['KiwiSaver (NZ)', '—', <Badge>Not used</Badge>],
        ]} />
      </Card>
    </Grid>
  )
}

function SlipBrowser() {
  const s = useS()
  const [id, setId] = useState('e-mia')
  return (
    <>
      <div className="w-64 mb-3"><Select value={id} onChange={setId} options={active(s).map((e) => [e.id, e.name])} /></div>
      <Payslips key={id} employeeId={id} />
    </>
  )
}
