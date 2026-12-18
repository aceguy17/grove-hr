import { useState, type ReactNode } from 'react'
import { ArrowLeft, Ban, CirclePlay, Download, ExternalLink, FileText, KeyRound, Mail, Plus, RefreshCw, ShieldOff, Trash2, UserPlus } from 'lucide-react'
import { addDays, daysBetween, downloadText, fmt, fmtStamp, today, uid } from '../../lib'
import {
  ANNUAL_DISCOUNT, aud, billable, CAN, healthLabel, healthTone, invoiceLines, invoiceTotals, invTotal, modulesOf, MODULES, moduleName, mrr, num, outstanding, planOf, unitPrice,
} from '../domain'
import { go, notify, update, useCan, useMe, useS } from '../store'
import type { AdminUser, Customer, Cycle, Invoice, PlanId, State } from '../types'
import { Badge, Bar, Btn, Callout, Card, closeModal, cx, Field, formData, Grid, Initials, Locked, openModal, PageHead, Row, Stat, Status, Table, Tabs } from '../ui'
import { NewCustomer } from './customers'
import { NewTicket, TicketView } from './support'

type Tab = 'overview' | 'subscription' | 'billing' | 'users' | 'usage' | 'support' | 'settings' | 'activity'
const long = (d?: string) => fmt(d, { day: 'numeric', month: 'short', year: 'numeric' })

export default function CustomerPage({ id }: { id: string }) {
  const s = useS()
  const [tab, setTab] = useState<Tab>('overview')
  if (id === 'new') return <NewCustomer />
  const c = s.customers.find((x) => x.id === id)
  if (!c) return <><PageHead title="Customer not found" /><Btn onClick={() => go('customers')}>Back to customers</Btn></>
  const tickets = s.tickets.filter((t) => t.customerId === c.id && t.status !== 'Resolved').length
  const due = outstanding(s, c.id)
  return (
    <>
      <Btn kind="link" onClick={() => go('customers')} className="mb-3"><ArrowLeft size={14} /> Customers</Btn>
      <PageHead
        title={<span className="flex items-center gap-3"><Initials name={c.name} size={40} square />{c.name}</span>}
        sub={<span className="flex flex-wrap items-center gap-2"><Status s={c.status} /><Badge tone={0}>{planOf(s, c).name} · {c.cycle}</Badge><span>{c.domain.replace('.example', '')}.grovehr.app</span><span>· Customer since {long(c.createdAt)}</span></span>}
      >
        <Lifecycle c={c} />
      </PageHead>
      {c.status === 'Past due' && <Callout tone="warn" className="mb-4">{aud(due, true)} is overdue. The workspace stays open for 30 days after the first missed payment, then Finance can suspend it.</Callout>}
      {c.status === 'Suspended' && <Callout tone="warn" className="mb-4">Suspended: {c.suspendedReason}. Users see a read-only notice and cannot sign in until the account is reactivated.</Callout>}
      {c.status === 'Trial' && c.trialEnds && <Callout className="mb-4">Trial ends {long(c.trialEnds)} ({daysBetween(today(), c.trialEnds)} days). Convert it to start billing, or extend it.</Callout>}
      {c.status === 'Cancelled' && <Callout tone="lock" className="mb-4">Cancelled. Reason: {c.cancelReason ?? 'not recorded'}. Data is kept for 90 days after cancellation, then deleted.</Callout>}
      <Tabs<Tab> value={tab} onChange={setTab} tabs={[
        { id: 'overview', label: 'Overview' }, { id: 'subscription', label: 'Subscription' }, { id: 'billing', label: <>Billing {due > 0 && <Badge tone={4}>{aud(due)}</Badge>}</> },
        { id: 'users', label: 'Admin users' }, { id: 'usage', label: 'Usage' }, { id: 'support', label: <>Support {tickets > 0 && <Badge tone={3}>{tickets}</Badge>}</> },
        { id: 'settings', label: 'Settings & data' }, { id: 'activity', label: 'Activity' },
      ]} />
      {tab === 'overview' && <Overview c={c} />}
      {tab === 'subscription' && <Subscription c={c} />}
      {tab === 'billing' && <BillingTab c={c} />}
      {tab === 'users' && <Users c={c} />}
      {tab === 'usage' && <Usage c={c} />}
      {tab === 'support' && <SupportTab c={c} />}
      {tab === 'settings' && <Settings c={c} />}
      {tab === 'activity' && <Activity c={c} />}
    </>
  )
}

const mutate = (c: Customer, fn: (c: Customer, d: State) => void, action: string, detail?: string, toast?: string) =>
  update((d) => fn(d.customers.find((x) => x.id === c.id)!, d), { action, target: c.name, detail }, toast)

/* ----------------------------- Lifecycle ----------------------------- */

