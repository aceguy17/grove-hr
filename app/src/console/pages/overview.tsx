import { useState } from 'react'
import { AlertTriangle, Building2, CalendarClock, CircleDollarSign, Clock, LifeBuoy, TrendingUp, UsersRound } from 'lucide-react'
import { daysBetween, fmt, today } from '../../lib'
import { aud, billable, healthLabel, invTotal, mrr, num, unitPrice } from '../domain'
import { go, useS } from '../store'
import type { State } from '../types'
import { Badge, Bar, Btn, Card, Grid, Initials, PageHead, Stat, Status, Table } from '../ui'

const monthLabel = (ago: number) => {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() - ago)
  return d.toLocaleDateString('en-AU', { month: 'short', year: '2-digit' })
}

/** MRR for each of the last 12 months, oldest first. The current month uses live subscriptions. */
export function mrrHistory(s: State) {
  return Array.from({ length: 12 }, (_, m) => {
    if (m === 11) return s.customers.reduce((t, c) => t + mrr(s, c), 0)
    return s.customers.reduce((t, c) => {
      const u = c.usage[m]
      if (!u || c.status === 'Trial') return t
      if (c.status === 'Suspended' && m >= 10) return t
      return t + unitPrice(s, c) * Math.max(u, Math.min(c.seats, u * 1.1))
    }, 0)
  })
}

export function MrrChart({ s }: { s: State }) {
  const data = mrrHistory(s)
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(...data) * 1.1 || 1
  const W = 640, H = 220, pl = 52, pb = 24, bw = (W - pl) / 12
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round((max * f) / 1000) * 1000)
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Monthly recurring revenue for the last 12 months">
        {ticks.map((t) => {
          const y = H - pb - (t / max) * (H - pb - 8)
          return (
            <g key={t}>
              <line x1={pl} x2={W} y1={y} y2={y} stroke="var(--color-line)" />
              <text x={pl - 8} y={y + 4} textAnchor="end" fontSize="10.5" fill="var(--color-muted)">{t >= 1000 ? `$${t / 1000}k` : `$${t}`}</text>
            </g>
          )
        })}
        {data.map((v, i) => {
          const h = (v / max) * (H - pb - 8)
          const x = pl + i * bw + bw * 0.18
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={pl + i * bw} y={0} width={bw} height={H - pb} fill="transparent" />
              <path d={`M${x},${H - pb} v${-Math.max(0, h - 4)} q0,-4 4,-4 h${bw * 0.64 - 8} q4,0 4,4 v${Math.max(0, h - 4)} z`} fill={i === 11 ? 'var(--color-brand-600)' : 'var(--color-brand-200)'} opacity={hover === null || hover === i ? 1 : 0.6} />
              <text x={pl + i * bw + bw / 2} y={H - 7} textAnchor="middle" fontSize="10.5" fill="var(--color-muted)">{monthLabel(11 - i)}</text>
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute top-0 rounded-lg bg-[#1b243e] text-white text-[12px] px-2.5 py-1.5 shadow-lg" style={{ left: `${((pl + hover * bw + bw / 2) / W) * 100}%`, transform: 'translateX(-50%)' }}>
          <b>{monthLabel(11 - hover)}</b> · {aud(data[hover])} MRR
        </div>
      )}
      <details className="mt-2 text-[12.5px]">
        <summary className="cursor-pointer text-muted">Show as table</summary>
        <table className="mt-2"><tbody>{data.map((v, i) => <tr key={i}><td className="!py-1">{monthLabel(11 - i)}</td><td className="!py-1 text-right">{aud(v)}</td></tr>)}</tbody></table>
      </details>
    </div>
  )
}

