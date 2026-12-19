const test=require('node:test')
const assert=require('node:assert/strict')
const {library,plan,mealPlan}=require('./engine.js')
const {references,foods}=require('./knowledge.js')
const {nutrients}=require('./nutrition.js')
const sources=require('./sources.json')
const candidates=require('./candidates.json')
const goal={days:3,weeks:6,start:'2026-11-28',level:'New',minutes:45,baseline:30,areas:['running'],diet:'vegan',logs:[]}

test('published references match source records and model candidates remain isolated',()=>{
  assert.deepEqual(Object.values(references),sources)
  for(const draft of candidates){
    assert.equal(draft.status,'pending_review')
    assert.ok(references[draft.id].excerpt.includes(draft.quote))
  }
})
test('all capabilities have bounded, cited sessions with matching durations',()=>{
  for(const area of Object.keys(library)){
    for(const minutes of [10,19,20,90]){
      for(const row of plan({...goal,areas:[area],days:5,minutes,baseline:minutes})){
        assert.equal(row.steps.reduce((s,step)=>s+step[1],0),row.minutes)
        assert.ok(row.steps.every(([name,time,detail])=>name && time>0 && detail))
        assert.ok(row.refs.length && row.refs.every(id=>references[id]))
      }
    }
  }
})
test('beginner runs include a recovery day across week boundaries',()=>{
  for(const days of [1,2,3,4,5]){
    const runs=plan({...goal,days}).filter(s=>s.area==='running')
    for(let i=1;i<runs.length;i++)assert.ok(Date.parse(runs[i].date)-Date.parse(runs[i-1].date)>=2*86400000)
  }
})
test('taper only applies to trained event blocks',()=>{
  assert.equal(plan({...goal,event:true}).at(-1).phase,'Practice')
  const race=plan({...goal,event:true,level:'Regular'})
  assert.equal(race.at(-1).minutes,15)
  assert.ok(race.at(-1).refs.includes('taper'))
})
test('logged session snapshots survive later changes to equipment',()=>{
  const original=plan({...goal,areas:['legs']})[0]
  const updated=plan({...goal,equipment:'dumbbells',areas:['legs'],logs:[original]})
  assert.deepEqual(updated[0].steps,original.steps)
  assert.match(JSON.stringify(updated[2].steps),/Dumbbell/i)
})
test('food data and all days respect preference and exclusions',()=>{
  assert.equal(foods.Banana.fdc,173944)
  assert.equal(nutrients([['Banana',200]]).kcal,178)
  for(const diet of ['mixed','vegetarian','vegan']){
    for(let day=1;day<=7;day++){
      const meal=mealPlan({...goal,diet,exclude:['Firm tofu','Almonds']},'2026-12-0'+day)
      const items=meal.dishes.flatMap(d=>d.items)
      assert.deepEqual(meal.total,nutrients(items))
      assert.doesNotMatch(JSON.stringify(items),/tofu|almonds/i)
      if(diet!=='mixed')assert.doesNotMatch(JSON.stringify(items),/chicken|salmon|\begg\b|turkey|tilapia|trout|shrimp|\bcod\b/i)
      if(diet==='vegan')assert.doesNotMatch(JSON.stringify(items),/yogurt|cheese/i)
      assert.ok(meal.produce>=400)
    }
  }
})
test('protein matching requires opt-in and handles limited ingredient choices',()=>{
  const profile={...goal,areas:['shoulders'],weight:70}
  assert.ok(!mealPlan(profile).refs.includes('protein'))
  const menu=mealPlan({...profile,adult:true})
  assert.ok(menu.total.protein>=98 && menu.total.protein<=140)
  assert.equal(mealPlan({...profile,adult:true,exclude:Object.keys(foods)}).dishes.length,0)
})
test('actual activity replaces the planned menu context',()=>{
  const log={...plan(goal)[0],minutes:75,completed:goal.start}
  const meal=mealPlan({...goal,logs:[log]},goal.start)
  assert.match(meal.note,/75 min/)
  assert.ok(meal.refs.includes('fuel'))
})
test('explicit activities take priority over model-selected accessory work',()=>{
  const {reconcile}=require('./engine.js')
  assert.deepEqual(reconcile('Prepare for a week of hiking steep trails',['legs','core','balance']),['hiking','legs','core'])
  assert.equal(reconcile('Ride my bike for a 100 km event',['legs','core','strength'])[0],'cycling')
  assert.equal(reconcile('Get better at bouldering',['grip','core','balance'])[0],'grip')
  assert.deepEqual(reconcile('Broader shoulders',['posture','coordination']),['shoulders'])
})
