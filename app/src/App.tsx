import { useEffect, useState, type ReactNode } from 'react'
import {
  Bell, BookOpen, BriefcaseBusiness, CalendarClock, ChartNoAxesCombined, Clock, Compass, GitBranch, HeartHandshake, Inbox, LayoutDashboard,
  Menu, Network, RotateCcw, Search, ShieldCheck, Sparkles, Target, TrendingUp, UserRound, UserRoundPlus, Users, Wallet, Settings2, BadgeCheck, X,
  Sun, Moon, CalendarDays, Palmtree, FolderOpen, Scale, LogOut, Receipt, Laptop, LifeBuoy, DoorOpen, Megaphone,
} from 'lucide-react'
import { go, ROLE_LABEL, useS, useStore, useUi } from './store'
import { PERSONAS } from './seed'
import { Avatar, Btn, closeModal, cx, IconBtn, ModalHost, openModal, Toast } from './ui'
import { pendingApprovals } from './pages/approvals'
import { visible } from './domain'
import type { Role } from './types'
import Home from './pages/home'
import { Directory, Profile } from './pages/people'
import Org from './pages/org'
import Approvals from './pages/approvals'
import Recruitment from './pages/recruit'
import OnboardingPage from './pages/onboarding'
import Compliance from './pages/compliance'
import Roster from './pages/roster'
import Timesheets from './pages/time'
import Payroll from './pages/payroll'
import Performance from './pages/performance'
import Remuneration from './pages/pay'
import Careers from './pages/careers'
import Learning from './pages/learning'
import Engage from './pages/engage'
import Insights from './pages/insights'
import Admin from './pages/admin'
import Tour from './pages/tour'
import { CalendarPage, Leave } from './pages/leave'
import Documents from './pages/documents'
import { Offboarding, Relations } from './pages/relations'
import { Assets, Expenses, HelpDesk, Visitors } from './pages/ops'
import { FeedPage } from './pages/hub'

type NavItem = { id: string; label: string; icon: ReactNode; roles: Role[]; page: () => ReactNode; module?: string }
const ALL: Role[] = ['employee', 'manager', 'hr', 'payroll']

