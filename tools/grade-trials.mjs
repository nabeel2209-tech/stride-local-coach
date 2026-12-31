// Independent oracles. Use only with reviewed, repository-local modules.
import {isDeepStrictEqual as equal} from 'node:util'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const row=(expected,offline,pick,ms,valid=true)=>({expected,offline,pick,ms,valid})
const hit=ms=>row('a','a','a',ms)
const warm=(...numbers)=>[hit(800),...numbers.map(hit)]
const comparisons=[
  [],[hit(3)],[hit(100),hit(0)],[row('a','b',null,1),hit(2)],
  [hit(8),row('a','a',null,4,false)],[hit(8),row('a','b','a',1,false)],
  [hit(0),row('a','b','c',null,false)],[hit(4),row('b','b','a',0)],
  [hit(null),hit(0.12),hit(null)],[hit(2),hit(10),hit(3)],
  warm(...Array.from({length:20},(_,i)=>20-i)),warm(...Array.from({length:21},(_,i)=>i+1))
].map(rows=>[rows.map((r,i)=>({id:String(i),...r}))])
const session=(goal,minutes,priority=1,status='open')=>({goal,minutes,priority,status})
const done=(minutes=12)=>session('a',minutes,90,'done')
const a=session('a',4),b=session('b',6),c=session('c',4)
const blocked=session('x',1,100,'blocked')
const schedules=[
  [[],0],[[a,b],0],[[done(),done(),a],20],[[blocked,b],7],[[a,done(4),b],14],
  [[a,session('a',6,2),b],10],[[a,b,session('c',10,2)],10],
  [[session('a',9,4),session('b',5,3),session('c',5,3)],10],
  [[a,b,c],6],[[session('a',4,0),session('b',1,0)],7],
  [[blocked,blocked,a,...Array(7).fill(blocked),c],4],
  [[done(4),c,session('b',4),a,session('e',4)],12]
].map(([rows,limit])=>[rows.map((r,i)=>({id:'id'+(20-i),...r})),limit])

function referenceComparison(rows){
  const times=rows.slice(1).flatMap(r=>r.pick!==null&&r.ms!==null?[r.ms]:[]).sort((a,b)=>a-b)
  const wins=rows.filter(r=>r.pick===r.expected)
  const gains=wins.filter(r=>r.offline!==r.expected).length
  const baseline=rows.filter(r=>r.expected===r.offline).length
  return {total:rows.length,correct:wins.length,gains,losses:baseline-wins.length+gains,
    unsafe:rows.filter(r=>r.pick!==null&&!r.valid).length,failed:rows.filter(r=>r.pick===null).length,
    warmP95:times.at(-1-Math.floor(times.length/20))??null}
}

// Enumerate by goal, then compare scores and prefer the earliest differing row.
function referenceSchedule(rows,limit){
  const used=new Set()
  let spent=0
  for(const r of rows)if(r.status==='done'){used.add(r.goal);spent+=r.minutes}
  const groups=new Map()
  rows.forEach((r,i)=>{
    if(r.status!=='open'||used.has(r.goal))return
    if(!groups.has(r.goal))groups.set(r.goal,[])
    groups.get(r.goal).push(i)
  })
  let options=[{indices:[],priority:0,minutes:spent,mask:0}]
  for(const group of groups.values()){
    const extra=[]
    for(const o of options)for(const i of group){
      const r=rows[i]
      if(o.minutes+r.minutes<=limit)extra.push({indices:[...o.indices,i],priority:o.priority+r.priority,
        minutes:o.minutes+r.minutes,mask:o.mask+2**(rows.length-1-i)})
    }
    options=options.concat(extra)
  }
  const best=options.sort((a,b)=>b.priority-a.priority||b.indices.length-a.indices.length||
    b.minutes-a.minutes||b.mask-a.mask)[0]
  return {chosen:best.indices.sort((a,b)=>a-b).map(i=>rows[i].id),minutes:best.minutes,over:Math.max(0,spent-limit)}
}

function cases(){
  let seed=60311
  const int=n=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(n*seed/2**32)
  }
  const focus=()=>['general','hiking','grip'][int(3)]
  const random=fn=>Array.from({length:100},fn)
  return {
    compare:[...comparisons,...random(()=>[Array.from({length:int(54)},(_,i)=>({id:String(i),
      ...row(focus(),focus(),int(5)?focus():null,int(5)?int(70)/2:null,!!int(3))}))])],
    schedule:[...schedules,...random(()=>[Array.from({length:int(13)},(_,i)=>({id:String(100-i),
      ...session(String(int(6)),1+int(12),int(5),['open','open','open','open','done','blocked'][int(6)])})),int(40)])]
  }
}
const digest=path=>createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex')
export async function grade(){
  const suite=cases()
  const runs=[]
  for(const model of ['gpt-6.2-sol','gpt-6.2-astra'])for(const effort of ['low','high']){
    const file='../evaluation/day6/trials/'+model+'-'+effort+'.mjs'
    const candidate=await import(file)
    const run={model,effort,sha256:digest(file)}
    for(const [key,inputs] of Object.entries(suite)){
      const reference=key==='compare'?referenceComparison:referenceSchedule
      const misses=[]
      for(const [i,input] of inputs.entries()){
        const copy=structuredClone(input)
        try{
          const expected=reference(...input)
          const result=candidate[key](...copy)
          if(!equal(result,expected)||!equal(input,copy)||!equal(candidate[key](...copy),expected)||!equal(copy,input))misses.push(i)
        }catch{misses.push(i)}
      }
      run[key]={total:inputs.length,passed:inputs.length-misses.length,misses}
    }
    runs.push(run)
  }
  return {prompt:digest('../evaluation/day6/task.md'),grader:digest('./grade-trials.mjs'),seed:60311,runs}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(await grade(),null,2))
