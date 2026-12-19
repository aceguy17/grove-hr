import { chromium } from 'playwright-core'
import { createApp } from '../server/app.mjs'
import { once } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
const server = createServer()
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const origin = 'http://127.0.0.1:' + server.address().port
const app = createApp({ path: ':memory:', origin, env: {} })
server.on('request', app)
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const owner = await browser.newPage({ viewport: { width: 1366, height: 850 } })
  const staff = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  for (const page of [owner, staff]) {
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(4000)
  }
  const click = (page, name) => page.getByRole('button', { name, exact: true }).first().click()
  const fill = async (page, data) => {
    for (const [key, val] of Object.entries(data)) await page.locator('[name=' + key + ']').fill(val)
  }
  const password = 'a temporary sample password'
  await owner.goto(origin + '/site/')
  await owner.getByRole('link', { name: 'Start free trial' }).first().click()
  await owner.getByText('Create your workspace').waitFor()
  await owner.evaluate(() => document.fonts.ready)
  await owner.screenshot({ path: join(tmpdir(), 'grove-start.png') })
  await fill(owner, {
    name: 'Alice Jones',
    company: 'Lake Clinic',
    email: 'alice@example.com',
    slug: 'lake',
    password,
  })
  await click(owner, 'Create workspace')
  await click(owner, 'Add employee')
  await fill(owner, { name: 'Sam Green', job: 'Nurse', email: 'sam@example.com' })
  await click(owner, 'Save employee')
  await click(owner, 'Invite')
  const link = await owner.getByLabel('Invitation link').inputValue()
  await staff.goto(link)
  await fill(staff, { password })
  await click(staff, 'Accept invitation')
  await click(staff, 'Leave')
  await fill(staff, { start: '2027-03-01', end: '2027-03-04' })
  await click(staff, 'Request leave')
  await staff.getByText('Pending', { exact: true }).waitFor()
  assert.equal(await staff.evaluate(() => document.documentElement.scrollWidth), 390)
  await click(owner, 'Refresh records')
  await click(owner, 'Overview')
  await owner.getByText('Sam Green').waitFor()
  await owner.screenshot({ path: join(tmpdir(), 'grove-workspace.png') })
  await click(owner, 'Approve')
  await staff.reload()
  await click(staff, 'Leave')
  await staff.getByText('Approved', { exact: true }).waitFor()
  await click(owner, 'Billing')
  await owner.getByRole('checkbox').check()
  await owner.getByText('$2,692.80 AUD per year').waitFor()
  await click(owner, 'Sign out')
  await fill(owner, { email: 'alice@example.com', slug: 'lake', password })
  await click(owner, 'Sign in')
  await owner.getByText('Welcome, Alice').waitFor()
  assert.deepEqual(errors, [])
  console.log('Passed signup, invitation, mobile leave, approval, pricing, sign-out and login')
} finally {
  await browser?.close()
  server.close()
  app.locals.db.close()
}
