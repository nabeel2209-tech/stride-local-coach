// Both policies see identical CLIP outputs. No corrections or saved portions.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import original from '../evaluation/day3/original/photo.js'
import previous from '../evaluation/day3/original/vision-worker.js'
import photo from '../evaluation/vision/original/photo.js'
import worker from '../vision-worker.js'
import food from '../evaluation/vision/original/food-text.js'
import {metrics} from './plate-metrics.mjs'

const read=path=>readFileSync(new URL((['photo.js','food-text.js'].includes(path)?'../evaluation/vision/original/':'../')+path,import.meta.url))
const json=path=>JSON.parse(read(path+'.json'))
const index=json('photo-index'),labels=json('food-vectors'),plates=json('plate-index')
const dir=process.argv[2]
const score=rows=>{
  const predictions=rows.map(({id,expected,pieces={}})=>{
    const features=JSON.parse(readFileSync(join(dir,id+'.features')))
    if(features.length!==10||features.some(v=>v.length!==512||!v.every(Number.isFinite)))throw Error('Check features '+id)
    const before=original.review(previous.rank(features,labels,index))
    const after=photo.review(worker.rank(features,labels,index,plates))
    const oldDraft=food.parse(before.selected.join(', '),true)
    const newDraft=food.parse(after.draft||'',true)
    if(newDraft.unknown.length||after.selected.join()!==newDraft.parts.map(p=>p.name).join())throw Error('Draft mismatch '+id)
    const count=(draft,name)=>draft.parts.find(p=>p.name===name)?.count||0
    const groups=Object.entries(pieces).map(([name,expected])=>({name,expected,before:count(oldDraft,name),after:count(newDraft,name)}))
    return {id,expected,before:before.selected,after:after.selected,groups}
  })
  return {...metrics(predictions),predictions}
}
const inputs=['photo-index.json','food-vectors.json','plate-index.json','evaluation/day3/photos.json','evaluation/vision/fresh.json',
  'evaluation/day3/original/photo.js','evaluation/day3/original/vision-worker.js','photo.js','vision-worker.js','food-text.js','tools/plate-metrics.mjs','tools/plate-evaluate.mjs']
const code=Object.fromEntries(inputs.map(path=>[path,createHash('sha256').update(read(path==='tools/plate-evaluate.mjs'?'evaluation/vision/original/plate-evaluate.mjs':path)).digest('hex')]))
console.log(JSON.stringify({code,weighedPortions:0,gramMAE:null,
  regression:score(json('evaluation/day3/photos').filter(r=>r.id.startsWith('B'))),
  fresh:score(json('evaluation/vision/fresh'))},null,2))
