import { useEffect, useRef, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { Sparkles, X, Info, TriangleAlert, Lock } from 'lucide-react'
import { photos } from './photos'
import { initials } from './lib'
import { go, useS, useUi } from './store'
import { canSee } from './domain'
import type { Employee } from './types'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ------------------------------ Modal ------------------------------ */

const useModal = create<{ title?: string; body?: ReactNode; wide?: boolean }>(() => ({}))
export const openModal = (title: string, body: ReactNode, wide = false) => useModal.setState({ title, body, wide })
export const closeModal = () => useModal.setState({ title: undefined, body: undefined })

export function ModalHost() {
  const { title, body, wide } = useModal()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (body && !d.open) d.showModal()
    if (!body && d.open) d.close()
  }, [body])
  return (
    <dialog ref={ref} onClose={closeModal} className={cx('m-auto rounded-2xl border-0 p-0 shadow-2xl w-[calc(100%-24px)]', wide ? 'max-w-3xl' : 'max-w-lg')}>
      {body && (
        <div className="p-6 fade-in">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-[18px]">{title}</h2>
            <IconBtn label="Close" onClick={closeModal}><X size={18} /></IconBtn>
          </div>
          {body}
        </div>
      )}
    </dialog>
  )
}

/* ----------------------------- Toast ------------------------------- */

export function Toast() {
  const { toast, toastAt } = useUi()
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!toastAt) return
    setShow(true)
    const t = setTimeout(() => setShow(false), 3200)
    return () => clearTimeout(t)
  }, [toastAt])
  return (
    <div role="status" className={cx('fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-ink text-white px-4 py-2.5 text-[13px] shadow-lg transition-opacity', show ? 'opacity-100' : 'opacity-0 pointer-events-none')}>
      {toast}
    </div>
  )
}

/* ---------------------------- Buttons ------------------------------ */

type BtnKind = 'primary' | 'outline' | 'ghost' | 'danger' | 'link'
export function Btn({ kind = 'outline', children, className, ...p }: { kind?: BtnKind } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const k = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm',
    outline: 'bg-white border border-line hover:bg-brand-50 hover:text-brand-700',
    ghost: 'hover:bg-brand-50 hover:text-brand-700',
    danger: 'bg-white border border-red-200 text-red-700 hover:bg-red-50',
    link: 'text-brand-600 hover:underline px-0 py-0',
  }[kind]
  return (
    <button type="button" {...p} className={cx('inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors', k, className)}>
      {children}
    </button>
  )
}

export const IconBtn = ({ label, children, onClick, className }: { label: string; children: ReactNode; onClick: () => void; className?: string }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className={cx('inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-brand-50 hover:text-brand-700', className)}>
    {children}
  </button>
)

/* ----------------------------- Layout ------------------------------ */

export const PageHead = ({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
    <div>
      <h1>{title}</h1>
      {sub && <p className="text-muted mt-1 max-w-3xl">{sub}</p>}
    </div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </div>
)

export const Card = ({ children, className, title, action, pad = true }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode; pad?: boolean }) => (
  <section className={cx('rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(20,30,60,.04)]', className)}>
    {title && (
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
        <h2>{title}</h2>
        {action}
      </div>
    )}
    <div className={cx(pad && 'px-5 pb-5', pad && !title && 'pt-5')}>{children}</div>
  </section>
)

export const Grid = ({ children, cols = 3, className }: { children: ReactNode; cols?: 2 | 3 | 4; className?: string }) => (
  <div className={cx('grid gap-4 [&>*]:min-w-0', cols === 2 && 'lg:grid-cols-2', cols === 3 && 'md:grid-cols-2 xl:grid-cols-3', cols === 4 && 'sm:grid-cols-2 xl:grid-cols-4', className)}>{children}</div>
)

export const Stat = ({ label, value, sub, icon, tone = 0, onClick }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: number; onClick?: () => void }) => (
  <button type="button" onClick={onClick} disabled={!onClick} className="text-left rounded-2xl border border-line bg-white p-4 flex gap-3 items-start hover:border-brand-200 disabled:opacity-100 disabled:cursor-default">
    {icon && <span className={cx('rounded-xl p-2.5', TONES[tone])}>{icon}</span>}
    <span className="min-w-0">
      <span className="block text-[12.5px] text-muted font-medium">{label}</span>
      <span className="block text-[24px] font-bold tracking-tight leading-tight mt-0.5">{value}</span>
      {sub && <span className="block text-[12px] text-muted mt-0.5">{sub}</span>}
    </span>
  </button>
)

export const TONES = ['bg-brand-50 text-brand-700', 'bg-amber-50 text-amber-700', 'bg-emerald-50 text-emerald-700', 'bg-sky-50 text-sky-700', 'bg-rose-50 text-rose-700', 'bg-slate-100 text-slate-600']

export const Badge = ({ children, tone = 5, className }: { children: ReactNode; tone?: number; className?: string }) => (
  <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap', TONES[tone], className)}>{children}</span>
)

