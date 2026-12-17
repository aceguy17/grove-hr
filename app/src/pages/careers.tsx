import { useState } from 'react'
import { Plus, Sparkles, Check } from 'lucide-react'
import { active, emp, pos, posOf, teamOf } from '../domain'
import { day, stamp, uid } from '../lib'
import { CAPABILITIES, PERSONAS } from '../seed'
import { update, useS, useUi } from '../store'
import type { Employee, Framework, Successor } from '../types'
import { AiTag, Avatar, Badge, Btn, Card, closeModal, cx, Field, Form, Grid, openModal, PageHead, Select, Status, Table, Tabs, Who } from '../ui'

const COURSE_FOR: Record<string, string> = { 'Incident management': 'co-incident', Coaching: 'co-coaching', 'Safety leadership': 'co-safety', 'Customer service': 'co-venue', 'Food & beverage': 'co-rsa', 'Equipment operation': 'co-plant', 'Quality control': 'co-plant' }

export default function Careers() {
  const { role } = useUi()
  const tabs = role === 'employee' || role === 'payroll' ? (['My development'] as const) : role === 'manager' ? (['Capabilities', 'Succession', 'My development'] as const) : (['Capabilities', 'Succession', 'Nine-box', 'My development'] as const)
  const [tab, setTab] = useState<string>(tabs[0])
  return (
    <>
      <PageHead title="Careers & succession" sub="Capability frameworks start from position descriptions. Assessments are developmental and feed learning plans, separately from appraisal ratings." />
      <Tabs tabs={tabs as readonly string[]} value={tab} onChange={setTab} />
      {tab === 'Capabilities' && <Capabilities />}
      {tab === 'Succession' && <Succession />}
      {tab === 'Nine-box' && <NineBox />}
      {tab === 'My development' && <MyDev />}
    </>
  )
}

const gapsFor = (fw: Framework | undefined, e: Employee) => (fw?.items ?? []).map((i) => ({ ...i, has: e.skills[i.name] ?? 0, gap: Math.max(0, i.level - (e.skills[i.name] ?? 0)) }))

function draftFramework(title: string, description: string) {
  const text = (title + ' ' + description).toLowerCase()
  const pick = CAPABILITIES.filter((c) => c.toLowerCase().split(/\W+/).some((w) => w.length > 3 && text.includes(w.slice(0, 5))))
  const items = (pick.length ? pick : ['Customer service', 'Safety leadership', 'Coaching']).slice(0, 5).map((name) => ({ name, level: /manager|supervisor|lead/.test(text) ? 4 : 3 }))
  return items
}

