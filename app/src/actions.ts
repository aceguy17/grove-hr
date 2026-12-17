// State changes that several screens share. Each one records an audit entry through `update`.
import { update } from './store'
import { addDays, day, stamp, uid } from './lib'
import { assignLearning, emp, loc, pos, posOf, startOnboarding } from './domain'
import type { State } from './seed'
import type { Employee } from './types'

const display = (s: State, field: string, v: string) => (field === 'positionId' ? `${pos(s, v)?.title ?? v} (${loc(pos(s, v)?.locationId)?.costCentre ?? ''})` : v)

/** Sends a changed field to the connected payroll engine, or queues it when the engine is offline. */
export function pushToPayroll(s: State, e: Employee, field: string, from: string, to: string) {
  const map = s.fieldMap.find((f) => f.field === field)
  if (!map) return
  const key = `${e.id}:${field}:${to}`
  if (s.sync.some((x) => x.key === key && x.status !== 'Failed')) return // idempotent: never send the same change twice
  s.sync.unshift({
    id: uid('sy'), at: stamp(), employeeId: e.id, field, from: display(s, field, from), to: display(s, field, to), direction: 'Grove → Payroll',
    status: s.payrollOnline ? 'Synced' : 'Queued', key, attempts: s.payrollOnline ? 1 : 0, note: s.payrollOnline ? undefined : 'Payroll engine unavailable. Will replay when it reconnects.',
  })
  s.deliveries.unshift({ id: uid('dl'), at: stamp(), hook: 'wh-1', event: field === 'positionId' ? 'employee.transferred' : 'employee.updated', status: 'Delivered', code: 200 })
}

export function decideChange(id: string, approve: boolean) {
  update((s) => {
    const c = s.changes.find((x) => x.id === id)!
    const e = emp(s, c.employeeId)!
    c.status = approve ? 'Approved' : 'Declined'
    if (approve) {
      ;(e as unknown as Record<string, string>)[c.field] = c.to
      pushToPayroll(s, e, c.field, c.from, c.to)
    }
    s.notices.unshift({ id: uid('no'), at: stamp(), to: 'employee', text: `Your ${c.label.toLowerCase()} change was ${approve ? 'approved' : 'declined'}.`, page: 'me' })
  }, { action: approve ? 'Verified and applied profile change' : 'Declined profile change', target: id }, approve ? 'Change verified and applied' : 'Change declined')
}

export function decideLeave(id: string, approve: boolean) {
  update((s) => {
    const l = s.leave.find((x) => x.id === id)!
    l.status = approve ? 'Approved' : 'Declined'
    if (approve) {
      const end = addDays(l.from, l.days - 1)
      for (const sh of s.shifts) if (sh.employeeId === l.employeeId && sh.date >= l.from && sh.date <= end) { sh.employeeId = undefined; sh.note = `Opened: ${emp(s, l.employeeId)?.name} on ${l.kind.toLowerCase()}` }
    }
  }, { action: `${approve ? 'Approved' : 'Declined'} leave`, target: id }, approve ? 'Leave approved. Any rostered shifts in that period are now open.' : 'Leave declined')
}

export function applyTransfer(id: string, approve: boolean) {
  update((s) => {
    const t = s.transfers.find((x) => x.id === id)!
    t.status = approve ? 'Approved' : 'Declined'
    if (!approve) return
    const e = emp(s, t.employeeId)!
    const from = e.positionId
    e.positionId = t.toPositionId
    const to = posOf(s, e)
    for (const sh of s.shifts) if (sh.employeeId === e.id && sh.date >= t.effective && sh.locationId !== to.locationId) { sh.employeeId = undefined; sh.note = `Opened: ${e.name} transferred` }
    assignLearning(s, e)
    pushToPayroll(s, e, 'positionId', from, t.toPositionId)
    s.notices.unshift({ id: uid('no'), at: stamp(), to: 'manager', text: `${e.name} transfers to ${to.title} from ${t.effective}.`, page: 'people' })
  }, { action: approve ? 'Approved transfer' : 'Declined transfer', target: id }, approve ? 'Transfer approved. Access, learning, roster and payroll were updated.' : 'Transfer declined')
}

export function requestLeave(employeeId: string, kind: string, from: string, days: number, note?: string, autoApprove = false) {
  const id = uid('lv')
  update((s) => { s.leave.unshift({ id, employeeId, kind, from, days, status: 'Pending', note }) }, { action: 'Requested leave', target: employeeId }, 'Leave request submitted')
  if (autoApprove) decideLeave(id, true)
  return id
}


const CRED_NAMES = ['RSA', 'Forklift Licence', 'First Aid', 'Food Safety Supervisor']

/** Turns a candidate with a signed offer into an employee record and starts onboarding. Returns the new employee id. */
export function hireCandidate(candidateId: string): string {
  let newId = ''
  update((d) => {
    const c = d.candidates.find((y) => y.id === candidateId)!
    if (c.hiredId) { newId = c.hiredId; return }
    const v = d.vacancies.find((x) => x.id === c.vacancyId)!
    const p = pos(d, v.positionId)!
    const o = c.offer!
    newId = uid('e')
    const hourly = o.salary < 500
    const e: Employee = { id: newId, name: c.name, gender: 'F', email: c.name.toLowerCase().replace(' ', '.') + '@grove.example', phone: '', address: '', emergency: '', bank: '', positionId: p.id, type: hourly ? 'Casual' : 'Full-time', status: 'Onboarding', start: o.start, payType: hourly ? 'Hourly' : 'Salary', rate: o.salary, contracted: hourly ? 20 : 38, credentials: c.meets.filter((m) => CRED_NAMES.includes(m)).map((m) => ({ name: m, evidence: false, expires: addDays(day(0), 700) })), skills: {}, performance: 2, potential: 2, flightRisk: 'Low', availability: [0, 3, 4, 5, 6] }
    d.employees.push(e)
    c.stage = 'Hired'
    c.hiredId = newId
    startOnboarding(d, e)
    d.deliveries.unshift({ id: uid('dl'), at: stamp(), hook: 'wh-2', event: 'onboarding.started', status: 'Delivered', code: 202 })
  }, { action: 'Hired candidate and started onboarding', target: candidateId }, 'Hired. The offer details became the employee record and onboarding started.')
  return newId
}
