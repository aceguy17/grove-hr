// Small-business features: company feed, benefits enrolment, payslips and pay components, live attendance,
// plan and add-on modules, integrations catalogue, HR budget, careers portal, interviews and ad hoc reviews.
import { useState } from 'react'
import { Download, Fingerprint, Globe, Heart, MapPin, MessageSquare, Monitor, Pin, Plus, Send, Upload } from 'lucide-react'
import { active, annual, emp, posOf, teamOf } from '../domain'
import { addDays, day, downloadText, fmt, fmtLong, fmtStamp, money, stamp, sum, uid } from '../lib'
import { PERSONAS } from '../seed'
import { MODULES, type BenefitEnrolment, type FeedPost, type PayComponent } from '../seed-extra'
import { update, useS, useUi } from '../store'
import type { State } from '../seed'
import { Avatar, Badge, Bar, Btn, Callout, Card, closeModal, cx, Empty, Field, Form, Grid, HBars, openModal, PageHead, Select, Stat, Status, Table, Who } from '../ui'

const ago = (iso: string) => { const h = (Date.now() - new Date(iso).getTime()) / 3600e3; return h < 1 ? 'just now' : h < 24 ? `${Math.round(h)}h ago` : `${Math.round(h / 24)}d ago` }

/* --------------------------------- Feed --------------------------------- */

export function Feed({ compact = false }: { compact?: boolean }) {
  const s = useS()
  const { role } = useUi()
  const me = PERSONAS[role]
  const [text, setText] = useState('')
  const [kind, setKind] = useState<FeedPost['kind']>('Post')
  const posts = [...s.feed].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at.localeCompare(a.at)).slice(0, compact ? 3 : 50)
  const set = (id: string, fn: (p: FeedPost) => void) => update((d) => fn(d.feed.find((x) => x.id === id)!))
  return (
    <div className="space-y-3">
      {!compact && (
        <Card>
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Share an update with the company" />
          <div className="flex items-center justify-between mt-2 gap-2">
            {role === 'hr' ? <div className="w-48"><Select value={kind} onChange={(v) => setKind(v as FeedPost['kind'])} options={['Post', 'Announcement']} /></div> : <span />}
            <Btn kind="primary" disabled={!text.trim()} onClick={() => { update((d) => { d.feed.unshift({ id: uid('fd'), authorId: me, kind, text, at: stamp(), likes: [], comments: [], audience: 'Everyone', pinned: kind === 'Announcement' }); if (kind === 'Announcement') d.notices.unshift({ id: uid('no'), at: stamp(), to: 'all', text: `Announcement: ${text.slice(0, 60)}`, page: 'feed' }) }, { action: `Posted ${kind.toLowerCase()}` }, kind === 'Announcement' ? 'Announcement published to everyone' : 'Posted'); setText('') }}><Send size={14} /> Post</Btn>
          </div>
        </Card>
      )}
      {posts.map((p) => {
        const a = emp(s, p.authorId)
        const liked = p.likes.includes(me)
        return (
          <Card key={p.id} className={cx(p.kind === 'Announcement' && 'border-brand-200')}>
            <div className="flex items-start gap-3">
              <Avatar e={a} size={36} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap"><b className="text-[13.5px]">{a?.name}</b>{p.kind === 'Announcement' && <Badge tone={0}>Announcement</Badge>}{p.pinned && <Pin size={13} className="text-brand-600" />}<span className="text-[12px] text-muted">{ago(p.at)}</span></div>
                <p className="text-[13.5px] mt-1 whitespace-pre-wrap">{p.text}</p>
                <div className="flex items-center gap-4 mt-2 text-[12.5px] text-muted">
                  <button type="button" className={cx('flex items-center gap-1', liked && 'text-rose-600')} onClick={() => set(p.id, (x) => { x.likes = liked ? x.likes.filter((l) => l !== me) : [...x.likes, me] })}><Heart size={14} fill={liked ? 'currentColor' : 'none'} /> {p.likes.length}</button>
                  <span className="flex items-center gap-1"><MessageSquare size={14} /> {p.comments.length}</span>
                  {role === 'hr' && !compact && <button type="button" onClick={() => set(p.id, (x) => { x.pinned = !x.pinned })}>{p.pinned ? 'Unpin' : 'Pin'}</button>}
                </div>
                {!compact && p.comments.map((c, i) => <div key={i} className="mt-2 text-[13px] bg-slate-50 rounded-lg px-3 py-1.5"><b>{emp(s, c.authorId)?.name}</b> {c.text}</div>)}
                {!compact && <CommentBox onSend={(t) => set(p.id, (x) => { x.comments.push({ authorId: me, text: t }) })} />}
              </div>
            </div>
          </Card>
        )
      })}
    </div>
  )
}

