import { useState } from 'react'
import { GripVertical, Move, Undo2 } from 'lucide-react'
import { active, ent, grade, loc } from '../domain'
import { PERSONAS, type State } from '../seed'
import { update, useS, useUi } from '../store'
import type { Position } from '../types'
import { Avatar, Badge, Btn, Callout, Card, closeModal, cx, Field, Form, openModal, PageHead, Select, Table, Tabs } from '../ui'

/** Ids of every position below `id` in the hierarchy. */
const descendants = (s: State, id: string): Set<string> => {
  const out = new Set<string>()
  const walk = (pid: string) => s.positions.filter((x) => x.reportsTo === pid).forEach((x) => { out.add(x.id); walk(x.id) })
  walk(id)
  return out
}

const holdersOf = (s: State, pid: string) => active(s).filter((e) => e.positionId === pid || e.secondary?.positionId === pid)

/** Why `dragId` can't move under `targetId`, or undefined when it can. */
const blockReason = (s: State, dragId: string, targetId: string) =>
  dragId === targetId ? 'same' : descendants(s, dragId).has(targetId) ? 'A position can’t report to one of its own reports.' : s.positions.find((p) => p.id === dragId)?.reportsTo === targetId ? 'Already reports here.' : undefined

interface DragCtx { canEdit: boolean; dragId?: string; setDragId: (id?: string) => void; onDrop: (dragId: string, targetId: string) => void }

function Node({ s, p, depth, ctx }: { s: State; p: Position; depth: number; ctx: DragCtx }) {
  const holders = holdersOf(s, p.id)
  const kids = s.positions.filter((x) => x.reportsTo === p.id)
  const [open, setOpen] = useState(depth < 2)
  const [over, setOver] = useState(false)
  const reason = ctx.dragId ? blockReason(s, ctx.dragId, p.id) : 'idle'
  const valid = ctx.dragId && !reason
  const draggable = ctx.canEdit && !!p.reportsTo
  return (
    <li className="relative">
      <div
        data-pos={p.id}
        draggable={draggable}
        onDragStart={(e) => { e.dataTransfer.setData('text/plain', p.id); e.dataTransfer.effectAllowed = 'move'; ctx.setDragId(p.id) }}
        onDragEnd={() => { ctx.setDragId(undefined); setOver(false) }}
        onDragOver={(e) => { if (valid) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (!over) setOver(true) } }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); const id = e.dataTransfer.getData('text/plain') || ctx.dragId; if (id && !blockReason(s, id, p.id)) { setOpen(true); ctx.onDrop(id, p.id) } ctx.setDragId(undefined) }}
        title={ctx.dragId && reason && reason !== 'same' ? reason : draggable ? 'Drag onto another position to change who this reports to' : undefined}
        className={cx('flex items-center gap-3 rounded-xl border bg-white px-3 py-2.5 my-1.5 max-w-xl transition-colors',
          draggable && 'cursor-grab active:cursor-grabbing',
          ctx.dragId === p.id ? 'opacity-40 border-dashed border-brand-300' : over ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200' : valid ? 'border-brand-200 border-dashed' : 'border-line')}
      >
        {draggable && <GripVertical size={16} className="text-slate-300 -ml-1 shrink-0" />}
        <div className="flex -space-x-2">{holders.slice(0, 4).map((h) => <Avatar key={h.id} e={h} size={30} />)}</div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold truncate">{p.title}</div>
          <div className="text-[12px] text-muted truncate">{holders.length ? holders.map((h) => h.name + (h.secondary?.positionId === p.id ? ' (2nd role)' : '')).join(', ') : 'Vacant'} · {loc(p.locationId)?.name}</div>
        </div>
        {p.criticality >= 5 && <Badge tone={4}>Critical</Badge>}
        {!holders.length && <Badge tone={1}>Vacant</Badge>}
        {kids.length > 0 && <Btn kind="ghost" onClick={() => setOpen(!open)}>{open ? '−' : '+'} {kids.length}</Btn>}
      </div>
      {open && kids.length > 0 && <ul className="ml-6 pl-4 border-l border-dashed border-slate-300">{kids.map((k) => <Node key={k.id} s={s} p={k} depth={depth + 1} ctx={ctx} />)}</ul>}
    </li>
  )
}

