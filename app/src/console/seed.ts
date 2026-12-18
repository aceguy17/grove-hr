// Fictional seed data for Grove Control. Every company, person and email here is made up.
import { addDays, day } from '../lib'
import { invoiceLines } from './domain'
import type { AdminUser, Customer, CustStatus, Cycle, Invoice, Plan, PlanId, Staff, State, Ticket } from './types'

export const PLANS: Plan[] = [
  { id: 'core', name: 'Core', price: 6, minSeats: 20, blurb: 'HR records and self-service for growing teams.', modules: [] },
  { id: 'workforce', name: 'Workforce', price: 12, minSeats: 50, blurb: 'Hire, roster and pay frontline and office staff.', modules: ['recruitment', 'scheduler', 'payroll', 'operations'] },
  { id: 'complete', name: 'Complete', price: 18, minSeats: 50, blurb: 'The full platform, including talent and engagement.', modules: ['recruitment', 'scheduler', 'payroll', 'operations', 'performance', 'learning', 'engagement'] },
  { id: 'enterprise', name: 'Enterprise', price: 16, minSeats: 2000, blurb: 'Tailored for complex organisations, negotiated price.', modules: ['recruitment', 'scheduler', 'payroll', 'operations', 'performance', 'learning', 'engagement'] },
]

export const STAFF: Staff[] = [
  { id: 'st-alex', name: 'Alex Morgan', role: 'Owner', email: 'alex@grove.example' },
  { id: 'st-sam', name: 'Sam Okafor', role: 'Customer success', email: 'sam@grove.example' },
  { id: 'st-jordan', name: 'Jordan Patel', role: 'Support', email: 'jordan@grove.example' },
  { id: 'st-riley', name: 'Riley Chen', role: 'Finance', email: 'riley@grove.example' },
  { id: 'st-tess', name: 'Tess Walker', role: 'Customer success', email: 'tess@grove.example' },
]

// name, industry, state, plan, cycle, status, employees, months since sign-up, CSM, contact
type Row = [string, string, string, PlanId, Cycle, CustStatus, number, number, string, string]
const ROWS: Row[] = [
  ['Harbourline Hospitality Group', 'Hospitality', 'NSW', 'workforce', 'Annual', 'Active', 640, 20, 'st-sam', 'Olivia Grant'],
  ['Redgum Aged Care', 'Health & aged care', 'VIC', 'complete', 'Annual', 'Active', 1180, 26, 'st-tess', 'Marcus Webb'],
  ['Saltbush Retail Co', 'Retail', 'QLD', 'workforce', 'Monthly', 'Active', 420, 14, 'st-sam', 'Priya Raman'],
  ['Kestrel Logistics', 'Transport & logistics', 'WA', 'complete', 'Monthly', 'Past due', 310, 11, 'st-tess', 'Daniel Fraser'],
  ['Bluewren Early Learning', 'Education', 'SA', 'core', 'Monthly', 'Active', 96, 9, 'st-sam', 'Hannah Li'],
  ['Ironbark Civil Pty Ltd', 'Construction', 'NSW', 'workforce', 'Annual', 'Active', 275, 17, 'st-tess', 'Jack Morrison'],
  ['Coastal Physio Network', 'Health & aged care', 'QLD', 'core', 'Monthly', 'Active', 64, 6, 'st-sam', 'Emily Tran'],
  ['Southern Cross Councils Alliance', 'Government', 'VIC', 'enterprise', 'Annual', 'Active', 2650, 30, 'st-tess', 'Rebecca Holt'],
  ['Wattle & Co Bakeries', 'Food manufacturing', 'NSW', 'workforce', 'Monthly', 'Active', 188, 8, 'st-sam', 'Tom Nguyen'],
  ['Pelican Bay Resorts', 'Hospitality', 'QLD', 'complete', 'Monthly', 'Active', 530, 13, 'st-tess', 'Grace Kelly-Park'],
  ['Stringybark Software', 'Technology', 'VIC', 'complete', 'Annual', 'Active', 142, 22, 'st-sam', 'Noah Fischer'],
  ['Mallee Grain Co-op', 'Agriculture', 'SA', 'core', 'Annual', 'Active', 88, 19, 'st-tess', 'Lucy Barnes'],
  ['Tidewater Facilities', 'Facilities services', 'NSW', 'workforce', 'Monthly', 'Past due', 360, 7, 'st-sam', 'Sean O’Brien'],
  ['Brolga Community Health', 'Health & aged care', 'NT', 'complete', 'Monthly', 'Active', 230, 10, 'st-tess', 'Aisha Rahman'],
  ['Lyrebird Legal', 'Professional services', 'NSW', 'core', 'Monthly', 'Active', 54, 4, 'st-sam', 'Charlotte Reid'],
  ['Granite Peak Mining Services', 'Mining', 'WA', 'enterprise', 'Annual', 'Active', 2140, 16, 'st-tess', 'Ben Calloway'],
  ['Banksia Disability Support', 'Community services', 'VIC', 'workforce', 'Monthly', 'Active', 470, 5, 'st-sam', 'Mei Chen'],
  ['Quokka Cafés', 'Hospitality', 'WA', 'core', 'Monthly', 'Trial', 72, 0, 'st-sam', 'Zoe Martin'],
  ['Northwind Security', 'Security services', 'QLD', 'workforce', 'Monthly', 'Trial', 290, 0, 'st-tess', 'Liam Doyle'],
  ['Antares Engineering', 'Engineering', 'NSW', 'complete', 'Monthly', 'Trial', 165, 0, 'st-sam', 'Isla Novak'],
  ['Cassowary Tours', 'Tourism', 'QLD', 'core', 'Monthly', 'Suspended', 41, 12, 'st-tess', 'Ryan Hughes'],
  ['Murray River Wineries', 'Food manufacturing', 'SA', 'workforce', 'Annual', 'Cancelled', 120, 23, 'st-sam', 'Ella Watson'],
  ['Flinders Freight', 'Transport & logistics', 'VIC', 'core', 'Monthly', 'Cancelled', 58, 15, 'st-tess', 'Oscar Bell'],
  ['Galah Gyms', 'Fitness', 'NSW', 'workforce', 'Monthly', 'Active', 215, 3, 'st-sam', 'Maya Singh'],
  ['Tasman Dental Group', 'Health & aged care', 'TAS', 'core', 'Annual', 'Active', 110, 18, 'st-tess', 'Henry Clarke'],
  ['Opal Coast Hotels', 'Hospitality', 'NSW', 'complete', 'Annual', 'Active', 880, 28, 'st-sam', 'Sophie Laurent'],
]

