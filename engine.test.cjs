const test=require('node:test')
const assert=require('node:assert/strict')
const {match,plan,mealPlan}=require('./engine.js')
const goal={start:'2026-12-29',areas:['cycling'],days:3,weeks:2,minutes:30,baseline:20,logs:[],diet:'vegan'}
function after(minutes,effort){
  const log={...plan(goal)[0],minutes,effort}
  return plan({...goal,logs:[log]})[1]
}

test('matches independent goals and defaults unfamiliar text to general',()=>{
  assert.deepEqual(match('build broader shoulders'),['shoulders'])
  assert.deepEqual(match('prepare for my marathon'),['running'])
  assert.deepEqual(match('try something unusual'),['general'])
})
test('schedule crosses the year boundary',()=>{
  assert.equal(plan(goal).length,6)
  assert.equal(plan(goal)[3].date,'2027-01-05')
})
test('adapts comparable sessions within the time budget',()=>{
  assert.equal(after(20,'Easy').minutes,25)
  assert.equal(after(20,'Hard').minutes,15)
  assert.equal(after(1,'Moderate').minutes,10)
  assert.equal(after(100,'Easy').minutes,30)
})
test('separate goals and areas do not share effort adjustments',()=>{
  const log={...plan(goal)[0],effort:'Hard'}
  const alternate=plan({...goal,areas:['cycling','walking'],logs:[log]})
  assert.equal(alternate[1].minutes,20)
  assert.equal(alternate[2].minutes,15)
  assert.equal(plan(goal)[0].done,false)
})
test('meal suggestions reflect diet and completed exercise',()=>{
  const meals=mealPlan({...goal,logs:[plan(goal)[0]]})
  assert.match(meals.meals[1],/tofu/i)
  assert.match(meals.note,/20 min/)
})
