const test=require('node:test')
const assert=require('node:assert/strict')
const engine=require('./engine')
const routine=require('./routine')
const training=require('./training')
const guides=require('./guides')
const motion=require('./motion')
const base={days:3,weeks:1,start:'2026-12-26',minutes:35,baseline:35,level:'New',logs:[],equipment:'home'}

test('overview uses actual step totals and preserves order across all focus areas',()=>{
  for(const area of Object.keys(engine.library)){
    for(const minutes of [10,35]){
      const goal={...base,areas:[area],minutes}
      const plan=engine.plan(goal)
      for(const s of plan){
        const r=routine.describe(s,plan,goal)
        assert.deepEqual(r.groups.flatMap(g=>g.steps.map(x=>[x.name,x.time,x.detail])),s.steps)
        assert.equal(r.tiles[0].label,'Warm-up')
        assert.equal(r.tiles.at(-1).label,'Stretch')
        assert.equal(r.minutes,s.minutes)
        assert.equal(r.tiles.reduce((sum,x)=>sum+x.minutes,0),s.minutes)
        assert.equal(r.cards.length,4)
        for(const tile of r.tiles){
          assert.ok(tile.color)
          assert.equal(tile.minutes,r.groups.filter(g=>g.label===tile.label).reduce((sum,g)=>sum+g.minutes,0))
        }
        assert.doesNotMatch(JSON.stringify(r),/undefined|NaN/)
      }
    }
  }
})
test('mixed movements get distinct tiles and repeated groups keep their sequence',()=>{
  const goal={...base,areas:['general'],equipment:'gym'}
  const plan=engine.plan(goal)
  const s={...plan[0],steps:[['Warm-up',3,'March'],['Running, Treadmill',20,'Jog.'],['Dead Bug',6,'Control.'],['Arm Circles',6,'Cool down.']]}
  const r=routine.describe(s,plan,goal)
  assert.equal(r.title,'Day 1 gym routine')
  assert.deepEqual(r.tiles.map(t=>[t.label,t.minutes]),[['Warm-up',3],['Cardio',20],['Core',6],['Stretch',6]])
  s.steps.splice(3,0,['Walking, Treadmill',5,'Walk.'])
  const mixed=routine.describe(s,plan,goal)
  assert.equal(mixed.tiles[1].minutes,25)
  assert.equal(mixed.groups[3].index,3)
  assert.equal(routine.describe(plan[1],plan,goal).title,'Day 3 gym routine')
})
test('running intervals, scheduled dates, past effort and actual time explain the plan',()=>{
  const goal={...base,areas:['running']}
  const first=engine.plan(goal)[0]
  goal.logs=[{...first,minutes:28,completed:first.date,effort:'Hard'}]
  const plan=engine.plan(goal)
  const logged=routine.describe(plan[0],plan,goal)
  assert.equal(logged.minutes,35)
  assert.match(logged.summary,/Logged 28 min.*Planned for 35/)
  assert.match(logged.cards[0][0],/1 min jog/)
  assert.match(logged.cards[0][1],/90 seconds/)
  assert.match(routine.describe(plan[1],plan,goal).summary,/felt hard/)
  assert.equal(routine.describe(plan.at(-1),plan,goal).cards.at(-1)[0],'Last session')
})
test('motion guides have finite joint coordinates, a faded start, a finish and a directional arrow',()=>{
  let moving=0
  for(const exercise of training.byName.values()){
    const html=guides.guide(exercise.name,exercise)
    const attr=html.match(/data-frames="([^"]+)"/)
    if(!attr){
      assert.match(html,/Single position/)
      assert.doesNotMatch(html,/motionToggle/)
      continue
    }
    moving++
    assert.match(html,/class="ghost"/)
    assert.match(html,/class="solid"/)
    assert.match(html,/stroke="#dc371f"/)
    const frames=JSON.parse(attr[1])
    for(const phase of [0,.12,.25,.5,.82,1]){
      const p=motion.poseAt(frames,phase)
      assert.equal(p.length,13)
      assert.ok(p.flat().every(Number.isFinite),exercise.name)
    }
    assert.deepEqual(motion.poseAt(frames,0),motion.poseAt(frames,1))
  }
  assert.ok(moving>=850)
  assert.equal(motion.duration,2600)
})
test('side-view squat keeps both feet stationary throughout the cycle',()=>{
  const frames=JSON.parse(guides.example().match(/data-frames="([^"]+)"/)[1])
  for(let i=0;i<60;i++)assert.deepEqual(motion.poseAt(frames,i/60).slice(11),frames[0].slice(11))
  assert.ok(motion.poseAt(frames,.5)[7][1]>frames[0][7][1])
})