function MoveConfirm({ dragId, targetId, onDone }: { dragId: string; targetId: string; onDone: (from?: string) => void }) {
  const s = useS()
  const p = s.positions.find((x) => x.id === dragId)!
  const to = s.positions.find((x) => x.id === targetId)!
  const from = s.positions.find((x) => x.id === p.reportsTo)
  const people = holdersOf(s, p.id)
  const below = [...descendants(s, p.id)].flatMap((id) => holdersOf(s, id))
  const oldMgr = from ? holdersOf(s, from.id)[0] : undefined
  const newMgr = holdersOf(s, to.id)[0]
  return (
    <div className="space-y-4 text-[13.5px]">
      <p><b>{p.title}</b> will report to <b>{to.title}</b> instead of <b>{from?.title ?? 'nobody'}</b>.</p>
      <div className="rounded-xl bg-emerald-50 p-3.5 text-emerald-900">
        <h3 className="mb-1.5">Changes automatically</h3>
        <ul className="list-disc pl-4 space-y-1">
          <li>{people.length ? `${people.map((h) => h.name).join(', ')} ${people.length > 1 ? 'move' : 'moves'} from ${oldMgr?.name ?? 'no manager'} to ${newMgr?.name ?? 'a vacant manager position'}.` : 'The position is vacant, so nobody changes manager today.'}</li>
          <li>{newMgr ? `${newMgr.name} gains access to ${people.length + below.length} record${people.length + below.length === 1 ? '' : 's'}` : 'Access passes up to the next filled manager position'}{oldMgr && oldMgr.id !== newMgr?.id ? `, and ${oldMgr.name} loses access to them.` : '.'}</li>
          {below.length > 0 && <li>{below.length} {below.length === 1 ? 'person' : 'people'} further down move with it.</li>}
          <li>Approvals, timesheets and team reports follow the new line.</li>
        </ul>
      </div>
      {(to.locationId !== p.locationId || to.entityId !== p.entityId) && <Callout tone="warn">The new manager is at {loc(to.locationId)?.name}{to.entityId !== p.entityId ? ' in a different employing entity' : ''}. Location, entity and cost centre stay as they are: use a transfer if people are actually moving.</Callout>}
      <div className="flex justify-end gap-2">
        <Btn onClick={closeModal}>Cancel</Btn>
        <Btn kind="primary" onClick={() => {
          update((d) => { d.positions.find((x) => x.id === dragId)!.reportsTo = targetId }, { action: 'Changed reporting line', target: p.title, detail: `${from?.title ?? '—'} → ${to.title}` }, `${p.title} now reports to ${to.title}`)
          closeModal()
          onDone(from?.id)
        }}>Move position</Btn>
      </div>
    </div>
  )
}

function EditPosition({ p }: { p: Position }) {
  const s = useS()
  return (
    <Form onSubmit={(a) => {
      if (a.reportsTo === p.id) return 'A position cannot report to itself.'
      if (a.reportsTo && descendants(s, p.id).has(a.reportsTo)) return 'A position can’t report to one of its own reports.'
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
  const [dragId, setDragId] = useState<string>()
  const [last, setLast] = useState<{ id: string; from?: string }>()
  const canEdit = role === 'hr'
  const rootId = role === 'manager' ? s.employees.find((e) => e.id === PERSONAS.manager)!.positionId : undefined
  const roots = rootId ? s.positions.filter((p) => p.id === rootId) : s.positions.filter((p) => !p.reportsTo)
  const ctx: DragCtx = { canEdit, dragId, setDragId, onDrop: (id, target) => openModal('Change reporting line', <MoveConfirm dragId={id} targetId={target} onDone={(from) => setLast({ id, from })} />) }
  const undo = () => {
    if (!last) return
    const p = s.positions.find((x) => x.id === last.id)!
    update((d) => { d.positions.find((x) => x.id === last.id)!.reportsTo = last.from }, { action: 'Undid reporting line change', target: p.title }, 'Move undone')
    setLast(undefined)
  }
  return (
    <>
      <PageHead title="Organisation" sub="Positions carry the department, location, entity, grade and required credentials. People inherit them when they’re appointed, so workflows, access and reports stay consistent.">
        {canEdit && last && <Btn onClick={undo}><Undo2 size={15} /> Undo last move</Btn>}
      </PageHead>
      <Tabs tabs={['Chart', 'Positions'] as const} value={tab} onChange={setTab} />
      {tab === 'Chart' ? (
        <>
          {canEdit ? <Callout className="mb-3 max-w-xl"><span className="inline-flex items-center gap-1"><Move size={14} /> Drag a position onto another to change who it reports to.</span> You’ll see who gains and loses access before anything changes. On a touch screen, use Positions → Edit.</Callout>
            : <p className="text-[13px] text-muted mb-3">Only HR administrators can change reporting lines.</p>}
          <ul>{roots.map((p) => <Node key={p.id} s={s} p={p} depth={0} ctx={ctx} />)}</ul>
        </>
      ) : (
        <Card pad={false}>
          <Table head={['Position', 'Department', 'Location', 'Entity', 'Grade', 'Requires', 'Holders', '']} rows={s.positions.map((p) => [
            <b>{p.title}</b>, p.dept, loc(p.locationId)?.name, ent(p.entityId)?.name.replace(' Pty Ltd', ''), grade(p.gradeId)?.name, p.requires.join(', ') || '—',
            active(s).filter((e) => e.positionId === p.id).length,
            canEdit ? <Btn kind="link" onClick={() => openModal('Edit position', <EditPosition p={p} />)}>Edit</Btn> : null,
          ])} />
        </Card>
      )}
    </>
  )
}
