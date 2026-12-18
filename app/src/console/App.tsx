import { useEffect, useState, type ReactNode } from 'react'
import { Building2, CreditCard, LayoutDashboard, LifeBuoy, Menu, Moon, Package, RotateCcw, ScrollText, Search, ShieldCheck, Sun, UsersRound, X, LogOut } from 'lucide-react'
import { go, useMe, useStore } from './store'
import { Btn, cx, IconBtn, Initials, ModalHost, openModal, closeModal, Toast } from './ui'
import Overview from './pages/overview'
import { Customers } from './pages/customers'
import CustomerPage from './pages/customer'
import Billing from './pages/billing'
import Support from './pages/support'
import Plans from './pages/plans'
import { AuditPage, Team } from './pages/admin'
import SignIn from './pages/signin'

const NAV: { id: string; label: string; icon: ReactNode; page: (param?: string) => ReactNode; badge?: () => number }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} />, page: () => <Overview /> },
  { id: 'customers', label: 'Customers', icon: <Building2 size={18} />, page: (p) => (p ? <CustomerPage id={p} /> : <Customers />) },
  { id: 'billing', label: 'Billing', icon: <CreditCard size={18} />, page: () => <Billing />, badge: () => useStore.getState().s.invoices.filter((i) => i.status === 'Overdue').length },
  { id: 'support', label: 'Support', icon: <LifeBuoy size={18} />, page: () => <Support />, badge: () => useStore.getState().s.tickets.filter((t) => t.status === 'Open').length },
  { id: 'plans', label: 'Plans & pricing', icon: <Package size={18} />, page: () => <Plans /> },
  { id: 'team', label: 'Team & access', icon: <UsersRound size={18} />, page: () => <Team /> },
  { id: 'audit', label: 'Audit log', icon: <ScrollText size={18} />, page: () => <AuditPage /> },
]

function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('grove-theme', dark ? 'dark' : 'light')
  }, [dark])
  return [dark, setDark] as const
}

function SearchBox() {
  const s = useStore((x) => x.s)
  const [q, setQ] = useState('')
  const hits = q.trim().length < 2 ? [] : s.customers.filter((c) => (c.name + c.domain + c.contact.name + c.contact.email + c.abn).toLowerCase().includes(q.toLowerCase())).slice(0, 6)
  return (
    <div className="relative w-full max-w-md">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input aria-label="Search customers" placeholder="Search customers, contacts, ABN…" value={q} onChange={(e) => setQ(e.target.value)} className="!pl-9 !py-1.5" />
      {hits.length > 0 && (
        <div className="absolute z-40 mt-1 w-full rounded-xl border border-line bg-white shadow-xl p-1">
          {hits.map((c) => (
            <button key={c.id} type="button" onClick={() => { setQ(''); go('customers', c.id) }} className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-brand-50">
              <Initials name={c.name} size={28} square />
              <span className="min-w-0"><span className="block font-semibold truncate">{c.name}</span><span className="block text-[12px] text-muted truncate">{c.contact.name} · {c.domain}</span></span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function App() {
  const { page, param, reset, signIn } = useStore()
  useStore((x) => x.s)
  const me = useMe()
  const [dark, setDark] = useTheme()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [page, param])

  if (!me) return <><SignIn /><Toast /></>
  const cur = NAV.find((n) => n.id === page) ?? NAV[0]

  const side = (
    <nav className="flex flex-col gap-0.5 p-3">
      {NAV.map((n) => {
        const b = n.badge?.() ?? 0
        return (
          <button key={n.id} type="button" onClick={() => go(n.id)} className={cx('nav flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium text-left', cur.id === n.id ? 'bg-brand-50 text-brand-700' : 'text-muted hover:bg-slate-50 hover:text-ink')}>
            {n.icon}
            <span className="flex-1">{n.label}</span>
            {b > 0 && <span className="rounded-full bg-rose-50 text-rose-700 text-[11px] font-bold px-1.5">{b}</span>}
          </button>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen lg:pl-60">
      <aside className={cx('fixed inset-y-0 left-0 z-40 w-60 border-r border-line bg-white flex flex-col transition-transform lg:translate-x-0', open ? 'translate-x-0 shadow-2xl' : '-translate-x-full')}>
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-line">
          <span className="h-8 w-8 rounded-lg bg-brand-600 text-white grid place-items-center"><ShieldCheck size={18} /></span>
          <span><span className="block font-bold leading-tight">Grove Control</span><span className="block text-[11.5px] text-muted">Customer admin console</span></span>
          <IconBtn label="Close menu" onClick={() => setOpen(false)} className="ml-auto lg:hidden"><X size={18} /></IconBtn>
        </div>
        <div className="flex-1 overflow-y-auto">{side}</div>
        <div className="p-3 border-t border-line text-[12px] text-muted space-y-2">
          <p>Demo console with fictional customers. Changes stay in this browser.</p>
          <div className="flex gap-1">
            <Btn kind="ghost" onClick={() => openModal('Reset demo data?', <div className="space-y-4"><p>Every customer, invoice, ticket and log entry goes back to the original demo data.</p><div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="danger" onClick={() => { reset(); closeModal() }}>Reset</Btn></div></div>)}><RotateCcw size={14} /> Reset</Btn>
            <a className="inline-flex items-center rounded-lg px-3 py-1.5 font-semibold hover:bg-brand-50 hover:text-brand-700" href="../">Grove app</a>
          </div>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />}

      <header className="sticky top-0 z-20 h-16 border-b border-line bg-white/90 backdrop-blur flex items-center gap-3 px-4 lg:px-8">
        <IconBtn label="Open menu" onClick={() => setOpen(true)} className="lg:hidden"><Menu size={20} /></IconBtn>
        <SearchBox />
        <div className="ml-auto flex items-center gap-2">
          <IconBtn label={dark ? 'Light mode' : 'Dark mode'} onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</IconBtn>
          <div className="hidden sm:flex items-center gap-2 pl-2">
            <Initials name={me.name} size={32} />
            <span className="leading-tight"><span className="block font-semibold text-[13px]">{me.name}</span><span className="block text-[11.5px] text-muted">{me.role}</span></span>
          </div>
          <IconBtn label="Sign out" onClick={() => signIn(undefined)}><LogOut size={18} /></IconBtn>
        </div>
      </header>

      <main key={page + (param ?? '')} className="p-4 lg:p-8 max-w-[1400px] fade-in">{cur.page(param)}</main>
      <ModalHost />
      <Toast />
    </div>
  )
}
