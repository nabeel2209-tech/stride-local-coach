const test=require('node:test')
const assert=require('node:assert/strict')
const {mealPlan,plan}=require('./engine')
const n=require('./nutrition')
const start='2026-12-11'
const goal={start,days:3,weeks:3,level:'Regular',baseline:30,minutes:45,areas:['running'],logs:[],
  diet:'vegetarian',india:true,onlyAvailable:true,prefer:['Cooked white rice','Cooked lentils','Banana','Almonds','Carrot']}
const day=patch=>mealPlan({...goal,...patch},start)
const log=(area,minutes,effort='Moderate',index=0)=>({index,area,title:area,minutes,effort,completed:start})
const meal={date:start,slot:'Lunch',name:'Custom lunch',manual:{kcal:500,protein:26.5,carbs:67,fat:14}}
test('completed workout type, effort and duration adapt remaining meals and combine on the same date',()=>{
  const light=day({logs:[log('running',20)]})
  const long=day({logs:[log('running',80)]})
  const hard=day({logs:[log('running',80,'Hard')]})
  const both=day({logs:[log('running',80,'Hard'),log('arms',45,'Hard',1)]})
  assert.ok(long.total.carbs>light.total.carbs && hard.total.carbs>long.total.carbs)
  assert.ok(both.total.protein>hard.total.protein)
  assert.match(both.note,/125 min.*running.*arms/)
  assert.equal(day({}).work.actual,false)
  assert.equal(day({logs:[log('walking',15)]}).work.actual,true)
})
test('moving a workout avoids treating its original date as completed',()=>{
  const session={...plan(goal)[0],completed:'2026-12-12',effort:'Moderate'}
  const result=day({logs:[session]})
  assert.equal(result.work.aerobic,false)
  assert.deepEqual(result.actual,{kcal:0,protein:0,carbs:0,fat:0})
})
test('custom meal, library snack and extra are counted once, on the correct day',()=>{
  const intake=[meal,{date:start,fdc:173944,grams:100,snack:true},{date:start,slot:'Extra',items:[['Banana',100]]}]
  const result=day({intake})
  assert.equal(result.actual.kcal,678)
  assert.deepEqual(result.remaining.map(d=>d.label),['Breakfast','Dinner'])
  assert.equal(result.total.kcal,500+n.nutrients([...result.remaining.flatMap(d=>d.items),['Banana',200]]).kcal)
  assert.deepEqual(result.micros,{})
  assert.equal(mealPlan({...goal,intake},'2026-12-12').actual.kcal,0)
  assert.equal(day({intake:[]}).remaining.length,4)
})
test('confirmed recipes persist independently from new suggestions and training',()=>{
  const original=day({}).remaining[1]
  const intake=[{date:start,slot:'Lunch',name:original.name,items:original.items}]
  const result=day({intake,logs:[log('arms',70,'Hard')],adult:true,weight:72,portion:1.3,exclude:['Cooked lentils']})
  assert.equal(result.actual.kcal,original.kcal)
  assert.ok(result.remaining.every(d=>d.label!=='Lunch'))
})
test('full diary and protein optimization work with either or both main meals replaced',()=>{
  const profile={adult:true,weight:70,areas:['strength']}
  for(const slots of [['Lunch'],['Dinner'],['Lunch','Dinner'],n.slots]){
    const result=day({...profile,intake:slots.map(slot=>({...meal,slot}))})
    assert.equal(result.actual.kcal,slots.length*500)
    assert.ok(Number.isFinite(result.total.protein))
    assert.equal(result.remaining.length,4-slots.length)
    if(slots.length===4)assert.deepEqual(result.actual,result.total)
  }
})
test('completed strength and aerobic sessions reorder Indian breakfasts using macros',()=>{
  const breakfast=area=>day({onlyAvailable:false,prefer:[],logs:[log(area,75,'Hard')]}).remaining[0]
  assert.ok(breakfast('strength').protein>breakfast('mobility').protein)
  assert.ok(breakfast('running').carbs>breakfast('mobility').carbs)
})
