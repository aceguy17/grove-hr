// Business rules for the demo: visibility, roster costing and checks, hiring, onboarding and transfers.
import { addDays, day, daysBetween, spanHours, toMinutes, uid, weekStart, weekday, stamp } from './lib'
import { locations, entities, grades, PERSONAS, type State } from './seed'
import type { Employee, Onboarding, Position, Role, Shift, Timesheet, Workflow } from './types'

export const emp = (s: State, id?: string) => s.employees.find((e) => e.id === id)
export const pos = (s: State, id?: string) => s.positions.find((p) => p.id === id)
export const loc = (id?: string) => locations.find((l) => l.id === id)
export const ent = (id?: string) => entities.find((e) => e.id === id)
export const grade = (id?: string) => grades.find((g) => g.id === id)
export const posOf = (s: State, e: Employee) => pos(s, e.positionId)!
export const active = (s: State) => s.employees.filter((e) => e.status !== 'Terminated')

/** The employee who holds the position this employee reports to. */
export const managerOf = (s: State, e: Employee) => {
  const up = posOf(s, e)?.reportsTo
  return active(s).find((x) => x.positionId === up)
}

/** Everyone who reports to `managerId`, directly or through other positions. */
export const teamOf = (s: State, managerId: string) => {
  const m = emp(s, managerId)
  if (!m) return []
  const below = new Set<string>()
  const walk = (pid: string) => s.positions.filter((p) => p.reportsTo === pid).forEach((p) => { below.add(p.id); walk(p.id) })
  walk(m.positionId)
  return active(s).filter((e) => below.has(e.positionId) || (e.secondary && below.has(e.secondary.positionId)))
}

/** Row-level access: which employee records a role can open. */
export const visible = (s: State, role: Role) => {
  if (role === 'hr' || role === 'payroll') return s.employees
  if (role === 'manager') return [emp(s, PERSONAS.manager)!, ...teamOf(s, PERSONAS.manager)]
  return [emp(s, PERSONAS.employee)!]
}

export const canSee = (s: State, role: Role, id: string) => visible(s, role).some((e) => e.id === id)

export const hourly = (e: Employee) => (e.payType === 'Hourly' ? e.rate : e.rate / 1976)

export const annual = (e: Employee) => (e.payType === 'Salary' ? e.rate : e.rate * 1976)

/* -------------------------- Credentials ---------------------------- */

export const credStatus = (expires?: string) => {
  if (!expires) return 'Current' as const
  const d = daysBetween(day(0), expires)
  if (d < 0) return 'Expired' as const
  if (d <= 30) return 'Expiring' as const
  return 'Current' as const
}

export const hasCred = (e: Employee, name: string, on = day(0)) => e.credentials.some((c) => c.name === name && (!c.expires || c.expires >= on))

/** Compliance gaps for one employee against their position requirements. */
export const gaps = (s: State, e: Employee) => {
  const req = posOf(s, e)?.requires ?? []
  return req.map((name) => {
    const c = e.credentials.find((x) => x.name === name)
    const status = !c ? 'Missing' : !c.evidence ? 'No evidence' : credStatus(c.expires)
    return { name, status, expires: c?.expires }
  })
}

/* ---------------------------- Roster ------------------------------- */

export const shiftHours = (sh: Pick<Shift, 'start' | 'end' | 'breakMins'>) => Math.max(0, spanHours(sh.start, sh.end) - sh.breakMins / 60)

export const weekHours = (s: State, employeeId: string, date: string, exceptId?: string) => {
  const ws = weekStart(date), we = addDays(ws, 6)
  return s.shifts.filter((x) => x.employeeId === employeeId && x.id !== exceptId && x.date >= ws && x.date <= we).reduce((a, x) => a + shiftHours(x), 0)
}

export interface CostBreakdown { base: number; penalty: number; overtime: number; casual: number; total: number; notes: string[] }

