// Operations add-on: expense claims, asset register, help desk tickets and visitor sign-in.
import { useState } from 'react'
import { Check, Download, LogIn, LogOut, Plus, Receipt, Send, X } from 'lucide-react'
import { active, emp, managerOf, teamOf } from '../domain'
import { day, downloadText, fmt, fmtStamp, money, stamp, sum, toCsv, uid } from '../lib'
import { locations, PERSONAS } from '../seed'
import type { Asset, Expense, Ticket } from '../seed-extra'
import { update, useS, useUi } from '../store'
import { Badge, Btn, Callout, Card, closeModal, Empty, Field, Form, Grid, HBars, openModal, PageHead, Select, Stat, Status, Table, Tabs, Who } from '../ui'

/* ------------------------------- Expenses ------------------------------- */

const CATS = ['Travel', 'Meals', 'Supplies', 'Software', 'Training', 'Mileage', 'Other']

export function Expenses() {
  const s = useS()
  const { role } = useUi()
  const me = PERSONAS[role]
  const team = new Set(teamOf(s, me).map((e) => e.id))
  const [tab, setTab] = useState(role === 'employee' ? 'My claims' : 'To review')
  const mine = s.expenses.filter((x) => x.employeeId === me)
  const review = s.expenses.filter((x) => (role === 'hr' || role === 'payroll' ? true : team.has(x.employeeId)) && x.employeeId !== me)
  const tabs = role === 'employee' ? ['My claims'] : ['To review', 'My claims', 'Reports']
  const decide = (x: Expense, st: Expense['status']) => update((d) => {
    d.expenses.find((y) => y.id === x.id)!.status = st
    d.notices.unshift({ id: uid('no'), at: stamp(), to: 'employee', text: `Your ${x.category.toLowerCase()} claim of ${money(x.amount, 2)} was ${st.toLowerCase()}.`, page: 'expenses' })
  }, { action: `${st} expense claim`, target: emp(s, x.employeeId)?.name, detail: money(x.amount, 2) }, `Claim ${st.toLowerCase()}`)
  const list = tab === 'My claims' ? mine : review
  return (
    <>
      <PageHead title="Expenses" sub="Submit claims with receipts, approve them through the reporting line, and pay them with the next pay run.">
        <Btn kind="primary" onClick={() => openModal('New expense claim', <NewExpense />)}><Plus size={15} /> New claim</Btn>
      </PageHead>
      <Grid cols={4} className="mb-4">
        <Stat label="Waiting for approval" value={review.filter((x) => x.status === 'Submitted').length} tone={1} />
        <Stat label="Approved, unpaid" value={money(sum(s.expenses.filter((x) => x.status === 'Approved').map((x) => x.amount)), 2)} tone={3} />
        <Stat label="My claims this year" value={money(sum(mine.map((x) => x.amount)), 2)} tone={0} />
        <Stat label="Missing receipts" value={s.expenses.filter((x) => !x.receipt && x.status === 'Submitted').length} tone={4} />
      </Grid>
      {tabs.length > 1 && <Tabs tabs={tabs} value={tab} onChange={setTab} />}
      {tab === 'Reports' ? (
        <Grid cols={2}>
          <Card title="Spend by category"><HBars format={(n) => money(n)} data={CATS.map((c) => ({ label: c, value: sum(s.expenses.filter((x) => x.category === c).map((x) => x.amount)) })).filter((x) => x.value)} /></Card>
          <Card title="Spend by project"><HBars format={(n) => money(n)} data={s.projects.map((p) => ({ label: p.name, value: sum(s.expenses.filter((x) => x.project === p.id).map((x) => x.amount)) }))} /></Card>
        </Grid>
      ) : (
        <Card pad={false} action={null}>
          <Table head={['Employee', 'Date', 'Category', 'Note', 'Amount', 'Receipt', 'Status', '']} rows={list.map((x) => [
            <Who id={x.employeeId} size={28} />, fmt(x.date), x.category, x.note, money(x.amount, 2),
            x.receipt ? <Badge tone={2}><Receipt size={12} className="inline" /> Attached</Badge> : <Badge tone={1}>Missing</Badge>, <Status s={x.status} />,
            <span className="flex gap-1">
              {tab === 'To review' && x.status === 'Submitted' && role !== 'payroll' && <><Btn kind="ghost" aria-label="Approve" onClick={() => decide(x, 'Approved')}><Check size={14} /></Btn><Btn kind="ghost" aria-label="Reject" onClick={() => decide(x, 'Rejected')}><X size={14} /></Btn></>}
              {tab === 'To review' && x.status === 'Approved' && (role === 'payroll' || role === 'hr') && <Btn kind="link" onClick={() => decide(x, 'Paid')}>Add to pay run</Btn>}
            </span>,
          ])} empty="No claims." />
        </Card>
      )}
    </>
  )
}