function Capabilities() {
  const s = useS()
  const { role } = useUi()
  const ai = s.ai.enabled && s.ai.features.learning
  const [pid, setPid] = useState(s.frameworks[0].positionId)
  const fw = s.frameworks.find((f) => f.positionId === pid)
  const people = active(s).filter((e) => e.positionId === pid && (role === 'hr' || teamOf(s, PERSONAS.manager).some((t) => t.id === e.id)))
  const p = pos(s, pid)!
  return (
    <div className="grid lg:grid-cols-[340px_1fr] gap-4">
      <Card title="Framework">
        <Select value={pid} onChange={setPid} options={s.positions.map((x) => [x.id, x.title + (s.frameworks.some((f) => f.positionId === x.id) ? '' : ' (none yet)')])} />
        <p className="text-[12.5px] text-muted mt-3">{p.description}</p>
        {fw ? (
          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-2"><Status s={fw.status === 'Approved' ? 'Approved' : 'Draft'} />{fw.aiDraft && <AiTag />}</div>
            {fw.items.map((i, k) => (
              <div key={i.name} className="flex items-center justify-between text-[13.5px]">
                <span>{i.name}</span>
                {role === 'hr' ? <select className="!w-20" value={i.level} onChange={(e) => update((d) => { d.frameworks.find((f) => f.positionId === pid)!.items[k].level = Number(e.target.value) }, { action: 'Edited framework level', target: p.title })}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select> : <b>Level {i.level}</b>}
              </div>
            ))}
            {role === 'hr' && fw.status !== 'Approved' && <Btn kind="primary" className="mt-2" onClick={() => update((d) => { const f = d.frameworks.find((x) => x.positionId === pid)!; f.status = 'Approved'; const log = d.ai.log.find((l) => l.feature === 'Capability framework' && !l.final); if (log) { log.final = f.items.map((i) => `${i.name} ${i.level}`).join(', '); log.edited = log.final !== log.suggestion; log.accepted = true } }, { action: 'Approved capability framework', target: p.title }, 'Framework approved')}><Check size={15} /> Approve</Btn>}
          </div>
        ) : role === 'hr' ? (
          ai ? <Btn className="mt-4" onClick={() => update((d) => { const items = draftFramework(p.title, p.description); d.frameworks.push({ positionId: pid, items, status: 'AI draft', aiDraft: true }); d.ai.log.unshift({ id: uid('ai'), at: stamp(), feature: 'Capability framework', user: 'Priya Shah', suggestion: items.map((i) => `${i.name} ${i.level}`).join(', ') }) }, { action: 'Drafted capability framework with AI', target: p.title }, 'Draft created. Review the levels, then approve.')}><Sparkles size={15} /> Draft from position description</Btn>
            : <Btn className="mt-4" onClick={() => update((d) => { d.frameworks.push({ positionId: pid, items: [{ name: 'Customer service', level: 3 }], status: 'AI draft', aiDraft: false }) })}><Plus size={15} /> Start manually</Btn>
        ) : <p className="text-muted mt-3 text-[13px]">No framework yet.</p>}
      </Card>
      <Card title="Assessments and gaps" pad={false}>
        {fw?.status === 'Approved' ? (
          <Table head={['Employee', ...fw.items.map((i) => i.name), 'Recommended learning']} rows={people.map((e) => {
            const g = gapsFor(fw, e)
            const recs = [...new Set(g.filter((x) => x.gap > 0).map((x) => COURSE_FOR[x.name]).filter(Boolean))].filter((c) => !s.enrolments.some((en) => en.employeeId === e.id && en.courseId === c))
            return [<Who id={e.id} size={28} />, ...g.map((x) => (
              <select key={x.name} aria-label={x.name} className={cx('!w-16 !py-1', x.gap > 0 ? '!border-amber-300 !bg-amber-50' : '!bg-emerald-50 !border-emerald-200')} value={x.has} disabled={role === 'payroll'} onChange={(ev) => update((d) => { emp(d, e.id)!.skills[x.name] = Number(ev.target.value) }, { action: 'Assessed capability', target: e.name, detail: x.name })}>{[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n || '–'}</option>)}</select>
            )), recs.length ? <Btn kind="link" onClick={() => update((d) => { recs.forEach((c) => d.enrolments.push({ id: uid('en'), courseId: c, employeeId: e.id, version: d.courses.find((x) => x.id === c)!.version, status: 'Assigned', due: day(30) })) }, { action: 'Assigned development learning', target: e.name }, 'Learning assigned')}>Assign {recs.map((c) => s.courses.find((x) => x.id === c)?.title).join(', ')}</Btn> : <span className="text-muted text-[12.5px]">No gaps or already assigned</span>]
          })} empty="No one holds this position." />
        ) : <p className="p-5 text-muted">Approve the framework before assessing people against it.</p>}
        <p className="text-[12.5px] text-muted px-5 pb-4 pt-2">Employees see their own assessment and can challenge a missing or outdated requirement through their manager.</p>
      </Card>
    </div>
  )
}

