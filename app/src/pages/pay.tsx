import { useState } from 'react'
import { Download, Plus, Send, Sparkles } from 'lucide-react'
import { pushToPayroll } from '../actions'
import { active, annual, emp, grade, pos, posOf, teamOf } from '../domain'
import { day, downloadText, fmtLong, money, pct, stamp, sum, uid } from '../lib'
import { PERSONAS, type State } from '../seed'
import { update, useS, useUi } from '../store'
import type { Benchmark, Proposal } from '../types'
import { AiTag, Badge, Btn, Callout, Card, closeModal, cx, Field, Form, Grid, HBars, openModal, PageHead, Select, Stat, Status, Table, Tabs, Who } from '../ui'

export default function Remuneration() {
  const { role } = useUi()
  const tabs = role === 'hr' ? (['Review cycle', 'Benchmarks', 'Pay equity'] as const) : (['Review cycle'] as const)
  const [tab, setTab] = useState<(typeof tabs)[number]>('Review cycle')
  return (
    <>
      <PageHead title="Pay reviews" sub="Three separate decisions: what the market pays for a role, what the organisation approves, and what payroll applies from an effective date." />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'Review cycle' && <Cycle />}
      {tab === 'Benchmarks' && <Benchmarks />}
      {tab === 'Pay equity' && <Equity />}
    </>
  )
}

const fmtPay = (n: number) => money(n, n < 500 ? 2 : 0)
const toAnnual = (n: number) => (n < 500 ? n * 1976 : n)

/** Green within policy, amber over budget guideline, red outside the band or above 8%. */
function policy(s: State, p: Proposal) {
  const e = emp(s, p.employeeId)!
  const g = grade(posOf(s, e).gradeId)!
  const inc = p.proposed / p.current - 1
  if (toAnnual(p.proposed) > g.max) return { tone: 4, text: 'Above band maximum' }
  if (inc > 0.08) return { tone: 4, text: 'Above 8% policy cap' }
  if (inc > s.budgetPct / 100) return { tone: 1, text: 'Above budget guideline' }
  return { tone: 2, text: 'Within policy' }
}

