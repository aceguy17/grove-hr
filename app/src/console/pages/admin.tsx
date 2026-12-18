import { useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { downloadText, fmtStamp, toCsv, uid } from '../../lib'
import { CAN, type Perm } from '../domain'
import { useCan, update, useMe, useS } from '../store'
import type { StaffRole } from '../types'
import { Badge, Btn, Card, closeModal, Field, formData, Initials, Locked, openModal, PageHead, Table } from '../ui'

const ROLES: StaffRole[] = ['Owner', 'Customer success', 'Support', 'Finance']
const PERM_LABEL: Record<Perm, string> = {
  subscription: 'Create customers, change plans, trials and modules',
  billing: 'Invoices, payments, refunds and credits',
  lifecycle: 'Suspend, cancel and delete workspaces',
  impersonate: 'Sign in as a customer (with a reason)',
  users: 'Manage customer admin users',
  support: 'Work support tickets',
  plans: 'Change plans, prices and coupons',
}

export function Team() {
  const s = useS()
  const me = useMe()!
  const can = useCan('plans')
  const counts = (id: string) => s.customers.filter((c) => c.csm === id && c.status !== 'Cancelled').length
  const invite = () => openModal('Add team member', (
    <form className="space-y-3" onSubmit={(e) => {
      const f = formData(e)
      update((d) => { d.staff.push({ id: uid('st'), name: f.name, email: f.email, role: f.role as StaffRole }) }, { action: 'Added team member', target: f.name, detail: f.role }, `${f.name} added`)
      closeModal()
    }}>
      <Field label="Name"><input name="name" required /></Field>
      <Field label="Email"><input name="email" type="email" required /></Field>
      <Field label="Role"><select name="role">{ROLES.map((r) => <option key={r}>{r}</option>)}</select></Field>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" type="submit">Add</Btn></div>
    </form>
  ))
  return (
    <>
      <PageHead title="Team & access" sub="Who at Grove can use this console, and what each role is allowed to do.">
        {can && <Btn kind="primary" onClick={invite}><Plus size={14} /> Add team member</Btn>}
      </PageHead>
      {!can && <div className="mb-4"><Locked what="team access" /></div>}
      <Card title="Team" pad={false} className="mb-4">
        <Table head={['Name', 'Role', 'Accounts managed', '']} rows={s.staff.map((st) => [
          <span className="flex items-center gap-2.5"><Initials name={st.name} size={30} /><span><span className="block font-semibold">{st.name}{st.id === me.id && <span className="text-muted font-normal"> (you)</span>}</span><span className="block text-[12px] text-muted">{st.email}</span></span></span>,
          can && st.id !== me.id ? <select aria-label={`Role for ${st.name}`} className="!w-48" value={st.role} onChange={(e) => update((d) => { d.staff.find((x) => x.id === st.id)!.role = e.target.value as StaffRole }, { action: 'Changed team role', target: st.name, detail: e.target.value }, 'Role updated')}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select> : st.role,
          st.role === 'Customer success' ? counts(st.id) : '—',
          can && st.id !== me.id ? <Btn kind="ghost" onClick={() => update((d) => { d.staff = d.staff.filter((x) => x.id !== st.id); for (const c of d.customers) if (c.csm === st.id) c.csm = me.id }, { action: 'Removed team member', target: st.name }, `${st.name} removed. Their accounts move to you.`)}>Remove</Btn> : '',
        ])} />
      </Card>
      <Card title="Role permissions" pad={false}>
        <Table head={['Permission', ...ROLES]} rows={(Object.keys(CAN) as Perm[]).map((p) => [PERM_LABEL[p], ...ROLES.map((r) => (CAN[p].includes(r) ? <Badge tone={2}>Yes</Badge> : <span className="text-muted">—</span>))])} />
        <p className="px-5 py-3 text-[12.5px] text-muted border-t border-line">Every role can view all customers. Every change is written to the audit log.</p>
      </Card>
    </>
  )
}

export function AuditPage() {
  const s = useS()
  const [q, setQ] = useState('')
  const [who, setWho] = useState('')
  const list = s.audit.filter((a) => (!who || a.actor === who) && (a.action + (a.target ?? '') + (a.detail ?? '')).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageHead title="Audit log" sub="Every change made in this console, by whom and when. Entries cannot be edited or deleted.">
        <Btn onClick={() => downloadText('grove-control-audit.csv', toCsv([['When', 'Who', 'Action', 'Target', 'Detail'], ...list.map((a) => [a.at, a.actor, a.action, a.target ?? '', a.detail ?? ''])]), 'text/csv')}><Download size={14} /> Export CSV</Btn>
      </PageHead>
      <div className="flex flex-wrap gap-2 mb-4">
        <input aria-label="Search log" placeholder="Search actions, customers, details" value={q} onChange={(e) => setQ(e.target.value)} className="!w-80" />
        <select aria-label="Team member" value={who} onChange={(e) => setWho(e.target.value)} className="!w-48"><option value="">Everyone</option>{[...new Set(s.audit.map((a) => a.actor))].map((n) => <option key={n}>{n}</option>)}</select>
      </div>
      <Card pad={false}>
        <Table head={['When', 'Who', 'Action', 'Target', 'Detail']} rows={list.map((a) => [<span className="whitespace-nowrap">{fmtStamp(a.at)}</span>, a.actor, <b>{a.action}</b>, a.target ?? '—', <span className="text-muted">{a.detail ?? ''}</span>])} empty="No matching entries" />
      </Card>
    </>
  )
}
