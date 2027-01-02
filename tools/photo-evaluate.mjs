// Re-score precomputed image features. Each development image is left out of its own index.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import photo from '../evaluation/day3/original/photo.js'
import worker from '../evaluation/day3/original/vision-worker.js'
import text from '../food-text.js'
const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)))
const meta=read('evaluation/day3/photos.json'),index=read('photo-index.json'),labels=read('food-vectors.json')
const dir=process.argv[2],held=process.argv.includes('--held')
const rows=meta.filter(r=>r.id.startsWith(held?'B':'A'))
const valid=name=>!text.parse(name,true).unknown.length
const canonical=names=>[...new Set(names.map(photo.family))].sort()
const round=x=>+x.toFixed(3)
function score(rows,method,group=canonical){
 let tp=0,fp=0,fn=0,exact=0,corrections=0,abstain=0,controls=0,rejected=0,primary=0,offered=0
 for(const r of rows){
  const pred=group(r[method]),truth=group(r.expected)
  tp+=pred.filter(k=>truth.includes(k)).length
  fp+=pred.filter(k=>!truth.includes(k)).length
  fn+=truth.filter(k=>!pred.includes(k)).length
  if(!truth.length){controls++;if(!pred.length)rejected++;continue}
  if(pred.join()===truth.join())exact++
  else corrections++
  if(!pred.length)abstain++
  if(truth.includes(group(r[method].slice(0,1))[0]))primary++
  if(group(r[method+'Options']).some(k=>truth.includes(k)))offered++
 }
 const meals=rows.length-controls
 return {n:rows.length,meals,controls,rejected,tp,fp,fn,primary,offered,exact,abstain,
  correctionRate:round(corrections/meals),precision:tp+fp?round(tp/(tp+fp)):null,recall:round(tp/(tp+fn)),f1:round(2*tp/(2*tp+fp+fn))}
}
const predictions=[]
for(const {id,expected} of rows){
 const features=JSON.parse(readFileSync(join(dir,id+'.features')))
 if(features.length!==10||!features.every(f=>f.length===512&&f.every(Number.isFinite)))throw Error('Missing features '+id)
 const subset={...index,references:index.references.filter(r=>r.id!==id)}
 const base=photo.analyse(worker.rank(features,labels).scores)
 const enhanced=worker.rank(features,labels,subset)
 const result=photo.review(enhanced)
 const row={id,expected,before:base.selected.filter(valid),beforeOptions:base.options.filter(valid),
  after:result.selected,afterOptions:result.options,uncertain:result.uncertain,nearest:enhanced.neighbors[0].id,
  similarity:enhanced.neighbors[0].score}
 predictions.push(row)
 console.error(id,expected.join('+')||'-','|',row.before.join('+')||'-','=>',row.after.join('+')||'-')
}
const mixed=predictions.filter(r=>r.expected.length>1)
const summary=(group,fn)=>({before:score(group,'before',fn),after:score(group,'after',fn)})
const digest=file=>createHash('sha256').update(readFileSync(new URL((file.endsWith('.js')?'../evaluation/day3/original/':'../')+file,import.meta.url))).digest('hex')
console.log(JSON.stringify({split:held?'held-out':'leave-one-out development',code:['photo.js','vision-worker.js','photo-index.json','evaluation/day3/photos.json'].map(f=>[f,digest(f)]),
 all:summary(predictions),mixed:summary(mixed),strict:summary(predictions,list=>[...new Set(list)].sort()),weighedPortions:0,portionMAE:null,predictions},null,2))
