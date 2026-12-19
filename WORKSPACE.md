# Grove HR server pilot

Use fictional data only. This is a single-server pilot with real account sign-in and a persistent database. The demo, public marketing pages and Grove Control continue to use their original data. No seeded records, role switcher or impersonation tools are connected to the pilot.

## Start on one machine

Use Node 26 and npm. Run the following from the repository root.

```sh
cd app
npm ci
npm run build:workspace
npm start
```

Open [trial sign-up](http://localhost:4177/) or the [local marketing site](http://localhost:4177/site/). Use exactly the configured origin, including the host and port. The pilot binds to loopback by default. Later starts only need `npm start` unless the front end changed. The separate `npm run build` command updates the static demo and console.

The default database is `~/.grove-hr/grove.sqlite`. The schema is created automatically. Set GROVE_DATA to a private persistent directory outside version control to change it. SQLite uses write-ahead logging. Stop the service before copying the directory or use a consistent SQLite backup and verify restoration before relying on it. Avoid network or cloud-synced database folders.

## Walkthrough

1. Create a workspace with a unique ID such as lake-clinic. Keep the ID with the owner's email and password for [sign-in](http://localhost:4177/?login). Trial access lasts 14 days.
2. Add an employee under People. Select Invite and copy the link privately. Anyone with the link can claim that account. It expires after 24 hours. Each replacement cancels the previous invitation. No mail is sent.
3. Open the invitation in a separate browser profile or private window. Set the employee password, then request leave. Refresh the owner's overview and approve it. Inspect the audit log. Revoke access under People to invalidate passwords, open sessions and invitations.
4. Compare monthly and annual estimates in Billing. Trial expiry or cancellation leaves records readable. Revoke access and remove local Xero credentials even in read-only mode. Test billing is optional.
5. Use a second workspace ID with the same owner email to exercise company isolation. Each workspace has its own password and membership. A single browser profile has one session cookie.

## Access and scope

| Role | Server-side access |
| --- | --- |
| Owner | Directory, invitations, access revocation, approvals, audit, Xero and billing |
| HR | Directory, add and invite employees, review leave |
| Manager | Own profile and workspace-wide leave review |
| Payroll | Directory and read-only Xero import |
| Employee | Own profile and own leave |

Everyone can request leave. Nobody can approve their own request. A second reviewer is needed for the owner. Managers can see all leave in the company in this pilot. Team reporting lines, leave balance calculations, paid leave exports and other demo workflows have not been migrated.

## Stripe test mode

Copy `app/.env.example` to `app/.env`, keep it local and restart the server after changes. Supply a test secret and webhook signing secret. Live keys are rejected. Use Stripe CLI forwarding for local testing.

```sh
stripe listen --events customer.subscription.created,customer.subscription.updated,customer.subscription.deleted --forward-to http://localhost:4177/api/stripe/webhook
```

Set STRIPE_WEBHOOK_SECRET to the signing secret for that listener and enable the test customer portal. The owner can start a hosted subscription checkout, resume an open checkout and access the portal. Refresh Billing after Stripe delivers the event. The return URL cannot activate a plan. The endpoint verifies the raw signature and retrieves the subscription before updating the matched company. Seat counts include the owner and employees awaiting invitations.

Core, Workforce and Complete use illustrative monthly seat prices of A$6, A$12 and A$18. Annual estimates apply a 15% discount. The total includes an illustrative 10% GST uplift. This is a price simulation, without tax reporting, real invoice reconciliation, plan-specific module enforcement or live collection. See [Stripe Checkout](https://docs.stripe.com/api/checkout/sessions/create), [subscription events](https://docs.stripe.com/billing/subscriptions/webhooks) and [signature verification](https://docs.stripe.com/webhooks/signature).

## Xero Australia

Register a web application with callback `http://localhost:4177/api/xero/callback` or the equivalent HTTPS origin. Configure XERO_CLIENT_ID, XERO_CLIENT_SECRET and a unique GROVE_TOKEN_KEY. Generate the key with `openssl rand -hex 32` and store it outside source control. Losing it requires reconnecting affected organisations. Use a dedicated test organisation with fictional Australian payroll employees.

Open Xero Payroll, authorise the app, choose an organisation explicitly and start the import. The OAuth flow requests `payroll.employees.read` and `offline_access`. It stores encrypted tokens on the server. The import reads active employees in pages of up to 100. It retains names, emails and provider IDs. Matching external IDs update names only. New email conflicts and missing emails are skipped. No existing sign-in email is rewritten. Review the results before inviting anyone. Removing a local connection retains imported records and does not revoke external authorisation. Revoke the app separately in Xero.

There is no write-back, pay calculation, timesheet submission, filing or automatic termination sync. See [Xero OAuth](https://developer.xero.com/documentation/guides/oauth2/auth-flow) and [Xero Payroll AU specification](https://github.com/XeroAPI/Xero-OpenAPI/blob/master/xero-payroll-au.yaml).

## Verification and deployment boundary

From app, run `npm run test:server` for local HTTP, access controls and mocked provider tests. Run `npm run build:workspace` and `npm run e2e:workspace` for the two-browser Chrome walkthrough. The tests use temporary in-memory databases. `npm run typecheck` and `npm run e2e` cover the existing app. Neither provider has been verified with live accounts.

GitHub Pages remains the static demo. An external deployment needs a Node host and a persistent volume. Configure an exact HTTPS APP_ORIGIN, reverse proxy, trusted network boundary, secure secret storage and a backup plan. This implementation assumes one server process. Do not run replicas sharing the SQLite file.

Before accepting customer records, add verified email delivery and recovery, MFA, team-specific permissions, database migrations, stronger operational monitoring, retention and deletion controls, tested disaster recovery and independent security review. Validate vendor permissions and sandbox events, then complete billing and payroll reconciliation testing. AWS regions, wildcard domains, live billing and onboarding of real customers remain undeployed.
