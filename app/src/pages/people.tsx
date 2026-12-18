import { useState } from 'react'
import { ArrowRightLeft, Download, Eye, Lock, Pencil, Upload, UserPlus } from 'lucide-react'
import { pushToPayroll, requestLeave } from '../actions'
import { active, annual, canSee, credStatus, emp, ent, gaps, grade, loc, managerOf, onLeave, pos, posOf, startOnboarding, teamOf, transferImpact, visible } from '../domain'
import { day, downloadText, fmt, fmtLong, money, toCsv, uid } from '../lib'
import { locations, PERSONAS } from '../seed'
import { go, getS, notify, update, useS, useUi } from '../store'
import type { Employee, EmploymentType } from '../types'
import { Payslips } from './hub'
import { LeaveBalances } from './leave'
import { Avatar, Badge, Btn, Callout, Card, closeModal, Field, Form, Grid, openModal, PageHead, Select, Status, Table, Tabs, Who } from '../ui'

export function Directory() {
  const s = useS()
  const { role } = useUi()
  const [q, setQ] = useState('')
  const [site, setSite] = useState('All')
  const [type, setType] = useState('All')
  const [showLeft, setShowLeft] = useState(false)
  const list = visible(s, role)
    .filter((e) => showLeft || e.status !== 'Terminated')
    .filter((e) => site === 'All' || posOf(s, e).locationId === site)
    .filter((e) => type === 'All' || e.type === type)
    .filter((e) => (e.name + posOf(s, e).title).toLowerCase().includes(q.toLowerCase()))
  const exportCsv = () => downloadText('grove-people.csv', toCsv([['Name', 'Position', 'Department', 'Location', 'Type', 'Start', 'Status'], ...list.map((e) => [e.name, posOf(s, e).title, posOf(s, e).dept, loc(posOf(s, e).locationId)?.name, e.type, e.start, e.status])]), 'text/csv')
  return (
    <>
      <PageHead title="People" sub={role === 'manager' ? 'Your team. Access follows the reporting line, so people outside your team are hidden.' : `${active(s).length} current employees across ${locations.length} sites and 2 employing entities.`}>
        {role === 'hr' && <Btn onClick={exportCsv}><Download size={15} /> Export CSV</Btn>}
        {role === 'hr' && <Btn kind="primary" onClick={() => openModal('Add employee', <AddEmployee />)}><UserPlus size={15} /> Add employee</Btn>}
      </PageHead>
      <div className="flex flex-wrap gap-2 mb-4">
        <input className="!w-64" placeholder="Filter by name or position" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="w-48"><Select value={site} onChange={setSite} options={[['All', 'All sites'], ...locations.map((l) => [l.id, l.name] as [string, string])]} /></div>
        <div className="w-40"><Select value={type} onChange={setType} options={[['All', 'All types'], 'Full-time', 'Part-time', 'Casual']} /></div>
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={showLeft} onChange={(e) => setShowLeft(e.target.checked)} /> Include former employees</label>
      </div>
      <Card pad={false}>
        <Table
          head={['Employee', 'Location', 'Type', 'Manager', 'Status']}
          rows={list.map((e) => [
            <Who id={e.id} sub={posOf(s, e).title + (e.secondary ? ` + ${pos(s, e.secondary.positionId)?.title}` : '')} />,
            loc(posOf(s, e).locationId)?.name,
            e.type,
            managerOf(s, e)?.name ?? '—',
            <Status s={e.status === 'Active' && onLeave(s, e.id, day(0)) ? 'On leave' : e.status} />,
          ])}
        />
      </Card>
    </>
  )
}

