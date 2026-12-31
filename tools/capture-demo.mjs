// Reproducible footage from the offline app, with a fresh synthetic browser profile.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const out=resolve('browser-results/demo')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const info={commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),chrome:browser.version(),shots:{},errors:[]}
const page=await browser.newPage({viewport:{width:390,height:792},deviceScaleFactor:1.5,isMobile:true,hasTouch:true,
  reducedMotion:'reduce',timezoneId:'Asia/Kolkata'})
page.setDefaultTimeout(6000)
page.on('pageerror',e=>info.errors.push(e.name))
const frames=async name=>page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:91})
const shot=async (name,target)=>{
  console.log('capture',name)
  await page.mouse.move(0,0)
  await page.waitForTimeout(160)
  const box=target?await page.locator(target).first().boundingBox():null
  info.shots[name]=box&&[Math.round(box.x+box.width/2),Math.round(box.y+box.height/2)]
  await page.screenshot({path:out+'/'+name+'.png'})
}
const click=selector=>page.locator(selector).first().click()
const nav=label=>click('#tabs [data-page='+label+']')
const fill=(field,value)=>page.fill('dialog [name='+field+']',String(value))
const next=()=>click('#create [type=submit]')
const scroll=(selector,offset=16)=>page.locator(selector).first().evaluate((el,offset)=>{
  const modal=el.closest('dialog')
  if(modal)modal.scrollTop+=el.getBoundingClientRect().top-modal.getBoundingClientRect().top-offset
  else window.scrollTo(0,window.scrollY+el.getBoundingClientRect().top-offset)
},offset)
const top=()=>page.evaluate(()=>window.scrollTo(0,0))
const type=async (selector,value,prefix)=>{
  for(let i=0;i<=value.length;i+=2){
    await page.fill(selector,value.slice(0,i))
    await frames(prefix+'-'+i)
  }
  await page.fill(selector,value)
}
try{
  const url=pathToFileURL(resolve('index.html')).href
  await page.clock.install({time:new Date('2026-12-28T02:30:00Z')})
  await page.goto(url)
  await shot('sample','.intro button')
  await click('.intro button')
  await type('#create [name=name]','Train for a five-day trek','type')
  await page.selectOption('#create [name=equipment]','gym')
  await shot('goal','#create [type=submit]')
  await next()
  await fill('dailyLimit',40)
  await shot('budget','#create [type=submit]')
  await next()
  await click('#create [data-step]:not([hidden]) > details > summary')
  await fill('usual','Breakfast - idli or dosa\nLunch - dal, rice, vegetables and curd\nDinner - roti and sabzi')
  await scroll('#create textarea',110)
  await shot('usual','#create [type=submit]')
  await next()
  await shot('review','#create [type=submit]')
  await next()
  await shot('home','#add')
  await click('#add')
  await fill('name','Build broader shoulders')
  await page.selectOption('#create [name=equipment]','gym')
  await shot('second','#create [type=submit]')
  await next()
  await next()
  await shot('secondReview','#create [type=submit]')
  await next()
  await nav('Plan')
  await top()
  await shot('schedule')
  await scroll('.dateRow',35)
  await shot('week')
  await nav('Today')
  await top()
  await shot('today','.hero button')
  await click('.hero button')
  await shot('routine','#jumpLog')
  await page.keyboard.press('Escape')
  const dates=await page.evaluate(()=>[-6,-4,-1,0].map(n=>SharedCoach.shift(today(),n)))
  for(const [i,minutes] of [20,32,28,40].entries()){
    await page.selectOption('#goals','0')
    await nav('Plan')
    // Open the selected goal's next unlogged workout in its own schedule.
    const session=page.locator('[data-owner="0"][data-session="'+i+'"]').first()
    for(let w=0;w<5&&!await session.count();w++)await click('[data-week="1"]')
    await session.click()
    await click('#jumpLog')
    await fill('completed',dates[i])
    await fill('minutes',minutes)
    await fill('metric',100+i*50)
    await page.selectOption('#log [name=effort]',['Easy','Moderate','Hard','Moderate'][i])
    if(i===3)await shot('log','#log [type=submit]')
    await click('#log [type=submit]')
    await nav('Today')
  }
  await nav('Nutrition')
  await click('#targets')
  for(const [name,value] of Object.entries({age:'31',height:'171',weight:'71'}))await fill(name,value)
  for(const [name,value] of Object.entries({sex:'male',activity:'1',aim:'maintain'}))await page.selectOption('#targetForm [name='+name+']',value)
  await page.check('#targetForm [name=eligible]')
  await click('#targetForm [type=submit]')
  await top()
  await shot('menu')
  await scroll('#ateText',175)
  await shot('emptyFood','#ateText')
  await type('#ateText','3 idlis with sambar and coconut chutney','food')
  await scroll('#ateText',45)
  await shot('breakfast')
  await scroll('#quickLog [type=submit]',515)
  await shot('confirmMeal','#quickLog [type=submit]')
  await click('#quickLog [type=submit]')
  await top()
  await shot('eaten')
  await scroll('.macros',90)
  await shot('macros')
  await scroll('[data-meal-options=Lunch]',320)
  await shot('lunch','[data-meal-options=Lunch]')
  await click('[data-meal-options=Lunch]')
  await shot('swap','[data-select-meal="0"]')
  await click('[data-select-meal="0"]')
  await shot('changed')
  await nav('Progress')
  await top()
  await shot('progress')
  assert.equal(await page.locator('.metrics b').first().textContent(),'120')
  await page.setViewportSize({width:1366,height:920})
  for(const label of ['Progress','Plan','Nutrition','Today']){
    await nav(label)
    await top()
    await shot('desktop-'+label)
  }
  await page.setViewportSize({width:390,height:792})
  await click('#add')
  await fill('name','I want to run a book club')
  await shot('clarify')
  await page.keyboard.press('Escape')
  await nav('Library')
  await page.fill('#search','Machine Bicep Curl')
  await click('#results summary')
  await scroll('#results summary',25)
  await shot('machine','#results .motionToggle')
  await page.clock.pauseAt(new Date('2026-12-28T03:30:00Z'))
  await page.locator('#results .motionToggle').first().evaluate(el=>el.click())
  const poses=new Set()
  for(let i=0;i<52;i++){
    await page.clock.runFor(50)
    poses.add(await page.locator('#results .solid').first().innerHTML())
    await frames('rep-'+i)
  }
  info.uniquePoses=poses.size
  assert.ok(poses.size>=20)
  assert.deepEqual(info.errors,[])
}catch(e){
  console.error(e.message.slice(0,500))
  await shot('failure')
  process.exitCode=1
}finally{
  writeFileSync(out+'/capture.json',JSON.stringify(info,null,2)+'\n')
  await browser.close()
}
