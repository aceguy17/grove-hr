export type Role = 'employee' | 'manager' | 'hr' | 'payroll'

export type EmploymentType = 'Full-time' | 'Part-time' | 'Casual'
export type EmployeeStatus = 'Active' | 'Onboarding' | 'Terminated'

export interface Entity { id: string; name: string; abn: string; payrollEngine: string }
export interface Location { id: string; name: string; state: string; costCentre: string; lat: number; lng: number }

export interface Position {
  id: string
  title: string
  dept: string
  locationId: string
  entityId: string
  reportsTo?: string
  gradeId: string
  criticality: number // 1 (low) to 5 (critical)
  requires: string[] // credential names
  description: string
}

export interface Credential { name: string; expires?: string; evidence: boolean }

export interface Employee {
  id: string
  name: string
  photo?: number
  gender: 'F' | 'M'
  email: string
  phone: string
  address: string
  emergency: string
  bank: string
  positionId: string
  secondary?: { positionId: string; hours: number }
  type: EmploymentType
  status: EmployeeStatus
  start: string
  end?: string
  exitReason?: string
  payType: 'Salary' | 'Hourly'
  rate: number // annual salary or hourly rate
  contracted: number // hours per week
  credentials: Credential[]
  skills: Record<string, number> // capability name -> assessed level 1-5
  performance: number // 1-3
  potential: number // 1-3
  flightRisk: 'Low' | 'Medium' | 'High'
  aspiration?: string
  availability: number[] // weekdays available (0 Sunday)
}

export interface ChangeRequest {
  id: string
  employeeId: string
  field: string
  label: string
  from: string
  to: string
  verify: boolean
  status: 'Pending' | 'Approved' | 'Declined' | 'Applied'
  created: string
  decidedBy?: string
}

export interface Transfer {
  id: string
  employeeId: string
  fromPositionId: string
  toPositionId: string
  effective: string
  status: 'Pending' | 'Approved' | 'Declined'
  reason: string
}

export interface LeaveRequest {
  id: string
  employeeId: string
  kind: string
  from: string
  days: number
  status: 'Pending' | 'Approved' | 'Declined'
  note?: string
}

export interface Shift {
  id: string
  date: string
  start: string
  end: string
  locationId: string
  employeeId?: string
  needs?: string // required credential
  breakMins: number
  note?: string
  published: boolean
}

export interface ClockVersion { at: string; by: string; start: string; end: string; reason: string }
export interface Timesheet {
  id: string
  shiftId?: string
  employeeId: string
  date: string
  rosterStart?: string
  rosterEnd?: string
  start: string
  end: string
  breakMins: number
  method: 'Kiosk' | 'Geofence' | 'Photo' | 'Manual'
  status: 'Open' | 'Approved' | 'Paid'
  versions: ClockVersion[]
}

export interface Rules {
  minRest: number
  minRestMode: 'warn' | 'block'
  maxShift: number
  maxShiftMode: 'warn' | 'block'
  credentialMode: 'warn' | 'block'
  overtimeAfter: number // weekly hours over contracted
  saturday: number
  sunday: number
  evening: number // loading after 19:00
  casualLoading: number
}

export interface FieldMap { field: string; label: string; owner: 'Grove' | 'Payroll'; twoWay: boolean }
export interface SyncEvent {
  id: string
  at: string
  employeeId: string
  field: string
  from: string
  to: string
  direction: 'Grove → Payroll' | 'Payroll → Grove'
  status: 'Synced' | 'Conflict' | 'Failed' | 'Queued' | 'Resolved'
  key: string // idempotency key
  attempts: number
  note?: string
}

export interface PayRun {
  id: string
  period: string
  paidOn: string
  entityId: string
  gross: number
  tax: number
  super: number
  net: number
  lines: { employeeId: string; hours: number; gross: number; note?: string }[]
  outputs: string[]
}

export interface Correction {
  id: string
  employeeId: string
  description: string
  amount: number
  backdatedTo: string
  status: 'Pending' | 'Included'
}

export interface Vacancy {
  id: string
  positionId: string
  title: string
  status: 'Draft' | 'Open' | 'Closed'
  advert: string
  advertAi: boolean
  mandatory: string[]
  preferred: string[]
  channels: string[]
  opened: string
  budget: number
}