function NewExpense() {
  const s = useS()
  const { role } = useUi()
  return (
    <Form submit="Submit claim" onSubmit={(a) => {
      const amount = Number(a.amount)
      if (!(amount > 0)) return 'Enter an amount.'
      const me = PERSONAS[role]
      update((d) => {
        d.expenses.unshift({ id: uid('ex'), employeeId: me, date: a.date, category: a.category, amount, note: a.note, receipt: !!a.receipt, status: 'Submitted', project: a.project || undefined })
        d.notices.unshift({ id: uid('no'), at: stamp(), to: role === 'employee' ? 'manager' : 'hr', text: `${emp(d, me)!.name} submitted a ${a.category.toLowerCase()} claim of ${money(amount, 2)}.`, page: 'expenses' })
      }, { action: 'Submitted expense claim', detail: money(amount, 2) }, `Claim sent to ${managerOf(s, emp(s, me)!)?.name ?? 'HR'} for approval`)
      closeModal()
    }}>
      <Grid cols={2}>
        <Field label="Date"><input type="date" name="date" defaultValue={day(0)} /></Field>
        <Field label="Category"><Select name="category" options={CATS} /></Field>
        <Field label="Amount (AUD)"><input name="amount" type="number" step="0.01" required /></Field>
        <Field label="Project (optional)"><Select name="project" options={[['', 'None'], ...s.projects.map((p) => [p.id, p.name] as [string, string])]} /></Field>
      </Grid>
      <Field label="Description"><input name="note" required /></Field>
      <label className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name="receipt" defaultChecked /> Receipt photo attached (demo)</label>
    </Form>
  )
}

/* -------------------------------- Assets -------------------------------- */

export function Assets() {
  const s = useS()
  const { role } = useUi()
  const me = PERSONAS[role]
  const [q, setQ] = useState('')
  if (role === 'employee' || role === 'manager') {
    const mine = s.assets.filter((a) => a.employeeId === me || (role === 'manager' && teamOf(s, me).some((e) => e.id === a.employeeId)))
    return (
      <>
        <PageHead title="Assets" sub={role === 'manager' ? 'Equipment issued to you and your team.' : 'Equipment issued to you. Report damage or request equipment through the help desk.'} />
        <Card pad={false}><Table head={['Tag', 'Item', 'Held by', 'Issued', 'Condition']} rows={mine.map((a) => [a.tag, a.name, <Who id={a.employeeId} size={26} />, fmt(a.issued), <Status s={a.condition} />])} empty="No equipment issued." /></Card>
      </>
    )
  }
  const list = s.assets.filter((a) => !q || (a.tag + a.name + a.serial + (emp(s, a.employeeId)?.name ?? '')).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageHead title="Assets" sub="Track company equipment from stock to issue, return and disposal. Offboarding checks open items automatically.">
        <Btn onClick={() => downloadText('assets.csv', toCsv([['Tag', 'Item', 'Category', 'Serial', 'Value', 'Holder', 'Condition'], ...s.assets.map((a) => [a.tag, a.name, a.category, a.serial, a.value, emp(s, a.employeeId)?.name ?? 'In stock', a.condition])]), 'text/csv')}><Download size={15} /> Export</Btn>
        <Btn kind="primary" onClick={() => openModal('Add asset', <AddAsset />)}><Plus size={15} /> Add asset</Btn>
      </PageHead>
      <Grid cols={4} className="mb-4">
        <Stat label="Assets" value={s.assets.length} />
        <Stat label="Issued" value={s.assets.filter((a) => a.employeeId).length} tone={3} />
        <Stat label="In stock" value={s.assets.filter((a) => !a.employeeId).length} tone={2} />
        <Stat label="Register value" value={money(sum(s.assets.map((a) => a.value)))} tone={5} />
      </Grid>
      <input className="mb-3 max-w-sm" placeholder="Search tag, item, serial or person" value={q} onChange={(e) => setQ(e.target.value)} />
      <Card pad={false}>
        <Table head={['Tag', 'Item', 'Serial', 'Value', 'Held by', 'Condition', '']} rows={list.map((a) => [
          <b>{a.tag}</b>, a.name, a.serial, money(a.value), a.employeeId ? <Who id={a.employeeId} size={26} sub={`since ${fmt(a.issued)}`} /> : <Badge tone={2}>In stock</Badge>, <Status s={a.condition} />,
          a.employeeId ? <Btn kind="link" onClick={() => openModal(`Return ${a.tag}`, <ReturnAsset a={a} />)}>Return</Btn> : <Btn kind="link" onClick={() => openModal(`Issue ${a.tag}`, <IssueAsset a={a} />)}>Issue</Btn>,
        ])} />
      </Card>
    </>
  )
}

