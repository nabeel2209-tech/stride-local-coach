// Matched synthetic replays. A separate directory can point at an earlier checkout.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {isDeepStrictEqual} from 'node:util'
const root=resolve(process.argv[2]||'.')
const load=createRequire(root+'/app.js')
const Coach=load('./coach'),FoodText=load('./food-text'),Nutrition=load('./nutrition'),Stride=load('./engine')
const fixture=key=>JSON.parse(readFileSync(new URL('../evaluation/'+key+'.json',import.meta.url)))
const round=x=>+x.toFixed(2)
const avg=a=>a.length?round(a.reduce((x,y)=>x+y,0)/a.length):null
const keys=['kcal','protein','carbs','fat']
const columns=fn=>Object.fromEntries(keys.map(k=>[k,fn(k)]))
function checkText(rows,indian){
 const results=rows.map(([id,input,expected])=>{
  const p=FoodText.parse(input,indian)
  const observed=p.parts.map(r=>[r.name,r.grams])
  const ok=expected===null?!!p.unknown.length:!p.unknown.length&&isDeepStrictEqual(observed,expected)
  return {id,ok,review:expected===null,observed,unknown:p.unknown.map(x=>x.chunk)}
 })
 const report=list=>({passed:list.filter(r=>r.ok).length,total:list.length,misses:list.filter(r=>!r.ok).map(r=>r.id)})
 return {positive:report(results.filter(r=>!r.review)),controls:report(results.filter(r=>r.review)),results}
}
const measures=fixture('day3/portions').map(([id,input,items])=>{
 const expected=columns(k=>Math.round(items.reduce((sum,[key,g])=>sum+(typeof key==='number'?Nutrition.byId.get(key).food:Nutrition.foods[key])[k]*g/100,0)))
 const parsed=FoodText.parse(input,true)
 const observed=parsed.unknown.length?null:parsed.total
 return {id,expected,observed,error:observed?columns(k=>Math.abs(expected[k]-observed[k])):null}
})
const portions={evaluated:measures.filter(m=>m.observed).length,total:measures.length,
 meanAbsoluteError:columns(k=>avg(measures.filter(m=>m.error).map(m=>m.error[k]))),measures}
const start='2027-01-04'
const profile={age:31,height:170,weight:68,sex:'female',aim:'maintain',activity:1,eligible:true}
const diets=[
 {diet:'mixed',usual:'Breakfast - pongal, dosa or idli\nLunch - dal and rice daily with vegetables or chicken\nDinner - one roti\nPre workout - banana or toast\nPost workout - milk and dates'},
 {diet:'vegetarian',exclude:['Paneer','Apple'],usual:'Breakfast - poha or upma\nDinner - chapati'},
 {diet:'vegan',onlyAvailable:true,prefer:['Banana','Apple','Almonds','Cooked lentils','Cooked mung beans','Cooked white rice','Cucumber','Carrot','Spinach']}
]
const goal=area=>({start,days:3,weeks:2,level:'New',name:Stride.library[area][0],areas:[area],minutes:35,baseline:30,equipment:'gym',logs:[]})
const nutrition=diets.map(diet=>{
 const state=Coach.migrate({goals:[{...goal('strength'),...diet,profile}]})
 const cal=Coach.calendar(state,start)
 const days=Array.from({length:7},(_,i)=>{
  const date=Coach.shift(start,i),menu=Coach.menu(state,date,null,cal)
  const gap=columns(k=>round(100*(menu.total[k]-menu.estimate.target[k])/menu.estimate.target[k]))
  const ok=menu.remaining.every(m=>m.items.every(([k,g])=>g>0&&Nutrition.isIndian(k)&&(!diet.onlyAvailable||diet.prefer.includes(k))&&Nutrition.allowed(Nutrition.byId.get(Nutrition.foods[k].fdc),state.nutrition)))
  return {date,gap,ok}
 })
 return {diet:diet.diet,days,meanAbsolutePercent:columns(k=>avg(days.map(r=>Math.abs(r.gap[k])))),within10:columns(k=>days.filter(r=>Math.abs(r.gap[k])<=10).length)}
})
const cases=[...fixture('goals'),...fixture('day3/goals')]
const workouts=cases.map(([id,name,expected])=>{
 const primary=Stride.match(name)[0]
 const g={...goal(primary),name,areas:Stride.match(name)}
 const plan=Stride.plan(g)
 const match=primary===expected
 const first=plan[0]
 const adaptive=Stride.plan({...g,logs:[{...first,effort:'Hard',completed:start}]})
 return {id,expected,primary,match,firstArea:first.area,onFocus:first.area===expected,
   budget:plan.every(s=>s.minutes<=g.minutes&&s.steps.reduce((n,step)=>n+step[1],0)===s.minutes),
   responds:adaptive.filter(s=>s.area===first.area&&!s.done).slice(0,1).some(s=>s.minutes<first.minutes),
   references:plan.every(s=>s.refs.length>0)}
})
const result={commit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
 text:{legacy:checkText(fixture('meals'),false),indian:checkText(fixture('day3/text'),true)},portions,nutrition,
 training:{rows:workouts,totals:Object.fromEntries(['match','onFocus','budget','responds','references'].map(key=>[key,workouts.filter(r=>r[key]).length]))}}
console.log(JSON.stringify(result,null,2))
