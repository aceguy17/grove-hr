// Fictional sample organisation used by the demo. Every person, company and partner is invented.
import { addDays, day, stamp, weekStart } from './lib'
import { extras } from './seed-extra'
import type {
  AiLog, AuditEntry, Benchmark, Candidate, ChangeRequest, Correction, Course, Cycle, Delivery, Employee, Enrolment, Entity,
  FieldMap, Framework, Grade, LeaveRequest, Location, Nomination, Notice, Onboarding, PayRun, Position, Post, Proposal, Review,
  Rules, Shift, Successor, Survey, SyncEvent, Timesheet, Transfer, Vacancy, Webhook, Workflow,
} from './types'

export const DEPARTMENTS = ['Executive', 'Operations', 'Hospitality', 'Manufacturing', 'People', 'Finance', 'Technology', 'Marketing']

export const entities: Entity[] = [
  { id: 'ent-hold', name: 'Grove Holdings Pty Ltd', abn: '51 824 753 556', payrollEngine: 'Ledgerline Payroll' },
  { id: 'ent-venues', name: 'Grove Venues Pty Ltd', abn: '33 615 204 981', payrollEngine: 'Ledgerline Payroll' },
]

export const locations: Location[] = [
  { id: 'loc-syd', name: 'Sydney Office', state: 'NSW', costCentre: 'CC-100', lat: -33.8688, lng: 151.2093 },
  { id: 'loc-par', name: 'Parramatta Venue', state: 'NSW', costCentre: 'CC-210', lat: -33.815, lng: 151.001 },
  { id: 'loc-cha', name: 'Chatswood Venue', state: 'NSW', costCentre: 'CC-220', lat: -33.796, lng: 151.183 },
  { id: 'loc-gee', name: 'Geelong Plant', state: 'VIC', costCentre: 'CC-310', lat: -38.149, lng: 144.361 },
]

export const grades: Grade[] = [
  { id: 'G1', name: 'G1 · Entry', min: 52_000, max: 62_000 },
  { id: 'G2', name: 'G2 · Skilled', min: 60_000, max: 76_000 },
  { id: 'G3', name: 'G3 · Specialist', min: 74_000, max: 98_000 },
  { id: 'G4', name: 'G4 · Lead', min: 95_000, max: 128_000 },
  { id: 'G5', name: 'G5 · Manager', min: 120_000, max: 165_000 },
  { id: 'G6', name: 'G6 · Executive', min: 180_000, max: 290_000 },
]

const P = (id: string, title: string, dept: string, locationId: string, entityId: string, reportsTo: string | undefined, gradeId: string, criticality: number, requires: string[], description: string): Position =>
  ({ id, title, dept, locationId, entityId, reportsTo, gradeId, criticality, requires, description })

export const seedPositions = (): Position[] => [
  P('pos-ceo', 'Chief Executive Officer', 'Executive', 'loc-syd', 'ent-hold', undefined, 'G6', 5, [], 'Leads the group strategy, culture and financial performance.'),
  P('pos-ops', 'Head of Operations', 'Operations', 'loc-syd', 'ent-hold', 'pos-ceo', 'G5', 5, [], 'Accountable for venue and plant performance, safety and labour budgets.'),
  P('pos-pc', 'People & Culture Manager', 'People', 'loc-syd', 'ent-hold', 'pos-ceo', 'G5', 4, [], 'Owns HR policy, employee records, workflows and workforce reporting.'),
  P('pos-pa', 'People Advisor', 'People', 'loc-syd', 'ent-hold', 'pos-pc', 'G3', 2, [], 'Supports managers with recruitment, onboarding and employee relations.'),
  P('pos-fin', 'Finance Manager', 'Finance', 'loc-syd', 'ent-hold', 'pos-ceo', 'G5', 4, [], 'Leads budgeting, reporting and the finance team.'),
  P('pos-pay', 'Payroll Officer', 'Finance', 'loc-syd', 'ent-hold', 'pos-fin', 'G3', 4, [], 'Prepares and reconciles pay runs, STP reporting and superannuation.'),
  P('pos-tech', 'Technology Lead', 'Technology', 'loc-syd', 'ent-hold', 'pos-ceo', 'G4', 4, [], 'Leads internal systems, integrations and the engineering team.'),
  P('pos-dev', 'Software Engineer', 'Technology', 'loc-syd', 'ent-hold', 'pos-tech', 'G3', 2, [], 'Builds and maintains internal applications and integrations.'),
  P('pos-mkt', 'Marketing Lead', 'Marketing', 'loc-syd', 'ent-hold', 'pos-ceo', 'G4', 2, [], 'Plans campaigns for venues and the products made at the plant.'),
  P('pos-an', 'Workforce Analyst', 'Operations', 'loc-syd', 'ent-hold', 'pos-ops', 'G3', 2, [], 'Builds labour models, rosters analysis and management packs.'),
  P('pos-vm-par', 'Venue Manager · Parramatta', 'Hospitality', 'loc-par', 'ent-venues', 'pos-ops', 'G4', 4, ['Food Safety Supervisor', 'RSA'], 'Runs the Parramatta venue: rosters, service quality, compliance and budget.'),
  P('pos-ss-par', 'Shift Supervisor · Parramatta', 'Hospitality', 'loc-par', 'ent-venues', 'pos-vm-par', 'G2', 4, ['RSA', 'First Aid'], 'Supervises service on shift, handles incidents and cash-up.'),
  P('pos-va-par', 'Venue Attendant · Parramatta', 'Hospitality', 'loc-par', 'ent-venues', 'pos-vm-par', 'G1', 1, ['RSA'], 'Serves guests, prepares drinks and keeps the floor safe and clean.'),
  P('pos-bt-par', 'Barista Trainer', 'Hospitality', 'loc-par', 'ent-venues', 'pos-vm-par', 'G1', 1, [], 'Trains new attendants in coffee preparation (secondary duty).'),
  P('pos-vm-cha', 'Venue Manager · Chatswood', 'Hospitality', 'loc-cha', 'ent-venues', 'pos-ops', 'G4', 4, ['Food Safety Supervisor', 'RSA'], 'Runs the Chatswood venue.'),
  P('pos-va-cha', 'Venue Attendant · Chatswood', 'Hospitality', 'loc-cha', 'ent-venues', 'pos-vm-cha', 'G1', 1, ['RSA'], 'Serves guests at the Chatswood venue.'),
  P('pos-pm-gee', 'Plant Manager · Geelong', 'Manufacturing', 'loc-gee', 'ent-hold', 'pos-ops', 'G5', 5, ['First Aid'], 'Runs the Geelong production plant, safety and output.'),
  P('pos-sup-gee', 'Production Shift Supervisor', 'Manufacturing', 'loc-gee', 'ent-hold', 'pos-pm-gee', 'G3', 5, ['First Aid', 'Incident Management', 'Forklift Licence'], 'The only qualified supervisor for the production line. Leads shift incidents.'),
  P('pos-op-gee', 'Production Operator', 'Manufacturing', 'loc-gee', 'ent-hold', 'pos-sup-gee', 'G1', 2, ['Forklift Licence'], 'Operates line equipment and forklifts, completes quality checks.'),
]

