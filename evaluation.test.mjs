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

test('Day 3 paired results retain missed cases, independent image splits and null weight error',()=>{
  const photos=load('day3/photo-test'),manifest=load('day3/photos')
  const before=load('day3/before'),after=load('day3/after')
  assert.equal(photos.portionMAE,null)
  assert.equal(photos.weighedPortions,0)
  for(const [name,digest] of photos.code){
    assert.equal(createHash('sha256').update(read('../'+name)).digest('hex'),digest,name)
  }
  assert.deepEqual(photos.predictions.map(r=>r.id),manifest.filter(r=>r.id.startsWith('B')).map(r=>r.id))
  assert.ok(photos.predictions.every(r=>r.nearest.startsWith('A')))
  for(const method of ['before','after']){
    const r=photos.all[method]
    assert.equal(r.tp+r.fn,47)
    assert.equal(r.n,r.meals+r.controls)
    assert.equal(r.precision,+(r.tp/(r.tp+r.fp)).toFixed(3))
    assert.equal(r.recall,+(r.tp/(r.tp+r.fn)).toFixed(3))
    assert.equal(r.correctionRate,+((r.meals-r.exact)/r.meals).toFixed(3))
  }
  assert.ok(photos.all.after.f1>photos.all.before.f1)
  assert.equal(photos.mixed.after.exact,0)
  assert.ok(after.text.indian.positive.passed>before.text.indian.positive.passed)
  assert.equal(after.text.indian.controls.passed,after.text.indian.controls.total)
  assert.ok(after.nutrition.every(d=>d.days.length===7&&d.days.every(r=>r.ok)))
  for(const file of ['day3/minilm','day3/hold-before','day3/hold-after']){
    const run=load(file),cases=load(file.includes('hold')?'day3/goals':'goals')
    assert.deepEqual(run.rows.map(r=>[r.id,r.expected]),cases.map(([id,,area])=>[id,area]))
    assert.equal(run.summary.all.hybrid,run.rows.filter(r=>r.hybrid===r.expected).length)
    assert.ok(run.rows.every(r=>r.valid))
  }
  for(const [id,update] of Object.entries(load('day3/resolutions'))){
    assert.ok(existsSync(file(update.link)))
    assert.ok(read('index.html').includes('id="'+id+'" data-state="'+update.state+'"'))
  }
})

test('Day 4 pairs five Chrome layouts with the prior form and preserves the S10 evidence',()=>{
  const results=load('day4/browser')
  assert.deepEqual(results.errors,[])
  const after=results.runs.filter(row=>row.version==='after')
  assert.deepEqual(after.map(row=>row.width),[320,390,768,844,1366])
  for(const row of after){
    const initial=results.runs.find(r=>r.version==='before'&&r.width===row.width&&r.height===row.height)
    assert.equal(initial.setup.fields,24)
    assert.equal(row.setup.fields,3)
    assert.equal(row.home.targets,5)
    assert.equal(row.home.navOverflow,0)
    assert.equal(row.setupVisible,true)
    assert.equal(row.journey,'pass')
    assert.ok(Object.keys(row.screens).length>=23)
    assert.ok(Object.values(row.screens).every(n=>n===0))
  }
  assert.equal(load('issues').find(i=>i.id==='S10').state,'Open')
  const item=load('day4/resolutions').S10
  assert.ok(existsSync(file(item.link)))
  assert.ok(read('index.html').includes('id="S10" data-state="'+item.state+'"'))
  for(const [,path] of read('index.html').matchAll(/src="(\.\.\/evidence\/day4\/[^"]+)"/g))assert.ok(existsSync(file(path)))
})