function Cycle() {
  const s = useS()
  const { role } = useUi()
  const scope = role === 'hr' ? active(s) : teamOf(s, PERSONAS.manager)
  const ids = new Set(scope.map((e) => e.id))
  const props = s.proposals.filter((p) => ids.has(p.employeeId))
  const payroll = sum(scope.map(annual))
  const budget = payroll * (s.budgetPct / 100)
  const used = sum(props.filter((p) => p.status !== 'Declined').map((p) => toAnnual(p.proposed) - toAnnual(p.current)))
  const [scenario, setScenario] = useState(3)
  const scenarioCost = sum(scope.filter((e) => (s.reviews.find((r) => r.employeeId === e.id)?.manager ?? 3) >= 3).map((e) => annual(e) * scenario / 100))
  const decide = (id: string, status: Proposal['status']) => update((d) => { d.proposals.find((p) => p.id === id)!.status = status }, { action: `${status} pay proposal`, target: id }, `Proposal ${status.toLowerCase()}`)
  const sendToPayroll = () => update((d) => {
    d.proposals.filter((p) => p.status === 'Approved' && ids.has(p.employeeId)).forEach((p) => {
      const e = emp(d, p.employeeId)!
      pushToPayroll(d, e, 'rate', String(p.current), `${p.proposed} from ${p.effective}`)
      e.rate = p.proposed
      p.status = 'Sent to payroll'
    })
  }, { action: 'Sent approved pay changes to payroll' }, 'Approved changes sent to payroll with their effective dates')
  const letters = () => {
    const done = s.proposals.filter((p) => ['Approved', 'Sent to payroll'].includes(p.status))
    downloadText('pay-review-letters.txt', done.map((p) => { const e = emp(s, p.employeeId)!; return `Dear ${e.name.split(' ')[0]},\n\nFollowing this year’s review, your pay will change from ${fmtPay(p.current)} to ${fmtPay(p.proposed)} with effect from ${fmtLong(p.effective)}.\n\nThank you for your contribution.\nPeople & Culture, Grove\n` }).join('\n---\n\n'))
    update((d) => { d.proposals.forEach((p) => { if (['Approved', 'Sent to payroll'].includes(p.status)) p.letter = true }) }, { action: 'Generated pay letters', detail: `${done.length} letters` }, `${done.length} letters generated and stored`)
  }
  return (
    <>
      <Grid cols={4} className="mb-4">
        <Stat label="Annual payroll in scope" value={money(payroll)} />
        <Stat label={`Budget (${s.budgetPct}%)`} value={money(budget)} tone={3} />
        <Stat label="Proposed increases" value={money(used)} tone={used > budget ? 4 : 2} sub={pct(used / payroll, 1) + ' of payroll'} />
        <Stat label="Scenario: increase for ‘meets’ and above" value={money(scenarioCost)} sub={<span className="flex items-center gap-2"><input type="range" min="0" max="8" step="0.5" value={scenario} onChange={(e) => setScenario(Number(e.target.value))} /> {scenario}%</span>} tone={0} />
      </Grid>
      <div className="flex flex-wrap gap-2 mb-3">
        {role === 'manager' && <Btn kind="primary" onClick={() => openModal('Propose a pay change', <ProposalForm />)}><Plus size={15} /> Propose change</Btn>}
        {role === 'hr' && <Btn onClick={letters}><Download size={15} /> Generate letters</Btn>}
        {role === 'hr' && <Btn kind="primary" disabled={!props.some((p) => p.status === 'Approved')} onClick={sendToPayroll}><Send size={15} /> Send approved to payroll</Btn>}
      </div>
      <Card pad={false}>
        <Table head={['Employee', 'Rating', 'Current', 'Proposed', 'Increase', 'Band position', 'Policy', 'Status', '']} rows={props.map((p) => {
          const e = emp(s, p.employeeId)!
          const g = grade(posOf(s, e).gradeId)!
          const pol = policy(s, p)
          const posInBand = (toAnnual(p.proposed) - g.min) / (g.max - g.min)
          const rv = s.reviews.find((r) => r.employeeId === e.id)
          return [<Who id={e.id} size={30} sub={<span className="block max-w-56 truncate">{p.reason}</span>} />, rv?.manager ?? '—', fmtPay(p.current), fmtPay(p.proposed), pct(p.proposed / p.current - 1, 1),
            <div className="w-28"><div className="relative h-2 rounded-full bg-slate-100"><span className={cx('absolute -top-1 w-2 h-4 rounded-sm', posInBand > 1 ? 'bg-rose-500' : 'bg-brand-600')} style={{ left: `${Math.min(100, Math.max(0, posInBand * 100))}%` }} /></div><span className="text-[11px] text-muted">{g.id} {pct(Math.max(0, posInBand))}</span></div>,
            <Badge tone={pol.tone}>{pol.text}</Badge>, <Status s={p.status} />,
            <span className="flex gap-1">
              {role === 'manager' && p.status === 'Draft' && <Btn kind="link" onClick={() => decide(p.id, 'Submitted')}>Submit</Btn>}
              {role === 'hr' && p.status === 'Submitted' && <><Btn kind="link" onClick={() => decide(p.id, 'Declined')}>Decline</Btn><Btn kind="link" onClick={() => decide(p.id, 'Approved')}>Approve</Btn></>}
              {p.letter && <Badge tone={3}>Letter</Badge>}
            </span>]
        })} empty="No proposals yet." />
      </Card>
      <p className="text-[12.5px] text-muted mt-3">Completed performance ratings appear beside each proposal. The pay cycle still has its own budget, policy and approval steps.</p>
    </>
  )
}

