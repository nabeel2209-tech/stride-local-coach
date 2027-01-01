// Optional UI replay. Use a fresh browser context and only fictional entries.
import {checkDashboard} from './evidence-browser.mjs'
import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const base='09939abc5ac50a3a7887718eecb5c2a9b3ed93da'
const prev=mkdtempSync(join(tmpdir(),'stride-before-'))
const out=resolve('browser-results')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const results={base,commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),runs:[]}
const save=()=>writeFileSync(join(out,'results.json'),JSON.stringify(results,null,2)+'\n')
const errors=[]
async function run(dir,width,height,version){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<=420,hasTouch:width<=420,reducedMotion:'reduce',timezoneId:'Asia/Kolkata'})
  page.setDefaultTimeout(5000)
  const id=version+'-'+width
  const row={version,width,height}
  results.runs.push(row)
  const shot=name=>page.screenshot({path:join(out,id+'-'+name+'.png')})
  const click=selector=>page.locator(selector).first().click()
  page.on('pageerror',e=>errors.push(id+': '+e.message))
  try{
    await page.goto(pathToFileURL(join(dir,'index.html')).href)
    const measure=()=>page.evaluate(()=>{
      const w=document.documentElement.clientWidth
      const nav=[...document.querySelectorAll('#tabs button')]
      const dialog=document.querySelector('dialog[open]')
      const content=dialog||document.documentElement
      const fields=[...document.querySelectorAll('#create input,#create select,#create textarea')].filter(e=>!e.closest('details:not([open])')&&e.getClientRects().length)
      return {overflow:Math.max(0,content.scrollWidth-content.clientWidth),navOverflow:Math.max(0,document.getElementById('tabs').scrollWidth-document.getElementById('tabs').clientWidth),
        targets:nav.filter(b=>b.offsetWidth>=44&&b.offsetHeight>=44&&b.getBoundingClientRect().right<=w).length,fields:fields.length}
    })
    row.home=await measure()
    row.setupVisible=await page.evaluate(()=>{
      const c=document.querySelector('.intro button')
      if(!c)return null
      const {top,bottom,left,right}=c.getBoundingClientRect()
      return top>=0&&bottom<=innerHeight&&[top+2,bottom-2].every(y=>c.contains(document.elementFromPoint((left+right)/2,y)))
    })
    await shot('today')
    await click('#add')
    row.setup=await measure()
    await shot('setup')
    await click('#close')
    await click('#tabs [data-page=Progress]')
    row.progress=await measure()
    await shot('empty')
    if(version==='before')return
    const check=async view=>{
      const {overflow}=await measure()
      row.screens??={}
      row.screens[view]=overflow
      if(overflow)errors.push(id+' '+view+' overflow '+overflow)
    }
    const nav=name=>click('#tabs [data-page="'+name+'"]')
    const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('stride-v2')))
    const fill=(name,value)=>page.locator('dialog [name="'+name+'"]').fill(String(value))
    const next=()=>click('#create [type=submit]')
    const esc=()=>page.keyboard.press('Escape')
    assert.equal(row.setupVisible,true)
    assert.equal(row.home.targets,5)
    assert.equal(row.home.navOverflow,0)
    assert.equal(row.setup.fields,3)
    await check('emptyProgress')
    await click('.example summary')
    await click('.example [data-bucket="0"]')
    assert.match(await page.textContent('.example .bucketDetail'),/20 min/)
    assert.equal(await stored(),null)
    await check('example')
    await nav('Today')
    await check('home')
    await click('.intro button')
    await check('setup')
    await next()
    assert.equal(await page.evaluate(()=>document.activeElement.name),'name')
    await fill('name','Train for a trek')
    await page.locator('#create [name="equipment"]').selectOption('gym')
    await page.locator('[name=name]').focus()
    await page.keyboard.press('Enter')
    await page.waitForSelector('#create [name="days"]')
    await check('schedule')
    await fill('dailyLimit',5)
    await next()
    assert.equal(await page.evaluate(()=>document.activeElement.name),'dailyLimit')
    await fill('dailyLimit',40)
    await next()
    await check('meals')
    await shot('meal-settings')
    await click('#create [data-step]:not([hidden]) > details > summary')
    await check('pantry')
    await fill('usual','Breakfast - dosa or upma\nLunch - dal and rice\nDinner - roti')
    await next()
    await check('review')
    await click('#backStep')
    assert.match(await page.inputValue('#create textarea'),/dosa/)
    await next()
    await shot('review')
    assert.equal(await stored(),null)
    await next()
    assert.equal((await stored()).goals[0].name,'Train for a trek')
    assert.equal((await stored()).dailyLimit,40)
    await check('personal')
    assert.match(await page.textContent('.hero'),/20 min/)
    // Actual activity dates may differ from the scheduled dates.
    const dates=await page.evaluate(()=>[-6,-4,-1,0].map(d=>SharedCoach.shift(today(),d)))
    for(const [i,minutes] of [20,32,28,40].entries()){
      await click('.hero button')
      await check('routine')
      if(i===0){
        assert.equal(await page.locator('dialog .routineKit').count(),1)
        assert.equal(await page.locator('dialog .guideKit').count(),await page.locator('dialog .technique').count())
        await shot('routine')
      }
      await click('#jumpLog')
      await fill('completed',dates[i])
      await fill('minutes',minutes)
      await fill('metric',100+50*i)
      await page.locator('#log [name=effort]').selectOption(['Easy','Moderate','Hard','Moderate'][i])
      await click('#log [type=submit]')
    }
    await click('.success button')
    await check('loggedProgress')
    assert.equal(await page.locator('.metrics b').first().textContent(),'120')
    await click('[data-bucket="0"]')
    assert.match(await page.textContent('.bucketDetail'),/20 min/)
    await shot('training')
    await click('[data-period="28"]')
    assert.equal(await page.locator('[data-bucket]').count(),4)
    await nav('Library')
    await page.fill('#search','Machine bicep curl')
    await click('#results summary')
    const toggle=page.locator('#results .motionToggle').first()
    assert.equal(await toggle.innerText(),'Play')
    await toggle.focus()
    await page.keyboard.press('Enter')
    assert.equal(await toggle.innerText(),'Pause')
    await page.keyboard.press('Enter')
    await check('machine')
    await shot('machine')
    assert.ok(await page.locator('#results [data-machine]').count()>0)
    for(const [name,part] of [['Chair Lower Back Stretch','chair'],['Standing Biceps Stretch','clasp'],['Finger Curls','grip'],['Kneeling Forearm Stretch','palms'],['Goblet Squat','goblet']]){
      await page.fill('#search',name)
      const card=page.locator('#results details').filter({has:page.locator('[data-part="'+part+'"]')}).first()
      await card.locator('summary').click()
      const solid=card.locator('.solid')
      const finish=await solid.innerHTML()
      const start=card.locator('[data-pose=start]')
      const end=card.locator('[data-pose=finish]')
      await start.click()
      assert.equal(await start.getAttribute('aria-pressed'),'true')
      assert.notEqual(await solid.innerHTML(),finish)
      await end.click()
      assert.equal(await end.getAttribute('aria-pressed'),'true')
      assert.equal(await solid.innerHTML(),finish)
      assert.equal(await card.locator('.motionToggle').innerText(),'Play')
      if(part==='grip'){
        // Confirm the enlarged cross-section and figure move together and
        // freeze in place on pause, including with reduced motion enabled.
        const grip=card.locator('[data-part=grip]')
        const toggleGuide=card.locator('.motionToggle')
        const closed=await grip.innerHTML()
        await toggleGuide.click()
        await page.waitForFunction(html=>document.querySelector('#results [data-part=grip]').innerHTML!==html,closed)
        await toggleGuide.click()
        const frozen=await grip.innerHTML()
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
        assert.equal(await grip.innerHTML(),frozen)
        await end.click()
        assert.equal(await grip.innerHTML(),closed)
      }
      await check('guide-'+part)
      if(width===390||width===1366)await card.screenshot({path:join(out,id+'-'+part+'.png')})
    }
    await nav('Nutrition')
    await check('nutrition')
    await shot('nutrition')
    await click('#targets')
    await check('targets')
    await esc()
    await click('[data-jump="remaining"]')
    await click('[data-meal-options="Lunch"]')
    await check('swap')
    await shot('swap')
    await click('[data-select-meal="0"]')
    assert.ok((await stored()).nutrition.mealChoices[dates[3]].Lunch)
    await click('[data-jump="quickLog"]')
    await page.fill('#ateText','2 idlis with sambar')
    await check('portion')
    await click('#quickLog [type=submit]')
    await nav('Plan')
    await check('plan')
    await click('#scheduleSettings')
    await check('calendarEditor')
    await esc()
    await page.reload()
    await check('reload')
    const final=await stored()
    assert.equal(final.goals[0].logs.length,4)
    assert.equal(final.nutrition.intake.length,1)
    await shot('personal')
    await nav('Progress')
    await shot('progress')
    assert.match(await page.textContent('#view'),/1 of 7 days/)
    await click('#add')
    await fill('name','Build broader shoulders')
    await next()
    await next()
    await next()
    await nav('Progress')
    assert.equal(await page.locator('.metrics b').first().textContent(),'0')
    await click('[data-compare="0"]')
    await check('comparison')
    assert.equal(await page.inputValue('#goals'),'0')
    assert.equal(await page.locator('.metrics b').first().textContent(),'120')
    await click('#undo')
    assert.equal(await page.locator('.metrics b').first().textContent(),'80')
    await click('#add')
    await fill('name','Learn the harmonica')
    await next()
    await next()
    await next()
    assert.equal(await page.evaluate(()=>document.activeElement.name),'confirmGeneral')
    await esc()
    assert.equal((await stored()).goals.length,2)
    await nav('Today')
    await click('#add')
    await fill('name','Improve my flexibility '+'a'.repeat(90))
    await next()
    await next()
    await check('longGoal')
    await next()
    await nav('Progress')
    await check('longProgress')
    await page.selectOption('#goals','0')
    await check('threeGoals')
    await shot('compare')
    assert.equal((await stored()).nutrition.intake.length,1)
    row.journey='pass'

  }catch(e){
    errors.push(id+' '+e.stack.slice(0,850))
    await shot('failure')
  }finally{save();await page.close()}
}
async function checkEvidence(width){
  const page=await browser.newPage({viewport:{width,height:844}})
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>errors.push('report '+e.message))
  try{
    await page.goto(pathToFileURL(resolve('evaluation/index.html')).href+'#day6')
    await page.locator('#goal-cases summary').click()
    for(const [value,count] of [['missed',8],['gained',3],['control',8],['all',30]]){
      await page.selectOption('#case-filter',value)
      assert.equal(await page.locator('[data-case]:visible').count(),count)
      assert.equal(await page.textContent('#case-total'),count+' prompts')
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth),false)
    const widths=await page.locator('#day6 .scroll').evaluateAll(elements=>elements.map(el=>el.scrollWidth-el.clientWidth))
    assert.deepEqual(widths,[0,0,0],'Day 6 table overflow at '+width)
    await page.selectOption('#filter','Open')
    assert.equal(await page.isVisible('#S12'),false)
    assert.equal(await page.isVisible('#S14'),true)
    assert.equal(await page.isVisible('#S13'),false)
    await page.selectOption('#filter','Verified')
    assert.equal(await page.isVisible('#S12'),true)
    assert.equal(await page.isVisible('#S14'),false)
    assert.equal(await page.isVisible('#S13'),true)
    await page.locator('#goal-cases summary').click()
    await page.locator('#day6').screenshot({path:join(out,'trials-'+width+'.png')})
    await page.goto(pathToFileURL(resolve('demo/index.html')).href)
    await page.waitForFunction(()=>document.querySelector('video').readyState>=1,null,{timeout:8000})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
    const media=await page.locator('video').evaluate(v=>[v.videoWidth,v.videoHeight,v.duration])
    assert.deepEqual(media,[1600,900,71.5])
    await page.click('[data-at="25"]')
    await page.waitForFunction(()=>{
      const video=document.querySelector('video')
      return !video.paused&&video.currentTime>25.1&&video.readyState>=2
    },null,{timeout:8000})
    results.evidenceWidths??=[]
    results.evidenceWidths.push(width)
  }finally{await page.close()}
}
try{
  const dashboard=await Promise.allSettled([320,390,768,1100,1366].map(width=>checkDashboard(browser,out,width)))
  for(const result of dashboard)if(result.status==='rejected')throw result.reason
  for(const width of [320,1366])await checkEvidence(width)
  const files=execFileSync('git',['ls-tree','--name-only',base],{encoding:'utf8'}).split('\n')
  for(const file of files.filter(f=>/^[a-z-]+\.(js|css|html)$/.test(f))){
    writeFileSync(join(prev,file),execFileSync('git',['show',base+':'+file],{maxBuffer:8e6}))
  }
  for(const [w,h] of [[320,640],[390,844],[768,1024],[844,390],[1366,900]]){
    await run(prev,w,h,'before')
    await run(process.cwd(),w,h,'after')
  }
}finally{
  results.errors=errors
  save()
  await browser.close()
  rmSync(prev,{recursive:true,force:true})
}
assert.deepEqual(errors,[])
