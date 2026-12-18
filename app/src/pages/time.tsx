import { useState } from 'react'
import { Camera, Check, History, MapPin, Pencil } from 'lucide-react'
import { emp, rosteredHours, teamOf, timesheetVariance, workedHours } from '../domain'
import { day, fmt, fmtStamp, stamp, uid } from '../lib'
import { PERSONAS } from '../seed'
import { getS, update, useS, useUi } from '../store'
import type { Timesheet } from '../types'
import { Badge, Btn, Callout, Card, closeModal, cx, Field, Form, Grid, openModal, PageHead, Stat, Status, Table, Tabs, Who } from '../ui'
import { LiveAttendance } from './hub'

export default function Timesheets() {
  const { role } = useUi()
  const [view, setView] = useState('Timesheets')
  if (role === 'employee') return <MyTime />
  return (
    <>
      <Tabs tabs={['Timesheets', 'Live attendance']} value={view} onChange={setView} />
      {view === 'Timesheets' ? <Sheets /> : <><PageHead title="Live attendance" sub="Who is clocked in right now, how they clocked in (kiosk, geofenced mobile, photo, web or biometric reader) and which project their time is going to." /><LiveAttendance /></>}
    </>
  )
}

function Sheets() {
  const s = useS()
  const { role } = useUi()
  const [onlyEx, setOnlyEx] = useState(false)
  const team = new Set(teamOf(s, PERSONAS.manager).map((e) => e.id))
  const all = s.timesheets.filter((t) => role !== 'manager' || team.has(t.employeeId)).sort((a, b) => b.date.localeCompare(a.date))
  const list = all.filter((t) => !onlyEx || Math.abs(timesheetVariance(t)) >= 0.25)
  const canApprove = role === 'manager' || role === 'hr'
  const approve = (ids: string[]) => update((d) => { d.timesheets.forEach((t) => { if (ids.includes(t.id) && t.status === 'Open') t.status = 'Approved' }) }, { action: `Approved ${ids.length} timesheet(s)` }, `${ids.length} timesheet${ids.length > 1 ? 's' : ''} approved for payroll`)
  const clean = all.filter((t) => t.status === 'Open' && Math.abs(timesheetVariance(t)) < 0.25)
  return (
    <>
      <PageHead title="Timesheets" sub="Compare rostered hours, clock records and approved time. Differences must be resolved, with a reason, before hours go to payroll.">
        {canApprove && <Btn kind="primary" disabled={!clean.length} onClick={() => approve(clean.map((t) => t.id))}><Check size={15} /> Approve {clean.length} matching roster</Btn>}
      </PageHead>
      <Grid cols={4} className="mb-4">
        <Stat label="Open" value={all.filter((t) => t.status === 'Open').length} tone={3} />
        <Stat label="Exceptions" value={all.filter((t) => t.status === 'Open' && Math.abs(timesheetVariance(t)) >= 0.25).length} tone={1} sub="Clocked differs from roster by 15+ min" />
        <Stat label="Approved for pay" value={all.filter((t) => t.status === 'Approved').length} tone={2} />
        <Stat label="Paid" value={all.filter((t) => t.status === 'Paid').length} tone={5} />
      </Grid>
      <label className="flex items-center gap-2 text-[13px] mb-3"><input type="checkbox" checked={onlyEx} onChange={(e) => setOnlyEx(e.target.checked)} /> Show exceptions only</label>
      <Card pad={false}>
        <Table head={['Employee', 'Date', 'Rostered', 'Clocked', 'Method', 'Variance', 'Status', '']} rows={list.map((t) => {
          const v = timesheetVariance(t)
          return [
            <Who id={t.employeeId} size={30} />, fmt(t.date, { weekday: 'short', day: 'numeric', month: 'short' }), t.rosterStart ? `${t.rosterStart}–${t.rosterEnd}` : <span className="text-muted">Not rostered</span>,
            <span>{t.start}–{t.end}{t.versions.length > 0 && <Badge tone={1} className="ml-1">edited</Badge>}</span>, t.method,
            <span className={cx('font-semibold', Math.abs(v) >= 0.25 ? 'text-amber-700' : 'text-muted')}>{v > 0 ? '+' : ''}{v.toFixed(2)}h</span>, <Status s={t.status} />,
            <span className="flex gap-1">
              {canApprove && t.status === 'Open' && <Btn kind="ghost" onClick={() => openModal('Adjust timesheet', <Adjust t={t} />)}><Pencil size={14} /></Btn>}
              {canApprove && t.status === 'Open' && <Btn kind="ghost" onClick={() => approve([t.id])}><Check size={14} /></Btn>}
              {t.versions.length > 0 && <Btn kind="ghost" onClick={() => openModal('Change history', <Versions t={t} />)}><History size={14} /></Btn>}
            </span>,
          ]
        })} />
      </Card>
    </>
  )
}

