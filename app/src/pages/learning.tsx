import { useMemo, useState } from 'react'
import { Download, FileUp, Play, Plus, Sparkles, Upload, BookOpen } from 'lucide-react'
import { active, emp, loc, posOf, teamOf } from '../domain'
import { addDays, day, downloadText, fmt, stamp, toCsv, uid } from '../lib'
import { DEPARTMENTS, locations, PERSONAS } from '../seed'
import { update, useS, useUi } from '../store'
import type { Course, Enrolment } from '../types'
import { AiTag, Badge, Bar, Btn, Callout, Card, closeModal, cx, Empty, Field, Form, Grid, openModal, PageHead, Select, Stat, Status, Table, Tabs, Who } from '../ui'

export default function Learning() {
  const { role } = useUi()
  const tabs = role === 'hr' ? (['My learning', 'Catalogue', 'Training matrix', 'Course builder'] as const) : role === 'manager' ? (['My learning', 'Training matrix'] as const) : (['My learning'] as const)
  const [tab, setTab] = useState<string>(tabs[0])
  return (
    <>
      <PageHead title="Learning" sub="Assign courses by role, department or location. Run self-paced, virtual or classroom sessions, import SCORM 1.2 packages and keep certificates with expiry dates." />
      <Tabs tabs={tabs as readonly string[]} value={tab} onChange={setTab} />
      {tab === 'My learning' && <Mine />}
      {tab === 'Catalogue' && <Catalogue />}
      {tab === 'Training matrix' && <Matrix />}
      {tab === 'Course builder' && <Builder />}
    </>
  )
}

const ruleText = (c: Course) => c.assign.all ? 'Everyone' : c.assign.dept ? `Department: ${c.assign.dept}` : c.assign.locationId ? `Location: ${loc(c.assign.locationId)?.name}` : c.assign.positionId ? 'One position' : 'Assigned individually'

function Mine() {
  const s = useS()
  const { role } = useUi()
  const me = PERSONAS[role]
  const mine = s.enrolments.filter((e) => e.employeeId === me)
  return (
    <Grid cols={3}>
      {mine.map((en) => {
        const c = s.courses.find((x) => x.id === en.courseId)!
        const overdue = en.status !== 'Complete' && en.due < day(0)
        return (
          <Card key={en.id}>
            <div className="flex items-start justify-between gap-2"><Badge tone={3}>{c.format}</Badge><Status s={en.status === 'Complete' ? 'Complete' : overdue ? 'Overdue' : en.status} /></div>
            <h3 className="mt-3 text-[15px]">{c.title}</h3>
            <p className="text-[12.5px] text-muted mt-1">{c.minutes} min · v{en.version}{c.version > en.version ? ` (v${c.version} available)` : ''} · pass mark {c.passMark}%</p>
            <p className="text-[12.5px] mt-2">{en.status === 'Complete' ? `Completed ${fmt(en.completed)} · score ${en.score}%` : `Due ${fmt(en.due)}`}</p>
            {c.credential && <p className="text-[12px] text-brand-700 mt-1">Awards: {c.credential}</p>}
            {en.status !== 'Complete' && <Btn kind="primary" className="mt-3" onClick={() => openModal(c.title, <Player en={en} />, true)}><Play size={15} /> {en.status === 'In progress' ? 'Continue' : 'Start'}</Btn>}
          </Card>
        )
      })}
      {!mine.length && <Empty>No learning assigned.</Empty>}
    </Grid>
  )
}

