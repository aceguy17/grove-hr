const {chromium}=require('playwright')
;(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
let p=await browser.newPage({viewport:{width:1380,height:920}});p.on('pageerror',e=>console.error(e));p.setDefaultTimeout(2300)
await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href)
await p.evaluate(()=>document.fonts.ready)
await p.screenshot({path:''+require('os').tmpdir()+'/grove.jpg'})
const click=async s=>p.locator(s).first().click(),btn=async t=>p.getByRole('button',{name:t,exact:true}).first().click(),nav=async t=>p.locator('.nav').filter({hasText:t}).first().click()
for(let name of await p.locator('.nav').allTextContents()){if(name.startsWith('Demo'))continue;await nav(name.replace(/\d+$/,''));console.log(name,await p.locator('.wrap').innerText().then(s=>s.slice(0,22)))}
await nav('Dashboard');await btn('Quick actions');await btn('Request leave');await btn('Submit for approval');await btn('Approve request');await btn('Timesheets');await btn('Approve request');await nav('Payroll');p.on('dialog',d=>d.accept());await btn('Simulate pay run');await p.getByText('Run #1',{exact:false}).waitFor()
await nav('Recruitment');await btn('Hire');await btn('Start onboarding');await click('input[type=checkbox]');await p.reload();await nav('People');await p.getByText('Harper Lee').waitFor();await nav('Roster');await btn('Add shift');await btn('Save');await p.getByText('Employee is on approved leave.').waitFor();await p.selectOption('select[name=id]','1');await btn('Save');await nav('Dashboard')
await nav('Performance');await btn('Pay reviews');await btn('Propose change');await p.fill('[name=reason]','Annual increase');await btn('Save');await btn('Review');await btn('Approve change');await btn('Succession');await btn('Plan cover');await p.fill('[name=action]','Mentoring');await btn('Save');await nav('Engagement');await btn('Give recognition');await p.fill('[name=text]','Well done');await btn('Save');await nav('Calendar');await btn('Schedule event');await p.fill('[name=title]','Team huddle');await btn('Save');await p.getByText('Team huddle').waitFor();await nav('Dashboard')
await p.setViewportSize({width:390,height:844});await p.screenshot({path:''+require('os').tmpdir()+'/grovem.jpg'});await btn('Navigation');await nav('Learning');console.log('mobile',await p.locator('header').innerText())
}finally{await browser.close()}})()