const slug = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '').slice(0, 18)
const email = (name: string, domain: string) => `${name.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '')}@${domain}`

// Small deterministic random so every reset gives the same demo.
let r = 7
const rnd = () => ((r = (r * 16807) % 2147483647) - 1) / 2147483646
const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)]

const FIRST = ['Amelia', 'James', 'Ruby', 'Ethan', 'Chloe', 'Lachlan', 'Isabelle', 'Cooper', 'Matilda', 'Hamish', 'Sienna', 'Archie']
const LAST = ['Taylor', 'Nguyen', 'Brown', 'Wilson', 'Kaur', 'Smith', 'Lee', 'Murphy', 'Costa', 'Ward']

export function seed(): State {
  r = 7
  const now = day(0)
  const customers: Customer[] = ROWS.map((row, i) => {
    const [name, industry, state, plan, cycle, status, emp, months, csm, contact] = row
    const domain = slug(name) + '.example'
    const createdAt = months ? day(-months * 30 - Math.floor(rnd() * 20)) : day(-Math.floor(4 + rnd() * 9))
    const usage = Array.from({ length: 12 }, (_, m) => {
      const ago = 11 - m
      if (ago > months) return 0
      const growth = 1 - ago * (0.012 + rnd() * 0.01)
      return Math.round(emp * Math.max(0.6, growth))
    })
    if (status === 'Cancelled') for (let m = 9; m < 12; m++) usage[m] = 0
    const health = status === 'Past due' ? 38 + Math.floor(rnd() * 15) : status === 'Suspended' || status === 'Cancelled' ? 22 : status === 'Trial' ? 55 + Math.floor(rnd() * 30) : 58 + Math.floor(rnd() * 40)
    const users: AdminUser[] = [
      { id: `u-${i}-1`, name: contact, email: email(contact, domain), role: 'Owner', mfa: true, lastLogin: day(-Math.floor(rnd() * 6)) },
      ...Array.from({ length: 1 + Math.floor(rnd() * 3) }, (_, k) => {
        const n = `${pick(FIRST)} ${pick(LAST)}`
        return { id: `u-${i}-${k + 2}`, name: n, email: email(n, domain), role: (k === 0 ? 'HR admin' : 'Payroll admin') as AdminUser['role'], mfa: rnd() > 0.3, lastLogin: day(-Math.floor(rnd() * 20)) }
      }),
    ]
    const anchor = Number(createdAt.slice(8, 10))
    const nextMonthly = (() => {
      const d = new Date(now + 'T12:00')
      d.setDate(Math.min(anchor, 28))
      if (d.toISOString().slice(0, 10) <= now) d.setMonth(d.getMonth() + 1)
      return d.toISOString().slice(0, 10)
    })()
    const renewsOn = status === 'Trial' ? addDays(createdAt, 30) : cycle === 'Annual' ? addDays(createdAt, 365 * Math.ceil((months * 30 + 1) / 365)) : nextMonthly
    const all = ['recruitment', 'scheduler', 'payroll', 'operations', 'performance', 'learning', 'engagement']
    const moduleUse: Record<string, number> = { core: 70 + Math.floor(rnd() * 30) }
    for (const m of all) moduleUse[m] = Math.floor(rnd() * 100)
    return {
      id: `c-${slug(name)}`,
      name,
      abn: `${10 + Math.floor(rnd() * 89)} ${100 + Math.floor(rnd() * 899)} ${100 + Math.floor(rnd() * 899)} ${100 + Math.floor(rnd() * 899)}`,
      industry,
      state,
      domain,
      createdAt,
      status,
      plan,
      cycle,
      seats: Math.round((emp * (0.95 + rnd() * 0.2)) / 10) * 10,
      activeEmployees: status === 'Cancelled' ? 0 : emp,
      customPrice: plan === 'enterprise' ? (i % 2 ? 14.5 : 15.75) : undefined,
      discount: name.startsWith('Bluewren') ? 10 : name.startsWith('Brolga') ? 15 : 0,
      coupon: name.startsWith('Bluewren') ? 'EDU10' : name.startsWith('Brolga') ? 'NFP15' : undefined,
      addons: plan === 'core' && rnd() > 0.5 ? ['scheduler'] : plan === 'workforce' && rnd() > 0.5 ? ['learning'] : [],
      trialEnds: status === 'Trial' ? addDays(createdAt, 30) : undefined,
      renewsOn,
      csm,
      contact: { name: contact, email: email(contact, domain), phone: `04${Math.floor(10 + rnd() * 89)} ${Math.floor(100 + rnd() * 899)} ${Math.floor(100 + rnd() * 899)}` },
      billingEmail: `accounts@${domain}`,
      payment: cycle === 'Annual' && emp > 1000 ? { type: 'Invoice', detail: '30-day terms' } : rnd() > 0.5 ? { type: 'Card', detail: `Visa ending ${1000 + Math.floor(rnd() * 8999)}` } : { type: 'Direct debit', detail: `BSB 0${Math.floor(10 + rnd() * 89)}-${Math.floor(100 + rnd() * 899)} ···${Math.floor(100 + rnd() * 899)}` },
      health,
      lastActive: status === 'Cancelled' ? day(-80) : status === 'Suspended' ? day(-21) : day(-Math.floor(rnd() * 3)),
      logins30: status === 'Cancelled' ? 0 : Math.round(emp * (0.4 + rnd() * 0.9)),
      usage,
      moduleUse,
      settings: { sso: emp > 400, ai: rnd() > 0.2, region: state === 'VIC' || state === 'SA' || state === 'TAS' ? 'Melbourne' : 'Sydney', sandbox: emp > 1000 },
      users,
      notes: [],
      cancelReason: status === 'Cancelled' ? pick(['Moved to a payroll suite bundle', 'Business sold', 'Budget cuts']) : undefined,
      suspendedReason: status === 'Suspended' ? 'Unpaid invoices over 45 days' : undefined,
    }
  })

  // Two monthly subscriptions renew today so the billing run has work to do.
  for (const c of customers) if (c.name.startsWith('Wattle') || c.name.startsWith('Coastal')) c.renewsOn = now

  // Billing history.
  const invoices: Invoice[] = []
  let n = 1040
  const st = { plans: PLANS } as State
  for (const c of customers) {
    if (c.status === 'Trial') continue
    const monthsLive = Math.min(6, Math.round((new Date(now).getTime() - new Date(c.createdAt).getTime()) / (30 * 86400000)))
    const dates: string[] = []
    if (c.cycle === 'Annual') dates.push(addDays(c.renewsOn, -365))
    else for (let m = monthsLive; m >= 1; m--) dates.push(addDays(c.renewsOn, -30 * m))
    dates.forEach((d, k) => {
      if (d < c.createdAt) return
      const last = k === dates.length - 1
      let status: Invoice['status'] = 'Paid'
      if (c.status === 'Cancelled' && k >= dates.length - 3) return
      if (c.status === 'Past due' && k >= dates.length - 2) status = 'Overdue'
      if (c.status === 'Suspended' && k >= dates.length - 3) status = 'Overdue'
      if (last && status === 'Paid' && c.payment.type === 'Invoice' && d > day(-30)) status = 'Open'
      const due = addDays(d, c.payment.type === 'Invoice' ? 30 : 14)
      if (status === 'Overdue' && due >= now) status = 'Open'
      invoices.push({
        id: `inv-${n}`,
        number: `GRV-${n++}`,
        customerId: c.id,
        date: d,
        due,
        period: c.cycle === 'Annual' ? `${d} to ${addDays(d, 364)}` : `${d} to ${addDays(d, 29)}`,
        lines: invoiceLines(st, c),
        status,
        paidAt: status === 'Paid' ? addDays(d, c.payment.type === 'Invoice' ? 21 : 0) : undefined,
        reminders: status === 'Overdue' ? 2 : 0,
      })
    })
  }
  invoices.sort((a, b) => b.date.localeCompare(a.date))

  const cid = (p: string) => customers.find((c) => c.name.startsWith(p))!.id
  const t = (ago: number) => new Date(Date.now() - ago * 3600000).toISOString()
  const tickets: Ticket[] = [
    { id: 'tk-1', customerId: cid('Kestrel'), subject: 'Card payment keeps failing', priority: 'High', status: 'Open', created: t(5), assignee: 'st-riley', messages: [{ from: 'Daniel Fraser', at: t(5), text: 'Our card was replaced and the new one is declined when we update it. Can you help before we lose access?' }] },
    { id: 'tk-2', customerId: cid('Harbourline'), subject: 'Roster costs not including public holiday rate', priority: 'Urgent', status: 'Open', created: t(2), assignee: 'st-jordan', messages: [{ from: 'Olivia Grant', at: t(2), text: 'Christmas Day shifts are showing ordinary rates in the roster cost panel. We publish tomorrow.' }] },
    { id: 'tk-3', customerId: cid('Redgum'), subject: 'Add 3 new facilities as locations', priority: 'Normal', status: 'Pending', created: t(30), assignee: 'st-tess', messages: [{ from: 'Marcus Webb', at: t(30), text: 'We acquired three facilities in Geelong. Can these be set up with their own leave policies?' }, { from: 'Tess Walker', at: t(26), text: 'Happy to. Could you send the entity ABN for the new facilities?' }] },
    { id: 'tk-4', customerId: cid('Saltbush'), subject: 'SSO with Entra ID', priority: 'Normal', status: 'Open', created: t(20), messages: [{ from: 'Priya Raman', at: t(20), text: 'We want to switch on single sign-on. Which plan supports it and what do you need from us?' }] },
    { id: 'tk-5', customerId: cid('Northwind'), subject: 'Trial extension request', priority: 'Normal', status: 'Open', created: t(9), assignee: 'st-tess', messages: [{ from: 'Liam Doyle', at: t(9), text: 'Our board meets on the 10th. Could we have two more weeks on the trial?' }] },
    { id: 'tk-6', customerId: cid('Bluewren'), subject: 'Educator credentials not expiring', priority: 'Low', status: 'Resolved', created: t(120), assignee: 'st-jordan', messages: [{ from: 'Hannah Li', at: t(120), text: 'WWCC expiry dates are not flagging.' }, { from: 'Jordan Patel', at: t(100), text: 'The credential type had no expiry rule. Fixed and backfilled.' }] },
    { id: 'tk-7', customerId: cid('Pelican'), subject: 'Export performance reviews to PDF', priority: 'Low', status: 'Open', created: t(48), messages: [{ from: 'Grace Kelly-Park', at: t(48), text: 'Is there a way to export all completed reviews as PDFs for our records?' }] },
    { id: 'tk-8', customerId: cid('Granite'), subject: 'Quarterly business review agenda', priority: 'Normal', status: 'Pending', created: t(70), assignee: 'st-tess', messages: [{ from: 'Ben Calloway', at: t(70), text: 'Please send the QBR agenda and usage pack ahead of next week.' }] },
    { id: 'tk-9', customerId: cid('Tidewater'), subject: 'Invoice disputed: seat count', priority: 'High', status: 'Open', created: t(14), assignee: 'st-riley', messages: [{ from: 'Sean O’Brien', at: t(14), text: 'We were charged for 360 employees but 40 were terminated last month. Please re-issue.' }] },
  ]

  return {
    version: 1,
    plans: PLANS,
    customers,
    invoices,
    tickets,
    coupons: [
      { code: 'EDU10', percent: 10, months: 12, uses: 4, active: true },
      { code: 'NFP15', percent: 15, months: 0, uses: 6, active: true },
      { code: 'LAUNCH20', percent: 20, months: 3, uses: 11, active: false },
    ],
    staff: STAFF,
    audit: [
      { id: 'a-3', at: t(26), actor: 'Tess Walker', action: 'Replied to ticket', target: 'Redgum Aged Care' },
      { id: 'a-2', at: t(50), actor: 'Riley Chen', action: 'Sent payment reminder', target: 'Kestrel Logistics' },
      { id: 'a-1', at: t(140), actor: 'Alex Morgan', action: 'Suspended account', target: 'Cassowary Tours', detail: 'Unpaid invoices over 45 days' },
    ],
    seq: { invoice: n },
  }
}