/** Estimated cost of a shift for an employee, including weekend, evening, casual and overtime loadings. */
export const shiftCost = (s: State, sh: Pick<Shift, 'date' | 'start' | 'end' | 'breakMins' | 'id'>, e?: Employee): CostBreakdown => {
  const hrs = shiftHours(sh)
  if (!e) return { base: 0, penalty: 0, overtime: 0, casual: 0, total: 0, notes: ['Unfilled'] }
  const r = s.rules, rate = hourly(e), notes: string[] = []
  const base = rate * hrs
  let penalty = 0
  const wd = weekday(sh.date)
  if (wd === 6) { penalty += base * (r.saturday - 1); notes.push(`Saturday ×${r.saturday}`) }
  if (wd === 0) { penalty += base * (r.sunday - 1); notes.push(`Sunday ×${r.sunday}`) }
  const end = toMinutes(sh.end) <= toMinutes(sh.start) ? toMinutes(sh.end) + 1440 : toMinutes(sh.end)
  const eveningMins = Math.max(0, end - Math.max(toMinutes(sh.start), 19 * 60))
  if (eveningMins > 0 && wd !== 0 && wd !== 6) { penalty += rate * (eveningMins / 60) * r.evening; notes.push(`Evening +${r.evening * 100}% after 7pm`) }
  const casual = e.type === 'Casual' ? base * r.casualLoading : 0
  if (casual) notes.push(`Casual loading ${r.casualLoading * 100}%`)
  const before = weekHours(s, e.id, sh.date, sh.id)
  const limit = Math.min(e.contracted < 38 && e.type !== 'Casual' ? 38 : r.overtimeAfter, 38)
  const otHours = Math.max(0, Math.min(hrs, before + hrs - limit))
  const overtime = otHours * rate * 0.5
  if (otHours) notes.push(`${otHours.toFixed(1)}h overtime ×1.5`)
  return { base, penalty, overtime, casual, total: base + penalty + overtime + casual, notes }
}

export interface Issue { level: 'block' | 'warn'; text: string }

/** Checks an assignment against leave, availability, credentials, rest and shift length rules. */
export const eligibility = (s: State, e: Employee, sh: Pick<Shift, 'date' | 'start' | 'end' | 'breakMins' | 'id' | 'needs' | 'locationId'>): Issue[] => {
  const r = s.rules, out: Issue[] = []
  if (e.status === 'Terminated') out.push({ level: 'block', text: 'Employee has left the organisation.' })
  if (onLeave(s, e.id, sh.date)) out.push({ level: 'block', text: 'On approved leave on this date.' })
  if (s.shifts.some((x) => x.employeeId === e.id && x.date === sh.date && x.id !== sh.id && overlaps(x, sh))) out.push({ level: 'block', text: 'Overlaps another shift.' })
  if (sh.needs && !hasCred(e, sh.needs, sh.date)) out.push({ level: r.credentialMode, text: `Needs a current ${sh.needs}.` })
  if (!e.availability.includes(weekday(sh.date))) out.push({ level: 'warn', text: 'Outside stated availability.' })
  const len = spanHours(sh.start, sh.end)
  if (len > r.maxShift) out.push({ level: r.maxShiftMode, text: `Shift is ${len}h, longer than the ${r.maxShift}h limit.` })
  const rest = restGap(s, e.id, sh)
  if (rest !== null && rest < r.minRest) out.push({ level: r.minRestMode, text: `Only ${rest.toFixed(1)}h rest between shifts (minimum ${r.minRest}h).` })
  const wk = weekHours(s, e.id, sh.date, sh.id) + shiftHours(sh)
  if (wk > Math.max(e.contracted, 38)) out.push({ level: 'warn', text: `Takes weekly hours to ${wk.toFixed(1)}h, which creates overtime.` })
  if (posOf(s, e).locationId !== sh.locationId) out.push({ level: 'warn', text: `Usually works at ${loc(posOf(s, e).locationId)?.name}.` })
  return out
}

const abs = (date: string, t: string) => new Date(date + 'T12:00').getTime() / 60000 - 720 + toMinutes(t)
const range = (x: Pick<Shift, 'date' | 'start' | 'end'>) => {
  const a = abs(x.date, x.start)
  let b = abs(x.date, x.end)
  if (b <= a) b += 1440
  return [a, b] as const
}
const overlaps = (a: Pick<Shift, 'date' | 'start' | 'end'>, b: Pick<Shift, 'date' | 'start' | 'end'>) => {
  const [a1, a2] = range(a), [b1, b2] = range(b)
  return a1 < b2 && b1 < a2
}
const restGap = (s: State, employeeId: string, sh: Pick<Shift, 'date' | 'start' | 'end' | 'id'>) => {
  const [st, en] = range(sh)
  let best: number | null = null
  for (const x of s.shifts) {
    if (x.employeeId !== employeeId || x.id === sh.id) continue
    if (Math.abs(daysBetween(x.date, sh.date)) > 1) continue
    const [xs, xe] = range(x)
    const gap = xe <= st ? (st - xe) / 60 : en <= xs ? (xs - en) / 60 : 0
    if (best === null || gap < best) best = gap
  }
  return best
}

