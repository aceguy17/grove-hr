import { useState, type ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import { applyTransfer, decideChange, decideLeave } from '../actions'
import { emp, pos, teamOf, timesheetVariance } from '../domain'
import { addDays, fmt, fmtLong, money } from '../lib'
import { PERSONAS, type State } from '../seed'
import { go, useS, useUi } from '../store'
import type { Role } from '../types'
import { Btn, Card, Empty, PageHead, Status, Tabs, Who } from '../ui'

export interface Item { id: string; kind: string; employeeId: string; title: ReactNode; detail: ReactNode; approve?: () => void; decline?: () => void; open?: () => void }

export function pendingApprovals(s: State, role: Role): Item[] {
  const team = new Set(teamOf(s, PERSONAS.manager).map((e) => e.id))
  const out: Item[] = []
  if (role === 'hr' || role === 'payroll') {
    for (const c of s.changes.filter((x) => x.status === 'Pending')) {
      const owner = s.fieldMap.find((f) => f.field === c.field)?.owner
      if ((owner === 'Payroll') !== (role === 'payroll')) continue
      out.push({ id: c.id, kind: 'Profile change', employeeId: c.employeeId, title: `${c.label} change needs verification`, detail: <>{c.from} → <b>{c.to}</b></>, approve: () => decideChange(c.id, true), decline: () => decideChange(c.id, false) })
    }
  }
  if (role === 'hr' || role === 'manager') {
    for (const l of s.leave.filter((x) => x.status === 'Pending' && (role === 'hr' || team.has(x.employeeId)))) {
      const clash = s.shifts.filter((sh) => sh.employeeId === l.employeeId && sh.date >= l.from && sh.date <= addDays(l.from, l.days - 1)).length
      out.push({ id: l.id, kind: 'Leave', employeeId: l.employeeId, title: `${l.kind} · ${l.days} day${l.days > 1 ? 's' : ''}`, detail: <>{fmt(l.from)} – {fmt(addDays(l.from, l.days - 1))}{clash ? <span className="text-amber-700"> · {clash} rostered shift{clash > 1 ? 's' : ''} will open</span> : null}</>, approve: () => decideLeave(l.id, true), decline: () => decideLeave(l.id, false) })
    }
  }
  if (role === 'hr') {
    for (const t of s.transfers.filter((x) => x.status === 'Pending')) {
      out.push({ id: t.id, kind: 'Transfer', employeeId: t.employeeId, title: `Move to ${pos(s, t.toPositionId)?.title}`, detail: <>Effective {fmtLong(t.effective)} · {t.reason}</>, approve: () => applyTransfer(t.id, true), decline: () => applyTransfer(t.id, false) })
    }
    for (const p of s.proposals.filter((x) => x.status === 'Submitted')) {
      out.push({ id: p.id, kind: 'Pay change', employeeId: p.employeeId, title: `Pay review proposal`, detail: <>{money(p.current, p.current < 200 ? 2 : 0)} → <b>{money(p.proposed, p.proposed < 200 ? 2 : 0)}</b> · {p.reason}</>, open: () => go('pay') })
    }
  }
  if (role === 'manager') {
    for (const t of s.timesheets.filter((x) => x.status === 'Open' && team.has(x.employeeId) && Math.abs(timesheetVariance(x)) >= 0.25)) {
      out.push({ id: t.id, kind: 'Timesheet', employeeId: t.employeeId, title: `Clocked time differs from roster`, detail: <>{fmt(t.date)} · rostered {t.rosterStart}–{t.rosterEnd}, clocked {t.start}–{t.end}</>, open: () => go('time') })
    }
  }
  if (role === 'payroll') {
    for (const x of s.sync.filter((y) => y.status === 'Conflict' || y.status === 'Failed')) {
      out.push({ id: x.id, kind: 'Payroll sync', employeeId: x.employeeId, title: `${x.status}: ${s.fieldMap.find((f) => f.field === x.field)?.label}`, detail: x.note, open: () => go('payroll') })
    }
    for (const c of s.corrections.filter((y) => y.status === 'Pending')) {
      out.push({ id: c.id, kind: 'Correction', employeeId: c.employeeId, title: `Backdated correction ${money(c.amount, 2)}`, detail: <>{c.description} · back to {fmt(c.backdatedTo)}</>, open: () => go('payroll') })
    }
  }
  return out
}

export default function Approvals() {
  const s = useS()
  const { role } = useUi()
  const [tab, setTab] = useState<'Pending' | 'History'>('Pending')
  const items = pendingApprovals(s, role)
  const history = s.audit.filter((a) => /Approved|Declined|Verified|Resolved/.test(a.action)).slice(0, 30)
  return (
    <>
      <PageHead title="Approvals" sub={role === 'payroll' ? 'Payroll-owned changes, integration exceptions and corrections waiting for you.' : role === 'manager' ? 'Leave and time exceptions for your team.' : 'Changes that need HR verification before they reach other teams.'} />
      <Tabs tabs={[{ id: 'Pending', label: `Waiting (${items.length})` }, { id: 'History', label: 'Decision history' }] as const} value={tab} onChange={setTab} />
      {tab === 'Pending' ? (
        <Card pad={false}>
          {items.length ? items.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center gap-4 px-5 py-4 border-b border-line last:border-0">
              <div className="w-56"><Who id={i.employeeId} /></div>
              <div className="flex-1 min-w-[220px]">
                <div className="flex items-center gap-2"><Status s={i.kind} /> <b>{i.title}</b></div>
                <div className="text-[13px] text-muted mt-1">{i.detail}</div>
              </div>
              <div className="flex gap-2">
                {i.decline && <Btn kind="danger" onClick={i.decline}><X size={15} /> Decline</Btn>}
                {i.approve && <Btn kind="primary" onClick={i.approve}><Check size={15} /> Approve</Btn>}
                {i.open && <Btn onClick={i.open}>Review</Btn>}
              </div>
            </div>
          )) : <Empty>Nothing is waiting for you.</Empty>}
        </Card>
      ) : (
        <Card pad={false}>
          {history.length ? history.map((a) => (
            <div key={a.id} className="px-5 py-3 border-b border-line last:border-0 text-[13.5px] flex justify-between gap-4">
              <span><b>{a.actor}</b> {a.action.toLowerCase()} {a.target && <span className="text-muted">· {emp(s, a.target)?.name ?? a.target}</span>}</span>
              <span className="text-muted whitespace-nowrap">{new Date(a.at).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span>
            </div>
          )) : <Empty>No decisions yet.</Empty>}
        </Card>
      )}
    </>
  )
}