function CommentBox({ onSend }: { onSend: (t: string) => void }) {
  const [t, setT] = useState('')
  return <form className="flex gap-2 mt-2" onSubmit={(e) => { e.preventDefault(); if (t.trim()) { onSend(t); setT('') } }}><input value={t} onChange={(e) => setT(e.target.value)} placeholder="Write a comment" className="!py-1.5" /><Btn type="submit" disabled={!t.trim()}>Reply</Btn></form>
}

export function FeedPage() {
  return (
    <>
      <PageHead title="Company feed" sub="Announcements from leadership and HR, plus posts from across the business. Announcements notify everyone and can be pinned." />
      <div className="max-w-2xl"><Feed /></div>
    </>
  )
}

/* ------------------------------- Benefits ------------------------------- */

export function BenefitsEnrol() {
  const s = useS()
  const { role } = useUi()
  const me = PERSONAS[role]
  const mine = s.benefitEnrolments.filter((x) => x.employeeId === me)
  const tierX = { Single: 1, Couple: 1.8, Family: 2.4 }
  const cost = (en: BenefitEnrolment) => { const p = s.benefitPlans.find((x) => x.id === en.planId)!; return p.monthly * tierX[en.tier] }
  return (
    <div className="space-y-4">
      {s.openEnrolment.open ? <Callout>Open enrolment is open until {fmtLong(s.openEnrolment.closes)}. Changes take effect from the next pay period and the employee share is deducted pre-tax where allowed.</Callout> : <Callout tone="lock">Open enrolment is closed. You can change plans after a life event through the help desk.</Callout>}
      <Grid cols={2}>
        <Card title="Plans" pad={false}>
          <Table head={['Plan', 'Type', 'Provider', 'Monthly', 'Employer pays', '']} rows={s.benefitPlans.map((p) => {
            const on = mine.find((x) => x.planId === p.id)
            return [<b>{p.name}</b>, p.type, p.provider, p.monthly ? money(p.monthly) : '—', p.employerShare ? `${Math.round(p.employerShare * 100)}%` : '—',
              on ? <Btn kind="link" disabled={!s.openEnrolment.open} onClick={() => update((d) => { d.benefitEnrolments = d.benefitEnrolments.filter((x) => !(x.employeeId === me && x.planId === p.id)) }, { action: 'Left benefit plan', detail: p.name }, `Left ${p.name}`)}>Leave</Btn>
                : <Btn kind="link" disabled={!s.openEnrolment.open} onClick={() => openModal(`Enrol in ${p.name}`, <Form submit="Enrol" onSubmit={(a) => { update((d) => { d.benefitEnrolments.push({ employeeId: me, planId: p.id, tier: a.tier as BenefitEnrolment['tier'], since: day(0) }) }, { action: 'Enrolled in benefit plan', detail: p.name }, `Enrolled in ${p.name}`); closeModal() }}><p className="text-[13px] text-muted">{p.cover}</p><Field label="Cover"><Select name="tier" options={['Single', 'Couple', 'Family']} /></Field></Form>)}>Enrol</Btn>]
          })} />
        </Card>
        <Card title="My benefits" action={<Btn onClick={() => openModal('Submit a claim', <ClaimForm />)} disabled={!mine.length}><Plus size={14} /> Claim</Btn>}>
          {mine.length ? mine.map((en) => { const p = s.benefitPlans.find((x) => x.id === en.planId)!; const c = cost(en); return <div key={p.id} className="flex justify-between py-2 border-b border-line last:border-0 text-[13.5px]"><span>{p.name} · {en.tier}</span><span className="text-muted">You pay {money(c * (1 - p.employerShare))}/mo</span></div> }) : <Empty>Not enrolled in any plan.</Empty>}
          <h3 className="mt-4 mb-2">My claims</h3>
          <Table head={['Plan', 'Amount', 'Status']} rows={s.benefitClaims.filter((c) => c.employeeId === me).map((c) => [s.benefitPlans.find((p) => p.id === c.planId)?.name, money(c.amount, 2), <Status s={c.status} />])} empty="No claims." />
        </Card>
      </Grid>
      {role === 'hr' && (
        <Card title="Administration" action={<Btn onClick={() => update((d) => { d.openEnrolment.open = !d.openEnrolment.open; d.openEnrolment.closes = addDays(day(0), 14) }, { action: s.openEnrolment.open ? 'Closed open enrolment' : 'Opened enrolment window' }, s.openEnrolment.open ? 'Enrolment closed' : 'Enrolment open for 14 days')}>{s.openEnrolment.open ? 'Close enrolment' : 'Open enrolment'}</Btn>}>
          <Grid cols={3}>
            <Stat label="Enrolments" value={s.benefitEnrolments.length} />
            <Stat label="Employer cost / month" value={money(sum(s.benefitEnrolments.map((en) => cost(en) * s.benefitPlans.find((p) => p.id === en.planId)!.employerShare)))} tone={3} />
            <Stat label="Claims to review" value={s.benefitClaims.filter((c) => c.status === 'Submitted').length} tone={1} />
          </Grid>
          <Table head={['Employee', 'Plan', 'Amount', 'Note', 'Status', '']} rows={s.benefitClaims.map((c) => [<Who id={c.employeeId} size={26} />, s.benefitPlans.find((p) => p.id === c.planId)?.name, money(c.amount, 2), c.note, <Status s={c.status} />,
            c.status === 'Submitted' ? <Btn kind="link" onClick={() => update((d) => { d.benefitClaims.find((x) => x.id === c.id)!.status = 'Approved' }, { action: 'Approved benefit claim' }, 'Claim approved')}>Approve</Btn> : null])} />
        </Card>
      )}
    </div>
  )
}