function Lifecycle({ c }: { c: Customer }) {
  const s = useS()
  const me = useMe()!
  const canLife = CAN.lifecycle.includes(me.role)
  const canSub = CAN.subscription.includes(me.role)
  const canImp = CAN.impersonate.includes(me.role)

  const impersonate = () => openModal('Sign in as this customer', (
    <form className="space-y-3" onSubmit={(e) => {
      const f = formData(e)
      mutate(c, () => {}, 'Signed in as customer', f.reason)
      closeModal()
      window.open('../', '_blank', 'noopener')
    }}>
      <p>You'll open {c.name}'s workspace as their owner, {c.contact.name}. The session is read-only for 30 minutes, recorded in this console's audit log and shown in the customer's own audit log.</p>
      <Field label="Reason (required)"><input name="reason" required placeholder="e.g. Ticket: roster costs not including public holiday rate" /></Field>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" type="submit"><ExternalLink size={14} /> Open workspace</Btn></div>
    </form>
  ))

  const suspend = () => openModal(`Suspend ${c.name}?`, (
    <form className="space-y-3" onSubmit={(e) => {
      const f = formData(e)
      mutate(c, (x) => { x.status = 'Suspended'; x.suspendedReason = f.reason }, 'Suspended account', f.reason, `${c.name} suspended`)
      closeModal()
    }}>
      <p>{num(c.activeEmployees)} employees and {c.users.length} admins lose access straight away. Data is kept and nothing is deleted. You can reactivate at any time.</p>
      <Field label="Reason"><select name="reason"><option>Unpaid invoices over 45 days</option><option>Security concern</option><option>Requested by customer</option><option>Breach of terms</option></select></Field>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Keep active</Btn><Btn kind="danger" type="submit">Suspend</Btn></div>
    </form>
  ))

  const cancel = () => openModal(`Cancel ${c.name}'s subscription?`, (
    <form className="space-y-3" onSubmit={(e) => {
      const f = formData(e)
      mutate(c, (x, d) => {
        x.status = 'Cancelled'; x.cancelReason = f.reason; x.activeEmployees = 0
        if (f.refund === 'on') for (const i of d.invoices) if (i.customerId === x.id && (i.status === 'Open' || i.status === 'Overdue')) i.status = 'Void'
      }, 'Cancelled subscription', f.reason, `${c.name} cancelled`)
      closeModal()
    }}>
      <p>Billing stops now. The workspace becomes read-only and its data is deleted 90 days from today ({long(addDays(today(), 90))}) unless they come back.</p>
      <Field label="Reason"><select name="reason"><option>Price</option><option>Missing features</option><option>Moved to a competitor</option><option>Business closed or sold</option><option>Poor adoption</option><option>Other</option></select></Field>
      <label className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name="refund" /> Void unpaid invoices ({aud(outstanding(s, c.id), true)})</label>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Keep subscription</Btn><Btn kind="danger" type="submit">Cancel subscription</Btn></div>
    </form>
  ))

  const extend = () => openModal('Extend trial', (
    <form className="space-y-3" onSubmit={(e) => {
      const n = Number(formData(e).days)
      mutate(c, (x) => { x.trialEnds = addDays(x.trialEnds ?? today(), n); x.renewsOn = x.trialEnds }, 'Extended trial', `${n} days`, `Trial extended by ${n} days`)
      closeModal()
    }}>
      <Field label="Extra days"><select name="days"><option>7</option><option>14</option><option>30</option></select></Field>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" type="submit">Extend</Btn></div>
    </form>
  ))

  const convert = () => {
    mutate(c, (x, d) => {
      x.status = 'Active'; x.trialEnds = undefined
      const start = today()
      x.renewsOn = addDays(start, x.cycle === 'Annual' ? 365 : 30)
      const n = d.seq.invoice++
      d.invoices.unshift({ id: `inv-${n}`, number: `GRV-${n}`, customerId: x.id, date: start, due: addDays(start, 14), period: `${start} to ${addDays(start, x.cycle === 'Annual' ? 364 : 29)}`, lines: invoiceLines(d, x), status: 'Open', reminders: 0 })
    }, 'Converted trial to paid', `${planOf(s, c).name}, ${c.cycle.toLowerCase()}`, `${c.name} is now a paying customer. First invoice issued.`)
  }

  const reactivate = () => mutate(c, (x) => {
    x.status = 'Active'; x.suspendedReason = undefined; x.cancelReason = undefined
    if (!x.activeEmployees) x.activeEmployees = x.usage.findLast((u) => u > 0) ?? x.seats
    x.renewsOn = addDays(today(), x.cycle === 'Annual' ? 365 : 30)
  }, 'Reactivated account', undefined, `${c.name} reactivated`)

  return (
    <>
      {canImp && c.status !== 'Cancelled' && <Btn onClick={impersonate}><ExternalLink size={14} /> Sign in as customer</Btn>}
      {c.status === 'Trial' && canSub && <><Btn onClick={extend}>Extend trial</Btn><Btn kind="primary" onClick={convert}><CirclePlay size={14} /> Convert to paid</Btn></>}
      {(c.status === 'Suspended' || c.status === 'Cancelled') && (canLife || canSub) && <Btn kind="primary" onClick={reactivate}><RefreshCw size={14} /> Reactivate</Btn>}
      {(c.status === 'Active' || c.status === 'Past due') && canLife && <Btn kind="danger" onClick={suspend}><Ban size={14} /> Suspend</Btn>}
      {c.status !== 'Cancelled' && canLife && <Btn kind="danger" onClick={cancel}>Cancel subscription</Btn>}
    </>
  )
}

