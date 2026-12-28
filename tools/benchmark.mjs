// Offline, synthetic evaluation. Stdout is a JSON artifact. No user storage.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {isDeepStrictEqual as equal} from 'node:util'
import Stride from '../engine.js'
import SharedCoach from '../coach.js'
import Guides from '../guides.js'
import Knowledge from '../knowledge.js'
import Nutrition from '../nutrition.js'
import Training from '../training.js'
import FoodText from '../food-text.js'
import Targets from '../targets.js'
import Routine from '../routine.js'

const root=fileURLToPath(new URL('../',import.meta.url))
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:20e6}).trim()
const previous='d852e6f79dccd86a1f846fe1ef9e0ffd6b41c8bb'
const read=name=>readFileSync(join(root,name),'utf8')
const fixture=name=>JSON.parse(read('evaluation/'+name+'.json'))
const digest=name=>createHash('sha256').update(read('evaluation/'+name+'.json')).digest('hex')
const summary=rows=>({passed:rows.filter(r=>r.ok).length,total:rows.length,misses:rows.filter(r=>!r.ok).map(r=>r.id)})
const gates={}
function check(key,id,ok){
  const gate=gates[key]??={passed:0,total:0,misses:[]}
  gate.total++
  if(ok)gate.passed++
  else gate.misses.push(id)
}
const round=n=>Number(n.toFixed(2))
const percentile=(values,p)=>values.slice().sort((a,b)=>a-b)[Math.ceil(values.length*p)-1]
const measure=fn=>{
  for(let i=0;i<5;i++)fn()
  const times=Array.from({length:40},()=>{
    const start=performance.now()
    fn()
    return performance.now()-start
  })
  return {runs:times.length,medianMs:round(percentile(times,.5)),p95Ms:round(percentile(times,.95))}
}
const exercises=[...Training.byId.values()]
function coverage(guides){
  const result={exercises:exercises.length,animated:0,machine:0,cable:0,otherSetups:0,required:0}
  for(const e of exercises){
    const html=guides.guide(e.name,e)
    if(html.includes('data-frames='))result.animated++
    const category=['machine','cable'].includes(e.equipment)
    if(category)result.required++
    if(html.includes('data-machine=')&&html.includes('machine-frame')&&html.includes('data-frames=')){
      result[category?e.equipment:'otherSetups']++
    }
  }
  return result
}
function oldCoverage(){
  // Read only the earlier guide implementation, evaluated on the same catalog.
  const dir=mkdtempSync(join(tmpdir(),'stride-before-'))
  try{
    for(const name of ['guides.js','motion.js','exercise-frames.js']){
      writeFileSync(join(dir,name),git('show',previous+':'+name))
    }
    return {commit:previous,...coverage(createRequire(import.meta.url)(join(dir,'guides.js')))}
  }finally{rmSync(dir,{recursive:true,force:true})}
}
const visuals=coverage(Guides)
if(process.argv.includes('--compare'))visuals.before=oldCoverage()
for(const e of exercises){
  const html=Guides.guide(e.name,e)
  check('guide',e.id,html.includes('guideSteps')&&html.includes('<svg')&&!/NaN|undefined|Infinity/.test(html))
  if(['machine','cable'].includes(e.equipment))check('apparatus',e.id,
    html.includes('data-machine="'+e.id+'"')&&html.includes('data-frames=')&&html.includes('machine-frame'))
}
const refs=Knowledge.references
for(const [id,r] of Object.entries(refs))check('source',id,id===r.id&&r.finding&&r.population&&r.url.startsWith('https://'))
const start='2027-01-04'
const date=i=>Stride.dateString(new Date(2027,0,4+i,12))
const profile={age:31,height:170,weight:68,sex:'female',aim:'maintain',activity:1,eligible:true}
function goal(area,options={}){
  return {start,days:3,weeks:2,level:'New',name:Stride.library[area][0],areas:[area],minutes:35,baseline:30,
    equipment:'gym',diet:'vegetarian',logs:[],...options}
}
const gear={home:['body only'],bands:['body only','bands'],dumbbells:['body only','dumbbell'],gym:null}
const levels={New:['beginner'],Regular:['beginner','intermediate'],Advanced:['beginner','intermediate','expert']}
const exceptions=[]
const sportGear={cycling:['Bicycling'],swimming:['Kickboard_Swimming','Swimming_Freestyle','Swimming_Backstroke','Swimming_Breaststroke','Swimming_Butterfly'],rowing:['Rowing_On_Water']}
let plans=0,sessions=0
for(const area of Object.keys(Stride.library))for(const equipment of Object.keys(gear))for(const level of Object.keys(levels)){
  const id=[area,equipment,level].join('/')
  const g=goal(area,{equipment,level})
  const first=Stride.plan(g)[0]
  g.avoid=first.selectedIds.slice(0,1)
  g.aiExercises=g.avoid.slice() // an AI preference must not override the exclusion
  const plan=Stride.plan(g)
  plans++
  check('schedule',id,plan.length===g.days*g.weeks&&plan.every((s,i)=>!s.done&&s.date===date(Math.floor(i*7/g.days))))
  for(const s of plan){
    sessions++
    const key=id+'/'+s.index
    const selected=s.selectedIds.map(k=>Training.byId.get(k))
    const r=Routine.describe(s,plan,g)
    check('time',key,s.minutes<=g.minutes&&s.steps.every(([,t])=>t>0)&&s.steps.reduce((sum,[,t])=>sum+t,0)===s.minutes&&r.minutes===s.minutes)
    check('evidence',key,s.refs.length&&s.refs.every(k=>Object.hasOwn(refs,k)))
    check('exercise',key,selected.every(e=>e&&levels[level].includes(e.level)&&!g.avoid.includes(e.id)))
    const mismatch=selected.filter(e=>gear[equipment]&&!gear[equipment].includes(e.equipment))
    for(const e of mismatch)exceptions.push({case:key,id:e.id,equipment:e.equipment})
    check('gear',key,mismatch.every(e=>e.equipment==='other'&&e.category==='cardio'&&sportGear[area]?.includes(e.id)))
    if(area==='running')check('landRun',key,!s.selectedIds.includes('Aqua_Jogging'))
  }
  const log={...plan[0],completed:start,effort:'Hard'}
  const adapted=Stride.plan({...g,logs:[log]})
  check('adapt',id,adapted[0].done&&adapted[1].minutes===25&&adapted[1].refs.includes('recovery')&&adapted.slice(1).every(s=>!s.done))
}

