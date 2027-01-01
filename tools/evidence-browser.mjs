import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export async function checkDashboard(browser,out,width){
  const page=await browser.newPage({viewport:{width,height:width===1366?900:844},reducedMotion:'reduce'})
  const errors=[]
  const requests=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',req=>{if(!req.url().startsWith('file:'))requests.push(req.url())})
  page.setDefaultTimeout(5000)
  const url=pathToFileURL(resolve('evidence/index.html')).href
  const shot=label=>page.screenshot({path:join(out,'dashboard-'+label+'-'+width+'.png'),fullPage:true})
  const fits=async id=>{
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,id+' overflow at '+width)
  }
  try{
    await page.goto(url)
    await shot('overview')
    assert.equal(await page.locator('section:visible').count(),1)
    await fits('overview')
    if(width<=1080){
      await page.focus('#menu')
      await page.keyboard.press('Enter')
      assert.equal(await page.locator('nav a:focus').getAttribute('href'),'#overview')
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('#menu:focus').count(),1)
    }
    await page.click('.plot a[href="#goals"]')
    await page.click('#prompts summary')
    await page.selectOption('#prompts select','Missed')
    assert.equal(await page.locator('.prompt:visible').count(),5)
    await fits('performance')
    await page.keyboard.press('/')
    await page.fill('dialog input','U63')
    await page.click('#results a[href="#prompt-U63"]')
    await page.waitForSelector('#prompt-U63')
    assert.equal(await page.locator('#prompts select').inputValue(),'')
    if(width<=1080)await page.click('#menu')
    await page.click('nav a[href="#issues"]')
    await page.selectOption('#issues select','Open')
    assert.equal(await page.locator('#issues details:visible').count(),3)
    await page.click('#S14 summary')
    await fits('issues')
    await shot('issues')
    await page.click('#find')
    await page.fill('dialog input','S04')
    await page.click('#results a[href="#S04"]')
    await page.waitForSelector('#S04 .body')
    await page.reload()
    await page.waitForSelector('#S04 .body')
    for(const id of ['timeline','architecture','models','review','commits','limits']){
      if(width<=1080)await page.click('#menu')
      await page.click('nav a[href="#'+id+'"]')
      await page.waitForSelector('#'+id)
      await fits(id)
    }
    await page.goto(url+'#models')
    await page.waitForSelector('#models')
    await page.selectOption('#coding select','high')
    assert.equal(await page.locator('#coding details:visible').count(),2)
    await page.locator('#coding details:visible summary').first().click()
    assert.match(await page.innerText('#matcher-minilm summary'),/547 ms/)
    await fits('trial')
    await shot('models')
    await page.goto(url+'#commits')
    await page.waitForSelector('#commits')
    await page.selectOption('#commits select','7')
    assert.equal(await page.locator('#commits article:visible').count(),5)
    await page.click('#find')
    await page.fill('dialog input','xyz-no-evidence')
    assert.match(await page.textContent('#results'),/No matches/)
    await page.keyboard.press('Escape')
    if(await page.isVisible('dialog'))await page.keyboard.press('Escape')
    assert.equal(await page.isVisible('dialog'),false)
    await page.goto(url+'#unknown')
    await page.waitForSelector('#overview')
    assert.deepEqual(requests,[])
    assert.deepEqual(errors,[])
  }catch(error){
    await shot('error')
    throw error
  }finally{await page.close()}
}