/* ----------------------------- Overview ----------------------------- */

function Overview({ c }: { c: Customer }) {
  const s = useS()
  const me = useMe()!
  const [note, setNote] = useState('')
  const csm = s.staff.find((x) => x.id === c.csm)
  const factors = [
    { k: 'Seat utilisation', v: Math.min(100, Math.round((c.activeEmployees / Math.max(1, c.seats)) * 100)) },
    { k: 'Admin logins (30 days)', v: Math.min(100, Math.round((c.logins30 / Math.max(1, c.activeEmployees)) * 80)) },
    { k: 'Module adoption', v: Math.round(modulesOf(s, c).reduce((t, m) => t + (c.moduleUse[m] ?? 0), c.moduleUse.core ?? 0) / (modulesOf(s, c).length + 1)) },
    { k: 'Payments on time', v: s.invoices.some((i) => i.customerId === c.id && i.status === 'Overdue') ? 20 : 100 },
  ]
  return (
    <>
      <Grid cols={4} className="mb-4">
        <Stat label="MRR" value={c.status === 'Trial' ? '—' : aud(mrr(s, c))} sub={`${aud(unitPrice(s, c), true)} × ${num(billable(c))} employees`} />
        <Stat label="Active employees" value={num(c.activeEmployees)} sub={`${num(c.seats)} seats committed`} tone={3} />
        <Stat label="Outstanding" value={aud(outstanding(s, c.id), true)} sub={c.payment.detail} tone={outstanding(s, c.id) ? 4 : 2} />
        <Stat label="Health" value={<>{c.health} <span className="text-[14px] font-semibold text-muted">{healthLabel(c.health)}</span></>} sub={`Last active ${fmt(c.lastActive)}`} tone={healthTone(c.health)} />
      </Grid>
      <Grid cols={3}>
        <Card title="Account">
          <Row k="Primary contact" v={<>{c.contact.name}<span className="block text-[12px] text-muted font-normal">{c.contact.email} · {c.contact.phone}</span></>} />
          <Row k="Billing email" v={c.billingEmail} />
          <Row k="ABN" v={c.abn} />
          <Row k="Industry" v={`${c.industry}, ${c.state}`} />
          <Row k="Data region" v={`Australia (${c.settings.region})`} />
          <Row k="Success manager" v={csm?.name} />
          <Row k={c.status === 'Trial' ? 'Trial ends' : 'Next renewal'} v={long(c.status === 'Trial' ? c.trialEnds : c.renewsOn)} />
        </Card>
        <Card title="Health score">
          <div className="space-y-3">
            {factors.map((f) => <div key={f.k}><div className="flex justify-between text-[13px] mb-1"><span>{f.k}</span><span className="text-muted">{f.v}</span></div><Bar value={f.v} tone={f.v >= 70 ? 'bg-emerald-500' : f.v >= 45 ? 'bg-amber-500' : 'bg-rose-500'} /></div>)}
          </div>
          <p className="text-[12px] text-muted mt-3">Weighted from seat use, admin activity, module adoption and payment history. Recalculated nightly.</p>
        </Card>
        <Card title="Notes">
          <form className="flex gap-2 mb-3" onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; mutate(c, (x) => x.notes.unshift({ id: uid('n'), at: new Date().toISOString(), by: me.name, text: note.trim() }), 'Added note'); setNote('') }}>
            <input aria-label="New note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an internal note" />
            <Btn type="submit" kind="primary">Add</Btn>
          </form>
          {c.notes.length === 0 ? <p className="text-muted text-[13px]">No notes yet. Notes are internal and never shown to the customer.</p> : (
            <ul className="space-y-2.5">{c.notes.map((n) => <li key={n.id} className="text-[13px]"><p>{n.text}</p><p className="text-[11.5px] text-muted">{n.by} · {fmtStamp(n.at)}</p></li>)}</ul>
          )}
        </Card>
      </Grid>
    </>
  )
}

/* --------------------------- Subscription --------------------------- */