const prompts=fixture('goals').map(([id,text,expected])=>{
  const predicted=Stride.match(text)[0]
  return {id,expected,predicted,ok:expected===predicted}
})
const meals=fixture('meals').map(([id,text,expected])=>{
  const parsed=FoodText.parse(text)
  const observed=parsed.parts.map(p=>[p.name,p.grams])
  const unknown=parsed.unknown.map(u=>u.chunk)
  const ok=expected===null?unknown.length>0:!unknown.length&&equal(expected,observed)
  if(expected===null)check('review',id,ok)
  return {id,expected,observed,unknown,ok}
})
const diets=[
  {diet:'mixed',usual:'Breakfast - pongal, dosa or idli\nLunch - dal and rice daily with vegetables or chicken\nDinner - one roti\nPre workout - banana or toast\nPost workout - milk and dates'},
  {diet:'vegetarian',exclude:['Paneer','Apple'],usual:'Breakfast - poha or upma\nDinner - chapati'},
  {diet:'vegan',onlyAvailable:true,prefer:['Banana','Apple','Almonds','Cooked lentils','Cooked mung beans','Cooked white rice','Cucumber','Carrot','Spinach']}
]
const recipes=d=>d.remaining.map(m=>[m.label,m.name,m.items.map(([key])=>key)])
const metrics=[],menus=[]
let checked=0,withChoice=0
for(const diet of diets){
  const g=goal('strength',{...diet,profile,india:true})
  const names={}
  for(let i=0;i<7;i++){
    const day=date(i),id=diet.diet+'/'+day
    const original=Stride.mealPlan(g,day)
    const target=original.estimate.target
    const gaps=Object.fromEntries(Targets.keys.map(k=>[k,round(100*Math.abs(original.total[k]-target[k])/target[k])]))
    metrics.push({id,gaps})
    check('slots',id,Nutrition.slots.every(k=>original.remaining.some(d=>d.label===k)))
    for(const d of original.remaining){
      names[d.label]??=new Set()
      names[d.label].add(d.name)
      const options=Stride.mealOptions(g,day,d.label)
      checked++
      if(options.length>=2)withChoice++
      check('unique',id+'/'+d.label,new Set([d.name,...options.map(o=>o.dish.name)]).size===options.length+1)
      for(const opt of options){
        const copy=structuredClone(g)
        Nutrition.applyMealOption(copy,day,opt)
        const saved=Stride.mealPlan(JSON.parse(JSON.stringify(copy)),day)
        const key=id+'/'+d.label+'/'+opt.dish.name
        const others=s=>recipes(s).filter(([slot])=>slot!==d.label)
        check('swap',key,equal(others(original),others(saved))&&equal(opt.total,saved.total)&&equal(opt.remaining,saved.remaining))
        check('pantry',key,saved.remaining.every(m=>m.items.every(([key,grams])=>grams>0&&
          (!g.onlyAvailable||g.prefer.includes(key))&&Nutrition.allowed(Nutrition.byId.get(Nutrition.foods[key].fdc),g))))
      }
    }
    const actual={kcal:475,protein:22,carbs:63,fat:15}
    const logged=Stride.mealPlan({...g,intake:[{date:day,slot:'Breakfast',manual:actual}]},day)
    // Independent summation from ingredient weights, including the actual once.
    const items=logged.remaining.flatMap(d=>d.items)
    check('diary',id,!logged.remaining.some(m=>m.label==='Breakfast')&&Targets.keys.every(k=>
      logged.total[k]===actual[k]+Math.round(items.reduce((sum,[label,grams])=>sum+Nutrition.foods[label][k]*grams/100,0))&&
      logged.budget[k]===target[k]-actual[k]))
  }
  menus.push({diet:diet.diet,unique:Object.fromEntries(Object.entries(names).map(([k,v])=>[k,v.size]))})
}
const gaps=Object.fromEntries(Targets.keys.map(k=>{
  const scores=metrics.map(m=>m.gaps[k])
  return [k,{medianPercent:percentile(scores,.5),p95Percent:percentile(scores,.95),within10:scores.filter(x=>x<=10).length}]
}))
const goals=['hiking','shoulders','running'].map(a=>goal(a,{weeks:1,minutes:30,profile}))
goals[0].intake=[{date:start,slot:'Breakfast',manual:{kcal:475,protein:22,carbs:63,fat:15}}]
const state=SharedCoach.migrate({goals,active:0})
state.dailyLimit=45
const calendar=SharedCoach.calendar(state,start)
const views=goals.map((_,active)=>SharedCoach.menu({...state,active},start,null,calendar))
const multiGoal={dailyBudget:state.dailyLimit,plannedMinutes:calendar.totals,
  overBudgetDates:calendar.over.length,pending:calendar.pending.length,
  sessions:calendar.plans.flat().length,changed:calendar.changed.length,
  loggedKcalVisible:views.map(menu=>menu.actual.kcal),
  remainingKcal:views.map(menu=>menu.budget.kcal)}