function ProposalForm() {
  const s = useS()
  const team = teamOf(s, PERSONAS.manager)
  const [id, setId] = useState(team[0].id)
  const e = emp(s, id)!
  const g = grade(posOf(s, e).gradeId)!
  return (
    <Form submit="Save draft" onSubmit={(a) => {
      update((d) => { d.proposals.unshift({ id: uid('pp'), employeeId: id, current: e.rate, proposed: Number(a.proposed), reason: a.reason, status: 'Draft', effective: a.effective }) }, { action: 'Drafted pay proposal', target: e.name }, 'Draft saved. Submit it when ready.')
      closeModal()
    }}>
      <Field label="Employee"><Select value={id} onChange={setId} options={team.map((x) => [x.id, x.name])} /></Field>
      <p className="text-[13px] text-muted">Current {fmtPay(e.rate)} · band {g.name} {money(g.min)}–{money(g.max)} · review rating {s.reviews.find((r) => r.employeeId === id)?.manager ?? 'not yet'}</p>
      <Grid cols={2}>
        <Field label="Proposed pay"><input name="proposed" type="number" step="0.01" defaultValue={(e.rate * 1.03).toFixed(e.rate < 500 ? 2 : 0)} /></Field>
        <Field label="Effective"><input name="effective" type="date" defaultValue={day(14)} /></Field>
      </Grid>
      <Field label="Reason"><input name="reason" required /></Field>
    </Form>
  )
}