function Subscription({ c }: { c: Customer }) {
  const s = useS()
  const can = useCan('subscription')
  const [plan, setPlan] = useState<PlanId>(c.plan)
  const [cycle, setCycle] = useState<Cycle>(c.cycle)
  const [seats, setSeats] = useState(c.seats)
  const [addons, setAddons] = useState(c.addons)
  const [discount, setDiscount] = useState(c.discount)
  const [coupon, setCoupon] = useState(c.coupon ?? '')
  const [customPrice, setCustomPrice] = useState(c.customPrice ?? s.plans.find((p) => p.id === 'enterprise')!.price)
  const p = s.plans.find((x) => x.id === plan)!
  const next: Customer = { ...c, plan, cycle, seats, addons: addons.filter((a) => !p.modules.includes(a)), discount, coupon: coupon || undefined, customPrice: plan === 'enterprise' ? customPrice : undefined }
  const before = unitPrice(s, c) * billable(c)
  const after = unitPrice(s, next) * billable(next)
  const changed = JSON.stringify([c.plan, c.cycle, c.seats, c.addons, c.discount, c.coupon ?? '', c.customPrice]) !== JSON.stringify([next.plan, next.cycle, next.seats, next.addons, next.discount, next.coupon ?? '', next.customPrice])
  const daysLeft = Math.max(0, daysBetween(today(), c.renewsOn))
  const periodDays = c.cycle === 'Annual' ? 365 : 30
  const prorate = c.status === 'Active' || c.status === 'Past due' ? Math.round((after - before) * (c.cycle === 'Annual' ? 12 : 1) * (daysLeft / periodDays) * 100) / 100 : 0
  const lost = modulesOf(s, c).filter((m) => !modulesOf(s, next).includes(m))

  const applyCoupon = (code: string) => {
    setCoupon(code)
    const k = s.coupons.find((x) => x.code === code)
    setDiscount(k ? k.percent : 0)
  }

  const save = () => {
    mutate(c, (x, d) => {
      Object.assign(x, next)
      if (next.coupon && next.coupon !== c.coupon) { const k = d.coupons.find((q) => q.code === next.coupon); if (k) k.uses++ }
      if (prorate > 0) {
        const n = d.seq.invoice++
        d.invoices.unshift({ id: `inv-${n}`, number: `GRV-${n}`, customerId: x.id, date: today(), due: addDays(today(), 14), period: `${today()} to ${c.renewsOn}`, lines: [{ desc: `Prorated change for ${daysLeft} days remaining in the current period`, qty: 1, unit: prorate }], status: 'Open', reminders: 0 })
      }
    }, 'Changed subscription', `${planOf(s, c).name} → ${p.name}, ${c.cycle} → ${cycle}, seats ${c.seats} → ${seats}${discount !== c.discount ? `, discount ${discount}%` : ''}`,
    prorate > 0 ? `Subscription updated. Prorated invoice of ${aud(prorate * 1.1, true)} issued` : prorate < 0 ? `Subscription updated. ${aud(-prorate, true)} credit applies to the next invoice` : 'Subscription updated')
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_340px] items-start">
      <div className="space-y-4">
        {!can && <Locked what="the subscription" />}
        <Card title="Plan">
          <fieldset disabled={!can} className="grid sm:grid-cols-2 xl:grid-cols-4 gap-2">
            {s.plans.map((x) => (
              <label key={x.id} className={cx('cursor-pointer rounded-xl border p-3', plan === x.id ? 'border-brand-500 bg-brand-50' : 'border-line')}>
                <span className="flex items-center gap-2 text-ink font-semibold text-[14px]"><input type="radio" name="plan" checked={plan === x.id} onChange={() => setPlan(x.id)} />{x.name}{x.id === c.plan && <Badge tone={2}>Current</Badge>}</span>
                <span className="block mt-1 text-[12px] font-normal">{x.id === 'enterprise' ? 'Negotiated' : `${aud(x.price)} / employee / month`}</span>
              </label>
            ))}
          </fieldset>
        </Card>
        <Card title="Seats, cycle and price">
          <fieldset disabled={!can} className="grid sm:grid-cols-3 gap-3">
            <Field label="Committed seats" hint={`${num(c.activeEmployees)} active employees. Billing uses the larger number.`}><input type="number" min={p.minSeats} value={seats} onChange={(e) => setSeats(Number(e.target.value))} /></Field>
            <Field label="Billing cycle"><select value={cycle} onChange={(e) => setCycle(e.target.value as Cycle)}><option>Monthly</option><option value="Annual">Annual (save {ANNUAL_DISCOUNT * 100}%)</option></select></Field>
            {plan === 'enterprise' && <Field label="Negotiated price per employee"><input type="number" step="0.05" value={customPrice} onChange={(e) => setCustomPrice(Number(e.target.value))} /></Field>}
            <Field label="Coupon"><select value={coupon} onChange={(e) => applyCoupon(e.target.value)}><option value="">None</option>{s.coupons.filter((k) => k.active || k.code === c.coupon).map((k) => <option key={k.code} value={k.code}>{k.code} ({k.percent}%)</option>)}</select></Field>
            <Field label="Discount %"><input type="number" min={0} max={50} value={discount} onChange={(e) => setDiscount(Math.min(50, Math.max(0, Number(e.target.value))))} /></Field>
          </fieldset>
        </Card>
        <Card title="Modules">
          <fieldset disabled={!can} className="grid sm:grid-cols-2 gap-2">
            <label className="flex items-center gap-2 text-ink font-normal text-[13.5px]"><input type="checkbox" checked disabled /> HR Core <Badge tone={2}>All plans</Badge></label>
            {MODULES.map((m) => {
              const inPlan = p.modules.includes(m.id)
              return (
                <label key={m.id} className="flex items-center gap-2 text-ink font-normal text-[13.5px]">
                  <input type="checkbox" checked={inPlan || addons.includes(m.id)} disabled={inPlan} onChange={(e) => setAddons(e.target.checked ? [...addons, m.id] : addons.filter((a) => a !== m.id))} />
                  {m.name} {inPlan ? <Badge tone={2}>In plan</Badge> : <span className="text-muted">+{aud(m.addon, true)}</span>}
                </label>
              )
            })}
          </fieldset>
        </Card>
      </div>
      <Card title="Change preview" className="xl:sticky xl:top-20">
        <Row k="Current MRR" v={aud(before, true)} />
        <Row k="New MRR" v={aud(after, true)} />
        <Row k="Difference" v={<span className={after >= before ? 'text-emerald-700' : 'text-rose-700'}>{after >= before ? '+' : ''}{aud(after - before, true)} / month</span>} />
        {prorate !== 0 && <Row k={prorate > 0 ? 'Prorated charge now' : 'Credit on next invoice'} v={`${aud(Math.abs(prorate), true)} + GST`} />}
        {lost.length > 0 && <Callout tone="warn" className="mt-3">Turns off {lost.map(moduleName).join(', ')}. Their data is kept and comes back if switched on again.</Callout>}
        <Btn kind="primary" className="w-full mt-4 !py-2" disabled={!can || !changed} onClick={save}>Apply change</Btn>
        <p className="text-[12px] text-muted mt-2">The customer's owner gets an email confirming the change.</p>
      </Card>
    </div>
  )
}