const E = (o: Partial<Employee> & Pick<Employee, 'id' | 'name' | 'gender' | 'positionId' | 'type' | 'start' | 'payType' | 'rate'>): Employee => {
  const first = o.name.split(' ')[0].toLowerCase(), last = o.name.split(' ')[1].toLowerCase()
  return {
    email: `${first}.${last}@grove.example`,
    phone: '04' + String(10_000_000 + (o.name.length * 7919 % 89_999_999)).padStart(8, '0').slice(0, 8),
    address: `${(o.name.length * 13) % 180 + 2} Example Street, Sydney NSW`,
    emergency: 'Not provided',
    bank: 'BSB ***-*14 · Acct ****' + String(1000 + o.name.length * 37).slice(-4),
    status: 'Active',
    contracted: o.type === 'Casual' ? 20 : o.type === 'Part-time' ? 24 : 38,
    credentials: [],
    skills: {},
    performance: 2,
    potential: 2,
    flightRisk: 'Low',
    availability: [1, 2, 3, 4, 5],
    ...o,
  }
}

export const seedEmployees = (): Employee[] => [
  E({ id: 'e-olivia', name: 'Olivia Chen', photo: 0, gender: 'F', positionId: 'pos-ceo', type: 'Full-time', start: day(-2900), payType: 'Salary', rate: 248_000, performance: 3, potential: 3 }),
  E({ id: 'e-james', name: 'James Wilson', photo: 1, gender: 'M', positionId: 'pos-ops', type: 'Full-time', start: day(-2100), payType: 'Salary', rate: 162_000, performance: 3, potential: 2, aspiration: 'Interested in the CEO succession pool within 3 years.' }),
  E({ id: 'e-priya', name: 'Priya Shah', photo: 2, gender: 'F', positionId: 'pos-pc', type: 'Full-time', start: day(-1500), payType: 'Salary', rate: 142_000, performance: 3, potential: 3, credentials: [{ name: 'First Aid', expires: day(300), evidence: true }] }),
  E({ id: 'e-ava', name: 'Ava Morris', photo: 12, gender: 'F', positionId: 'pos-pa', type: 'Full-time', start: day(-620), payType: 'Salary', rate: 84_000, performance: 2, potential: 3, aspiration: 'Wants to step into the People & Culture Manager role.' }),
  E({ id: 'e-ethan', name: 'Ethan Clarke', photo: 5, gender: 'M', positionId: 'pos-fin', type: 'Full-time', start: day(-1800), payType: 'Salary', rate: 151_000, performance: 2, potential: 2 }),
  E({ id: 'e-daniel', name: 'Daniel Kim', photo: 7, gender: 'M', positionId: 'pos-pay', type: 'Full-time', start: day(-900), payType: 'Salary', rate: 86_500, performance: 2, potential: 2 }),
  E({ id: 'e-leo', name: 'Leo Harris', photo: 11, gender: 'M', positionId: 'pos-tech', type: 'Full-time', start: day(-1300), payType: 'Salary', rate: 126_000, performance: 3, potential: 2, flightRisk: 'Medium' }),
  E({ id: 'e-oliver', name: 'Oliver Cole', photo: 15, gender: 'M', positionId: 'pos-dev', type: 'Full-time', start: day(-700), payType: 'Salary', rate: 98_000, performance: 2, potential: 3, flightRisk: 'High' }),
  E({ id: 'e-alex', name: 'Alex Rivera', photo: 9, gender: 'M', positionId: 'pos-dev', type: 'Full-time', start: day(-240), payType: 'Salary', rate: 92_000, performance: 2, potential: 2 }),
  E({ id: 'e-zoe', name: 'Zoe Turner', gender: 'F', positionId: 'pos-mkt', type: 'Full-time', start: day(-1000), payType: 'Salary', rate: 104_000, performance: 2, potential: 2 }),
  E({ id: 'e-tom', name: 'Tom Fischer', gender: 'M', positionId: 'pos-an', type: 'Part-time', start: day(-450), payType: 'Salary', rate: 58_000, contracted: 30, performance: 2, potential: 2 }),
  E({ id: 'e-noah', name: 'Noah Martin', photo: 3, gender: 'M', positionId: 'pos-vm-par', type: 'Full-time', start: day(-1100), payType: 'Salary', rate: 104_000, performance: 3, potential: 2, credentials: [{ name: 'Food Safety Supervisor', expires: day(420), evidence: true }, { name: 'RSA', expires: day(600), evidence: true }, { name: 'First Aid', expires: day(140), evidence: true }], availability: [0, 1, 2, 3, 4, 5, 6] }),
  E({ id: 'e-grace', name: 'Grace Taylor', photo: 6, gender: 'F', positionId: 'pos-ss-par', type: 'Full-time', start: day(-760), payType: 'Hourly', rate: 36.4, performance: 3, potential: 3, credentials: [{ name: 'RSA', expires: day(380), evidence: true }, { name: 'First Aid', expires: day(36), evidence: true }], availability: [0, 3, 4, 5, 6], aspiration: 'Would like to run a venue.' }),
  E({ id: 'e-mia', name: 'Mia Bennett', photo: 14, gender: 'F', positionId: 'pos-va-par', type: 'Casual', start: day(-200), payType: 'Hourly', rate: 29.1, credentials: [{ name: 'RSA', expires: day(820), evidence: true }], availability: [0, 4, 5, 6] }),
  E({ id: 'e-jack', name: 'Jack Parker', photo: 13, gender: 'M', positionId: 'pos-va-par', type: 'Casual', start: day(-520), payType: 'Hourly', rate: 29.1, credentials: [{ name: 'RSA', expires: day(9), evidence: true }], availability: [1, 2, 3, 5, 6] }),
  E({ id: 'e-sophie', name: 'Sophie Nguyen', photo: 4, gender: 'F', positionId: 'pos-va-par', type: 'Part-time', start: day(-830), payType: 'Hourly', rate: 30.2, contracted: 24, credentials: [{ name: 'RSA', expires: day(240), evidence: true }, { name: 'First Aid', expires: day(500), evidence: true }], availability: [0, 1, 2, 5, 6] }),
  E({ id: 'e-ella', name: 'Ella Thompson', photo: 8, gender: 'F', positionId: 'pos-va-par', secondary: { positionId: 'pos-bt-par', hours: 6 }, type: 'Casual', start: day(-410), payType: 'Hourly', rate: 29.1, credentials: [{ name: 'RSA', expires: day(150), evidence: true }], availability: [1, 2, 3, 4, 6] }),
  E({ id: 'e-ruby', name: 'Ruby Walsh', gender: 'F', positionId: 'pos-vm-cha', type: 'Full-time', start: day(-990), payType: 'Salary', rate: 101_000, credentials: [{ name: 'Food Safety Supervisor', expires: day(200), evidence: true }, { name: 'RSA', expires: day(300), evidence: false }] }),
  E({ id: 'e-ivy', name: 'Ivy Brooks', gender: 'F', positionId: 'pos-va-cha', type: 'Casual', start: day(-90), payType: 'Hourly', rate: 29.1, credentials: [{ name: 'RSA', expires: day(700), evidence: true }], availability: [0, 5, 6] }),
  E({ id: 'e-amelia', name: 'Amelia Evans', photo: 10, gender: 'F', positionId: 'pos-pm-gee', type: 'Full-time', start: day(-1600), payType: 'Salary', rate: 148_000, performance: 3, potential: 2, credentials: [{ name: 'First Aid', expires: day(260), evidence: true }], availability: [1, 2, 3, 4, 5] }),
  E({ id: 'e-marcus', name: 'Marcus Reid', gender: 'M', positionId: 'pos-sup-gee', type: 'Full-time', start: day(-2300), payType: 'Hourly', rate: 44.8, performance: 3, potential: 1, flightRisk: 'High', credentials: [{ name: 'First Aid', expires: day(90), evidence: true }, { name: 'Incident Management', expires: day(400), evidence: true }, { name: 'Forklift Licence', expires: day(510), evidence: true }], availability: [1, 2, 3, 4, 5, 6] }),
  E({ id: 'e-lucas', name: 'Lucas Brown', gender: 'M', positionId: 'pos-op-gee', type: 'Full-time', start: day(-1250), payType: 'Hourly', rate: 33.6, performance: 3, potential: 3, aspiration: 'Keen to become a shift supervisor.', credentials: [{ name: 'Forklift Licence', expires: day(330), evidence: true }, { name: 'First Aid', expires: day(410), evidence: true }], availability: [1, 2, 3, 4, 5, 6] }),
  E({ id: 'e-chloe', name: 'Chloe Quinn', gender: 'F', positionId: 'pos-op-gee', type: 'Full-time', start: day(-640), payType: 'Hourly', rate: 32.1, credentials: [{ name: 'Forklift Licence', expires: day(-4), evidence: true }], availability: [1, 2, 3, 4, 5] }),
  E({ id: 'e-henry', name: 'Henry Adams', gender: 'M', positionId: 'pos-op-gee', type: 'Full-time', start: day(-310), payType: 'Hourly', rate: 31.4, credentials: [{ name: 'Forklift Licence', expires: day(610), evidence: true }], availability: [1, 2, 3, 4, 5, 6] }),
  E({ id: 'e-sana', name: 'Sana Iqbal', gender: 'F', positionId: 'pos-op-gee', type: 'Part-time', start: day(-150), payType: 'Hourly', rate: 31.4, contracted: 24, credentials: [], availability: [1, 3, 5] }),
  // Recent departures, used by turnover reporting.
  E({ id: 'e-liam', name: 'Liam Scott', gender: 'M', positionId: 'pos-va-par', type: 'Casual', start: day(-420), end: day(-40), exitReason: 'Study commitments', status: 'Terminated', payType: 'Hourly', rate: 29.1 }),
  E({ id: 'e-isla', name: 'Isla Moore', gender: 'F', positionId: 'pos-op-gee', type: 'Full-time', start: day(-800), end: day(-62), exitReason: 'Better pay elsewhere', status: 'Terminated', payType: 'Hourly', rate: 31.4 }),
  E({ id: 'e-ben', name: 'Ben Carter', gender: 'M', positionId: 'pos-va-par', type: 'Casual', start: day(-300), end: day(-75), exitReason: 'Roster conflicts', status: 'Terminated', payType: 'Hourly', rate: 29.1 }),
  E({ id: 'e-nina', name: 'Nina Lopez', gender: 'F', positionId: 'pos-dev', type: 'Full-time', start: day(-900), end: day(-20), exitReason: 'Relocation', status: 'Terminated', payType: 'Salary', rate: 96_000 }),
  E({ id: 'e-ken', name: 'Ken Wu', gender: 'M', positionId: 'pos-op-gee', type: 'Full-time', start: day(-500), end: day(-150), exitReason: 'Better pay elsewhere', status: 'Terminated', payType: 'Hourly', rate: 31.4 }),
]

