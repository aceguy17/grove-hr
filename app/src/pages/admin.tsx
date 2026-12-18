import { useState } from 'react'
import { Download, KeyRound, Plus, RefreshCw, Search, Sparkles } from 'lucide-react'
import { active, credStatus, emp, gaps } from '../domain'
import { day, daysBetween, downloadText, fmtStamp, stamp, toCsv, uid } from '../lib'
import { ROLE_LABEL, update, useS } from '../store'
import type { AiLog, Role } from '../types'
import { Catalogue, HrBudget, PlanModules } from './hub'
import { AiTag, Badge, Btn, Callout, Card, closeModal, cx, Field, Form, Grid, openModal, PageHead, Select, Stat, Status, Table, Tabs } from '../ui'

export default function Admin() {
  const [tab, setTab] = useState('AI')
  return (
    <>
      <PageHead title="Administration" sub="AI controls, integrations, access, the audit trail and rollout tracking." />
      <Tabs tabs={['AI', 'Plan & modules', 'Integrations', 'Access & security', 'Audit log', 'HR budget', 'Rollout']} value={tab} onChange={setTab} />
      {tab === 'Plan & modules' && <PlanModules />}
      {tab === 'HR budget' && <HrBudget />}
      {tab === 'AI' && <Ai />}
      {tab === 'Integrations' && <Integrations />}
      {tab === 'Access & security' && <Access />}
      {tab === 'Audit log' && <Audit />}
      {tab === 'Rollout' && <Rollout />}
    </>
  )
}

const FEATURES: [string, string, string][] = [
  ['recruitment', 'Hiring', 'Advert drafts, interview guides and screening scores'],
  ['insights', 'Workforce analysis', 'Plain-English questions with visual answers'],
  ['learning', 'Learning and skills', 'Course drafts and capability frameworks'],
  ['pay', 'Pay and planning', 'Salary benchmarks'],
  ['assist', 'Admin assistant', 'Answers administrator questions from help articles'],
]

const HELP: [RegExp, string, string][] = [
  [/roster|shift|rest/, 'Roster rules', 'Administration doesn’t hold roster rules. Open Roster → Rules to set minimum rest, maximum shift length and whether each rule warns or blocks.'],
  [/workflow|onboard/, 'Onboarding workflows', 'Open Onboarding → Workflows. The first workflow whose department, location and entity conditions match the starter’s position is used.'],
  [/payroll|sync|conflict/, 'Payroll sync', 'Open Payroll → Integration. Conflicts appear when both systems change a field. Field ownership decides which value should win.'],
  [/ai|turn off|disable/, 'Switching AI off', 'Use the switch on this page. Core workflows keep working: adverts, frameworks and reports can all be written manually.'],
]

function Ai() {
  const s = useS()
  const [q, setQ] = useState('How do I change the minimum rest between shifts?')
  const [a, setA] = useState<[string, string]>()
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2>AI features</h2><p className="text-[13px] text-muted">When switched off, every workflow still works manually. AI output is always labelled as a draft and logged below.</p></div>
          <label className="flex items-center gap-2 font-semibold text-ink"><input type="checkbox" checked={s.ai.enabled} onChange={() => update((d) => { d.ai.enabled = !d.ai.enabled }, { action: s.ai.enabled ? 'Switched AI off' : 'Switched AI on' }, s.ai.enabled ? 'AI switched off for everyone' : 'AI switched on')} /> AI enabled</label>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-2 mt-4">
          {FEATURES.map(([k, t, d]) => (
            <label key={k} className={cx('flex gap-3 rounded-xl border border-line p-3 font-normal text-ink', !s.ai.enabled && 'opacity-50')}>
              <input type="checkbox" disabled={!s.ai.enabled} checked={s.ai.features[k]} onChange={() => update((x) => { x.ai.features[k] = !x.ai.features[k] }, { action: `Toggled AI feature ${t}` })} />
              <span><b>{t}</b><span className="block text-[12px] text-muted">{d}</span></span>
            </label>
          ))}
        </div>
      </Card>
      {s.ai.enabled && s.ai.features.assist && (
        <Card title={<span className="flex items-center gap-2"><Sparkles size={16} /> Admin assistant</span>}>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const hit = HELP.find(([r]) => r.test(q.toLowerCase())); setA(hit ? [hit[1], hit[2]] : ['No matching article', 'I couldn’t find a help article for that. Try rephrasing, or check with your Grove administrator.']) }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} /><Btn kind="primary" type="submit">Ask</Btn>
          </form>
          {a && <div className="mt-3 rounded-xl bg-brand-50 p-3 text-[13.5px]"><AiTag /> <p className="mt-2">{a[1]}</p><p className="text-[12px] text-muted mt-1">Source: Help article “{a[0]}”. Check against your own configuration.</p></div>}
        </Card>
      )}
      <Card title="AI audit log" pad={false}>
        <Table head={['When', 'Feature', 'User', 'Suggestion', 'Outcome', '']} rows={s.ai.log.slice(0, 30).map((l) => [<span className="text-[12.5px] whitespace-nowrap">{fmtStamp(l.at)}</span>, l.feature, l.user, <span className="text-[12.5px] block max-w-80 truncate">{l.suggestion}</span>, l.edited ? <Badge tone={1}>Edited by a person</Badge> : l.accepted ? <Badge tone={2}>Accepted</Badge> : <Badge>Shown</Badge>, l.final ? <Btn kind="link" onClick={() => openModal('Suggestion and final version', <Compare l={l} />, true)}>Compare</Btn> : null])} />
      </Card>
    </div>
  )
}