function Succession() {
  const s = useS()
  const { role } = useUi()
  const critical = s.positions.filter((p) => p.criticality >= 4 && (role === 'hr' || teamOf(s, PERSONAS.manager).some((e) => e.positionId === p.id)))
  const risk = (pid: string) => { const h = active(s).find((e) => e.positionId === pid); return h?.flightRisk ?? 'Low' }
  const ready = (pid: string) => (s.succession[pid] ?? []).some((x) => x.readiness === 'Ready now')
  return (
    <>
      <Card title="Coverage heat map" className="mb-4">
        <div className="grid grid-cols-[110px_repeat(3,1fr)] gap-1.5 text-[12px]">
          <div />{['Low', 'Medium', 'High'].map((r) => <div key={r} className="text-center font-semibold text-muted">{r} risk of leaving</div>)}
          {[5, 4].map((c) => (
            <div key={c} className="contents">
              <div className="font-semibold text-muted self-center">Criticality {c}</div>
              {['Low', 'Medium', 'High'].map((r) => {
                const list = critical.filter((p) => p.criticality === c && risk(p.id) === r)
                const bad = list.filter((p) => !ready(p.id)).length
                return <div key={r} className={cx('rounded-lg p-2 min-h-16', !list.length ? 'bg-slate-50' : bad && (r === 'High' || c === 5) ? 'bg-rose-100' : bad ? 'bg-amber-100' : 'bg-emerald-100')}>{list.map((p) => <div key={p.id} className="truncate">{p.title}{!ready(p.id) && ' ⚠'}</div>)}</div>
              })}
            </div>
          ))}
        </div>
      </Card>
      <Card pad={false}>
        <Table head={['Critical position', 'Incumbent', 'Risk of leaving', 'Successors', 'Cover', '']} rows={critical.map((p) => {
          const holder = active(s).find((e) => e.positionId === p.id)
          const succ = s.succession[p.id] ?? []
          return [<span><b>{p.title}</b><Badge tone={p.criticality >= 5 ? 4 : 1} className="ml-2">C{p.criticality}</Badge></span>, holder ? <Who id={holder.id} size={28} /> : 'Vacant', role === 'hr' ? <Status s={holder?.flightRisk === 'High' ? 'Flagged' : holder?.flightRisk === 'Medium' ? 'Pending' : 'Current'} /> : <span className="text-muted">Restricted</span>,
            succ.length ? <div className="space-y-1">{succ.map((x) => <div key={x.employeeId} className="text-[12.5px]"><b>{emp(s, x.employeeId)?.name}</b> · <Status s={x.readiness} /><div className="text-muted">{x.plan}</div></div>)}</div> : <span className="text-rose-700 text-[12.5px]">No successor</span>,
            ready(p.id) ? <Status s="Ready now" /> : <Badge tone={4}>Gap</Badge>,
            <Btn kind="link" onClick={() => openModal(`Nominate successor · ${p.title}`, <Nominate pid={p.id} />)}><Plus size={13} /> Nominate</Btn>]
        })} />
      </Card>
      <p className="text-[12.5px] text-muted mt-3">Readiness and risk of leaving are judgements. Review them regularly and keep access restricted. A completed course is evidence of study, not readiness: the line manager confirms readiness separately.</p>
    </>
  )
}

function Nominate({ pid }: { pid: string }) {
  const s = useS()
  return (
    <Form submit="Nominate" onSubmit={(a) => {
      update((d) => { d.succession[pid] = [...(d.succession[pid] ?? []).filter((x) => x.employeeId !== a.employeeId), { employeeId: a.employeeId, readiness: a.readiness as Successor['readiness'], plan: a.plan }] }, { action: 'Nominated successor', target: pid }, 'Successor recorded')
      closeModal()
    }}>
      <Field label="Employee"><Select name="employeeId" options={active(s).filter((e) => e.positionId !== pid).map((e) => [e.id, `${e.name} · ${posOf(s, e).title}${e.aspiration ? ' ★' : ''}`])} /></Field>
      <Field label="Readiness"><Select name="readiness" options={['Ready now', '1–2 years', '3+ years']} /></Field>
      <Field label="Development plan"><input name="plan" required placeholder="e.g. Incident management course and four supervised debriefs" /></Field>
      <p className="text-[12px] text-muted">★ has recorded an interest in progression through the aspirations questionnaire.</p>
    </Form>
  )
}