function ClaimForm() {
  const s = useS()
  const { role } = useUi()
  const plans = s.benefitEnrolments.filter((x) => x.employeeId === PERSONAS[role]).map((x) => s.benefitPlans.find((p) => p.id === x.planId)!)
  return (
    <Form submit="Submit claim" onSubmit={(a) => { if (!(Number(a.amount) > 0)) return 'Enter an amount.'; update((d) => { d.benefitClaims.unshift({ id: uid('bc'), employeeId: PERSONAS[role], planId: a.planId, amount: Number(a.amount), note: a.note, status: 'Submitted', at: day(0) }) }, { action: 'Submitted benefit claim' }, 'Claim submitted'); closeModal() }}>
      <Field label="Plan"><Select name="planId" options={plans.map((p) => [p.id, p.name])} /></Field>
      <Grid cols={2}><Field label="Amount"><input name="amount" type="number" step="0.01" /></Field><Field label="What for"><input name="note" /></Field></Grid>
    </Form>
  )
}

/* ------------------------- Payslips and components ------------------------ */

const TAX = 0.21, SUPER = 0.12

export function payslip(s: State, employeeId: string, n: number) {
  const e = emp(s, employeeId)!
  const end = addDays(day(0), -((n * 14) + 4))
  const base = annual(e) / 26
  const comps = s.payComponents.filter((c) => c.employeeId === e.id && (c.recurring || n === 0))
  const earn = comps.filter((c) => c.kind === 'Allowance' || c.kind === 'Bonus' || c.kind === 'Commission')
  const ded = comps.filter((c) => c.kind === 'Deduction' || c.kind === 'Loan repayment')
  const gross = base + sum(earn.map((c) => c.amount))
  const tax = gross * TAX
  const net = gross - tax - sum(ded.map((c) => c.amount))
  return { e, start: addDays(end, -13), end, paid: addDays(end, 4), base, earn, ded, gross, tax, net, sup: base * SUPER }
}