function Compare({ l }: { l: AiLog }) {
  return (
    <Grid cols={2}>
      <div><h3 className="mb-2 flex items-center gap-2">AI suggestion <AiTag /></h3><p className="rounded-xl bg-slate-50 p-3 text-[13px] whitespace-pre-wrap">{l.suggestion}</p></div>
      <div><h3 className="mb-2">Final version</h3><p className="rounded-xl bg-emerald-50 p-3 text-[13px] whitespace-pre-wrap">{l.final}</p></div>
    </Grid>
  )
}

function Integrations() {
  const s = useS()
  const [keys, setKeys] = useState([{ name: 'Finance reporting', key: 'grv_live_••••••••3f9a', created: day(-200), scopes: 'employees:read, positions:read' }])
  return (
    <div className="space-y-4">
      {s.sandbox && <Callout tone="warn">You are in the test environment. Changes and webhook deliveries here don’t affect live data.</Callout>}
      <Card title="Environment" action={<label className="flex items-center gap-2 text-ink font-semibold"><input type="checkbox" checked={s.sandbox} onChange={() => update((d) => { d.sandbox = !d.sandbox }, { action: s.sandbox ? 'Left test environment' : 'Switched to test environment' })} /> Use test environment</label>}>
        <p className="text-[13px] text-muted">REST API with JSON, webhooks for events, administrator logs and a test environment for validating connections. Every integration needs an agreed field list and an owner.</p>
      </Card>
      <Catalogue />
      <Card title="API keys" action={<Btn onClick={() => setKeys([...keys, { name: 'New integration', key: 'grv_' + (s.sandbox ? 'test' : 'live') + '_••••••••' + Math.random().toString(16).slice(2, 6), created: day(0), scopes: 'employees:read' }])}><KeyRound size={15} /> Create key</Btn>} pad={false}>
        <Table head={['Name', 'Key', 'Scopes', 'Created']} rows={keys.map((k) => [k.name, <code className="text-[12px]">{k.key}</code>, k.scopes, k.created])} />
      </Card>
      <Card title="Webhooks" pad={false} action={<Btn onClick={() => openModal('Add webhook', <Form onSubmit={(a) => { update((d) => { d.webhooks.push({ id: uid('wh'), url: a.url, events: a.events.split(',').map((x) => x.trim()), active: true }) }, { action: 'Added webhook', target: a.url }, 'Webhook added'); closeModal() }}><Field label="URL"><input name="url" defaultValue="https://example.com/hooks/grove" /></Field><Field label="Events"><input name="events" defaultValue="employee.updated, employee.terminated" /></Field></Form>)}><Plus size={15} /> Add</Btn>}>
        <Table head={['Endpoint', 'Events', 'Status']} rows={s.webhooks.map((w) => [<code className="text-[12px]">{w.url}</code>, w.events.join(', '), <Status s={w.active ? 'Active' : 'Closed'} />])} />
      </Card>
      <Card title="Recent deliveries" pad={false} action={<Btn onClick={() => update((d) => { d.deliveries.unshift({ id: uid('dl'), at: stamp(), hook: 'wh-1', event: 'employee.updated', status: 'Failed', code: 503 }) }, { action: 'Simulated failed webhook' }, 'A delivery failed (503). Retry it below.')}>Simulate failure</Btn>}>
        <Table head={['When', 'Event', 'Endpoint', 'Response', 'Status', '']} rows={s.deliveries.slice(0, 15).map((x) => [fmtStamp(x.at), x.event, s.webhooks.find((w) => w.id === x.hook)?.url.replace('https://', ''), x.code, <Status s={x.status} />, x.status === 'Failed' ? <Btn kind="link" onClick={() => update((d) => { const y = d.deliveries.find((z) => z.id === x.id)!; y.status = 'Retried'; y.code = 200 }, { action: 'Retried webhook delivery' }, 'Delivered on retry')}><RefreshCw size={13} /> Retry</Btn> : null])} />
      </Card>
    </div>
  )
}