export const onLeave = (s: State, employeeId: string, date: string) =>
  s.leave.some((l) => l.employeeId === employeeId && l.status === 'Approved' && date >= l.from && date <= addDays(l.from, l.days - 1))

/* ----------------------------- Hiring ------------------------------ */

/** Transparent screening score: mandatory criteria first, then preferred criteria and experience. */
export const score = (s: State, candidateId: string) => {
  const c = s.candidates.find((x) => x.id === candidateId)!
  const v = s.vacancies.find((x) => x.id === c.vacancyId)!
  const mand = v.mandatory.map((m) => ({ text: m, met: c.meets.includes(m), weight: 30 }))
  const pref = v.preferred.map((m) => ({ text: m, met: c.meets.includes(m), weight: 12 }))
  const exp = Math.min(c.experience, 5) * 3
  const raw = [...mand, ...pref].reduce((a, x) => a + (x.met ? x.weight : 0), 0) + exp
  const max = [...mand, ...pref].reduce((a, x) => a + x.weight, 0) + 15
  return { value: Math.round((raw / max) * 100), mand, pref, exp, missingMandatory: mand.filter((m) => !m.met).length }
}

export const pickWorkflow = (s: State, p: Position): Workflow | undefined =>
  s.workflows.find((w) => (!w.when.dept || w.when.dept === p.dept) && (!w.when.locationId || w.when.locationId === p.locationId) && (!w.when.entityId || w.when.entityId === p.entityId)) ?? s.workflows[s.workflows.length - 1]

export const startOnboarding = (s: State, e: Employee, workflowId?: string): Onboarding | undefined => {
  const p = posOf(s, e)
  const wf = (workflowId && s.workflows.find((w) => w.id === workflowId)) || pickWorkflow(s, p)
  if (!wf) return
  const ob: Onboarding = {
    id: uid('ob'), employeeId: e.id, workflowId: wf.id, start: e.start, status: 'Active', history: [`${stamp()} · Workflow “${wf.name}” assigned`],
    tasks: wf.steps.map((st) => ({ ...st, id: uid('obt'), status: 'Open', dueDate: addDays(e.start, st.due) })),
  }
  s.onboarding.unshift(ob)
  assignLearning(s, e)
  return ob
}

/** Assigns every course whose rule matches the employee's position, department or location. */
export const assignLearning = (s: State, e: Employee) => {
  const p = posOf(s, e)
  const added: string[] = []
  for (const c of s.courses) {
    const a = c.assign
    const applies = a.all || (a.dept && a.dept === p.dept) || (a.locationId && a.locationId === p.locationId) || (a.positionId && a.positionId === p.id)
    if (applies && !s.enrolments.some((x) => x.courseId === c.id && x.employeeId === e.id)) {
      s.enrolments.push({ id: uid('en'), courseId: c.id, employeeId: e.id, version: c.version, status: 'Assigned', due: addDays(e.start > day(0) ? e.start : day(0), 14) })
      added.push(c.title)
    }
  }
  return added
}

