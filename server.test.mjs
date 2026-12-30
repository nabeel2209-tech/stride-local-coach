import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {strideServer} from './server.mjs'

async function setup(t,match){
  const server=strideServer(match)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  const root='http://127.0.0.1:'+server.address().port
  const post=(body,headers={},signal)=>fetch(root+'/interpret',{
    method:'POST',headers:{'Content-Type':'application/json',Origin:root,...headers},body,signal
  })
  return {root,post}
}

test('loopback server exposes app files and restricts local model requests',async t=>{
  const calls=[]
  const {root,post}=await setup(t,async(...args)=>{calls.push(args);return {areas:['hiking']}})
  assert.equal((await fetch(root+'/storage.js?v=day5')).status,200)
  assert.equal((await fetch(root+'/EVIDENCE.md')).status,404)
  const data=JSON.stringify({goal:'Sample trek',profile:{minutes:30,exclude:['rice'],diet:'vegan',
    age:31,weight:75,logs:[{minutes:5}],intake:[{}],usual:'private',mealPrefs:{Breakfast:[]},equipment:{secret:true}}})
  assert.equal((await post(data,{Origin:'https://unrelated.test'})).status,403)
  assert.equal((await post(data,{'Content-Type':'text/plain'})).status,415)
  assert.equal((await post('{')).status,400)
  assert.equal((await post('null')).status,400)
  assert.equal((await post('a'.repeat(100001))).status,413)
  assert.equal(calls.length,0)
  const response=await post(data)
  assert.equal(response.status,200)
  assert.equal(response.headers.get('cache-control'),'no-store')
  assert.deepEqual(await response.json(),{areas:['hiking']})
  assert.deepEqual(calls[0].slice(0,2),['Sample trek',{minutes:30,diet:'vegan',exclude:['rice']}])
})
test('closing a local suggestion cancels pending model work', {timeout:5000},async t=>{
  const started=Promise.withResolvers()
  const stopped=Promise.withResolvers()
  const {post}=await setup(t,async(goal,profile,signal)=>{
    started.resolve()
    signal.addEventListener('abort',()=>stopped.resolve())
    await stopped.promise
    throw Error('cancelled')
  })
  const cancel=new AbortController()
  const req=post('{"goal":"Sample"}',{},cancel.signal)
  await started.promise
  cancel.abort()
  await assert.rejects(req,{name:'AbortError'})
  await stopped.promise
})
