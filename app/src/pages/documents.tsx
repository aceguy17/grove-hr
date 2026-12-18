import { useState } from 'react'
import { Bell, Check, Download, FilePlus2, FileSignature, Mail, PenLine, Plus, Upload } from 'lucide-react'
import { active, annual, emp, ent, loc, posOf } from '../domain'
import { daysBetween, day, downloadText, fmt, fmtLong, money, stamp, uid } from '../lib'
import { PERSONAS } from '../seed'
import type { Doc, FormDef } from '../seed-extra'
import { update, useS, useUi } from '../store'
import { Badge, Btn, Callout, Card, closeModal, Field, Form, Grid, openModal, PageHead, Select, Stat, Status, Table, Tabs, Who } from '../ui'

export default function Documents() {
  const { role } = useUi()
  const s = useS()
  const lettersOn = s.modules.letters
  const tabs = role === 'hr' ? ['Files', 'Expiring documents', ...(lettersOn ? ['E-signature', 'HR letters', 'Forms'] : [])] : role === 'employee' || role === 'payroll' ? ['My documents', ...(lettersOn ? ['To sign', 'Forms', 'Request a letter'] : [])] : ['Files', 'Expiring documents', ...(lettersOn ? ['Forms'] : [])]
  const [tab, setTab] = useState(tabs[0])
  return (
    <>
      <PageHead title="Documents" sub="Company policies with read receipts, employee files with expiry alerts for visas, passports and licences, e-signature, HR letters and forms." />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'Files' && <Files />}
      {tab === 'My documents' && <Mine />}
      {tab === 'Expiring documents' && <Expiring />}
      {tab === 'E-signature' && <ESign />}
      {tab === 'To sign' && <ToSign />}
      {tab === 'HR letters' && <Letters />}
      {tab === 'Request a letter' && <RequestLetter />}
      {tab === 'Forms' && <Forms />}
    </>
  )
}

const expiryStatus = (d?: string) => (!d ? 'Current' : d < day(0) ? 'Expired' : daysBetween(day(0), d) <= 30 ? 'Expiring' : 'Current')

function Files() {
  const s = useS()
  const { role } = useUi()
  const staff = active(s).length
  const policies = s.docs.filter((d) => d.folder !== 'Employee')
  return (
    <>
      {role === 'hr' && <div className="mb-4"><Btn kind="primary" onClick={() => openModal('Upload company document', <UploadDoc />)}><Upload size={15} /> Upload</Btn></div>}
      <Card pad={false}>
        <Table head={['Document', 'Folder', 'Updated', 'Read receipts', '']} rows={policies.map((d) => [<b>{d.title}</b>, <Badge>{d.folder}</Badge>, fmt(d.updated), d.ack ? <span>{d.acks.length}/{staff} acknowledged</span> : <span className="text-muted">Not required</span>,
          role === 'hr' && d.ack ? <Btn kind="link" onClick={() => update((x) => { x.notices.unshift({ id: uid('no'), at: stamp(), to: 'employee', text: `Please read and acknowledge “${d.title}”.`, page: 'documents' }) }, { action: 'Sent acknowledgement reminder', target: d.title }, `Reminder sent to ${staff - d.acks.length} people`)}><Bell size={13} /> Remind</Btn> : null])} />
      </Card>
    </>
  )
}

