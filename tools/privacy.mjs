// Hosted-mode browser checks. Every request goes through a local fixture or
// is aborted. Persist only counts, test names and fixed reason codes.
import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {extname} from 'node:path'

const baseline=process.argv.includes('--baseline')
const git=(...args)=>execFileSync('git',args,{maxBuffer:8e6})
const commit=git('rev-parse',baseline?'6b8db37':'HEAD').toString().trim()
const site='https://stride.test/coach/'
const runtime='https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js'
const load=file=>baseline?git('show',commit+':'+file):readFileSync(file)
// Let real workers finish with a synthetic runtime, without downloading
// weights or sending the test fixture to a provider.
const runtimeFixture=`
  export const env={backends:{onnx:{wasm:{}}}}
  export const pipeline=async()=>async batch=>({tolist:()=>batch.map(()=>[1,0])})
  export class Tensor {}
  export const CLIPVisionModelWithProjection={from_pretrained:async()=>async()=>({
    image_embeds:{data:Array(512).fill(0.01)}
  })}
`
const detailRuntime='https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0/dist/transformers.min.js'
const detailFixture=`
  export const env={}
  export class RawImage {constructor(data,w,h){if(data.length!==w*h*3)throw Error('pixels')}}
  export const AutoProcessor={from_pretrained:async()=>{
    const processor=async()=>({input_ids:{dims:[1,1]}})
    processor.apply_chat_template=()=> 'fixture'
    processor.batch_decode=()=>['idli, coconut chutney, sambar, vada']
    return processor
  }}
  export const Qwen3_5ForConditionalGeneration={from_pretrained:async()=>({generate:async()=>[]})}
`
const home=load('index.html').toString()
const assets=new Map(['index.html','ridge.svg','food-vectors.json','photo-index.json?v=day3','semantic-worker.js',...(baseline?['vision-worker.js?v=day3']:['vision-worker.js?v=plates1','plate-index.json?v=1','plate-examples.json?v=2','detail-worker.js?v=1']),
  ...Array.from(home.matchAll(/(?:src|href)="([\w.-]+(?:\?v=[\w.-]+)?)"/g),m=>m[1])].map(name=>[site+name,load(name.split('?')[0])]))
const content={'.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.html':'text/html'}
const driver=await chromium.launch({channel:'chrome'})
const results={commit,browser:driver.version(),network:'intercepted',runs:[]}
const output='browser-results/'+(baseline?'baseline':'privacy')+'.json'
mkdirSync('browser-results',{recursive:true})
const save=()=>writeFileSync(output,JSON.stringify(results,null,2)+'\n')
const check=(ok,message)=>{if(!ok)throw new Error(message)}
const marker='stride-fixture-9764'
async function run(test,scenario,init){
  const row={test,gets:0,blocked:0,unexpected:0,marked:0,errors:0,passed:false}
  results.runs.push(row)
  const context=await driver.newContext({serviceWorkers:'block',viewport:{width:390,height:844},isMobile:true,timezoneId:'Asia/Kolkata',reducedMotion:'reduce'})
  context.setDefaultTimeout(4000)
  const blocked=[]
  let stage='startup'
  const at=name=>{stage=name}
  function observe(page){
    page.on('pageerror',error=>{row.errors++;console.error(test,stage,error.name)})
    page.on('websocket',()=>row.unexpected++)
    page.on('dialog',dialog=>dialog.dismiss())
  }
  context.on('page',observe)
  await context.route('**/*',async route=>{
    const r=route.request(),url=r.url()
    const headers=r.headers()
    if([url,r.postData(),JSON.stringify(headers)].some(x=>x?.includes(marker)))row.marked++
    if(r.method()==='GET'&&!r.postData()){
      if(stage.startsWith('detail ')&&url===site+'detail-worker.js?v=1'){
        const mock="Object.defineProperty(navigator,'gpu',{value:{requestAdapter:async()=>({})}});"
        return route.fulfill({contentType:'text/javascript',body:mock+assets.get(url)})
      }
      if(url===detailRuntime&&stage.startsWith('detail ')){
        if(stage==='detail unavailable')return route.abort('failed')
        return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:detailFixture})
      }
      if(assets.has(url)){
        row.gets++
        return route.fulfill({contentType:content[extname(new URL(url).pathname)],body:assets.get(url)})
      }
      if(url===runtime&&(stage==='fixture plate'||stage.startsWith('detail '))){
        const {vector}=JSON.parse(load('photo-index.json')).references.find(r=>r.id==='A05')
        const body=runtimeFixture.replace('Array(512).fill(0.01)',JSON.stringify(vector))
        return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body})
      }
      if(url===runtime&&stage==='fixture runtime'){
        row.simulated=(row.simulated||0)+1
        return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:runtimeFixture})
      }
      if(url===runtime&&['goal AI','food AI','photo AI','photo cleanup'].includes(stage)){
        blocked.push(stage)
        row.blocked++
        return route.abort('failed')
      }
    }
    row.unexpected++
    await route.abort('blockedbyclient')
  })
  try{
    if(init)await context.addInitScript(init)
    const page=await context.newPage()
    await page.goto(site+'index.html')
    await scenario(page,at,blocked,context)
    check(!row.unexpected&&!row.marked&&!row.errors,'request or page error')
    row.passed=true
  }catch(error){
    row.failedAt=stage
    console.error(test,stage,error.name,error.message.split('\n')[0].slice(0,140))
  }finally{
    await context.close()
    if(row.errors||row.marked||row.unexpected)row.passed=false
    save()
  }
}

