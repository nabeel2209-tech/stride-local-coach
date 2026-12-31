// Offline readback of public synthetic predictions. No weights, API calls or storage.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import Stride from '../engine.js'
import Training from '../training.js'
import Nutrition from '../nutrition.js'
import Knowledge from '../knowledge.js'

const load=name=>JSON.parse(readFileSync(new URL('../evaluation/'+name+'.json',import.meta.url)))
const count=(rows,condition)=>rows.filter(condition).length
export function summarize(rows){
  const warm=rows.slice(1).filter(r=>r.pick!==null).map(r=>r.ms).sort((a,b)=>a-b)
  const quantile=p=>warm[Math.ceil(p*warm.length)-1]??null
  const supported=rows.filter(r=>r.expected!=='general')
  const controls=rows.filter(r=>r.expected==='general')
  const hits=set=>count(set,r=>r.pick===r.expected)
  return {
    total:rows.length,correct:hits(rows),gains:count(rows,r=>r.pick===r.expected&&r.offline!==r.expected),
    losses:count(rows,r=>r.pick!==r.expected&&r.offline===r.expected),
    unsafe:count(rows,r=>r.pick!==null&&!r.valid),failed:count(rows,r=>r.pick===null),
    firstMs:rows[0].ms,warmN:warm.length,warmMedian:quantile(.5),warmP95:quantile(.95),
    controls:controls.length,falseSpecializations:count(controls,r=>r.pick!==null&&r.pick!=='general'),
    supported:supported.length,supportedCorrect:hits(supported),
    rawCorrect:count(rows,r=>r.rawTop===r.expected),rawReturned:count(rows,r=>r.rawTop!==null),
    byGroup:Object.fromEntries(['D','P','U'].map(group=>{
      const set=rows.filter(r=>r.id.startsWith(group))
      return [group,{correct:hits(set),total:set.length}]
    }))
  }
}
export function validIds(row,settings){
  return row.exercises.every(id=>Training.byId.get(id)?.level==='beginner')&&
    row.foods.every(id=>Nutrition.byId.has(id)&&Nutrition.allowed(Nutrition.byId.get(id),settings))&&
    row.evidence.every(id=>Object.hasOwn(Knowledge.references,id))
}
export function study(){
  const cases=[...load('day3/goals'),...load('day6/goals')]
  const names=['offline','minilm','qwen-default','qwen-cpu']
  const trials={}
  const initial=load('day6/qwen-default')
  for(const name of names){
    const data=name==='offline'?initial:load('day6/'+name)
    // The CLI recorded HEAD at completion. The CPU run spanned the candidate commit.
    const effort=load('day6/effort')
    const expectedRevision=name==='qwen-cpu'?effort.candidateRevision:effort.protocolRevision
    assert.equal(data.commit,expectedRevision)
    assert.deepEqual(data.settings,initial.settings)
    assert.deepEqual(data.rows.map(r=>r.id),cases.map(([id])=>id))
    const rows=data.rows.map((row,i)=>{
      // Day 6 is a historical comparison. Later intent rules must not rescore it.
      const [id,,expected]=cases[i]
      const offline=initial.rows[i].offline
      assert.equal(row.offline,offline,id)
      const pick=name==='offline'?offline:name==='minilm'?row.hybrid:row.pick
      const ms=name==='offline'?row.offlineMs:row.ms
      assert.ok(pick===null||Object.hasOwn(Stride.library,pick),id)
      assert.ok(Number.isFinite(ms)&&ms>=0,id)
      const valid=pick!==null&&(name==='offline'||validIds(row,data.settings))
      if(name==='minilm'){
        assert.equal(expected,row.expected)
        assert.equal(valid,row.valid)
      }
      return {id,expected,offline,pick,valid,ms,rawTop:name==='offline'?null:row.rawTop}
    })
    trials[name]={summary:summarize(rows),rows}
  }
  return trials
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=Object.fromEntries(Object.entries(study()).map(([name,r])=>[name,r.summary]))
  console.log(JSON.stringify(result,null,2))
}
