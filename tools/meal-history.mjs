// Replay H03–H06 against the original Git revisions, without changing the checkout.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const checkout=createRequire(join(root,'app.js'))
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:8e6})
const modules=['nutrition','engine','guidance','knowledge','catalog','training','recipes','targets','food-text','meal-rotation']
function replay(commit,measure){
  const dir=mkdtempSync(join(tmpdir(),'stride-meals-'))
  try{
    const paths=git('ls-tree','--name-only',commit).toString().split('\n')
    for(const name of modules.map(m=>m+'.js')){
      if(paths.includes(name))writeFileSync(join(dir,name),git('show',commit+':'+name))
    }
    return measure(createRequire(join(dir,'replay.cjs')))
  }finally{rmSync(dir,{recursive:true,force:true})}
}

const goal={start:'2027-01-01',days:3,weeks:4,level:'New',areas:['walking'],logs:[],minutes:40,
  baseline:30,diet:'mixed',india:true,profile:{eligible:true,age:28,sex:'female',height:168,weight:65,activity:2,aim:'maintain'}}
const week=fn=>Array.from({length:7},(_,i)=>fn(i))
const distinct=items=>new Set(items).size
function missingOil(load){
  const food=load('./nutrition')
  const exclude=food.index.filter(row=>row.tags.includes('fat')).map(row=>row.label)
  const result=food.day({areas:['strength'],diet:'vegetarian',india:false,exclude})
  assert.ok(result.dishes.every(d=>d.items.every(([name])=>!exclude.includes(name))))
  return {H03:result.dishes.length}
}
function smallPantry(load){
  const food=load('./nutrition')
  const prefer=['Cooked white rice','Cooked brown rice','Cooked lentils','Cooked chickpeas','Carrot','Cucumber']
  const days=week(i=>food.day({...goal,diet:'vegetarian',onlyAvailable:true,prefer},null,i))
  assert.ok(days.every(d=>d.dishes.every(dish=>dish.items.every(([name])=>prefer.includes(name)))))
  return {H04:[0,1,2].map(i=>distinct(days.map(d=>d.meals[i])))}
}
function preferences(load){
  const engine=load('./engine')
  const usual='Breakfast - upma, dosa, poha, idli, pongal, uttapam and potato sandwich'
  const days=week(i=>engine.mealPlan({...goal,usual},'2026-12-'+(25+i)))
  const labels=['Breakfast','Lunch','Dinner','Snack']
  const parsed=load('./food-text').regular('Breakfast - upma or poha\nDinner - 1 roti\nPre workout - black coffee\nPost workout - milk')
  return {
    H05:labels.map(slot=>distinct(days.map(d=>d.remaining.find(row=>row.label===slot).name))),
    H06:Object.keys(parsed.mealPrefs??{}).sort()
  }
}

for(const [before,fix,measure,expectedBefore,expectedAfter] of [
  ['374d3a5','92185a5',missingOil,{H03:0},{H03:4}],
  ['090a37f','13bfbe3',smallPantry,{H04:[1,1,1]},{H04:[3,2,2]}],
  ['c67df82','9499ac4',preferences,{H05:[1,1,1,1],H06:[]},
    {H05:[7,7,7,7],H06:['Breakfast','Dinner','Post-workout','Pre-workout']}]
]){
  const initial=replay(before,measure),repaired=replay(fix,measure),current=measure(checkout)
  console.log(before,initial,fix,repaired,'checkout',current)
  assert.deepEqual(initial,expectedBefore,before)
  assert.deepEqual(repaired,expectedAfter,fix)
  // More distinct dishes in a future menu are acceptable.
  if(current.H04)assert.ok(current.H04.every((count,i)=>count>=expectedAfter.H04[i]),'H04 variety')
  else assert.deepEqual(current,expectedAfter,'checkout')
}
