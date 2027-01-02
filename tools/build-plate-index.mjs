// Build from credited public reference images only. Keep all features outside git.
import fs from 'node:fs'
import {join} from 'node:path'
const dir=process.argv[2]
const read=path=>JSON.parse(fs.readFileSync(path))
const manifest=name=>read(new URL('../evaluation/vision/'+name+'.json',import.meta.url))
const prompts=[...read(join(dir,'additions.json')),...read(join(dir,'count-vectors.json'))]
const descriptions=[...manifest('descriptions'),...manifest('counts')]
const valid=v=>Array.isArray(v)&&v.length===512&&v.every(Number.isFinite)
if(prompts.length!==descriptions.length||prompts.some(([key,v],i)=>key!==descriptions[i][0]||!valid(v)))throw Error('Check prompt vectors')
const references=manifest('references').map(({id,expected:labels,page,author,license,terms})=>{
  const [feature]=read(join(dir,id+'.features'))
  if(!/^D\d+$/.test(id)||!valid(feature))throw Error('Check reference '+id)
  return {id,labels,page,author,license,terms,vector:feature.map(x=>+x.toFixed(5))}
})
fs.writeFileSync(new URL('../plate-index.json',import.meta.url),JSON.stringify({prompts,references}))