export const PERSONAS = { employee: 'e-mia', manager: 'e-noah', hr: 'e-priya', payroll: 'e-daniel' } as const

export const CAPABILITIES = ['Customer service', 'Safety leadership', 'Incident management', 'Rostering', 'Coaching', 'Food & beverage', 'Equipment operation', 'Quality control', 'Data literacy', 'Stakeholder management']

export const seedFrameworks = (): Framework[] => [
  { positionId: 'pos-ss-par', status: 'Approved', aiDraft: true, items: [{ name: 'Customer service', level: 4 }, { name: 'Safety leadership', level: 3 }, { name: 'Incident management', level: 3 }, { name: 'Rostering', level: 2 }, { name: 'Coaching', level: 3 }] },
  { positionId: 'pos-sup-gee', status: 'Approved', aiDraft: false, items: [{ name: 'Safety leadership', level: 4 }, { name: 'Incident management', level: 4 }, { name: 'Equipment operation', level: 4 }, { name: 'Quality control', level: 3 }, { name: 'Coaching', level: 3 }] },
  { positionId: 'pos-va-par', status: 'Approved', aiDraft: false, items: [{ name: 'Customer service', level: 3 }, { name: 'Food & beverage', level: 3 }, { name: 'Safety leadership', level: 1 }] },
]

const skillSeed: Record<string, Record<string, number>> = {
  'e-grace': { 'Customer service': 4, 'Safety leadership': 3, 'Incident management': 2, Rostering: 3, Coaching: 3 },
  'e-marcus': { 'Safety leadership': 4, 'Incident management': 4, 'Equipment operation': 5, 'Quality control': 3, Coaching: 2 },
  'e-lucas': { 'Safety leadership': 3, 'Incident management': 1, 'Equipment operation': 4, 'Quality control': 4, Coaching: 2 },
  'e-mia': { 'Customer service': 3, 'Food & beverage': 2, 'Safety leadership': 1 },
  'e-sophie': { 'Customer service': 4, 'Food & beverage': 3, 'Safety leadership': 2, Coaching: 2 },
}

export const ROSTER_WEEK = () => weekStart(day(0))

const S = (id: string, offset: number, start: string, end: string, locationId: string, employeeId?: string, needs?: string): Shift =>
  ({ id, date: addDays(ROSTER_WEEK(), offset), start, end, locationId, employeeId, needs, breakMins: 30, published: true })