function Player({ en }: { en: Enrolment }) {
  const s = useS()
  const c = s.courses.find((x) => x.id === en.courseId)!
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [result, setResult] = useState<number>()
  const order = useMemo(() => c.questions.map((_, i) => i).sort(() => Math.random() - 0.5), [c.id])
  const lessons = c.lessons.length
  if (step < lessons) return (
    <div className="space-y-4">
      <div className="flex gap-1">{c.lessons.map((_, i) => <span key={i} className={cx('h-1.5 flex-1 rounded', i <= step ? 'bg-brand-500' : 'bg-slate-200')} />)}<span className="h-1.5 flex-1 rounded bg-slate-200" /></div>
      <div className="rounded-xl bg-gradient-to-br from-brand-50 to-sky-50 p-8 min-h-48">
        <p className="text-[12px] text-muted">Lesson {step + 1} of {lessons}</p>
        <h2 className="text-[22px] mt-1">{c.lessons[step]}</h2>
        <p className="text-muted mt-3">Lesson content for “{c.lessons[step]}” appears here: text, video, narration and interactive elements.</p>
      </div>
      <div className="flex justify-end gap-2">
        {step > 0 && <Btn onClick={() => setStep(step - 1)}>Back</Btn>}
        <Btn kind="primary" onClick={() => { if (en.status === 'Assigned') update((d) => { d.enrolments.find((x) => x.id === en.id)!.status = 'In progress' }); setStep(step + 1) }}>{step + 1 === lessons ? 'Go to assessment' : 'Next'}</Btn>
      </div>
    </div>
  )
  const submit = () => {
    const correct = c.questions.filter((q, i) => answers[i] === q.answer).length
    const score = Math.round((correct / c.questions.length) * 100)
    setResult(score)
    if (score >= c.passMark) update((d) => {
      const x = d.enrolments.find((y) => y.id === en.id)!
      Object.assign(x, { status: 'Complete', score, completed: day(0), version: c.version })
      if (c.credential) {
        const e = emp(d, en.employeeId)!
        e.credentials = e.credentials.filter((k) => k.name !== c.credential)
        e.credentials.push({ name: c.credential, evidence: true, expires: c.validMonths ? addDays(day(0), c.validMonths * 30) : undefined })
      }
    }, { action: 'Completed course', target: en.employeeId, detail: `${c.title} v${c.version} · ${score}%` }, `Passed with ${score}%${c.credential ? `. ${c.credential} added to your record.` : ''}`)
  }
  return (
    <div className="space-y-4">
      <p className="text-[13px] text-muted">Questions appear in random order. Pass mark {c.passMark}%.</p>
      {order.map((qi, n) => {
        const q = c.questions[qi]
        return (
          <div key={qi} className="rounded-xl border border-line p-4">
            <p className="font-semibold">{n + 1}. {q.q}</p>
            <div className="mt-2 space-y-1.5">{q.options.map((o, oi) => <label key={oi} className="flex items-center gap-2 text-ink font-normal text-[13.5px]"><input type="radio" name={'q' + qi} checked={answers[qi] === oi} onChange={() => setAnswers({ ...answers, [qi]: oi })} /> {o}</label>)}</div>
          </div>
        )
      })}
      {result !== undefined && <Callout tone={result >= c.passMark ? 'info' : 'warn'}>{result >= c.passMark ? `Passed with ${result}%. Your certificate is stored on your record.` : `You scored ${result}%. Review the lessons and try again.`}</Callout>}
      <div className="flex justify-end gap-2">
        {result !== undefined && result < c.passMark && <Btn onClick={() => { setStep(0); setAnswers({}); setResult(undefined) }}>Review lessons</Btn>}
        {result === undefined ? <Btn kind="primary" disabled={Object.keys(answers).length < c.questions.length} onClick={submit}>Submit answers</Btn> : <Btn kind="primary" onClick={closeModal}>Close</Btn>}
      </div>
    </div>
  )
}

