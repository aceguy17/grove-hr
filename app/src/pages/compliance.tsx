import { useState } from 'react'
import { Bell, Download } from 'lucide-react'
import { active, emp, gaps, hasCred, loc, posOf, teamOf } from '../domain'
import { day, downloadText, fmt, stamp, toCsv, uid } from '../lib'
import { locations, PERSONAS } from '../seed'
import { update, useS, useUi } from '../store'
import { Btn, Callout, Card, Grid, PageHead, Select, Stat, Status, Table, Who } from '../ui'

export default function Compliance() {
  const s = useS()
  const { role } = useUi()
  const [site, setSite] = useState('All')
  const people = (role === 'manager' ? teamOf(s, PERSONAS.manager) : active(s)).filter((e) => site === 'All' || posOf(s, e).locationId === site)
  const names = [...new Set(people.flatMap((e) => posOf(s, e).requires))]
  const rows = people.map((e) => ({ e, g: gaps(s, e) }))
  const count = (st: string) => rows.reduce((a, r) => a + r.g.filter((x) => x.status === st).length, 0)
  const risk = s.shifts.filter((sh) => sh.employeeId && sh.needs && sh.date >= day(0) && !hasCred(emp(s, sh.employeeId)!, sh.needs, sh.date) && people.some((p) => p.id === sh.employeeId))
  const exportCsv = () => downloadText('grove-compliance.csv', toCsv([['Employee', 'Position', 'Location', 'Credential', 'Status', 'Expires'], ...rows.flatMap(({ e, g }) => g.map((x) => [e.name, posOf(s, e).title, loc(posOf(s, e).locationId)?.name, x.name, x.status, x.expires ?? '']))]), 'text/csv')
  const remind = (id: string, what: string) => update((d) => { d.notices.unshift({ id: uid('no'), at: stamp(), to: 'employee', text: `Reminder: please upload a current ${what}.`, page: 'me' }) }, { action: 'Sent credential reminder', target: id, detail: what }, 'Reminder sent')
  return (
    <>
      <PageHead title="Compliance" sub="Credentials and certificates each position requires, with expiry tracking and evidence on file. Course completions are tracked separately in Learning.">
        <Btn onClick={exportCsv}><Download size={15} /> Export evidence report</Btn>
      </PageHead>
      <Grid cols={4} className="mb-4">
        <Stat label="Missing" value={count('Missing')} tone={4} />
        <Stat label="Expired" value={count('Expired')} tone={4} />
        <Stat label="Expiring within 30 days" value={count('Expiring')} tone={1} />
        <Stat label="No evidence uploaded" value={count('No evidence')} tone={1} />
      </Grid>
      {risk.length > 0 && (
        <Callout tone="warn" className="mb-4">
          <b>Roster risk:</b> {risk.map((sh) => `${emp(s, sh.employeeId)?.name} is rostered on ${fmt(sh.date)} but their ${sh.needs} won’t be current`).join('; ')}. The roster manager has been warned so the shift can be changed in time.
        </Callout>
      )}
      <div className="w-56 mb-3"><Select value={site} onChange={setSite} options={[['All', 'All sites'], ...locations.map((l) => [l.id, l.name] as [string, string])]} /></div>
      <Card pad={false}>
        <Table head={['Employee', ...names, '']} rows={rows.map(({ e, g }) => [
          <Who id={e.id} />,
          ...names.map((n) => { const x = g.find((y) => y.name === n); return x ? <span title={x.expires ? 'Expires ' + fmt(x.expires) : ''}><Status s={x.status} />{x.expires && <span className="block text-[11px] text-muted mt-0.5">{fmt(x.expires, { day: 'numeric', month: 'short', year: '2-digit' })}</span>}</span> : <span className="text-slate-300">n/a</span> }),
          g.some((x) => x.status !== 'Current') ? <Btn kind="link" onClick={() => remind(e.id, g.find((x) => x.status !== 'Current')!.name)}><Bell size={13} /> Remind</Btn> : null,
        ])} />
      </Card>
    </>
  )
}
