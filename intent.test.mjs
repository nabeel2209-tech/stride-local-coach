import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import Stride from './engine.js'
import {interpret} from './model.mjs'

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)))
const fresh=load('./evaluation/day7/goals.json')
const originals=load('./evaluation/day6/goals.json').filter(([id])=>['U61','U62','U63'].includes(id))
const browser=runInNewContext(readFileSync(new URL('./browser-coach.js',import.meta.url),'utf8')+';BrowserCoach',{Stride})

test('sports and figurative uses receive different focus suggestions',()=>{
  for(const [id,text,expected] of [...originals,...fresh]){
    assert.equal(Stride.needsClarification(text),expected==='general',id)
    assert.equal(Stride.match(text)[0],expected,id)
  }
  for(const text of ['run my first 10km','run a bit further','run a faster marathon','run a mile every day']){
    assert.equal(Stride.match(text)[0],'running',text)
  }
})
test('non-training context prevents re-specialization and avoids model calls',async()=>{
  const calls=()=>assert.fail('ambiguous goals must stop before ranking')
  for(const [id,text] of [...originals,...fresh.filter(r=>r[2]==='general')]){
    assert.deepEqual(Stride.reconcile(text,['tennis','running']),['general'],id)
    for(const result of [await browser.interpret(text,{},calls),await browser.generate(text,{}),await interpret(text)]){
      assert.equal(result.clarify,true,id)
      assert.deepEqual(result.areas,['general'])
      assert.deepEqual(result.exercises,[])
      assert.deepEqual(result.foods,[])
    }
  }
})