/* ------------------------------ Billing ----------------------------- */

export function InvoiceDoc({ i, c }: { i: Invoice; c: Customer }) {
  const t = invoiceTotals(i.lines)
  return (
    <div className="space-y-4 text-[13px]">
      <div className="flex justify-between gap-4">
        <div><p className="font-bold text-[15px]">Grove HR Pty Ltd</p><p className="text-muted">ABN 00 000 000 000 (demo)</p></div>
        <div className="text-right"><p className="font-bold text-[15px]">Tax invoice {i.number}</p><p className="text-muted">Issued {long(i.date)} · Due {long(i.due)}</p><Status s={i.status} /></div>
      </div>
      <div><p className="text-muted">Bill to</p><p className="font-semibold">{c.name}</p><p>ABN {c.abn} · {c.billingEmail}</p><p className="text-muted">Service period {i.period.replace(' to ', ' – ')}</p></div>
      <table>
        <thead><tr><th>Description</th><th className="text-right">Qty</th><th className="text-right">Unit</th><th className="text-right">Amount</th></tr></thead>
        <tbody>{i.lines.map((l, k) => <tr key={k}><td>{l.desc}</td><td className="text-right">{num(l.qty)}</td><td className="text-right">{aud(l.unit, true)}</td><td className="text-right">{aud(l.qty * l.unit, true)}</td></tr>)}</tbody>
      </table>
      <div className="ml-auto w-64"><Row k="Subtotal" v={aud(t.sub, true)} /><Row k="GST 10%" v={aud(t.gst, true)} /><Row k="Total" v={<b>{aud(t.total, true)}</b>} /></div>
    </div>
  )
}

export function invoiceActions(i: Invoice, c: Customer, canBill: boolean) {
  const set = (status: Invoice['status'], action: string, toast: string, extra?: (x: Invoice) => void) =>
    update((d) => { const x = d.invoices.find((v) => v.id === i.id)!; x.status = status; extra?.(x); if (status === 'Paid') { const cu = d.customers.find((v) => v.id === c.id)!; if (cu.status === 'Past due' && !d.invoices.some((v) => v.customerId === c.id && v.status === 'Overdue')) cu.status = 'Active' } }, { action, target: c.name, detail: `${i.number}, ${aud(invTotal(i), true)}` }, toast)
  const open = i.status === 'Open' || i.status === 'Overdue'
  return (
    <span className="flex gap-1 justify-end">
      <Btn kind="ghost" onClick={() => openModal(`Invoice ${i.number}`, <InvoiceDoc i={i} c={c} />, true)}><FileText size={14} /> View</Btn>
      {canBill && open && <Btn kind="ghost" onClick={() => set('Paid', 'Recorded payment', `${i.number} marked as paid`, (x) => (x.paidAt = today()))}>Mark paid</Btn>}
      {canBill && open && <Btn kind="ghost" onClick={() => update((d) => { d.invoices.find((v) => v.id === i.id)!.reminders++ }, { action: 'Sent payment reminder', target: c.name, detail: i.number }, `Reminder sent to ${c.billingEmail}`)}><Mail size={14} /> Remind</Btn>}
      {canBill && open && <Btn kind="ghost" onClick={() => set('Void', 'Voided invoice', `${i.number} voided`)}>Void</Btn>}
      {canBill && i.status === 'Paid' && <Btn kind="ghost" onClick={() => openModal('Refund or credit', (
        <div className="space-y-3">
          <p>{i.number} was paid {long(i.paidAt)} for {aud(invTotal(i), true)}.</p>
          <div className="flex justify-end gap-2">
            <Btn onClick={() => { set('Credited', 'Issued credit note', `Credit note issued for ${i.number}`); closeModal() }}>Credit to account</Btn>
            <Btn kind="danger" onClick={() => { set('Refunded', 'Refunded invoice', `Refund of ${aud(invTotal(i), true)} sent to ${c.payment.detail}`); closeModal() }}>Refund to {c.payment.type.toLowerCase()}</Btn>
          </div>
        </div>
      ))}>Refund</Btn>}
    </span>
  )
}