const PERMS: [string, Record<Role, string>][] = [
  ['Own profile and self-service', { employee: 'Edit', manager: 'Edit', hr: 'Edit', payroll: 'Edit' }],
  ['Team records (reporting line)', { employee: '—', manager: 'View', hr: 'Edit', payroll: 'View' }],
  ['Bank and pay details', { employee: 'Own', manager: '—', hr: 'View', payroll: 'Edit' }],
  ['Recruitment', { employee: '—', manager: 'Own vacancies', hr: 'Edit', payroll: '—' }],
  ['Roster and timesheets', { employee: 'Own', manager: 'Team', hr: 'Edit', payroll: 'View approved' }],
  ['Payroll integration', { employee: '—', manager: '—', hr: 'View', payroll: 'Edit' }],
  ['Salary benchmarks and nine-box', { employee: '—', manager: '—', hr: 'View', payroll: '—' }],
  ['Insights', { employee: '—', manager: 'Team rows only', hr: 'All', payroll: 'All' }],
  ['Administration and AI settings', { employee: '—', manager: '—', hr: 'Edit', payroll: '—' }],
]

function Access() {
  const s = useS()
  const sec = s.security
  const toggle = (k: keyof typeof sec, label: string) => update((d) => { d.security[k] = !d.security[k] }, { action: `Changed security setting: ${label}` }, 'Security setting saved')
  return (
    <div className="space-y-4">
      <Card title="Role permissions" pad={false}>
        <Table head={['Capability', ...(Object.keys(ROLE_LABEL) as Role[]).map((r) => ROLE_LABEL[r])]} rows={PERMS.map(([cap, p]) => [cap, ...(Object.keys(ROLE_LABEL) as Role[]).map((r) => <span className={p[r] === '—' ? 'text-slate-300' : ''}>{p[r]}</span>)])} />
        <p className="text-[12.5px] text-muted p-4">Manager access follows the position hierarchy, so a transfer changes who can see a record on the effective date. Open any profile’s Access tab to check.</p>
      </Card>
      <Grid cols={2}>
        <Card title="Sign-in">
          {([['sso', 'Single sign-on through your identity provider'], ['mfaPrivileged', 'Multi-factor authentication for HR, payroll and admins'], ['mfaEveryone', 'Multi-factor authentication for all employees']] as const).map(([k, t]) => (
            <label key={k} className="flex items-center gap-3 py-2 text-ink font-normal text-[13.5px]"><input type="checkbox" checked={sec[k]} onChange={() => toggle(k, t)} /> {t}</label>
          ))}
          <p className="text-[12px] text-muted mt-2">Employees using single sign-on get login help from their own administrator.</p>
        </Card>
        <Card title="Data protection (demo configuration)">
          <ul className="text-[13px] space-y-1.5">
            <li>Hosting region: Australia</li><li>Encryption at rest: AES-256 · in transit: TLS 1.2+</li><li>Backups: daily, encrypted, separate customer database</li><li>Uptime target: 99.5% per year</li>
          </ul>
          <p className="text-[12px] text-muted mt-3">Illustrative settings for the demo. Confirm each partner’s data location, retention and export arrangements separately.</p>
        </Card>
      </Grid>
    </div>
  )
}