const plan=async page=>{
  await page.click('#add')
  await page.fill('#create [name=name]','Train for a trek '+marker)
  for(let i=0;i<2;i++)await page.click('#create [type=submit]')
  await page.fill('#create [name=usual]','Breakfast - idli and dosa '+marker)
  await page.click('#create [type=submit]')
}
const create=page=>page.click('#create [type=submit]')
const nutrition=page=>page.click('[data-page=Nutrition]')
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('stride-v2')))
const photo=async page=>{
  // Synthetic canvas, no personal image and no third-party fetch.
  const data=await page.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1])
  await page.setInputFiles('#choosePhoto',{name:marker+'.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})
}
try{
  if(!baseline)await run('clarify-before-training',async(page,at)=>{
    at('no automatic workout')
    await page.click('#add')
    const input='#create [name=name]',next='#create [type=submit]'
    await page.fill(input,'Run a book club')
    await page.click(next)
    check(await page.isVisible('#clarify')&&await stored(page)===null,'did not pause')
    await page.selectOption('#clarify select','cycling')
    await page.fill(input,'Win a tennis video game')
    check(await page.inputValue('#clarify select')==='','stale selection')
    await page.fill(input,'Play tennis twice a week')
    check(!await page.isVisible('#clarify')&&await page.inputValue('[name=primary]')==='tennis','rewording failed')
    at('explicit override')
    await page.fill(input,'A marathon of films')
    await page.selectOption('#clarify select','walking')
    for(let i=0;i<3;i++)await page.click(next)
    check(!await page.isVisible('#suggest')&&await page.inputValue('[name=primary]')==='walking','manual focus replaced')
    await page.click(next)
    const record=await stored(page)
    check(record.goals[0].areas.join()==='walking'&&!('clarifyFocus' in record.goals[0]),'wrong plan')
  })
  await run('hosted-private-flow',async(page,at,blocked)=>{
    at('private draft')
    await plan(page)
    check(await stored(page)===null,'draft was stored')
    at('goal AI')
    await page.click('#suggest')
    await page.waitForFunction(()=>document.querySelector('#result')?.textContent.includes('unavailable'))
    check(blocked.includes('goal AI'),'goal download not intercepted')
    await create(page)
    check((await stored(page))?.goals[0].areas[0]==='hiking','focus changed')
    at('profile')
    await nutrition(page)
    await page.click('#targets')
    for(const [name,value] of Object.entries({age:'31',height:'171',weight:'71'}))await page.fill('#targetForm [name='+name+']',value)
    for(const [name,value] of Object.entries({sex:'male',activity:'1',aim:'maintain'}))await page.selectOption('#targetForm [name='+name+']',value)
    await page.check('#targetForm [name=eligible]')
    await page.click('#targetForm [type=submit]')
    check((await stored(page)).nutrition.profile?.age===31,'profile missing')
    at('food AI')
    await page.fill('#ateText',marker)
    await page.locator('[data-match-food]').first().click()
    await page.waitForFunction(()=>document.querySelector('[data-match-food]')?.textContent.includes('unavailable'))
    check(blocked.includes('food AI')&&await page.isDisabled('#quickLog [type=submit]'),'unknown meal allowed')
    at('photo AI')
    const before=JSON.stringify(await stored(page))
    await photo(page)
    await page.waitForFunction(()=>document.querySelector('#photoStatus')?.textContent.includes('could not load'))
    check(blocked.includes('photo AI'),'photo download not intercepted')
    await page.getByText('Clear photo',{exact:true}).click()
    check(!await page.locator('#photoStatus img').count()&&before===JSON.stringify(await stored(page)),'photo changed diary')
    at('manual fallback')
    await page.fill('#ateText','2 idlis with sambar')
    await page.click('#quickLog [type=submit]')
    await page.reload()
    const final=await stored(page)
    check(final.nutrition.intake.length===1&&final.goals.length===1,'manual fallback lost')
    check(!JSON.stringify(final).includes(marker+'.png'),'filename stored')
  })
  await run('worker-completion',async(page,at)=>{
    await plan(page)
    at('fixture runtime')
    await page.click('#suggest')
    await page.waitForFunction(()=>document.querySelector('#result')?.textContent.includes('MiniLM'))
    await create(page)
    await nutrition(page)
    const before=JSON.stringify(await stored(page))
    await page.fill('#ateText',marker)
    await page.locator('[data-match-food]').first().click()
    await page.waitForSelector('[data-use-food]')
    await page.fill('#ateText','')
    await photo(page)
    await page.waitForSelector('#photoStatus .photoReview')
    check(before===JSON.stringify(await stored(page)),'unconfirmed matches saved')
    check(results.runs.at(-1).simulated===3,'worker imports missing')
  })
  if(!baseline)await run('detailed-plate-and-fallback',async(page,at)=>{
    await page.setViewportSize({width:375,height:812})
    await plan(page)
    await create(page)
    await nutrition(page)
    check(!await page.isChecked('#detailedPhoto'),'large model must be optional')
    await page.click('.scanMode summary')
    await page.check('#detailedPhoto')
    const saved=JSON.stringify(await stored(page))
    at('detail fixture')
    await photo(page)
    await page.waitForSelector('#photoStatus .photoReview')
    check((await page.locator('.photoReview').innerText()).startsWith('Detailed scan ·'),'detailed result not shown')
    check(await page.locator('[data-portion]').count()===4,'mixed meal omitted a dish')
    check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'detailed scan overflow')
    at('detail unavailable')
    await photo(page)
    await page.waitForSelector('#photoStatus .photoReview')
    check((await page.locator('.photoReview').innerText()).includes('Showing quick scan'),'failure was hidden')
    check(await page.locator('[data-portion]').count()===3,'quick result lost')
    check(JSON.stringify(await stored(page))===saved,'photo changed diary without confirmation')
  })
  if(!baseline)await run('correct-and-recall-a-plate',async(page,at)=>{
    await page.setViewportSize({width:360,height:800})
    await plan(page)
    await create(page)
    await nutrition(page)
    at('fixture plate')
    const read=()=>page.inputValue('#ateText')
    const submit=()=>page.click('#quickLog [type=submit]')
    await photo(page)
    await page.waitForSelector('#learnPlate')
    check(!await page.isChecked('#learnPlate'),'opt-in must start off')
    const fresh=await read()
    check(fresh.includes('idli'),'fixture draft missing')
    await page.click('[data-variant="peanut chutney"]')
    check((await read()).includes('peanut chutney'),'chutney switch failed')
    await page.fill('#ateText','2 idli, sambar, coconut chutney')
    await page.click('[data-part="0"][data-step="1"]')
    await page.click('[data-part="1"][data-step="-0.5"]')
    check(await page.inputValue('[data-portion="0"]')==='150'&&await page.inputValue('[data-portion="1"]')==='75','household portions incorrect')
    await page.fill('[data-portion="0"]','135')
    check(await page.isDisabled('#quickLog [type=submit]')&&await page.isDisabled('[data-part="1"][data-step="0.5"]'),'unapplied changes could be lost')
    await page.click('[data-update-portion="0"]')
    await page.check('#learnPlate')
    check(!(await stored(page)).nutrition.photoMemory,'saved before confirmation')
    check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'photo layout overflow')
    await submit()
    const saved=(await stored(page)).nutrition
    check(saved.photoMemory?.length===1&&saved.intake.length===1,'missing confirmed correction')
    check(Object.keys(saved.photoMemory[0]).sort().join()==='draft,signature','unexpected data saved')
    await page.reload()
    await nutrition(page)
    await photo(page)
    await page.waitForSelector('.knownPlate')
    check((await read()).includes('135 g idli')&&await page.inputValue('[data-portion="1"]')==='75','lost corrections after reload')
    await page.click('.knownPlate button')
    check(await read()===fresh,'failed to restore automatic estimate')
    await page.click('#forgetPlates')
    check(!(await stored(page)).nutrition.photoMemory&&(await stored(page)).nutrition.intake.length===1,'forget affected diary')
    await page.fill('#ateText','1 dosa')
    await photo(page)
    await page.waitForSelector('#photoStatus .photoReview')
    check(await read()==='1 dosa'&&!await page.locator('#learnPlate').count(),'photo overwrote typed meal')
    await page.fill('#ateText','')
    await photo(page)
    await page.waitForSelector('#learnPlate')
    check(await read()===fresh,'forgotten example reappeared')
    await submit()
    check(!(await stored(page)).nutrition.photoMemory,'learning without opt-in')
  })
  await run('malformed-nested-record',async(page,at)=>{
    await plan(page)
    await create(page)
    at('unreadable entry')
    const raw=await page.evaluate(()=>{
      const record=JSON.parse(localStorage.getItem('stride-v2'))
      record.nutrition.exclude={}
      localStorage.setItem('stride-v2',JSON.stringify(record))
      return JSON.stringify(record)
    })
    await page.reload()
    await page.waitForSelector('#storageNotice')
    await nutrition(page)
    check(raw===JSON.stringify(await stored(page)),'invalid data overwritten')
  })
  await run('blocked-storage',async(page,at)=>{
    at('temporary plan')
    await plan(page)
    await create(page)
    await nutrition(page)
    check(await page.isVisible('#storageNotice')&&await page.isVisible('#quickLog'),'temporary mode missing')
  },()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}}))
  await run('unreadable-storage',async(page,at)=>{
    at('protected existing records')
    await plan(page)
    await create(page)
    check(await page.isVisible('#storageNotice'),'warning missing')
    check(await page.evaluate(()=>localStorage.getItem('stride-v2')==='{broken'),'unreadable record overwritten')
  },()=>{if(location.protocol==='https:')localStorage.setItem('stride-v2','{broken')})
  await run('quota-retry',async(page,at)=>{
    at('write fails')
    await plan(page)
    await create(page)
    check(await stored(page)===null,'unexpected write')
    check(await page.isVisible('#storageNotice'),'missing warning')
    at('retry same edit')
    await page.click('#retrySave')
    check((await stored(page))?.goals.length===1,'lost or doubled edit')
    await page.reload()
    check(!await page.isVisible('#storageNotice'),'stale warning')
  },()=>{
    const put=Storage.prototype.setItem
    Storage.prototype.setItem=function(key,value){
      if(key!=='stride-v2')return put.call(this,key,value)
      Storage.prototype.setItem=put
      throw new DOMException('full','QuotaExceededError')
    }
  })
  await run('meal-quota-retry',async(page,at)=>{
    await plan(page)
    await create(page)
    await nutrition(page)
    at('meal write fails')
    await page.fill('#ateText','3 idli')
    await page.evaluate(()=>{
      const put=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(key!=='stride-v2')return put.call(this,key,value)
        Storage.prototype.setItem=put
        throw new DOMException('full','QuotaExceededError')
      }
    })
    await page.click('#quickLog [type=submit]')
    check((await stored(page)).nutrition.intake.length===0,'failed write persisted')
    check(await page.inputValue('#ateText')===''&&await page.isVisible('#retrySave'),'duplicate submission possible')
    at('retry one meal')
    await page.click('#retrySave')
    await page.reload()
    check((await stored(page)).nutrition.intake.length===1,'meal lost or duplicated')
  })
  await run('legacy-isolation',async(page,at)=>{
    await plan(page)
    await create(page)
    at('bad original and backup')
    await page.evaluate(()=>{
      localStorage.setItem('stride-v1','{broken')
      localStorage.setItem('stride-previous','{broken')
    })
    await page.reload()
    await nutrition(page)
    await page.fill('#ateText','1 dosa')
    await page.click('#quickLog [type=submit]')
    check((await stored(page)).nutrition.intake.length===1,'lost current diary')
    check(await page.evaluate(()=>['stride-v1','stride-previous'].every(k=>localStorage.getItem(k)==='{broken')),'backup overwritten')
  })
  await run('newer-diary-wins',async(page,at,blocked,context)=>{
    await plan(page)
    await create(page)
    const other=await context.newPage()
    await other.goto(site+'index.html')
    await nutrition(page)
    await nutrition(other)
    at('stale edit')
    await page.fill('#ateText','2 idlis')
    await other.fill('#ateText','1 dosa')
    await other.click('#quickLog [type=submit]')
    await page.click('#quickLog [type=submit]')
    const entries=(await stored(other)).nutrition.intake
    check(entries.length===1&&entries[0].name==='1 dosa','newer entry overwritten')
    await page.click('#refreshData')
    await page.waitForSelector('#storageNotice',{state:'hidden'})
    check((await stored(page)).nutrition.intake.length===1,'reload lost diary')
  })
  await run('abandoned-work',async(page,at)=>{
    await plan(page)
    at('discard onboarding')
    await page.click('#suggest')
    await page.waitForFunction(()=>window.probe.posts===1)
    await page.click('#close')
    await page.waitForFunction(()=>window.probe.stops===1&&!document.querySelector('#create'))
    check(await stored(page)===null,'discarded onboarding persisted')
    await nutrition(page)
    at('edit pending meal')
    await page.fill('#ateText',marker)
    await page.locator('[data-match-food]').first().click()
    await page.waitForFunction(()=>window.probe.posts===2)
    await page.fill('#ateText','1 dosa')
    await page.waitForFunction(()=>window.probe.stops===2)
    at('photo cleanup')
    await photo(page)
    await page.waitForFunction(()=>window.probe.posts===3)
    await page.click('#tabs [data-page=Plan]')
    await page.waitForFunction(()=>window.probe.stops===3&&window.probe.revoked===1)
    check(await stored(page)===null,'photo draft persisted')
  },()=>{
    window.probe={posts:0,stops:0,revoked:0}
    window.Worker=class {
      postMessage(){window.probe.posts++}
      terminate(){window.probe.stops++}
    }
    const revoke=URL.revokeObjectURL.bind(URL)
    URL.revokeObjectURL=url=>{window.probe.revoked++;revoke(url)}
  })
  await run('erase-and-stale-tab',async(page,at,blocked,context)=>{
    at('seed and reopen')
    await plan(page)
    await create(page)
    await page.evaluate(()=>{
      localStorage.setItem('stride-v1',JSON.stringify({active:0,goals:JSON.parse(localStorage.getItem('stride-v2')).goals}))
      localStorage.setItem('stride-previous',localStorage.getItem('stride-v2'))
      localStorage.setItem('other-app','preserve')
    })
    const other=await context.newPage()
    await other.goto(site+'index.html')
    at('erase cancelled')
    await page.click('#privacy')
    await page.click('#eraseData')
    check((await stored(page)).goals.length===1,'cancel erased data')
    at('confirmed erase')
    page.removeAllListeners('dialog')
    page.once('dialog',d=>d.accept())
    await page.click('#eraseData')
    await page.waitForSelector('.intro')
    await other.waitForSelector('.intro')
    check(await other.evaluate(()=>['stride-v1','stride-v2','stride-previous'].every(k=>localStorage.getItem(k)===null)&&localStorage.getItem('other-app')==='preserve'),'unexpected deletion or retained records')
    await page.reload()
    check(await stored(page)===null,'resurrected data')
  })
}finally{
  await driver.close()
  save()
}
const failures=results.runs.filter(r=>!r.passed)
console.log(results.runs.length-failures.length,'of',results.runs.length,'privacy journeys passed')
if(failures.length&&!baseline)process.exitCode=1