function BillingTab({ c }: { c: Customer }) {
  const s = useS()
  const canBill = useCan('billing')
  const inv = s.invoices.filter((i) => i.customerId === c.id)
  const paid = inv.filter((i) => i.status === 'Paid').reduce((t, i) => t + invTotal(i), 0)

  const charge = () => openModal('One-off charge', (
    <form className="space-y-3" onSubmit={(e) => {
      const f = formData(e)
      update((d) => { const n = d.seq.invoice++; d.invoices.unshift({ id: `inv-${n}`, number: `GRV-${n}`, customerId: c.id, date: today(), due: addDays(today(), 14), period: `${today()} to ${today()}`, lines: [{ desc: f.desc, qty: 1, unit: Number(f.amount) }], status: 'Open', reminders: 0 }) }, { action: 'Issued one-off invoice', target: c.name, detail: `${f.desc}, ${aud(Number(f.amount), true)}` }, 'Invoice issued')
      closeModal()
    }}>
      <Field label="Description"><select name="desc"><option>Implementation and data migration</option><option>Payroll integration setup</option><option>Training workshop (half day)</option><option>Additional sandbox workspace</option></select></Field>
      <Field label="Amount ex GST (AUD)"><input name="amount" type="number" step="0.01" min="1" required defaultValue={1500} /></Field>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" type="submit">Issue invoice</Btn></div>
    </form>
  ))

  const payment = () => openModal('Payment method', (
    <form className="space-y-3" onSubmit={(e) => {
      const f = formData(e)
      const detail = f.type === 'Card' ? `Visa ending ${f.last4 || '4242'}` : f.type === 'Direct debit' ? `BSB ${f.bsb || '062-000'} ···${(f.acct || '123').slice(-3)}` : '30-day terms'
      update((d) => { const x = d.customers.find((v) => v.id === c.id)!; x.payment = { type: f.type as Customer['payment']['type'], detail }; x.billingEmail = f.billingEmail }, { action: 'Changed payment method', target: c.name, detail }, 'Payment method updated')
      closeModal()
    }}>
      <Field label="Method"><select name="type" defaultValue={c.payment.type}><option>Card</option><option>Direct debit</option><option>Invoice</option></select></Field>
      <div className="grid grid-cols-3 gap-2"><Field label="Card last 4"><input name="last4" maxLength={4} /></Field><Field label="BSB"><input name="bsb" /></Field><Field label="Account"><input name="acct" /></Field></div>
      <Field label="Billing email"><input name="billingEmail" type="email" defaultValue={c.billingEmail} /></Field>
      <p className="text-[12px] text-muted">In production card and bank details go straight to the payment provider; this console only ever sees the last digits.</p>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" type="submit">Save</Btn></div>
    </form>
  ))

  return (
    <>
      <Grid cols={3} className="mb-4">
        <Stat label="Outstanding" value={aud(outstanding(s, c.id), true)} tone={outstanding(s, c.id) ? 4 : 2} />
        <Stat label="Paid to date" value={aud(paid, true)} sub={`${inv.length} invoices`} tone={2} />
        <Stat label="Payment method" value={<span className="text-[16px]">{c.payment.type}</span>} sub={`${c.payment.detail} · ${c.billingEmail}`} tone={3} />
      </Grid>
      {!canBill && <Locked what="billing" />}
      <Card title="Invoices" pad={false} className="mt-4" action={canBill && <span className="flex gap-2"><Btn onClick={payment}>Payment method</Btn><Btn kind="primary" onClick={charge}><Plus size={14} /> One-off charge</Btn></span>}>
        <Table head={['Invoice', 'Issued', 'Due', 'Amount inc GST', 'Status', '']} rows={inv.map((i) => [
          <span className="font-semibold">{i.number}</span>, fmt(i.date, { day: 'numeric', month: 'short', year: '2-digit' }), fmt(i.due, { day: 'numeric', month: 'short', year: '2-digit' }), aud(invTotal(i), true),
          <span className="flex items-center gap-1.5"><Status s={i.status} />{i.reminders > 0 && <span className="text-[11.5px] text-muted">{i.reminders} reminders</span>}</span>,
          invoiceActions(i, c, canBill),
        ])} empty={c.status === 'Trial' ? 'No invoices during the trial' : 'No invoices yet'} />
      </Card>
    </>
  )
}

/* ------------------------------- Users ------------------------------ */

