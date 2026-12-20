const test=require('node:test')
const assert=require('node:assert/strict')
const parser=require('./food-text')
const n=require('./nutrition')
const {mealPlan}=require('./engine')
const date='2026-12-01'
const goal={india:true,areas:['strength'],diet:'vegetarian',logs:[],start:date,days:3,weeks:3,minutes:45,baseline:20,
  profile:{age:30,sex:'female',height:175,weight:70,aim:'maintain',activity:1,eligible:true}}
test('idlis with accompaniments resolve to editable ingredients and assumed portions',()=>{
  const m=parser.parse('I ate 3 idlis with sambar and coconut chutney for breakfast.')
  assert.deepEqual(m.unknown,[])
  assert.deepEqual(m.parts.map(r=>r.grams),[150,150,30])
  assert.match(m.parts[1].portion,/Assumed 1 katori/)
  assert.deepEqual(m.total,{kcal:507,protein:15,carbs:81,fat:14})
  assert.deepEqual(m.total,n.nutrients(m.items))
  assert.deepEqual(m.total,parser.parse('three idlies + 1 bowl sambhar, 2 tbsp coconut chutney').total)
})
test('units, quantities and unknowns',()=>{
  assert.deepEqual(parser.parse('2 rotis with half a bowl of dal').parts.map(r=>r.grams),[80,75])
  assert.deepEqual(parser.parse('1/2 katori rice, two eggs and 100g curd').parts.map(r=>r.grams),[75,100,100])
  assert.deepEqual(parser.parse('1.5 cups rice and 1 tsp ghee').parts.map(r=>r.grams),[360,5])
  assert.equal(parser.parse('a banana with mystery sauce').unknown[0].chunk,'mystery sauce')
  for(const input of ['0 idlis','-3 dosa','99999 bowls of rice','no eggs'])assert.ok(parser.parse(input).unknown.length)
})
test('one text log replaces breakfast once and resizes the rest, including after removal',()=>{
  const {items}=parser.parse('3 idlis with sambar and coconut chutney')
  const before=mealPlan(goal,date)
  const after=mealPlan({...goal,intake:[{date,slot:'Breakfast',name:'Idli',items}]},date)
  assert.equal(after.actual.kcal,507)
  assert.equal(after.budget.kcal,1863)
  assert.equal(after.remaining.length,3)
  assert.notDeepEqual(after.remaining,before.remaining.slice(1))
  assert.deepEqual(before,mealPlan({...goal,intake:[]},date))
})
test('variety with targets, AI preferences and two choices per category',()=>{
  const profile={...goal,onlyAvailable:true,prefer:['Cooked white rice','Cooked brown rice','Cooked lentils','Cooked chickpeas','Carrot','Cucumber']}
  const days=Array.from({length:7},(_,i)=>n.day(profile,null,i))
  for(const i of [0,1,2])assert.ok(new Set(days.map(d=>d.meals[i])).size>=2)
  for(const d of days){
    assert.notEqual(d.dishes[1].items[0][0],d.dishes[2].items[0][0])
    assert.ok(d.dishes.flatMap(r=>r.items).every(([name])=>profile.prefer.includes(name)))
  }
  const regular=Array.from({length:7},(_,i)=>n.day({...goal,aiFoods:[174271],aiBreakfast:'Pesarattu'},null,i))
  for(const i of [0,1,2])assert.ok(new Set(regular.map(d=>d.meals[i])).size>=5)
})
test('a rice, dal and cucumber list rotates preparation within the pantry',()=>{
  const prefer=['Cooked white rice','Cooked lentils','Cucumber']
  const days=Array.from({length:3},(_,i)=>n.day({...goal,onlyAvailable:true,prefer},null,i))
  for(const i of [0,1,2])assert.notEqual(days[0].meals[i],days[1].meals[i])
  assert.ok(days.flatMap(d=>d.dishes.flatMap(r=>r.items)).every(([name])=>prefer.includes(name)))
})