function UploadDoc({ employeeId }: { employeeId?: string }) {
  return (
    <Form submit="Upload" onSubmit={(a) => {
      update((d) => { d.docs.unshift({ id: uid('d'), title: a.title, folder: (employeeId ? 'Employee' : a.folder) as Doc['folder'], employeeId, kind: a.kind || undefined, expires: a.expires || undefined, ack: a.ack === 'on', acks: [], updated: day(0) }) }, { action: 'Uploaded document', target: a.title }, 'Document uploaded')
      closeModal()
    }}>
      <Field label="Title"><input name="title" required /></Field>
      <Grid cols={2}>
        {employeeId ? <Field label="Type"><Select name="kind" options={['Passport', 'Visa', 'Licence', 'Contract', 'Certificate', 'Other']} /></Field> : <Field label="Folder"><Select name="folder" options={['Policies', 'Templates', 'Forms']} /></Field>}
        <Field label="Expiry date (optional)"><input type="date" name="expires" /></Field>
      </Grid>
      <Field label="File"><input type="file" /></Field>
      {!employeeId && <label className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name="ack" defaultChecked /> Ask everyone to acknowledge they’ve read it</label>}
    </Form>
  )
}

function Mine() {
  const s = useS()
  const { role } = useUi()
  const me = PERSONAS[role]
  const toAck = s.docs.filter((d) => d.ack && !d.acks.includes(me))
  const mine = s.docs.filter((d) => d.employeeId === me)
  return (
    <Grid cols={2}>
      <Card title="Policies to read">
        {toAck.length ? toAck.map((d) => <div key={d.id} className="flex items-center justify-between py-2 border-b border-line last:border-0 text-[13.5px]"><span>{d.title}</span><Btn kind="primary" onClick={() => update((x) => { x.docs.find((y) => y.id === d.id)!.acks.push(me) }, { action: 'Acknowledged policy', target: d.title }, 'Acknowledged. Thank you.')}><Check size={15} /> I’ve read this</Btn></div>) : <p className="text-muted text-[13px]">You’re up to date.</p>}
        <p className="text-[12px] text-muted mt-3">Read receipts are stored with the date and policy version.</p>
      </Card>
      <Card title="My files" action={<Btn onClick={() => openModal('Upload a document', <UploadDoc employeeId={me} />)}><Upload size={15} /> Upload</Btn>}>
        {mine.length ? mine.map((d) => <div key={d.id} className="flex items-center justify-between py-2 border-b border-line last:border-0 text-[13.5px]"><span>{d.title}</span>{d.expires ? <span className="text-right"><Status s={expiryStatus(d.expires)} /><span className="block text-[11px] text-muted">{fmt(d.expires)}</span></span> : <Badge>{d.kind}</Badge>}</div>) : <p className="text-muted text-[13px]">No files yet.</p>}
      </Card>
    </Grid>
  )
}

function Expiring() {
  const s = useS()
  const { role } = useUi()
  const docs = s.docs.filter((d) => d.expires).sort((a, b) => a.expires!.localeCompare(b.expires!))
  const count = (st: string) => docs.filter((d) => expiryStatus(d.expires) === st).length
  return (
    <>
      <Grid cols={3} className="mb-4">
        <Stat label="Expired" value={count('Expired')} tone={4} />
        <Stat label="Expiring in 30 days" value={count('Expiring')} tone={1} />
        <Stat label="Tracked documents" value={docs.length} />
      </Grid>
      <Callout className="mb-4">Visas with work conditions matter for rostering too: Ivy Brooks’ student visa limits her to 48 hours a fortnight. Credentials required by a position (RSA, forklift licence) are tracked under Compliance.</Callout>
      <Card pad={false}>
        <Table head={['Employee', 'Document', 'Type', 'Expires', 'Status', '']} rows={docs.map((d) => [<Who id={d.employeeId} size={28} />, d.title.split(' · ')[1] ?? d.title, d.kind, fmtLong(d.expires), <Status s={expiryStatus(d.expires)} />,
          <span className="flex gap-2">
            <Btn kind="link" onClick={() => update((x) => { x.notices.unshift({ id: uid('no'), at: stamp(), to: 'employee', text: `Your ${d.kind?.toLowerCase()} expires ${fmt(d.expires)}. Please upload the renewed document.`, page: 'documents' }) }, { action: 'Sent document expiry reminder', target: d.employeeId, detail: d.title }, 'Reminder sent')}><Bell size={13} /> Remind</Btn>
            {role === 'hr' && <Btn kind="link" onClick={() => update((x) => { const y = x.docs.find((z) => z.id === d.id)!; y.expires = new Date(new Date(y.expires! + 'T12:00').getTime() + 3 * 365 * 864e5).toISOString().slice(0, 10); y.updated = day(0) }, { action: 'Recorded renewed document', target: d.employeeId, detail: d.title }, 'Renewal recorded')}>Record renewal</Btn>}
          </span>])} />
      </Card>
    </>
  )
}

