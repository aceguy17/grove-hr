import { Plus } from 'lucide-react'
import { aud, mrr, MODULES } from '../domain'
import { update, useCan, useS } from '../store'
import type { Plan } from '../types'
import { Badge, Btn, Callout, Card, closeModal, Field, formData, Grid, Locked, openModal, PageHead, Table } from '../ui'

function EditPlan({ p }: { p: Plan }) {
  return (
    <form className="space-y-3" onSubmit={(e) => {
      const f = formData(e)
      const mods = MODULES.filter((m) => f['m-' + m.id] === 'on').map((m) => m.id)
      update((d) => { const x = d.plans.find((v) => v.id === p.id)!; x.price = Number(f.price); x.minSeats = Number(f.minSeats); x.blurb = f.blurb; x.modules = mods }, { action: 'Changed plan', target: p.name, detail: `${aud(p.price, true)} → ${aud(Number(f.price), true)}, ${mods.length} modules` }, `${p.name} plan saved`)
      closeModal()
    }}>
      <Callout tone="warn">Price changes apply to every {p.name} customer from their next invoice. Tell customers at least 30 days ahead.</Callout>
      <div className="grid grid-cols-2 gap-3">
        <Field label={p.id === 'enterprise' ? 'List price (starting point)' : 'Price per employee / month'}><input name="price" type="number" step="0.05" min="0" defaultValue={p.price} /></Field>
        <Field label="Minimum billable employees"><input name="minSeats" type="number" min="1" defaultValue={p.minSeats} /></Field>
      </div>
      <Field label="Description"><input name="blurb" defaultValue={p.blurb} /></Field>
      <div className="grid sm:grid-cols-2 gap-2">
        {MODULES.map((m) => <label key={m.id} className="flex items-center gap-2 text-ink font-normal"><input type="checkbox" name={'m-' + m.id} defaultChecked={p.modules.includes(m.id)} />{m.name}</label>)}
      </div>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" type="submit">Save plan</Btn></div>
    </form>
  )
}

export default function Plans() {
  const s = useS()
  const can = useCan('plans')
  const newCoupon = () => openModal('New coupon', (
    <form className="space-y-3" onSubmit={(e) => {
      const f = formData(e)
      const code = f.code.toUpperCase().replace(/\s+/g, '')
      update((d) => { d.coupons.unshift({ code, percent: Number(f.percent), months: Number(f.months), uses: 0, active: true }) }, { action: 'Created coupon', target: code, detail: `${f.percent}% for ${Number(f.months) ? f.months + ' months' : 'ever'}` }, `Coupon ${code} created`)
      closeModal()
    }}>
      <Field label="Code"><input name="code" required pattern="[A-Za-z0-9]{3,16}" placeholder="e.g. SPRING25" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Discount %"><input name="percent" type="number" min="1" max="50" defaultValue={10} /></Field>
        <Field label="Duration"><select name="months"><option value="3">3 months</option><option value="6">6 months</option><option value="12">12 months</option><option value="0">Forever</option></select></Field>
      </div>
      <div className="flex justify-end gap-2"><Btn onClick={closeModal}>Cancel</Btn><Btn kind="primary" type="submit">Create</Btn></div>
    </form>
  ))
  return (
    <>
      <PageHead title="Plans & pricing" sub="What customers can buy. Prices are AUD per billable employee per month, excluding GST. Annual billing saves 15%." />
      {!can && <div className="mb-4"><Locked what="plans and pricing" /></div>}
      <Grid cols={4} className="mb-4">
        {s.plans.map((p) => {
          const cs = s.customers.filter((c) => c.plan === p.id && c.status !== 'Cancelled')
          return (
            <Card key={p.id} title={p.name} action={can && <Btn kind="link" onClick={() => openModal(`Edit ${p.name}`, <EditPlan p={p} />)}>Edit</Btn>}>
              <p className="text-[26px] font-bold tracking-tight">{aud(p.price, p.price % 1 !== 0)}<span className="text-[13px] font-normal text-muted"> / employee{p.id === 'enterprise' && ' from'}</span></p>
              <p className="text-muted text-[13px] mb-3">{p.blurb}</p>
              <ul className="text-[13px] space-y-1 mb-3">
                <li>HR Core</li>
                {p.modules.map((m) => <li key={m}>{MODULES.find((x) => x.id === m)?.name}</li>)}
              </ul>
              <p className="text-[12.5px] text-muted border-t border-line pt-2">{cs.length} customers · {aud(cs.reduce((t, c) => t + mrr(s, c), 0))} MRR · min {p.minSeats} employees</p>
            </Card>
          )
        })}
      </Grid>
      <Grid cols={2}>
        <Card title="Add-on modules" pad={false}>
          <Table head={['Module', 'Price / employee', 'Included in']} rows={MODULES.map((m) => [m.name, aud(m.addon, true), s.plans.filter((p) => p.modules.includes(m.id)).map((p) => p.name).join(', ') || '—'])} />
        </Card>
        <Card title="Coupons" pad={false} action={can && <Btn kind="primary" onClick={newCoupon}><Plus size={14} /> New coupon</Btn>}>
          <Table head={['Code', 'Discount', 'Duration', 'Customers', '']} rows={s.coupons.map((k) => [
            <span className="font-mono font-semibold">{k.code}</span>, `${k.percent}%`, k.months ? `${k.months} months` : 'Forever', k.uses,
            <span className="flex items-center gap-2 justify-end">{k.active ? <Badge tone={2}>Active</Badge> : <Badge>Inactive</Badge>}{can && <Btn kind="ghost" onClick={() => update((d) => { const x = d.coupons.find((v) => v.code === k.code)!; x.active = !x.active }, { action: k.active ? 'Deactivated coupon' : 'Activated coupon', target: k.code })}>{k.active ? 'Deactivate' : 'Activate'}</Btn>}</span>,
          ])} />
        </Card>
      </Grid>
    </>
  )
}
