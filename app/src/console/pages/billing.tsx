import { useState } from 'react'
import { Download, Mail, Play } from 'lucide-react'
import { addDays, daysBetween, downloadText, fmt, today, toCsv } from '../../lib'
import { aud, invoiceLines, invoiceTotals, invTotal } from '../domain'
import { go, update, useCan, useS } from '../store'
import type { InvStatus } from '../types'
import { Btn, Callout, Card, closeModal, Grid, openModal, PageHead, Stat, Status, Table, Tabs } from '../ui'
import { invoiceActions } from './customer'

type F = 'all' | 'open' | 'overdue' | 'paid' | 'other'

export default function Billing() {
  const s = useS()
  const canBill = useCan('billing')
  const [f, setF] = useState<F>('all')
  const now = today()
  const month = now.slice(0, 7)
  const match = (st: InvStatus) => f === 'all' || (f === 'open' && st === 'Open') || (f === 'overdue' && st === 'Overdue') || (f === 'paid' && st === 'Paid') || (f === 'other' && ['Void', 'Refunded', 'Credited'].includes(st))
  const list = s.invoices.filter((i) => match(i.status))
  const cust = (id: string) => s.customers.find((c) => c.id === id)
  const overdue = s.invoices.filter((i) => i.status === 'Overdue')
  const open = s.invoices.filter((i) => i.status === 'Open')
  const collected = s.invoices.filter((i) => i.status === 'Paid' && i.paidAt?.startsWith(month)).reduce((t, i) => t + invTotal(i), 0)
  const gst = s.invoices.filter((i) => i.status === 'Paid' && i.paidAt?.startsWith(month)).reduce((t, i) => t + invoiceTotals(i.lines).gst, 0)
  const due = s.customers.filter((c) => (c.status === 'Active' || c.status === 'Past due') && c.renewsOn <= now)

  const runBilling = () => {
    update((d) => {
      for (const c of d.customers) {
        if (!(c.status === 'Active' || c.status === 'Past due') || c.renewsOn > now) continue
        const n = d.seq.invoice++
        const end = addDays(c.renewsOn, c.cycle === 'Annual' ? 365 : 30)
        d.invoices.unshift({ id: `inv-${n}`, number: `GRV-${n}`, customerId: c.id, date: now, due: addDays(now, c.payment.type === 'Invoice' ? 30 : 14), period: `${c.renewsOn} to ${addDays(end, -1)}`, lines: invoiceLines(d, c), status: c.payment.type === 'Invoice' ? 'Open' : 'Paid', paidAt: c.payment.type === 'Invoice' ? undefined : now, reminders: 0 })
        c.renewsOn = end
      }
    }, { action: 'Ran billing', detail: `${due.length} renewals invoiced` }, `${due.length} invoices issued. Card and direct debit payments collected.`)
    closeModal()
  }

  const markOverdue = () => update((d) => {
    for (const i of d.invoices) if (i.status === 'Open' && i.due < now) {
      i.status = 'Overdue'
      const c = d.customers.find((x) => x.id === i.customerId)
      if (c && c.status === 'Active') c.status = 'Past due'
    }
  }, { action: 'Checked for overdue invoices' }, 'Overdue check complete')

  const remindAll = () => update((d) => { for (const i of d.invoices) if (i.status === 'Overdue') i.reminders++ }, { action: 'Sent payment reminders', detail: `${overdue.length} overdue invoices` }, `${overdue.length} reminders sent`)

  const exportCsv = () => downloadText('grove-invoices.csv', toCsv([
    ['Invoice', 'Customer', 'Issued', 'Due', 'Subtotal', 'GST', 'Total', 'Status', 'Paid'],
    ...list.map((i) => { const t = invoiceTotals(i.lines); return [i.number, cust(i.customerId)?.name, i.date, i.due, t.sub.toFixed(2), t.gst.toFixed(2), t.total.toFixed(2), i.status, i.paidAt ?? ''] }),
  ]), 'text/csv')

  return (
    <>
      <PageHead title="Billing" sub="Invoices across all customers, payment collection and dunning. Totals include GST.">
        <Btn onClick={exportCsv}><Download size={14} /> Export CSV</Btn>
        {canBill && <Btn onClick={markOverdue}>Check for overdue</Btn>}
        {canBill && <Btn kind="primary" onClick={() => openModal('Run billing', (
          <div className="space-y-3">
            {due.length === 0 ? <p>No subscriptions are due to renew today. Billing runs automatically each night; this button runs it now.</p> : (
              <>
                <p>{due.length} subscriptions are due. Card and direct debit customers are charged straight away; invoice customers get a tax invoice on 30-day terms.</p>
                <ul className="text-[13px] list-disc pl-5">{due.map((c) => <li key={c.id}>{c.name}, renewed {fmt(c.renewsOn)}</li>)}</ul>
              </>
            )}
            <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" disabled={!due.length} onClick={runBilling}>Issue {due.length} invoices</Btn></div>
          </div>
        ))}><Play size={14} /> Run billing</Btn>}
      </PageHead>
      <Grid cols={4} className="mb-4">
        <Stat label="Collected this month" value={aud(collected)} sub={`Includes ${aud(gst)} GST to remit`} tone={2} />
        <Stat label="Awaiting payment" value={aud(open.reduce((t, i) => t + invTotal(i), 0))} sub={`${open.length} invoices within terms`} tone={3} onClick={() => setF('open')} />
        <Stat label="Overdue" value={aud(overdue.reduce((t, i) => t + invTotal(i), 0))} sub={`${overdue.length} invoices, ${new Set(overdue.map((i) => i.customerId)).size} customers`} tone={4} onClick={() => setF('overdue')} />
        <Stat label="Renewals due" value={due.length} sub="Waiting for tonight's billing run" tone={1} />
      </Grid>
      {overdue.length > 0 && (
        <Card title="Dunning" className="mb-4" action={canBill && <Btn onClick={remindAll}><Mail size={14} /> Remind all overdue</Btn>}>
          <Callout tone="warn" className="mb-3">Reminders go out automatically at 3, 10 and 21 days late. After 30 days the account is past due; after 45 days Finance may suspend it.</Callout>
          <div className="grid gap-2 md:grid-cols-2">
            {overdue.map((i) => (
              <button key={i.id} type="button" onClick={() => go('customers', i.customerId)} className="text-left rounded-xl border border-line px-3.5 py-2.5 hover:border-brand-200">
                <span className="flex justify-between gap-2"><b>{cust(i.customerId)?.name}</b><span className="font-semibold">{aud(invTotal(i), true)}</span></span>
                <span className="block text-[12.5px] text-muted">{i.number} · {daysBetween(i.due, now)} days late · {i.reminders} reminders sent · {cust(i.customerId)?.payment.detail}</span>
              </button>
            ))}
          </div>
        </Card>
      )}
      <Tabs<F> value={f} onChange={setF} tabs={[{ id: 'all', label: 'All' }, { id: 'open', label: 'Open' }, { id: 'overdue', label: 'Overdue' }, { id: 'paid', label: 'Paid' }, { id: 'other', label: 'Void, refunded & credited' }]} />
      <Card pad={false}>
        <Table head={['Invoice', 'Customer', 'Issued', 'Due', 'Total', 'Status', '']} rows={list.slice(0, 120).map((i) => {
          const c = cust(i.customerId)
          return [
            <span className="font-semibold">{i.number}</span>,
            c ? <button type="button" className="hover:text-brand-700 hover:underline text-left" onClick={() => go('customers', c.id)}>{c.name}</button> : 'Deleted customer',
            fmt(i.date, { day: 'numeric', month: 'short', year: '2-digit' }), fmt(i.due, { day: 'numeric', month: 'short', year: '2-digit' }), aud(invTotal(i), true), <Status s={i.status} />,
            c ? invoiceActions(i, c, canBill) : '',
          ]
        })} empty="No invoices" />
      </Card>
    </>
  )
}