function ESign() {
  const s = useS()
  return (
    <>
      <div className="mb-4"><Btn kind="primary" onClick={() => openModal('Send for signature', (
        <Form submit="Send" onSubmit={(a) => { update((d) => { d.signs.unshift({ id: uid('sg'), doc: a.doc, employeeId: a.employeeId, status: 'Sent', sent: day(0) }); d.notices.unshift({ id: uid('no'), at: stamp(), to: 'employee', text: `“${a.doc}” is waiting for your signature.`, page: 'documents' }) }, { action: 'Sent document for e-signature', target: a.employeeId, detail: a.doc }, 'Sent for signature'); closeModal() }}>
          <Field label="Document"><input name="doc" defaultValue="Variation to employment contract" /></Field>
          <Field label="Signer"><Select name="employeeId" options={active(s).map((e) => [e.id, e.name])} value={PERSONAS.employee} /></Field>
        </Form>
      ))}><FileSignature size={15} /> Send for signature</Btn></div>
      <Card pad={false}>
        <Table head={['Document', 'Signer', 'Sent', 'Status', 'Signed']} rows={s.signs.map((x) => [x.doc, <Who id={x.employeeId} size={28} />, fmt(x.sent), <Status s={x.status === 'Viewed' ? 'Pending' : x.status} />, x.signedAt ? fmt(x.signedAt) : '—'])} />
      </Card>
    </>
  )
}

function ToSign() {
  const s = useS()
  const { role } = useUi()
  const me = emp(s, PERSONAS[role])!
  const mine = s.signs.filter((x) => x.employeeId === me.id)
  return (
    <Card pad={false}>
      <Table head={['Document', 'Sent', 'Status', '']} rows={mine.map((x) => [x.doc, fmt(x.sent), <Status s={x.status === 'Viewed' ? 'Pending' : x.status} />, x.status === 'Signed' ? null : <Btn kind="primary" onClick={() => openModal('Sign document', (
        <div className="space-y-3">
          <div className="rounded-xl border border-line p-4 text-[13px] h-40 overflow-auto bg-slate-50">{x.doc}. This is a demo document. In a live system the full document would appear here for you to read before signing.</div>
          <Field label="Type your full name to sign"><input id="sig" placeholder={me.name} /></Field>
          <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Later</Btn><Btn kind="primary" onClick={() => {
            const v = (document.getElementById('sig') as HTMLInputElement).value.trim()
            if (v.toLowerCase() !== me.name.toLowerCase()) return
            update((d) => { const y = d.signs.find((z) => z.id === x.id)!; y.status = 'Signed'; y.signedAt = day(0) }, { action: 'Signed document', target: me.id, detail: x.doc }, 'Signed. A copy is in your files.')
            closeModal()
          }}><PenLine size={15} /> Sign</Btn></div>
        </div>
      ))}>Review and sign</Btn>])} empty="Nothing to sign." />
    </Card>
  )
}

