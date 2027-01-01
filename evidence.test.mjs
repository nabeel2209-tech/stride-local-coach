import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync,existsSync} from 'node:fs'
import {once} from 'node:events'
import {strideServer} from './server.mjs'
import {renderDashboard} from './tools/evidence.mjs'
import {cases,commits,issues,metrics,open,release,repo,stages,tickets} from './tools/evidence-data.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const html=read('evidence/index.html')

test('evidence dashboard matches the release snapshots and has unique link targets',()=>{
  assert.equal(renderDashboard(),html,'Run node tools/evidence.mjs after editing evidence')
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(ids).size,ids.length)
  assert.equal((html.match(/<section id=/g)||[]).length,9)
  for(const [,href] of html.matchAll(/\b(?:href|src|data-offline)="([^"]+)"/g)){
    if(href.startsWith('#'))assert.ok(ids.includes(href.slice(1)),href)
    else if(href.startsWith(repo+'/blob/'+release+'/')){
      assert.ok(existsSync(new URL(href.slice((repo+'/blob/'+release+'/').length),import.meta.url)),href)
    }else if(!href.startsWith('https://')){
      assert.ok(existsSync(new URL('evidence/'+href,import.meta.url)),href)
    }
  }
  for(const file of ['index.html','evaluation/index.html','demo/index.html'])assert.ok(read(file).includes('evidence/index.html'),file)
  assert.doesNotMatch(read('evidence/evidence.js'),/localStorage|sessionStorage|fetch\(|XMLHttpRequest|innerHTML/)
})
test('dashboard pairs counts and labels without pooling distinct experiments',()=>{
  assert.deepEqual(metrics.map(m=>[m.id,...m.counts,m.total]),[
    ['goals',34,49,54],['text',8,16,16],['photos',1,5,19],['privacy',2,11,11]
  ])
  assert.equal(cases.length,54)
  assert.equal(cases.filter(c=>c.result==='Improved').length,15)
  assert.equal(cases.filter(c=>c.result==='Missed').length,5)
  assert.ok(cases.filter(c=>c.result==='Improved').every(c=>c.clarify&&c.expected==='general'))
  assert.ok(html.includes('MiniLM hybrid · 547 ms'))
})
test('historical bugs, current tickets and the seven release stages stay distinct',()=>{
  assert.equal(tickets.length,14)
  assert.deepEqual(open.map(t=>t.id),['S08','S09','S14'])
  assert.equal(issues.filter(i=>i.kind==='Historical').length,7)
  assert.equal(issues.filter(i=>i.kind==='Milestone').length,4)
  assert.equal(new Set(issues.map(i=>i.id)).size,21)
  for(const issue of issues){
    assert.ok(html.includes('id="'+issue.id+'"'))
    assert.ok(issue.repro&&issue.evidence&&issue.commit,issue.id)
    if(issue.kind!=='Milestone')assert.ok(issue.cause&&issue.fix,issue.id)
  }
  assert.equal(stages.length,7)
  assert.equal(new Set(commits.map(c=>c.hash)).size,34)
  for(const c of commits){
    assert.ok(stages[c.day-1])
    assert.match(c.hash,/^[0-9a-f]{40}$/)
    assert.ok(html.includes(repo+'/commit/'+c.hash))
  }
})
test('local server serves the dashboard and its two assets without opening arbitrary files',async t=>{
  const server=strideServer()
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const root='http://127.0.0.1:'+server.address().port+'/evidence/'
  for(const [name,type] of [['','text/html'],['index.html','text/html'],['evidence.css','text/css'],['evidence.js','text/javascript']]){
    const res=await fetch(root+name)
    assert.equal(res.status,200)
    assert.ok(res.headers.get('content-type').startsWith(type))
    assert.equal(await res.text(),read('evidence/'+(name||'index.html')))
  }
  assert.equal((await fetch(root+'day7/progress.png')).status,404)
})