const STATUS_TONE: Record<string, number> = {
  Approved: 2, Complete: 2, Current: 2, Synced: 2, Active: 2, Signed: 2, Delivered: 2, Hired: 2, Done: 2, Open: 3, Live: 2, Included: 2, Resolved: 2, Paid: 2, 'Ready now': 2, 'Sent to payroll': 2,
  Pending: 1, Expiring: 1, Submitted: 1, Conflict: 1, Requested: 1, 'Candidate action': 1, Onboarding: 3, 'In progress': 3, Assigned: 3, Queued: 1, Draft: 5, Sent: 3, Offer: 3, Interview: 3, Shortlisted: 0, Checks: 1, Applied: 5, Pool: 0, '1–2 years': 1, '3+ years': 5,
  Declined: 4, Overdue: 4, 'On leave': 1, Unfilled: 1, Expired: 4, Missing: 4, Failed: 4, Flagged: 4, Rejected: 4, Withdrawn: 4, Terminated: 4, 'No evidence': 1, Cancelled: 5, Closed: 5, 'Not requested': 5, Retried: 1,
}
export const Status = ({ s }: { s: string }) => <Badge tone={STATUS_TONE[s] ?? 5}>{s}</Badge>

export const AiTag = () => (
  <Badge tone={0} className="!bg-gradient-to-r from-brand-50 to-fuchsia-50"><Sparkles size={11} /> AI draft</Badge>
)