function Users({ c }: { c: Customer }) {
  const can = useCan('users')
  const act = (u: AdminUser, fn: (x: AdminUser, cu: Customer) => void, action: string, toast: string) =>
    update((d) => { const cu = d.customers.find((v) => v.id === c.id)!; fn(cu.users.find((v) => v.id === u.id)!, cu) }, { action, target: c.name, detail: u.email }, toast)
  const add = () => openModal('Invite an administrator', (
    <form className="space-y-3" onSubmit={(e) => {
      const f = formData(e)
      update((d) => { d.customers.find((v) => v.id === c.id)!.users.push({ id: uid('u'), name: f.name, email: f.email, role: f.role as AdminUser['role'], mfa: false, invited: true }) }, { action: 'Invited customer admin', target: c.name, detail: f.email }, `Invite sent to ${f.email}`)
      closeModal()
    }}>
      <Field label="Name"><input name="name" required /></Field>
      <Field label="Email"><input name="email" type="email" required /></Field>
      <Field label="Role"><select name="role"><option>HR admin</option><option>Payroll admin</option></select></Field>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" type="submit">Send invite</Btn></div>
    </form>
  ))
  return (
    <>
      {!can && <Locked what="customer users" />}
      <Card title="Workspace administrators" pad={false} className={can ? '' : 'mt-4'} action={can && <Btn kind="primary" onClick={add}><UserPlus size={14} /> Invite admin</Btn>}>
        <Table head={['Name', 'Role', 'MFA', 'Last sign-in', '']} rows={c.users.map((u) => [
          <span className="flex items-center gap-2.5"><Initials name={u.name} size={30} /><span><span className="block font-semibold">{u.name}</span><span className="block text-[12px] text-muted">{u.email}</span></span></span>,
          u.role, u.mfa ? <Badge tone={2}>On</Badge> : <Badge tone={1}>Off</Badge>, u.invited ? <Status s="Invited" /> : fmt(u.lastLogin),
          can ? (
            <span className="flex gap-1 justify-end">
              {u.invited && <Btn kind="ghost" onClick={() => act(u, () => {}, 'Resent invite', `Invite resent to ${u.email}`)}><Mail size={14} /> Resend</Btn>}
              {!u.invited && <Btn kind="ghost" onClick={() => act(u, () => {}, 'Sent password reset', `Password reset link sent to ${u.email}`)}><KeyRound size={14} /> Reset password</Btn>}
              {u.mfa && <Btn kind="ghost" onClick={() => act(u, (x) => (x.mfa = false), 'Reset MFA', `MFA reset. ${u.name} sets it up again at next sign-in`)}><ShieldOff size={14} /> Reset MFA</Btn>}
              {u.role !== 'Owner' && <Btn kind="ghost" onClick={() => act(u, (x, cu) => { cu.users.forEach((v) => { if (v.role === 'Owner') v.role = 'HR admin' }); x.role = 'Owner'; cu.contact = { ...cu.contact, name: x.name, email: x.email } }, 'Transferred ownership', `${u.name} is now the owner`)}>Make owner</Btn>}
              {u.role !== 'Owner' && <Btn kind="ghost" onClick={() => act(u, (x, cu) => { cu.users = cu.users.filter((v) => v.id !== x.id) }, 'Removed customer admin', `${u.name} removed`)}><Trash2 size={14} /></Btn>}
            </span>
          ) : '',
        ])} />
      </Card>
      <p className="text-[12.5px] text-muted mt-3">These are the customer's Grove administrators. Their employees manage their own access inside Grove and are not listed here.</p>
    </>
  )
}

/* ------------------------------- Usage ------------------------------ */

function Usage({ c }: { c: Customer }) {
  const s = useS()
  const max = Math.max(...c.usage, c.seats, 1)
  const mods = ['core', ...modulesOf(s, c)]
  return (
    <Grid cols={2}>
      <Card title="Active employees, last 12 months">
        <div className="flex items-end gap-1.5 h-44" role="img" aria-label="Active employees by month">
          {c.usage.map((u, i) => {
            const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (11 - i))
            return (
              <div key={i} className="flex-1 flex flex-col items-center justify-end h-full group relative" title={`${d.toLocaleDateString('en-AU', { month: 'short', year: 'numeric' })}: ${num(u)} employees`}>
                <div className={cx('w-full rounded-t', i === 11 ? 'bg-brand-600' : 'bg-brand-200')} style={{ height: `${(u / max) * 100}%`, minHeight: u ? 2 : 0 }} />
                <span className="text-[10px] text-muted mt-1">{d.toLocaleDateString('en-AU', { month: 'narrow' })}</span>
              </div>
            )
          })}
        </div>
        <p className="text-[12.5px] text-muted mt-3">{num(c.activeEmployees)} active now against {num(c.seats)} committed seats{c.activeEmployees > c.seats ? `. ${num(c.activeEmployees - c.seats)} over commitment, billed at the same rate` : ''}.</p>
      </Card>
      <Card title="Module adoption" action={<span className="text-[12.5px] text-muted">{num(c.logins30)} sign-ins in 30 days</span>}>
        <div className="space-y-3">
          {mods.map((m) => (
            <div key={m}>
              <div className="flex justify-between text-[13px] mb-1"><span>{m === 'core' ? 'HR Core' : moduleName(m)}</span><span className="text-muted">{c.moduleUse[m] ?? 0}% of employees</span></div>
              <Bar value={c.moduleUse[m] ?? 0} tone={(c.moduleUse[m] ?? 0) < 25 ? 'bg-amber-500' : 'bg-brand-500'} />
            </div>
          ))}
        </div>
        {mods.some((m) => (c.moduleUse[m] ?? 0) < 25) && <Callout tone="warn" className="mt-4">Low adoption on a paid module is the strongest early sign of churn. Offer a training session.</Callout>}
      </Card>
    </Grid>
  )
}

/* ------------------------------ Support ----------------------------- */

