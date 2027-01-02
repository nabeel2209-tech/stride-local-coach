import assert from 'node:assert/strict'
import test from 'node:test'
import {existsSync,readFileSync} from 'node:fs'
import {once} from 'node:events'
import {strideServer} from './server.mjs'

const formerAssets=['evidence/index.html','evidence/evidence.css','evidence/evidence.js']
test('judge dashboard stays outside the public Pages tree and site navigation',()=>{
  for(const path of formerAssets)assert.equal(existsSync(new URL(path,import.meta.url)),false,path)
  for(const path of ['index.html','evaluation/index.html','demo/index.html','README.md','EVIDENCE.md','evaluation/README.md']){
    const content=readFileSync(new URL(path,import.meta.url),'utf8')
    assert.doesNotMatch(content,/(?:href=["']|\]\()(?:https:\/\/nabeel2209-tech\.github\.io\/stride-local-coach\/|(?:\.{0,2}\/)*)evidence(?:\/(?:index\.html)?)?(?:[#?]|["')])/i,path)
  }
})

test('the loopback app serves the coach and rejects former dashboard routes',async t=>{
  const server=strideServer()
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const root='http://127.0.0.1:'+server.address().port+'/'
  assert.equal((await fetch(root)).status,200)
  for(const path of ['evidence','evidence/',...formerAssets]){
    assert.equal((await fetch(root+path,{redirect:'manual'})).status,404,path)
  }
})
