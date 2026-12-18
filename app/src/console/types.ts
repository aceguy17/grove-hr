// Data model for Grove Control, the vendor console used to run Grove HR customer accounts.

export type PlanId = 'core' | 'workforce' | 'complete' | 'enterprise'
export type Cycle = 'Monthly' | 'Annual'
export type CustStatus = 'Trial' | 'Active' | 'Past due' | 'Suspended' | 'Cancelled'
export type StaffRole = 'Owner' | 'Customer success' | 'Support' | 'Finance'

export interface Module { id: string; name: string; addon: number }

export interface Plan {
  id: PlanId
  name: string
  /** AUD per billable employee per month, before GST. */
  price: number
  blurb: string
  modules: string[]
  minSeats: number
}

export interface Contact { name: string; email: string; phone: string }

export interface AdminUser { id: string; name: string; email: string; role: 'Owner' | 'HR admin' | 'Payroll admin'; mfa: boolean; lastLogin?: string; invited?: boolean }

export interface Note { id: string; at: string; by: string; text: string }

export interface Customer {
  id: string
  name: string
  abn: string
  industry: string
  state: string
  domain: string
  createdAt: string
  status: CustStatus
  plan: PlanId
  cycle: Cycle
  /** Committed licences. Billing is on the larger of this and active employees. */
  seats: number
  activeEmployees: number
  /** Enterprise or negotiated price per employee, overrides the plan price. */
  customPrice?: number
  discount: number
  coupon?: string
  addons: string[]
  trialEnds?: string
  renewsOn: string
  csm: string
  contact: Contact
  billingEmail: string
  payment: { type: 'Card' | 'Direct debit' | 'Invoice'; detail: string }
  health: number
  lastActive: string
  logins30: number
  /** Active employees for each of the last 12 months, oldest first. */
  usage: number[]
  moduleUse: Record<string, number>
  settings: { sso: boolean; ai: boolean; region: 'Sydney' | 'Melbourne'; sandbox: boolean }
  users: AdminUser[]
  notes: Note[]
  cancelReason?: string
  suspendedReason?: string
}

export type InvStatus = 'Paid' | 'Open' | 'Overdue' | 'Void' | 'Refunded' | 'Credited'
export interface InvoiceLine { desc: string; qty: number; unit: number }
export interface Invoice {
  id: string
  number: string
  customerId: string
  date: string
  due: string
  period: string
  lines: InvoiceLine[]
  status: InvStatus
  paidAt?: string
  reminders: number
}

export type Priority = 'Low' | 'Normal' | 'High' | 'Urgent'
export type TicketStatus = 'Open' | 'Pending' | 'Resolved'
export interface Ticket {
  id: string
  customerId: string
  subject: string
  priority: Priority
  status: TicketStatus
  created: string
  assignee?: string
  messages: { from: string; at: string; text: string; internal?: boolean }[]
}

export interface Coupon { code: string; percent: number; months: number; uses: number; active: boolean }

export interface Staff { id: string; name: string; role: StaffRole; email: string }

export interface Audit { id: string; at: string; actor: string; action: string; target?: string; detail?: string }

export interface State {
  version: 1
  plans: Plan[]
  customers: Customer[]
  invoices: Invoice[]
  tickets: Ticket[]
  coupons: Coupon[]
  staff: Staff[]
  audit: Audit[]
  seq: { invoice: number }
}