const TEMPLATES: Record<string, (s: ReturnType<typeof useS>, id: string) => string> = {
  'Employment verification': (s, id) => { const e = emp(s, id)!; const p = posOf(s, e); return `To whom it may concern,\n\nThis letter confirms that ${e.name} has been employed by ${ent(p.entityId)?.name} since ${fmtLong(e.start)} as ${p.title} on a ${e.type.toLowerCase()} basis, based at ${loc(p.locationId)?.name}.\n\nYours sincerely,\nPeople & Culture, Grove` },
  'Salary certificate': (s, id) => { const e = emp(s, id)!; const p = posOf(s, e); return `To whom it may concern,\n\nWe certify that ${e.name}, ${p.title}, receives ${e.payType === 'Salary' ? `an annual base salary of ${money(e.rate)}` : `an hourly rate of ${money(e.rate, 2)} (about ${money(annual(e))} a year at full-time hours)`}, plus superannuation.\n\nPeople & Culture, Grove` },
  'Experience letter': (s, id) => { const e = emp(s, id)!; const p = posOf(s, e); return `To whom it may concern,\n\n${e.name} worked with us as ${p.title} from ${fmtLong(e.start)}${e.end ? ` to ${fmtLong(e.end)}` : ' to date'}. During this time they ${p.description.charAt(0).toLowerCase() + p.description.slice(1)}\n\nWe wish them well.\nPeople & Culture, Grove` },
  'Promotion letter': (s, id) => { const e = emp(s, id)!; return `Dear ${e.name.split(' ')[0]},\n\nCongratulations. We are pleased to confirm your promotion, effective ${fmtLong(day(14))}. Your new terms are attached.\n\nPeople & Culture, Grove` },
}

function Letters() {
  const s = useS()
  const [tpl, setTpl] = useState('Employment verification')
  const [id, setId] = useState(PERSONAS.employee as string)
  const body = TEMPLATES[tpl](s, id)
  return (
    <Grid cols={2}>
      <Card title="Generate a letter">
        <div className="space-y-3">
          <Field label="Template"><Select value={tpl} onChange={setTpl} options={Object.keys(TEMPLATES)} /></Field>
          <Field label="Employee"><Select value={id} onChange={setId} options={s.employees.map((e) => [e.id, e.name])} /></Field>
          <pre className="whitespace-pre-wrap rounded-xl border border-line bg-slate-50 p-4 text-[13px] font-sans">{body}</pre>
          <div className="flex gap-2">
            <Btn onClick={() => downloadText(`${tpl} - ${emp(s, id)?.name}.txt`, body)}><Download size={15} /> Download</Btn>
            <Btn kind="primary" onClick={() => update((d) => { d.letters.unshift({ id: uid('lt'), template: tpl, employeeId: id, at: stamp(), by: 'Priya Shah', body }); d.docs.unshift({ id: uid('d'), title: `${emp(d, id)!.name} · ${tpl}`, folder: 'Employee', employeeId: id, kind: 'Letter', ack: false, acks: [], updated: day(0) }) }, { action: 'Issued HR letter', target: id, detail: tpl }, 'Letter issued and filed on their record')}><Mail size={15} /> Issue and file</Btn>
          </div>
        </div>
      </Card>
      <Card title="Issued letters" pad={false}>
        <Table head={['Letter', 'Employee', 'Issued']} rows={s.letters.map((l) => [l.template, emp(s, l.employeeId)?.name, fmt(l.at.slice(0, 10))])} empty="No letters issued yet." />
      </Card>
    </Grid>
  )
}

function RequestLetter() {
  const s = useS()
  const { role } = useUi()
  const me = PERSONAS[role]
  const [tpl, setTpl] = useState('Employment verification')
  const body = TEMPLATES[tpl](s, me)
  return (
    <Card title="Self-service letters">
      <div className="space-y-3 max-w-2xl">
        <Field label="Letter"><Select value={tpl} onChange={setTpl} options={['Employment verification', 'Salary certificate']} /></Field>
        <pre className="whitespace-pre-wrap rounded-xl border border-line bg-slate-50 p-4 text-[13px] font-sans">{body}</pre>
        <Btn kind="primary" onClick={() => { downloadText(`${tpl}.txt`, body); update((d) => { d.letters.unshift({ id: uid('lt'), template: tpl, employeeId: me, at: stamp(), by: 'Self-service', body }) }, { action: 'Generated self-service letter', detail: tpl }, 'Letter downloaded. HR can see it was issued.') }}><Download size={15} /> Download letter</Btn>
      </div>
    </Card>
  )
}

