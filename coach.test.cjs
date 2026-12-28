const test=require('node:test')
const assert=require('node:assert/strict')
const Coach=require('./coach')
const Goals=require('./goals')
const Engine=require('./engine')
const Nutrition=require('./nutrition')
const Text=require('./food-text')
const Routine=require('./routine')

const start='2027-01-04'
const day=i=>Coach.shift(start,i)
const profile={age:31,height:170,weight:68,sex:'female',aim:'maintain',activity:1,eligible:true}
const entry={date:start,slot:'Breakfast',name:'Sample',manual:{kcal:475,protein:22,carbs:63,fat:15}}
const goal=(area,opts={})=>({name:area,areas:[area],start,days:3,weeks:1,minutes:30,baseline:30,
  level:'New',equipment:'gym',diet:'mixed',logs:[],...opts})
const setup=(areas=['hiking','shoulders','running'],settings={})=>({
  ...Coach.migrate({goals:areas.map(a=>goal(a)),active:0}),dailyLimit:45,...settings})
function verify(state,cal){
  const flat=cal.plans.flat()
  assert.equal(flat.length,state.goals.reduce((n,g)=>n+g.weeks*g.days,0))
  const rows=[...cal.byDate.values()].flat().filter(s=>!s.archived)
  assert.equal(new Set([...rows,...cal.pending].map(s=>s.sessionId)).size,flat.length)
  assert.equal(rows.length+cal.pending.length,flat.length)
  for(const [date,list] of cal.byDate){
    const total=list.reduce((n,s)=>n+s.minutes,0)
    assert.equal(total,cal.totals[date])
    assert.ok(total<=state.dailyLimit||list.every(s=>s.done))
    for(const s of list.filter(s=>!s.done)){
      assert.equal(date,s.date)
      assert.ok(s.date>=s.originalDate)
      assert.ok(state.weekdays.includes(new Date(date).getUTCDay()))
      assert.equal(s.steps.reduce((sum,step)=>sum+step[1],0),s.minutes)
      if(s.originalDate!==s.date||s.minutes<s.originalMinutes)assert.ok(s.changes.length)
    }
  }
  assert.ok(cal.pending.every(s=>!s.done&&!s.date&&s.changes.length))
}
test('S04 keeps all nine requests and 270 minutes across distinct dates without changing goal order',()=>{
  const state=setup()
  const before=structuredClone(state)
  const cal=Coach.calendar(state,start)
  verify(state,cal)
  assert.deepEqual(state,before)
  assert.equal(cal.pending.length,0)
  assert.deepEqual(Object.values(cal.totals),Array(9).fill(30))
  assert.deepEqual(cal,Coach.calendar({...state,active:2},start))
  assert.ok(cal.changed.some(s=>s.changes.includes('Extra week')))
  const moved=cal.changed[0]
  assert.match(Routine.describe(moved,cal.plans[moved.goalIndex],state.goals[moved.goalIndex]).title,
    new RegExp('Day '+(Coach.daysBetween(start,moved.date)+1)+' '))
})
test('priority breaks ties, event deadlines win, unavailable days and unresolved work stay visible',()=>{
  const state=setup(undefined,{weekdays:[1],allowExtra:false})
  state.priorityGoal=state.goals[1].uid
  const preferred=Coach.calendar(state,start)
  verify(state,preferred)
  assert.equal(preferred.byDate.get(start)[0].goalIndex,1)
  assert.ok(preferred.pending.length>=7)
  state.goals[2].event=true
  const fixed=Coach.calendar({...state,allowExtra:true},start)
  assert.equal(fixed.byDate.get(start)[0].goalIndex,2)
  assert.ok(fixed.plans[2].every(s=>!s.date||s.date<=day(6)))
  assert.ok(fixed.pending.some(s=>s.changes.includes('Fixed event deadline')))
})
test('caps regenerate the timed steps and leave a recovery day between overlapping strength work',()=>{
  const state=setup(['pushing','shoulders'],{dailyLimit:18})
  const cal=Coach.calendar(state,start)
  verify(state,cal)
  assert.equal(cal.dates.length,6)
  assert.ok(cal.dates.every((d,i)=>d===day(2*i)&&cal.totals[d]===18))
  assert.ok(cal.changed.some(s=>s.changes.some(r=>r.startsWith('Recovery'))))
})
test('sharing leftover time is a fallback when a complete second session cannot fit',()=>{
  const state=setup(['walking','arms'],{weekdays:[1],allowExtra:false})
  for(const g of state.goals)g.days=1
  const cal=Coach.calendar(state,start)
  verify(state,cal)
  assert.deepEqual(cal.byDate.get(start).map(s=>s.minutes),[30,15])
  assert.equal(cal.pending.length,0)
})
test('a moved completion counts exactly once, can exceed the cap and remains after archiving',()=>{
  const state=setup(['running','shoulders'])
  const g=state.goals[0]
  const log={...Engine.plan(g)[0],completed:day(1),minutes:53,effort:'Hard'}
  g.logs.push(log)
  const cal=Coach.calendar(state,start)
  verify(state,cal)
  assert.deepEqual(cal.over,[day(1)])
  assert.deepEqual(cal.byDate.get(day(1)).map(s=>s.goalId),[g.uid])
  assert.equal(cal.totals[day(1)],53)
  assert.equal(Coach.menu(state,start).work.aerobic,false)
  assert.ok(Coach.menu(state,day(1)).work.actual)
  Goals.archive(state,0)
  assert.equal(Coach.calendar(state).totals[day(1)],53)
  assert.ok(Coach.menu(state,day(1)).work.aerobic)
  Goals.restore(state,0)
  assert.equal(Coach.calendar(state).totals[day(1)],53)
  assert.deepEqual(g.logs,[log])
})
test('late sessions stay open and resuming flexible work never shifts an event deadline',()=>{
  const state=setup(['hiking','running'])
  state.goals[1].event=true
  assert.equal(Coach.calendar(state,day(20)).pending.length,6)
  for(const g of state.goals)Object.assign(g,{resumeOn:day(20),resumeIndex:0})
  const cal=Coach.calendar(state,day(20))
  verify(state,cal)
  assert.deepEqual(cal.dates,[day(20),day(22),day(24)])
  assert.equal(cal.pending.length,3)
})
test('mixed logged and scheduled sessions inform one budget, one diary and one saved swap',()=>{
  const state=setup(['hiking','shoulders'],{dailyLimit:60})
  state.nutrition.profile=profile
  state.nutrition.intake.push(structuredClone(entry))
  const g=state.goals[0]
  g.logs.push({...Engine.plan(g)[0],minutes:24,effort:'Hard',completed:start})
  const menu=Coach.menu(state,start)
  assert.ok(menu.work.aerobic&&menu.work.strength)
  assert.match(menu.work.description,/24 min completed · 30 min scheduled/)
  assert.equal(menu.budget.kcal,menu.estimate.target.kcal-475)
  assert.equal(menu.eaten.length,1)
  const option=Coach.menu(state,start,'Lunch')[0]
  const undo=Nutrition.applyMealOption(state.nutrition,start,option)
  state.active=1
  assert.deepEqual(Coach.menu(state,start).total,option.total)
  undo()
  assert.deepEqual(Coach.menu(state,start).total,menu.total)
})
test('S05 preserves and reviews matching rows across active and archived goals, keeps exclusions and both originals',()=>{
  const legacy={goals:[goal('hiking',{intake:[entry],profile,exclude:['Apple']}),goal('running',{diet:'vegan',exclude:['Banana']})],
    active:0,archived:[goal('arms',{intake:[entry],profile:{...profile,weight:72}})]}
  const original=JSON.stringify(legacy)
  const preview=Coach.review(legacy)
  assert.ok(preview.needed)
  assert.deepEqual(preview.duplicates.map(r=>r.id),['0-0','2-0'])
  assert.equal(Coach.menu(Coach.migrate(legacy),start).actual.kcal,950)
  const state=Coach.migrate(legacy,{source:1,profile:2,omit:['2-0']})
  assert.equal(state.nutrition.profile.weight,72)
  assert.deepEqual(state.nutrition.exclude,['Apple','Banana'])
  assert.equal(state.nutrition.diet,'vegan')
  assert.ok(!state.goals.some(g=>g.intake||g.profile||g.diet))
  assert.equal(JSON.stringify(legacy),original)
  Goals.restore(state,0)
  const reload=Coach.migrate(JSON.parse(JSON.stringify(state)))
  assert.deepEqual(reload,state)
  assert.deepEqual(reload.goals.map((_,active)=>Coach.menu({...reload,active},start).actual.kcal),[475,475,475])
  const row=reload.nutrition.intake[0]
  assert.ok(row.uid)
  Goals.archive(reload,1)
  assert.equal(reload.nutrition.intake[0].uid,row.uid)
  assert.equal(Coach.menu(reload,start).actual.kcal,475)
})
test('archiving the last goal keeps real work and removes sample workouts from shared nutrition',()=>{
  const state=setup(['running'])
  state.nutrition.intake=[entry]
  Goals.archive(state,0,goal('hiking',{demo:true}))
  assert.equal(Coach.calendar(state).dates.length,0)
  const menu=Coach.menu(state,start)
  assert.equal(menu.actual.kcal,475)
  assert.equal(menu.work.aerobic,false)
})
test('Indian scope covers suggestions, swaps, quick entry, old pins and workout replacements',()=>{
  const outside='Cooked quinoa'
  const id=Nutrition.foods[outside].fdc
  const state=Coach.migrate({goals:[goal('walking',{prefer:[outside],aiFoods:[id],styleChoice:'global',
    usual:'Breakfast - avocado toast or dosa\nPre workout - peanut butter\nPost workout - whey shake',
    intake:[{date:start,fdc:id,grams:90,planned:true},{date:start,fdc:id,grams:100}],
    mealChoices:{[start]:{Lunch:{label:'Lunch',items:[[outside,100]],name:'Old meal'}}}})]})
  assert.equal(Nutrition.indianIndex.length,100)
  assert.equal(Text.parse('pongal and chai',true).unknown.length,0)
  assert.equal(Text.parse('pizza',true).unknown.length,1)
  assert.ok(!Text.indianNames.includes('pizza'))
  assert.ok(!state.nutrition.prefer.length)
  const cal=Coach.calendar(state)
  const menu=Coach.menu(state,start,null,cal)
  assert.equal(menu.eaten[0].items[0][0],outside)
  assert.equal(menu.remaining.length,6)
  for(const d of menu.remaining){
    for(const meal of [d,...Coach.menu(state,start,d.label,cal).map(o=>o.dish)]){
      assert.ok(meal.items.every(([key])=>Nutrition.isIndian(key)),meal.name)
    }
  }
})
test('developer schedules keep all requested work accounted for across a cap and availability matrix',()=>{
  for(const dailyLimit of [10,25,45,60,120])for(const weekdays of [[0],[1,3,5],[0,1,2,3,4,5,6]]){
    const state=setup(['legs','running','shoulders','cycling','core'],{developer:true,dailyLimit,weekdays})
    verify(state,Coach.calendar(state,start))
  }
})