function Audit() {
  const s = useS()
  const [q, setQ] = useState('')
  const [role, setRole] = useState('All')
  const list = s.audit.filter((a) => (role === 'All' || a.role === role) && (a.action + ' ' + (a.target ?? '') + ' ' + a.actor + ' ' + (a.detail ?? '')).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative"><Search size={15} className="absolute left-3 top-2.5 text-muted" /><input className="!pl-9 !w-64" placeholder="Search actions" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="w-48"><Select value={role} onChange={setRole} options={[['All', 'All roles'], ...(Object.keys(ROLE_LABEL) as Role[]).map((r) => [r, ROLE_LABEL[r]] as [string, string])]} /></div>
        <Btn onClick={() => downloadText('grove-audit.csv', toCsv([['When', 'Actor', 'Role', 'Action', 'Target', 'Detail'], ...list.map((a) => [a.at, a.actor, a.role, a.action, emp(s, a.target)?.name ?? a.target ?? '', a.detail ?? ''])]), 'text/csv')}><Download size={15} /> Export</Btn>
      </div>
      <Card pad={false}>
        <Table head={['When', 'Who', 'Action', 'Record', 'Detail']} rows={list.slice(0, 200).map((a) => [<span className="whitespace-nowrap text-[12.5px]">{fmtStamp(a.at)}</span>, <span>{a.actor} <span className="text-muted text-[12px]">({ROLE_LABEL[a.role]})</span></span>, a.action, emp(s, a.target)?.name ?? a.target ?? '—', <span className="text-[12.5px] text-muted">{a.detail}</span>])} />
      </Card>
    </>
  )
}

const PHASES: [string, string[]][] = [
  ['Preparation', ['Name project lead, process owners and test users', 'Reconcile employee IDs, positions and reporting lines', 'Remove duplicate records', 'Supply minimum data (by day 30)']],
  ['Configuration and testing', ['Review workflows and access', 'Test hiring, transfers, absences and reporting with real examples', 'Log defects and agree sign-off', 'User acceptance testing']],
  ['Launch and follow-up', ['Publish employee guidance', 'Set escalation routes and a backup administrator', 'Check early transactions', 'Review after the first full operating cycle']],
]

function Rollout() {
  const s = useS()
  const [done, setDone] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem('grove-rollout') ?? '{}') } catch { return { 'Name project lead, process owners and test users': true } } })
  const kickoff = day(-23)
  const elapsed = daysBetween(kickoff, day(0))
  const toggle = (k: string) => { const n = { ...done, [k]: !done[k] }; setDone(n); localStorage.setItem('grove-rollout', JSON.stringify(n)) }
  const overdueCreds = active(s).reduce((a, e) => a + gaps(s, e).filter((g) => g.status === 'Expired' || g.status === 'Missing').length, 0)
  const metrics: [string, string, string][] = [
    ['Elapsed hiring time', '8 weeks', `${Math.round(s.candidates.filter((c) => c.stage === 'Offer' || c.stage === 'Hired').reduce((a, c) => a + daysBetween(c.applied, day(0)), 0) / Math.max(1, s.candidates.filter((c) => c.stage === 'Offer' || c.stage === 'Hired').length) / 7 * 10) / 10} weeks`],
    ['Administrator minutes per starter', '95 min', '25 min'],
    ['Overdue or missing credentials', '14', String(overdueCreds)],
    ['Payroll corrections per run', '6', String(s.corrections.length)],
  ]
  return (
    <div className="space-y-4">
      <Grid cols={3}>
        <Stat label="Days since kickoff" value={elapsed} sub="Target: ready to roll out by day 60" tone={elapsed > 60 ? 4 : 3} />
        <Stat label="Checklist complete" value={`${Object.values(done).filter(Boolean).length}/${PHASES.flatMap((p) => p[1]).length}`} tone={2} />
        <Stat label="Expiring credentials now" value={active(s).reduce((a, e) => a + e.credentials.filter((c) => credStatus(c.expires) === 'Expiring').length, 0)} tone={1} />
      </Grid>
      <Grid cols={3}>
        {PHASES.map(([phase, items]) => (
          <Card key={phase} title={phase}>
            {items.map((i) => <label key={i} className="flex items-start gap-2 py-1.5 text-ink font-normal text-[13.5px]"><input type="checkbox" className="mt-0.5" checked={!!done[i]} onChange={() => toggle(i)} /> {i}</label>)}
          </Card>
        ))}
      </Grid>
      <Card title="Before and after" pad={false}>
        <Table head={['Measure', 'Baseline (before launch)', 'Now']} rows={metrics.map(([m, b, n]) => [m, b, <b>{n}</b>])} />
        <p className="text-[12.5px] text-muted p-4">Compare the same types of roles and sites. Keep staff effort separate from total elapsed time so improvements are meaningful.</p>
      </Card>
    </div>
  )
}
