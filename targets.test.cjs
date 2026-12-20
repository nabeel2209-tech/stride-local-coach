const test=require('node:test')
const assert=require('node:assert/strict')
const Targets=require('./targets')
const n=require('./nutrition')
const profile={eligible:true,sex:'female',age:30,height:175,weight:70,activity:1,aim:'maintain'}
const date='2026-12-11'
const goal={areas:['strength'],diet:'vegetarian',india:true,profile}
const meal=(manual,slot='Breakfast')=>({manual,slot,name:'Own meal',date})
const menu=(intake=[],patch={})=>n.day({...goal,intake,...patch},null,0,date)
test('adult energy equations across sex and all four activity levels',()=>{
  for(const [sex,expected] of [['male',[2553,2755,2935,3227]],['female',[2195,2370,2508,2768]]]){
    assert.deepEqual(Targets.activities.map((_,activity)=>Targets.estimate({...profile,sex,activity}).maintenance),expected)
  }
})
test('goal adjustments preserve maintenance and macro energy within rounding',()=>{
  for(const aim of Object.keys(Targets.goals)){
    const {target,maintenance}=Targets.estimate({...profile,aim})
    assert.equal(maintenance,2370)
    assert.equal(target.kcal,Math.round(2370*(aim==='gain'?1.05:aim==='loss'?.95:1)))
    assert.ok(Math.abs(target.kcal-4*target.carbs-4*target.protein-9*target.fat)<=2)
  }
})
test('incomplete, ineligible or unsupported profiles keep food tracking without an estimate',()=>{
  for(const patch of [{age:18},{age:NaN},{weight:0},{eligible:false},{sex:'x'},{activity:null},{height:250},{aim:'rapid'},{weight:60,aim:'loss'}]){
    assert.equal(Targets.estimate({...profile,...patch}),null)
  }
  assert.ok(menu([],{profile:null}).remaining.length)
})
test('an equal calorie breakfast with different macros changes only remaining meals',()=>{
  const a=meal({kcal:700,protein:15,carbs:115,fat:20})
  const b=meal({kcal:700,protein:65,carbs:65,fat:20})
  const first=menu([a]),second=menu([b])
  assert.equal(first.budget.kcal,1670)
  assert.equal(first.budget.protein,83)
  assert.equal(second.budget.protein,33)
  assert.equal(first.remaining.length,3)
  assert.ok(first.remaining.every(d=>d.label!=='Breakfast'))
  assert.notDeepEqual(first.remaining,second.remaining)
  assert.deepEqual(first.actual,a.manual)
  assert.deepEqual(menu([a]).remaining,first.remaining)
})
test('strict pantry and planned snack stay fixed, extra food counts once',()=>{
  const intake=[{date,fdc:173944,grams:155,planned:true},meal({kcal:100,protein:3,carbs:12,fat:4},'Extra')]
  const prefer=['Cooked white rice','Cooked lentils','Cucumber','Banana']
  const m=menu(intake,{onlyAvailable:true,prefer})
  assert.equal(m.budget.kcal,2270)
  assert.deepEqual(m.remaining.at(-1).items,[['Banana',155]])
  assert.ok(m.remaining.flatMap(d=>d.items).every(([name])=>prefer.includes(name)))
  assert.deepEqual(m.total,n.sumMeals([...m.remaining,...m.eaten]))
})
test('past target shows a signed gap, never negative portions, and no phantom meals',()=>{
  const intake=n.slots.map(s=>meal({kcal:800,protein:40,carbs:100,fat:25},s))
  const m=menu(intake)
  assert.equal(m.budget.kcal,-830)
  assert.deepEqual(m.actual,m.total)
  assert.equal(m.remaining.length,0)
  assert.ok(menu(intake.slice(0,3)).remaining[0].items.every(([,g])=>g>0))
})
test('exercise changes portions without adding energy twice',()=>{
  const a=menu(),b=n.day(goal,{area:'running',minutes:90,title:'Run',actual:true},0,date)
  assert.deepEqual(a.estimate,b.estimate)
  assert.notDeepEqual(a.remaining,b.remaining)
  for(const dish of b.remaining)assert.equal(dish.kcal,n.nutrients(dish.items).kcal)
})