function Catalogue() {
  const s = useS()
  const live = new Set(active(s).map((e) => e.id))
  const LIB = [['Bullying and harassment prevention', 'Compliance'], ['Manual handling', 'Compliance'], ['Leading through change', 'Leadership'], ['Handling difficult customers', 'Service'], ['Fatigue management', 'Safety']]
  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        <Btn onClick={() => openModal('Import SCORM 1.2 package', <ScormImport />)}><Upload size={15} /> Import SCORM 1.2</Btn>
        <Btn onClick={() => openModal('Course library', (
          <div className="space-y-2">
            <p className="text-[13px] text-muted">A sample of the ready-made library. Text content can be edited after adding; videos can’t.</p>
            {LIB.map(([t, cat]) => <div key={t} className="flex items-center justify-between rounded-xl border border-line px-3 py-2"><span><b>{t}</b> <Badge>{cat}</Badge></span><Btn kind="link" onClick={() => { update((d) => { d.courses.push({ id: uid('co'), title: t, format: 'Self-paced', source: 'Library', version: 1, minutes: 30, passMark: 80, assign: {}, category: cat, lessons: ['Introduction', 'Key practices', 'Summary'], questions: [{ q: 'This course is…', options: ['Optional reading', 'Part of your obligations'], answer: 1 }] }) }, { action: 'Added library course', target: t }, `${t} added`); closeModal() }}>Add</Btn></div>)}
          </div>
        ))}><BookOpen size={15} /> Browse library</Btn>
      </div>
      <Card pad={false}>
        <Table head={['Course', 'Format', 'Source', 'Version', 'Assigned to', 'Completion', '']} rows={s.courses.map((c) => {
          const ens = s.enrolments.filter((e) => e.courseId === c.id && live.has(e.employeeId))
          const done = ens.filter((e) => e.status === 'Complete').length
          return [<span><b>{c.title}</b>{c.aiDraft && <AiTag />}</span>, c.format, c.source, 'v' + c.version, ruleText(c), <div className="w-28"><Bar value={ens.length ? (done / ens.length) * 100 : 0} /><span className="text-[11px] text-muted">{done}/{ens.length}</span></div>, <Btn kind="link" onClick={() => openModal(`Assignment rule · ${c.title}`, <AssignRule c={c} />)}>Assign</Btn>]
        })} />
      </Card>
    </>
  )
}

function AssignRule({ c }: { c: Course }) {
  const s = useS()
  return (
    <Form submit="Save and assign" onSubmit={(a) => {
      let added = 0
      update((d) => {
        const x = d.courses.find((y) => y.id === c.id)!
        x.assign = a.kind === 'all' ? { all: true } : a.kind === 'dept' ? { dept: a.dept } : a.kind === 'loc' ? { locationId: a.loc } : {}
        for (const e of active(d)) {
          const p = posOf(d, e)
          const ok = x.assign.all || x.assign.dept === p.dept || x.assign.locationId === p.locationId
          if (ok && !d.enrolments.some((en) => en.courseId === c.id && en.employeeId === e.id)) { d.enrolments.push({ id: uid('en'), courseId: c.id, employeeId: e.id, version: x.version, status: 'Assigned', due: a.due }); added++ }
        }
      }, { action: 'Changed course assignment', target: c.title })
      import('../store').then((m) => m.notify(`Rule saved. ${added} new assignment${added === 1 ? '' : 's'}.`))
      closeModal()
    }}>
      <Field label="Assign to"><Select name="kind" options={[['all', 'Everyone'], ['dept', 'A department'], ['loc', 'A location'], ['none', 'Individuals only']]} value={c.assign.all ? 'all' : c.assign.dept ? 'dept' : c.assign.locationId ? 'loc' : 'none'} /></Field>
      <Grid cols={2}>
        <Field label="Department"><Select name="dept" value={c.assign.dept} options={DEPARTMENTS} /></Field>
        <Field label="Location"><Select name="loc" value={c.assign.locationId} options={locations.map((l) => [l.id, l.name])} /></Field>
      </Grid>
      <Field label="Due date for new assignments"><input type="date" name="due" defaultValue={day(21)} /></Field>
      <p className="text-[12px] text-muted">{s.enrolments.filter((e) => e.courseId === c.id).length} people currently assigned.</p>
    </Form>
  )
}

function ScormImport() {
  return (
    <Form submit="Import" onSubmit={(a) => {
      update((d) => { d.courses.push({ id: uid('co'), title: a.title || 'Imported course', format: 'Self-paced', source: 'SCORM 1.2 import', version: 1, minutes: 40, passMark: 80, assign: {}, category: 'Imported', lessons: ['Module 1', 'Module 2', 'Module 3'], questions: [{ q: 'Did you complete all modules?', options: ['Yes', 'No'], answer: 0 }] }) }, { action: 'Imported SCORM package', target: a.title }, 'Package imported. Completion and score are reported by the package.')
      closeModal()
    }}>
      <Field label="Package (.zip)"><input type="file" accept=".zip" /></Field>
      <Field label="Course title"><input name="title" defaultValue="Chemical handling refresher" /></Field>
      <Callout>In this demo the package isn’t unpacked. A live system reads the manifest and tracks completion through the SCORM 1.2 runtime.</Callout>
    </Form>
  )
}

