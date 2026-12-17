import { create } from 'zustand'
import { seed, PERSONAS, type State } from './seed'
import { stamp, uid } from './lib'
import type { Role } from './types'

const KEY = 'grove-hr-demo-v2'

const load = (): State => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      if (s?.version === 2) return s
    }
  } catch {
    /* fall back to the seed */
  }
  return seed()
}

export const ROLE_LABEL: Record<Role, string> = { employee: 'Employee', manager: 'Line manager', hr: 'HR administrator', payroll: 'Payroll officer' }

interface Ui {
  role: Role
  page: string
  param?: string
  toast?: string
  toastAt: number
}

interface Store {
  s: State
  ui: Ui
  /** Applies a change to a copy of the state, records it in the audit log and saves it. */
  update: (fn: (d: State) => void, audit?: { action: string; target?: string; detail?: string }, toast?: string) => void
  go: (page: string, param?: string) => void
  setRole: (r: Role) => void
  notify: (t: string) => void
  reset: () => void
}

let saveFailed = false

export const useStore = create<Store>((set, get) => ({
  s: load(),
  ui: { role: (localStorage.getItem(KEY + '-role') as Role) || 'hr', page: 'home', toastAt: 0 },
  update: (fn, audit, toast) => {
    const d: State = structuredClone(get().s)
    fn(d)
    if (audit) {
      const role = get().ui.role
      const actor = d.employees.find((e) => e.id === PERSONAS[role])?.name ?? 'Demo user'
      d.audit.unshift({ id: uid('au'), at: stamp(), actor, role, ...audit })
      d.audit = d.audit.slice(0, 400)
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(d))
    } catch {
      saveFailed = true
    }
    set({ s: d })
    if (toast) get().notify(saveFailed ? toast + ' (kept for this session only)' : toast)
  },
  go: (page, param) => {
    set((x) => ({ ui: { ...x.ui, page, param } }))
    window.scrollTo(0, 0)
  },
  setRole: (role) => {
    localStorage.setItem(KEY + '-role', role)
    set((x) => ({ ui: { ...x.ui, role, page: 'home', param: undefined } }))
    window.scrollTo(0, 0)
  },
  notify: (toast) => set((x) => ({ ui: { ...x.ui, toast, toastAt: Date.now() } })),
  reset: () => {
    localStorage.removeItem(KEY)
    set({ s: seed() })
    get().go('home')
    get().notify('Demo data restored')
  },
}))

export const useS = () => useStore((x) => x.s)
export const useUi = () => useStore((x) => x.ui)
export const update: Store['update'] = (...a) => useStore.getState().update(...a)
export const go: Store['go'] = (...a) => useStore.getState().go(...a)
export const notify = (t: string) => useStore.getState().notify(t)
export const getS = () => useStore.getState().s
export const meId = () => PERSONAS[useStore.getState().ui.role]
