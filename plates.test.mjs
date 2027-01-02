import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import photo from './photo.js'
import worker from './vision-worker.js'
import food from './food-text.js'
import coach from './coach.js'
import {metrics} from './tools/plate-metrics.mjs'

const bytes=file=>readFileSync(new URL(file,import.meta.url))
const data=file=>JSON.parse(bytes(file+'.json'))
const legacy=data('photo-index'),plates=data('plate-index'),labels=data('food-vectors')
const old=data('evaluation/day3/photos'),fresh=data('evaluation/vision/fresh'),refs=data('evaluation/vision/references')
const results=data('evaluation/vision/results')
const run=r=>worker.rank(Array(10).fill(r.vector),labels,legacy,plates)
const signature=i=>Array.from({length:512},(_,j)=>j===i?512:0)

test('all credited public references are disjoint from evaluation inputs',()=>{
  const all=[...old,...refs,...fresh]
  for(const field of ['id','url','page','sha256'])assert.equal(new Set(all.map(r=>r[field])).size,all.length)
  assert.deepEqual(plates.references.map(r=>r.id),refs.map(r=>r.id))
  for(const r of plates.references){
    const source=refs.find(s=>s.id===r.id)
    assert.match(r.id,/^D\d+$/)
    for(const field of ['author','license','page','terms'])assert.ok(r[field]&&r[field]===source[field])
    assert.deepEqual(r.labels,source.expected)
    assert.equal(r.vector.length,512)
  }
  assert.equal(plates.prompts.length,48)
  for(const [,v] of plates.prompts)assert.ok(v.length===512&&v.every(Number.isFinite))
})
test('automatic and regional drafts use recognized Indian foods and abstain on controls',()=>{
  for(const r of [...legacy.references,...plates.references]){
    const raw=run(r),result=photo.review(raw)
    if(!r.labels.length)assert.ok(result.background)
    assert.ok(result.selected.length<=4)
    for(const name of [...result.options,...photo.regionOptions(raw,0)])assert.equal(food.parse(name,true).parts.length,1)
    const draft=food.parse(result.draft||'',true)
    assert.deepEqual(draft.parts.map(p=>p.name),result.selected)
    for(const p of draft.parts)assert.ok(p.grams>0&&p.count>=1&&p.count<=4)
  }
})
test('paired totals, labels and digest match the shipped code and every archived case',()=>{
  for(const [file,hash] of Object.entries(results.code)){
    const original=['photo.js','food-text.js','tools/plate-evaluate.mjs'].includes(file)?'evaluation/vision/original/'+file.split('/').at(-1):file
    assert.equal(createHash('sha256').update(bytes(original)).digest('hex'),hash,file)
  }
  for(const [split,sources] of [['regression',old.filter(r=>r.id.startsWith('B'))],['fresh',fresh]]){
    const {predictions,...summary}=results[split]
    assert.deepEqual(metrics(predictions),summary)
    assert.deepEqual(predictions.map(({id,expected,groups})=>[id,expected,Object.fromEntries(groups.map(r=>[r.name,r.expected]))]),
      sources.map(r=>[r.id,r.expected,r.pieces||{}]))
    assert.ok(summary.mixed.after.exact>summary.mixed.before.exact)
    assert.ok(summary.all.after.f1>summary.all.before.f1)
  }
  const logs=data('evaluation/day3/photo-test')
  assert.deepEqual(results.regression.predictions.map(r=>r.before),logs.predictions.map(r=>r.after))
  assert.equal(results.regression.all.after.rejected,4)
  assert.equal(results.fresh.pieces.after.groups,7)
  assert.equal(results.gramMAE,null)
})
test('similar plates recover confirmed amounts, use corrected substitutions and skip conflicting matches',()=>{
  const first=signature(0),near=signature(0)
  near[1]=40
  const parsed=food.parse('3 idli, 0.5 katori sambar, 24 g peanut chutney',true)
  const saved=photo.learn([],first,parsed)
  const text=photo.recall(saved,near)
  assert.deepEqual(food.parse(text,true).total,parsed.total)
  assert.equal(food.parse(text,true,{'idli|piece':44}).parts[0].grams,132)
  assert.equal(photo.recall(saved,signature(1)),undefined)
  const changed=photo.learn(saved,near,food.parse('1 roti',true))
  assert.equal(changed.length,1)
  assert.equal(photo.recall(changed,first),'1 piece roti')
  assert.equal(photo.recall([changed[0],saved[0]],first),undefined)
  assert.deepEqual(coach.localProfile({photoMemory:saved}),{})
})
test('personal examples are bounded, validated, and cannot contain arbitrary photo metadata',()=>{
  let memory=[]
  for(let i=0;i<14;i++)memory=photo.learn(memory,signature(i),food.parse('Breakfast - 2 dosas',true))
  assert.equal(memory.length,12)
  assert.equal(photo.recall(memory,signature(0)),undefined)
  assert.equal(memory[0].draft,'2 piece dosa')
  assert.equal(photo.learn(memory,signature(3),food.parse('unknown',true)),memory)
  assert.equal(photo.learn(memory,[NaN],food.parse('dosa',true)),memory)
  assert.deepEqual(photo.examples([null,{},[] ,{signature:signature(0),draft:'<img>'}]),[])
  assert.equal(photo.recall({},signature(0)),undefined)
})

test('cropped-copy retrieval totals and distinct-photo comparisons stay separate from recognition',()=>{
  const run=data('evaluation/vision/recall')
  assert.deepEqual(run.cases.map(c=>c.id),fresh.map(r=>r.id))
  assert.equal(run.examples,fresh.length)
  assert.equal(run.recovered,run.cases.filter(c=>c.recovered).length)
  assert.equal(run.differentPairs,fresh.length*(fresh.length-1))
  assert.equal(run.otherMatches,run.cases.flatMap(c=>c.otherMatches).length)
  assert.equal(run.cropFraction,0.94)
})