export function Payslips({ employeeId }: { employeeId: string }) {
  const s = useS()
  const slips = [0, 1, 2, 3].map((n) => payslip(s, employeeId, n))
  const [sel, setSel] = useState(0)
  const p = slips[sel]
  const text = () => [`PAYSLIP · ${p.e.name}`, `Period ${p.start} to ${p.end} · paid ${p.paid}`, '', `Base pay            ${money(p.base, 2)}`, ...p.earn.map((c) => `${c.label.padEnd(20)}${money(c.amount, 2)}`), `Gross               ${money(p.gross, 2)}`, `PAYG tax            -${money(p.tax, 2)}`, ...p.ded.map((c) => `${c.label.padEnd(20)}-${money(c.amount, 2)}`), `Net pay             ${money(p.net, 2)}`, `Super (employer)    ${money(p.sup, 2)}`, '', 'Demo document generated by Grove. Not a real payslip.'].join('\n')
  return (
    <div className="grid lg:grid-cols-[240px_1fr] gap-4">
      <Card pad={false}>{slips.map((x, i) => <button key={i} type="button" onClick={() => setSel(i)} className={cx('w-full text-left px-4 py-3 border-b border-line last:border-0 text-[13.5px]', sel === i ? 'bg-brand-50' : 'hover:bg-slate-50')}><b>Paid {fmt(x.paid)}</b><div className="text-muted text-[12px]">{money(x.net, 2)} net</div></button>)}</Card>
      <Card title={`Payslip · ${fmt(p.start)} – ${fmt(p.end)}`} action={<Btn onClick={() => downloadText(`payslip-${p.e.name.replace(/ /g, '-')}-${p.end}.txt`, text())}><Download size={14} /> Download</Btn>}>
        <Table head={['Item', 'Amount']} rows={[
          ['Base pay', money(p.base, 2)], ...p.earn.map((c) => [`${c.label} (${c.kind.toLowerCase()})`, money(c.amount, 2)]), [<b>Gross</b>, <b>{money(p.gross, 2)}</b>],
          ['PAYG withholding', '−' + money(p.tax, 2)], ...p.ded.map((c) => [c.label, '−' + money(c.amount, 2)]), [<b>Net pay</b>, <b>{money(p.net, 2)}</b>], ['Superannuation (employer, not deducted)', money(p.sup, 2)],
        ]} />
        <p className="text-[12px] text-muted mt-2">Payslips are produced by the connected payroll engine and published here. Figures in this demo are estimates.</p>
      </Card>
    </div>
  )
}

export function PayComponents() {
  const s = useS()
  return (
    <Card title="Allowances, deductions, bonuses and loans" pad={false} action={<Btn onClick={() => openModal('Add pay component', <Form submit="Add" onSubmit={(a) => { update((d) => { d.payComponents.push({ id: uid('pc'), employeeId: a.employeeId, kind: a.kind as PayComponent['kind'], label: a.label, amount: Number(a.amount), recurring: !!a.recurring }) }, { action: 'Added pay component', target: emp(s, a.employeeId)?.name, detail: a.label }, 'Added. It will flow to the next pay run.'); closeModal() }}>
      <Grid cols={2}><Field label="Employee"><Select name="employeeId" options={active(s).map((e) => [e.id, e.name])} /></Field><Field label="Type"><Select name="kind" options={['Allowance', 'Deduction', 'Bonus', 'Commission', 'Loan repayment']} /></Field><Field label="Label"><input name="label" required /></Field><Field label="Amount per pay"><input name="amount" type="number" step="0.01" required /></Field></Grid>
      <label className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name="recurring" defaultChecked /> Recurring every pay</label>
    </Form>)}><Plus size={14} /> Add</Btn>}>
      <Table head={['Employee', 'Type', 'Label', 'Amount', 'Frequency', '']} rows={s.payComponents.map((c) => [<Who id={c.employeeId} size={26} />, <Badge tone={c.kind === 'Deduction' || c.kind === 'Loan repayment' ? 4 : 2}>{c.kind}</Badge>, c.label, money(c.amount, 2), c.recurring ? 'Every pay' : 'Next pay only',
        <Btn kind="link" onClick={() => update((d) => { d.payComponents = d.payComponents.filter((x) => x.id !== c.id) }, { action: 'Removed pay component', detail: c.label }, 'Removed')}>Remove</Btn>])} />
    </Card>
  )
}

/* ---------------------------- Live attendance ---------------------------- */

