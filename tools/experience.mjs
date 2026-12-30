// Optional UI replay. Use a fresh browser context and only fictional entries.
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
      const fields=[...document.querySelectorAll('#create input,#create select,#create textarea')].filter(e=>e.getClientRects().length)
      return {overflow:Math.max(0,content.scrollWidth-content.clientWidth),navOverflow:Math.max(0,document.getElementById('tabs').scrollWidth-document.getElementById('tabs').clientWidth),
        targets:nav.filter(b=>b.offsetWidth>=44&&b.offsetHeight>=44&&b.getBoundingClientRect().right<=w).length,fields:fields.length}
    })
    row.home=await measure()
    await shot('today')
    await click('#add')
    row.setup=await measure()
    await shot('setup')
    await click('#close')
    await click('#tabs [data-page=Progress]')
    row.progress=await measure()
    await shot('progress')
    console.log(id,JSON.stringify(row))
  }catch(e){
    errors.push(id+' '+e.message)
    await shot('failure')
  }finally{save();await page.close()}
}
try{
  const files=execFileSync('git',['ls-tree','--name-only',base],{encoding:'utf8'}).split('\n')
  for(const file of files.filter(f=>/^[a-z-]+\.(js|css|html)$/.test(f))){
    writeFileSync(join(prev,file),execFileSync('git',['show',base+':'+file],{maxBuffer:8e6}))
  }
  for(const [w,h] of [[320,640],[390,844],[768,1024],[1366,900]]){
    await run(prev,w,h,'before')
    if(results.commit!==base)await run(process.cwd(),w,h,'after')
  }
}finally{
  results.errors=errors
  save()
  await browser.close()
  rmSync(prev,{recursive:true,force:true})
}
assert.deepEqual(errors,[])
