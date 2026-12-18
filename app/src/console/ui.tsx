// Small UI kit for Grove Control. Matches the look of the Grove demo without pulling in its data.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { Info, Lock, TriangleAlert, X } from 'lucide-react'
import { initials } from '../lib'
import { useStore } from './store'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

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

export function Toast() {
  const { toast, toastAt } = useStore()
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!toastAt) return
    setShow(true)
    const t = setTimeout(() => setShow(false), 3200)
    return () => clearTimeout(t)
  }, [toastAt])
  return (
    <div role="status" className={cx('fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#1b243e] text-white px-4 py-2.5 text-[13px] shadow-lg transition-opacity', show ? 'opacity-100' : 'opacity-0 pointer-events-none')}>
      {toast}
    </div>
  )
}

type BtnKind = 'primary' | 'outline' | 'ghost' | 'danger' | 'link'
export function Btn({ kind = 'outline', children, className, ...p }: { kind?: BtnKind } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const k = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm',
    outline: 'bg-white border border-line hover:bg-brand-50 hover:text-brand-700',
    ghost: 'hover:bg-brand-50 hover:text-brand-700',
    danger: 'bg-white border border-red-200 text-red-700 hover:bg-red-50',
    link: 'text-brand-600 hover:underline !px-0 !py-0',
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

export const PageHead = ({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
    <div className="min-w-0">
      <h1>{title}</h1>
      {sub && <div className="text-muted mt-1 max-w-3xl">{sub}</div>}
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

export const TONES = ['bg-brand-50 text-brand-700', 'bg-amber-50 text-amber-700', 'bg-emerald-50 text-emerald-700', 'bg-sky-50 text-sky-700', 'bg-rose-50 text-rose-700', 'bg-slate-100 text-slate-600']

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

export const Badge = ({ children, tone = 5, className }: { children: ReactNode; tone?: number; className?: string }) => (
  <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap', TONES[tone], className)}>{children}</span>
)

const STATUS_TONE: Record<string, number> = {
  Active: 2, Paid: 2, Resolved: 2, Healthy: 2,
  Trial: 3, Open: 3, Pending: 1, Watch: 1, Normal: 5, Low: 5, High: 1,
  'Past due': 4, Overdue: 4, Urgent: 4, 'At risk': 4, Suspended: 4,
  Cancelled: 5, Void: 5, Refunded: 5, Credited: 5, Invited: 3,
}
export const Status = ({ s }: { s: string }) => <Badge tone={STATUS_TONE[s] ?? 5}>{s}</Badge>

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

export const Tabs = <T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (t: T) => void }) => (
  <div className="flex gap-1 border-b border-line mb-5 overflow-x-auto" role="tablist">
    {tabs.map((t) => (
      <button key={t.id} role="tab" aria-selected={value === t.id} type="button" onClick={() => onChange(t.id)} className={cx('px-3 py-2 text-[13.5px] font-semibold border-b-2 -mb-px whitespace-nowrap', value === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-muted hover:text-ink')}>
        {t.label}
      </button>
    ))}
  </div>
)

export function Table({ head, rows, empty = 'Nothing to show', onRow }: { head: ReactNode[]; rows: ReactNode[][]; empty?: string; onRow?: (i: number) => void }) {
  return (
    <div className="scroll-x">
      <table>
        <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.length ? rows.map((r, i) => (
            <tr key={i} className={cx('hover:bg-[#fbfbfe]', onRow && 'cursor-pointer')} onClick={onRow ? () => onRow(i) : undefined}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          )) : (
            <tr><td colSpan={head.length}><Empty>{empty}</Empty></td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export const Initials = ({ name, size = 34, square }: { name: string; size?: number; square?: boolean }) => (
  <span className={cx('bg-brand-100 text-brand-700 font-semibold inline-flex items-center justify-center shrink-0', square ? 'rounded-lg' : 'rounded-full')} style={{ width: size, height: size, fontSize: size * 0.36 }}>
    {initials(name)}
  </span>
)

export const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) => (
  <label className="block space-y-1">
    <span>{label}</span>
    {children}
    {hint && <span className="block text-[12px] font-normal">{hint}</span>}
  </label>
)

export const Locked = ({ what }: { what: string }) => <Callout tone="lock">Your role can view {what} but not change it.</Callout>

/** Collects a form's named fields into a plain object. */
export const formData = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>
}

export const Row = ({ k, v }: { k: ReactNode; v: ReactNode }) => (
  <div className="flex justify-between gap-4 py-2 border-b border-line last:border-0 text-[13.5px]">
    <span className="text-muted">{k}</span>
    <span className="text-right font-medium min-w-0">{v}</span>
  </div>
)