export function LiveAttendance() {
  const s = useS()
  const { role } = useUi()
  const team = new Set(teamOf(s, PERSONAS.manager).map((e) => e.id))
  const punches = s.punches.filter((p) => role !== 'manager' || team.has(p.employeeId))
  const icon = { Kiosk: <Monitor size={13} />, Geofence: <MapPin size={13} />, Photo: <Upload size={13} />, Web: <Globe size={13} />, Biometric: <Fingerprint size={13} /> }
  const importCsv = () => update((d) => {
    const ids = ['e-james', 'e-sana']
    ids.forEach((id, i) => { if (!d.punches.some((p) => p.employeeId === id)) d.punches.push({ employeeId: id, at: new Date(Date.now() - (2 + i) * 3600e3).toISOString(), method: 'Biometric', inside: true, project: 'pj-line3' }) })
  }, { action: 'Imported biometric device log' }, 'Imported clock-ins from the Geelong biometric reader')
  return (
    <div className="space-y-4">
      <Grid cols={4}>
        <Stat label="Working now" value={punches.length} tone={2} />
        <Stat label="Outside geofence" value={punches.filter((p) => !p.inside).length} tone={4} sub={`Radius ${s.attendance.geofence} m`} />
        <Stat label="Photo verified" value={punches.filter((p) => p.method === 'Photo' || p.method === 'Kiosk').length} tone={3} />
        <Stat label="Projects tracked" value={new Set(punches.map((p) => p.project).filter(Boolean)).size} tone={0} />
      </Grid>
      <Card title="Who’s working" pad={false} action={role === 'hr' && <Btn onClick={importCsv}><Upload size={14} /> Import device log</Btn>}>
        <Table head={['Employee', 'Clocked in', 'Method', 'Location check', 'Project']} rows={punches.map((p) => [<Who id={p.employeeId} size={28} sub={emp(s, p.employeeId) && posOf(s, emp(s, p.employeeId)!).title} />, fmtStamp(p.at), <span className="flex items-center gap-1">{icon[p.method]} {p.method}</span>,
          p.inside ? <Badge tone={2}>Inside site</Badge> : <Badge tone={4}>Outside geofence{p.lat ? ` (${p.lat.toFixed(3)}, ${p.lng!.toFixed(3)})` : ''}</Badge>, s.projects.find((x) => x.id === p.project)?.name ?? '—'])} />
      </Card>
      {role === 'hr' && (
        <Card title="Clock-in rules">
          <Grid cols={2}>
            <Field label="Geofence radius (metres)"><input type="number" defaultValue={s.attendance.geofence} onBlur={(e) => update((d) => { d.attendance.geofence = Number(e.target.value) }, { action: 'Changed geofence radius' })} /></Field>
            <Field label="Allowed office IP addresses"><input defaultValue={s.attendance.ips} onBlur={(e) => update((d) => { d.attendance.ips = e.target.value }, { action: 'Changed IP allow list' })} /></Field>
          </Grid>
          <div className="flex flex-wrap gap-4 mt-3 text-[13.5px]">
            {([['ipRestrict', 'Web clock-in only from office IPs'], ['kiosk', 'Shared kiosk with PIN'], ['photoAudit', 'Take a photo at clock-in']] as const).map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={s.attendance[k]} onChange={() => update((d) => { d.attendance[k] = !d.attendance[k] }, { action: `Toggled ${l}` })} /> {l}</label>)}
          </div>
        </Card>
      )}
      <Card title="Hours by project" ><HBars format={(n) => `${n}h`} data={s.projects.map((p) => ({ label: p.name, value: PROJECT_HOURS[p.id] ?? 0, note: `of ${p.budgetHours}h budget` }))} /></Card>
    </div>
  )
}

const PROJECT_HOURS: Record<string, number> = { 'pj-roster': 214, 'pj-menu': 96, 'pj-line3': 388 }

/* --------------------------- Plan and add-ons --------------------------- */

export function PlanModules() {
  const s = useS()
  const people = active(s).length
  const per = s.basePrice + sum(MODULES.filter((m) => !('base' in m) && s.modules[m.key]).map((m) => m.price))
  return (
    <div className="space-y-4">
      <Callout>Turn add-on modules on or off. Switched-off modules disappear from the menu for everyone, and their data is kept. Prices are illustrative, per employee per month.</Callout>
      <Grid cols={2}>
        <Card title="Modules" pad={false}>
          <Table head={['Module', 'Price', 'On']} rows={MODULES.map((m) => [m.name, 'base' in m ? `${money(s.basePrice)} base` : `+${money(m.price, 2)}`,
            <input type="checkbox" aria-label={`Toggle ${m.name}`} disabled={'base' in m} checked={s.modules[m.key]} onChange={() => update((d) => { d.modules[m.key] = !d.modules[m.key] }, { action: `${s.modules[m.key] ? 'Turned off' : 'Turned on'} module`, detail: m.name }, `${m.name.split(',')[0]} ${s.modules[m.key] ? 'turned off' : 'turned on'}`)} />])} />
        </Card>
        <Card title="Estimated subscription">
          <Grid cols={2}>
            <Stat label="Per employee / month" value={money(per, 2)} />
            <Stat label={`${people} employees / month`} value={money(per * people)} tone={3} />
          </Grid>
          <p className="text-[13px] text-muted mt-3">Annual billing: {money(per * people * 12 * 0.85)} (15% off). Language: {s.language}. Additional languages and currencies are available on request.</p>
        </Card>
      </Grid>
    </div>
  )
}