function AddEmployee() {
  const s = getS()
  return (
    <Form submit="Create record and start onboarding" onSubmit={(a) => {
      if (!a.name.includes(' ')) return 'Enter a first and last name.'
      const id = uid('e')
      update((d) => {
        const p = pos(d, a.positionId)!
        const e: Employee = { id, name: a.name, gender: a.gender as 'F' | 'M', email: a.name.toLowerCase().replace(' ', '.') + '@grove.example', phone: '', address: '', emergency: '', bank: '', positionId: p.id, type: a.type as EmploymentType, status: 'Onboarding', start: a.start, payType: a.type === 'Casual' ? 'Hourly' : 'Salary', rate: Number(a.rate), contracted: a.type === 'Full-time' ? 38 : a.type === 'Part-time' ? 24 : 20, credentials: [], skills: {}, performance: 2, potential: 2, flightRisk: 'Low', availability: [1, 2, 3, 4, 5] }
        d.employees.push(e)
        startOnboarding(d, e)
      }, { action: 'Created employee record', target: id }, 'Employee created and onboarding started')
      closeModal()
      go('onboarding')
    }}>
      <Field label="Full name"><input name="name" required /></Field>
      <Grid cols={2}>
        <Field label="Position"><Select name="positionId" options={s.positions.map((p) => [p.id, p.title])} /></Field>
        <Field label="Employment type"><Select name="type" options={['Full-time', 'Part-time', 'Casual']} /></Field>
        <Field label="Start date"><input name="start" type="date" defaultValue={day(14)} required /></Field>
        <Field label="Pay (annual salary or hourly rate)"><input name="rate" type="number" min="1" step="0.01" defaultValue="65000" required /></Field>
        <Field label="Gender (for pay equity reporting)"><Select name="gender" options={[['F', 'Woman'], ['M', 'Man']]} /></Field>
      </Grid>
      <Callout>The onboarding workflow is chosen from the position’s department, location and entity. Learning is assigned by the same rules.</Callout>
    </Form>
  )
}

export function LeaveForm({ employeeId }: { employeeId: string }) {
  return (
    <Form submit="Submit for approval" onSubmit={(a) => {
      const days = Number(a.days)
      if (days < 1) return 'Enter at least one day.'
      requestLeave(employeeId, a.kind, a.from, days, a.note)
      closeModal()
    }}>
      <Grid cols={2}>
        <Field label="Leave type"><Select name="kind" options={['Annual leave', 'Personal leave', 'Unpaid leave', 'Long service leave']} /></Field>
        <Field label="First day"><input type="date" name="from" defaultValue={day(7)} required /></Field>
        <Field label="Days"><input type="number" name="days" min="1" max="60" defaultValue="1" required /></Field>
        <Field label="Note (optional)"><input name="note" /></Field>
      </Grid>
      <Callout>Your manager approves leave. Approved leave opens any shifts you were rostered on so they can be covered.</Callout>
    </Form>
  )
}

const SELF_FIELDS: { field: keyof Employee; label: string; verify: boolean }[] = [
  { field: 'phone', label: 'Mobile', verify: false },
  { field: 'address', label: 'Home address', verify: false },
  { field: 'emergency', label: 'Emergency contact', verify: false },
  { field: 'bank', label: 'Bank account', verify: true },
  { field: 'name', label: 'Legal name', verify: true },
]

function EditDetails({ e }: { e: Employee }) {
  return (
    <Form submit="Save changes" onSubmit={(a) => {
      let instant = 0, pending = 0
      update((d) => {
        const x = emp(d, e.id)!
        for (const f of SELF_FIELDS) {
          const v = a[f.field as string]
          const old = String(x[f.field] ?? '')
          if (v === undefined || v === old) continue
          if (f.verify) { d.changes.unshift({ id: uid('cr'), employeeId: e.id, field: f.field as string, label: f.label, from: old, to: v, verify: true, status: 'Pending', created: day(0) }); pending++ }
          else { (x as unknown as Record<string, string>)[f.field as string] = v; pushToPayroll(d, x, f.field as string, old, v); instant++ }
        }
      }, { action: 'Updated own profile', target: e.id })
      savedToast(instant, pending)
      closeModal()
    }}>
      {SELF_FIELDS.map((f) => (
        <Field key={f.field} label={f.label} hint={f.verify ? <span className="text-amber-700">Needs verification before it takes effect</span> : 'Updates straight away'}>
          <input name={f.field} defaultValue={String(e[f.field] ?? '')} />
        </Field>
      ))}
    </Form>
  )
}
const savedToast = (instant: number, pending: number) => {
  const parts = [instant ? `${instant} change${instant > 1 ? 's' : ''} saved` : '', pending ? `${pending} sent for verification` : ''].filter(Boolean)
  notify(parts.length ? parts.join(' · ') : 'No changes')
}

