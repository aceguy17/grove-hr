import { useState } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, Copy, Download, Plus, Send, ShieldAlert, Thermometer, Settings2 } from 'lucide-react'
import { active, eligibility, emp, loc, posOf, shiftCost, shiftHours, type Issue } from '../domain'
import { addDays, day, downloadText, fmt, money, stamp, sum, toCsv, uid } from '../lib'
import { locations, PERSONAS, ROSTER_WEEK } from '../seed'
import { getS, notify, update, useS, useUi } from '../store'
import type { Rules, Shift } from '../types'
import { Avatar, Badge, Bar, Btn, Callout, Card, closeModal, cx, Empty, Field, Grid, IconBtn, openModal, PageHead, Select, Table, Who } from '../ui'
import { requestLeave } from '../actions'

const BUDGET: Record<string, number> = { 'loc-par': 9000, 'loc-cha': 6000, 'loc-gee': 11000, 'loc-syd': 3000 }

export default function Roster() {
  const { role } = useUi()
  return role === 'employee' ? <MyShifts /> : <Planner />
}

function Planner() {
  const s = useS()
  const { role } = useUi()
  const me = emp(s, PERSONAS[role])!
  const [site, setSite] = useState(role === 'manager' ? posOf(s, me).locationId : 'loc-par')
  const [week, setWeek] = useState(0)
  const ws = addDays(ROSTER_WEEK(), week * 7)
  const dates = Array.from({ length: 7 }, (_, i) => addDays(ws, i))
  const shifts = s.shifts.filter((x) => x.locationId === site && dates.includes(x.date))
  const staff = active(s).filter((e) => posOf(s, e).locationId === site || shifts.some((x) => x.employeeId === e.id))
  const cost = sum(shifts.map((x) => shiftCost(s, x, emp(s, x.employeeId)).total))
  const budget = BUDGET[site] ?? 5000
  const unpublished = shifts.filter((x) => !x.published).length
  const open = shifts.filter((x) => !x.employeeId)
  const cell = (empId: string | undefined, d: string) => shifts.filter((x) => x.date === d && x.employeeId === empId)
  const dropProps = (date: string, employeeId?: string) => ({
    onDragOver: (ev: React.DragEvent) => { if (ev.dataTransfer.types.includes('text/shift')) { ev.preventDefault(); ev.currentTarget.classList.add('bg-brand-50') } },
    onDragLeave: (ev: React.DragEvent) => ev.currentTarget.classList.remove('bg-brand-50'),
    onDrop: (ev: React.DragEvent) => {
      ev.preventDefault(); ev.currentTarget.classList.remove('bg-brand-50')
      const id = ev.dataTransfer.getData('text/shift'); const sh = s.shifts.find((x) => x.id === id)
      if (!sh || (sh.date === date && sh.employeeId === employeeId)) return
      const who = emp(s, employeeId)
      const issues = who ? eligibility(s, who, { ...sh, date }) : []
      const block = issues.find((i) => i.level === 'block')
      if (block) return notify(`Can’t move: ${block.text}`)
      update((d) => { const x = d.shifts.find((y) => y.id === id)!; x.date = date; x.employeeId = employeeId; x.published = false }, { action: 'Moved shift', target: who?.name ?? 'Open shifts', detail: `${fmt(sh.date)} → ${fmt(date)}` }, `Shift moved${who ? ` to ${who.name}` : ' to open shifts'}${issues.length ? ` (${issues.length} warning${issues.length > 1 ? 's' : ''})` : ''}`)
    },
  })
  return (
    <>
      <PageHead title="Roster" sub="Costs and rule checks update as you build. Overtime, weekend and evening penalties and casual loading are included in each estimate.">
        {role === 'hr' && <Btn onClick={() => openModal('Roster rules', <RulesForm />)}><Settings2 size={15} /> Rules</Btn>}
        <Btn onClick={() => { const prev = s.shifts.filter((x) => x.locationId === site && x.date >= addDays(ws, -7) && x.date < ws); if (!prev.length) return notify('Last week has no shifts to copy.'); update((d) => { prev.forEach((x) => { const date = addDays(x.date, 7); if (!d.shifts.some((y) => y.locationId === site && y.date === date && y.employeeId === x.employeeId && y.start === x.start)) d.shifts.push({ ...x, id: uid('sh'), date, published: false }) }) }, { action: 'Copied last week’s roster', target: loc(site)?.name, detail: `${prev.length} shifts` }, `Copied ${prev.length} shifts from last week as drafts`) }}><Copy size={15} /> Copy last week</Btn>
        <Btn onClick={() => downloadText(`roster-${site}-${ws}.csv`, toCsv([['Date', 'Start', 'End', 'Break', 'Employee', 'Site', 'Published', 'Est. cost'], ...shifts.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).map((x) => [x.date, x.start, x.end, x.breakMins, emp(s, x.employeeId)?.name ?? 'OPEN', loc(x.locationId)?.name, x.published ? 'Yes' : 'No', shiftCost(s, x, emp(s, x.employeeId)).total.toFixed(2)])]), 'text/csv')}><Download size={15} /> Export CSV</Btn>
        <Btn kind="primary" disabled={!unpublished} onClick={() => update((d) => { d.shifts.forEach((x) => { if (x.locationId === site && dates.includes(x.date)) x.published = true }); d.notices.unshift({ id: uid('no'), at: stamp(), to: 'employee', text: 'Your roster for the week has been published.', page: 'roster' }) }, { action: 'Published roster', target: loc(site)?.name }, 'Roster published. Staff were notified.')}><Send size={15} /> Publish{unpublished ? ` (${unpublished})` : ''}</Btn>
      </PageHead>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="w-52"><Select value={site} onChange={setSite} options={(role === 'manager' ? locations.filter((l) => l.id === site) : locations).map((l) => [l.id, l.name])} /></div>
        <div className="flex items-center gap-1">
          <IconBtn label="Previous week" onClick={() => setWeek(week - 1)}><ChevronLeft size={18} /></IconBtn>
          <span className="font-semibold text-[13.5px] w-40 text-center">{fmt(dates[0])} – {fmt(dates[6])}</span>
          <IconBtn label="Next week" onClick={() => setWeek(week + 1)}><ChevronRight size={18} /></IconBtn>
        </div>
        <div className="flex-1 min-w-[240px] max-w-md">
          <div className="flex justify-between text-[12.5px] mb-1"><span>Estimated labour cost <b>{money(cost)}</b></span><span className="text-muted">Budget {money(budget)}</span></div>
          <Bar value={(cost / budget) * 100} tone={cost > budget ? 'bg-rose-500' : cost > budget * 0.9 ? 'bg-amber-400' : 'bg-emerald-500'} />
        </div>
      </div>
      {open.length > 0 && <Callout tone="warn" className="mb-3">{open.length} open shift{open.length > 1 ? 's' : ''} this week. Select one to compare replacements.</Callout>}
      <Card pad={false}>
        <div className="scroll-x">
          <table className="min-w-[1080px]">
            <thead><tr><th className="w-52">Employee</th>{dates.map((d) => <th key={d} className={cx(d === day(0) && '!text-brand-700')}>{fmt(d, { weekday: 'short', day: 'numeric' })}</th>)}<th>Hours</th></tr></thead>
            <tbody>
              <tr className="bg-amber-50/40">
                <td><b>Open shifts</b></td>
                {dates.map((d) => <td key={d} className="align-top" {...dropProps(d)}>{cell(undefined, d).map((x) => <Chip key={x.id} sh={x} />)}<AddCell site={site} date={d} /></td>)}
                <td />
              </tr>
              {staff.map((e) => (
                <tr key={e.id}>
                  <td><Who id={e.id} sub={`${e.type} · ${e.contracted}h`} size={30} /></td>
                  {dates.map((d) => <td key={d} className="align-top" {...dropProps(d, e.id)}>{cell(e.id, d).map((x) => <Chip key={x.id} sh={x} />)}<AddCell site={site} date={d} employeeId={e.id} /></td>)}
                  <td className="text-[12.5px]">{sum(shifts.filter((x) => x.employeeId === e.id).map(shiftHours)).toFixed(1)}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

function Chip({ sh }: { sh: Shift }) {
  const s = useS()
  const e = emp(s, sh.employeeId)
  const issues = e ? eligibility(s, e, sh) : []
  const c = shiftCost(s, sh, e)
  const block = issues.some((i) => i.level === 'block')
  return (
    <button type="button" draggable data-shift={sh.id} onDragStart={(ev) => { ev.dataTransfer.setData('text/shift', sh.id); ev.dataTransfer.effectAllowed = 'move' }} onClick={() => openModal(e ? 'Edit shift' : 'Fill open shift', <ShiftEditor sh={sh} />, true)}
      className={cx('w-full mb-1 rounded-lg px-2 py-1.5 text-left text-[12px] border', !e ? 'bg-amber-50 border-amber-200' : block ? 'bg-rose-50 border-rose-200' : issues.length ? 'bg-amber-50/60 border-amber-100' : 'bg-brand-50 border-brand-100', !sh.published && 'border-dashed')}>
      <div className="font-semibold flex items-center gap-1 whitespace-nowrap">{sh.start}–{sh.end}{issues.length > 0 && <AlertTriangle size={12} className={block ? 'text-rose-600' : 'text-amber-600'} />}</div>
      <div className="text-muted">{e ? money(c.total) : sh.needs ? `Needs ${sh.needs}` : 'Unfilled'}</div>
      {sh.note && <div className="text-[11px] text-amber-800 truncate">{sh.note}</div>}
    </button>
  )
}

function AddCell({ site, date, employeeId }: { site: string; date: string; employeeId?: string }) {
  return (
    <button type="button" aria-label="Add shift" onClick={() => openModal('Add shift', <ShiftEditor sh={{ id: '', date, start: '09:00', end: '17:00', breakMins: 30, locationId: site, employeeId, published: false, needs: site === 'loc-gee' ? 'Forklift Licence' : 'RSA' }} />, true)}
      className="w-full rounded-lg border border-dashed border-transparent hover:border-brand-200 text-brand-500 opacity-0 hover:opacity-100 focus:opacity-100 py-1 flex justify-center"><Plus size={14} /></button>
  )
}

function Issues({ list }: { list: Issue[] }) {
  if (!list.length) return <p className="text-[13px] text-emerald-700">✓ No rule issues.</p>
  return <ul className="space-y-1">{list.map((i) => <li key={i.text} className={cx('text-[13px] flex gap-1.5', i.level === 'block' ? 'text-rose-700' : 'text-amber-800')}>{i.level === 'block' ? <ShieldAlert size={14} className="mt-0.5" /> : <AlertTriangle size={14} className="mt-0.5" />}{i.text} {i.level === 'block' ? '(blocks)' : '(warning)'}</li>)}</ul>
}

function ShiftEditor({ sh }: { sh: Shift }) {
  const s = useS()
  const [x, setX] = useState<Shift>(sh)
  const [override, setOverride] = useState('')
  const e = emp(s, x.employeeId)
  const issues = e ? eligibility(s, e, x) : []
  const cost = shiftCost(s, x, e)
  const block = issues.some((i) => i.level === 'block')
  const warn = issues.some((i) => i.level === 'warn')
  const candidates = active(s)
    .filter((c) => posOf(s, c).locationId === x.locationId || c.id === x.employeeId)
    .map((c) => ({ c, issues: eligibility(s, c, { ...x }), cost: shiftCost(s, x, c) }))
    .sort((a, b) => Number(a.issues.some((i) => i.level === 'block')) - Number(b.issues.some((i) => i.level === 'block')) || a.issues.length - b.issues.length || a.cost.total - b.cost.total)
  const save = () => {
    update((d) => {
      const next = { ...x, published: false, note: x.employeeId ? undefined : x.note }
      if (sh.id) Object.assign(d.shifts.find((y) => y.id === sh.id)!, next)
      else d.shifts.push({ ...next, id: uid('sh') })
    }, { action: sh.id ? 'Edited shift' : 'Added shift', target: e?.name ?? 'Open shift', detail: warn ? `Override: ${override}` : undefined }, 'Shift saved as a draft. Publish to notify staff.')
    closeModal()
  }
  return (
    <div className="grid md:grid-cols-[1fr_1fr] gap-5">
      <div className="space-y-3">
        <Grid cols={2}>
          <Field label="Date"><input type="date" value={x.date} onChange={(v) => setX({ ...x, date: v.target.value })} /></Field>
          <Field label="Requires"><Select value={x.needs ?? ''} onChange={(v) => setX({ ...x, needs: v || undefined })} options={[['', 'No credential'], 'RSA', 'First Aid', 'Forklift Licence', 'Incident Management']} /></Field>
          <Field label="Start"><input type="time" value={x.start} onChange={(v) => setX({ ...x, start: v.target.value })} /></Field>
          <Field label="Finish"><input type="time" value={x.end} onChange={(v) => setX({ ...x, end: v.target.value })} /></Field>
          <Field label="Unpaid break (min)"><input type="number" min="0" max="120" value={x.breakMins} onChange={(v) => setX({ ...x, breakMins: Number(v.target.value) })} /></Field>
          <Field label="Employee"><Select value={x.employeeId ?? ''} onChange={(v) => setX({ ...x, employeeId: v || undefined })} options={[['', 'Leave open'], ...candidates.map(({ c }) => [c.id, c.name] as [string, string])]} /></Field>
        </Grid>
        <div className="rounded-xl bg-slate-50 p-3 text-[13px]">
          <div className="flex justify-between"><span>Base ({shiftHours(x).toFixed(2)}h)</span><b>{money(cost.base, 2)}</b></div>
          {cost.penalty > 0 && <div className="flex justify-between"><span>Penalties</span><b>{money(cost.penalty, 2)}</b></div>}
          {cost.casual > 0 && <div className="flex justify-between"><span>Casual loading</span><b>{money(cost.casual, 2)}</b></div>}
          {cost.overtime > 0 && <div className="flex justify-between text-amber-800"><span>Overtime</span><b>{money(cost.overtime, 2)}</b></div>}
          <div className="flex justify-between border-t border-line mt-2 pt-2"><span>Estimated cost</span><b>{money(cost.total, 2)}</b></div>
          {cost.notes.length > 0 && <p className="text-muted text-[12px] mt-1">{cost.notes.join(' · ')}</p>}
        </div>
        <Issues list={issues} />
        {warn && !block && <Field label="Reason for overriding warnings"><input value={override} onChange={(v) => setOverride(v.target.value)} placeholder="Recorded in the audit log" /></Field>}
        <div className="flex flex-wrap justify-end gap-2 pt-2">
          {sh.id && e && <Btn onClick={() => {
            requestLeave(e.id, 'Personal leave', x.date, 1, 'Called in sick', true)
            setX({ ...x, employeeId: undefined })
          }}><Thermometer size={15} /> Called in sick</Btn>}
          {sh.id && <Btn kind="danger" onClick={() => { update((d) => { d.shifts = d.shifts.filter((y) => y.id !== sh.id) }, { action: 'Deleted shift' }, 'Shift removed'); closeModal() }}>Delete</Btn>}
          <Btn kind="primary" disabled={block || (warn && !block && override.length < 3)} onClick={save}>Save</Btn>
        </div>
      </div>
      <div>
        <h3 className="mb-2">Compare people for this shift</h3>
        <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
          {candidates.map(({ c, issues: iss, cost: k }) => {
            const blocked = iss.some((i) => i.level === 'block')
            return (
              <button key={c.id} type="button" onClick={() => setX({ ...x, employeeId: c.id })} className={cx('w-full text-left rounded-xl border p-2.5', x.employeeId === c.id ? 'border-brand-500 bg-brand-50' : 'border-line hover:border-brand-200', blocked && 'opacity-60')}>
                <div className="flex items-center gap-2"><Avatar e={c} size={26} /><b className="text-[13px] flex-1">{c.name}</b><span className="text-[12.5px] font-semibold">{money(k.total)}</span></div>
                <div className="mt-1 text-[11.5px]">{iss.length ? iss.map((i) => <span key={i.text} className={cx('block', i.level === 'block' ? 'text-rose-700' : 'text-amber-800')}>{i.text}</span>) : <span className="text-emerald-700">Eligible, no warnings</span>}</div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function RulesForm() {
  const s = useS()
  const r = s.rules
  const set = (patch: Partial<Rules>) => update((d) => { Object.assign(d.rules, patch) }, { action: 'Changed roster rules', detail: JSON.stringify(patch) })
  const Mode = ({ k }: { k: 'minRestMode' | 'maxShiftMode' | 'credentialMode' }) => <Select value={r[k]} onChange={(v) => set({ [k]: v } as Partial<Rules>)} options={[['warn', 'Warn the planner'], ['block', 'Prevent the assignment']]} />
  return (
    <div className="space-y-3">
      <Grid cols={2}>
        <Field label="Minimum rest between shifts (h)"><input type="number" value={r.minRest} onChange={(e) => set({ minRest: Number(e.target.value) })} /></Field>
        <Field label="When rest is short"><Mode k="minRestMode" /></Field>
        <Field label="Maximum shift length (h)"><input type="number" value={r.maxShift} onChange={(e) => set({ maxShift: Number(e.target.value) })} /></Field>
        <Field label="When a shift is too long"><Mode k="maxShiftMode" /></Field>
        <Field label="Missing credential"><Mode k="credentialMode" /></Field>
        <Field label="Saturday multiplier"><input type="number" step="0.05" value={r.saturday} onChange={(e) => set({ saturday: Number(e.target.value) })} /></Field>
        <Field label="Sunday multiplier"><input type="number" step="0.05" value={r.sunday} onChange={(e) => set({ sunday: Number(e.target.value) })} /></Field>
        <Field label="Evening loading after 7pm"><input type="number" step="0.05" value={r.evening} onChange={(e) => set({ evening: Number(e.target.value) })} /></Field>
      </Grid>
      <Callout>These are illustrative rules, not an award interpretation. Each change is recorded in the audit log so previous calculations can be explained.</Callout>
      <div className="flex justify-end"><Btn kind="primary" onClick={closeModal}>Done</Btn></div>
    </div>
  )
}

function MyShifts() {
  const s = useS()
  const me = emp(s, PERSONAS.employee)!
  const mine = s.shifts.filter((x) => x.employeeId === me.id && x.date >= addDays(day(0), -1)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const open = s.shifts.filter((x) => !x.employeeId && x.date >= day(0) && x.locationId === posOf(s, me).locationId)
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return (
    <>
      <PageHead title="My shifts" sub={`${loc(posOf(s, me).locationId)?.name}. Swaps and open shifts go to your manager, who sees the cost and rule checks before approving.`} />
      <Grid cols={2}>
        <Card title="Upcoming">
          <Table head={['Date', 'Time', 'Hours', '']} rows={mine.map((x) => [fmt(x.date, { weekday: 'short', day: 'numeric', month: 'short' }), `${x.start}–${x.end}`, shiftHours(x).toFixed(1), x.note?.startsWith('Swap') ? <Badge tone={1}>Swap requested</Badge> : <Btn kind="link" onClick={() => update((d) => { const y = d.shifts.find((z) => z.id === x.id)!; y.note = 'Swap requested by ' + me.name; d.notices.unshift({ id: uid('no'), at: stamp(), to: 'manager', text: `${me.name} asked to swap their ${fmt(x.date)} shift.`, page: 'roster' }) }, { action: 'Requested shift swap', target: x.id }, 'Swap request sent to your manager')}>Request swap</Btn>])} empty="No upcoming shifts." />
        </Card>
        <div className="space-y-4">
          <Card title="Open shifts you can pick up">
            {open.length ? open.map((x) => {
              const iss = eligibility(getS(), me, x)
              const blocked = iss.some((i) => i.level === 'block')
              return (
                <div key={x.id} className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0 text-[13.5px]">
                  <div><b>{fmt(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}</b> · {x.start}–{x.end}{iss.length > 0 && <div className="text-[11.5px] text-amber-800">{iss.map((i) => i.text).join(' ')}</div>}</div>
                  <Btn kind="primary" disabled={blocked} onClick={() => update((d) => { const y = d.shifts.find((z) => z.id === x.id)!; y.employeeId = me.id; y.note = 'Claimed, awaiting manager review'; y.published = false }, { action: 'Claimed open shift', target: x.id }, 'Shift claimed. Your manager will confirm.')}>Pick up</Btn>
                </div>
              )
            }) : <Empty>No open shifts at your venue.</Empty>}
          </Card>
          <Card title="My availability">
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d, i) => (
                <label key={d} className={cx('rounded-lg border px-3 py-1.5 text-[13px] font-semibold flex items-center gap-2', me.availability.includes(i) ? 'border-brand-300 bg-brand-50 text-brand-700' : 'border-line text-muted')}>
                  <input type="checkbox" checked={me.availability.includes(i)} onChange={() => update((dd) => { const x = emp(dd, me.id)!; x.availability = x.availability.includes(i) ? x.availability.filter((y) => y !== i) : [...x.availability, i].sort() }, { action: 'Updated availability' }, 'Availability updated')} /> {d}
                </label>
              ))}
            </div>
            <p className="text-[12px] text-muted mt-2">Clock in on your phone at the venue (location check) or at the kiosk. If neither works, ask your manager to record your time.</p>
          </Card>
        </div>
      </Grid>
    </>
  )
}