function Adjust({ t }: { t: Timesheet }) {
  const e = emp(getS(), t.employeeId)!
  return (
    <Form submit="Save adjustment" onSubmit={(a) => {
      if (a.reason.length < 5) return 'Give a reason. It is kept with the record so the employee’s questions can be answered later.'
      update((d) => {
        const x = d.timesheets.find((y) => y.id === t.id)!
        x.versions.push({ at: stamp(), by: 'Noah Martin', start: x.start, end: x.end, reason: a.reason })
        x.start = a.start; x.end = a.end
        if (a.approve === 'on') x.status = 'Approved'
      }, { action: 'Adjusted timesheet', target: e.name, detail: a.reason }, 'Timesheet adjusted. The original clock record is kept.')
      closeModal()
    }}>
      <p className="text-[13.5px]"><b>{e.name}</b> · {fmt(t.date)} · rostered {t.rosterStart ?? '—'}–{t.rosterEnd ?? '—'} ({rosteredHours(t).toFixed(2)}h) · clocked {t.start}–{t.end} ({workedHours(t).toFixed(2)}h)</p>
      <Grid cols={2}>
        <Field label="Approved start"><input type="time" name="start" defaultValue={t.start} /></Field>
        <Field label="Approved finish"><input type="time" name="end" defaultValue={t.end} /></Field>
      </Grid>
      <Field label="Reason"><input name="reason" placeholder="e.g. Stayed back to cover close, approved by manager" /></Field>
      <label className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name="approve" defaultChecked /> Approve for payroll</label>
    </Form>
  )
}

function Versions({ t }: { t: Timesheet }) {
  return (
    <div className="space-y-2 text-[13.5px]">
      {t.versions.map((v, i) => <div key={i} className="rounded-xl border border-line p-3"><b>{v.start}–{v.end}</b> replaced by {v.by} on {fmtStamp(v.at)}<p className="text-muted mt-1">Reason: {v.reason}</p></div>)}
      <div className="rounded-xl bg-brand-50 p-3">Current: <b>{t.start}–{t.end}</b> · <Status s={t.status} /></div>
    </div>
  )
}

function MyTime() {
  const s = useS()
  const me = emp(s, PERSONAS.employee)!
  const mine = s.timesheets.filter((t) => t.employeeId === me.id).sort((a, b) => b.date.localeCompare(a.date))
  const todayShift = s.shifts.find((x) => x.employeeId === me.id && x.date === day(0))
  const clockedIn = s.timesheets.find((t) => t.employeeId === me.id && t.date === day(0))
  const clock = (method: Timesheet['method']) => {
    const now = new Date(), hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    update((d) => {
      const x = d.timesheets.find((t) => t.employeeId === me.id && t.date === day(0))
      if (x) x.end = hm
      else d.timesheets.unshift({ id: uid('ts'), shiftId: todayShift?.id, employeeId: me.id, date: day(0), rosterStart: todayShift?.start, rosterEnd: todayShift?.end, start: hm, end: hm, breakMins: 0, method, status: 'Open', versions: [] })
    }, { action: clockedIn ? 'Clocked out' : 'Clocked in', detail: method }, clockedIn ? `Clocked out at ${hm}` : `Clocked in at ${hm} (${method === 'Geofence' ? 'inside venue boundary' : 'photo attached'})`)
  }
  return (
    <>
      <PageHead title="My time" sub="Clock in from your phone inside the venue boundary, or with a photo at the kiosk." />
      <Grid cols={2} className="mb-4">
        <Card title="Today">
          <p className="text-[13.5px] mb-3">{todayShift ? `Rostered ${todayShift.start}–${todayShift.end}` : 'You are not rostered today.'}</p>
          <div className="flex flex-wrap gap-2">
            <Btn kind="primary" onClick={() => clock('Geofence')}><MapPin size={15} /> {clockedIn ? 'Clock out' : 'Clock in'} (location)</Btn>
            <Btn onClick={() => clock('Photo')}><Camera size={15} /> {clockedIn ? 'Clock out' : 'Clock in'} with photo</Btn>
          </div>
          <Callout className="mt-3">Can’t use your phone? Your manager can record your hours manually. Manual entries are flagged for review.</Callout>
        </Card>
      </Grid>
      <Card pad={false}>
        <Table head={['Date', 'Rostered', 'Clocked', 'Method', 'Status']} rows={mine.map((t) => [fmt(t.date, { weekday: 'short', day: 'numeric', month: 'short' }), t.rosterStart ? `${t.rosterStart}–${t.rosterEnd}` : '—', `${t.start}–${t.end}`, t.method, <Status s={t.status} />])} />
      </Card>
    </>
  )
}