function TransferForm({ e }: { e: Employee }) {
  const s = useS()
  const [to, setTo] = useState(s.positions.find((p) => p.id !== e.positionId && p.title.startsWith('Venue Attendant'))?.id ?? s.positions[0].id)
  const [eff, setEff] = useState(day(7))
  const impact = transferImpact(s, e, to)
  return (
    <div className="space-y-4">
      <Grid cols={2}>
        <Field label="New position"><Select value={to} onChange={setTo} options={s.positions.filter((p) => p.id !== e.positionId).map((p) => [p.id, `${p.title} · ${loc(p.locationId)?.name}`])} /></Field>
        <Field label="Effective date"><input type="date" value={eff} onChange={(x) => setEff(x.target.value)} /></Field>
      </Grid>
      <div className="grid md:grid-cols-2 gap-3">
        <div className="rounded-xl bg-emerald-50 p-3.5"><h3 className="text-emerald-900 mb-2">Changes automatically</h3><ul className="list-disc pl-4 space-y-1 text-[13px] text-emerald-900">{impact.auto.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div className="rounded-xl bg-amber-50 p-3.5"><h3 className="text-amber-900 mb-2">Needs a decision</h3><ul className="list-disc pl-4 space-y-1 text-[13px] text-amber-900">{impact.approval.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
      <div className="flex justify-end gap-2">
        <Btn onClick={closeModal}>Cancel</Btn>
        <Btn kind="primary" onClick={() => {
          update((d) => { d.transfers.unshift({ id: uid('tr'), employeeId: e.id, fromPositionId: e.positionId, toPositionId: to, effective: eff, status: 'Pending', reason: 'Requested by HR' }) }, { action: 'Requested transfer', target: e.id }, 'Transfer sent to Approvals')
          closeModal()
        }}>Submit transfer</Btn>
      </div>
    </div>
  )
}

function AddCredential({ e }: { e: Employee }) {
  return (
    <Form submit="Upload" onSubmit={(a) => {
      update((d) => {
        const x = emp(d, e.id)!
        x.credentials = x.credentials.filter((c) => c.name !== a.name)
        x.credentials.push({ name: a.name, expires: a.expires || undefined, evidence: true })
      }, { action: 'Uploaded credential evidence', target: e.id, detail: a.name }, 'Evidence uploaded')
      closeModal()
    }}>
      <Field label="Credential"><Select name="name" options={['RSA', 'First Aid', 'Forklift Licence', 'Food Safety Supervisor', 'Incident Management', 'Working with Children Check']} /></Field>
      <Field label="Expiry date"><input type="date" name="expires" defaultValue={day(365 * 3)} /></Field>
      <Field label="Evidence file"><input type="file" /></Field>
      <Callout>Files stay in your browser in this demo. In a live system they’d be stored against the document category.</Callout>
    </Form>
  )
}

export function Profile({ self = false }: { self?: boolean }) {
  const s = useS()
  const { role, param } = useUi()
  const id = self ? PERSONAS[role] : param ?? PERSONAS[role]
  const e = emp(s, id)
  const [tab, setTab] = useState('Overview')
  if (!e || !canSee(s, role, e.id)) return <Callout tone="lock">You don’t have access to this record.</Callout>
  const p = posOf(s, e)
  const mine = e.id === PERSONAS[role]
  const seePay = role === 'hr' || role === 'payroll' || mine
  const mgr = managerOf(s, e)
  const pending = s.changes.filter((c) => c.employeeId === e.id && c.status === 'Pending')
  const enrol = s.enrolments.filter((x) => x.employeeId === e.id)
  const viewers = [
    ['HR administrators', 'Full record'], ['Payroll officers', 'Full record (pay and bank fields)'],
    [mgr ? `${mgr.name} (manager)` : 'Manager', 'Profile, roster, learning, performance. No bank or pay details.'],
    ...(managerOf(s, mgr ?? e) && mgr ? [[`${managerOf(s, mgr)!.name} (manager’s manager)`, 'Same as manager']] : []),
    [e.name, 'Own record'],
  ]
  return (
    <>
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <Avatar e={e} size={64} />
        <div className="flex-1 min-w-0">
          <h1>{e.name}</h1>
          <p className="text-muted">{p.title} · {loc(p.locationId)?.name} · {e.type}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {mine && <Btn kind="primary" onClick={() => openModal('Update my details', <EditDetails e={e} />)}><Pencil size={15} /> Update my details</Btn>}
          {mine && <Btn onClick={() => openModal('Request leave', <LeaveForm employeeId={e.id} />)}>Request leave</Btn>}
          {role === 'hr' && !mine && e.status !== 'Terminated' && <Btn onClick={() => openModal(`Transfer ${e.name}`, <TransferForm e={e} />, true)}><ArrowRightLeft size={15} /> Transfer</Btn>}
        </div>
      </div>
      {pending.length > 0 && <Callout tone="warn" className="mb-4">{pending.length} change{pending.length > 1 ? 's' : ''} waiting for verification: {pending.map((c) => c.label).join(', ')}.</Callout>}
      <Tabs tabs={['Overview', 'Employment', 'Credentials', 'Learning', 'Pay', ...(seePay && s.modules.payroll ? ['Payslips'] : []), 'Leave', 'Documents', 'Access']} value={tab} onChange={setTab} />
      {tab === 'Payslips' && <Payslips employeeId={e.id} />}
      {tab === 'Leave' && <LeaveBalances employeeId={e.id} />}
      {tab === 'Documents' && <Card pad={false}><Table head={['Document', 'Type', 'Expires', 'Updated']} rows={s.docs.filter((d) => d.employeeId === e.id).map((d) => [d.title, d.kind ?? d.folder, d.expires ? fmtLong(d.expires) : '—', fmt(d.updated)])} empty="No documents on file." /></Card>}
      {tab === 'Overview' && (
        <Grid cols={2}>
          <Card title="Personal details">
            <dl className="grid grid-cols-[150px_1fr] gap-y-2.5 text-[13.5px]">
              <dt className="text-muted">Email</dt><dd>{e.email}</dd>
              <dt className="text-muted">Mobile</dt><dd>{e.phone || '—'}</dd>
              <dt className="text-muted">Home address</dt><dd>{e.address || '—'}</dd>
              <dt className="text-muted">Emergency contact</dt><dd>{e.emergency || '—'}</dd>
              <dt className="text-muted">Bank account</dt><dd>{seePay ? e.bank : <span className="text-muted"><Lock size={12} className="inline" /> Hidden for your role</span>}</dd>
            </dl>
          </Card>
          <Card title="Recognition and goals">
            {s.posts.filter((x) => x.to === e.id).slice(0, 2).map((x) => <p key={x.id} className="text-[13.5px] mb-2"><Badge tone={2}>{x.badge}</Badge> “{x.text}”</p>)}
            {s.reviews.find((r) => r.employeeId === e.id)?.goals.map((g) => <p key={g.id} className="text-[13.5px] text-muted">• {g.title}</p>)}
          </Card>
        </Grid>
      )}
      {tab === 'Employment' && (
        <Card>
          <dl className="grid grid-cols-[180px_1fr] gap-y-2.5 text-[13.5px]">
            <dt className="text-muted">Position</dt><dd>{p.title} <span className="text-muted">· {p.gradeId}</span></dd>
            {e.secondary && <><dt className="text-muted">Second position</dt><dd>{pos(s, e.secondary.positionId)?.title} · {e.secondary.hours}h/week</dd></>}
            <dt className="text-muted">Department</dt><dd>{p.dept}</dd>
            <dt className="text-muted">Location · cost centre</dt><dd>{loc(p.locationId)?.name} · {loc(p.locationId)?.costCentre}</dd>
            <dt className="text-muted">Employing entity</dt><dd>{ent(p.entityId)?.name}</dd>
            <dt className="text-muted">Manager</dt><dd>{mgr ? <Who id={mgr.id} /> : '—'}</dd>
            <dt className="text-muted">Employment type</dt><dd>{e.type} · {e.contracted}h/week</dd>
            <dt className="text-muted">Start date</dt><dd>{fmtLong(e.start)}</dd>
            {e.end && <><dt className="text-muted">End date</dt><dd>{fmtLong(e.end)} · {e.exitReason}</dd></>}
            {teamOf(s, e.id).length > 0 && <><dt className="text-muted">Team</dt><dd>{teamOf(s, e.id).length} people</dd></>}
          </dl>
          <h3 className="mt-6 mb-2">History</h3>
          <ul className="text-[13px] text-muted space-y-1">
            {s.transfers.filter((t) => t.employeeId === e.id).map((t) => <li key={t.id}>{fmtLong(t.effective)} · Transfer {pos(s, t.fromPositionId)?.title} → {pos(s, t.toPositionId)?.title} · <Status s={t.status} /></li>)}
            <li>{fmtLong(e.start)} · Started as {p.title}</li>
          </ul>
        </Card>
      )}
      {tab === 'Credentials' && (
        <Card title="Required for this role" action={(mine || role === 'hr') && <Btn onClick={() => openModal('Upload credential', <AddCredential e={e} />)}><Upload size={15} /> Upload evidence</Btn>}>
          <Table head={['Credential', 'Expires', 'Evidence', 'Status']} rows={[
            ...gaps(s, e).map((g) => [g.name, fmtLong(g.expires), g.status === 'Missing' ? '—' : g.status === 'No evidence' ? 'Not uploaded' : 'On file', <Status s={g.status} />]),
            ...e.credentials.filter((c) => !p.requires.includes(c.name)).map((c) => [c.name + ' (additional)', fmtLong(c.expires), c.evidence ? 'On file' : 'Not uploaded', <Status s={credStatus(c.expires)} />]),
          ]} empty="No credentials required for this position." />
        </Card>
      )}
      {tab === 'Learning' && (
        <Card pad={false}>
          <Table head={['Course', 'Version', 'Due', 'Status', 'Score']} rows={enrol.map((x) => [s.courses.find((c) => c.id === x.courseId)?.title, 'v' + x.version, fmt(x.due), <Status s={x.status === 'Complete' ? 'Complete' : x.due < day(0) ? 'Overdue' : x.status} />, x.score ? x.score + '%' : '—'])} />
        </Card>
      )}
      {tab === 'Pay' && (seePay ? (
        <Card>
          <dl className="grid grid-cols-[180px_1fr] gap-y-2.5 text-[13.5px]">
            <dt className="text-muted">Pay basis</dt><dd>{e.payType === 'Salary' ? `${money(e.rate)} per year` : `${money(e.rate, 2)} per hour`}{e.type === 'Casual' && ' + 25% casual loading'}</dd>
            <dt className="text-muted">Annualised</dt><dd>{money(annual(e))}</dd>
            <dt className="text-muted">Band</dt><dd>{grade(p.gradeId)?.name} · {money(grade(p.gradeId)!.min)} – {money(grade(p.gradeId)!.max)}</dd>
            <dt className="text-muted">Payroll engine</dt><dd>{ent(p.entityId)?.payrollEngine} (connected)</dd>
          </dl>
        </Card>
      ) : <Callout tone="lock">Pay details are restricted to HR, payroll and the employee. Managers see pay only through a pay review cycle.</Callout>)}
      {tab === 'Access' && (
        <Card title="Who can see this record">
          <Table head={['Viewer', 'What they can see']} rows={viewers.map(([a, b]) => [<span className="flex items-center gap-2"><Eye size={14} className="text-muted" /> {a}</span>, b])} />
          <p className="text-[12.5px] text-muted mt-3">Manager access follows the position hierarchy. When this person transfers, the new manager gains access and the old manager loses it on the effective date.</p>
        </Card>
      )}
    </>
  )
}