function Matrix() {
  const s = useS()
  const { role } = useUi()
  const [site, setSite] = useState('All')
  const people = (role === 'manager' ? teamOf(s, PERSONAS.manager) : active(s)).filter((e) => site === 'All' || posOf(s, e).locationId === site)
  const courses = s.courses.filter((c) => s.enrolments.some((e) => e.courseId === c.id && people.some((p) => p.id === e.employeeId)))
  const cell = (eid: string, cid: string) => s.enrolments.filter((e) => e.employeeId === eid && e.courseId === cid).at(-1)
  const overdue = s.enrolments.filter((e) => people.some((p) => p.id === e.employeeId) && e.status !== 'Complete' && e.due < day(0)).length
  const exportCsv = () => downloadText('training-matrix.csv', toCsv([['Employee', ...courses.map((c) => c.title)], ...people.map((p) => [p.name, ...courses.map((c) => { const x = cell(p.id, c.id); return x ? `${x.status}${x.completed ? ' ' + x.completed : ''}` : '' })])]), 'text/csv')
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="w-52"><Select value={site} onChange={setSite} options={[['All', 'All sites'], ...locations.map((l) => [l.id, l.name] as [string, string])]} /></div>
        <Stat label="Overdue assignments" value={overdue} tone={overdue ? 4 : 2} />
        <Btn onClick={exportCsv}><Download size={15} /> Export evidence</Btn>
        {role === 'hr' && <Btn onClick={() => update((d) => { d.notices.unshift({ id: uid('no'), at: stamp(), to: 'manager', text: `Monthly training report: ${overdue} overdue assignments. Scheduled for the 1st of each month.`, page: 'learning' }) }, { action: 'Scheduled training report' }, 'Report scheduled monthly for managers')}>Schedule monthly report</Btn>}
      </div>
      <Card pad={false}>
        <Table head={['Employee', ...courses.map((c) => <span title={c.title} className="block max-w-28 truncate normal-case">{c.title}</span>)]} rows={people.map((p) => [<Who id={p.id} size={28} />, ...courses.map((c) => { const x = cell(p.id, c.id); return x ? <Status s={x.status === 'Complete' ? 'Complete' : x.due < day(0) ? 'Overdue' : x.status} /> : <span className="text-slate-300">—</span> })])} />
      </Card>
    </>
  )
}

