import { useState } from 'react'
import { Plus, Sparkles, Send, FileSignature, UserCheck, Archive, X, ListChecks } from 'lucide-react'
import { loc, pos, score } from '../domain'
import { hireCandidate } from '../actions'
import { day, daysBetween, fmt, fmtLong, money, stamp, uid } from '../lib'
import { getS, go, update, useS, useUi } from '../store'
import type { State } from '../seed'
import type { Candidate, Stage } from '../types'
import { CareersPortal, Interviews } from './hub'
import { AiTag, Badge, Bar, Btn, Callout, Card, closeModal, Columns, Field, Form, Grid, HBars, openModal, PageHead, Select, Stat, Status, Table, Tabs } from '../ui'

const PIPE: Stage[] = ['Applied', 'Shortlisted', 'Interview', 'Checks', 'Offer', 'Hired']
const aiOn = (s: State, f: string) => s.ai.enabled && s.ai.features[f]

function logAi(d: State, feature: string, suggestion: string) {
  const id = uid('ai')
  d.ai.log.unshift({ id, at: stamp(), feature, user: 'Priya Shah', suggestion })
  return id
}

export default function Recruitment() {
  const s = useS()
  const [tab, setTab] = useState<'Pipeline' | 'Interviews' | 'Vacancies' | 'Careers portal' | 'Talent pools' | 'Reports'>('Pipeline')
  const open = s.vacancies.filter((v) => v.status === 'Open')
  const [vid, setVid] = useState(open[0]?.id ?? s.vacancies[0].id)
  const v = s.vacancies.find((x) => x.id === vid)!
  return (
    <>
      <PageHead title="Recruitment" sub="From advert to signed offer, with screening evidence and checks visible to the hiring team.">
        <Btn onClick={() => openModal('Add candidate', <AddCandidate vacancyId={vid} />)}><Plus size={15} /> Add candidate</Btn>
        <Btn kind="primary" onClick={() => openModal('New vacancy', <NewVacancy onDone={setVid} />, true)}><Plus size={15} /> New vacancy</Btn>
      </PageHead>
      <Tabs tabs={['Pipeline', 'Interviews', 'Vacancies', 'Careers portal', 'Talent pools', 'Reports'] as const} value={tab} onChange={setTab} />
      {tab === 'Interviews' && <Interviews />}
      {tab === 'Careers portal' && <CareersPortal />}
      {tab === 'Pipeline' && (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="w-80"><Select value={vid} onChange={setVid} options={s.vacancies.map((x) => [x.id, `${x.title} (${x.status})`])} /></div>
            <span className="text-muted text-[13px]">Open {daysBetween(v.opened, day(0))} days · {v.channels.join(', ')}</span>
            <Btn kind="ghost" onClick={() => openModal('Advert and screening criteria', <AdvertEditor vacancyId={v.id} />, true)}>Advert & criteria</Btn>
            {aiOn(s, 'recruitment') && <Btn kind="ghost" onClick={() => openModal('Interview guide', <InterviewGuide vacancyId={v.id} />, true)}><Sparkles size={15} /> Interview guide</Btn>}
          </div>
          <CriteriaCheck vacancyId={v.id} />
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-3 xl:grid-cols-6">
            {PIPE.map((st) => {
              const list = s.candidates.filter((c) => c.vacancyId === v.id && c.stage === st).sort((a, b) => score(s, b.id).value - score(s, a.id).value)
              return (
                <div key={st} className="rounded-2xl bg-slate-50 border border-line p-2.5 min-h-40">
                  <div className="flex justify-between px-1 mb-2 text-[12.5px] font-semibold text-muted"><span>{st}</span><span>{list.length}</span></div>
                  <div className="space-y-2">
                    {list.map((c) => {
                      const sc = score(s, c.id)
                      return (
                        <button key={c.id} type="button" onClick={() => openModal(c.name, <CandidateView id={c.id} />, true)} className="w-full text-left rounded-xl bg-white border border-line p-2.5 hover:border-brand-300 shadow-sm">
                          <div className="font-semibold text-[13.5px]">{c.name}</div>
                          <div className="text-[11.5px] text-muted">{c.source} · {fmt(c.applied)}</div>
                          <div className="flex items-center gap-2 mt-2"><Bar value={sc.value} className="flex-1" tone={sc.missingMandatory ? 'bg-amber-400' : 'bg-emerald-500'} /><span className="text-[11.5px] font-semibold">{sc.value}</span></div>
                          {sc.missingMandatory > 0 && <div className="text-[11px] text-amber-700 mt-1">Missing {sc.missingMandatory} mandatory</div>}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          <p className="text-[12.5px] text-muted mt-3">{s.candidates.filter((c) => c.vacancyId === v.id && c.stage === 'Rejected').length} rejected with recorded reasons · {s.candidates.filter((c) => c.vacancyId === v.id && c.stage === 'Pool').length} in talent pool</p>
        </>
      )}
      {tab === 'Vacancies' && (
        <Card pad={false}>
          <Table head={['Vacancy', 'Location', 'Opened', 'Applicants', 'Channels', 'Posting budget', 'Status', '']} rows={s.vacancies.map((x) => [
            <span className="flex items-center gap-2"><b>{x.title}</b>{x.advertAi && <AiTag />}</span>, loc(pos(s, x.positionId)?.locationId)?.name, fmt(x.opened), s.candidates.filter((c) => c.vacancyId === x.id).length, x.channels.join(', '), money(x.budget), <Status s={x.status} />,
            <Btn kind="link" onClick={() => update((d) => { const y = d.vacancies.find((z) => z.id === x.id)!; y.status = y.status === 'Open' ? 'Closed' : 'Open' }, { action: x.status === 'Open' ? 'Closed vacancy' : 'Reopened vacancy', target: x.title })}>{x.status === 'Open' ? 'Close' : 'Reopen'}</Btn>,
          ])} />
        </Card>
      )}
      {tab === 'Talent pools' && (
        <Card pad={false}>
          <Table head={['Candidate', 'Applied for', 'Strengths', 'Added', '']} rows={s.candidates.filter((c) => c.stage === 'Pool').map((c) => [
            <b>{c.name}</b>, s.vacancies.find((x) => x.id === c.vacancyId)?.title, c.meets.join(', '), fmt(c.applied),
            <Select value="" onChange={(target) => target && update((d) => { const y = d.candidates.find((z) => z.id === c.id)!; y.vacancyId = target; y.stage = 'Shortlisted' }, { action: 'Moved pool candidate to vacancy', target: c.name }, `${c.name} shortlisted`)} options={[['', 'Shortlist for…'], ...s.vacancies.filter((x) => x.status === 'Open').map((x) => [x.id, x.title] as [string, string])]} />,
          ])} empty="No one in the pool yet. Unsuccessful candidates can be kept here for future roles." />
        </Card>
      )}
      {tab === 'Reports' && <RecruitReports />}
    </>
  )
}

function CriteriaCheck({ vacancyId }: { vacancyId: string }) {
  const s = useS()
  const v = s.vacancies.find((x) => x.id === vacancyId)!
  const apps = s.candidates.filter((c) => c.vacancyId === v.id)
  const harsh = v.mandatory.map((m) => ({ m, fail: apps.filter((c) => !c.meets.includes(m)).length })).filter((x) => apps.length >= 3 && x.fail / apps.length >= 0.4)
  if (!harsh.length) return null
  return <Callout tone="warn" className="mb-4">Screening check: {harsh.map((h) => `${h.fail} of ${apps.length} applicants don’t meet “${h.m}”`).join('; ')}. If that should be preferred rather than mandatory, fix the advert first, because it lowers every affected score.</Callout>
}

function RecruitReports() {
  const s = useS()
  const [endAt, setEndAt] = useState<'acceptance' | 'start'>('acceptance')
  const sources = ['Job board', 'Careers site', 'Referral', 'Agency'] as const
  const hired = s.candidates.filter((c) => c.stage === 'Hired')
  const tth = hired.map((c) => daysBetween(c.applied, endAt === 'start' ? c.offer?.start ?? day(0) : c.offer?.sent ?? day(0)))
  const spend = s.vacancies.reduce((a, v) => a + v.budget, 0) + s.candidates.flatMap((c) => c.checks).filter((x) => x.status !== 'Not requested').reduce((a, x) => a + x.fee, 0)
  return (
    <>
      <Grid cols={4} className="mb-4">
        <Stat label="Applicants" value={s.candidates.length} />
        <Stat label="Hires" value={hired.length} tone={2} />
        <Stat label={`Avg time to hire (to ${endAt === 'start' ? 'first day' : 'offer acceptance'})`} value={tth.length ? Math.round(tth.reduce((a, b) => a + b, 0) / tth.length) + ' days' : '—'} tone={3} />
        <Stat label="Posting and check costs" value={money(spend)} tone={1} />
      </Grid>
      <div className="flex items-center gap-3 mb-4 text-[13px]"><span className="text-muted">Time to hire ends at</span>
        <Select value={endAt} onChange={(v) => setEndAt(v as 'acceptance' | 'start')} options={[['acceptance', 'Offer acceptance'], ['start', 'First day of work']]} />
      </div>
      <Grid cols={2}>
        <Card title="Applicants by source"><Columns data={sources.map((x) => ({ label: x, value: s.candidates.filter((c) => c.source === x).length }))} /></Card>
        <Card title="Progress past shortlisting, by source">
          <HBars data={sources.map((x) => {
            const all = s.candidates.filter((c) => c.source === x)
            const adv = all.filter((c) => ['Interview', 'Checks', 'Offer', 'Hired'].includes(c.stage)).length
            return { label: x, value: all.length ? Math.round((adv / all.length) * 100) : 0, note: `${adv} of ${all.length}` }
          })} format={(n) => n + '%'} max={100} />
          <p className="text-[12px] text-muted mt-3">Compare sources by quality as well as volume.</p>
        </Card>
      </Grid>
    </>
  )
}

function AddCandidate({ vacancyId }: { vacancyId: string }) {
  const s = getS()
  return (
    <Form submit="Add candidate" onSubmit={(a) => {
      const v = s.vacancies.find((x) => x.id === a.vacancyId)!
      const meets = [...v.mandatory, ...v.preferred].filter((m) => a['m:' + m] === 'on')
      update((d) => { d.candidates.unshift({ id: uid('c'), name: a.name, vacancyId: a.vacancyId, source: a.source as Candidate['source'], stage: 'Applied', applied: day(0), meets, experience: Number(a.experience), summary: a.summary || '—', checks: [{ type: 'Reference check', status: 'Not requested', fee: 39 }, { type: 'Work rights', status: 'Not requested', fee: 19 }, { type: 'Police check', status: 'Not requested', fee: 59 }] }) }, { action: 'Added candidate', target: a.name }, 'Candidate added')
      closeModal()
    }}>
      <Field label="Name"><input name="name" required /></Field>
      <Grid cols={2}>
        <Field label="Vacancy"><Select name="vacancyId" value={vacancyId} options={s.vacancies.map((v) => [v.id, v.title])} /></Field>
        <Field label="Source"><Select name="source" options={['Job board', 'Careers site', 'Referral', 'Agency']} /></Field>
        <Field label="Years of relevant experience"><input name="experience" type="number" min="0" max="40" defaultValue="1" /></Field>
      </Grid>
      <Field label="Criteria evidenced in the application">
        <div className="grid grid-cols-2 gap-1.5 mt-1">
          {(() => { const v = s.vacancies.find((x) => x.id === vacancyId)!; return [...v.mandatory, ...v.preferred].map((m) => <label key={m} className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name={'m:' + m} /> {m}</label>) })()}
        </div>
      </Field>
      <Field label="Summary"><input name="summary" /></Field>
    </Form>
  )
}

function draftAdvert(s: State, positionId: string, mandatory: string[], preferred: string[]) {
  const p = pos(s, positionId)!
  return `Join Grove as a ${p.title.split(' · ')[0]} at our ${loc(p.locationId)?.name}. ${p.description}\n\nYou’ll need: ${mandatory.join(', ')}.\nIt would be great if you also bring: ${preferred.join(', ')}.\n\nWe offer flexible rosters, paid training and a team that recognises good work.`
}

function NewVacancy({ onDone }: { onDone: (id: string) => void }) {
  const s = useS()
  const [pid, setPid] = useState('pos-va-par')
  const [mand, setMand] = useState('RSA, Weekend availability')
  const [pref, setPref] = useState('Barista experience')
  const [advert, setAdvert] = useState('')
  const [aiId, setAiId] = useState<string>()
  const ai = aiOn(s, 'recruitment')
  return (
    <div className="space-y-3">
      <Grid cols={2}>
        <Field label="Position"><Select value={pid} onChange={setPid} options={s.positions.map((p) => [p.id, p.title])} /></Field>
        <Field label="Channels"><input id="channels" defaultValue="Careers site, SEEK, Indeed" /></Field>
        <Field label="Mandatory criteria"><input value={mand} onChange={(e) => setMand(e.target.value)} /></Field>
        <Field label="Preferred criteria"><input value={pref} onChange={(e) => setPref(e.target.value)} /></Field>
      </Grid>
      <Field label="Advert">
        <textarea rows={7} value={advert} onChange={(e) => setAdvert(e.target.value)} placeholder="Write the advert, or draft it from the position description." />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        {ai ? <Btn onClick={() => {
          const text = draftAdvert(s, pid, mand.split(',').map((x) => x.trim()), pref.split(',').map((x) => x.trim()))
          let id = ''
          update((d) => { id = logAi(d, 'Advert draft', text) })
          setAiId(id); setAdvert(text)
        }}><Sparkles size={15} /> Draft from position description</Btn> : <span className="text-[12.5px] text-muted">AI drafting is switched off. Write the advert manually.</span>}
        {aiId && <AiTag />}
      </div>
      <Callout>Check that each mandatory criterion really is required. Posting fees for job boards depend on your own job board accounts.</Callout>
      <div className="flex justify-end gap-2">
        <Btn onClick={closeModal}>Cancel</Btn>
        <Btn kind="primary" disabled={!advert.trim()} onClick={() => {
          const id = uid('v')
          const p = pos(s, pid)!
          const channels = (document.getElementById('channels') as HTMLInputElement).value.split(',').map((x) => x.trim()).filter(Boolean)
          update((d) => {
            d.vacancies.unshift({ id, positionId: pid, title: p.title, status: 'Open', advert, advertAi: !!aiId, mandatory: mand.split(',').map((x) => x.trim()).filter(Boolean), preferred: pref.split(',').map((x) => x.trim()).filter(Boolean), channels, opened: day(0), budget: channels.length * 250 })
            const log = d.ai.log.find((x) => x.id === aiId)
            if (log) { log.final = advert; log.edited = log.suggestion !== advert; log.accepted = true }
          }, { action: 'Published vacancy', target: p.title }, 'Vacancy published')
          onDone(id); closeModal()
        }}><Send size={15} /> Publish</Btn>
      </div>
    </div>
  )
}

function AdvertEditor({ vacancyId }: { vacancyId: string }) {
  const s = useS()
  const v = s.vacancies.find((x) => x.id === vacancyId)!
  return (
    <Form submit="Save advert" onSubmit={(a) => {
      update((d) => { const y = d.vacancies.find((x) => x.id === v.id)!; y.advert = a.advert; y.mandatory = a.mandatory.split(',').map((x) => x.trim()).filter(Boolean); y.preferred = a.preferred.split(',').map((x) => x.trim()).filter(Boolean) }, { action: 'Edited advert and criteria', target: v.title }, 'Advert saved. Scores were recalculated.')
      closeModal()
    }}>
      {v.advertAi && <div><AiTag /> <span className="text-[12px] text-muted">This advert started as an AI draft. Compare the original in Administration → AI.</span></div>}
      <Field label="Advert"><textarea name="advert" rows={6} defaultValue={v.advert} /></Field>
      <Grid cols={2}>
        <Field label="Mandatory criteria" hint="Missing any of these caps a candidate’s score"><input name="mandatory" defaultValue={v.mandatory.join(', ')} /></Field>
        <Field label="Preferred criteria"><input name="preferred" defaultValue={v.preferred.join(', ')} /></Field>
      </Grid>
    </Form>
  )
}

function InterviewGuide({ vacancyId }: { vacancyId: string }) {
  const s = useS()
  const v = s.vacancies.find((x) => x.id === vacancyId)!
  const qs = [...v.mandatory.map((m) => `Tell us about a time you relied on your ${m.toLowerCase()} at work. What happened?`), ...v.preferred.map((m) => `How have you used ${m.toLowerCase()} in a previous role?`), 'Describe a busy shift where something went wrong. What did you do next?']
  return (
    <div className="space-y-3">
      <AiTag />
      <ol className="list-decimal pl-5 space-y-2 text-[13.5px]">{qs.map((q) => <li key={q}>{q}</li>)}</ol>
      <Callout>Generated from the advert criteria. The panel should edit the questions and record each candidate’s evidence against the same criteria.</Callout>
      <div className="flex justify-end"><Btn kind="primary" onClick={() => { update((d) => { logAi(d, 'Interview guide', qs.join(' | ')) }, { action: 'Generated interview guide', target: v.title }, 'Guide saved to the vacancy'); closeModal() }}>Save guide</Btn></div>
    </div>
  )
}

function CandidateView({ id }: { id: string }) {
  const s = useS()
  const { role } = useUi()
  const c = s.candidates.find((x) => x.id === id)
  if (!c) return null
  const v = s.vacancies.find((x) => x.id === c.vacancyId)!
  const sc = score(s, c.id)
  const set = (patch: Partial<Candidate>, action: string, toast?: string) => update((d) => { Object.assign(d.candidates.find((x) => x.id === id)!, patch) }, { action, target: c.name }, toast)
  const stageIdx = PIPE.indexOf(c.stage)
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Status s={c.stage} /> <Badge>{c.source}</Badge> <span className="text-muted text-[13px]">Applied {fmtLong(c.applied)} for {v.title}</span>
      </div>
      <p className="text-[13.5px]">{c.summary}</p>
      <div className="rounded-xl border border-line p-4">
        <div className="flex items-center justify-between mb-2"><h3>Screening score {sc.value}/100</h3>{aiOn(s, 'recruitment') ? <AiTag /> : <Badge>Rules-based</Badge>}</div>
        <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-[13px]">
          {sc.mand.map((m) => <div key={m.text} className={m.met ? 'text-emerald-800' : 'text-rose-700'}>{m.met ? '✓' : '✗'} {m.text} <span className="text-muted">(mandatory)</span></div>)}
          {sc.pref.map((m) => <div key={m.text} className={m.met ? 'text-emerald-800' : 'text-muted'}>{m.met ? '✓' : '○'} {m.text} <span className="text-muted">(preferred)</span></div>)}
          <div className="text-muted">{c.experience} years’ experience (+{sc.exp})</div>
        </div>
        <p className="text-[12px] text-muted mt-2">Reviewers decide. The score shows which evidence it used so the panel can check it.</p>
      </div>
      <div>
        <h3 className="mb-2">Checks</h3>
        <Table head={['Check', 'Fee', 'Status', '']} rows={c.checks.map((k, i) => [k.type, money(k.fee), <Status s={k.status} />,
          k.status === 'Not requested' ? <Btn kind="link" onClick={() => set({ checks: c.checks.map((x, j) => j === i ? { ...x, status: 'Candidate action' } : x) }, `Requested ${k.type.toLowerCase()}`, `Requested. The candidate completes their part from their dashboard. Fee ${money(k.fee)} applies on request.`)}>Request</Btn>
            : k.status === 'Candidate action' || k.status === 'Requested' ? <Btn kind="link" onClick={() => set({ checks: c.checks.map((x, j) => j === i ? { ...x, status: 'Complete' } : x) }, `Check completed: ${k.type}`)}>Simulate result</Btn> : null,
        ])} />
        <p className="text-[12px] text-muted mt-2">Checks run through the fictional partner “ClearCheck”. A complete result still needs a suitability decision.</p>
      </div>
      {(c.stage === 'Offer' || c.offer) && <OfferPanel c={c} />}
      {c.stage !== 'Hired' && c.stage !== 'Rejected' && (role === 'hr' || role === 'manager') && (
        <div className="flex flex-wrap gap-2 justify-end border-t border-line pt-4">
          <Btn kind="danger" onClick={() => openModal(`Reject ${c.name}`, <RejectForm id={c.id} />)}><X size={15} /> Reject</Btn>
          <Btn onClick={() => { set({ stage: 'Pool' }, 'Added to talent pool', 'Kept in talent pool'); closeModal() }}><Archive size={15} /> Keep in pool</Btn>
          {stageIdx >= 0 && stageIdx < 4 && <Btn kind="primary" onClick={() => set({ stage: PIPE[stageIdx + 1], ...(PIPE[stageIdx + 1] === 'Offer' && !c.offer ? { offer: { salary: v.positionId.includes('va') || v.positionId.includes('op') ? 29.1 : 105000, start: day(14), status: 'Draft' as const } } : {}) }, `Moved to ${PIPE[stageIdx + 1]}`, `Moved to ${PIPE[stageIdx + 1]}`)}><ListChecks size={15} /> Move to {PIPE[stageIdx + 1]}</Btn>}
        </div>
      )}
    </div>
  )
}

function RejectForm({ id }: { id: string }) {
  return (
    <Form submit="Reject and record reason" onSubmit={(a) => {
      if (a.reason.length < 8) return 'Record the panel’s reason so the decision can be explained later.'
      update((d) => { Object.assign(d.candidates.find((x) => x.id === id)!, { stage: 'Rejected', reason: a.reason }) }, { action: 'Rejected candidate', target: id, detail: a.reason }, 'Candidate rejected')
      closeModal()
    }}>
      <Field label="Reason"><textarea name="reason" rows={3} placeholder="e.g. Does not hold a current forklift licence (mandatory)" /></Field>
    </Form>
  )
}

function OfferPanel({ c }: { c: Candidate }) {
  const s = useS()
  const o = c.offer!
  const v = s.vacancies.find((x) => x.id === c.vacancyId)!
  const setOffer = (patch: Partial<NonNullable<Candidate['offer']>>, action: string, toast: string) => update((d) => { const x = d.candidates.find((y) => y.id === c.id)!; x.offer = { ...x.offer!, ...patch } }, { action, target: c.name }, toast)
  const hire = () => { hireCandidate(c.id); closeModal(); go('onboarding') }
  return (
    <div className="rounded-xl border border-line p-4 space-y-3">
      <div className="flex items-center justify-between"><h3>Offer</h3><Status s={o.status} /></div>
      {o.status === 'Draft' ? (
        <Grid cols={2}>
          <Field label={o.salary < 500 ? 'Hourly rate (AUD)' : 'Annual salary (AUD)'}><input type="number" step="0.01" defaultValue={o.salary} onBlur={(e) => setOffer({ salary: Number(e.target.value) }, 'Edited offer', 'Offer updated')} /></Field>
          <Field label="Start date"><input type="date" defaultValue={o.start} onBlur={(e) => setOffer({ start: e.target.value }, 'Edited offer', 'Offer updated')} /></Field>
        </Grid>
      ) : <p className="text-[13.5px]">{o.salary < 500 ? money(o.salary, 2) + ' per hour' : money(o.salary) + ' per year'} · starts {fmtLong(o.start)} · {ent(v)}</p>}
      <div className="flex gap-2 justify-end">
        {o.status === 'Draft' && <Btn kind="primary" onClick={() => setOffer({ status: 'Sent', sent: day(0) }, 'Sent offer for e-signature', 'Offer sent for electronic signature')}><Send size={15} /> Send for signature</Btn>}
        {o.status === 'Sent' && <><Btn kind="danger" onClick={() => setOffer({ status: 'Withdrawn' }, 'Withdrew offer', 'Offer withdrawn')}>Withdraw</Btn><Btn kind="primary" onClick={() => setOffer({ status: 'Signed' }, 'Offer signed by candidate', 'Offer signed')}><FileSignature size={15} /> Simulate signature</Btn></>}
        {o.status === 'Signed' && c.stage !== 'Hired' && <Btn kind="primary" onClick={hire}><UserCheck size={15} /> Hire and start onboarding</Btn>}
        {c.stage === 'Hired' && c.hiredId && <Btn onClick={() => { closeModal(); go('profile', c.hiredId) }}>Open employee record</Btn>}
      </div>
    </div>
  )
}

const ent = (v: { positionId: string }) => { const s = getS(); return loc(pos(s, v.positionId)?.locationId)?.name }