const CATALOGUE = [
  ['Ledgerline Payroll', 'Payroll', 'Connected'], ['ClearCheck', 'Background checks', 'Connected'], ['Perkline', 'Benefits marketplace', 'Connected'], ['Harbour Wellbeing', 'Employee assistance', 'Connected'],
  ['Calendar sync (iCal)', 'Calendar', 'Available'], ['Single sign-on (SAML / OIDC)', 'Identity', 'Available'], ['Chat notifications', 'Messaging', 'Available'], ['Accounting export (CSV)', 'Finance', 'Available'],
  ['Biometric reader import', 'Time & attendance', 'Available'], ['Job board multiposting', 'Recruitment', 'Available'], ['E-signature', 'Documents', 'Built in'], ['Zapier-style automations', 'Automation', 'Coming soon'],
]

export function Catalogue() {
  const [on, setOn] = useState<string[]>([])
  return (
    <Card title="Integrations catalogue" pad={false}>
      <Table head={['Integration', 'Category', 'Status', '']} rows={CATALOGUE.map(([n, c, st]) => [<b>{n}</b>, c, <Status s={on.includes(n) ? 'Connected' : st} />, st === 'Available' && !on.includes(n) ? <Btn kind="link" onClick={() => setOn([...on, n])}>Connect</Btn> : null])} />
      <p className="text-[12px] text-muted px-4 py-3">All partners shown are fictional. Connections in the demo don’t call external services.</p>
    </Card>
  )
}

export function HrBudget() {
  const s = useS()
  const spent: Record<string, number> = { Recruitment: sum(s.vacancies.map((v) => v.budget)) * 0.4, Learning: 7400, 'Benefits (employer share)': 6200, 'Recognition & events': 2150, 'Wellbeing service': 1500 }
  return (
    <Card title="HR budget, this financial year" action={<Badge tone={3}>Optional module</Badge>}>
      {s.hrBudget.map((b) => { const x = spent[b.category] ?? 0; return <div key={b.category} className="mb-3"><div className="flex justify-between text-[13px]"><span>{b.category}</span><span className="text-muted">{money(x)} of {money(b.budget)}</span></div><Bar value={(x / b.budget) * 100} tone={x > b.budget ? 'bg-rose-500' : 'bg-brand-500'} /></div> })}
    </Card>
  )
}

/* ------------------------ Careers portal and interviews ------------------------ */

export function CareersPortal() {
  const s = useS()
  const open = s.vacancies.filter((v) => v.status === 'Open')
  const [vid, setVid] = useState(open[0]?.id)
  const v = open.find((x) => x.id === vid)
  return (
    <div className="grid lg:grid-cols-[1fr_380px] gap-4">
      <Card title={<span className="flex items-center gap-2"><Globe size={16} /> careers.grove-demo.com (preview)</span>}>
        <div className="rounded-xl bg-gradient-to-br from-brand-600 to-brand-400 text-white p-6 mb-4"><h2 className="!text-white">Work with us</h2><p className="opacity-90 text-[13.5px]">Venues, manufacturing and head office roles across Sydney and Geelong.</p></div>
        {open.map((x) => <button key={x.id} type="button" onClick={() => setVid(x.id)} className={cx('w-full text-left rounded-xl border px-4 py-3 mb-2', vid === x.id ? 'border-brand-300 bg-brand-50' : 'border-line hover:bg-slate-50')}><b>{x.title}</b><div className="text-[12.5px] text-muted">Posted {fmt(x.opened)} · {x.channels.join(', ')}</div></button>)}
        {!open.length && <Empty>No open roles.</Empty>}
      </Card>
      {v && (
        <Card title="Apply">
          <Form submit="Submit application" onSubmit={(a) => {
            update((d) => { d.candidates.push({ id: uid('c'), vacancyId: v.id, name: a.name, source: 'Careers site', stage: 'Applied', applied: day(0), meets: [], experience: Number(a.exp) || 0, checks: [], summary: 'Screening answers: ' + Object.entries(a).filter(([k]) => /^q\d/.test(k)).map(([, x]) => x).join(' · ') }) }, { action: 'Application received from careers site', target: a.name }, 'Application received. It is now in the pipeline.')
          }}>
            <Field label="Full name"><input name="name" required /></Field>
            <Field label="Years of experience"><input name="exp" type="number" defaultValue={2} /></Field>
            {(s.screening[v.id] ?? []).map((q, i) => <Field key={q} label={q}><input name={`q${i}`} required /></Field>)}
            <Field label="Résumé"><input type="file" /></Field>
          </Form>
        </Card>
      )}
    </div>
  )
}