function Builder() {
  const s = useS()
  const ai = s.ai.enabled && s.ai.features.learning
  const drafts = s.courses.filter((c) => c.source === 'Built in Grove')
  const [id, setId] = useState(drafts[0]?.id)
  const c = s.courses.find((x) => x.id === id)
  const edit = (fn: (x: Course) => void, action = 'Edited course') => update((d) => fn(d.courses.find((y) => y.id === id)!), { action, target: c?.title })
  const create = (title: string, lessons: string[], aiDraft = false) => {
    const nid = uid('co')
    update((d) => {
      d.courses.push({ id: nid, title, format: 'Self-paced', source: 'Built in Grove', version: 1, minutes: lessons.length * 6, passMark: 80, assign: {}, category: 'Safety', lessons, questions: [{ q: 'After a procedure changes, you should…', options: ['Follow the new procedure', 'Keep using the old one until audited'], answer: 0 }], aiDraft })
      if (aiDraft) d.ai.log.unshift({ id: uid('ai'), at: stamp(), feature: 'Course draft', user: 'Priya Shah', suggestion: lessons.join(' | ') })
    }, { action: aiDraft ? 'Drafted course with AI' : 'Created course from slides', target: title }, 'Course created. Edit, preview and publish it.')
    setId(nid)
  }
  return (
    <div className="grid lg:grid-cols-[280px_1fr] gap-4">
      <Card title="Courses you build">
        <div className="space-y-1">{drafts.map((x) => <button key={x.id} type="button" onClick={() => setId(x.id)} className={cx('w-full text-left rounded-lg px-3 py-2 text-[13.5px]', x.id === id ? 'bg-brand-50 text-brand-700 font-semibold' : 'hover:bg-slate-50')}>{x.title} <span className="text-muted">v{x.version}</span></button>)}</div>
        <div className="space-y-2 mt-4">
          <label className="block"><span className="sr-only">Slides</span>
            <span className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-brand-300 px-3 py-2 text-[13px] text-brand-700 font-semibold cursor-pointer hover:bg-brand-50"><FileUp size={15} /> Convert slides (.pptx)</span>
            <input type="file" accept=".pptx,.ppt" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) create(f.name.replace(/\.\w+$/, ''), ['Why this matters', 'The new procedure', 'Common mistakes', 'Scenario practice']) }} />
          </label>
          {ai && <Btn className="w-full" onClick={() => create('Revised chemical spill procedure', ['What changed and why', 'Step-by-step response', 'Reporting and clean-up', 'Scenario: spill near the line'], true)}><Sparkles size={15} /> Draft from a prompt</Btn>}
        </div>
      </Card>
      {c ? (
        <Card title={<span className="flex items-center gap-2">{c.title} <Badge>v{c.version}</Badge>{c.aiDraft && <AiTag />}</span>} action={<Btn kind="primary" onClick={() => openModal('Publish new version', <Publish c={c} />)}>Publish</Btn>}>
          <h3 className="mb-2">Lessons</h3>
          {c.lessons.map((l, i) => <div key={i} className="flex gap-2 mb-1.5"><input value={l} onChange={(e) => edit((x) => { x.lessons[i] = e.target.value })} /><Btn kind="ghost" onClick={() => edit((x) => { x.lessons.splice(i, 1) })}>✕</Btn></div>)}
          <Btn kind="link" onClick={() => edit((x) => { x.lessons.push('New lesson') })}><Plus size={13} /> Add lesson</Btn>
          <h3 className="mt-5 mb-2">Assessment</h3>
          <Grid cols={2}><Field label="Pass mark (%)"><input type="number" value={c.passMark} onChange={(e) => edit((x) => { x.passMark = Number(e.target.value) })} /></Field></Grid>
          {c.questions.map((q, i) => <div key={i} className="rounded-xl border border-line p-3 mt-2 text-[13.5px]"><b>{q.q}</b><ul className="mt-1">{q.options.map((o, k) => <li key={k} className={k === q.answer ? 'text-emerald-700' : 'text-muted'}>{k === q.answer ? '✓' : '○'} {o}</li>)}</ul></div>)}
          <div className="flex gap-2 mt-2">
            <Btn kind="link" onClick={() => edit((x) => { x.questions.push({ q: 'True or false: you must report every near miss.', options: ['True', 'False'], answer: 0 }) })}><Plus size={13} /> True/false question</Btn>
            <Btn kind="link" onClick={() => edit((x) => { x.questions.push({ q: 'Which step comes first?', options: ['Isolate the area', 'Call a colleague', 'Start cleaning'], answer: 0 }) })}><Plus size={13} /> Multiple choice</Btn>
          </div>
          <p className="text-[12px] text-muted mt-4">Questions are randomised for each learner. A quiz tests understanding. A practical observation may still be needed to establish competence.</p>
        </Card>
      ) : <Card><Empty>Convert slides or draft a course to start.</Empty></Card>}
    </div>
  )
}

function Publish({ c }: { c: Course }) {
  const s = useS()
  const done = s.enrolments.filter((e) => e.courseId === c.id && e.status === 'Complete').length
  return (
    <Form submit={`Publish v${c.version + 1}`} onSubmit={(a) => {
      update((d) => {
        const x = d.courses.find((y) => y.id === c.id)!
        x.version++
        if (a.reassign === 'on') for (const e of d.enrolments.filter((y) => y.courseId === c.id && y.status === 'Complete')) d.enrolments.push({ id: uid('en'), courseId: c.id, employeeId: e.employeeId, version: x.version, status: 'Assigned', due: day(14) })
      }, { action: 'Published course version', target: c.title, detail: `v${c.version + 1}` }, `v${c.version + 1} published. Earlier results are kept against v${c.version}.`)
      closeModal()
    }}>
      <p className="text-[13.5px]">{done} people completed v{c.version}. Their results stay in the audit trail against that version.</p>
      <label className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name="reassign" defaultChecked /> Ask them to complete the new version</label>
    </Form>
  )
}
