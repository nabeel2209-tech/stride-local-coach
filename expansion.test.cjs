const test=require('node:test')
const assert=require('node:assert/strict')
const {references}=require('./knowledge')
const {foods}=require('./nutrition')
const Catalog=require('./catalog')
const Training=require('./training')
const {plan,match,mealPlan,related,library}=require('./engine')
const base={areas:['shoulders'],level:'Regular',equipment:'gym',days:3,weeks:6,
  start:'2026-12-01',baseline:30,minutes:45,diet:'mixed',logs:[]}

test('catalog records resolve to unique IDs and usable equipment options',()=>{
  assert.equal(new Set(Catalog.foods.map(f=>f.fdc)).size,7793)
  assert.equal(new Set(Catalog.exercises.map(e=>e.id)).size,887)
  const nutrition=require('./nutrition')
  for(const food of Catalog.foods)assert.equal(nutrition.byId.get(food.fdc).food,food)
  const expert={...base,level:'Advanced',favorites:Catalog.exercises.map(e=>e.id)}
  const available=['general','mobility','power'].flatMap(area=>Training.eligible(expert,area))
  assert.equal(new Set(available.map(e=>e.id)).size,887)
})
test('topic retrieval and sports preserve explicit intent',()=>{
  assert.deepEqual(match('Complete my first triathlon'),['swimming','cycling','running'])
  assert.deepEqual(match('Learn a handstand'),['balance','shoulders','core'])
  assert.equal(match('Prepare for a badminton competition')[0],'badminton')
  assert.ok(related(['grip']).includes('climb'))
  const ids=Object.values(references).filter(r=>r.topics)
  assert.ok(ids.length>=60)
  for(const r of ids)assert.ok(r.topics.some(t=>library[t]||['plantFood','muscleFood','nutrition','enduranceFood'].includes(t)))
})
test('gym, band and home programs differ and exclusions override favorites and AI',()=>{
  const machine=Training.eligible(base,'shoulders')[0]
  const gym=plan({...base,favorites:[machine.id]})[0]
  assert.equal(gym.steps[1][0],machine.name)
  const excluded=plan({...base,avoid:[machine.id],favorites:[machine.id],aiExercise:machine.id})
  assert.ok(excluded.every(s=>s.steps.every(([name])=>name!==machine.name)))
  assert.match(plan({...base,equipment:'bands'})[0].steps[1][0],/band/i)
  assert.doesNotMatch(JSON.stringify(plan({...base,equipment:'home'})),/machine|dumbbell|cable/i)
})
test('priority, pace and logged effort personalize sessions',()=>{
  const reps=priority=>plan({...base,priority})[0].steps[1][2]
  assert.notEqual(reps('strength'),reps('endurance'))
  const runner={...base,areas:['running'],level:'New',distance:4}
  assert.match(plan(runner)[0].steps[1][2],/4 km/)
  runner.logs=plan(runner).slice(0,3).map(s=>({...s,effort:'Moderate',metric:'3'}))
  assert.match(plan(runner)[3].steps[1][2],/90 seconds of gentle jogging.*3 km/)
  runner.logs[2].effort='Hard'
  assert.doesNotMatch(plan(runner)[3].steps[1][2],/90 seconds of gentle jogging/)
})
test('menu rotation includes new foods, honors exclusions, and reports fiber',()=>{
  const vegan={...base,diet:'vegan',prefer:['Mango','Cooked tempeh','Cooked salmon'],exclude:['Mango']}
  const menu=mealPlan(vegan)
  assert.equal(menu.micros.fiber,undefined) // USDA omits fiber for this tempeh record.
  assert.ok(mealPlan(base).micros.fiber>0)
  assert.match(JSON.stringify(menu.dishes),/tempeh/)
  assert.doesNotMatch(JSON.stringify(menu.dishes),/Mango|salmon/)
  for(const diet of ['vegan','vegetarian','mixed']){
    const seen=new Set()
    for(let d=1;d<=28;d++){
      const food=mealPlan({...base,diet},'2026-12-'+String(d).padStart(2,'0'))
      for(const dish of food.dishes)for(const [name,g] of dish.items){
        assert.ok(g>0 && foods[name])
        seen.add(name)
      }
    }
    assert.ok(seen.size>65)
  }
})

test('cardio setup exceptions never override equipment filters for stretches',()=>{
  for(const area of ['running','swimming','rowing','cycling','walking','hiking']){
    for(const [equipment,gear] of Object.entries({bands:['body only','bands'],home:['body only'],dumbbells:['body only','dumbbell']})){
      const goal={...base,equipment,level:'Advanced',areas:[area]}
      for(const e of Training.eligible(goal,area,'stretch'))assert.ok(gear.includes(e.equipment),area+' '+e.id)
    }
  }
})
test('land running excludes pool jogging even if AI ranks it first, while explicit water jogging remains available',()=>{
  const goal={...base,areas:['running'],name:'Road running',level:'New',aiExercises:['Aqua_Jogging']}
  for(const equipment of ['gym','home','bands','dumbbells']){
    assert.ok(!Training.eligible({...goal,equipment},'running').some(e=>e.id==='Aqua_Jogging'))
  }
  assert.ok(Training.eligible({...goal,name:'Aqua jogging'},'running').some(e=>e.id==='Aqua_Jogging'))
  assert.ok(Training.eligible({...goal,equipment:'home'},'swimming').some(e=>e.id==='Kickboard_Swimming'))
})