function Forms() {
  const s = useS()
  const { role } = useUi()
  const [sel, setSel] = useState(s.forms[0]?.id)
  const f = s.forms.find((x) => x.id === sel)
  return (
    <div className="grid lg:grid-cols-[280px_1fr] gap-4">
      <Card title="Forms">
        {s.forms.map((x) => <button key={x.id} type="button" onClick={() => setSel(x.id)} className={'w-full text-left rounded-lg px-3 py-2 text-[13.5px] ' + (x.id === sel ? 'bg-brand-50 text-brand-700 font-semibold' : 'hover:bg-slate-50')}>{x.name} <span className="text-muted">({x.submissions.length})</span></button>)}
        {role === 'hr' && <Btn className="mt-3 w-full" onClick={() => { const id = uid('fm'); update((d) => { d.forms.push({ id, name: 'New form', fields: [{ label: 'Your answer', type: 'text' }], submissions: [] }) }, { action: 'Created form' }); setSel(id) }}><FilePlus2 size={15} /> New form</Btn>}
      </Card>
      {f && (role === 'hr' ? <FormDesigner f={f} /> : <FillForm f={f} />)}
    </div>
  )
}

function FormDesigner({ f }: { f: FormDef }) {
  const s = useS()
  const edit = (fn: (x: FormDef) => void) => update((d) => fn(d.forms.find((y) => y.id === f.id)!), { action: 'Edited form', target: f.name })
  return (
    <div className="space-y-4">
      <Card title="Designer">
        <Field label="Form name"><input value={f.name} onChange={(e) => edit((x) => { x.name = e.target.value })} /></Field>
        <div className="space-y-2 mt-3">
          {f.fields.map((fl, i) => (
            <div key={i} className="flex gap-2">
              <input value={fl.label} onChange={(e) => edit((x) => { x.fields[i].label = e.target.value })} />
              <select className="!w-36" value={fl.type} onChange={(e) => edit((x) => { x.fields[i].type = e.target.value as 'text'; if (e.target.value === 'choice') x.fields[i].options = ['Option A', 'Option B'] })}>{['text', 'date', 'number', 'choice'].map((t) => <option key={t}>{t}</option>)}</select>
              <Btn kind="ghost" onClick={() => edit((x) => { x.fields.splice(i, 1) })}>✕</Btn>
            </div>
          ))}
          <Btn kind="link" onClick={() => edit((x) => { x.fields.push({ label: 'New question', type: 'text' }) })}><Plus size={13} /> Add field</Btn>
        </div>
      </Card>
      <Card title={`Submissions (${f.submissions.length})`} pad={false}>
        <Table head={['Employee', 'Submitted', ...f.fields.map((x) => x.label)]} rows={f.submissions.map((x) => [emp(s, x.employeeId)?.name, fmt(x.at), ...f.fields.map((fl) => x.values[fl.label] ?? '—')])} empty="No submissions yet." />
      </Card>
    </div>
  )
}

function FillForm({ f }: { f: FormDef }) {
  const { role } = useUi()
  return (
    <Card title={f.name}>
      <Form submit="Submit" onSubmit={(a) => { update((d) => { d.forms.find((x) => x.id === f.id)!.submissions.unshift({ employeeId: PERSONAS[role], at: day(0), values: a }) }, { action: 'Submitted form', target: f.name }, 'Form submitted to HR') }}>
        {f.fields.map((fl) => <Field key={fl.label} label={fl.label}>{fl.type === 'choice' ? <Select name={fl.label} options={fl.options ?? []} /> : <input name={fl.label} type={fl.type} required />}</Field>)}
      </Form>
    </Card>
  )
}
