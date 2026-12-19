# Grove HR

**[Server-backed pilot and setup](WORKSPACE.md)** — Run the customer workspace locally with authentication, SQLite, company roles, leave approvals, Stripe test billing and Xero Payroll AU employee import. Use fictional data only.

## Public demo

**Marketing website:** [aceguy17.github.io/grove-hr/site/](https://aceguy17.github.io/grove-hr/site/) (static HTML and CSS in [`site/`](site/), with screenshots taken from this demo; the earlier indigo design is kept at [`site/classic/`](https://aceguy17.github.io/grove-hr/site/classic/)). Fonts: Inter and Fraunces (OFL).

**Customer admin console:** [aceguy17.github.io/grove-hr/console/](https://aceguy17.github.io/grove-hr/console/) (Grove Control, the vendor back office for managing the companies that subscribe to Grove; see below).

[Launch Grove](https://aceguy17.github.io/grove-hr/) or open `index.html` in a recent browser. The whole demo is one offline page: no server, no sign-in and no external calls. Every person, company and partner in it is fictional. Changes are saved in your browser only; use **Demo settings → Reset** to start again.

Grove is an original HR and workforce platform demo for Australian employers with 100 to 5,000 staff, multiple sites and a mix of salaried and shift workers.

## Try it in five minutes

1. Open **Guided demo** (any role). It follows one new starter, Harper Lee, through a signed offer, an expiring credential, a shift change, a payroll correction and a salary review. Each step sets up the scenario and opens the right screen as the right role, and the final table records who acted, what needed approval and whether anything was re-typed.
2. Use the **Viewing as** switch (top right) to move between the four roles. Navigation, records and figures change with the role.

| Role | Persona | Sees |
| --- | --- | --- |
| Employee | Mia Bennett, casual, Parramatta Venue | Own profile and self-service, shifts, time, learning, review, surveys, recognition, wellbeing |
| Line manager | Noah Martin, Venue Manager | Their team only (row-level access), roster and costs, approvals, onboarding, compliance, pay proposals |
| HR administrator | Priya Shah | Everything, including administration, benchmarks and nine-box |
| Payroll officer | Daniel Kim | Payroll integration, pay runs, payroll-owned field approvals |

## What’s covered

| Area | Highlights |
| --- | --- |
| HR Core and self-service | Positions carry department, location, entity, grade and required credentials. Self-service edits apply instantly or go for verification (bank details route to payroll). Transfers preview what changes automatically and what needs a decision. Each profile shows who can see it. |
| Org chart | Position hierarchy with vacancies, criticality and people holding two positions. HR can drag a position onto another to change its reporting line, after a preview of who gains and loses access, with undo and a guard against circular reporting. |
| Insights | Management pack with a consistent turnover definition (toggle internal transfers), reconciliation notes, plain-English data assistant that explains how it worked each answer out, report builder, dashboards, scheduling and hourly refresh timestamp. |
| Recruitment | Pipeline, AI-drafted adverts and interview guides (labelled), transparent screening scores with evidence, a warning when a mandatory criterion rejects too many applicants, background checks with fees, e-signature offers, talent pools, agency source, source and time-to-hire reports. |
| Onboarding and compliance | Workflows by department, location or entity; tasks for starter, manager, HR, IT and payroll with relative due dates; starter dashboard preview; delayed start and withdrawn offer handling; credential matrix with expiry, evidence and roster-risk warnings. |
| Rostering and time | Week roster with live cost (weekend, evening, casual loading and overtime), rules that warn or block (credentials, rest, shift length, leave, overlaps), sick call to open shift to compare replacements, publish, employee swaps, pick-ups and availability, clock-in by location or photo, timesheet variances resolved with reasons and version history. |
| Payroll | Pay run preparation and authorisation, STP / ABA / SuperStream outputs (simulated), field ownership, two-way sync with conflicts, failures, an outage simulation and idempotent replay. |
| Pay reviews | Salary benchmarks with confidence and explanation (current position or proposed description), budgets, policy colour flags, scenario modelling, batch letters, send to payroll with effective date, gender pay gap overall and by grade. |
| Performance | Configurable stages and timing, OKRs, self and manager scores, calculated or manual overall, 360 feedback with visibility set up front, check-ins with evidence, reopening. |
| Careers and succession | AI-drafted capability frameworks for HR approval, developmental assessments and recommended learning, critical-role heat map, successors and readiness, nine-box, aspirations questionnaire. |
| Learning | Assignment rules by department, location or position, course player with randomised quiz and pass mark, credentials awarded on completion, SCORM 1.2 import, library, course builder from slides or a prompt, versioned republishing, training matrix and export. |
| Engagement | Surveys with question bank, triggers, save-and-resume and anonymity thresholds, recognition feed with badges and points, awards with voting, benefits marketplace and a confidential wellbeing service with anonymised reporting. |
| Leave and calendar | Leave policies by entity, balances (annual, personal, long service) with pending days, who's-out grid, public holidays, and a company calendar with events, leave and work anniversaries. |
| Documents, letters and forms | Policies with read receipts and reminders, employee files with visa, passport and licence expiry alerts, e-signature requests, HR letter templates (issue and file, or self-service download), and a form designer with submissions. |
| Employee relations and offboarding | Confidential case files for complaints, grievances, warnings and commendations with timelines and outcomes. Resignation or exit checklist with asset returns, exit interview, final pay estimate and termination on completion. |
| Company feed | Announcements (pinned, notify everyone) and posts with likes and comments, also shown on every home page. |
| Payslips and pay components | Payslips per pay period on the profile and in Payroll, with download. Recurring or one-off allowances, deductions, bonuses, commissions and loan repayments. |
| Benefits | Plans with employer share, an open-enrolment window, enrol by cover tier, claims with HR approval and employer cost totals. |
| Live attendance | Who's working now, by kiosk, geofence, photo, web or biometric import; geofence radius, office IP allow list and project hours. Roster also copies last week, drags shifts between people and days, and exports CSV. |
| Operations | Expense claims with receipts, approval and pay-out; asset register with issue, return and history; help desk tickets routed to HR, payroll, IT or facilities; visitor pre-registration and sign-in with an on-site list. |
| Plan and modules | Add-on modules (payroll, rostering, performance, benefits, recruitment, letters, operations, learning) that hide their menu items when off, with a per-employee price estimate, an integrations catalogue and an optional HR budget. Recruitment adds a careers portal preview with screening questions and interview scheduling; Performance adds ad hoc reviews and reminders. |
| Appearance | Light and dark mode switch in the top bar. It follows the device setting on first visit and remembers your choice. |
| Administration | AI master and per-feature switches (everything still works with AI off), AI audit log comparing suggestions with final versions, admin assistant, API keys, webhooks and delivery retries, test environment, role permission matrix, SSO and MFA settings, full audit log, and a 60-day rollout tracker with before-and-after measures. |

## Simulation limits

Pay, tax and super figures are flat estimates, not award interpretation. Roster loadings are illustrative. AI features are rule-based stand-ins that run in the browser and are labelled as drafts. Background checks, e-signatures, emails, job boards, payroll engines and benefits are simulated; no data leaves the page.

## Source and build

The source is in [`app/`](app/) (React, TypeScript, Tailwind CSS, Vite). The build inlines everything into a single `index.html` at the repository root, which GitHub Pages serves.

```bash
cd app
npm install
npm run dev      # local development server
npm run build    # type-check, build, copy index.html to the repository root
npm run e2e      # browser test of the main flows (needs Google Chrome)
```

Sample portraits from [Random User](https://randomuser.me/photos). Inter font ([OFL](OFL.txt)) and Lucide icons ([licence](Lucide-LICENSE.txt)).

## Grove Control (customer admin console)

[`console/index.html`](console/index.html) is the back office Grove's own team uses to run customer accounts. Like the demo, it is one offline page with fictional data saved in your browser (**Reset** in the sidebar starts again). Source is in [`app/src/console/`](app/src/console/).

Sign in as one of four team roles to see what each may do: **Owner** (everything, including plans and team access), **Customer success** (new customers, trials, plan changes, customer admins), **Support** (tickets, customer admins, sign in as customer) and **Finance** (invoices, payments, refunds, suspend and cancel).

| Area | What you can do |
| --- | --- |
| Overview | MRR, ARR, paying customers, billable employees and overdue amounts; 12-month MRR chart; revenue by plan; a "needs attention" list (overdue invoices, trials ending, at-risk accounts, urgent tickets); annual renewals in the next 90 days |
| Customers | Search, filter by status, plan and success manager, sort, export CSV; create a customer with a 30-day trial or straight onto a paid plan |
| Customer record | Overview with health score breakdown and internal notes; subscription changes (plan, seats, monthly or annual, add-on modules, coupon, discount, negotiated price) with a live preview and prorated invoice or credit; invoices with mark paid, reminders, void, refund or credit, one-off charges and payment method; customer admin users (invite, resend, reset password, reset MFA, transfer ownership, remove); usage and module adoption; tickets; SSO, AI and sandbox switches; data export; activity timeline |
| Lifecycle | Extend or convert a trial, suspend with a reason, reactivate, cancel with a reason (optionally voiding unpaid invoices), delete a cancelled workspace after typing its name, and "sign in as customer" with a required reason that is written to the audit log |
| Billing | All invoices with GST, collected this month, awaiting payment, overdue, a dunning panel, "check for overdue", "run billing" for renewals due today, CSV export |
| Support | One queue for every customer, by priority; assign, change status and priority, reply or add internal notes |
| Plans & pricing | Edit plan prices, minimums and included modules; add-on prices; coupons |
| Team & access | Console team members, their roles and the permission matrix |
| Audit log | Every console action with who and when, searchable and exportable |

Build with `cd app && npm run build:console` (or `npm run build` for both pages) and check with `node scripts/e2e-console.cjs`.