const seedShifts = (): Shift[] => [
  // Parramatta Venue: this week
  S('sh-1', 0, '07:00', '15:00', 'loc-par', 'e-grace', 'RSA'),
  S('sh-2', 0, '15:00', '23:00', 'loc-par', 'e-jack', 'RSA'),
  S('sh-3', 1, '07:00', '15:00', 'loc-par', 'e-sophie', 'RSA'),
  S('sh-4', 1, '15:00', '23:00', 'loc-par', 'e-ella', 'RSA'),
  S('sh-5', 2, '07:00', '15:00', 'loc-par', 'e-ella', 'RSA'),
  S('sh-6', 2, '15:00', '23:00', 'loc-par', 'e-jack', 'RSA'),
  S('sh-7', 3, '10:00', '18:00', 'loc-par', 'e-grace', 'RSA'),
  S('sh-8', 3, '17:00', '23:00', 'loc-par', 'e-mia', 'RSA'),
  S('sh-9', 4, '07:00', '15:00', 'loc-par', 'e-sophie', 'RSA'),
  S('sh-10', 4, '16:00', '23:30', 'loc-par', 'e-mia', 'RSA'),
  S('sh-11', 5, '08:00', '16:00', 'loc-par', 'e-grace', 'RSA'),
  S('sh-12', 5, '16:00', '23:30', 'loc-par', 'e-mia', 'RSA'),
  S('sh-13', 6, '09:00', '17:00', 'loc-par', 'e-sophie', 'RSA'),
  S('sh-14', 6, '12:00', '20:00', 'loc-par', undefined, 'RSA'),
  // Geelong Plant: this week
  S('sh-20', 0, '06:00', '14:00', 'loc-gee', 'e-marcus', 'Forklift Licence'),
  S('sh-21', 0, '06:00', '14:00', 'loc-gee', 'e-lucas', 'Forklift Licence'),
  S('sh-22', 1, '06:00', '14:00', 'loc-gee', 'e-chloe', 'Forklift Licence'),
  S('sh-23', 1, '06:00', '14:00', 'loc-gee', 'e-marcus', 'Forklift Licence'),
  S('sh-24', 2, '06:00', '14:00', 'loc-gee', 'e-henry', 'Forklift Licence'),
  S('sh-25', 2, '14:00', '22:00', 'loc-gee', 'e-lucas', 'Forklift Licence'),
  S('sh-26', 3, '06:00', '14:00', 'loc-gee', 'e-marcus', 'Forklift Licence'),
  S('sh-27', 3, '06:00', '14:00', 'loc-gee', 'e-sana'),
  S('sh-28', 4, '06:00', '14:00', 'loc-gee', 'e-henry', 'Forklift Licence'),
  S('sh-29', 5, '06:00', '12:00', 'loc-gee', 'e-lucas', 'Forklift Licence'),
]

// Sample clock records sit in last week so they are always in the past, whatever day the demo is opened.
const T = (id: string, employeeId: string, offset: number, rs: string, re: string, s: string, e: string, method: Timesheet['method']): Timesheet =>
  ({ id, employeeId, date: addDays(ROSTER_WEEK(), offset - 7), rosterStart: rs, rosterEnd: re, start: s, end: e, breakMins: 30, method, status: 'Open', versions: [] })

const seedTimesheets = (): Timesheet[] => [
  T('ts-1', 'e-grace', 0, '07:00', '15:00', '06:58', '15:04', 'Kiosk'),
  T('ts-2', 'e-jack', 0, '15:00', '23:00', '15:02', '23:47', 'Geofence'),
  T('ts-3', 'e-sophie', 1, '07:00', '15:00', '07:01', '15:00', 'Photo'),
  T('ts-4', 'e-ella', 1, '15:00', '23:00', '15:10', '23:05', 'Geofence'),
  T('ts-5', 'e-marcus', 0, '06:00', '14:00', '05:55', '14:20', 'Kiosk'),
  T('ts-6', 'e-lucas', 0, '06:00', '14:00', '06:00', '14:00', 'Kiosk'),
  T('ts-7', 'e-chloe', 1, '06:00', '14:00', '06:03', '14:02', 'Kiosk'),
  T('ts-8', 'e-marcus', 1, '06:00', '14:00', '06:00', '15:30', 'Kiosk'),
  T('ts-9', 'e-ella', 2, '07:00', '15:00', '07:00', '15:00', 'Geofence'),
  T('ts-10', 'e-henry', 2, '06:00', '14:00', '06:04', '14:01', 'Kiosk'),
  T('ts-11', 'e-mia', 4, '16:00', '23:30', '16:00', '23:30', 'Photo'),
  T('ts-12', 'e-mia', 5, '16:00', '23:30', '15:58', '23:41', 'Geofence'),
]

export const RULES: Rules = { minRest: 10, minRestMode: 'warn', maxShift: 12, maxShiftMode: 'block', credentialMode: 'block', overtimeAfter: 38, saturday: 1.25, sunday: 1.5, evening: 0.15, casualLoading: 0.25 }

export const FIELD_MAP: FieldMap[] = [
  { field: 'name', label: 'Legal name', owner: 'Grove', twoWay: false },
  { field: 'address', label: 'Home address', owner: 'Grove', twoWay: true },
  { field: 'phone', label: 'Mobile', owner: 'Grove', twoWay: true },
  { field: 'bank', label: 'Bank account', owner: 'Payroll', twoWay: true },
  { field: 'positionId', label: 'Position & cost centre', owner: 'Grove', twoWay: false },
  { field: 'rate', label: 'Base pay rate', owner: 'Grove', twoWay: false },
  { field: 'tfn', label: 'Tax file declaration', owner: 'Payroll', twoWay: false },
  { field: 'super', label: 'Super fund choice', owner: 'Payroll', twoWay: false },
  { field: 'leave', label: 'Leave balances', owner: 'Payroll', twoWay: false },
]

const seedSync = (): SyncEvent[] => [
  { id: 'sy-1', at: new Date(Date.now() - 3600e3 * 50).toISOString(), employeeId: 'e-alex', field: 'address', from: '12 King St', to: '48 Park Rd', direction: 'Grove → Payroll', status: 'Synced', key: 'e-alex:address:1', attempts: 1 },
  { id: 'sy-2', at: new Date(Date.now() - 3600e3 * 30).toISOString(), employeeId: 'e-sophie', field: 'bank', from: '****2201', to: '****7730', direction: 'Payroll → Grove', status: 'Synced', key: 'e-sophie:bank:1', attempts: 1 },
  { id: 'sy-3', at: new Date(Date.now() - 3600e3 * 6).toISOString(), employeeId: 'e-jack', field: 'phone', from: '0412 000 111', to: '0499 111 222', direction: 'Grove → Payroll', status: 'Conflict', key: 'e-jack:phone:2', attempts: 1, note: 'Payroll changed this field to 0400 555 010 at the same time.' },
  { id: 'sy-4', at: new Date(Date.now() - 3600e3 * 3).toISOString(), employeeId: 'e-lucas', field: 'positionId', from: 'CC-310 Operator', to: 'CC-310 Operator (higher duties)', direction: 'Grove → Payroll', status: 'Failed', key: 'e-lucas:positionId:4', attempts: 2, note: 'Payroll engine timed out (HTTP 504).' },
]

