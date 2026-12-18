import { useState } from 'react'
import { Award, Download, ExternalLink, Gift, Heart, HeartHandshake, Phone, Plus, ThumbsUp } from 'lucide-react'
import { active, emp, loc, posOf } from '../domain'
import { day, downloadText, fmt, toCsv, uid } from '../lib'
import { DEPARTMENTS, locations, PERSONAS } from '../seed'
import { update, useS, useUi } from '../store'
import type { Survey } from '../types'
import { BenefitsEnrol } from './hub'
import { Avatar, Badge, Btn, Callout, Card, closeModal, Columns, Donut, Field, Form, Grid, HBars, openModal, PageHead, Select, Stat, Status, Table, Tabs, Who } from '../ui'

export default function Engage() {
  const s = useS()
  const { param } = useUi()
  const [tab, setTab] = useState<string>(param === 'wellbeing' ? 'Benefits & wellbeing' : 'Surveys')
  return (
    <>
      <PageHead title="Engagement" sub="Surveys, recognition, awards, benefits and confidential support. Each produces different information for the employer, so the visibility of each is stated where it’s collected." />
      <Tabs tabs={['Surveys', 'Recognition', 'Awards', ...(s.modules.benefits ? ['Benefits enrolment'] : []), 'Benefits & wellbeing']} value={tab} onChange={setTab} />
      {tab === 'Benefits enrolment' && <BenefitsEnrol />}
      {tab === 'Surveys' && <Surveys />}
      {tab === 'Recognition' && <Recognition />}
      {tab === 'Awards' && <Awards />}
      {tab === 'Benefits & wellbeing' && <Benefits />}
    </>
  )
}

function Surveys() {
  const s = useS()
  const { role } = useUi()
  const [sel, setSel] = useState<string>()
  const sv = s.surveys.find((x) => x.id === sel)
  if (sv && role !== 'employee') return <Results sv={sv} back={() => setSel(undefined)} />
  return (
    <>
      {role === 'hr' && <div className="mb-4"><Btn kind="primary" onClick={() => openModal('New survey', <NewSurvey />, true)}><Plus size={15} /> New survey</Btn></div>}
      <Grid cols={3}>
        {s.surveys.map((x) => (
          <Card key={x.id}>
            <div className="flex justify-between"><Status s={x.status} /><Badge>{x.channel}</Badge></div>
            <h3 className="mt-3 text-[15px]">{x.title}</h3>
            <p className="text-[12.5px] text-muted mt-1">{x.questions.length} questions · anonymity threshold {x.anonymity}{x.trigger ? ` · sent ${x.trigger}` : ''}</p>
            <p className="text-[13px] mt-2">{x.responses.length} of {x.sentTo} responded ({Math.round((x.responses.length / Math.max(1, x.sentTo)) * 100)}%)</p>
            <div className="flex gap-2 mt-3">
              {x.status === 'Live' && <Btn kind={role === 'employee' ? 'primary' : 'outline'} onClick={() => openModal(x.title, <Respond sv={x} />, true)}>Respond</Btn>}
              {role !== 'employee' && <Btn onClick={() => setSel(x.id)}>Results</Btn>}
            </div>
          </Card>
        ))}
      </Grid>
    </>
  )
}

const DRAFT_KEY = 'grove-survey-draft-'