function AddAsset() {
  return (
    <Form submit="Add" onSubmit={(a) => {
      update((d) => { d.assets.push({ id: uid('as'), tag: a.tag, name: a.name, category: a.category, serial: a.serial, value: Number(a.value) || 0, condition: 'New', history: [`${day(0)} · Received into stock`] }) }, { action: 'Added asset', target: a.tag }, 'Asset added to stock')
      closeModal()
    }}>
      <Grid cols={2}>
        <Field label="Asset tag"><input name="tag" defaultValue={`LT-0${170 + Math.floor(Math.random() * 20)}`} required /></Field>
        <Field label="Category"><Select name="category" options={['IT', 'Security', 'PPE', 'Vehicle', 'Furniture']} /></Field>
        <Field label="Item"><input name="name" defaultValue='Laptop 14"' required /></Field>
        <Field label="Serial"><input name="serial" /></Field>
        <Field label="Value (AUD)"><input name="value" type="number" defaultValue={1850} /></Field>
      </Grid>
    </Form>
  )
}

function IssueAsset({ a }: { a: Asset }) {
  const s = useS()
  return (
    <Form submit="Issue" onSubmit={(f) => {
      update((d) => { const x = d.assets.find((y) => y.id === a.id)!; x.employeeId = f.employeeId; x.issued = day(0); x.history.push(`${day(0)} · Issued to ${emp(d, f.employeeId)!.name}`) }, { action: 'Issued asset', target: emp(s, f.employeeId)?.name, detail: a.tag }, `${a.tag} issued`)
      closeModal()
    }}>
      <Field label="Issue to"><Select name="employeeId" options={active(s).map((e) => [e.id, e.name])} /></Field>
    </Form>
  )
}

function ReturnAsset({ a }: { a: Asset }) {
  return (
    <Form submit="Record return" onSubmit={(f) => {
      update((d) => { const x = d.assets.find((y) => y.id === a.id)!; x.history.push(`${day(0)} · Returned by ${emp(d, x.employeeId)?.name} (${f.condition})`); x.employeeId = undefined; x.issued = undefined; x.condition = f.condition as Asset['condition'] }, { action: 'Returned asset', detail: a.tag }, `${a.tag} back in stock`)
      closeModal()
    }}>
      <Field label="Condition on return"><Select name="condition" options={['Good', 'Fair', 'Damaged']} /></Field>
      <div className="text-[12.5px] text-muted">{a.history.map((h) => <div key={h}>{h}</div>)}</div>
    </Form>
  )
}

/* ------------------------------- Help desk ------------------------------ */

