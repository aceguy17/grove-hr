// Data for the operational and small-business modules: leave, documents, letters, cases, offboarding,
// expenses, assets, help desk, visitors, benefits, feed, payslip components and plan add-ons. All fictional.
import { day } from './lib'

export interface LeavePolicy { id: string; name: string; entityId: string; daysPerYear: number; carryOver: number; paid: boolean; note: string }
export interface Holiday { date: string; name: string; state?: string }
export interface CalEvent { id: string; date: string; time: string; title: string; kind: 'Meeting' | 'Training' | 'Social' | 'Deadline' }
export interface Doc { id: string; title: string; folder: 'Policies' | 'Templates' | 'Forms' | 'Employee'; employeeId?: string; kind?: string; expires?: string; ack: boolean; acks: string[]; updated: string }
export interface SignRequest { id: string; doc: string; employeeId: string; status: 'Sent' | 'Viewed' | 'Signed' | 'Declined'; sent: string; signedAt?: string }
export interface FormDef { id: string; name: string; fields: { label: string; type: 'text' | 'date' | 'number' | 'choice'; options?: string[] }[]; submissions: { employeeId: string; at: string; values: Record<string, string> }[] }
export interface Letter { id: string; template: string; employeeId: string; at: string; by: string; body: string }
export interface Case { id: string; kind: 'Complaint' | 'Warning' | 'Disciplinary' | 'Grievance' | 'Commendation'; employeeId: string; raisedBy: string; summary: string; status: 'Open' | 'Investigating' | 'Closed'; opened: string; confidential: boolean; notes: { at: string; text: string }[]; outcome?: string }
export interface Offboard { id: string; employeeId: string; reason: 'Resignation' | 'Termination' | 'Retirement' | 'Contract end'; noticeDate: string; lastDay: string; status: 'Active' | 'Complete'; tasks: { title: string; owner: string; done: boolean }[]; interview?: string; finalPay?: { leavePayout: number; notice: number; deductions: number } }
export interface PayComponent { id: string; employeeId: string; kind: 'Allowance' | 'Deduction' | 'Bonus' | 'Commission' | 'Loan repayment'; label: string; amount: number; recurring: boolean }
export interface Expense { id: string; employeeId: string; date: string; category: string; amount: number; note: string; receipt: boolean; status: 'Submitted' | 'Approved' | 'Rejected' | 'Paid'; project?: string }
export interface Asset { id: string; tag: string; name: string; category: string; serial: string; value: number; employeeId?: string; issued?: string; condition: 'New' | 'Good' | 'Fair' | 'Damaged'; history: string[] }
export interface Ticket { id: string; employeeId: string; category: 'IT' | 'HR question' | 'Payroll' | 'Facilities' | 'Equipment request'; subject: string; status: 'New' | 'In progress' | 'Waiting' | 'Resolved'; assignee: string; opened: string; messages: { from: string; at: string; text: string }[]; priority: 'Low' | 'Normal' | 'High' }
export interface Visitor { id: string; name: string; company: string; hostId: string; locationId: string; purpose: string; expected: string; inAt?: string; outAt?: string; badge?: string }
export interface BenefitPlan { id: string; name: string; type: 'Health' | 'Dental' | 'Life' | 'Salary packaging' | 'Wellness'; provider: string; monthly: number; employerShare: number; cover: string }
export interface BenefitEnrolment { employeeId: string; planId: string; tier: 'Single' | 'Couple' | 'Family'; since: string }
export interface BenefitClaim { id: string; employeeId: string; planId: string; amount: number; note: string; status: 'Submitted' | 'Approved' | 'Rejected' | 'Paid'; at: string }
export interface FeedPost { id: string; authorId: string; kind: 'Announcement' | 'Post'; text: string; at: string; likes: string[]; comments: { authorId: string; text: string }[]; pinned?: boolean; audience: string }
export interface Project { id: string; name: string; client: string; budgetHours: number }
export interface Punch { employeeId: string; at: string; method: 'Kiosk' | 'Geofence' | 'Photo' | 'Web' | 'Biometric'; lat?: number; lng?: number; project?: string; inside: boolean }
export interface Interview { id: string; candidateId: string; when: string; panel: string[]; mode: 'On site' | 'Video' | 'Phone'; status: 'Scheduled' | 'Done' }
export interface BudgetLine { category: string; budget: number }