export const Bar = ({ value, tone = 'bg-brand-500', className }: { value: number; tone?: string; className?: string }) => (
  <div className={cx('h-2 rounded-full bg-slate-100 overflow-hidden', className)}>
    <div className={cx('h-full rounded-full', tone)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
  </div>
)

export const Empty = ({ children }: { children: ReactNode }) => <p className="text-muted text-center py-8 text-[13px]">{children}</p>

export const Callout = ({ children, tone = 'info', className }: { children: ReactNode; tone?: 'info' | 'warn' | 'lock'; className?: string }) => {
  const t = { info: 'bg-sky-50 text-sky-900 border-sky-100', warn: 'bg-amber-50 text-amber-900 border-amber-100', lock: 'bg-slate-50 text-slate-700 border-slate-200' }[tone]
  const I = { info: Info, warn: TriangleAlert, lock: Lock }[tone]
  return (
    <div className={cx('flex gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] leading-relaxed', t, className)}>
      <I size={16} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  )
}

export const Tabs = <T extends string>({ tabs, value, onChange }: { tabs: readonly T[] | { id: T; label: ReactNode }[]; value: T; onChange: (t: T) => void }) => (
  <div className="flex gap-1 border-b border-line mb-5 overflow-x-auto">
    {tabs.map((t) => {
      const id = (typeof t === 'string' ? t : t.id) as T
      const label = typeof t === 'string' ? t : t.label
      return (
        <button key={id} type="button" onClick={() => onChange(id)} className={cx('px-3 py-2 text-[13.5px] font-semibold border-b-2 -mb-px whitespace-nowrap', value === id ? 'border-brand-600 text-brand-700' : 'border-transparent text-muted hover:text-ink')}>
          {label}
        </button>
      )
    })}
  </div>
)

export function Table({ head, rows, empty = 'Nothing to show' }: { head: ReactNode[]; rows: ReactNode[][]; empty?: string }) {
  return (
    <div className="scroll-x">
      <table>
        <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.length ? rows.map((r, i) => <tr key={i} className="hover:bg-[#fbfbfe]">{r.map((c, j) => <td key={j}>{c}</td>)}</tr>) : (
            <tr><td colSpan={head.length}><Empty>{empty}</Empty></td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

/* ----------------------------- People ------------------------------ */

export const Avatar = ({ e, size = 34 }: { e?: Pick<Employee, 'name' | 'photo'>; size?: number }) =>
  e?.photo !== undefined ? (
    <img src={photos[e.photo]} alt="" width={size} height={size} className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />
  ) : (
    <span className="rounded-full bg-brand-100 text-brand-700 font-semibold inline-flex items-center justify-center shrink-0" style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials(e?.name ?? '?')}
    </span>
  )

/** Avatar and name. Opens the profile when the current role may see it. */
export function Who({ id, sub, size = 34 }: { id?: string; sub?: ReactNode; size?: number }) {
  const s = useS()
  const { role } = useUi()
  const e = s.employees.find((x) => x.id === id)
  if (!e) return <span className="text-muted">Unassigned</span>
  const p = s.positions.find((x) => x.id === e.positionId)
  const allowed = canSee(s, role, e.id)
  const inner = (
    <>
      <Avatar e={e} size={size} />
      <span className="min-w-0 text-left">
        <span className="block font-semibold truncate">{e.name}</span>
        <span className="block text-[12px] text-muted truncate">{sub ?? p?.title}</span>
      </span>
    </>
  )
  return allowed ? (
    <button type="button" onClick={() => go('profile', e.id)} className="flex items-center gap-2.5 min-w-0 hover:text-brand-700">{inner}</button>
  ) : (
    <span className="flex items-center gap-2.5 min-w-0">{inner}</span>
  )
}

/* ------------------------------ Forms ------------------------------ */

export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) => (
  <label className="space-y-1">
    <span>{label}</span>
    {children}
    {hint && <span className="block text-[11.5px] font-normal">{hint}</span>}
  </label>
)

export function Form({ children, onSubmit, submit = 'Save', extra }: { children: ReactNode; onSubmit: (data: Record<string, string>) => string | void; submit?: string; extra?: ReactNode }) {
  const [err, setErr] = useState('')
  return (
    <form
      className="space-y-3"
      onSubmit={(ev) => {
        ev.preventDefault()
        const data = Object.fromEntries([...new FormData(ev.currentTarget).entries()].map(([k, v]) => [k, String(v).trim()]))
        const res = onSubmit(data)
        if (typeof res === 'string') setErr(res)
      }}
    >
      {children}
      {err && <p role="alert" className="text-[13px] text-red-700">{err}</p>}
      <div className="flex justify-end gap-2 pt-2">
        {extra}
        <Btn kind="outline" onClick={closeModal}>Cancel</Btn>
        <Btn kind="primary" type="submit">{submit}</Btn>
      </div>
    </form>
  )
}

export const Select = ({ name, options, value, onChange }: { name?: string; options: (string | [string, string])[]; value?: string; onChange?: (v: string) => void }) => (
  <select name={name} defaultValue={onChange ? undefined : value} value={onChange ? value : undefined} onChange={onChange ? (e) => onChange(e.target.value) : undefined}>
    {options.map((o) => {
      const [v, t] = Array.isArray(o) ? o : [o, o]
      return <option key={v} value={v}>{t}</option>
    })}
  </select>
)

/* ----------------------------- Charts ------------------------------ */

const PALETTE = ['#5b54e0', '#16a083', '#e08a2b', '#3d86e0', '#d0578d', '#8a94a8']

export function HBars({ data, format = (n: number) => String(n), max }: { data: { label: string; value: number; note?: string }[]; format?: (n: number) => string; max?: number }) {
  const m = max ?? Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="space-y-2.5">
      {data.map((d, i) => (
        <div key={d.label}>
          <div className="flex justify-between text-[13px] mb-1"><span>{d.label}</span><b>{format(d.value)}{d.note && <span className="text-muted font-normal"> · {d.note}</span>}</b></div>
          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(d.value / m) * 100}%`, background: PALETTE[i % PALETTE.length] }} /></div>
        </div>
      ))}
    </div>
  )
}

export function Columns({ data, format = (n: number) => String(n), height = 160 }: { data: { label: string; value: number }[]; format?: (n: number) => string; height?: number }) {
  const m = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((d) => (
        <div key={d.label} className="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0">
          <span className="text-[11.5px] font-semibold">{format(d.value)}</span>
          <div className="w-full max-w-12 rounded-t-md bg-brand-500" style={{ height: `${(d.value / m) * (height - 40)}px` }} />
          <span className="text-[11px] text-muted truncate w-full text-center">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

export function Donut({ data, size = 140 }: { data: { label: string; value: number }[]; size?: number }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1
  let acc = 0
  const r = 52, c = 2 * Math.PI * r
  return (
    <div className="flex items-center gap-5 flex-wrap">
      <svg width={size} height={size} viewBox="0 0 140 140" role="img" aria-label="Donut chart">
        {data.map((d, i) => {
          const len = (d.value / total) * c
          const el = <circle key={d.label} cx="70" cy="70" r={r} fill="none" stroke={PALETTE[i % PALETTE.length]} strokeWidth="22" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-acc} transform="rotate(-90 70 70)" />
          acc += len
          return el
        })}
        <text x="70" y="76" textAnchor="middle" className="fill-ink" fontSize="20" fontWeight="700">{total}</text>
      </svg>
      <div className="space-y-1.5 text-[13px]">
        {data.map((d, i) => (
          <div key={d.label} className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }} />{d.label} <b>{d.value}</b></div>
        ))}
      </div>
    </div>
  )
}

export function Line({ data, height = 140, format = (n: number) => String(n) }: { data: { label: string; value: number }[]; height?: number; format?: (n: number) => string }) {
  const m = Math.max(1, ...data.map((d) => d.value)), w = 100 / Math.max(1, data.length - 1)
  const pts = data.map((d, i) => `${i * w},${100 - (d.value / m) * 85}`).join(' ')
  return (
    <div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ height, width: '100%' }} role="img" aria-label="Line chart">
        <polyline points={`0,100 ${pts} 100,100`} fill="#eeedff" />
        <polyline points={pts} fill="none" stroke="#5b54e0" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex justify-between text-[11px] text-muted mt-1">{data.map((d) => <span key={d.label} title={format(d.value)}>{d.label}</span>)}</div>
    </div>
  )
}