export const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Workspace', items: [
    { id: 'home', label: 'Home', icon: <LayoutDashboard size={18} />, roles: ALL, page: () => <Home /> },
    { id: 'feed', label: 'Company feed', icon: <Megaphone size={18} />, roles: ALL, page: () => <FeedPage /> },
    { id: 'me', label: 'My profile', icon: <UserRound size={18} />, roles: ALL, page: () => <Profile self /> },
    { id: 'people', label: 'People', icon: <Users size={18} />, roles: ['manager', 'hr', 'payroll'], page: () => <Directory /> },
    { id: 'org', label: 'Org chart', icon: <Network size={18} />, roles: ['manager', 'hr'], page: () => <Org /> },
    { id: 'approvals', label: 'Approvals', icon: <Inbox size={18} />, roles: ['manager', 'hr', 'payroll'], page: () => <Approvals /> },
    { id: 'leave', label: 'Leave', icon: <Palmtree size={18} />, roles: ALL, page: () => <Leave /> },
    { id: 'calendar', label: 'Calendar', icon: <CalendarDays size={18} />, roles: ALL, page: () => <CalendarPage /> },
    { id: 'documents', label: 'Documents', icon: <FolderOpen size={18} />, roles: ALL, page: () => <Documents /> },
  ] },
  { group: 'Hire', items: [
    { id: 'recruit', label: 'Recruitment', icon: <BriefcaseBusiness size={18} />, roles: ['manager', 'hr'], page: () => <Recruitment />, module: 'recruitment' },
    { id: 'onboarding', label: 'Onboarding', icon: <UserRoundPlus size={18} />, roles: ['manager', 'hr'], page: () => <OnboardingPage /> },
    { id: 'compliance', label: 'Compliance', icon: <BadgeCheck size={18} />, roles: ['manager', 'hr'], page: () => <Compliance /> },
    { id: 'relations', label: 'Employee relations', icon: <Scale size={18} />, roles: ['manager', 'hr'], page: () => <Relations /> },
    { id: 'offboarding', label: 'Offboarding', icon: <LogOut size={18} />, roles: ALL, page: () => <Offboarding /> },
  ] },
  { group: 'Schedule & pay', items: [
    { id: 'roster', label: 'Roster', icon: <CalendarClock size={18} />, roles: ALL, page: () => <Roster />, module: 'scheduler' },
    { id: 'time', label: 'Timesheets', icon: <Clock size={18} />, roles: ['employee', 'manager', 'hr', 'payroll'], page: () => <Timesheets /> },
    { id: 'payroll', label: 'Payroll', icon: <Wallet size={18} />, roles: ['hr', 'payroll'], page: () => <Payroll />, module: 'payroll' },
  ] },
  { group: 'Develop', items: [
    { id: 'performance', label: 'Performance', icon: <Target size={18} />, roles: ALL, page: () => <Performance />, module: 'performance' },
    { id: 'pay', label: 'Pay reviews', icon: <TrendingUp size={18} />, roles: ['manager', 'hr'], page: () => <Remuneration />, module: 'performance' },
    { id: 'careers', label: 'Careers & succession', icon: <GitBranch size={18} />, roles: ALL, page: () => <Careers />, module: 'performance' },
    { id: 'learning', label: 'Learning', icon: <BookOpen size={18} />, roles: ALL, page: () => <Learning />, module: 'learning' },
    { id: 'engage', label: 'Engagement', icon: <HeartHandshake size={18} />, roles: ALL, page: () => <Engage /> },
  ] },
  { group: 'Operations', items: [
    { id: 'expenses', label: 'Expenses', icon: <Receipt size={18} />, roles: ALL, page: () => <Expenses />, module: 'operations' },
    { id: 'assets', label: 'Assets', icon: <Laptop size={18} />, roles: ALL, page: () => <Assets />, module: 'operations' },
    { id: 'helpdesk', label: 'Help desk', icon: <LifeBuoy size={18} />, roles: ALL, page: () => <HelpDesk />, module: 'operations' },
    { id: 'visitors', label: 'Visitors', icon: <DoorOpen size={18} />, roles: ['manager', 'hr'], page: () => <Visitors />, module: 'operations' },
  ] },
  { group: 'Insight & control', items: [
    { id: 'insights', label: 'Insights', icon: <ChartNoAxesCombined size={18} />, roles: ['manager', 'hr', 'payroll'], page: () => <Insights /> },
    { id: 'admin', label: 'Administration', icon: <Settings2 size={18} />, roles: ['hr'], page: () => <Admin /> },
    { id: 'tour', label: 'Guided demo', icon: <Compass size={18} />, roles: ALL, page: () => <Tour /> },
  ] },
]

const allItems = NAV.flatMap((g) => g.items)
const shown = (i: NavItem, role: Role, mods: Record<string, boolean>) => i.roles.includes(role) && (!i.module || mods[i.module] !== false)

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { role, page } = useUi()
  const s = useS()
  const count = pendingApprovals(s, role).length
  return (
    <aside className={cx('fixed inset-y-0 left-0 z-40 w-[236px] bg-white border-r border-line flex flex-col px-3 pb-4 overflow-y-auto transition-transform lg:translate-x-0', open ? 'translate-x-0 shadow-2xl' : '-translate-x-full')}>
      <div className="flex items-center justify-between px-3 pt-5 pb-3">
        <button type="button" onClick={() => go('home')} className="flex items-center gap-2 text-[23px] font-extrabold tracking-tight">
          <svg width="30" height="31" viewBox="0 0 34 34" aria-hidden="true"><path fill="#524be2" d="M2 24Q2 5 19 2q3 15-17 22M6 30Q11 14 32 12 32 33 6 30" /><path fill="#9486ff" d="M22 9Q22 2 30 1q1 8-8 8" /></svg>
          Grove
        </button>
        <IconBtn label="Close navigation" onClick={onClose} className="lg:hidden"><X size={18} /></IconBtn>
      </div>
      {NAV.map((g) => {
        const items = g.items.filter((i) => shown(i, role, s.modules))
        if (!items.length) return null
        return (
          <div key={g.group}>
            <div className="text-[10.5px] font-bold tracking-[.12em] text-slate-400 uppercase px-3 mt-5 mb-1.5">{g.group}</div>
            {items.map((i) => (
              <button
                key={i.id}
                type="button"
                onClick={() => { go(i.id); onClose() }}
                className={cx('nav w-full flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium', page === i.id || (page === 'profile' && i.id === 'people') ? 'bg-brand-50 text-brand-700 font-semibold' : 'text-slate-600 hover:bg-slate-50')}
              >
                {i.icon}
                {i.label}
                {i.id === 'approvals' && count > 0 && <span className="ml-auto rounded-md bg-brand-100 text-brand-700 text-[11px] px-1.5 font-semibold">{count}</span>}
              </button>
            ))}
          </div>
        )
      })}
      <div className="mt-auto pt-6">
        <Btn kind="ghost" className="w-full !justify-start text-muted" onClick={() => openModal('Demo settings', <DemoSettings />)}><RotateCcw size={15} /> Demo settings</Btn>
      </div>
    </aside>
  )
}