export type Stage = 'Applied' | 'Shortlisted' | 'Interview' | 'Checks' | 'Offer' | 'Hired' | 'Rejected' | 'Pool'
export interface Check { type: string; status: 'Not requested' | 'Requested' | 'Candidate action' | 'Complete' | 'Flagged'; fee: number }
export interface Candidate {
  id: string
  name: string
  vacancyId: string
  source: 'Job board' | 'Careers site' | 'Referral' | 'Agency'
  stage: Stage
  applied: string
  meets: string[] // criteria demonstrated
  experience: number
  summary: string
  checks: Check[]
  offer?: { salary: number; start: string; status: 'Draft' | 'Sent' | 'Signed' | 'Withdrawn'; sent?: string }
  reason?: string
  hiredId?: string
}

export interface StepTemplate { title: string; assignee: 'Starter' | 'Manager' | 'HR' | 'IT team' | 'Payroll'; due: number; kind: 'form' | 'task' | 'document' | 'learning' }
export interface Workflow {
  id: string
  name: string
  when: { dept?: string; locationId?: string; entityId?: string }
  steps: StepTemplate[]
}
export interface OnboardingTask extends StepTemplate { id: string; status: 'Open' | 'Done' | 'Cancelled'; dueDate: string }
export interface Onboarding {
  id: string
  employeeId: string
  workflowId: string
  start: string
  status: 'Active' | 'Complete' | 'Withdrawn'
  tasks: OnboardingTask[]
  history: string[]
}

export interface Course {
  id: string
  title: string
  format: 'Self-paced' | 'Virtual' | 'Classroom'
  source: 'Built in Grove' | 'SCORM 1.2 import' | 'Library'
  version: number
  minutes: number
  passMark: number
  validMonths?: number
  credential?: string // awarding this credential on completion
  assign: { dept?: string; locationId?: string; positionId?: string; all?: boolean }
  lessons: string[]
  questions: { q: string; options: string[]; answer: number }[]
  aiDraft?: boolean
  category: string
}
export interface Enrolment {
  id: string
  courseId: string
  employeeId: string
  version: number
  status: 'Assigned' | 'In progress' | 'Complete'
  due: string
  score?: number
  completed?: string
}

export interface Goal { id: string; title: string; krs: { text: string; progress: number }[] }
export interface Feedback { from: string; relation: 'Peer' | 'Direct report' | 'Manager'; text: string; shared: boolean }
export interface Review {
  id: string
  employeeId: string
  stage: number // index into cycle stages
  goals: Goal[]
  self?: number
  manager?: number
  overall?: number
  feedback: Feedback[]
  checkins: { date: string; note: string; evidence?: string }[]
}
export interface Cycle { name: string; timing: 'Fixed dates' | 'Relative to start date'; stages: string[]; method: 'Calculated' | 'Manual' }

export interface Grade { id: string; name: string; min: number; max: number }
export interface Benchmark { positionId: string; p25: number; p50: number; p75: number; confidence: 'High' | 'Medium' | 'Low'; explanation: string }
export interface Proposal {
  id: string
  employeeId: string
  current: number
  proposed: number
  reason: string
  status: 'Draft' | 'Submitted' | 'Approved' | 'Declined' | 'Sent to payroll'
  effective: string
  letter?: boolean
}

export interface Successor { employeeId: string; readiness: 'Ready now' | '1–2 years' | '3+ years'; plan: string }

export interface Framework { positionId: string; items: { name: string; level: number }[]; status: 'AI draft' | 'Approved'; aiDraft: boolean }

export interface SurveyQ { id: string; text: string; type: 'Rating' | 'Choice' | 'Text'; options?: string[] }
export interface Survey {
  id: string
  title: string
  status: 'Draft' | 'Live' | 'Closed'
  anonymity: number
  channel: 'Email' | 'Link'
  trigger?: string
  questions: SurveyQ[]
  responses: { dept: string; locationId: string; answers: Record<string, number | string> }[]
  sentTo: number
}

export interface Post { id: string; from: string; to: string; badge: string; text: string; likes: string[]; at: string; points: number }
export interface Nomination { id: string; award: string; nominee: string; by: string; reason: string; votes: string[] }

export interface AiLog { id: string; at: string; feature: string; user: string; suggestion: string; final?: string; edited?: boolean; accepted?: boolean }
export interface AuditEntry { id: string; at: string; actor: string; role: Role; action: string; target?: string; detail?: string }
export interface Webhook { id: string; url: string; events: string[]; active: boolean }
export interface Delivery { id: string; at: string; hook: string; event: string; status: 'Delivered' | 'Failed' | 'Retried'; code: number }
export interface Notice { id: string; at: string; to: Role | 'all'; text: string; page?: string; read?: boolean }
