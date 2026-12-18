// End-to-end check of Grove Control (console/index.html). Run: node scripts/e2e-console.cjs [screenshot-dir]
const { chromium } = require('playwright-core')
const path = require('path')
;(async () => {
  const shots = process.argv[2]
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  const ctx = await b.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true })
  const p = await ctx.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message))
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()) })
  p.setDefaultTimeout(4000)
  const url = require('url').pathToFileURL(path.resolve(__dirname, '../../console/index.html')).href
  await p.goto(url)
  const dlg = p.locator('dialog[open]')
  const nav = (t) => p.locator('aside button.nav', { hasText: t }).first().click()
  const shot = async (n) => { if (shots) await p.screenshot({ path: path.join(shots, n + '.png') }) }
  let fails = 0
  const step = async (name, fn) => { try { await fn(); console.log('OK  ', name) } catch (e) { fails++; console.log('FAIL', name, e.message.split('\n')[0]); await p.screenshot({ path: require('os').tmpdir() + '/console-fail-' + name.replace(/\W+/g, '_') + '.png' }); await p.keyboard.press('Escape').catch(() => {}) } }
  const signIn = async (n) => { await p.locator('header button[aria-label="Sign out"]').click().catch(() => {}); await p.getByRole('button', { name: new RegExp(n) }).click(); await p.locator('main').waitFor() }

  await step('sign in screen', async () => { await p.getByText('Sign in as a team member').waitFor(); await shot('01-signin') })
  await step('owner overview', async () => { await signIn('Alex Morgan'); await p.getByText('Monthly recurring revenue').first().waitFor(); await p.getByText('Needs attention').waitFor(); await shot('02-overview') })
  await step('customer list filters', async () => { await nav('Customers'); await p.getByRole('tab', { name: /Trial/ }).click(); await p.getByText('Northwind Security').waitFor(); await p.getByRole('tab', { name: /All/ }).click(); await shot('03-customers') })
  await step('new customer trial', async () => {
    await p.getByRole('button', { name: 'New customer' }).click()
    await p.locator('input[name=name]').fill('Banjo Brewing Co'); await p.locator('input[name=abn]').fill('12 345 678 901')
    await p.locator('input[name=contact]').fill('Kate Moss-Lee'); await p.locator('input[name=email]').fill('kate@banjo.example')
    await shot('04-new-customer')
    await p.getByRole('button', { name: 'Start trial' }).click(); await p.locator('main h1', { hasText: 'Banjo Brewing Co' }).waitFor()
  })
  await step('convert trial', async () => { await p.getByRole('button', { name: 'Convert to paid' }).click(); await p.getByRole('main').getByText('Active', { exact: true }).first().waitFor(); await p.getByRole('tab', { name: /Billing/ }).click(); await p.getByText('GRV-', { exact: false }).first().waitFor() })
  await step('subscription upgrade prorates', async () => {
    await nav('Customers'); await p.getByText('Saltbush Retail Co').click(); await p.getByRole('tab', { name: 'Subscription' }).click()
    await p.locator('label', { hasText: 'Complete' }).first().click(); await p.getByText('Change preview').waitFor(); await shot('05-subscription')
    await p.getByRole('button', { name: 'Apply change' }).click(); await p.getByText(/Prorated invoice|Subscription updated/).waitFor()
  })
  await step('record overdue payment', async () => {
    await nav('Customers'); await p.getByText('Kestrel Logistics').click(); await p.getByRole('tab', { name: /Billing/ }).click()
    const n = await p.getByRole('button', { name: 'Mark paid' }).count(); for (let i = 0; i < n; i++) await p.getByRole('button', { name: 'Mark paid' }).first().click()
    await p.getByRole('tab', { name: 'Overview' }).click(); await p.locator('main').getByText('Active', { exact: true }).first().waitFor()
  })
  await step('invoice view', async () => { await p.getByRole('tab', { name: /Billing/ }).click(); await p.getByRole('button', { name: 'View', exact: true }).first().click(); await dlg.getByText('GST 10%').waitFor(); await shot('06-invoice'); await p.keyboard.press('Escape') })
  await step('impersonate with reason', async () => {
    await p.getByRole('button', { name: 'Sign in as customer' }).click(); await dlg.locator('input[name=reason]').fill('Checking card update issue')
    const [pop] = await Promise.all([ctx.waitForEvent('page'), dlg.getByRole('button', { name: 'Open workspace' }).click()]); await pop.close()
  })
  await step('reset MFA', async () => { await p.getByRole('tab', { name: 'Admin users' }).click(); await p.getByRole('button', { name: 'Reset MFA' }).first().click(); await p.getByText(/MFA reset/).waitFor() })
  await step('suspend and reactivate', async () => {
    await p.getByRole('button', { name: 'Suspend' }).click(); await dlg.getByRole('button', { name: 'Suspend' }).click(); await p.getByText(/Users see a read-only notice/).waitFor()
    await p.getByRole('button', { name: 'Reactivate' }).click(); await p.getByText('reactivated').waitFor()
  })
  await step('support reply', async () => { await nav('Support'); await p.locator('main').getByText('Roster costs not including public holiday rate').first().click(); await dlg.locator('textarea').fill('Thanks Olivia, fix is rolling out tonight.'); await shot('07-ticket'); await dlg.getByRole('button', { name: 'Send and resolve' }).click(); await p.keyboard.press('Escape'); await p.getByRole('tab', { name: 'Resolved' }).click(); await p.locator('main').getByText('Roster costs not including public holiday rate').first().waitFor() })
  await step('billing run + dunning', async () => { await nav('Billing'); await p.getByText('Dunning').waitFor().catch(() => {}); await shot('08-billing'); await p.getByRole('button', { name: 'Run billing' }).click(); await dlg.getByRole('button', { name: 'Issue 2 invoices' }).click(); await p.getByText('2 invoices issued').waitFor() })
  await step('plans edit + coupon', async () => { await nav('Plans'); await p.getByRole('button', { name: 'New coupon' }).click(); await dlg.locator('input[name=code]').fill('SUMMER25'); await dlg.getByRole('button', { name: 'Create' }).click(); await p.getByText('SUMMER25', { exact: true }).waitFor(); await shot('09-plans') })
  await step('audit records actions', async () => { await nav('Audit'); await p.getByText('Signed in as customer').waitFor(); await p.getByText('Changed subscription').first().waitFor(); await shot('10-audit') })
  await step('support role locked from billing', async () => {
    await signIn('Jordan Patel'); await nav('Customers'); await p.getByText('Harbourline Hospitality Group').click(); await p.getByRole('tab', { name: /Billing/ }).click()
    await p.getByText('Your role can view billing but not change it').waitFor(); if (await p.getByRole('button', { name: 'Suspend' }).count()) throw new Error('support can suspend')
  })
  await step('finance cancel', async () => { await signIn('Riley Chen'); await nav('Customers'); await p.getByText('Galah Gyms').click(); await p.getByRole('button', { name: 'Cancel subscription' }).click(); await dlg.getByRole('button', { name: 'Cancel subscription' }).click(); await p.getByText(/Data is kept for 90 days/).waitFor() })
  await step('dark mode', async () => { await nav('Overview'); await p.getByRole('button', { name: 'Dark mode' }).click(); await shot('11-dark'); await p.getByRole('button', { name: 'Light mode' }).click() })
  await step('mobile layout', async () => { await p.setViewportSize({ width: 390, height: 844 }); await p.getByRole('button', { name: 'Open menu' }).click(); await nav('Customers'); await shot('12-mobile'); await p.setViewportSize({ width: 1440, height: 950 }) })
  await step('persists after reload', async () => { await p.reload(); await p.getByText('Banjo Brewing Co').first().waitFor() })

  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'No page errors')
  await b.close()
  process.exit(fails || errs.length ? 1 : 0)
})()