function SupportTab({ c }: { c: Customer }) {
  const s = useS()
  const can = useCan('support')
  const list = s.tickets.filter((t) => t.customerId === c.id)
  return (
    <Card title="Tickets" pad={false} action={can && <Btn kind="primary" onClick={() => openModal('New ticket', <NewTicket customerId={c.id} />)}><Plus size={14} /> New ticket</Btn>}>
      <Table head={['Subject', 'Priority', 'Status', 'Assignee', 'Opened']} rows={list.map((t) => [
        <span className="font-semibold">{t.subject}</span>, <Status s={t.priority} />, <Status s={t.status} />, s.staff.find((x) => x.id === t.assignee)?.name ?? <span className="text-muted">Unassigned</span>, fmtStamp(t.created),
      ])} onRow={(i) => openModal(list[i].subject, <TicketView id={list[i].id} />, true)} empty="No tickets from this customer" />
    </Card>
  )
}

/* ------------------------------ Settings ---------------------------- */

function Settings({ c }: { c: Customer }) {
  const s = useS()
  const can = useCan('subscription')
  const canLife = useCan('lifecycle')
  const toggle = (k: 'sso' | 'ai' | 'sandbox', label: string) => (
    <label className="flex items-start gap-3 py-2.5 border-b border-line last:border-0 text-ink font-normal text-[13.5px]">
      <input type="checkbox" aria-label={label} checked={c.settings[k]} disabled={!can} onChange={(e) => mutate(c, (x) => (x.settings[k] = e.target.checked), `${e.target.checked ? 'Enabled' : 'Disabled'} ${label}`, undefined, `${label} ${e.target.checked ? 'on' : 'off'}`)} className="mt-0.5" />
      <span>{label}<span className="block text-[12px] text-muted">{{ sso: 'Customer admins can connect Entra ID, Okta or Google Workspace.', ai: 'AI drafting and the data assistant. The customer can also switch this off themselves.', sandbox: 'A copy of the workspace for testing changes, refreshed weekly.' }[k]}</span></span>
    </label>
  )
  const exportData = () => {
    const data = { customer: c, invoices: s.invoices.filter((i) => i.customerId === c.id), tickets: s.tickets.filter((t) => t.customerId === c.id) }
    downloadText(`${c.domain.replace('.example', '')}-account-export.json`, JSON.stringify(data, null, 2), 'application/json')
    mutate(c, () => {}, 'Exported account data')
  }
  const del = () => openModal('Delete workspace permanently', (
    <form className="space-y-3" onSubmit={(e) => {
      if (formData(e).confirm !== c.name) return notify('Type the company name exactly to confirm')
      update((d) => { d.customers = d.customers.filter((x) => x.id !== c.id); d.tickets = d.tickets.filter((t) => t.customerId !== c.id) }, { action: 'Deleted workspace', target: c.name, detail: 'All employee data erased; invoices kept for 7 years for tax records' }, `${c.name} deleted`)
      closeModal(); go('customers')
    }}>
      <Callout tone="warn">This erases every employee record, document and setting in the workspace. It cannot be undone. Invoices are kept for tax records.</Callout>
      <Field label={`Type ${c.name} to confirm`}><input name="confirm" autoComplete="off" /></Field>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="danger" type="submit">Delete permanently</Btn></div>
    </form>
  ))
  return (
    <Grid cols={2}>
      <Card title="Workspace features">
        {!can && <Locked what="workspace features" />}
        {toggle('sso', 'Single sign-on')}
        {toggle('ai', 'AI features')}
        {toggle('sandbox', 'Sandbox workspace')}
      </Card>
      <Card title="Data">
        <Row k="Data region" v={`Australia (${c.settings.region})`} />
        <Row k="Workspace address" v={`${c.domain.replace('.example', '')}.grovehr.app`} />
        <Row k="Retention after cancellation" v="90 days" />
        <div className="flex flex-wrap gap-2 mt-4">
          <Btn onClick={exportData}><Download size={14} /> Export account data</Btn>
          {canLife && c.status === 'Cancelled' && <Btn kind="danger" onClick={del}><Trash2 size={14} /> Delete workspace</Btn>}
        </div>
        {c.status !== 'Cancelled' && <p className="text-[12px] text-muted mt-3">A workspace can only be deleted after its subscription is cancelled.</p>}
      </Card>
    </Grid>
  )
}

/* ------------------------------ Activity ---------------------------- */

function Activity({ c }: { c: Customer }) {
  const s = useS()
  const list = s.audit.filter((a) => a.target === c.name)
  const items: { at: string; text: ReactNode }[] = [
    ...list.map((a) => ({ at: a.at, text: <><b>{a.actor}</b> {a.action.toLowerCase()}{a.detail && <span className="text-muted">: {a.detail}</span>}</> })),
    { at: c.createdAt + 'T09:00:00Z', text: <><b>{c.contact.name}</b> signed up for a trial</> },
  ]
  return (
    <Card title="Account activity">
      <ol className="relative border-l border-line ml-2 space-y-4">
        {items.map((it, i) => <li key={i} className="pl-5 relative"><span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-500" /><p className="text-[13.5px]">{it.text}</p><p className="text-[12px] text-muted">{it.at.length > 10 ? fmtStamp(it.at) : long(it.at)}</p></li>)}
      </ol>
    </Card>
  )
}