const seedRuns = (): PayRun[] => [
  { id: 'pr-1', period: `${day(-28)} – ${day(-15)}`, paidOn: day(-13), entityId: 'ent-venues', gross: 48_210, tax: 9_840, super: 5_544, net: 38_370, lines: [], outputs: ['STP Phase 2 pay event', 'ABA bank file', 'SuperStream contribution'] },
  { id: 'pr-2', period: `${day(-14)} – ${day(-1)}`, paidOn: day(1), entityId: 'ent-venues', gross: 0, tax: 0, super: 0, net: 0, lines: [], outputs: [] },
]

const seedVacancies = (): Vacancy[] => [
  { id: 'v-1', positionId: 'pos-va-par', title: 'Venue Attendant · Parramatta', status: 'Open', advert: 'Join our Parramatta team as a casual Venue Attendant. You will welcome guests, prepare drinks and keep service running smoothly across weekend and evening shifts.', advertAi: false, mandatory: ['RSA', 'Weekend availability'], preferred: ['Barista experience', 'POS experience'], channels: ['Careers site', 'SEEK', 'Indeed'], opened: day(-18), budget: 600 },
  { id: 'v-2', positionId: 'pos-op-gee', title: 'Production Operator · Geelong', status: 'Open', advert: 'We are hiring a Production Operator for our Geelong plant. You will run line equipment, move stock safely by forklift and complete quality checks.', advertAi: true, mandatory: ['Forklift Licence', 'Shift availability'], preferred: ['Food manufacturing', 'First Aid'], channels: ['Careers site', 'SEEK', 'LinkedIn'], opened: day(-25), budget: 900 },
  { id: 'v-3', positionId: 'pos-dev', title: 'Software Engineer', status: 'Open', advert: 'Build the internal tools that keep our venues and plant running.', advertAi: false, mandatory: ['TypeScript', 'API integration'], preferred: ['Payroll systems', 'React'], channels: ['Careers site', 'LinkedIn'], opened: day(-9), budget: 1500 },
]

const C = (id: string, name: string, vacancyId: string, source: Candidate['source'], stage: Candidate['stage'], applied: number, meets: string[], experience: number, summary: string, extra: Partial<Candidate> = {}): Candidate =>
  ({ id, name, vacancyId, source, stage, applied: day(applied), meets, experience, summary, checks: [{ type: 'Reference check', status: 'Not requested', fee: 39 }, { type: 'Work rights', status: 'Not requested', fee: 19 }, { type: 'Police check', status: 'Not requested', fee: 59 }], ...extra })

const seedCandidates = (): Candidate[] => [
  C('c-1', 'Harper Lee', 'v-1', 'Job board', 'Offer', -15, ['RSA', 'Weekend availability', 'Barista experience', 'POS experience'], 3, 'Three years in cafés, current RSA, weekends free.', { checks: [{ type: 'Reference check', status: 'Complete', fee: 39 }, { type: 'Work rights', status: 'Complete', fee: 19 }, { type: 'Police check', status: 'Candidate action', fee: 59 }], offer: { salary: 29.1, start: day(10), status: 'Draft' } }),
  C('c-2', 'Max King', 'v-1', 'Referral', 'Interview', -12, ['RSA', 'Weekend availability', 'POS experience'], 1, 'Retail POS background, completed RSA last month.'),
  C('c-3', 'Lucy Li', 'v-1', 'Careers site', 'Applied', -6, ['Weekend availability', 'Barista experience'], 2, 'Barista, RSA booked for next week.'),
  C('c-4', 'Adam Jones', 'v-1', 'Job board', 'Applied', -4, ['RSA'], 0, 'First hospitality job, available evenings only.'),
  C('c-5', 'Chloe Park', 'v-1', 'Agency', 'Shortlisted', -10, ['RSA', 'Weekend availability', 'Barista experience'], 4, 'Submitted by Northside Staffing. Strong café background.'),
  C('c-6', 'Sam Brown', 'v-2', 'Job board', 'Checks', -20, ['Forklift Licence', 'Shift availability', 'Food manufacturing'], 5, 'Five years on a dairy line, forklift licence current.', { checks: [{ type: 'Reference check', status: 'Complete', fee: 39 }, { type: 'Work rights', status: 'Requested', fee: 19 }, { type: 'Police check', status: 'Not requested', fee: 59 }] }),
  C('c-7', 'Riley Shaw', 'v-2', 'Careers site', 'Interview', -14, ['Forklift Licence', 'Shift availability', 'First Aid'], 2, 'Warehouse operator with first aid certificate.'),
  C('c-8', 'Jordan Ellis', 'v-2', 'Job board', 'Applied', -3, ['Shift availability', 'Food manufacturing', 'First Aid'], 6, 'Experienced food process worker. Forklift licence expired in 2024.'),
  C('c-9', 'Pat Morgan', 'v-2', 'Agency', 'Rejected', -22, ['Shift availability'], 1, 'No licence, day shifts only.', { reason: 'Does not hold a current forklift licence (mandatory).' }),
  C('c-10', 'Dev Patel', 'v-3', 'Careers site', 'Shortlisted', -7, ['TypeScript', 'API integration', 'React'], 4, 'Full-stack developer, built HR integrations at a retailer.'),
  C('c-11', 'Kim Osei', 'v-3', 'Referral', 'Applied', -2, ['TypeScript', 'React'], 2, 'Frontend developer, keen on backend work.'),
  C('c-12', 'Mai Tran', 'v-1', 'Careers site', 'Pool', -60, ['RSA', 'Barista experience'], 2, 'Strong applicant for an earlier vacancy, kept in the venue talent pool.'),
]

