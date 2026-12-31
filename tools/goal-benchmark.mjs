// Optional online experiment. Only the checked-in fictional prompts are used.
// Run the app's real worker with a browser API bridge and a single warm cache.
import {Worker} from 'node:worker_threads'
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {execFileSync} from 'node:child_process'
import Stride from '../engine.js'
import Training from '../training.js'
import Nutrition from '../nutrition.js'
import Knowledge from '../knowledge.js'
import Guidance from '../guidance.js'

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8')
const holdout=process.argv.includes('--holdout')
const day7=process.argv.includes('--day7')
const day6=process.argv.includes('--day6')||day7
const cases=JSON.parse(await read(holdout||day6?'evaluation/day3/goals.json':'evaluation/goals.json'))
if(day6)cases.push(...JSON.parse(await read('evaluation/day6/goals.json')))
if(day7)cases.push(...JSON.parse(await read('evaluation/day7/goals.json')))
const code=await read('semantic-worker.js')
const coach=runInNewContext((await read('browser-coach.js'))+';BrowserCoach',{Stride,Training,Nutrition,Knowledge,Guidance})
const url=code.match(/import\('([^']+)'\)/)[1]
const hash='bcf7cf304e51f470ed59409622b9d6ffbad80dfcf5baf6a40c919e4b9c4ff812'
const response=await fetch(url,{signal:AbortSignal.timeout(45000)})
if(!response.ok)throw Error('Could not fetch the pinned browser runtime')
const runtime=Buffer.from(await response.arrayBuffer())
if(createHash('sha256').update(runtime).digest('hex')!==hash)throw Error('Unexpected runtime bytes. Review version before running.')
const dir=await mkdtemp(join(tmpdir(),'stride-eval-'))
let worker
try{
  await writeFile(join(dir,'runtime.mjs'),runtime)
  const path=join(dir,'worker.mjs')
  await writeFile(path,`import {parentPort} from 'node:worker_threads'
    globalThis.self=globalThis
    globalThis.location=new URL('https://nabeel2209-tech.github.io/stride-local-coach/semantic-worker.js')
    globalThis.process=undefined
    globalThis.postMessage=data=>parentPort.postMessage(data)
    ${code.replace(url,'./runtime.mjs')}
    parentPort.on('message',data=>self.onmessage({data}))`)
  worker=new Worker(path)
  function encode(texts){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('Worker timeout')),90000)
      worker.once('error',failed)
      function failed(error){clearTimeout(timer);reject(error)}
      worker.once('message',values=>{
        clearTimeout(timer)
        worker.off('error',failed)
        if(!Array.isArray(values)||values.length!==texts.length-1||!values.every(Number.isFinite))reject(Error('Model unavailable, no simulated scores recorded'))
        else resolve(values)
      })
      worker.postMessage(texts)
    })
  }
  const settings={indianOnly:true,level:'New',equipment:'gym',diet:'vegetarian',exclude:['Paneer'],india:true}
  const rows=[]
  for(const [id,name,expected] of cases){
    const start=performance.now()
    let raw
    let result
    try{result=await coach.interpret(name,settings,async texts=>{
      const scores=await encode(texts)
      raw??=scores
      return scores
    })}catch(error){
      if(!day6)throw error
      rows.push({id,expected,offline:Stride.match(name)[0],hybrid:null,rawTop:null,valid:false,
        ms:Math.round(performance.now()-start),exercises:[],foods:[],evidence:[]})
      console.error(id,'unavailable')
      continue
    }
    if(day7&&result.clarify){
      if(raw||result.areas[0]!=='general')throw Error('Clarification should precede ranking')
      rows.push({id,expected,offline:Stride.match(name)[0],hybrid:'general',rawTop:null,coverage:'clarify',valid:true,
        exercises:[],foods:[],evidence:[],ms:Math.round(performance.now()-start)})
      continue
    }
    const best=Math.max(...raw)
    const valid=result.exercises.every(key=>Training.byId.get(key)?.level==='beginner')&&
      result.foods.every(key=>Nutrition.byId.has(key)&&Nutrition.allowed(Nutrition.byId.get(key),settings))&&
      result.evidence.every(key=>Object.hasOwn(Knowledge.references,key))
    rows.push({id,expected,offline:Stride.match(name)[0],hybrid:result.areas[0],rawTop:Object.keys(Stride.library)[raw.indexOf(best)],
      similarity:Number(best.toFixed(4)),coverage:result.coverage,valid,
      ...(day6?{exercises:result.exercises,foods:result.foods,evidence:result.evidence}:{}),ms:Math.round(performance.now()-start)})
    console.error(id,rows.at(-1).hybrid,expected)
  }
  const summary={}
  for(const subset of ['D','P','U','all']){
    const entries=rows.filter(r=>subset==='all'||r.id.startsWith(subset))
    const correct=method=>entries.filter(r=>r[method]===r.expected).length
    summary[subset]={n:entries.length,offline:correct('offline'),hybrid:correct('hybrid')}
  }
  const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
  console.log(JSON.stringify({commit,node:process.version,runtime:url,sha256:hash,model:code.match(/'feature-extraction','([^']+)'/)[1],
    revision:code.match(/revision:'([^']+)'/)[1],settings,summary,rows},null,2))
  if(rows.some(r=>!r.valid))process.exitCode=1
}finally{
  await worker?.terminate()
  await rm(dir,{force:true,recursive:true})
}
