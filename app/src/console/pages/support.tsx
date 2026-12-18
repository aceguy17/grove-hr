import { useEffect, useState } from 'react'
import { ExternalLink, Plus } from 'lucide-react'
import { fmtStamp, uid } from '../../lib'
import { go, update, useCan, useMe, useS, useStore } from '../store'
import type { Priority, Ticket, TicketStatus } from '../types'
import { Badge, Btn, Card, closeModal, cx, Field, formData, Initials, openModal, PageHead, Status, Table, Tabs } from '../ui'

const PRI: Priority[] = ['Low', 'Normal', 'High', 'Urgent']
const age = (at: string) => {
  const h = Math.max(1, Math.round((Date.now() - new Date(at).getTime()) / 3600000))
  return h < 48 ? `${h}h` : `${Math.round(h / 24)}d`
}

export function NewTicket({ customerId }: { customerId?: string }) {
  const s = useS()
  const me = useMe()!
  return (
    <form className="space-y-3" onSubmit={(e) => {
      const f = formData(e)
      const c = s.customers.find((x) => x.id === f.customer)!
      const now = new Date().toISOString()
      update((d) => { d.tickets.unshift({ id: uid('tk'), customerId: c.id, subject: f.subject, priority: f.priority as Priority, status: 'Open', created: now, assignee: me.id, messages: [{ from: me.name, at: now, text: f.body, internal: true }] }) }, { action: 'Opened ticket', target: c.name, detail: f.subject }, 'Ticket created')
      closeModal()
    }}>
      <Field label="Customer"><select name="customer" defaultValue={customerId}>{s.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <Field label="Subject"><input name="subject" required /></Field>
      <Field label="Priority"><select name="priority" defaultValue="Normal">{PRI.map((p) => <option key={p}>{p}</option>)}</select></Field>
      <Field label="Details"><textarea name="body" rows={4} required /></Field>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" type="submit">Create ticket</Btn></div>
    </form>
  )
}

export function TicketView({ id }: { id: string }) {
  const s = useStore((x) => x.s)
  const me = useMe()!
  const can = useCan('support')
  const [text, setText] = useState('')
  const [internal, setInternal] = useState(false)
  const t = s.tickets.find((x) => x.id === id)
  if (!t) return null
  const c = s.customers.find((x) => x.id === t.customerId)
  const patch = (fn: (x: Ticket) => void, action: string, detail?: string, toast?: string) =>
    update((d) => fn(d.tickets.find((x) => x.id === id)!), { action, target: c?.name, detail: detail ?? t.subject }, toast)
  const send = (resolve: boolean) => {
    if (!text.trim()) return
    patch((x) => { x.messages.push({ from: me.name, at: new Date().toISOString(), text: text.trim(), internal }); x.status = resolve ? 'Resolved' : internal ? x.status : 'Pending'; x.assignee ??= me.id }, internal ? 'Added internal note' : resolve ? 'Replied and resolved ticket' : 'Replied to ticket', undefined, internal ? 'Note added' : `Reply emailed to ${c?.contact.email}`)
    setText('')
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <button type="button" className="font-semibold text-brand-600 hover:underline inline-flex items-center gap-1" onClick={() => { closeModal(); go('customers', t.customerId) }}>{c?.name} <ExternalLink size={12} /></button>
        <span className="text-muted">· {c?.contact.name} · opened {fmtStamp(t.created)}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Status"><select aria-label="Ticket status" disabled={!can} value={t.status} onChange={(e) => patch((x) => (x.status = e.target.value as TicketStatus), 'Changed ticket status', `${t.subject}: ${e.target.value}`)}>{['Open', 'Pending', 'Resolved'].map((v) => <option key={v}>{v}</option>)}</select></Field>
        <Field label="Priority"><select disabled={!can} value={t.priority} onChange={(e) => patch((x) => (x.priority = e.target.value as Priority), 'Changed ticket priority', `${t.subject}: ${e.target.value}`)}>{PRI.map((v) => <option key={v}>{v}</option>)}</select></Field>
        <Field label="Assignee"><select disabled={!can} value={t.assignee ?? ''} onChange={(e) => patch((x) => (x.assignee = e.target.value || undefined), 'Assigned ticket', `${t.subject}: ${s.staff.find((x) => x.id === e.target.value)?.name ?? 'nobody'}`)}><option value="">Unassigned</option>{s.staff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      </div>
      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
        {t.messages.map((m, i) => {
          const staff = s.staff.some((x) => x.name === m.from)
          return (
            <div key={i} className={cx('flex gap-2.5', staff && 'flex-row-reverse text-right')}>
              <Initials name={m.from} size={28} />
              <div className={cx('rounded-xl px-3.5 py-2.5 max-w-[80%] text-left', m.internal ? 'bg-amber-50 border border-amber-100' : staff ? 'bg-brand-50' : 'bg-slate-50')}>
                <p className="text-[12px] text-muted mb-0.5"><b className="text-ink">{m.from}</b> · {fmtStamp(m.at)}{m.internal && ' · internal note'}</p>
                <p className="text-[13.5px] whitespace-pre-wrap">{m.text}</p>
              </div>
            </div>
          )
        })}
      </div>
      {can && (
        <div className="space-y-2">
          <textarea aria-label="Reply" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={internal ? 'Internal note, only visible to the Grove team' : `Reply to ${c?.contact.name}`} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} /> Internal note</label>
            <span className="flex gap-2">{!internal && <Btn onClick={() => send(true)}>Send and resolve</Btn>}<Btn kind="primary" onClick={() => send(false)}>{internal ? 'Add note' : 'Send reply'}</Btn></span>
          </div>
        </div>
      )}
    </div>
  )
}

export default function Support() {
  const s = useS()
  const me = useMe()!
  const { param } = useStore()
  const [tab, setTab] = useState<'open' | 'mine' | 'unassigned' | 'resolved'>('open')
  const pri = (p: Priority) => PRI.indexOf(p)
  const list = s.tickets
    .filter((t) => (tab === 'resolved' ? t.status === 'Resolved' : t.status !== 'Resolved') && (tab !== 'mine' || t.assignee === me.id) && (tab !== 'unassigned' || !t.assignee))
    .sort((a, b) => pri(b.priority) - pri(a.priority) || a.created.localeCompare(b.created))
  useEffect(() => {
    const t = useStore.getState().s.tickets.find((x) => x.id === param)
    if (t) openModal(t.subject, <TicketView id={t.id} />, true)
  }, [param])
  const count = (fn: (t: Ticket) => boolean) => s.tickets.filter(fn).length
  return (
    <>
      <PageHead title="Support" sub="Every customer's tickets in one queue, most urgent first.">
        <Btn kind="primary" onClick={() => openModal('New ticket', <NewTicket />)}><Plus size={14} /> New ticket</Btn>
      </PageHead>
      <Tabs value={tab} onChange={setTab} tabs={[
        { id: 'open', label: <>Open <span className="text-muted font-normal">{count((t) => t.status !== 'Resolved')}</span></> },
        { id: 'mine', label: <>Assigned to me <span className="text-muted font-normal">{count((t) => t.status !== 'Resolved' && t.assignee === me.id)}</span></> },
        { id: 'unassigned', label: <>Unassigned <span className="text-muted font-normal">{count((t) => t.status !== 'Resolved' && !t.assignee)}</span></> },
        { id: 'resolved', label: 'Resolved' },
      ]} />
      <Card pad={false}>
        <Table head={['Ticket', 'Customer', 'Priority', 'Status', 'Assignee', 'Age', 'Messages']} rows={list.map((t) => [
          <span className="font-semibold">{t.subject}</span>,
          s.customers.find((c) => c.id === t.customerId)?.name ?? '—',
          <Status s={t.priority} />, <Status s={t.status} />,
          s.staff.find((x) => x.id === t.assignee)?.name ?? <Badge tone={1}>Unassigned</Badge>,
          age(t.created), t.messages.length,
        ])} onRow={(i) => openModal(list[i].subject, <TicketView id={list[i].id} />, true)} empty="Nothing here" />
      </Card>
    </>
  )
}