const seedWorkflows = (): Workflow[] => [
  {
    id: 'wf-venue', name: 'Venue starter', when: { dept: 'Hospitality' },
    steps: [
      { title: 'Confirm personal and bank details', assignee: 'Starter', due: -5, kind: 'form' },
      { title: 'Sign employment contract', assignee: 'Starter', due: -5, kind: 'document' },
      { title: 'Upload RSA certificate', assignee: 'Starter', due: -3, kind: 'document' },
      { title: 'Tax file and super choice declarations', assignee: 'Payroll', due: -2, kind: 'form' },
      { title: 'Order uniform and name badge', assignee: 'Manager', due: -2, kind: 'task' },
      { title: 'Roster first two buddy shifts', assignee: 'Manager', due: -1, kind: 'task' },
      { title: 'Complete Venue safety induction', assignee: 'Starter', due: 3, kind: 'learning' },
      { title: 'First-week check-in', assignee: 'Manager', due: 7, kind: 'task' },
    ],
  },
  {
    id: 'wf-plant', name: 'Plant starter', when: { locationId: 'loc-gee' },
    steps: [
      { title: 'Confirm personal and bank details', assignee: 'Starter', due: -5, kind: 'form' },
      { title: 'Sign employment contract', assignee: 'Starter', due: -5, kind: 'document' },
      { title: 'Upload forklift licence', assignee: 'Starter', due: -3, kind: 'document' },
      { title: 'Issue PPE and locker', assignee: 'Manager', due: -1, kind: 'task' },
      { title: 'Plant safety induction', assignee: 'Starter', due: 1, kind: 'learning' },
      { title: 'Supervised line sign-off', assignee: 'Manager', due: 10, kind: 'task' },
    ],
  },
  {
    id: 'wf-office', name: 'Office starter', when: { locationId: 'loc-syd' },
    steps: [
      { title: 'Confirm personal and bank details', assignee: 'Starter', due: -5, kind: 'form' },
      { title: 'Sign employment contract', assignee: 'Starter', due: -5, kind: 'document' },
      { title: 'Create network account and laptop', assignee: 'IT team', due: -2, kind: 'task' },
      { title: 'Privacy & information security course', assignee: 'Starter', due: 5, kind: 'learning' },
      { title: '30-day check-in', assignee: 'Manager', due: 30, kind: 'task' },
    ],
  },
]

const seedOnboarding = (): Onboarding[] => {
  const wf = seedWorkflows()[2]
  return [{
    id: 'ob-alex', employeeId: 'e-alex', workflowId: 'wf-office', start: day(-240), status: 'Complete', history: ['Workflow assigned', 'All tasks complete'],
    tasks: wf.steps.map((s, i) => ({ ...s, id: 'obt-a' + i, status: 'Done', dueDate: addDays(day(-240), s.due) })),
  }, {
    id: 'ob-sana', employeeId: 'e-sana', workflowId: 'wf-plant', start: day(-150), status: 'Active', history: ['Workflow assigned'],
    tasks: seedWorkflows()[1].steps.map((s, i) => ({ ...s, id: 'obt-s' + i, status: i === 2 || i === 5 ? 'Open' : 'Done', dueDate: addDays(day(-150), s.due) })),
  }]
}

const COURSES: Course[] = [
  { id: 'co-safety', title: 'Workplace health & safety', format: 'Self-paced', source: 'Library', version: 2, minutes: 35, passMark: 80, validMonths: 12, assign: { all: true }, category: 'Compliance', lessons: ['Your duties', 'Hazards and controls', 'Reporting an incident'], questions: [{ q: 'Who must report a hazard?', options: ['Only supervisors', 'Every worker', 'The safety officer'], answer: 1 }, { q: 'Near misses should be…', options: ['Ignored', 'Reported', 'Reported only if someone is hurt'], answer: 1 }] },
  { id: 'co-privacy', title: 'Privacy & information security', format: 'Self-paced', source: 'Library', version: 1, minutes: 25, passMark: 80, validMonths: 24, assign: { all: true }, category: 'Compliance', lessons: ['Personal information', 'Phishing', 'Handling a breach'], questions: [{ q: 'A suspicious link arrives by email. You should…', options: ['Click to check it', 'Report it', 'Forward it to colleagues'], answer: 1 }] },
  { id: 'co-venue', title: 'Venue safety induction', format: 'Self-paced', source: 'Built in Grove', version: 3, minutes: 20, passMark: 100, assign: { dept: 'Hospitality' }, category: 'Induction', lessons: ['Emergency exits', 'Glass and spills', 'Refusing service safely'], questions: [{ q: 'An intoxicated guest asks for another drink. You…', options: ['Serve a light beer', 'Refuse service politely', 'Ask a colleague to serve'], answer: 1 }] },
  { id: 'co-plant', title: 'Plant safety induction', format: 'Classroom', source: 'Built in Grove', version: 2, minutes: 90, passMark: 90, assign: { locationId: 'loc-gee' }, category: 'Induction', lessons: ['Lock-out tag-out', 'Forklift zones', 'Chemical handling'], questions: [{ q: 'Before clearing a jam you must…', options: ['Isolate and tag the machine', 'Slow the line down', 'Ask the operator next to you'], answer: 0 }] },
  { id: 'co-incident', title: 'Incident management for supervisors', format: 'Virtual', source: 'SCORM 1.2 import', version: 1, minutes: 120, passMark: 80, validMonths: 36, credential: 'Incident Management', assign: { positionId: 'pos-sup-gee' }, category: 'Leadership', lessons: ['Taking control', 'Notifiable incidents', 'Debrief and reporting'], questions: [{ q: 'A notifiable incident must be…', options: ['Reported to the regulator immediately', 'Logged at month end', 'Discussed at the next team meeting'], answer: 0 }] },
  { id: 'co-coaching', title: 'Coaching conversations', format: 'Virtual', source: 'Library', version: 1, minutes: 60, passMark: 70, assign: {}, category: 'Leadership', lessons: ['Asking good questions', 'Giving feedback'], questions: [{ q: 'Good coaching starts with…', options: ['Telling the answer', 'Asking open questions'], answer: 1 }] },
  { id: 'co-rsa', title: 'RSA refresher', format: 'Self-paced', source: 'Library', version: 1, minutes: 45, passMark: 80, validMonths: 36, credential: 'RSA', assign: {}, category: 'Compliance', lessons: ['Signs of intoxication', 'The law in NSW'], questions: [{ q: 'Serving a minor is…', options: ['Allowed with a parent present', 'An offence'], answer: 1 }] },
]
export const seedCourses = () => COURSES.map((c) => ({ ...c }))

const seedEnrolments = (emps: Employee[], positions: Position[]): Enrolment[] => {
  const out: Enrolment[] = []
  let n = 0
  for (const e of emps.filter((x) => x.status !== 'Terminated')) {
    const pos = positions.find((p) => p.id === e.positionId)!
    for (const c of COURSES) {
      const a = c.assign
      const applies = a.all || (a.dept && a.dept === pos.dept) || (a.locationId && a.locationId === pos.locationId) || (a.positionId && a.positionId === pos.id)
      if (!applies) continue
      n++
      const done = n % 4 !== 0
      out.push({ id: 'en-' + n, courseId: c.id, employeeId: e.id, version: c.version, status: done ? 'Complete' : n % 3 ? 'Assigned' : 'In progress', due: day(done ? -30 : n % 5 === 0 ? -6 : 14), score: done ? 85 + (n % 3) * 5 : undefined, completed: done ? day(-30 - n) : undefined })
    }
  }
  out.push({ id: 'en-x', courseId: 'co-incident', employeeId: 'e-lucas', version: 1, status: 'In progress', due: day(21) })
  out.push({ id: 'en-y', courseId: 'co-rsa', employeeId: 'e-mia', version: 1, status: 'Assigned', due: day(10) })
  return out
}

