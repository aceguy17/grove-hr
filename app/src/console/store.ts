import { create } from 'zustand'
import { stamp, uid } from '../lib'
import { CAN, type Perm } from './domain'
import { seed } from './seed'
import type { Staff, State } from './types'

const KEY = 'grove-control-v1'

const load = (): State => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (s?.version === 1) return s
  } catch {
    /* use the seed */
  }
  return seed()
}

const parseHash = () => {
  const [page = 'overview', param] = location.hash.replace(/^#\/?/, '').split('/')
  return { page: page || 'overview', param: param ? decodeURIComponent(param) : undefined }
}

interface Store {
  s: State
  me?: string
  page: string
  param?: string
  toast?: string
  toastAt: number
  update: (fn: (d: State) => void, audit?: { action: string; target?: string; detail?: string }, toast?: string) => void
  signIn: (id?: string) => void
  notify: (t: string) => void
  reset: () => void
}

export const useStore = create<Store>((set, get) => ({
  s: load(),
  me: localStorage.getItem(KEY + '-me') ?? undefined,
  ...parseHash(),
  toastAt: 0,
  update: (fn, audit, toast) => {
    const d = structuredClone(get().s)
    fn(d)
    if (audit) {
      const actor = d.staff.find((x) => x.id === get().me)?.name ?? 'Unknown'
      d.audit.unshift({ id: uid('au'), at: stamp(), actor, ...audit })
      d.audit = d.audit.slice(0, 500)
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(d))
    } catch {
      /* storage full or blocked: keep working in memory */
    }
    set({ s: d, ...(toast ? { toast, toastAt: Date.now() } : {}) })
  },
  signIn: (id) => {
    if (id) localStorage.setItem(KEY + '-me', id)
    else localStorage.removeItem(KEY + '-me')
    set({ me: id })
  },
  notify: (t) => set({ toast: t, toastAt: Date.now() }),
  reset: () => {
    localStorage.removeItem(KEY)
    set({ s: seed(), toast: 'Demo data reset', toastAt: Date.now() })
  },
}))

addEventListener('hashchange', () => useStore.setState(parseHash()))

export const go = (page: string, param?: string) => {
  location.hash = `/${page}${param ? '/' + encodeURIComponent(param) : ''}`
  scrollTo(0, 0)
}
export const useS = () => useStore((x) => x.s)
export const update = (...a: Parameters<Store['update']>) => useStore.getState().update(...a)
export const notify = (t: string) => useStore.getState().notify(t)
export const useMe = (): Staff | undefined => useStore((x) => x.s.staff.find((st) => st.id === x.me))
export const useCan = (p: Perm) => {
  const me = useMe()
  return !!me && CAN[p].includes(me.role)
}