function NineBox() {
  const s = useS()
  const label = [['Under-performer', 'Inconsistent', 'Rough diamond'], ['Effective', 'Core contributor', 'Future star'], ['Trusted professional', 'High performer', 'Star']]
  return (
    <Card>
      <div className="grid grid-cols-[28px_1fr] gap-2">
        <div className="flex items-center justify-center"><span className="-rotate-90 whitespace-nowrap text-[12px] text-muted font-semibold">Performance →</span></div>
        <div className="grid grid-cols-3 gap-2">
          {[3, 2, 1].flatMap((perf) => [1, 2, 3].map((pot) => {
            const list = active(s).filter((e) => e.performance === perf && e.potential === pot)
            return (
              <div key={`${perf}${pot}`} className={cx('rounded-xl p-2.5 min-h-28', perf + pot >= 5 ? 'bg-emerald-50' : perf + pot >= 4 ? 'bg-brand-50' : 'bg-amber-50')}>
                <div className="text-[11.5px] font-semibold text-muted mb-1.5">{label[perf - 1][pot - 1]}</div>
                <div className="flex flex-wrap gap-1">{list.map((e) => <span key={e.id} title={e.name}><Avatar e={e} size={28} /></span>)}</div>
              </div>
            )
          }))}
        </div>
        <div />
        <div className="text-center text-[12px] text-muted font-semibold">Potential →</div>
      </div>
      <p className="text-[12.5px] text-muted mt-3">Visible to HR only. Use it to start a calibration conversation, not to decide outcomes.</p>
    </Card>
  )
}

function MyDev() {
  const s = useS()
  const { role } = useUi()
  const me = emp(s, PERSONAS[role])!
  const fw = s.frameworks.find((f) => f.positionId === me.positionId && f.status === 'Approved')
  const g = gapsFor(fw, me)
  return (
    <Grid cols={2}>
      <Card title={`My capabilities · ${posOf(s, me).title}`}>
        {fw ? g.map((x) => (
          <div key={x.name} className="mb-3">
            <div className="flex justify-between text-[13px]"><span>{x.name}</span><span className={x.gap ? 'text-amber-700' : 'text-emerald-700'}>{x.has}/{x.level}</span></div>
            <div className="flex gap-1 mt-1">{[1, 2, 3, 4, 5].map((n) => <span key={n} className={cx('h-2 flex-1 rounded', n <= x.has ? 'bg-brand-500' : n <= x.level ? 'bg-amber-200' : 'bg-slate-100')} />)}</div>
          </div>
        )) : <p className="text-muted">No framework for your position yet.</p>}
        <Btn kind="link" className="mt-2" onClick={() => { update((d) => { d.notices.unshift({ id: uid('no'), at: stamp(), to: 'hr', text: `${me.name} queried a capability requirement for ${posOf(d, me).title}.` }) }, { action: 'Challenged capability requirement' }, 'Your query was sent to HR') }}>Query a requirement</Btn>
      </Card>
      <Card title="Career aspirations">
        <Form submit="Save" onSubmit={(a) => { update((d) => { emp(d, me.id)!.aspiration = `${a.next}. ${a.mobility}. ${a.note}`.trim() }, { action: 'Updated aspirations' }, 'Aspirations saved. Your manager and HR can see them.'); }}>
          <Field label="What would you like to do next?"><Select name="next" options={['Grow in my current role', 'Move into supervision', 'Move to another team', 'Not sure yet']} /></Field>
          <Field label="Would you move location?"><Select name="mobility" options={['Open to moving', 'Prefer to stay', 'Not now']} /></Field>
          <Field label="Anything else"><input name="note" defaultValue="" /></Field>
        </Form>
        {me.aspiration && <p className="text-[12.5px] text-muted mt-3">Saved: {me.aspiration}</p>}
      </Card>
    </Grid>
  )
}