export const CYCLE: Cycle = { name: 'FY27 mid-year review', timing: 'Fixed dates', stages: ['Planning', 'Self-assessment', 'Manager scoring', '360 feedback', 'Approval', 'Complete'], method: 'Calculated' }

const seedReviews = (emps: Employee[]): Review[] => emps.filter((e) => e.status !== 'Terminated').map((e, i) => ({
  id: 'rv-' + e.id,
  employeeId: e.id,
  stage: e.id === 'e-mia' ? 1 : e.id === 'e-grace' ? 2 : i % 6,
  goals: [
    { id: 'g1-' + e.id, title: i % 2 ? 'Lift first-contact resolution while keeping quality' : 'Improve shift handover quality', krs: [{ text: i % 2 ? 'First-contact resolution ≥ 80%' : 'Handover checklist used on 95% of shifts', progress: 30 + (i * 17) % 60 }, { text: 'Quality audit score ≥ 4/5', progress: 40 + (i * 11) % 50 }] },
    { id: 'g2-' + e.id, title: 'Complete development plan actions', krs: [{ text: 'Two learning items completed', progress: (i * 23) % 100 }] },
  ],
  self: i % 6 > 1 ? 3 + (i % 2) : undefined,
  manager: i % 6 > 2 ? 3 + ((i + 1) % 2) : undefined,
  feedback: i % 3 === 0 ? [{ from: 'Peer', relation: 'Peer', text: 'Always steps in to help when the floor is busy.', shared: true }, { from: 'Direct report', relation: 'Direct report', text: 'Clear instructions, could give more notice of changes.', shared: false }] : [],
  checkins: e.id === 'e-grace' ? [{ date: day(-30), note: 'Agreed to focus on incident handling. Grace will shadow two incident debriefs.', evidence: 'Incident debrief notes (2).pdf' }] : [],
}))

const seedBenchmarks = (): Benchmark[] => [
  { positionId: 'pos-va-par', p25: 56_000, p50: 59_500, p75: 63_000, confidence: 'High', explanation: 'Matched to hospitality attendant roles in Western Sydney, 412 comparable job offers in the last 12 months.' },
  { positionId: 'pos-ss-par', p25: 66_000, p50: 71_000, p75: 76_500, confidence: 'Medium', explanation: 'Interpreted as a hospitality shift supervisor with first aid and incident duties. 96 comparable offers.' },
  { positionId: 'pos-dev', p25: 98_000, p50: 112_000, p75: 128_000, confidence: 'High', explanation: 'Matched to mid-level software engineers in Sydney with integration work. 1,240 comparable offers.' },
  { positionId: 'pos-sup-gee', p25: 84_000, p50: 91_000, p75: 99_000, confidence: 'Medium', explanation: 'Production shift supervisors in regional Victoria, food manufacturing. 71 comparable offers.' },
  { positionId: 'pos-pay', p25: 78_000, p50: 86_000, p75: 95_000, confidence: 'High', explanation: 'Payroll officers in Sydney handling multi-entity STP. 310 comparable offers.' },
  { positionId: 'pos-an', p25: 92_000, p50: 101_000, p75: 112_000, confidence: 'Low', explanation: 'Few direct matches. The description mixes rostering analytics and finance reporting. Check the duties before relying on this.' },
]

const seedProposals = (): Proposal[] => [
  { id: 'pp-1', employeeId: 'e-oliver', current: 98_000, proposed: 112_000, reason: 'Retention risk. Highly rated, below market midpoint.', status: 'Submitted', effective: day(14) },
  { id: 'pp-2', employeeId: 'e-grace', current: 36.4, proposed: 37.5, reason: 'Strong performance review. Near top of band.', status: 'Draft', effective: day(14) },
]

const seedSuccession = (): Record<string, Successor[]> => ({
  'pos-sup-gee': [{ employeeId: 'e-lucas', readiness: '1–2 years', plan: 'Incident management course, then four supervised incident debriefs with Marcus.' }],
  'pos-pc': [{ employeeId: 'e-ava', readiness: '1–2 years', plan: 'Lead the next remuneration cycle with coaching.' }],
  'pos-vm-par': [{ employeeId: 'e-grace', readiness: 'Ready now', plan: 'Acting Venue Manager during leave periods.' }],
  'pos-ops': [],
  'pos-pm-gee': [],
  'pos-ceo': [{ employeeId: 'e-james', readiness: '3+ years', plan: 'Board exposure and strategy programme.' }],
  'pos-pay': [],
})

const seedSurveys = (emps: Employee[], positions: Position[]): Survey[] => {
  const active = emps.filter((e) => e.status !== 'Terminated')
  const qs = [
    { id: 'q1', text: 'I feel supported by my manager', type: 'Rating' as const },
    { id: 'q2', text: 'I have the tools to do my job well', type: 'Rating' as const },
    { id: 'q3', text: 'My roster gives me enough notice', type: 'Rating' as const },
    { id: 'q4', text: 'What would most improve your week?', type: 'Choice' as const, options: ['Earlier rosters', 'More training', 'Better equipment', 'More recognition'] },
  ]
  const responses = active.slice(0, 19).map((e, i) => {
    const pos = positions.find((p) => p.id === e.positionId)!
    return { dept: pos.dept, locationId: pos.locationId, answers: { q1: 3 + (i % 3), q2: 2 + ((i * 2) % 4), q3: pos.dept === 'Hospitality' ? 2 + (i % 2) : 4, q4: qs[3].options![i % 4] } }
  })
  return [
    { id: 'sv-1', title: 'Quarterly pulse · Q2', status: 'Live', anonymity: 5, channel: 'Email', questions: qs, responses, sentTo: active.length },
    { id: 'sv-2', title: 'New starter experience (30 days)', status: 'Live', anonymity: 3, channel: 'Link', trigger: '30 days after onboarding completes', questions: [{ id: 'q1', text: 'My first week was well organised', type: 'Rating' }, { id: 'q2', text: 'Anything we should change?', type: 'Text' }], responses: [{ dept: 'Technology', locationId: 'loc-syd', answers: { q1: 5, q2: 'Laptop was ready on day one.' } }, { dept: 'Manufacturing', locationId: 'loc-gee', answers: { q1: 3, q2: 'Forklift licence upload was confusing.' } }], sentTo: 4 },
  ]
}

