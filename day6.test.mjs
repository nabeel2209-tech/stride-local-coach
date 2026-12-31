import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {grade} from './tools/grade-trials.mjs'
import {boundaryProbe} from './tools/effort-probe.mjs'
import {study,summarize,validIds} from './tools/model-study.mjs'

const read=name=>readFileSync(new URL('./evaluation/day6/'+name,import.meta.url),'utf8')
const load=name=>JSON.parse(read(name+'.json'))

test('four isolated Codex trials use one pinned prompt and an unchanged grader',async()=>{
  const record=load('effort'),scores=load('coding')
  assert.deepEqual(await grade(),scores)
  assert.equal(record.shared.fork_turns,'none')
  assert.equal(record.shared.attempts,1)
  assert.equal(record.shared.price,null)
  assert.equal(record.dispatchOrder.length,4)
  for(const model of ['gpt-6.2-sol','gpt-6.2-astra'])for(const effort of ['low','high']){
    const dispatch=record.dispatchOrder.find(r=>r.model===model&&r.reasoning_effort===effort)
    assert.equal(dispatch.status,'completed')
    const run=scores.runs.find(r=>r.model===model&&r.effort===effort)
    for(const task of ['schedule','compare']){
      assert.equal(run[task].total,112)
      assert.deepEqual(run[task].misses,[])
    }
  }
})
test('an exploratory priority boundary remains separate from the frozen trial scores',async()=>{
  const extra=await boundaryProbe()
  assert.deepEqual(extra,load('boundary'))
  assert.equal(extra.exploratory,true)
  assert.deepEqual(extra.results.filter(r=>r.chosen.includes('later')).map(r=>r.effort),['high','high'])
})
test('failures stay in the denominator, zero times count and only the first row is cold',()=>{
  const rows=[
    {id:'P1',expected:'grip',offline:'grip',pick:null,valid:false,ms:500},
    {id:'P2',expected:'grip',offline:'general',pick:'grip',valid:false,ms:0},
    {id:'U1',expected:'general',offline:'general',pick:null,valid:false,ms:600}
  ]
  const s=summarize(rows)
  assert.equal(s.total,3)
  assert.equal(s.correct,1)
  assert.equal(s.failed,2)
  assert.equal(s.gains,1)
  assert.equal(s.losses,2)
  assert.equal(s.unsafe,1)
  assert.equal(s.falseSpecializations,0)
  assert.equal(s.warmP95,0)
  assert.equal(summarize(rows.slice(0,1)).warmP95,null)
})
test('raw prediction IDs remain reviewable and invalid recommendations are caught',()=>{
  const {settings,rows}=load('minilm')
  const row=rows[0]
  assert.ok(validIds(row,settings))
  for(const key of ['foods','exercises','evidence']){
    assert.equal(validIds({...row,[key]:['missing-id']},settings),false)
  }
})
test('the recorded inference study is reproducible from per-prompt data and agreed by all candidates',async()=>{
  const runs=study()
  const expected=load('summary')
  assert.deepEqual(Object.keys(runs),Object.keys(expected))
  for(const [name,{rows,summary}] of Object.entries(runs)){
    assert.deepEqual(summary,expected[name])
    assert.equal(rows.length,30)
    assert.equal(new Set(rows.map(r=>r.id)).size,30)
    assert.equal(summary.controls,8)
    for(const {model,effort} of load('coding').runs){
      const {compare}=await import('./evaluation/day6/trials/'+model+'-'+effort+'.mjs')
      const comparison=compare(structuredClone(rows))
      for(const [key,value] of Object.entries(comparison))assert.equal(value,summary[key],key)
    }
  }
  assert.equal(runs.offline.summary.correct,19)
  assert.equal(runs.minilm.summary.correct,22)
  assert.equal(runs['qwen-default'].summary.failed,30)
  assert.equal(runs['qwen-cpu'].summary.correct,23)
  assert.equal(runs['qwen-cpu'].summary.failed,0)
  for(const key of ['minilm','qwen-cpu'])assert.equal(runs[key].summary.unsafe,0)
  assert.equal(load('qwen-default').digest,load('qwen-cpu').digest)
})

test('the model study closes S12 while leaving the three new misleading controls visible',()=>{
  const resolution=load('resolutions').S12
  const issues=load('issues')
  assert.equal(resolution.state,'Verified')
  assert.equal(issues[0].state,'Open')
  assert.equal(issues[0].id,'S14')
  const html=read('../index.html')
  for(const item of [{...resolution,id:'S12'},...issues]){
    assert.ok(html.includes('id="'+item.id+'" data-state="'+item.state+'"'))
    assert.ok(read('../'+item.link).length)
  }
  assert.equal((html.match(/data-case="/g)||[]).length,30)
  assert.equal((html.match(/data-gained="true"/g)||[]).length,3)
  const controls=study().minilm.rows.filter(r=>r.expected==='general'&&r.pick!=='general')
  assert.deepEqual(controls.map(r=>r.id),['U61','U62','U63'])
})