check('sharedCalendar','S04',!calendar.over.length&&!calendar.pending.length&&
  Object.values(calendar.totals).reduce((a,b)=>a+b,0)===270&&Object.values(calendar.totals).every(t=>t<=45))
check('sharedDiary','S05',views.every(menu=>menu.actual.kcal===475&&menu.eaten.length===1&&
  menu.budget.kcal===menu.estimate.target.kcal-475&&equal(menu.remaining,views[0].remaining)))
// Keep the legacy matrix above for comparisons. Also check the production path
// (Indian pantry and coordinator) on exactly the same 21 synthetic days.
const indian={ingredients:Nutrition.indianIndex.length,days:0,slots:0,withChoice:0,swaps:0}
for(const diet of diets){
  const person=SharedCoach.migrate({goals:[goal('strength',{...diet,profile})]})
  const cal=SharedCoach.calendar(person,start)
  for(let i=0;i<7;i++){
    const current=date(i),id=diet.diet+'/'+current
    const original=SharedCoach.menu(person,current,null,cal)
    indian.days++
    check('indianCoverage',id,Nutrition.slots.every(k=>original.remaining.some(d=>d.label===k)))
    const permitted=meal=>meal.items.every(([key,grams])=>grams>0&&Nutrition.isIndian(key)&&
      (!diet.onlyAvailable||diet.prefer.includes(key))&&Nutrition.allowed(Nutrition.byId.get(Nutrition.foods[key].fdc),person.nutrition))
    for(const dish of original.remaining){
      indian.slots++
      check('indianMenu',id+'/'+dish.label,permitted(dish))
      const options=SharedCoach.menu(person,current,dish.label,cal)
      if(options.length>=2)indian.withChoice++
      for(const option of options){
        const undo=Nutrition.applyMealOption(person.nutrition,current,option)
        const saved=SharedCoach.menu(person,current,null,cal)
        const others=m=>recipes(m).filter(([slot])=>slot!==dish.label)
        check('indianSwap',id+'/'+option.dish.name,saved.remaining.every(permitted)&&
          equal(others(original),others(saved))&&equal(option.total,saved.total))
        indian.swaps++
        undo()
      }
    }
  }
}
const typical=goal('hiking',{...diets[0],india:true,profile,weeks:6})
const latency={calendar:measure(()=>SharedCoach.calendar(state,start)),
  sharedMenu:measure(()=>SharedCoach.menu(state,start,null,calendar)),plan:measure(()=>Stride.plan(typical)),menu:measure(()=>Stride.mealPlan(typical,start)),
  options:measure(()=>Stride.mealOptions(typical,start,'Lunch')),week:measure(()=>Array.from({length:7},(_,i)=>Stride.mealPlan(typical,date(i))))}
const results={commit:git('rev-parse','HEAD'),node:process.version,platform:process.platform,arch:process.arch,
  inputs:{goals:digest('goals'),meals:digest('meals')},counts:{plans,sessions,references:Object.keys(refs).length,
    sources:new Set(Object.values(refs).map(r=>r.url)).size,foods:Nutrition.index.length,eligibleFoods:Nutrition.index.filter(e=>e.tags.length).length},
  gates,visuals,quality:{offline:summary(prompts),text:summary(meals.filter(r=>r.expected)),choiceCoverage:{withChoice,checked},
    gaps,menus,multiGoal,indian,equipmentExceptions:exceptions},latency,details:{prompts,meals,metrics}}
console.log(JSON.stringify(results,null,2))
if(Object.values(gates).some(g=>g.passed!==g.total||!g.total))process.exitCode=1