function DemoSettings() {
  const reset = useStore((x) => x.reset)
  return (
    <div className="space-y-3 text-[13.5px] text-muted leading-relaxed">
      <p>Grove is an interactive HR and workforce demo. Every person, company and partner in it is fictional, and nothing leaves your browser: no email, payments, background checks or AI services are called.</p>
      <p>Changes are saved in this browser only. Reset restores the sample organisation.</p>
      <div className="flex justify-end gap-2 pt-2">
        <Btn onClick={closeModal}>Close</Btn>
        <Btn kind="danger" onClick={() => { reset(); closeModal() }}><RotateCcw size={15} /> Reset demo data</Btn>
      </div>
    </div>
  )
}

function ThemeSwitch() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const toggle = () => {
    const next = !dark
    const root = document.documentElement
    root.classList.add('theming')
    root.classList.toggle('dark', next)
    try { localStorage.setItem('grove-theme', next ? 'dark' : 'light') } catch { /* private mode */ }
    setTimeout(() => root.classList.remove('theming'), 300)
    setDark(next)
  }
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Dark mode" title={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}
      className="relative inline-flex h-8 w-[60px] shrink-0 items-center rounded-full border border-line bg-slate-100 px-1">
      <Sun size={14} className="absolute left-2 text-amber-500" />
      <Moon size={14} className="absolute right-2 text-slate-400" />
      <span className={cx('relative z-10 h-6 w-6 rounded-full bg-white shadow transition-transform flex items-center justify-center', dark && 'translate-x-[26px]')}>
        {dark ? <Moon size={13} className="text-brand-700" /> : <Sun size={13} className="text-amber-500" />}
      </span>
    </button>
  )
}

