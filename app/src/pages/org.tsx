import { useState } from 'react'
import { active, ent, grade, loc } from '../domain'
import { PERSONAS, type State } from '../seed'
import { update, useS, useUi } from '../store'
import type { Position } from '../types'
import { Avatar, Badge, Btn, Card, closeModal, Field, Form, openModal, PageHead, Select, Table, Tabs } from '../ui'

function Node({ s, p, depth }: { s: State; p: Position; depth: number }) {
  const holders = active(s).filter((e) => e.positionId === p.id || e.secondary?.positionId === p.id)
  const kids = s.positions.filter((x) => x.reportsTo === p.id)
  const [open, setOpen] = useState(depth < 2)
  return (
    <li className="relative">
      <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 my-1.5 max-w-xl">
        <div className="flex -space-x-2">{holders.slice(0, 4).map((h) => <Avatar key={h.id} e={h} size={30} />)}</div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold truncate">{p.title}</div>
          <div className="text-[12px] text-muted truncate">{holders.length ? holders.map((h) => h.name + (h.secondary?.positionId === p.id ? ' (2nd role)' : '')).join(', ') : 'Vacant'} · {loc(p.locationId)?.name}</div>
        </div>
        {p.criticality >= 5 && <Badge tone={4}>Critical</Badge>}
        {!holders.length && <Badge tone={1}>Vacant</Badge>}
        {kids.length > 0 && <Btn kind="ghost" onClick={() => setOpen(!open)}>{open ? '−' : '+'} {kids.length}</Btn>}
      </div>
      {open && kids.length > 0 && <ul className="ml-6 pl-4 border-l border-dashed border-slate-300">{kids.map((k) => <Node key={k.id} s={s} p={k} depth={depth + 1} />)}</ul>}
    </li>
  )
}

function EditPosition({ p }: { p: Position }) {
  const s = useS()
  return (
    <Form onSubmit={(a) => {
      if (a.reportsTo === p.id) return 'A position cannot report to itself.'
      update((d) => { Object.assign(d.positions.find((x) => x.id === p.id)!, { title: a.title, reportsTo: a.reportsTo || undefined, criticality: Number(a.criticality), requires: a.requires.split(',').map((x) => x.trim()).filter(Boolean) }) }, { action: 'Edited position', target: p.title }, 'Position updated')
      closeModal()
    }}>
      <Field label="Title"><input name="title" defaultValue={p.title} required /></Field>
      <Field label="Reports to"><Select name="reportsTo" value={p.reportsTo ?? ''} options={[['', '— Top of organisation'], ...s.positions.filter((x) => x.id !== p.id).map((x) => [x.id, x.title] as [string, string])]} /></Field>
      <Field label="Criticality (1–5)"><input type="number" name="criticality" min="1" max="5" defaultValue={p.criticality} /></Field>
      <Field label="Required credentials (comma separated)"><input name="requires" defaultValue={p.requires.join(', ')} /></Field>
    </Form>
  )
}

export default function Org() {
  const s = useS()
  const { role } = useUi()
  const [tab, setTab] = useState<'Chart' | 'Positions'>('Chart')
  const rootId = role === 'manager' ? s.employees.find((e) => e.id === PERSONAS.manager)!.positionId : undefined
  const roots = rootId ? s.positions.filter((p) => p.id === rootId) : s.positions.filter((p) => !p.reportsTo)
  return (
    <>
      <PageHead title="Organisation" sub="Positions carry the department, location, entity, grade and required credentials. People inherit them when they’re appointed, so workflows, access and reports stay consistent." />
      <Tabs tabs={['Chart', 'Positions'] as const} value={tab} onChange={setTab} />
      {tab === 'Chart' ? (
        <ul>{roots.map((p) => <Node key={p.id} s={s} p={p} depth={0} />)}</ul>
      ) : (
        <Card pad={false}>
          <Table head={['Position', 'Department', 'Location', 'Entity', 'Grade', 'Requires', 'Holders', '']} rows={s.positions.map((p) => [
            <b>{p.title}</b>, p.dept, loc(p.locationId)?.name, ent(p.entityId)?.name.replace(' Pty Ltd', ''), grade(p.gradeId)?.name, p.requires.join(', ') || '—',
            active(s).filter((e) => e.positionId === p.id).length,
            role === 'hr' ? <Btn kind="link" onClick={() => openModal('Edit position', <EditPosition p={p} />)}>Edit</Btn> : null,
          ])} />
        </Card>
      )}
    </>
  )
}
