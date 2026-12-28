import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {render} from './tools/report.mjs'

const file=name=>new URL('evaluation/'+name,import.meta.url)
const read=name=>readFileSync(file(name),'utf8')
const load=name=>JSON.parse(read(name+'.json'))
const before=load('baseline/initial'),after=load('baseline/verified')

test('Day 1 fixtures, predictions and benchmark denominators stay comparable',()=>{
  const goals=load('goals')
  for(const [benchmark,run] of [[before,'minilm'],[after,'minilm-verified']]){
    for(const key of ['goals','meals']){
      assert.equal(benchmark.inputs[key],createHash('sha256').update(read(key+'.json')).digest('hex'))
    }
    const model=load('baseline/'+run)
    assert.equal(benchmark.commit,model.commit)
    assert.deepEqual(model.rows.map(r=>[r.id,r.expected]),goals.map(([id,,expected])=>[id,expected]))
    assert.ok(model.rows.every(r=>r.valid&&Number.isFinite(r.similarity)))
    for(const [group,scores] of Object.entries(model.summary)){
      const rows=model.rows.filter(row=>group==='all'||row.id.startsWith(group))
      assert.equal(scores.n,rows.length)
      for(const method of ['offline','hybrid'])assert.equal(scores[method],rows.filter(r=>r.expected===r[method]).length)
    }
    assert.deepEqual(model.rows.map(r=>r.offline),benchmark.details.prompts.map(r=>r.predicted))
  }
  for(const [key,gate] of Object.entries(after.gates)){
    assert.ok(gate.total>0)
    assert.equal(gate.total,before.gates[key].total)
    assert.equal(gate.passed,gate.total,key)
  }
  assert.equal(before.gates.gear.misses.length,52)
  assert.equal(before.gates.landRun.misses.length,24)
  assert.equal(after.visuals.before.cable+after.visuals.before.machine,0)
  assert.equal(after.visuals.cable+after.visuals.machine,after.visuals.required)
})

test('published Day 1 report matches the saved results and links every issue to a requirement and evidence',()=>{
  const tickets=load('issues'),requirements=read('../docs/REQUIREMENTS.md')
  assert.equal(new Set(tickets.map(t=>t.id)).size,tickets.length)
  for(const t of tickets){
    assert.ok(requirements.includes('| '+t.req+' |'),t.id)
    assert.ok(existsSync(file(t.link)),t.link)
    assert.ok(t.repro&&t.accept&&t.evidence)
  }
  assert.deepEqual(tickets.filter(t=>t.priority==='P0'&&t.state==='Open').map(t=>t.id),['S04','S05'])
  assert.equal(read('index.html'),render(),'Rebuild the report with node tools/report.mjs')
})

test('Day 2 resolutions retain the Day 1 counterexamples and expose the measured result',()=>{
  const snapshot=load('day2/verified'),updates=load('day2/resolutions'),run=snapshot.quality.multiGoal
  assert.deepEqual(snapshot.inputs,after.inputs)
  assert.equal(after.quality.multiGoal.overBudgetDates,3)
  assert.equal(run.pending,0)
  assert.equal(run.dailyBudget,45)
  assert.equal(run.sessions,9)
  assert.equal(Object.values(run.plannedMinutes).reduce((a,b)=>a+b,0),270)
  assert.ok(Object.values(run.plannedMinutes).every(m=>m>0&&m<=45))
  assert.deepEqual(run.loggedKcalVisible,[475,475,475])
  assert.equal(new Set(run.remainingKcal).size,1)
  for(const key of ['indianSwap','indianMenu','indianCoverage','sharedCalendar','sharedDiary']){
    assert.ok(snapshot.gates[key].total>0)
    assert.equal(snapshot.gates[key].passed,snapshot.gates[key].total)
  }
  for(const id of ['S04','S05']){
    assert.equal(updates[id].state,'Verified')
    assert.ok(existsSync(file(updates[id].link)))
    assert.ok(read('index.html').includes('id="'+id+'" data-state="Verified"'))
  }
})