/** What a move to another position changes automatically, and what still needs someone to act. */
export const transferImpact = (s: State, e: Employee, toPositionId: string) => {
  const from = posOf(s, e), to = pos(s, toPositionId)!
  const oldMgr = managerOf(s, e)
  const newMgr = active(s).find((x) => x.positionId === to.reportsTo)
  const courses = s.courses.filter((c) => {
    const a = c.assign
    const applies = a.all || (a.dept && a.dept === to.dept) || (a.locationId && a.locationId === to.locationId) || (a.positionId && a.positionId === to.id)
    return applies && !s.enrolments.some((x) => x.courseId === c.id && x.employeeId === e.id)
  })
  const missing = to.requires.filter((r) => !hasCred(e, r))
  const futureShifts = s.shifts.filter((x) => x.employeeId === e.id && x.date >= day(0) && x.locationId !== to.locationId)
  const auto = [
    `Reporting line moves from ${oldMgr?.name ?? '—'} to ${newMgr?.name ?? '—'}.`,
    `${newMgr?.name ?? 'The new manager'} gains access to the record. ${oldMgr && oldMgr.id !== newMgr?.id ? oldMgr.name + ' loses access.' : ''}`,
    `Location changes to ${loc(to.locationId)?.name}. Rostering offers shifts there.`,
    courses.length ? `Learning assigns ${courses.map((c) => c.title).join(', ')}.` : 'No new learning applies.',
    `Payroll receives the new position and cost centre ${loc(to.locationId)?.costCentre} (Grove-owned field).`,
  ]
  const approval = [
    'HR approves the transfer and effective date.',
    ...(from.entityId !== to.entityId ? [`Employing entity changes to ${ent(to.entityId)?.name}. Payroll must confirm the new employer record.`] : []),
    ...(from.gradeId !== to.gradeId ? [`Grade changes from ${from.gradeId} to ${to.gradeId}. Review the pay rate.`] : []),
    ...(missing.length ? [`Missing credentials for the new role: ${missing.join(', ')}.`] : []),
    ...(futureShifts.length ? [`${futureShifts.length} future shift(s) at the old location must be reassigned.`] : []),
  ]
  return { auto, approval, courses, missing, futureShifts, newMgr }
}

/* ---------------------------- Insights ----------------------------- */

export const departures = (s: State, fromDay: string, includeTransfers: boolean) => {
  const leavers = s.employees.filter((e) => e.end && e.end >= fromDay && e.end <= day(0))
  const moves = includeTransfers ? s.transfers.filter((t) => t.status === 'Approved' && t.effective >= fromDay) : []
  return { leavers, moves, count: leavers.length + moves.length }
}

/** Annualised turnover for a period: departures ÷ average headcount. */
export const turnover = (s: State, days: number, includeTransfers: boolean, filter?: (e: Employee) => boolean) => {
  const from = day(-days)
  const f = filter ?? (() => true)
  const startHc = s.employees.filter((e) => e.start <= from && (!e.end || e.end > from) && f(e)).length
  const endHc = s.employees.filter((e) => e.start <= day(0) && (!e.end || e.end > day(0)) && f(e)).length
  const d = departures(s, from, includeTransfers)
  const count = d.leavers.filter(f).length + d.moves.filter((m) => f(emp(s, m.employeeId)!)).length
  const avg = (startHc + endHc) / 2 || 1
  return { count, avg, rate: (count / avg) * (365 / days), startHc, endHc }
}

export const fte = (e: Employee) => Math.min(1, e.contracted / 38)

/* --------------------------- Timesheets ---------------------------- */

export const workedHours = (t: Pick<Timesheet, 'start' | 'end' | 'breakMins'>) => Math.max(0, spanHours(t.start, t.end) - t.breakMins / 60)
export const rosteredHours = (t: Timesheet) => (t.rosterStart && t.rosterEnd ? Math.max(0, spanHours(t.rosterStart, t.rosterEnd) - t.breakMins / 60) : 0)
/** Clocked hours minus rostered hours. Positive means the person worked longer than rostered. */
export const timesheetVariance = (t: Timesheet) => (t.rosterStart ? workedHours(t) - rosteredHours(t) : 0)

/* ------------------------------ Leave ------------------------------ */

const TAKEN = (s: State, id: string, kind: string) => s.leave.filter((l) => l.employeeId === id && l.kind === kind && l.status === 'Approved' && l.from >= day(-365)).reduce((a, l) => a + l.days, 0)

/** Illustrative leave balances in days: accrual by service and hours, less leave taken in the last year. */
export const balances = (s: State, e: Employee) => {
  if (e.type === 'Casual') return { annual: 0, personal: 0, lsl: 0, pendingAnnual: 0 }
  const years = Math.max(0, daysBetween(e.start, day(0)) / 365)
  const f = fte(e)
  const annual = Math.round((Math.min(years, 1.75) * 20 * f - TAKEN(s, e.id, 'Annual leave')) * 10) / 10
  const personal = Math.round((Math.min(years, 1.5) * 10 * f - TAKEN(s, e.id, 'Personal leave')) * 10) / 10
  const lsl = years >= 7 ? Math.round((years / 60) * 52 * 5 * f) / 5 : 0
  const pendingAnnual = s.leave.filter((l) => l.employeeId === e.id && l.kind === 'Annual leave' && l.status === 'Pending').reduce((a, l) => a + l.days, 0)
  return { annual, personal, lsl, pendingAnnual }
}