export default function Overview() {
  const s = useS()
  const now = today()
  const live = s.customers.filter((c) => c.status === 'Active' || c.status === 'Past due')
  const total = s.customers.reduce((t, c) => t + mrr(s, c), 0)
  const hist = mrrHistory(s)
  const growth = hist[10] ? (total - hist[10]) / hist[10] : 0
  const trials = s.customers.filter((c) => c.status === 'Trial')
  const overdue = s.invoices.filter((i) => i.status === 'Overdue')
  const overdueAmt = overdue.reduce((t, i) => t + invTotal(i), 0)
  const employees = live.reduce((t, c) => t + billable(c), 0)
  const openTickets = s.tickets.filter((t) => t.status !== 'Resolved')
  const cancelled = s.customers.filter((c) => c.status === 'Cancelled').length

  const attention: { tone: number; label: string; text: string; go: () => void }[] = [
    ...overdue.map((i) => ({ tone: 4, label: 'Overdue', text: `${s.customers.find((c) => c.id === i.customerId)?.name}: ${i.number} for ${aud(invTotal(i), true)}, ${daysBetween(i.due, now)} days late`, go: () => go('customers', i.customerId) })),
    ...trials.filter((c) => c.trialEnds && daysBetween(now, c.trialEnds) <= 10).map((c) => ({ tone: 3, label: 'Trial ending', text: `${c.name}: trial ends ${fmt(c.trialEnds)} (${daysBetween(now, c.trialEnds!)} days)`, go: () => go('customers', c.id) })),
    ...live.filter((c) => c.health < 50).map((c) => ({ tone: 1, label: 'At risk', text: `${c.name}: health ${c.health}, ${c.logins30} logins in 30 days`, go: () => go('customers', c.id) })),
    ...openTickets.filter((t) => t.priority === 'Urgent').map((t) => ({ tone: 4, label: 'Urgent ticket', text: `${s.customers.find((c) => c.id === t.customerId)?.name}: ${t.subject}`, go: () => go('support', t.id) })),
  ]

  const renewals = s.customers.filter((c) => c.cycle === 'Annual' && c.status === 'Active' && daysBetween(now, c.renewsOn) <= 90 && daysBetween(now, c.renewsOn) >= 0).sort((a, b) => a.renewsOn.localeCompare(b.renewsOn))
  const byPlan = s.plans.map((p) => ({ p, n: live.filter((c) => c.plan === p.id).length, v: live.filter((c) => c.plan === p.id).reduce((t, c) => t + mrr(s, c), 0) }))
  const recent = [...s.customers].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)

  return (
    <>
      <PageHead title="Overview" sub="Revenue, customers and what needs your attention today. Amounts are in AUD, excluding GST.">
        <Btn kind="primary" onClick={() => go('customers', 'new')}>New customer</Btn>
      </PageHead>
      <Grid cols={4} className="mb-4">
        <Stat label="Monthly recurring revenue" value={aud(total)} sub={<span>{growth >= 0 ? '▲' : '▼'} {(Math.abs(growth) * 100).toFixed(1)}% on last month · ARR {aud(total * 12)}</span>} icon={<CircleDollarSign size={20} />} tone={2} />
        <Stat label="Paying customers" value={live.length} sub={`${trials.length} on trial · ${cancelled} cancelled`} icon={<Building2 size={20} />} onClick={() => go('customers')} />
        <Stat label="Billable employees" value={num(employees)} sub={`Average ${aud(live.length ? total / live.length : 0)} per customer`} icon={<UsersRound size={20} />} tone={3} />
        <Stat label="Overdue" value={aud(overdueAmt)} sub={`${overdue.length} invoices · ${openTickets.length} open tickets`} icon={<AlertTriangle size={20} />} tone={4} onClick={() => go('billing')} />
      </Grid>

      <Grid cols={3} className="mb-4 xl:grid-cols-[2fr_1fr]">
        <Card title="Monthly recurring revenue" action={<span className="text-muted text-[12.5px] inline-flex items-center gap-1"><TrendingUp size={14} /> last 12 months</span>}>
          <MrrChart s={s} />
        </Card>
        <Card title="Revenue by plan">
          <div className="space-y-4">
            {byPlan.map(({ p, n, v }) => (
              <div key={p.id}>
                <div className="flex justify-between text-[13px] mb-1"><span className="font-semibold">{p.name} <span className="text-muted font-normal">· {n} customers</span></span><span>{aud(v)}</span></div>
                <Bar value={total ? (v / total) * 100 : 0} />
              </div>
            ))}
          </div>
        </Card>
      </Grid>

      <Grid cols={2} className="mb-4">
        <Card title="Needs attention" action={<Badge tone={attention.length ? 4 : 2}>{attention.length}</Badge>}>
          {attention.length === 0 ? <p className="text-muted">Nothing urgent. Nice.</p> : (
            <ul className="divide-y divide-line">
              {attention.slice(0, 8).map((a, i) => (
                <li key={i}><button type="button" onClick={a.go} className="w-full flex items-start gap-3 py-2.5 text-left hover:text-brand-700"><Badge tone={a.tone}>{a.label}</Badge><span className="text-[13px]">{a.text}</span></button></li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Annual renewals in the next 90 days" action={<CalendarClock size={16} className="text-muted" />} pad={false}>
          <Table head={['Customer', 'Renews', 'Health', 'ARR']} rows={renewals.map((c) => [
            <span className="font-semibold">{c.name}</span>, fmt(c.renewsOn), <Status s={healthLabel(c.health)} />, aud(mrr(s, c) * 12),
          ])} onRow={(i) => go('customers', renewals[i].id)} empty="No annual renewals in the next 90 days" />
        </Card>
      </Grid>

      <Grid cols={2}>
        <Card title="Newest customers" pad={false}>
          <Table head={['Customer', 'Plan', 'Status', 'Signed up']} rows={recent.map((c) => [
            <span className="flex items-center gap-2"><Initials name={c.name} size={26} square /><span className="font-semibold">{c.name}</span></span>,
            s.plans.find((p) => p.id === c.plan)?.name, <Status s={c.status} />, fmt(c.createdAt, { day: 'numeric', month: 'short', year: 'numeric' }),
          ])} onRow={(i) => go('customers', recent[i].id)} />
        </Card>
        <Card title="Support queue" action={<Btn kind="link" onClick={() => go('support')}>Open support</Btn>} pad={false}>
          <Table head={['Ticket', 'Priority', 'Status', 'Age']} rows={openTickets.slice(0, 6).map((t) => [
            <span><span className="font-semibold block">{t.subject}</span><span className="text-[12px] text-muted">{s.customers.find((c) => c.id === t.customerId)?.name}</span></span>,
            <Status s={t.priority} />, <Status s={t.status} />, <span className="inline-flex items-center gap-1 text-muted"><Clock size={13} />{Math.max(1, Math.round((Date.now() - new Date(t.created).getTime()) / 3600000))}h</span>,
          ])} onRow={() => go('support')} empty="Queue is clear" />
          <div className="px-5 py-3 text-[12px] text-muted flex items-center gap-1.5 border-t border-line"><LifeBuoy size={13} /> {openTickets.filter((t) => !t.assignee).length} unassigned</div>
        </Card>
      </Grid>
    </>
  )
}
