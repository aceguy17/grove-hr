import { CheckCircle2, Circle, ArrowRight, Wand2 } from 'lucide-react'
import { hireCandidate, pushToPayroll } from '../actions'
import { emp } from '../domain'
import { addDays, day, stamp, uid } from '../lib'
import { ROSTER_WEEK } from '../seed'
import { getS, go, ROLE_LABEL, update, useS, useStore } from '../store'
import type { Role } from '../types'
import { Badge, Btn, Callout, Card, PageHead, Table } from '../ui'

interface Step { id: string; title: string; role: Role; page: string; product: string; approval: string; reentry: string; story: string; run: () => void }

const harper = () => { const s = getS(); return s.candidates.find((c) => c.id === 'c-1')?.hiredId }

const STEPS: Step[] = [
  {
    id: 'offer', title: 'Signed offer becomes an employee record', role: 'hr', page: 'recruit', product: 'Recruitment → Onboarding → People',
    approval: 'HR confirms the role and employing entity', reentry: 'None: offer details create the record',
    story: 'Harper Lee accepts a casual Venue Attendant offer at Parramatta. HR sends the contract for signature, then hires. The record, onboarding workflow and induction learning are created from the offer.',
    run: () => {
      update((d) => { const c = d.candidates.find((x) => x.id === 'c-1')!; c.stage = 'Offer'; c.offer = { salary: 29.1, start: day(3), status: 'Signed', sent: day(-1) } }, { action: 'Offer signed by candidate', target: 'Harper Lee' })
      hireCandidate('c-1')
    },
  },
  {
    id: 'credential', title: 'An expiring credential reaches the roster manager', role: 'manager', page: 'roster', product: 'Compliance → Roster',
    approval: 'None. The roster blocks the assignment', reentry: 'None',
    story: 'Harper’s uploaded RSA certificate expires in 5 days, and she is rostered after that. The roster flags the shift and the manager is notified in time to change it.',
    run: () => update((d) => {
      const id = harper(); if (!id) return
      const e = emp(d, id)!
      e.credentials = [{ name: 'RSA', expires: day(5), evidence: true }]
      const date = addDays(ROSTER_WEEK(), 7 + 5)
      d.shifts.push({ id: uid('sh'), date, start: '16:00', end: '22:00', breakMins: 30, locationId: 'loc-par', employeeId: id, needs: 'RSA', published: true })
      d.notices.unshift({ id: uid('no'), at: stamp(), to: 'manager', text: `Harper Lee’s RSA expires ${day(5)} and she is rostered after that date.`, page: 'roster' })
    }, { action: 'Credential expiry warning raised', target: harper() }),
  },
  {
    id: 'shift', title: 'A shift change and late finish are resolved', role: 'manager', page: 'time', product: 'Roster → Timesheets',
    approval: 'Manager approves the extra time with a reason', reentry: 'None: clock record feeds the timesheet',
    story: 'Harper covers an evening shift and stays 45 minutes past the roster. The clock record exceeds the roster, so the manager resolves the difference before approved hours go to pay. The original record is kept.',
    run: () => update((d) => {
      const id = harper(); if (!id) return
      d.timesheets.unshift({ id: uid('ts'), employeeId: id, date: day(-1), rosterStart: '17:00', rosterEnd: '22:00', start: '16:58', end: '22:45', breakMins: 30, method: 'Geofence', status: 'Open', versions: [] })
    }, { action: 'Clock record exceeded roster', target: harper() }),
  },
  {
    id: 'correction', title: 'A backdated payroll correction is traced', role: 'payroll', page: 'payroll', product: 'Payroll → Integration dashboard',
    approval: 'Payroll officer authorises the run', reentry: 'None: correction travels with the pay run',
    story: 'The evening loading for Harper’s cover shift was missed. Payroll records a backdated correction, sees it flow to the engine with its own idempotency key, and includes it in the next run.',
    run: () => update((d) => {
      const id = harper(); if (!id) return
      d.corrections.unshift({ id: uid('cx'), employeeId: id, description: 'Missed evening loading, cover shift', amount: 21.83, backdatedTo: day(-1), status: 'Pending' })
      const e = emp(d, id)!
      e.status = 'Active'
      pushToPayroll(d, e, 'bank', '(none)', 'BSB ***-*61 · Acct ****4410')
    }, { action: 'Recorded backdated correction', target: harper() }),
  },
  {
    id: 'salary', title: 'A salary review flows to payroll', role: 'hr', page: 'pay', product: 'Pay reviews → Payroll',
    approval: 'Manager proposes, HR approves, then payroll applies from the effective date', reentry: 'None: approved amount and date are sent to payroll',
    story: 'After a strong first review, Harper’s manager proposes a new rate. HR checks it against the band and budget, approves it and sends it to payroll with an effective date. A letter is generated.',
    run: () => update((d) => {
      const id = harper(); if (!id) return
      d.proposals.unshift({ id: uid('pp'), employeeId: id, current: 29.1, proposed: 30.2, reason: 'Strong first review, covers at short notice', status: 'Submitted', effective: day(14) })
    }, { action: 'Pay proposal submitted', target: harper() }),
  },
]

export default function Tour() {
  const s = useS()
  const setRole = useStore((x) => x.setRole)
  const doneIds = new Set(s.journey)
  const hired = !!harper()
  return (
    <>
      <PageHead title="Guided demo" sub="Follow one employee through a signed offer, an expiring credential, a shift change, a payroll correction and a salary review. Each step shows who acts, what needs approval and whether anything is typed twice." />
      <Callout className="mb-5">Each step sets up the scenario for you. Then open the screen as the right role and finish the action yourself. Use Demo settings to reset everything.</Callout>
      <div className="space-y-3 mb-6">
        {STEPS.map((st, i) => {
          const done = doneIds.has(st.id)
          const blocked = i > 0 && !hired
          return (
            <Card key={st.id}>
              <div className="flex flex-wrap items-start gap-4">
                {done ? <CheckCircle2 className="text-emerald-600 mt-0.5" /> : <Circle className="text-slate-300 mt-0.5" />}
                <div className="flex-1 min-w-[260px]">
                  <div className="flex items-center gap-2"><b className="text-[15px]">{i + 1}. {st.title}</b><Badge tone={3}>{ROLE_LABEL[st.role]}</Badge></div>
                  <p className="text-[13.5px] text-muted mt-1">{st.story}</p>
                </div>
                <div className="flex gap-2">
                  <Btn disabled={blocked || done} onClick={() => { st.run(); update((d) => { if (!d.journey.includes(st.id)) d.journey.push(st.id) }, undefined, 'Scenario ready. Open the screen to continue.') }}><Wand2 size={15} /> {done ? 'Set up' : 'Set up scenario'}</Btn>
                  <Btn kind="primary" disabled={blocked} onClick={() => { setRole(st.role); go(st.page) }}>Open as {ROLE_LABEL[st.role].toLowerCase()} <ArrowRight size={15} /></Btn>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
      <Card title="Comparison record" pad={false}>
        <Table head={['Step', 'Product area', 'Approval required', 'Manual re-entry']} rows={STEPS.map((st, i) => [`${i + 1}. ${st.title}`, st.product, st.approval, st.reentry])} />
      </Card>
    </>
  )
}
