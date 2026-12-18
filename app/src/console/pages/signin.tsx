import { ShieldCheck } from 'lucide-react'
import { useS, useStore } from '../store'
import { Initials } from '../ui'

const ROLE_HELP: Record<string, string> = {
  Owner: 'Full access, including plans, pricing and team access',
  'Customer success': 'Subscriptions, trials, customer users and support',
  Support: 'Tickets, customer users and sign in as customer',
  Finance: 'Invoices, payments, credits, suspension and cancellation',
}

export default function SignIn() {
  const s = useS()
  const signIn = useStore((x) => x.signIn)
  return (
    <div className="min-h-screen grid place-items-center p-6 bg-canvas">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-6">
          <span className="h-11 w-11 rounded-xl bg-brand-600 text-white grid place-items-center"><ShieldCheck size={24} /></span>
          <div>
            <h1 className="!text-[22px]">Grove Control</h1>
            <p className="text-muted">The back office for Grove HR customer accounts</p>
          </div>
        </div>
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
          <h2 className="mb-1">Sign in as a team member</h2>
          <p className="text-muted text-[13px] mb-4">This is a demo. Pick a role to see what it can do; a real console would use your company SSO with MFA.</p>
          <div className="space-y-2">
            {s.staff.map((st) => (
              <button key={st.id} type="button" onClick={() => signIn(st.id)} className="w-full flex items-center gap-3 rounded-xl border border-line px-3.5 py-3 text-left hover:border-brand-200 hover:bg-brand-50">
                <Initials name={st.name} />
                <span className="min-w-0">
                  <span className="block font-semibold">{st.name} <span className="text-muted font-normal">· {st.role}</span></span>
                  <span className="block text-[12.5px] text-muted">{ROLE_HELP[st.role]}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
        <p className="text-center text-[12px] text-muted mt-4">All customers, people and figures are fictional. <a className="text-brand-600 hover:underline" href="../">Open the Grove HR demo</a></p>
      </div>
    </div>
  )
}
