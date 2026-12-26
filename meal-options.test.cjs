const test=require('node:test')
const assert=require('node:assert/strict')
const engine=require('./engine')
const nutrition=require('./nutrition')
const targets=require('./targets')

const date='2027-01-01',tomorrow='2027-01-02'
const profile={eligible:true,age:28,sex:'female',height:168,weight:65,activity:2,aim:'maintain'}
const base={start:date,days:3,weeks:4,level:'New',areas:['walking'],logs:[],minutes:40,baseline:30,diet:'mixed',india:true,profile}
const usual='Breakfast - upma, dosa or poha\nLunch - dal and rice daily with veggies or chicken or mutton\nDinner - one roti\nPre workout - toast and peanut butter\nPost workout - whey shake with dates and banana'
const menu=(goal,day=date)=>engine.mealPlan(goal,day)
const options=(goal,slot,day=date)=>engine.mealOptions(goal,day,slot)
const get=(day,label)=>day.remaining.find(row=>row.label===label)
const keys=dish=>dish.items.map(([name])=>name)
const otherRecipes=(day,slot)=>day.remaining.filter(d=>d.label!==slot).map(d=>[d.label,d.name,keys(d),d.steps])
const reload=g=>JSON.parse(JSON.stringify(g))

test('all six slots preview distinct options, preserve the other recipes and reproduce exact servings on reload',()=>{
  const goal={...base,usual}
  const before=menu(goal),snapshot=JSON.stringify(goal)
  assert.equal(before.remaining.length,6)
  for(const dish of before.remaining){
    const choices=options(goal,dish.label)
    assert.ok(choices.length>=2&&choices.length<=6,dish.label)
    assert.equal(new Set([dish.name,...choices.map(o=>o.dish.name)]).size,choices.length+1)
    assert.equal(JSON.stringify(goal),snapshot)
    for(const choice of choices){
      const updated=reload(goal)
      nutrition.applyMealOption(updated,date,choice)
      const after=menu(reload(updated))
      assert.deepEqual(after.total,choice.total)
      assert.deepEqual(after.remaining,choice.remaining)
      assert.deepEqual(otherRecipes(after,dish.label),otherRecipes(before,dish.label))
      assert.ok(get(after,dish.label).chosen)
      assert.equal(choice.selection[dish.label].kcal,undefined)
      assert.deepEqual(after.total,nutrition.sumMeals([...after.eaten,...after.remaining]))
    }
  }
})

test('rank by projected energy and macros, diversify proteins, preserve a measured dinner and offer familiar shake variations',()=>{
  const goal={...base,usual},before=menu(goal)
  const lunch=options(goal,'Lunch')
  assert.ok(new Set(lunch.map(o=>keys(o.dish)[0])).size>=3)
  assert.ok(lunch.every((o,i)=>!i||o.score>=lunch[i-1].score))
  const post=options(goal,'Post-workout')
  assert.ok(post.slice(0,2).every(o=>o.dish.items.some(([key])=>nutrition.foods[key].fdc===173180)))
  const choices=options(goal,'Breakfast')
  const improved=choices.some(o=>{
    const unchanged=nutrition.sumMeals(before.remaining.map(d=>d.label==='Breakfast'?o.dish:d))
    const target=before.estimate.target
    return targets.fitError(o.total,target)<targets.fitError(unchanged,target)&&
      Math.abs(o.total.kcal-target.kcal)<Math.abs(unchanged.kcal-target.kcal)
  })
  assert.ok(improved)
  for(const o of choices){
    const d=get(o,'Dinner')
    assert.equal(d.items.find(([key])=>key===d.fixedGrain)[1],40)
  }
})

test('multiple swaps survive logging, refit for a new target, and undo on just one date',()=>{
  const goal={...base,usual}
  const next=menu(goal,tomorrow)
  const first=options(goal,'Breakfast')[0]
  nutrition.applyMealOption(goal,date,first)
  const second=options(goal,'Lunch')[0]
  const undo=nutrition.applyMealOption(goal,date,second)
  assert.equal(get(menu(goal),'Breakfast').name,first.dish.name)
  assert.equal(get(menu(goal),'Lunch').name,second.dish.name)
  assert.deepEqual(menu(goal,tomorrow),next)
  undo()
  assert.deepEqual(menu(goal).remaining,first.remaining)
  goal.profile={...profile,activity:0}
  const changed=menu(goal)
  assert.deepEqual(otherRecipes(changed),otherRecipes(first))
  assert.notDeepEqual(changed.total,first.total)
  const snack=get(changed,'Snack')
  goal.intake=[{date,slot:'Snack',items:snack.items,name:snack.name}]
  const logged=menu(goal)
  assert.deepEqual(otherRecipes(logged),otherRecipes(changed,'Snack'))
  assert.equal(logged.actual.kcal,snack.kcal)
  assert.deepEqual(options(goal,'Snack'),[])
  const dinner=options(goal,'Dinner')[0]
  nutrition.applyMealOption(goal,date,dinner)
  assert.deepEqual(menu(goal).actual,logged.actual)
  assert.equal(get(menu(goal),'Breakfast').name,first.dish.name)
  goal.intake=[]
  assert.equal(get(menu(goal),'Snack').name,snack.name)
})