function Respond({ sv }: { sv: Survey }) {
  const s = useS()
  const { role } = useUi()
  const me = emp(s, PERSONAS[role])!
  const [ans, setAns] = useState<Record<string, number | string>>(() => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY + sv.id) ?? '{}') } catch { return {} } })
  const set = (k: string, v: number | string) => { const n = { ...ans, [k]: v }; setAns(n); localStorage.setItem(DRAFT_KEY + sv.id, JSON.stringify(n)) }
  return (
    <div className="space-y-4">
      <Callout>Responses are anonymous. Results are only shown for groups of {sv.anonymity} or more. You can stop and resume on any device.</Callout>
      {sv.questions.map((q) => (
        <div key={q.id}>
          <p className="font-semibold text-[14px] mb-2">{q.text}</p>
          {q.type === 'Rating' && <div className="flex gap-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => set(q.id, n)} className={'w-11 h-11 rounded-xl border font-semibold ' + (ans[q.id] === n ? 'bg-brand-600 text-white border-brand-600' : 'border-line hover:bg-brand-50')}>{n}</button>)}<span className="text-[12px] text-muted self-center ml-2">1 strongly disagree · 5 strongly agree</span></div>}
          {q.type === 'Choice' && <div className="flex flex-wrap gap-2">{q.options!.map((o) => <button key={o} type="button" onClick={() => set(q.id, o)} className={'rounded-full border px-3 py-1.5 text-[13px] ' + (ans[q.id] === o ? 'bg-brand-600 text-white border-brand-600' : 'border-line hover:bg-brand-50')}>{o}</button>)}</div>}
          {q.type === 'Text' && <textarea rows={3} value={String(ans[q.id] ?? '')} onChange={(e) => set(q.id, e.target.value)} />}
        </div>
      ))}
      <div className="flex justify-end gap-2">
        <Btn onClick={closeModal}>Save and finish later</Btn>
        <Btn kind="primary" disabled={Object.keys(ans).length < sv.questions.filter((q) => q.type !== 'Text').length} onClick={() => {
          const p = posOf(s, me)
          update((d) => { d.surveys.find((x) => x.id === sv.id)!.responses.push({ dept: p.dept, locationId: p.locationId, answers: ans }) }, { action: 'Submitted survey response', target: sv.title })
          localStorage.removeItem(DRAFT_KEY + sv.id)
          import('../store').then((m) => m.notify('Thanks. Your response was recorded anonymously.'))
          closeModal()
        }}>Submit</Btn>
      </div>
    </div>
  )
}

function Results({ sv, back }: { sv: Survey; back: () => void }) {
  const [by, setBy] = useState<'dept' | 'locationId'>('dept')
  const [group, setGroup] = useState('All')
  const groups = by === 'dept' ? DEPARTMENTS : locations.map((l) => l.id)
  const rs = sv.responses.filter((r) => group === 'All' || r[by] === group)
  const hidden = rs.length < sv.anonymity
  const exportCsv = () => downloadText(`${sv.title}.csv`, toCsv([['Question', 'Group', 'Average or count'], ...sv.questions.filter((q) => q.type === 'Rating').map((q) => [q.text, group, hidden ? 'suppressed' : (rs.reduce((a, r) => a + Number(r.answers[q.id] ?? 0), 0) / rs.length).toFixed(2)])]), 'text/csv')
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <Btn kind="ghost" onClick={back}>← Surveys</Btn><h2>{sv.title}</h2>
        <div className="w-40"><Select value={by} onChange={(v) => { setBy(v as 'dept'); setGroup('All') }} options={[['dept', 'By department'], ['locationId', 'By location']]} /></div>
        <div className="w-48"><Select value={group} onChange={setGroup} options={[['All', 'Everyone'], ...groups.map((g) => [g, loc(g)?.name ?? g] as [string, string])]} /></div>
        <Btn onClick={exportCsv}><Download size={15} /> Export</Btn>
      </div>
      {hidden ? <Callout tone="lock">Only {rs.length} response{rs.length === 1 ? '' : 's'} in this group. Results are hidden below the anonymity threshold of {sv.anonymity} so individuals can’t be identified.</Callout> : (
        <Grid cols={2}>
          <Card title={`Ratings (${rs.length} responses)`}>
            <HBars data={sv.questions.filter((q) => q.type === 'Rating').map((q) => ({ label: q.text, value: Math.round((rs.reduce((a, r) => a + Number(r.answers[q.id] ?? 0), 0) / rs.length) * 10) / 10 }))} max={5} format={(n) => n.toFixed(1) + ' / 5'} />
          </Card>
          {sv.questions.filter((q) => q.type === 'Choice').map((q) => <Card key={q.id} title={q.text}><Donut data={q.options!.map((o) => ({ label: o, value: rs.filter((r) => r.answers[q.id] === o).length }))} /></Card>)}
          {sv.questions.filter((q) => q.type === 'Text').map((q) => <Card key={q.id} title={q.text}>{rs.map((r, i) => r.answers[q.id] && <p key={i} className="text-[13.5px] py-1.5 border-b border-line">“{r.answers[q.id]}”</p>)}</Card>)}
        </Grid>
      )}
    </>
  )
}

const BANK = [
  { text: 'I feel supported by my manager', type: 'Rating' }, { text: 'I would recommend Grove as a place to work', type: 'Rating' }, { text: 'I have the tools to do my job well', type: 'Rating' },
  { text: 'My roster gives me enough notice', type: 'Rating' }, { text: 'I feel safe at work', type: 'Rating' }, { text: 'What one thing should we change?', type: 'Text' },
] as const