function Benchmarks() {
  const s = useS()
  const [mode, setMode] = useState<'position' | 'proposed'>('position')
  const [pid, setPid] = useState('pos-ss-par')
  const [desc, setDesc] = useState('Supervises evening service at a busy venue, handles incidents and cash-up, trains new staff')
  const [result, setResult] = useState<Benchmark | undefined>(s.benchmarks.find((b) => b.positionId === pid))
  const ai = s.ai.enabled && s.ai.features.pay
  const run = () => {
    let b: Benchmark | undefined
    if (mode === 'position') b = s.benchmarks.find((x) => x.positionId === pid)
    else {
      const words = desc.toLowerCase()
      const best = s.benchmarks.map((x) => ({ x, hits: (pos(s, x.positionId)!.description + ' ' + pos(s, x.positionId)!.title).toLowerCase().split(/\W+/).filter((w) => w.length > 4 && words.includes(w)).length })).sort((a, b2) => b2.hits - a.hits)[0]
      b = { ...best.x, confidence: best.hits > 3 ? 'Medium' : 'Low', explanation: `Interpreted as close to “${pos(s, best.x.positionId)!.title}” (${best.hits} matching duty terms). ${best.hits > 3 ? 'Check location and seniority.' : 'Weak match. Check the duties and seek other evidence.'}` }
    }
    setResult(b)
    update((d) => { d.ai.log.unshift({ id: uid('ai'), at: stamp(), feature: 'Salary benchmark', user: 'Priya Shah', suggestion: b ? `${money(b.p25)}–${money(b.p75)} (${b.confidence})` : 'No match', accepted: true }) })
  }
  const p = pos(s, result?.positionId)
  const g = grade(p?.gradeId)
  const holders = active(s).filter((e) => e.positionId === result?.positionId)
  const lo = Math.min(result?.p25 ?? 0, g?.min ?? 0, ...holders.map(annual)) * 0.9, hi = Math.max(result?.p75 ?? 0, g?.max ?? 0, ...holders.map(annual)) * 1.05
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`
  if (!ai) return <Callout>Salary benchmarking uses AI and is switched off in Administration. Existing bands and pay review steps still work.</Callout>
  return (
    <Grid cols={2}>
      <Card title="Ask for a market range">
        <div className="flex gap-4 mb-3 text-[13.5px]">
          <label className="flex items-center gap-2 text-ink font-normal"><input type="radio" checked={mode === 'position'} onChange={() => setMode('position')} /> Current position</label>
          <label className="flex items-center gap-2 text-ink font-normal"><input type="radio" checked={mode === 'proposed'} onChange={() => setMode('proposed')} /> Proposed job description</label>
        </div>
        {mode === 'position' ? <Select value={pid} onChange={setPid} options={s.benchmarks.map((b) => [b.positionId, pos(s, b.positionId)!.title])} /> : <textarea rows={4} value={desc} onChange={(e) => setDesc(e.target.value)} />}
        <Btn kind="primary" className="mt-3" onClick={run}><Sparkles size={15} /> Estimate range</Btn>
        <p className="text-[12px] text-muted mt-3">Estimates combine duties, location and industry with anonymised offer data. Visible to HR only.</p>
      </Card>
      {result && p && g ? (
        <Card title={<span className="flex items-center gap-2">{p.title} <AiTag /></span>}>
          <div className="flex items-baseline gap-3"><span className="text-[26px] font-bold">{money(result.p25)} – {money(result.p75)}</span><Badge tone={result.confidence === 'High' ? 2 : result.confidence === 'Medium' ? 1 : 4}>{result.confidence} confidence</Badge></div>
          <p className="text-[13px] text-muted mt-1">Midpoint {money(result.p50)} · {result.explanation}</p>
          <div className="relative h-24 mt-6">
            <div className="absolute top-3 h-3 rounded-full bg-brand-100" style={{ left: x(result.p25), width: `calc(${x(result.p75)} - ${x(result.p25)})` }} title="Market range" />
            <div className="absolute top-2 h-5 w-0.5 bg-brand-700" style={{ left: x(result.p50) }} />
            <div className="absolute top-10 h-3 rounded-full bg-emerald-100 border border-emerald-300" style={{ left: x(g.min), width: `calc(${x(g.max)} - ${x(g.min)})` }} title="Internal band" />
            {holders.map((h) => <span key={h.id} title={`${h.name} ${money(annual(h))}`} className="absolute top-16 w-3 h-3 -ml-1.5 rounded-full bg-amber-500 border-2 border-white" style={{ left: x(annual(h)) }} />)}
          </div>
          <div className="flex gap-4 text-[12px] text-muted"><span><span className="inline-block w-3 h-2 bg-brand-100 mr-1" />Market</span><span><span className="inline-block w-3 h-2 bg-emerald-100 border border-emerald-300 mr-1" />Band {g.id}</span><span><span className="inline-block w-2 h-2 rounded-full bg-amber-500 mr-1" />Current employees</span></div>
        </Card>
      ) : <Card><p className="text-muted">Run an estimate to see the range.</p></Card>}
    </Grid>
  )
}

function Equity() {
  const s = useS()
  const act = active(s)
  const stats = (list: typeof act) => {
    const w = list.filter((e) => e.gender === 'F').map(annual), m = list.filter((e) => e.gender === 'M').map(annual)
    const mean = (a: number[]) => (a.length ? sum(a) / a.length : 0)
    const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0 }
    return { w: w.length, m: m.length, meanGap: mean(m) ? 1 - mean(w) / mean(m) : 0, medGap: med(m) ? 1 - med(w) / med(m) : 0 }
  }
  const all = stats(act)
  const grades = [...new Set(act.map((e) => posOf(s, e).gradeId))].sort()
  return (
    <>
      <Grid cols={3} className="mb-4">
        <Stat label="Mean gender pay gap" value={pct(all.meanGap, 1)} sub="Men’s average minus women’s, as % of men’s" tone={all.meanGap > 0.05 ? 4 : 2} />
        <Stat label="Median gender pay gap" value={pct(all.medGap, 1)} tone={all.medGap > 0.05 ? 4 : 2} />
        <Stat label="Workforce" value={`${all.w} women · ${all.m} men`} />
      </Grid>
      <Card title="Gap within each grade (like-for-like)">
        <HBars data={grades.map((g) => { const st = stats(act.filter((e) => posOf(s, e).gradeId === g)); return { label: g, value: Math.round(st.meanGap * 1000) / 10, note: `${st.w}W / ${st.m}M` } })} format={(n) => n + '%'} max={30} />
        <p className="text-[12.5px] text-muted mt-3">A gap can come from grade mix as well as pay within a grade. Check both before approving the cycle. Small groups can identify individuals, so restrict access.</p>
      </Card>
    </>
  )
}