const seedPosts = (): Post[] => [
  { id: 'po-1', from: 'e-noah', to: 'e-grace', badge: 'Safety first', text: 'Handled Friday’s medical incident calmly and had the paperwork done before close.', likes: ['e-priya', 'e-james'], at: day(-2), points: 50 },
  { id: 'po-2', from: 'e-sophie', to: 'e-mia', badge: 'Team player', text: 'Swapped onto a late shift at short notice so I could make my exam. Thank you!', likes: ['e-noah'], at: day(-4), points: 20 },
  { id: 'po-3', from: 'e-amelia', to: 'e-lucas', badge: 'Above and beyond', text: 'Trained two new operators on the forklift route this week.', likes: [], at: day(-6), points: 30 },
  { id: 'po-4', from: 'e-priya', to: 'e-daniel', badge: 'Milestone', text: 'Two years of on-time pay runs! 🎉', likes: ['e-ethan', 'e-olivia'], at: day(-9), points: 0 },
]

const seedNominations = (): Nomination[] => [
  { id: 'nm-1', award: 'Values award · Care', nominee: 'e-grace', by: 'e-noah', reason: 'Consistently looks after guests and team.', votes: ['e-noah', 'e-james'] },
  { id: 'nm-2', award: 'Values award · Care', nominee: 'e-lucas', by: 'e-amelia', reason: 'Mentors every new operator.', votes: ['e-amelia'] },
]

const seedLeave = (): LeaveRequest[] => [
  { id: 'lv-1', employeeId: 'e-sophie', kind: 'Annual leave', from: day(9), days: 3, status: 'Pending' },
  { id: 'lv-2', employeeId: 'e-lucas', kind: 'Annual leave', from: day(20), days: 5, status: 'Pending' },
  { id: 'lv-3', employeeId: 'e-oliver', kind: 'Personal leave', from: day(-3), days: 1, status: 'Approved' },
  { id: 'lv-4', employeeId: 'e-ella', kind: 'Annual leave', from: day(30), days: 7, status: 'Pending' },
]

const seedChanges = (): ChangeRequest[] => [
  { id: 'cr-1', employeeId: 'e-jack', field: 'bank', label: 'Bank account', from: 'BSB ***-*14 · Acct ****1342', to: 'BSB ***-*22 · Acct ****9031', verify: true, status: 'Pending', created: day(-1) },
]

const seedTransfers = (): Transfer[] => []

const seedCorrections = (): Correction[] => [
  { id: 'cx-1', employeeId: 'e-marcus', description: 'Missed higher-duties allowance, 3 shifts', amount: 186.6, backdatedTo: day(-24), status: 'Pending' },
]

const seedAi = (): AiLog[] => [
  { id: 'ai-1', at: new Date(Date.now() - 86400e3 * 25).toISOString(), feature: 'Advert draft', user: 'Priya Shah', suggestion: 'Join our Geelong plant as a Production Operator. You must hold a forklift licence and food manufacturing experience.', final: 'We are hiring a Production Operator for our Geelong plant. You will run line equipment, move stock safely by forklift and complete quality checks.', edited: true, accepted: true },
  { id: 'ai-2', at: new Date(Date.now() - 86400e3 * 40).toISOString(), feature: 'Capability framework', user: 'Priya Shah', suggestion: 'Shift Supervisor · Parramatta: Customer service 4, Safety leadership 3, Incident management 3, Rostering 2, Coaching 3', final: 'Approved without changes', edited: false, accepted: true },
]

const seedWebhooks = (): Webhook[] => [
  { id: 'wh-1', url: 'https://finance.grove.example/hooks/people', events: ['employee.updated', 'employee.transferred'], active: true },
  { id: 'wh-2', url: 'https://it.grove.example/provisioning', events: ['onboarding.started', 'employee.terminated'], active: true },
]

const seedDeliveries = (): Delivery[] => [
  { id: 'dl-1', at: new Date(Date.now() - 3600e3 * 26).toISOString(), hook: 'wh-1', event: 'employee.updated', status: 'Delivered', code: 200 },
  { id: 'dl-2', at: new Date(Date.now() - 3600e3 * 4).toISOString(), hook: 'wh-2', event: 'onboarding.started', status: 'Delivered', code: 202 },
]

const seedAudit = (): AuditEntry[] => [
  { id: 'au-1', at: new Date(Date.now() - 3600e3 * 2).toISOString(), actor: 'Daniel Kim', role: 'payroll', action: 'Viewed integration dashboard' },
  { id: 'au-2', at: new Date(Date.now() - 3600e3 * 5).toISOString(), actor: 'Priya Shah', role: 'hr', action: 'Approved capability framework', target: 'Shift Supervisor · Parramatta' },
  { id: 'au-3', at: new Date(Date.now() - 3600e3 * 7).toISOString(), actor: 'Noah Martin', role: 'manager', action: 'Published roster', target: 'Parramatta Venue' },
]

const seedNotices = (): Notice[] => [
  { id: 'no-1', at: stamp(), to: 'manager', text: 'Jack Parker’s RSA expires in 9 days. He is rostered this week.', page: 'compliance' },
  { id: 'no-2', at: stamp(), to: 'hr', text: 'Chloe Quinn’s forklift licence has expired.', page: 'compliance' },
  { id: 'no-3', at: stamp(), to: 'payroll', text: 'One payroll sync conflict and one failed update need attention.', page: 'payroll' },
  { id: 'no-4', at: stamp(), to: 'employee', text: 'Quarterly pulse survey is open. It takes 2 minutes.', page: 'engage' },
]

export const seed = () => {
  const positions = seedPositions()
  const employees = seedEmployees().map((e) => ({ ...e, skills: skillSeed[e.id] ?? {} }))
  return {
    version: 3,
    ...extras(),
    positions,
    employees,
    changes: seedChanges(),
    transfers: seedTransfers(),
    leave: seedLeave(),
    shifts: seedShifts(),
    timesheets: seedTimesheets(),
    rules: { ...RULES },
    fieldMap: FIELD_MAP.map((f) => ({ ...f })),
    sync: seedSync(),
    payrollOnline: true,
    runs: seedRuns(),
    corrections: seedCorrections(),
    vacancies: seedVacancies(),
    candidates: seedCandidates(),
    workflows: seedWorkflows(),
    onboarding: seedOnboarding(),
    courses: seedCourses(),
    enrolments: seedEnrolments(employees, positions),
    cycle: { ...CYCLE },
    reviews: seedReviews(employees),
    benchmarks: seedBenchmarks(),
    proposals: seedProposals(),
    budgetPct: 3.5,
    succession: seedSuccession(),
    frameworks: seedFrameworks(),
    surveys: seedSurveys(employees, positions),
    posts: seedPosts(),
    nominations: seedNominations(),
    ai: { enabled: true, features: { recruitment: true, insights: true, learning: true, pay: true, assist: true } as Record<string, boolean>, log: seedAi() },
    webhooks: seedWebhooks(),
    deliveries: seedDeliveries(),
    sandbox: false,
    security: { sso: true, mfaPrivileged: true, mfaEveryone: false },
    audit: seedAudit(),
    notices: seedNotices(),
    lastRefresh: new Date(Date.now() - 22 * 60e3).toISOString(),
    journey: [] as string[],
  }
}

export type State = ReturnType<typeof seed>
