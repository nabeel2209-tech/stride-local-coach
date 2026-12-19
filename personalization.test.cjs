const test=require('node:test')
const assert=require('node:assert/strict')
const {plan,mealPlan,match}=require('./engine')
const {foods,aliases,references}=require('./knowledge')
const training=require('./training')
const nutrition=require('./nutrition')
const guidance=require('./guidance')
const base={areas:['arms'],name:'Learn the Zottman Curl',level:'Regular',equipment:'gym',
  days:3,weeks:3,start:'2026-12-01',baseline:35,minutes:50,diet:'mixed',logs:[]}
const items=menu=>menu.dishes.flatMap(d=>d.items)
test('a named exercise enters the workout only at a compatible experience and equipment level',()=>{
  assert.deepEqual(match(base.name),['arms'])
  assert.equal(plan(base)[0].steps[1][0],'Zottman Curl')
  for(const patch of [{level:'New'},{equipment:'home'},{avoid:['Zottman_Curl']}]){
    assert.ok(plan({...base,...patch,aiExercises:['Zottman_Curl']}).every(s=>!s.selectedIds.includes('Zottman_Curl')))
  }
})
test('retrieval shortlists include ranked exercise, USDA and research IDs and recheck dietary constraints',async()=>{
  const {shortlist}=await import('./model.mjs')
  const profile={...base,diet:'vegan',prefer:['Spelt, cooked','Cooked salmon']}
  const options=shortlist(base.name,profile,base.areas)
  assert.ok(options.exercises.includes('Zottman_Curl'))
  assert.ok(options.foods.grain.some(([,name])=>name==='Spelt, cooked'))
  assert.ok(!options.foods.protein.some(([,name])=>name==='Cooked salmon'))
  assert.ok(options.evidence.includes('muscle'))
  assert.ok(options.evidence.every(id=>references[id]))
  assert.ok(!aliases.includes('Spelt, cooked'))
  const fdc=foods['Spelt, cooked'].fdc
  const selected={...base,aiFoods:[fdc]}
  assert.ok(items(mealPlan(selected)).some(([name])=>name==='Spelt, cooked'))
  assert.ok(!items(mealPlan({...selected,exclude:['Spelt, cooked']})).some(([name])=>name==='Spelt, cooked'))
})
test('any USDA entry can replace the snack for a single day with measured nutrition',()=>{
  const pizza=nutrition.byId.get(170317)
  assert.deepEqual(pizza.tags,[])
  const goal={...base,intake:[{date:base.start,fdc:pizza.food.fdc,grams:100,planned:true}]}
  const menu=mealPlan(goal,goal.start)
  assert.equal(menu.dishes[3].kcal,pizza.food.kcal)
  assert.deepEqual(menu.total,nutrition.nutrients(items(menu)))
  assert.deepEqual(mealPlan(goal,'2026-12-02'),mealPlan(base,'2026-12-02'))
  assert.ok(!items(mealPlan({...goal,diet:'vegan'},goal.start)).some(([name])=>name===pizza.label))
  goal.intake[0]={...goal.intake[0],planned:false,snack:true}
  assert.equal(mealPlan(goal,goal.start).dishes.at(-1).label,'Already eaten')
  assert.deepEqual(mealPlan(goal,goal.start).total,menu.total)
})
test('menu generation separates measured-only foods from automatically selected foods',()=>{
  const all=nutrition.index.filter(entry=>entry.tags.length)
  assert.ok(all.length>1500)
  assert.ok(all.some(entry=>entry.label==='Cooked broccoli'))
  assert.ok(!all.some(e=>/industrial|babyfood|alcoholic beverage/i.test(e.food.name)))
  assert.ok(!all.some(e=>[5,7,10,13,15,17].includes(e.food.category)&&/\braw\b/i.test(e.food.name)))
  const available=Object.values(nutrition.candidates({exclude:['Almonds','Firm tofu']})).flat()
  assert.ok(!available.some(e=>/almond|tofu/i.test(e.label)))
})
test('matching findings affect recovery cues and food guidance without unrelated citations',()=>{
  const log={...plan(base)[0],effort:'Hard'}
  const next=plan({...base,logs:[log]})[1]
  assert.ok(next.refs.includes('recovery'))
  assert.match(next.steps[1][2],/Reduce the resistance/)
  const runner={...base,areas:['running'],aiEvidence:['quickRecovery','climb']}
  const menu=mealPlan(runner)
  assert.match(menu.note,/close together/)
  assert.ok(!menu.refs.includes('climb'))
  assert.ok(guidance.workout({...base,equipment:'bands'},'shoulders').includes('elastic'))
})
test('a validated choice changes both the main exercise and cooldown',()=>{
  const goal={...base,name:'Arm training'}
  const picks=['main','stretch'].map(mode=>training.eligible(goal,'arms',mode).at(-1).id)
  const session=plan({...goal,aiExercises:picks})[0]
  assert.equal(session.selectedIds[0],picks[0])
  assert.equal(session.selectedIds.at(-1),picks[1])
})

test('model ranking sets the lead movement while accessories rotate',()=>{
  const aiExercises=['Cable_Shoulder_Press','Cable_Rear_Delt_Fly','Cable_Internal_Rotation']
  const sessions=plan({...base,areas:['shoulders'],name:'Broader shoulders',aiExercises})
  assert.deepEqual(sessions[0].selectedIds.slice(0,3),aiExercises)
  assert.equal(sessions[2].selectedIds[0],aiExercises[0])
  assert.notEqual(sessions[2].selectedIds[2],aiExercises[2])
  assert.ok(!sessions[0].refs.includes('elastic'))
})