export const MODULES = [
  { key: 'core', name: 'Core HR, leave, attendance, self-service, calendar, feed, documents, dashboards', price: 0, base: true },
  { key: 'payroll', name: 'Payroll', price: 2 },
  { key: 'performance', name: 'Performance, careers & pay reviews', price: 2 },
  { key: 'scheduler', name: 'Rostering', price: 2 },
  { key: 'benefits', name: 'Benefits', price: 1 },
  { key: 'recruitment', name: 'Recruitment', price: 0.5 },
  { key: 'letters', name: 'HR letters, e-signature & forms', price: 1.5 },
  { key: 'operations', name: 'Expenses, assets, help desk & visitors', price: 1 },
  { key: 'learning', name: 'Learning', price: 1.5 },
] as const

const ago = (h: number) => new Date(Date.now() - h * 3600e3).toISOString()

export const extras = () => ({
  modules: Object.fromEntries(MODULES.map((m) => [m.key, true])) as Record<string, boolean>,
  basePrice: 2,
  leavePolicies: [
    { id: 'lp-annual', name: 'Annual leave', entityId: 'all', daysPerYear: 20, carryOver: 40, paid: true, note: 'Accrues progressively. Casuals are not entitled.' },
    { id: 'lp-personal', name: 'Personal leave', entityId: 'all', daysPerYear: 10, carryOver: 999, paid: true, note: 'Sick and carer’s leave combined.' },
    { id: 'lp-lsl', name: 'Long service leave', entityId: 'all', daysPerYear: 0, carryOver: 999, paid: true, note: 'After 7 years, per state legislation.' },
    { id: 'lp-unpaid', name: 'Unpaid leave', entityId: 'all', daysPerYear: 0, carryOver: 0, paid: false, note: 'By agreement with your manager.' },
  ] as LeavePolicy[],
  holidays: [
    { date: '2026-12-25', name: 'Christmas Day' }, { date: '2026-12-28', name: 'Boxing Day (observed)' }, { date: '2027-01-01', name: 'New Year’s Day' }, { date: '2027-01-26', name: 'Australia Day' },
    { date: '2027-03-08', name: 'Labour Day', state: 'VIC' }, { date: '2027-03-26', name: 'Good Friday' },
  ] as Holiday[],
  events: [
    { id: 'ev-1', date: day(1), time: '10:00', title: 'Venue managers’ catch-up', kind: 'Meeting' },
    { id: 'ev-2', date: day(3), time: '14:00', title: 'Forklift refresher (Geelong)', kind: 'Training' },
    { id: 'ev-3', date: day(6), time: '17:30', title: 'End-of-year party', kind: 'Social' },
    { id: 'ev-4', date: day(9), time: '09:00', title: 'Pay review submissions due', kind: 'Deadline' },
  ] as CalEvent[],
  docs: [
    { id: 'd-1', title: 'Code of conduct (2026)', folder: 'Policies', ack: true, acks: ['e-priya', 'e-noah', 'e-daniel', 'e-olivia', 'e-james', 'e-grace'], updated: day(-40) },
    { id: 'd-2', title: 'Work health and safety policy', folder: 'Policies', ack: true, acks: ['e-priya', 'e-amelia', 'e-marcus'], updated: day(-90) },
    { id: 'd-3', title: 'Leave policy', folder: 'Policies', ack: false, acks: [], updated: day(-120) },
    { id: 'd-4', title: 'Uniform and grooming standard', folder: 'Policies', ack: true, acks: ['e-noah', 'e-sophie'], updated: day(-15) },
    { id: 'd-5', title: 'Employee handbook', folder: 'Policies', ack: false, acks: [], updated: day(-200) },
    { id: 'd-6', title: 'Mia Bennett · Employment contract', folder: 'Employee', employeeId: 'e-mia', kind: 'Contract', ack: false, acks: [], updated: day(-200) },
    { id: 'd-7', title: 'Sana Iqbal · Passport', folder: 'Employee', employeeId: 'e-sana', kind: 'Passport', expires: day(160), ack: false, acks: [], updated: day(-150) },
    { id: 'd-8', title: 'Sana Iqbal · Work visa (subclass 482)', folder: 'Employee', employeeId: 'e-sana', kind: 'Visa', expires: day(24), ack: false, acks: [], updated: day(-150) },
    { id: 'd-9', title: 'Ivy Brooks · Student visa (work limit 48h/fortnight)', folder: 'Employee', employeeId: 'e-ivy', kind: 'Visa', expires: day(70), ack: false, acks: [], updated: day(-90) },
    { id: 'd-10', title: 'Alex Rivera · Driver licence', folder: 'Employee', employeeId: 'e-alex', kind: 'Licence', expires: day(-3), ack: false, acks: [], updated: day(-240) },
    { id: 'd-11', title: 'Expense claim form', folder: 'Forms', ack: false, acks: [], updated: day(-60) },
  ] as Doc[],
  signs: [
    { id: 'sg-1', doc: 'Uniform and grooming standard', employeeId: 'e-jack', status: 'Viewed', sent: day(-5) },
    { id: 'sg-2', doc: 'Variation to hours (24h → 30h)', employeeId: 'e-sophie', status: 'Signed', sent: day(-12), signedAt: day(-11) },
  ] as SignRequest[],
  forms: [
    { id: 'fm-1', name: 'Change of hours request', fields: [{ label: 'Requested hours per week', type: 'number' }, { label: 'From date', type: 'date' }, { label: 'Reason', type: 'text' }], submissions: [{ employeeId: 'e-sophie', at: day(-14), values: { 'Requested hours per week': '30', 'From date': day(-7), Reason: 'Finished study' } }] },
    { id: 'fm-2', name: 'Incident report', fields: [{ label: 'Date of incident', type: 'date' }, { label: 'Location', type: 'choice', options: ['Sydney Office', 'Parramatta Venue', 'Chatswood Venue', 'Geelong Plant'] }, { label: 'What happened?', type: 'text' }], submissions: [] },
  ] as FormDef[],
  letters: [] as Letter[],
  cases: [
    { id: 'cs-1', kind: 'Complaint', employeeId: 'e-jack', raisedBy: 'e-ella', summary: 'Repeated late arrivals leaving the bar short-staffed at opening.', status: 'Investigating', opened: day(-8), confidential: true, notes: [{ at: day(-7), text: 'Spoke to Ella. Three dates given.' }, { at: day(-3), text: 'Checked timesheets: two late clock-ins confirmed.' }] },
    { id: 'cs-2', kind: 'Warning', employeeId: 'e-henry', raisedBy: 'e-amelia', summary: 'Entered forklift zone without high-visibility vest.', status: 'Closed', opened: day(-45), confidential: false, notes: [{ at: day(-45), text: 'First written warning issued and acknowledged.' }], outcome: 'First written warning, valid 12 months' },
    { id: 'cs-3', kind: 'Commendation', employeeId: 'e-grace', raisedBy: 'e-noah', summary: 'Customer letter praising handling of a medical incident.', status: 'Closed', opened: day(-2), confidential: false, notes: [], outcome: 'Placed on file' },
  ] as Case[],
  offboarding: [
    { id: 'of-1', employeeId: 'e-oliver', reason: 'Resignation', noticeDate: day(-6), lastDay: day(22), status: 'Active', tasks: [
      { title: 'Accept resignation in writing', owner: 'Manager', done: true }, { title: 'Hand over open work', owner: 'Employee', done: false }, { title: 'Return laptop and access card', owner: 'Employee', done: false },
      { title: 'Revoke system access on last day', owner: 'IT team', done: false }, { title: 'Exit interview', owner: 'HR', done: false }, { title: 'Final pay calculation', owner: 'Payroll', done: false }, { title: 'Issue separation certificate', owner: 'HR', done: false },
    ] },
  ] as Offboard[],
  payComponents: [
    { id: 'pc-1', employeeId: 'e-marcus', kind: 'Allowance', label: 'First aid allowance', amount: 32.5, recurring: true },
    { id: 'pc-2', employeeId: 'e-noah', kind: 'Allowance', label: 'Vehicle allowance', amount: 300, recurring: true },
    { id: 'pc-3', employeeId: 'e-jack', kind: 'Loan repayment', label: 'Uniform advance', amount: 25, recurring: true },
    { id: 'pc-4', employeeId: 'e-zoe', kind: 'Bonus', label: 'Campaign bonus', amount: 1500, recurring: false },
    { id: 'pc-5', employeeId: 'e-grace', kind: 'Deduction', label: 'Salary sacrifice to super', amount: 100, recurring: true },
  ] as PayComponent[],
  expenses: [
    { id: 'ex-1', employeeId: 'e-noah', date: day(-4), category: 'Supplies', amount: 86.4, note: 'Emergency glassware', receipt: true, status: 'Submitted' },
    { id: 'ex-2', employeeId: 'e-leo', date: day(-9), category: 'Software', amount: 49, note: 'Testing tool subscription', receipt: true, status: 'Approved', project: 'pj-roster' },
    { id: 'ex-3', employeeId: 'e-amelia', date: day(-2), category: 'Travel', amount: 212.3, note: 'Geelong → Sydney for ops review', receipt: true, status: 'Submitted' },
    { id: 'ex-4', employeeId: 'e-mia', date: day(-1), category: 'Training', amount: 35, note: 'RSA card replacement', receipt: false, status: 'Submitted' },
  ] as Expense[],
  assets: [
    { id: 'as-1', tag: 'LT-0142', name: 'Laptop 14"', category: 'IT', serial: 'SN-88213', value: 1850, employeeId: 'e-oliver', issued: day(-690), condition: 'Good', history: [`${day(-690)} · Issued to Oliver Cole`] },
    { id: 'as-2', tag: 'LT-0151', name: 'Laptop 14"', category: 'IT', serial: 'SN-88302', value: 1850, employeeId: 'e-alex', issued: day(-238), condition: 'Good', history: [`${day(-238)} · Issued to Alex Rivera`] },
    { id: 'as-3', tag: 'PH-0033', name: 'Mobile phone', category: 'IT', serial: 'SN-12099', value: 900, employeeId: 'e-noah', issued: day(-400), condition: 'Fair', history: [`${day(-400)} · Issued to Noah Martin`] },
    { id: 'as-4', tag: 'KS-0004', name: 'Clock-in tablet (kiosk)', category: 'IT', serial: 'SN-44010', value: 520, condition: 'Good', history: ['Installed at Geelong Plant'] },
    { id: 'as-5', tag: 'AC-0219', name: 'Access card', category: 'Security', serial: 'AC-0219', value: 15, employeeId: 'e-oliver', issued: day(-690), condition: 'Good', history: [] },
    { id: 'as-6', tag: 'LT-0160', name: 'Laptop 14"', category: 'IT', serial: 'SN-88411', value: 1850, condition: 'New', history: ['Received into stock'] },
    { id: 'as-7', tag: 'PP-0071', name: 'Safety boots & PPE kit', category: 'PPE', serial: '—', value: 180, employeeId: 'e-sana', issued: day(-150), condition: 'Good', history: [] },
  ] as Asset[],
  tickets: [
    { id: 'tk-1', employeeId: 'e-mia', category: 'Payroll', subject: 'Sunday penalty missing from last payslip?', status: 'New', assignee: 'Payroll', opened: day(-1), priority: 'Normal', messages: [{ from: 'e-mia', at: day(-1), text: 'I worked Sunday 12–8 but the payslip shows ordinary rate.' }] },
    { id: 'tk-2', employeeId: 'e-alex', category: 'Equipment request', subject: 'Second monitor', status: 'In progress', assignee: 'IT team', opened: day(-5), priority: 'Low', messages: [{ from: 'e-alex', at: day(-5), text: 'Could I get a second monitor for testing?' }, { from: 'e-leo', at: day(-4), text: 'Approved. Ordering this week.' }] },
    { id: 'tk-3', employeeId: 'e-lucas', category: 'HR question', subject: 'How does long service leave work?', status: 'Resolved', assignee: 'HR', opened: day(-12), priority: 'Low', messages: [{ from: 'e-lucas', at: day(-12), text: 'When do I become eligible?' }, { from: 'e-priya', at: day(-11), text: 'After 7 years in VIC. You reach that in about 3.6 years.' }] },
  ] as Ticket[],
  visitors: [
    { id: 'vs-1', name: 'Sam Ortiz', company: 'Coolserve Refrigeration', hostId: 'e-noah', locationId: 'loc-par', purpose: 'Cool room service', expected: `${day(0)}T10:00`, inAt: ago(2), badge: 'V-12' },
    { id: 'vs-2', name: 'Dana Hughes', company: 'Auditor', hostId: 'e-ethan', locationId: 'loc-syd', purpose: 'Year-end audit', expected: `${day(0)}T13:30` },
    { id: 'vs-3', name: 'Lee Park', company: 'SafeWork inspector', hostId: 'e-amelia', locationId: 'loc-gee', purpose: 'Site inspection', expected: `${day(1)}T09:00` },
  ] as Visitor[],
  benefitPlans: [
    { id: 'bp-1', name: 'Hospital + extras', type: 'Health', provider: 'Northstar Health (fictional)', monthly: 210, employerShare: 0.3, cover: 'Private room, dental, optical, physio' },
    { id: 'bp-2', name: 'Extras only', type: 'Dental', provider: 'Northstar Health (fictional)', monthly: 65, employerShare: 0.3, cover: 'Dental, optical, physio' },
    { id: 'bp-3', name: 'Income protection top-up', type: 'Life', provider: 'Fieldstone Life (fictional)', monthly: 28, employerShare: 1, cover: '75% of salary for up to 2 years' },
    { id: 'bp-4', name: 'Novated car lease', type: 'Salary packaging', provider: 'Packwise (fictional)', monthly: 0, employerShare: 0, cover: 'Pre-tax vehicle and running costs' },
    { id: 'bp-5', name: 'Gym membership', type: 'Wellness', provider: 'Perkline', monthly: 45, employerShare: 0.5, cover: 'Nationwide gym access' },
  ] as BenefitPlan[],
  benefitEnrolments: [
    { employeeId: 'e-priya', planId: 'bp-1', tier: 'Family', since: day(-400) }, { employeeId: 'e-noah', planId: 'bp-1', tier: 'Couple', since: day(-300) },
    { employeeId: 'e-daniel', planId: 'bp-2', tier: 'Single', since: day(-200) }, { employeeId: 'e-noah', planId: 'bp-3', tier: 'Single', since: day(-300) },
  ] as BenefitEnrolment[],
  benefitClaims: [
    { id: 'bc-1', employeeId: 'e-daniel', planId: 'bp-2', amount: 120, note: 'Dental check-up', status: 'Submitted', at: day(-3) },
  ] as BenefitClaim[],
  openEnrolment: { open: true, closes: day(12) },
  feed: [
    { id: 'fd-1', authorId: 'e-olivia', kind: 'Announcement', text: 'Thank you all for a record December. Venues and the plant are closed on Christmas Day; rosters for the holiday period are now published.', at: ago(20), likes: ['e-noah', 'e-priya', 'e-grace', 'e-mia'], comments: [{ authorId: 'e-grace', text: 'Great year, team!' }], pinned: true, audience: 'Everyone' },
    { id: 'fd-2', authorId: 'e-priya', kind: 'Announcement', text: 'Open enrolment for health and wellness benefits closes in 12 days. Compare plans under Benefits.', at: ago(30), likes: ['e-daniel'], comments: [], audience: 'Everyone' },
    { id: 'fd-3', authorId: 'e-sophie', kind: 'Post', text: 'Our new seasonal menu launched at Parramatta today. Come try the mango sorbet 🥭', at: ago(5), likes: ['e-mia', 'e-ella'], comments: [], audience: 'Everyone' },
    { id: 'fd-4', authorId: 'e-amelia', kind: 'Post', text: 'Geelong hit 100 days without a lost-time injury. Proud of this crew.', at: ago(50), likes: ['e-james', 'e-olivia', 'e-lucas'], comments: [{ authorId: 'e-james', text: 'Outstanding work.' }], audience: 'Everyone' },
  ] as FeedPost[],
  projects: [
    { id: 'pj-roster', name: 'Roster system upgrade', client: 'Internal', budgetHours: 320 },
    { id: 'pj-menu', name: 'Summer menu launch', client: 'Venues', budgetHours: 120 },
    { id: 'pj-line3', name: 'Line 3 commissioning', client: 'Plant', budgetHours: 600 },
  ] as Project[],
  punches: [
    { employeeId: 'e-grace', at: ago(3), method: 'Kiosk', inside: true, project: 'pj-menu' },
    { employeeId: 'e-sophie', at: ago(2.5), method: 'Geofence', lat: -33.8152, lng: 151.0011, inside: true, project: 'pj-menu' },
    { employeeId: 'e-marcus', at: ago(6), method: 'Biometric', inside: true, project: 'pj-line3' },
    { employeeId: 'e-lucas', at: ago(5.8), method: 'Biometric', inside: true, project: 'pj-line3' },
    { employeeId: 'e-henry', at: ago(5.7), method: 'Photo', inside: true },
    { employeeId: 'e-leo', at: ago(4), method: 'Web', inside: true, project: 'pj-roster' },
    { employeeId: 'e-tom', at: ago(1), method: 'Geofence', lat: -33.79, lng: 151.18, inside: false },
  ] as Punch[],
  attendance: { geofence: 150, ipRestrict: true, ips: '203.0.113.10, 198.51.100.24', kiosk: true, photoAudit: true },
  interviews: [
    { id: 'iv-1', candidateId: 'c-2', when: `${day(2)}T11:00`, panel: ['e-noah', 'e-grace'], mode: 'On site', status: 'Scheduled' },
    { id: 'iv-2', candidateId: 'c-7', when: `${day(1)}T15:00`, panel: ['e-amelia', 'e-marcus'], mode: 'Video', status: 'Scheduled' },
  ] as Interview[],
  screening: { 'v-1': ['Do you hold a current NSW RSA?', 'Which days can you work?'], 'v-2': ['Do you hold a current forklift licence (LF)?', 'Can you work rotating shifts?'], 'v-3': ['Link to a project you’re proud of'] } as Record<string, string[]>,
  hrBudget: [
    { category: 'Recruitment', budget: 12000 }, { category: 'Learning', budget: 18000 }, { category: 'Benefits (employer share)', budget: 15000 },
    { category: 'Recognition & events', budget: 6000 }, { category: 'Wellbeing service', budget: 4000 },
  ] as BudgetLine[],
  language: 'English',
  expiryWarnDays: 30,
})
