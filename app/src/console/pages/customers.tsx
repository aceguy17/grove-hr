import { useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { addDays, downloadText, fmt, today, toCsv, uid } from '../../lib'
import { ANNUAL_DISCOUNT, aud, healthLabel, healthTone, invoiceLines, MODULES, mrr, num, unitPrice } from '../domain'
import { go, update, useCan, useMe, useS } from '../store'
import type { Customer, CustStatus, Cycle, PlanId } from '../types'
import { Badge, Bar, Btn, Callout, Card, Field, Initials, PageHead, Status, Table, Tabs } from '../ui'

const STATUSES: ('All' | CustStatus)[] = ['All', 'Active', 'Trial', 'Past due', 'Suspended', 'Cancelled']
type Sort = 'mrr' | 'name' | 'health' | 'renewal' | 'newest'

export function Customers() {
  const s = useS()
  const [tab, setTab] = useState<'All' | CustStatus>('All')
  const [plan, setPlan] = useState('')
  const [csm, setCsm] = useState('')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<Sort>('mrr')
  const staffName = (id: string) => s.staff.find((x) => x.id === id)?.name ?? '—'

  let list = s.customers.filter((c) => (tab === 'All' || c.status === tab) && (!plan || c.plan === plan) && (!csm || c.csm === csm) && (c.name + c.domain + c.contact.name + c.industry).toLowerCase().includes(q.toLowerCase()))
  list = [...list].sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : sort === 'health' ? a.health - b.health : sort === 'renewal' ? a.renewsOn.localeCompare(b.renewsOn) : sort === 'newest' ? b.createdAt.localeCompare(a.createdAt) : mrr(s, b) - mrr(s, a))

  const exportCsv = () => downloadText('grove-customers.csv', toCsv([
    ['Customer', 'ABN', 'Industry', 'State', 'Plan', 'Cycle', 'Status', 'Active employees', 'Seats', 'Price per employee', 'MRR', 'Health', 'Renews', 'CSM', 'Contact', 'Email'],
    ...list.map((c) => [c.name, c.abn, c.industry, c.state, s.plans.find((p) => p.id === c.plan)?.name, c.cycle, c.status, c.activeEmployees, c.seats, unitPrice(s, c), mrr(s, c).toFixed(2), c.health, c.renewsOn, staffName(c.csm), c.contact.name, c.contact.email]),
  ]), 'text/csv')

  return (
    <>
      <PageHead title="Customers" sub="Every company that has signed up for Grove HR. Open one to manage its subscription, billing, users and support.">
        <Btn onClick={exportCsv}><Download size={15} /> Export CSV</Btn>
        <Btn kind="primary" onClick={() => go('customers', 'new')}><Plus size={15} /> New customer</Btn>
      </PageHead>
      <Tabs tabs={STATUSES.map((t) => ({ id: t, label: <>{t} <span className="text-muted font-normal">{t === 'All' ? s.customers.length : s.customers.filter((c) => c.status === t).length}</span></> }))} value={tab} onChange={setTab} />
      <div className="flex flex-wrap gap-2 mb-4">
        <input aria-label="Filter customers" placeholder="Filter by name, contact or industry" value={q} onChange={(e) => setQ(e.target.value)} className="!w-72" />
        <select aria-label="Plan" value={plan} onChange={(e) => setPlan(e.target.value)} className="!w-44"><option value="">All plans</option>{s.plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select aria-label="Success manager" value={csm} onChange={(e) => setCsm(e.target.value)} className="!w-48"><option value="">All success managers</option>{s.staff.filter((x) => x.role === 'Customer success').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="!w-44"><option value="mrr">Sort: highest MRR</option><option value="name">Sort: name</option><option value="health">Sort: lowest health</option><option value="renewal">Sort: next renewal</option><option value="newest">Sort: newest</option></select>
      </div>
      <Card pad={false}>
        <Table
          head={['Customer', 'Plan', 'Status', 'Employees', 'MRR', 'Health', 'Renews', 'Success manager']}
          rows={list.map((c) => [
            <span className="flex items-center gap-2.5 min-w-56"><Initials name={c.name} size={32} square /><span><span className="block font-semibold">{c.name}</span><span className="block text-[12px] text-muted">{c.industry} · {c.state}</span></span></span>,
            <span>{s.plans.find((p) => p.id === c.plan)?.name}<span className="block text-[12px] text-muted">{c.cycle}</span></span>,
            <Status s={c.status} />,
            <span className="block w-28"><span className="text-[12.5px]">{num(c.activeEmployees)} / {num(c.seats)}</span><Bar value={(c.activeEmployees / Math.max(1, c.seats)) * 100} tone={c.activeEmployees > c.seats ? 'bg-amber-500' : 'bg-brand-500'} className="mt-1" /></span>,
            <span className="font-semibold">{c.status === 'Trial' ? <span className="text-muted font-normal">Trial</span> : aud(mrr(s, c))}</span>,
            <Badge tone={healthTone(c.health)}>{c.health} {healthLabel(c.health)}</Badge>,
            c.status === 'Cancelled' ? '—' : fmt(c.status === 'Trial' ? c.trialEnds : c.renewsOn, { day: 'numeric', month: 'short', year: '2-digit' }),
            staffName(c.csm),
          ])}
          onRow={(i) => go('customers', list[i].id)}
          empty="No customers match these filters"
        />
      </Card>
    </>
  )
}

export function NewCustomer() {
  const s = useS()
  const me = useMe()
  const can = useCan('subscription')
  const [plan, setPlan] = useState<PlanId>('workforce')
  const [cycle, setCycle] = useState<Cycle>('Monthly')
  const [emp, setEmp] = useState(150)
  const [trial, setTrial] = useState(true)
  const [addons, setAddons] = useState<string[]>([])
  const p = s.plans.find((x) => x.id === plan)!
  const seats = Math.max(emp, p.minSeats)
  const draft = { plan, cycle, addons, discount: 0, customPrice: undefined as number | undefined }
  const unit = unitPrice(s, draft)

  if (!can) return <><PageHead title="New customer" /><Callout tone="lock">Only the owner and customer success can create customer accounts.</Callout></>

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>
    const id = uid('c')
    const domain = f.domain || f.name.toLowerCase().replace(/[^a-z0-9]+/g, '') + '.example'
    const start = today()
    const c: Customer = {
      id, name: f.name, abn: f.abn, industry: f.industry, state: f.state, domain, createdAt: start,
      status: trial ? 'Trial' : 'Active', plan, cycle, seats, activeEmployees: emp,
      customPrice: plan === 'enterprise' ? Number(f.customPrice) || p.price : undefined,
      discount: 0, addons, trialEnds: trial ? addDays(start, 30) : undefined,
      renewsOn: trial ? addDays(start, 30) : addDays(start, cycle === 'Annual' ? 365 : 30),
      csm: f.csm, contact: { name: f.contact, email: f.email, phone: f.phone }, billingEmail: f.billingEmail || f.email,
      payment: { type: f.payment as Customer['payment']['type'], detail: f.payment === 'Invoice' ? '30-day terms' : 'Pending setup' },
      health: 70, lastActive: start, logins30: 0, usage: [...Array(11).fill(0), emp], moduleUse: { core: 0 },
      settings: { sso: false, ai: true, region: ['VIC', 'SA', 'TAS'].includes(f.state) ? 'Melbourne' : 'Sydney', sandbox: false },
      users: [{ id: uid('u'), name: f.contact, email: f.email, role: 'Owner', mfa: false, invited: true }],
      notes: f.note ? [{ id: uid('n'), at: new Date().toISOString(), by: me!.name, text: f.note }] : [],
    }
    update((d) => {
      d.customers.unshift(c)
      if (!trial) {
        const n = d.seq.invoice++
        d.invoices.unshift({ id: `inv-${n}`, number: `GRV-${n}`, customerId: id, date: start, due: addDays(start, f.payment === 'Invoice' ? 30 : 14), period: `${start} to ${addDays(start, cycle === 'Annual' ? 364 : 29)}`, lines: invoiceLines(d, c), status: 'Open', reminders: 0 })
      }
    }, { action: trial ? 'Started trial' : 'Created subscription', target: c.name, detail: `${p.name}, ${cycle.toLowerCase()}, ${seats} seats` }, `${c.name} created. Welcome email sent to ${f.email}`)
    go('customers', id)
  }

  return (
    <>
      <PageHead title="New customer" sub="Set up a company's Grove workspace, subscription and first administrator.">
        <Btn onClick={() => go('customers')}>Cancel</Btn>
      </PageHead>
      <form onSubmit={submit} className="grid gap-4 xl:grid-cols-[1fr_360px] items-start">
        <div className="space-y-4">
          <Card title="Company">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Company name"><input name="name" required placeholder="e.g. Banjo Brewing Co" /></Field>
              <Field label="ABN"><input name="abn" required pattern="[0-9 ]{11,14}" placeholder="12 345 678 901" /></Field>
              <Field label="Industry"><select name="industry">{['Hospitality', 'Retail', 'Health & aged care', 'Construction', 'Education', 'Professional services', 'Technology', 'Transport & logistics', 'Community services', 'Other'].map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label="State"><select name="state">{['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'].map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label="Workspace address" hint="Becomes the customer's sign-in address"><div className="flex items-center gap-1"><input name="domain" placeholder="banjobrewing" /><span className="text-muted text-[13px]">.grovehr.app</span></div></Field>
              <Field label="Success manager"><select name="csm" defaultValue={s.staff.find((x) => x.role === 'Customer success')?.id}>{s.staff.filter((x) => x.role === 'Customer success' || x.role === 'Owner').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
            </div>
          </Card>
          <Card title="First administrator">
            <div className="grid sm:grid-cols-3 gap-3">
              <Field label="Full name"><input name="contact" required /></Field>
              <Field label="Work email"><input name="email" type="email" required /></Field>
              <Field label="Phone"><input name="phone" /></Field>
            </div>
            <p className="text-[12.5px] text-muted mt-2">They get a welcome email with a link to set a password and MFA, then can invite the rest of their HR team.</p>
          </Card>
          <Card title="Subscription">
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-2 mb-4">
              {s.plans.map((x) => (
                <label key={x.id} className={`cursor-pointer rounded-xl border p-3 ${plan === x.id ? 'border-brand-500 bg-brand-50' : 'border-line'}`}>
                  <span className="flex items-center gap-2 text-ink font-semibold text-[14px]"><input type="radio" name="plan" checked={plan === x.id} onChange={() => setPlan(x.id)} />{x.name}</span>
                  <span className="block mt-1 text-[12px] font-normal">{x.id === 'enterprise' ? 'Negotiated' : `${aud(x.price)} per employee / month`}</span>
                </label>
              ))}
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <Field label="Employees"><input type="number" min={1} value={emp} onChange={(e) => setEmp(Math.max(1, Number(e.target.value)))} /></Field>
              <Field label="Billing cycle"><select value={cycle} onChange={(e) => setCycle(e.target.value as Cycle)}><option>Monthly</option><option value="Annual">Annual (save {ANNUAL_DISCOUNT * 100}%)</option></select></Field>
              <Field label="Payment method"><select name="payment"><option>Card</option><option>Direct debit</option><option>Invoice</option></select></Field>
              {plan === 'enterprise' && <Field label="Negotiated price per employee"><input name="customPrice" type="number" step="0.05" defaultValue={p.price} /></Field>}
            </div>
            {p.modules.length < MODULES.length && (
              <div className="mt-4">
                <p className="text-[12.5px] font-medium text-muted mb-2">Add-on modules</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {MODULES.filter((m) => !p.modules.includes(m.id)).map((m) => (
                    <label key={m.id} className="flex items-center gap-2 text-ink font-normal text-[13.5px]"><input type="checkbox" checked={addons.includes(m.id)} onChange={(e) => setAddons(e.target.checked ? [...addons, m.id] : addons.filter((a) => a !== m.id))} />{m.name} <span className="text-muted">+{aud(m.addon, true)}</span></label>
                  ))}
                </div>
              </div>
            )}
            <label className="flex items-center gap-2 mt-4 text-ink font-normal text-[13.5px]"><input type="checkbox" checked={trial} onChange={(e) => setTrial(e.target.checked)} /> Start with a 30-day free trial (no invoice until it converts)</label>
          </Card>
          <Card title="Internal note"><textarea name="note" rows={2} placeholder="Where the lead came from, anything agreed in the sale…" /></Card>
        </div>
        <Card title="Summary" className="xl:sticky xl:top-20">
          <div className="space-y-1.5 text-[13.5px]">
            <div className="flex justify-between"><span className="text-muted">Plan</span><b>{p.name}, {cycle.toLowerCase()}</b></div>
            <div className="flex justify-between"><span className="text-muted">Billable employees</span><b>{num(seats)}{seats > emp && <span className="text-muted font-normal"> (min {p.minSeats})</span>}</b></div>
            <div className="flex justify-between"><span className="text-muted">Price per employee</span><b>{aud(unit, true)}</b></div>
            <div className="flex justify-between pt-2 border-t border-line"><span className="text-muted">Monthly (ex GST)</span><b>{aud(unit * seats, true)}</b></div>
            {cycle === 'Annual' && <div className="flex justify-between"><span className="text-muted">Billed annually</span><b>{aud(unit * seats * 12 * 1.1, true)} inc GST</b></div>}
            <div className="flex justify-between"><span className="text-muted">First invoice</span><b>{trial ? fmt(addDays(today(), 30), { day: 'numeric', month: 'short', year: 'numeric' }) : 'Today'}</b></div>
          </div>
          <Btn kind="primary" type="submit" className="w-full mt-5 !py-2">{trial ? 'Start trial' : 'Create subscription'}</Btn>
        </Card>
      </form>
    </>
  )
}