export function HelpDesk() {
  const s = useS()
  const { role } = useUi()
  const me = PERSONAS[role]
  const queue = role === 'hr' ? ['HR', 'IT team', 'Facilities'] : role === 'payroll' ? ['Payroll'] : []
  const list = s.tickets.filter((t) => t.employeeId === me || queue.includes(t.assignee))
  const [sel, setSel] = useState<string | undefined>(list[0]?.id)
  const t = s.tickets.find((x) => x.id === sel)
  return (
    <>
      <PageHead title="Help desk" sub="Ask HR, payroll, IT or facilities a question and track it to resolution. Each category routes to the right team.">
        <Btn kind="primary" onClick={() => openModal('New request', <NewTicket onDone={setSel} />)}><Plus size={15} /> New request</Btn>
      </PageHead>
      {queue.length > 0 && <Grid cols={3} className="mb-4">
        <Stat label="New" value={list.filter((x) => x.status === 'New').length} tone={1} />
        <Stat label="In progress" value={list.filter((x) => x.status === 'In progress' || x.status === 'Waiting').length} tone={3} />
        <Stat label="Resolved" value={list.filter((x) => x.status === 'Resolved').length} tone={2} />
      </Grid>}
      <div className="grid lg:grid-cols-[360px_1fr] gap-4">
        <Card pad={false}>{list.length ? list.map((x) => (
          <button key={x.id} type="button" onClick={() => setSel(x.id)} className={'w-full text-left px-4 py-3 border-b border-line last:border-0 ' + (sel === x.id ? 'bg-brand-50' : 'hover:bg-slate-50')}>
            <div className="flex justify-between gap-2"><b className="text-[13.5px]">{x.subject}</b><Status s={x.status} /></div>
            <div className="text-[12px] text-muted mt-0.5">{x.category} · {emp(s, x.employeeId)?.name} · {fmt(x.opened)}{x.priority === 'High' && ' · High priority'}</div>
          </button>
        )) : <Empty>No requests.</Empty>}</Card>
        {t ? <TicketView t={t} staff={queue.includes(t.assignee)} /> : <Card><Empty>Select a request.</Empty></Card>}
      </div>
    </>
  )
}

const ROUTE: Record<Ticket['category'], string> = { IT: 'IT team', 'HR question': 'HR', Payroll: 'Payroll', Facilities: 'Facilities', 'Equipment request': 'IT team' }

function NewTicket({ onDone }: { onDone: (id: string) => void }) {
  const { role } = useUi()
  return (
    <Form submit="Send" onSubmit={(a) => {
      const id = uid('tk'), cat = a.category as Ticket['category']
      update((d) => {
        d.tickets.unshift({ id, employeeId: PERSONAS[role], category: cat, subject: a.subject, status: 'New', assignee: ROUTE[cat], opened: day(0), priority: a.priority as Ticket['priority'], messages: [{ from: PERSONAS[role], at: stamp(), text: a.text }] })
        d.notices.unshift({ id: uid('no'), at: stamp(), to: cat === 'Payroll' ? 'payroll' : 'hr', text: `New ${cat} request: ${a.subject}`, page: 'helpdesk' })
      }, { action: 'Raised help desk request', detail: a.subject }, `Request sent to ${ROUTE[cat]}`)
      onDone(id); closeModal()
    }}>
      <Grid cols={2}>
        <Field label="Category"><Select name="category" options={Object.keys(ROUTE)} /></Field>
        <Field label="Priority"><Select name="priority" options={['Normal', 'Low', 'High']} /></Field>
      </Grid>
      <Field label="Subject"><input name="subject" required /></Field>
      <Field label="Details"><textarea name="text" rows={4} required /></Field>
    </Form>
  )
}

function TicketView({ t, staff }: { t: Ticket; staff: boolean }) {
  const s = useS()
  const { role } = useUi()
  const [msg, setMsg] = useState('')
  const set = (fn: (x: Ticket) => void, action: string, toast?: string) => update((d) => fn(d.tickets.find((y) => y.id === t.id)!), { action, detail: t.subject }, toast)
  return (
    <Card title={t.subject} action={<span className="flex gap-2 items-center"><Badge>{t.assignee}</Badge><Status s={t.status} /></span>}>
      <div className="space-y-3">
        {t.messages.map((m, i) => <div key={i} className={'rounded-xl px-3 py-2 text-[13.5px] max-w-[85%] ' + (m.from === t.employeeId ? 'bg-slate-50' : 'bg-brand-50 ml-auto')}><div className="text-[11.5px] text-muted mb-0.5">{emp(s, m.from)?.name} · {fmtStamp(m.at)}</div>{m.text}</div>)}
      </div>
      {t.status !== 'Resolved' && (
        <div className="mt-4 space-y-2">
          <textarea rows={2} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Write a reply" />
          <div className="flex flex-wrap gap-2">
            <Btn disabled={!msg.trim()} onClick={() => { set((x) => { x.messages.push({ from: PERSONAS[role], at: stamp(), text: msg }); x.status = staff ? 'Waiting' : 'In progress' }, 'Replied to request', 'Reply sent'); setMsg('') }}><Send size={14} /> Reply</Btn>
            {staff && t.status === 'New' && <Btn onClick={() => set((x) => { x.status = 'In progress' }, 'Picked up request')}>Pick up</Btn>}
            {staff && <Btn kind="primary" onClick={() => set((x) => { x.status = 'Resolved' }, 'Resolved request', 'Marked resolved')}><Check size={14} /> Resolve</Btn>}
          </div>
        </div>
      )}
    </Card>
  )
}

