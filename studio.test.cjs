const test=require('node:test')
const assert=require('node:assert/strict')
const goals=require('./goals')
const photo=require('./photo')
const text=require('./food-text')
const nutrition=require('./nutrition')
const guides=require('./guides')
const frames=require('./exercise-frames')
const catalog=require('./catalog')
const vectors=require('./food-vectors.json')

test('three goals, developer mode, archive and restore keep individual histories',()=>{
  const demo={demo:true}
  const state={goals:[demo],active:0}
  for(let i=0;i<3;i++)assert.ok(goals.add(state,{name:i,logs:[i],intake:[i]}))
  assert.equal(state.goals.length,3)
  assert.equal(goals.add(state,{name:3}),false)
  goals.mode(state,true)
  for(let i=3;i<9;i++)assert.ok(goals.add(state,{name:i,logs:[i],intake:[i]}))
  goals.mode(state,false)
  assert.equal(state.goals.length,3)
  assert.equal(state.goals[state.active].name,8)
  assert.equal(state.archived.length,6)
  goals.restore(state,0)
  assert.equal(state.archived.length,6)
  goals.archive(state,0,demo)
  assert.equal(state.goals[state.active].name,8)
  goals.restore(state,0)
  assert.deepEqual(state.goals[state.active],{name:2,logs:[2],intake:[2]})
  for(let i=0;i<3;i++)goals.archive(state,0,demo)
  assert.equal(goals.count(state),0)
  goals.restore(state,0)
  assert.equal(state.goals.length,1)
  assert.equal(state.active,0)
})
test('every exercise including stretches has local geometry and written instructions',()=>{
  assert.equal(catalog.exercises.length,887)
  assert.equal(Object.keys(frames).length,870)
  assert.equal(Object.values(frames).flat().length,1729)
  for(const e of catalog.exercises){
    const html=guides.guide(e.name,e)
    assert.match(html,/<svg.*<polyline/,e.name)
    assert.match(html,/<li>[^<]+/,e.name)
    assert.doesNotMatch(html,/undefined|NaN|Infinity|ask a coach to demonstrate/,e.name)
  }
})
test('all 47 photo food matches produce editable amounts and macro estimates',()=>{
  assert.equal(vectors.length,48)
  for(const [key,vector] of vectors){
    assert.equal(vector.length,512)
    if(key==='other')continue
    const result=photo.analyse([[[key,.3],['other',.2]]])
    const meal=text.parse(result.serving(key))
    assert.equal(meal.unknown.length,0,key)
    assert.ok(meal.total.kcal>0,key)
    for(const field of ['protein','carbs','fat'])assert.ok(Number.isFinite(meal.total[field]),key)
  }
})
test('multi-dish region votes, optional sides, low scores and non-food',()=>{
  const top=key=>[[key,.31],['other',.20]]
  const scores=[...Array(8).fill(top('idli')),top('sambar'),top('sambar')]
  const result=photo.analyse(scores)
  assert.deepEqual(result.selected,['idli','sambar'])
  assert.ok(result.options.includes('coconut chutney'))
  assert.equal(result.serving('idli'),'3 idli')
  assert.equal(result.serving('sambar'),'100 g sambar')
  const meal=text.parse([result.serving('idli'),'1 katori sambar',result.serving('coconut chutney')].join(', '))
  assert.deepEqual(meal.total,{kcal:507,protein:15,carbs:81,fat:14})
  assert.deepEqual(photo.analyse([[['other',.33]],...scores]).selected,[])
  assert.deepEqual(photo.analyse([[['rice',.11]]]).selected,[])
  assert.throws(()=>photo.analyse(null))
})
test('usual meals influence recipes, ingredients and seasoning subject to explicit exclusions',()=>{
  const regular=text.regular('Idli with sambar and coconut chutney\nIdli, dal, garlic, lauki\nRice and dal')
  assert.deepEqual(regular.unknown,[])
  assert.equal(regular.cuisine,'south')
  const goal={...regular,india:true,areas:['walking'],diet:'vegan'}
  assert.equal(nutrition.habits(goal).get('Cooked lentils'),4)
  assert.match(nutrition.day(goal).meals[0],/Idli/)
  const garlic=nutrition.byId.get(169230).label
  const lunch=g=>nutrition.day(g).dishes.find(d=>d.label==='Lunch').items.map(([k])=>k)
  assert.ok(lunch(goal).includes(garlic))
  assert.ok(!lunch({...goal,exclude:[garlic]}).includes(garlic))
  assert.ok(nutrition.allowed(nutrition.byId.get(170172),goal))
  assert.ok(!nutrition.allowed(nutrition.byId.get(-1),goal))
  assert.equal(text.parse('100 g paneer').total.kcal,347)
  assert.equal(nutrition.india.size,100)
  assert.equal(nutrition.index.length,7794)
  assert.equal(catalog.foods.length,7793)
})
test('regular meals recognize different Indian cuisines and flag unknown dishes',()=>{
  const regular=text.regular('2 rotis, paneer curry\nPaneer, chole, paratha\nMystery sauce')
  assert.equal(regular.cuisine,'north')
  assert.equal(regular.unknown[0].chunk,'mystery sauce')
  assert.equal(text.regular('dosa, roti').cuisine,'indian')
  assert.equal(text.regular('edamame, tofu, soy sauce').cuisine,'east')
  assert.equal(text.regular('hummus, pita, feta').cuisine,'mediterranean')
  const goal={...regular,india:true,areas:['strength'],diet:'vegetarian'}
  assert.match(nutrition.day(goal).meals[0],/roll|chilla|paratha/)
  assert.ok(nutrition.day({...goal,diet:'vegan'}).dishes.every(d=>d.items.every(([name])=>name!=='Paneer')))
})
test('learn only from up to 60 recent logged entries, once per ingredient per entry',()=>{
  const intake=[{items:[['Apple',100]]},...Array(60).fill({items:[['Paneer',20],['Paneer',10]]}),{planned:true,items:[['Apple',100]]}]
  assert.deepEqual([...nutrition.habits({intake})],[['Paneer',60]])
  assert.equal(nutrition.habits({intake,learnDiet:false}).size,0)
  assert.equal(nutrition.candidates({india:true,diet:'vegetarian',intake}).protein[0].label,'Paneer')
  assert.ok(!nutrition.candidates({india:true,diet:'vegetarian',intake,exclude:['Paneer']}).protein.some(e=>e.label==='Paneer'))
})
