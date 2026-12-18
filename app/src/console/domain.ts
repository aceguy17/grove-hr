// Pricing, billing and health rules for Grove Control.
import type { Customer, Invoice, InvoiceLine, Module, Plan, State, StaffRole } from './types'

export const MODULES: Module[] = [
  { id: 'recruitment', name: 'Recruitment & onboarding', addon: 3 },
  { id: 'scheduler', name: 'Rostering & timesheets', addon: 3 },
  { id: 'payroll', name: 'Payroll integration', addon: 2 },
  { id: 'operations', name: 'Expenses, assets & help desk', addon: 1.5 },
  { id: 'performance', name: 'Performance & pay reviews', addon: 3 },
  { id: 'learning', name: 'Learning', addon: 2.5 },
  { id: 'engagement', name: 'Surveys & recognition', addon: 2 },
]
export const moduleName = (id: string) => MODULES.find((m) => m.id === id)?.name ?? id

export const GST = 0.1
export const ANNUAL_DISCOUNT = 0.15

export const aud = (n: number, cents = false) =>
  n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD', minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })
export const num = (n: number) => n.toLocaleString('en-AU')

export const planOf = (s: State, c: Customer) => s.plans.find((p) => p.id === c.plan)!

/** Modules switched on for a customer: the plan's own plus paid add-ons. */
export const modulesOf = (s: State, c: Customer) => [...new Set([...planOf(s, c).modules, ...c.addons])]

export const billable = (c: Customer) => Math.max(c.seats, c.activeEmployees)

/** Price per billable employee per month, after add-ons, discount and annual saving. */
export function unitPrice(s: State, c: Pick<Customer, 'plan' | 'customPrice' | 'addons' | 'discount' | 'cycle'>) {
  const plan = s.plans.find((p) => p.id === c.plan)!
  const base = c.customPrice ?? plan.price
  const addons = c.addons.filter((a) => !plan.modules.includes(a)).reduce((t, a) => t + (MODULES.find((m) => m.id === a)?.addon ?? 0), 0)
  let u = base + addons
  if (c.cycle === 'Annual') u *= 1 - ANNUAL_DISCOUNT
  u *= 1 - c.discount / 100
  return Math.round(u * 100) / 100
}

/** Monthly recurring revenue, ex GST. Trials, suspended and cancelled accounts contribute nothing. */
export const mrr = (s: State, c: Customer) => (c.status === 'Active' || c.status === 'Past due' ? unitPrice(s, c) * billable(c) : 0)

export const invoiceTotals = (lines: InvoiceLine[]) => {
  const sub = lines.reduce((t, l) => t + l.qty * l.unit, 0)
  const gst = Math.round(sub * GST * 100) / 100
  return { sub, gst, total: sub + gst }
}
export const invTotal = (i: Invoice) => invoiceTotals(i.lines).total

export function invoiceLines(s: State, c: Customer): InvoiceLine[] {
  const plan = planOf(s, c)
  const months = c.cycle === 'Annual' ? 12 : 1
  const qty = billable(c) * months
  const lines: InvoiceLine[] = [{ desc: `Grove ${plan.name}, ${c.cycle.toLowerCase()} (${num(billable(c))} employees × ${months} mo)`, qty, unit: c.customPrice ?? plan.price }]
  for (const a of c.addons.filter((x) => !plan.modules.includes(x))) {
    const m = MODULES.find((x) => x.id === a)
    if (m) lines.push({ desc: `Add-on: ${m.name}`, qty, unit: m.addon })
  }
  const gross = lines.reduce((t, l) => t + l.qty * l.unit, 0)
  if (c.cycle === 'Annual') lines.push({ desc: 'Annual prepayment saving (15%)', qty: 1, unit: -Math.round(gross * ANNUAL_DISCOUNT * 100) / 100 })
  if (c.discount) {
    const after = lines.reduce((t, l) => t + l.qty * l.unit, 0)
    lines.push({ desc: `Discount ${c.discount}%${c.coupon ? ` (${c.coupon})` : ''}`, qty: 1, unit: -Math.round(after * c.discount) / 100 })
  }
  return lines
}

export const outstanding = (s: State, cid: string) =>
  s.invoices.filter((i) => i.customerId === cid && (i.status === 'Open' || i.status === 'Overdue')).reduce((t, i) => t + invTotal(i), 0)

export const healthLabel = (h: number) => (h >= 75 ? 'Healthy' : h >= 50 ? 'Watch' : 'At risk')
export const healthTone = (h: number) => (h >= 75 ? 2 : h >= 50 ? 1 : 4)

/** Which staff roles may do what. Everyone can read everything. */
export const CAN = {
  billing: ['Owner', 'Finance'] as StaffRole[],
  subscription: ['Owner', 'Customer success'] as StaffRole[],
  lifecycle: ['Owner', 'Finance'] as StaffRole[],
  impersonate: ['Owner', 'Customer success', 'Support'] as StaffRole[],
  plans: ['Owner'] as StaffRole[],
  support: ['Owner', 'Customer success', 'Support'] as StaffRole[],
  users: ['Owner', 'Customer success', 'Support'] as StaffRole[],
}
export type Perm = keyof typeof CAN

export const planById = (plans: Plan[], id: string) => plans.find((p) => p.id === id)