/* -------------------------------- Visitors ------------------------------ */

export function Visitors() {
  const s = useS()
  const { role } = useUi()
  const [site, setSite] = useState('all')
  const list = s.visitors.filter((v) => site === 'all' || v.locationId === site).sort((a, b) => a.expected.localeCompare(b.expected))
  const onSite = s.visitors.filter((v) => v.inAt && !v.outAt)
  const set = (id: string, fn: (v: (typeof s.visitors)[number]) => void, action: string, toast: string) => update((d) => fn(d.visitors.find((x) => x.id === id)!), { action, target: s.visitors.find((x) => x.id === id)?.name }, toast)
  return (
    <>
      <PageHead title="Visitors" sub="Pre-register guests, sign them in at reception with a badge, and keep an on-site list for evacuation.">
        <Btn kind="primary" onClick={() => openModal('Pre-register a visitor', <NewVisitor />)}><Plus size={15} /> Pre-register</Btn>
      </PageHead>
      <Grid cols={3} className="mb-4">
        <Stat label="On site now" value={onSite.length} tone={2} sub="Evacuation list" />
        <Stat label="Expected today" value={s.visitors.filter((v) => v.expected.startsWith(day(0))).length} tone={3} />
        <Stat label="Upcoming" value={s.visitors.filter((v) => v.expected.slice(0, 10) > day(0)).length} tone={0} />
      </Grid>
      {role === 'manager' && <Callout className="mb-3">You are notified when a visitor you host signs in.</Callout>}
      <div className="w-52 mb-3"><Select value={site} onChange={setSite} options={[['all', 'All sites'], ...locations.map((l) => [l.id, l.name] as [string, string])]} /></div>
      <Card pad={false}>
        <Table head={['Visitor', 'Company', 'Host', 'Site', 'Expected', 'Badge', 'Status', '']} rows={list.map((v) => [
          <b>{v.name}</b>, v.company, <Who id={v.hostId} size={26} />, locations.find((l) => l.id === v.locationId)?.name, fmtStamp(v.expected), v.badge ?? '—',
          <Status s={v.outAt ? 'Signed out' : v.inAt ? 'On site' : 'Expected'} />,
          !v.inAt ? <Btn kind="link" onClick={() => set(v.id, (x) => { x.inAt = stamp(); x.badge = 'V-' + (10 + s.visitors.filter((y) => y.badge).length + 1) }, 'Visitor signed in', `${v.name} signed in. ${emp(s, v.hostId)?.name} was notified.`)}><LogIn size={13} /> Sign in</Btn>
            : !v.outAt ? <Btn kind="link" onClick={() => set(v.id, (x) => { x.outAt = stamp() }, 'Visitor signed out', `${v.name} signed out`)}><LogOut size={13} /> Sign out</Btn> : null,
        ])} />
      </Card>
    </>
  )
}

function NewVisitor() {
  const s = useS()
  return (
    <Form submit="Pre-register" onSubmit={(a) => {
      update((d) => { d.visitors.push({ id: uid('vs'), name: a.name, company: a.company, hostId: a.hostId, locationId: a.locationId, purpose: a.purpose, expected: a.expected }) }, { action: 'Pre-registered visitor', target: a.name }, 'Visitor pre-registered. They’ll get a QR code by email (demo).')
      closeModal()
    }}>
      <Grid cols={2}>
        <Field label="Name"><input name="name" required /></Field>
        <Field label="Company"><input name="company" /></Field>
        <Field label="Host"><Select name="hostId" options={active(s).map((e) => [e.id, e.name])} /></Field>
        <Field label="Site"><Select name="locationId" options={locations.map((l) => [l.id, l.name])} /></Field>
        <Field label="Expected"><input type="datetime-local" name="expected" defaultValue={`${day(1)}T10:00`} /></Field>
        <Field label="Purpose"><input name="purpose" /></Field>
      </Grid>
    </Form>
  )
}