function NewSurvey() {
  const [picked, setPicked] = useState<number[]>([0, 1, 5])
  return (
    <Form submit="Launch survey" onSubmit={(a) => {
      update((d) => { d.surveys.unshift({ id: uid('sv'), title: a.title, status: 'Live', anonymity: Number(a.anonymity), channel: a.channel as 'Email', trigger: a.trigger || undefined, questions: picked.map((i, n) => ({ id: 'q' + n, text: BANK[i].text, type: BANK[i].type })), responses: [], sentTo: active(d).length }) }, { action: 'Launched survey', target: a.title }, 'Survey launched')
      closeModal()
    }}>
      <Grid cols={2}>
        <Field label="Title"><input name="title" defaultValue="Wellbeing check-in" required /></Field>
        <Field label="Distribute by"><Select name="channel" options={['Email', 'Link']} /></Field>
        <Field label="Anonymity threshold" hint="Hide results for groups smaller than this"><input type="number" name="anonymity" min="3" max="20" defaultValue="5" /></Field>
        <Field label="Send automatically"><Select name="trigger" options={[['', 'Now, to everyone'], ['30 days after onboarding completes', 'After onboarding'], ['When a course is completed', 'After a course']]} /></Field>
      </Grid>
      <Field label="Questions from the bank">
        <div className="space-y-1 mt-1">{BANK.map((q, i) => <label key={i} className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" checked={picked.includes(i)} onChange={() => setPicked(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i])} /> {q.text} <Badge>{q.type}</Badge></label>)}</div>
      </Field>
      <Callout>Set anonymity before launch. Detailed filters on small teams can reveal who answered.</Callout>
    </Form>
  )
}

const BADGES = ['Team player', 'Safety first', 'Above and beyond', 'Customer hero', 'Milestone']

function Recognition() {
  const s = useS()
  const { role } = useUi()
  const me = PERSONAS[role]
  const bySite = locations.map((l) => ({ label: l.name, value: s.posts.filter((p) => posOf(s, emp(s, p.to)!).locationId === l.id).length }))
  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-4">
      <div className="space-y-3">
        <Btn kind="primary" onClick={() => openModal('Recognise a colleague', <Kudos />)}><Heart size={15} /> Recognise someone</Btn>
        {s.posts.map((p) => (
          <Card key={p.id}>
            <div className="flex items-center gap-3"><Avatar e={emp(s, p.to)} size={40} /><div className="flex-1"><b>{emp(s, p.to)?.name}</b> <span className="text-muted">was recognised by {emp(s, p.from)?.name}</span><div className="text-[12px] text-muted">{fmt(p.at)}</div></div><Badge tone={2}><Award size={12} /> {p.badge}</Badge></div>
            <p className="mt-3 text-[14px]">{p.text}</p>
            <div className="flex items-center gap-3 mt-3 text-[13px]">
              <button type="button" onClick={() => update((d) => { const x = d.posts.find((y) => y.id === p.id)!; x.likes = x.likes.includes(me) ? x.likes.filter((y) => y !== me) : [...x.likes, me] })} className={'flex items-center gap-1 ' + (p.likes.includes(me) ? 'text-brand-700 font-semibold' : 'text-muted')}><ThumbsUp size={14} /> {p.likes.length}</button>
              {p.points > 0 && <span className="text-muted">+{p.points} points</span>}
            </div>
          </Card>
        ))}
      </div>
      <div className="space-y-4">
        <Card title="Participation by site"><Columns data={bySite} height={140} /></Card>
        <Card title="Points leaderboard">{active(s).map((e) => ({ e, pts: s.posts.filter((p) => p.to === e.id).reduce((a, p) => a + p.points, 0) })).filter((x) => x.pts).sort((a, b) => b.pts - a.pts).slice(0, 5).map((x) => <div key={x.e.id} className="flex justify-between items-center py-1.5"><Who id={x.e.id} size={26} /><b>{x.pts}</b></div>)}</Card>
      </div>
    </div>
  )
}

function Kudos() {
  const s = useS()
  const { role } = useUi()
  return (
    <Form submit="Post" onSubmit={(a) => {
      update((d) => { d.posts.unshift({ id: uid('po'), from: PERSONAS[role], to: a.to, badge: a.badge, text: a.text, likes: [], at: day(0), points: Number(a.points) }) }, { action: 'Posted recognition', target: a.to }, 'Recognition posted to the feed and their profile')
      closeModal()
    }}>
      <Field label="Who"><Select name="to" options={active(s).filter((e) => e.id !== PERSONAS[role]).map((e) => [e.id, e.name])} /></Field>
      <Grid cols={2}>
        <Field label="Badge"><Select name="badge" options={BADGES} /></Field>
        <Field label="Points (optional)"><Select name="points" options={[['0', 'No points'], ['10', '10'], ['20', '20'], ['50', '50']]} /></Field>
      </Grid>
      <Field label="Message"><textarea name="text" rows={3} required /></Field>
    </Form>
  )
}

function Awards() {
  const s = useS()
  const { role } = useUi()
  const me = PERSONAS[role]
  return (
    <>
      <div className="mb-4"><Btn kind="primary" onClick={() => openModal('Nominate for an award', (
        <Form submit="Nominate" onSubmit={(a) => { update((d) => { d.nominations.push({ id: uid('nm'), award: 'Values award · Care', nominee: a.nominee, by: me, reason: a.reason, votes: [] }) }, { action: 'Nominated for award', target: a.nominee }, 'Nomination submitted'); closeModal() }}>
          <Field label="Nominee"><Select name="nominee" options={active(s).filter((e) => e.id !== me).map((e) => [e.id, e.name])} /></Field>
          <Field label="Why"><textarea name="reason" rows={3} required /></Field>
        </Form>
      ))}><Award size={15} /> Nominate</Btn></div>
      <Card title="Values award · Care · voting open" pad={false}>
        <Table head={['Nominee', 'Nominated by', 'Reason', 'Votes', '']} rows={s.nominations.map((n) => [<Who id={n.nominee} size={28} />, emp(s, n.by)?.name, n.reason, n.votes.length,
          <span className="flex gap-2">{!n.votes.includes(me) && <Btn kind="link" onClick={() => update((d) => { d.nominations.find((x) => x.id === n.id)!.votes.push(me) }, { action: 'Voted for nominee', target: n.nominee }, 'Vote recorded')}>Vote</Btn>}{role === 'hr' && <Btn kind="link" onClick={() => update((d) => { d.posts.unshift({ id: uid('po'), from: PERSONAS.hr, to: n.nominee, badge: 'Values award · Care', text: `Winner of this quarter’s Care award: ${n.reason}`, likes: [], at: day(0), points: 100 }); d.nominations = d.nominations.filter((x) => x.award !== n.award) }, { action: 'Selected award winner', target: n.nominee }, 'Winner announced in the feed')}>Select winner</Btn>}</span>])} empty="No nominations." />
      </Card>
    </>
  )
}

function Benefits() {
  const { role } = useUi()
  const perks = [['Supermarket gift cards', '5% off'], ['Travel and hotels', 'Up to 10% off'], ['Health insurance', 'Member rates'], ['Gym memberships', 'Discounted']]
  return (
    <Grid cols={2}>
      <Card title={<span className="flex items-center gap-2"><Gift size={18} /> Benefits</span>}>
        <p className="text-[13px] text-muted mb-3">Discounts through Perkline, a fictional benefits partner. Employees open a separate Perkline account with its own terms.</p>
        {perks.map(([t, v]) => <div key={t} className="flex justify-between py-2 border-b border-line last:border-0 text-[13.5px]"><span>{t}</span><Badge tone={2}>{v}</Badge></div>)}
        <div className="flex justify-between py-2 text-[13.5px]"><span>Grove venues · staff meal</span><Badge tone={0}>Company offer</Badge></div>
        <Btn className="mt-3"><ExternalLink size={15} /> Open Perkline (demo)</Btn>
      </Card>
      <Card title={<span className="flex items-center gap-2"><HeartHandshake size={18} /> Confidential support</span>}>
        <p className="text-[13.5px]">Harbour Wellbeing (fictional) provides free, confidential short-term counselling, 24 hours a day by phone, video, chat or in person.</p>
        <div className="flex flex-wrap gap-2 mt-3"><Btn kind="primary"><Phone size={15} /> Call 1800 000 000 (demo)</Btn><Btn><ExternalLink size={15} /> Book online</Btn></div>
        <Callout className="mt-4">Grove never sees who used the service or what was discussed. Your employer receives only anonymised totals by theme and channel.</Callout>
        {role === 'hr' && (
          <div className="mt-4">
            <h3 className="mb-2">Anonymised usage, last quarter</h3>
            <Grid cols={2}>
              <Stat label="Sessions" value={14} sub="Utilisation 4.1%" />
              <Donut size={110} data={[{ label: 'Phone', value: 6 }, { label: 'Video', value: 5 }, { label: 'Chat', value: 3 }]} />
            </Grid>
            <p className="text-[12.5px] text-muted mt-2">Top themes: work stress, family, financial.</p>
          </div>
        )}
      </Card>
    </Grid>
  )
}