function RoleSwitcher() {
  const { role } = useUi()
  const s = useS()
  const setRole = useStore((x) => x.setRole)
  const me = s.employees.find((e) => e.id === PERSONAS[role])
  return (
    <label className="flex items-center gap-2 rounded-xl border border-line bg-white pl-1.5 pr-2 py-1">
      <Avatar e={me} size={30} />
      <span className="hidden sm:block leading-tight">
        <span className="block text-[12.5px] font-semibold text-ink">{me?.name}</span>
        <span className="block text-[11px]">Viewing as</span>
      </span>
      <select aria-label="Switch demo role" value={role} onChange={(e) => setRole(e.target.value as Role)} className="!w-auto !border-0 !ring-0 !px-1 !py-0 font-semibold text-brand-700 bg-transparent">
        {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
      </select>
    </label>
  )
}

function SearchBox() {
  const s = useS()
  const { role } = useUi()
  const [q, setQ] = useState('')
  const people = visible(s, role).filter((e) => q && (e.name + ' ' + s.positions.find((p) => p.id === e.positionId)?.title).toLowerCase().includes(q.toLowerCase())).slice(0, 6)
  const pages = allItems.filter((i) => shown(i, role, s.modules) && q && i.label.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="space-y-3">
      <input autoFocus placeholder="Search people and pages" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="space-y-1">
        {pages.map((p) => <button key={p.id} type="button" className="w-full flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-brand-50 text-left" onClick={() => { closeModal(); go(p.id) }}>{p.icon}{p.label}</button>)}
        {people.map((e) => <button key={e.id} type="button" className="w-full flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-brand-50 text-left" onClick={() => { closeModal(); go('profile', e.id) }}><Avatar e={e} size={28} />{e.name}</button>)}
        {q && !pages.length && !people.length && <p className="text-muted text-[13px] px-3">No matches you can access.</p>}
      </div>
    </div>
  )
}

function Notices() {
  const s = useS()
  const { role } = useUi()
  const list = s.notices.filter((n) => n.to === role || n.to === 'all')
  return (
    <div className="space-y-2">
      {list.length ? list.map((n) => (
        <button key={n.id} type="button" className="w-full text-left rounded-xl border border-line px-3 py-2.5 hover:bg-brand-50" onClick={() => { closeModal(); if (n.page) go(n.page) }}>
          <span className="block text-[13.5px]">{n.text}</span>
        </button>
      )) : <p className="text-muted">You’re all caught up.</p>}
    </div>
  )
}

export default function App() {
  const { role, page } = useUi()
  const s = useS()
  const [open, setOpen] = useState(false)
  const item = allItems.find((i) => i.id === page)
  const allowed = page === 'profile' || (item && shown(item, role, s.modules))
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openModal('Search', <SearchBox />) }
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])
  const unread = s.notices.filter((n) => n.to === role || n.to === 'all').length
  return (
    <>
      <Sidebar open={open} onClose={() => setOpen(false)} />
      {open && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />}
      <main className="lg:ml-[236px] min-h-screen min-w-0 overflow-x-hidden">
        <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur border-b border-line flex items-center justify-between gap-3 px-4 lg:px-8">
          <div className="flex items-center gap-2">
            <IconBtn label="Navigation" onClick={() => setOpen(true)} className="lg:hidden"><Menu size={20} /></IconBtn>
            <button type="button" onClick={() => openModal('Search', <SearchBox />)} className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 text-[13px] text-muted w-[clamp(140px,28vw,340px)]">
              <Search size={15} /> <span className="hidden sm:inline">Search Grove…</span> <kbd className="ml-auto hidden md:inline text-[11px] border border-line rounded px-1.5 bg-white">⌘K</kbd>
            </button>
          </div>
          <div className="flex items-center gap-2">
            {s.ai.enabled && <span className="hidden md:inline-flex items-center gap-1 text-[12px] text-brand-700 bg-brand-50 rounded-full px-2.5 py-1 font-semibold"><Sparkles size={13} /> AI on</span>}
            <button type="button" aria-label="Notifications" title="Notifications" onClick={() => openModal('Notifications', <Notices />)} className="relative h-9 w-9 inline-flex items-center justify-center rounded-lg text-muted hover:bg-brand-50">
              <Bell size={19} />
              {unread > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />}
            </button>
            <ThemeSwitch />
            <RoleSwitcher />
          </div>
        </header>
        <div className="px-4 lg:px-8 py-7 max-w-[1320px] fade-in" key={page + role}>
          {allowed ? (page === 'profile' ? <Profile /> : item!.page()) : (
            <div className="rounded-2xl border border-line bg-white p-10 text-center">
              <ShieldCheck className="mx-auto text-muted" />
              <h2 className="mt-3">{item?.module && s.modules[item.module] === false ? 'This module is switched off' : `${ROLE_LABEL[role]}s can’t open this page`}</h2>
              <p className="text-muted mt-1">{item?.module && s.modules[item.module] === false ? 'An HR administrator can turn it on under Administration, Plan & modules.' : 'Access is controlled by role. Switch role at the top right to explore it.'}</p>
              <Btn className="mt-4" onClick={() => go('home')}>Go home</Btn>
            </div>
          )}
        </div>
      </main>
      <ModalHost />
      <Toast />
    </>
  )
}
