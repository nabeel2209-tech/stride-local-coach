// Measure only the frozen fictional inputs. The app's inference path stays unchanged.
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {interpret} from '../model.mjs'
import Stride from '../engine.js'
import SharedCoach from '../coach.js'

const cases=['day3','day6'].flatMap(day=>JSON.parse(readFileSync(new URL('../evaluation/'+day+'/goals.json',import.meta.url))))
const settings={indianOnly:true,level:'New',equipment:'gym',diet:'vegetarian',exclude:['Paneer'],india:true}
const endpoint='http://127.0.0.1:'+(process.env.OLLAMA_PORT||'11434')
const get=async path=>(await fetch(endpoint+path,{redirect:'error'})).json()
const model=(await get('/api/tags')).models.find(m=>m.name==='qwen2.5:7b')
if(!model)throw Error('Install qwen2.5:7b locally before this optional replay')
const version=(await get('/api/version')).version
const rows=[]
const original=globalThis.fetch
let rawTop
// Keep just the raw focus from the first stage. Never emit prompts or full responses.
globalThis.fetch=async (url,options)=>{
  if(url!==endpoint+'/api/chat')throw Error('Unexpected inference endpoint')
  const response=await original(url,options)
  if(response.ok&&rawTop===null){
    const content=(await response.clone().json()).message.content
    rawTop=JSON.parse(content).areas?.[0]??null
  }
  return response
}
try{
  for(const [id,text] of cases){
    const started=performance.now()
    const offline=Stride.match(text)[0]
    const offlineMs=Number((performance.now()-started).toFixed(4))
    rawTop=null
    const begin=performance.now()
    let result
    try{result=await interpret(text,SharedCoach.localProfile(settings))}
    catch{result=null}
    const ms=Math.round(performance.now()-begin)
    const pick=result?.areas[0]??null
    rows.push({id,offline,offlineMs,rawTop,pick,ms,exercises:result?.exercises??[],foods:result?.foods??[],evidence:result?.evidence??[]})
    console.error(id,pick,ms)
  }
}finally{globalThis.fetch=original}
console.log(JSON.stringify({commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  node:process.version,version,model:model.name,digest:model.digest,quantization:model.details.quantization_level,settings,rows},null,2))
