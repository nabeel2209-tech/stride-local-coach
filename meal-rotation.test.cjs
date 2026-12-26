const test=require('node:test')
const assert=require('node:assert/strict')
const engine=require('./engine')
const food=require('./nutrition')
const text=require('./food-text')
const profile={eligible:true,age:28,sex:'female',height:168,weight:65,activity:2,aim:'maintain'}
const base={start:'2027-01-01',days:3,weeks:4,level:'New',areas:['walking'],logs:[],minutes:40,baseline:30,diet:'mixed',india:true,profile}
const date=i=>engine.dateString(new Date(2027,0,1+i,12))
const dish=(day,slot)=>day.remaining.find(d=>d.label===slot)
const ids=d=>d.items.map(([key])=>food.foods[key].fdc)
const week=(g,start=0)=>Array.from({length:7},(_,i)=>engine.mealPlan(g,date(i+start)))
const unique=(days,slot)=>new Set(days.map(day=>dish(day,slot).name))
const breakfasts='Breakfast — upma, avocado toast, idli, poha, uttapam, potato sandwich and dosa'
test('legacy saved descriptions recover named meal preferences without altering user data',()=>{
  const g={...base,usual:breakfasts+'\nDinner: rice with chole',regularFoods:[],regularDishes:[],styleChoice:'auto'}
  const before=JSON.stringify(g)
  const days=week(g)
  assert.equal(JSON.stringify(g),before)
  for(const [i,pattern] of [/upma/i,/avocado toast/i,/Idli/,/Poha/,/uttapam/i,/potato sandwich/i,/dosa/i].entries()){
    assert.match(dish(days[i],'Breakfast').name,pattern)
    assert.ok(dish(days[i],'Breakfast').steps.length)
  }
  for(const slot of food.slots)assert.equal(unique(days,slot).size,7,slot)
  assert.deepEqual(engine.mealPlan(g,date(3)),days[3])
})
test('calendar day rotation crosses year and start boundaries without repeating day zero',()=>{
  for(const start of [-7,-4,0]){
    const days=week({...base,usual:breakfasts},start)
    for(const slot of food.slots)assert.equal(unique(days,slot).size,7,slot)
  }
})
test('same-slot daily staples, occasional choices and measured dinner portions survive optimization',()=>{
  const usual='Lunch: dal, rice and curd daily with vegetables or fish (rarely)\nDinner - light rice or 1 chapati'
  const g={...base,usual}
  let fish=0
  for(let i=0;i<28;i++){
    const day=engine.mealPlan(g,date(i))
    const lunch=dish(day,'Lunch')
    assert.ok(lunch.items.some(([k])=>k==='Cooked white rice'))
    assert.ok(lunch.items.some(([k])=>k==='Cooked lentils'))
    assert.ok(ids(lunch).includes(171284))
    if(ids(lunch).includes(175177))fish++
    const dinner=dish(day,'Dinner')
    assert.ok(!ids(dinner).includes(175177))
    const key=i%2===0?'Cooked white rice':food.byId.get(171844).label
    assert.equal(dinner.items.find(([k])=>k===key)[1],i%2===0?100:40)
    assert.deepEqual(day.total,food.sumMeals([...day.eaten,...day.remaining]))
  }
  assert.equal(fish,2)
})
test('workout options advance with training days, replace only their own slot and count once',()=>{
  const g={...base,usual:'Pre workout - banana or peanut butter on toast\nPost-workout - 1 scoop whey with 2 dates'}
  const menu=engine.mealPlan(g,date(0))
  assert.deepEqual(ids(dish(menu,'Pre-workout')),[173944])
  assert.deepEqual(ids(dish(menu,'Post-workout')),[173180,168191])
  assert.equal(engine.mealPlan(g,date(1)).remaining.length,4)
  const pre=dish(engine.mealPlan(g,date(2)),'Pre-workout')
  assert.deepEqual(ids(pre),[172470,172688])
  const shake=dish(menu,'Post-workout')
  const intake=[{date:date(0),name:shake.name,slot:shake.label,items:shake.items}]
  const changed=engine.mealPlan({...g,intake},date(0))
  assert.equal(changed.remaining.length,5)
  assert.equal(dish(changed,'Post-workout'),undefined)
  assert.equal(changed.actual.kcal,shake.kcal)
  assert.equal(changed.estimate.target.kcal-shake.kcal,changed.budget.kcal)
  assert.deepEqual(changed.total,food.sumMeals([...changed.remaining,...changed.eaten]))
  assert.equal(text.mealLabel('post workout - 1 banana'),'Post-workout')
  assert.equal(text.parse('pre-workout: 1 tbsp peanut butter').unknown.length,0)
})
test('logged sessions moving to a rest day carry the workout slots with them',()=>{
  const g={...base,usual:'Pre-workout - black coffee\nPost workout: milk'}
  g.logs=[{...engine.plan(g)[0],completed:date(1),effort:'Moderate'}]
  assert.equal(engine.mealPlan(g,date(0)).remaining.length,4)
  assert.equal(engine.mealPlan(g,date(1)).remaining.length,6)
})
test('workout meals and familiar recipes obey exclusions, shopping lists and diet',()=>{
  const g={...base,usual:'Breakfast: idili or avocado tost\nPre workout- peanut butter\nPost workout- protein shake\nLunch- chicken or mutton',diet:'vegan',exclude:[food.byId.get(173806).label]}
  assert.equal(text.regular(g.usual).unknown.length,0)
  for(const d of week(g)){
    assert.ok(!dish(d,'Pre-workout')&&!dish(d,'Post-workout'))
    for(const [name] of d.remaining.flatMap(row=>row.items))assert.ok(food.allowed(food.byId.get(food.foods[name].fdc),g))
  }
  const prefer=['Cooked white rice','Cooked lentils','Cucumber','Apple']
  for(const d of week({...g,onlyAvailable:true,prefer})){
    assert.ok(d.remaining.flatMap(row=>row.items).every(([key])=>prefer.includes(key)))
  }
})
test('a date-specific swap changes available dishes and leaves adjacent dates alone',()=>{
  const g={...base,usual:breakfasts}
  const a=week(g),b=week({...g,recipeSwaps:{[date(3)]:1}})
  for(let i=0;i<7;i++){
    if(i!==3)assert.deepEqual(a[i],b[i])
    else for(const slot of food.slots)assert.notEqual(dish(a[i],slot).name,dish(b[i],slot).name)
  }
})