test('logs, extra items and weighed snacks count once and only a deliberate snack change replaces a planned snack',()=>{
  const intake=[
    {date,slot:'Breakfast',manual:{kcal:435,protein:19.5,carbs:60,fat:12}},
    {date,slot:'Extra',items:[['Apple',130]]},
    {date,planned:true,fdc:173944,grams:145},
    {date:tomorrow,planned:true,fdc:173944,grams:200}
  ]
  const goal={...base,intake},before=menu(goal)
  assert.deepEqual(options(goal,'Breakfast'),[])
  assert.deepEqual(options(goal,'Extra'),[])
  const lunch=options(goal,'Lunch')[0]
  nutrition.applyMealOption(goal,date,lunch)
  assert.deepEqual(goal.intake,intake)
  assert.deepEqual(get(menu(goal),'Snack').items,[['Banana',145]])
  assert.deepEqual(menu(goal).total,nutrition.sumMeals([...lunch.remaining,...before.eaten]))
  const snack=options(goal,'Snack')[0]
  assert.ok(snack.replacePlanned)
  const undo=nutrition.applyMealOption(goal,date,snack)
  assert.deepEqual(menu(goal).total,snack.total)
  assert.deepEqual(menu(goal).eaten,before.eaten)
  assert.deepEqual(get(menu(goal,tomorrow),'Snack').items,[['Banana',200]])
  undo()
  assert.deepEqual(goal.intake,intake)
  assert.deepEqual(menu(goal).total,lunch.total)
})

test('restricted lists, exclusions, rest days and an empty pantry limit the picker and revalidate saved choices',()=>{
  const goal={...base,usual}
  const pick=options(goal,'Breakfast').find(o=>o.dish.name==='Poha')
  nutrition.applyMealOption(goal,date,pick)
  goal.exclude=['Dry poha']
  assert.ok(!keys(get(menu(goal),'Breakfast')).includes('Dry poha'))
  assert.deepEqual(options(goal,'Post-workout',tomorrow),[])
  goal.diet='vegan'
  goal.onlyAvailable=true
  goal.prefer=['Banana','Apple','Cooked white rice','Cooked lentils','Cooked mung beans','Cucumber','Carrot','Paneer',nutrition.byId.get(172470).label,nutrition.byId.get(172688).label]
  for(const slot of nutrition.logSlots){
    for(const o of options(goal,slot)){
      for(const [key] of o.remaining.flatMap(d=>d.items)){
        assert.ok(goal.prefer.includes(key))
        assert.ok(nutrition.allowed(nutrition.byId.get(nutrition.foods[key].fdc),goal))
      }
    }
  }
  goal.prefer=['Banana']
  assert.deepEqual(options(goal,'Snack'),[])
  goal.prefer=[]
  for(const slot of nutrition.logSlots)assert.deepEqual(options(goal,slot),[])
})

test('a first swap captures automatic protein choices in general menus with or without a daily target',()=>{
  for(const settings of [{profile},{profile:null},{profile:null,adult:true,weight:75,areas:['strength']}]){
    const goal={...base,india:false,...settings}
    const before=menu(goal)
    const choice=options(goal,'Snack')[0]
    nutrition.applyMealOption(goal,date,choice)
    assert.deepEqual(otherRecipes(menu(goal),'Snack'),otherRecipes(before,'Snack'))
    assert.deepEqual(menu(goal).total,choice.total)
  }
})

test('an actual session can change staple servings without discarding saved dishes',()=>{
  const goal={...base,profile:null,usual:'Lunch - rice with dal\nDinner - 1 roti'}
  nutrition.applyMealOption(goal,date,options(goal,'Breakfast')[0])
  const before=menu(goal)
  goal.logs=[{...engine.plan(goal)[0],minutes:95,area:'running',completed:date,effort:'Hard'}]
  const after=menu(goal)
  assert.deepEqual(otherRecipes(after),otherRecipes(before))
  assert.ok(get(after,'Lunch').kcal>get(before,'Lunch').kcal)
  assert.deepEqual(get(after,'Dinner').items,get(before,'Dinner').items)
})

test('changing the serving preference keeps recipes, measured staples and workout amounts intact',()=>{
  const goal={...base,profile:null,usual}
  nutrition.applyMealOption(goal,date,options(goal,'Breakfast')[0])
  const before=menu(goal)
  const after=menu({...goal,portion:1.3})
  assert.deepEqual(otherRecipes(after),otherRecipes(before))
  assert.notEqual(get(after,'Breakfast').portion,get(before,'Breakfast').portion)
  const dinner=get(after,'Dinner')
  assert.equal(dinner.items.find(([key])=>key===dinner.fixedGrain)[1],40)
  assert.deepEqual(get(after,'Post-workout').items,get(before,'Post-workout').items)
})

test('when a manual log passes the target, only unlogged slots offer positive portions and the excess stays visible',()=>{
  const manual={kcal:2600,protein:120,carbs:350,fat:90}
  const goal={...base,intake:[{date,slot:'Breakfast',manual}]}
  const choices=options(goal,'Lunch')
  assert.ok(choices.length>1)
  nutrition.applyMealOption(goal,date,choices[0])
  const after=menu(goal)
  assert.deepEqual(after.actual,manual)
  assert.ok(after.budget.kcal<0)
  assert.deepEqual(after.total,choices[0].total)
  assert.ok(after.remaining.every(row=>row.items.every(([,g])=>g>0)))
  assert.deepEqual(options(goal,'Breakfast'),[])
})