export function Interviews() {
  const s = useS()
  const pool = s.candidates.filter((c) => ['Shortlisted', 'Interview'].includes(c.stage))
  return (
    <Card title="Interview schedule" pad={false} action={<Btn onClick={() => openModal('Schedule interview', <Form submit="Schedule" onSubmit={(a) => {
      update((d) => { d.interviews.push({ id: uid('iv'), candidateId: a.candidateId, when: a.when, panel: [a.p1, a.p2].filter(Boolean), mode: a.mode as 'Video', status: 'Scheduled' }); const c = d.candidates.find((x) => x.id === a.candidateId)!; if (c.stage === 'Shortlisted') c.stage = 'Interview' }, { action: 'Scheduled interview', target: s.candidates.find((c) => c.id === a.candidateId)?.name }, 'Interview booked. Invites sent to the candidate and panel (demo).'); closeModal()
    }}>
      <Field label="Candidate"><Select name="candidateId" options={pool.map((c) => [c.id, `${c.name} · ${s.vacancies.find((v) => v.id === c.vacancyId)?.title}`])} /></Field>
      <Grid cols={2}><Field label="When"><input type="datetime-local" name="when" defaultValue={`${day(3)}T10:00`} /></Field><Field label="Format"><Select name="mode" options={['Video', 'On site', 'Phone']} /></Field>
        <Field label="Panel member"><Select name="p1" options={active(s).map((e) => [e.id, e.name])} /></Field><Field label="Second panel member"><Select name="p2" options={[['', 'None'], ...active(s).map((e) => [e.id, e.name] as [string, string])]} /></Field></Grid>
    </Form>)}><Plus size={14} /> Schedule</Btn>}>
      <Table head={['Candidate', 'Role', 'When', 'Format', 'Panel', 'Status']} rows={[...s.interviews].sort((a, b) => a.when.localeCompare(b.when)).map((i) => { const c = s.candidates.find((x) => x.id === i.candidateId); return [<b>{c?.name}</b>, s.vacancies.find((v) => v.id === c?.vacancyId)?.title, fmtStamp(i.when), i.mode, i.panel.map((p) => emp(s, p)?.name).join(', '), <Status s={i.status} />] })} />
    </Card>
  )
}

/* ------------------------------ Ad hoc reviews ------------------------------ */

export function AdHocReview() {
  const s = useS()
  const { role } = useUi()
  const people = role === 'hr' ? active(s) : teamOf(s, PERSONAS.manager)
  return (
    <Form submit="Start review" onSubmit={(a) => {
      const id = uid('rv')
      update((d) => {
        d.reviews.push({ id, employeeId: a.employeeId, stage: 0, goals: [], feedback: [], checkins: [{ date: day(0), note: `Ad hoc ${a.kind.toLowerCase()} review started. Due ${fmt(a.due)}.` }] })
        d.notices.unshift({ id: uid('no'), at: stamp(), to: 'employee', text: `A ${a.kind.toLowerCase()} review has been started for you.`, page: 'performance' })
      }, { action: 'Started ad hoc review', target: emp(s, a.employeeId)?.name, detail: a.kind }, 'Ad hoc review started')
      closeModal()
    }}>
      <Field label="Employee"><Select name="employeeId" options={people.map((e) => [e.id, e.name])} /></Field>
      <Grid cols={2}><Field label="Type"><Select name="kind" options={['Probation', 'Project', 'Performance improvement', 'Promotion']} /></Field><Field label="Due"><input type="date" name="due" defaultValue={addDays(day(0), 21)} /></Field></Grid>
    </Form>
  )
}
