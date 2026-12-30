const test=require('node:test')
const assert=require('node:assert/strict')
const {exercises}=require('./catalog')
const {guide,equipmentFor}=require('./guides')
const {poseAt}=require('./motion')
const apparatus=require('./apparatus')
const machines=require('./machines')

function read(e){
  const html=guide(e.name,e)
  const setup=equipmentFor(e.name,e)
  const frames=JSON.parse(html.match(/data-frames="([^"]+)"/)?.[1]||'null')
  const ground=Number(html.match(/data-floor="([^"]+)"/)?.[1])
  const ctx=frames&&setup.parts.length?apparatus.context(setup.parts,frames,ground):null
  return {html,setup,frames,ctx}
}
const byId=id=>read(exercises.find(e=>e.id===id))

test('equipment is both named and drawn, including implicit supports and mats',()=>{
  let pairs=0
  for(const e of exercises){
    const {html,setup}=read(e)
    assert.doesNotMatch(html,/Equipment omitted|Equipment<\/b> other/i,e.id)
    if(e.equipment!=='body only'&&e.id!=='Standing_Biceps_Stretch')assert.ok(setup.items.length,e.id)
    if(setup.items.length)assert.match(html,/data-part=|data-machine=/,e.id)
    if(/\bmats?\b/i.test(e.instructions.join(' ')))assert.ok(setup.parts.includes('mat'),e.id)
    if(!machines.get(e.id)&&!setup.items.length)assert.match(html,/Equipment<\/b> None/,e.id)
    for(const part of setup.parts)assert.ok(html.includes('data-part="'+part+'"'),e.id+' '+part)
    if(html.includes('guidePhotos')){
      pairs++
      for(const n of [0,1])assert.ok(html.includes('/exercises/'+encodeURIComponent(e.id)+'/'+n+'.jpg'),e.id)
      assert.doesNotMatch(html,/<img|<image/)
    }
  }
  assert.equal(pairs,873)
})

test('chair seat and hand, joined hands, close-up grip and knees stay aligned through each rep',()=>{
  const chair=byId('Chair_Lower_Back_Stretch'),back=byId('Standing_Biceps_Stretch')
  const bar=byId('Finger_Curls'),kneel=byId('Kneeling_Forearm_Stretch')
  for(const demo of [chair,back,bar,kneel]){
    assert.match(demo.html,/data-pose="start".*data-pose="finish".*motionToggle/)
    assert.doesNotMatch(demo.html,/Estimated from photos/)
  }
  assert.deepEqual(chair.setup.items,['Chair'])
  assert.deepEqual(back.setup.items,[])
  assert.deepEqual(bar.setup.items,['Bench','Barbell'])
  assert.deepEqual(kneel.setup.items,['Exercise mat'])
  assert.ok(chair.frames[1][0][0]<chair.frames[0][0][0])
  assert.ok(back.frames[1][5][1]<back.frames[0][5][1])
  assert.ok(kneel.frames[1][7][0]<kneel.frames[0][7][0])
  assert.notDeepEqual(...bar.frames.map(p=>apparatus.strokes('grip',p,bar.ctx)))
  for(let i=0;i<=64;i++){
    const [a,b,c,d]=[chair,back,bar,kneel].map(demo=>poseAt(demo.frames,i/64))
    assert.deepEqual(a[5],chair.frames[0][5])
    assert.deepEqual(a.slice(7),chair.frames[0].slice(7))
    assert.deepEqual(b[5],b[6])
    assert.equal(c[5][1],c[6][1])
    for(const q of [c[5],c[6]])assert.ok(apparatus.strokes('shortBar',c,bar.ctx).some(([path])=>path.startsWith('M'+q.map(n=>Math.round(n*10)/10)+' ')))
    assert.deepEqual(d.slice(5,7),kneel.frames[0].slice(5,7))
    assert.deepEqual(d.slice(9),kneel.frames[0].slice(9))
    assert.deepEqual(apparatus.strokes('palms',d,kneel.ctx),apparatus.strokes('palms',kneel.frames[0],kneel.ctx))
  }
})

test('weights and resistance bands follow the intended hand, foot and fixed anchors',()=>{
  for(const [id,key] of [['Dumbbell_Bicep_Curl','dbs'],['One-Arm_Kettlebell_Swings','swing'],['Lateral_Raise_-_With_Bands','footBand'],['Band_Pull_Apart','pullBand']]){
    const {ctx,frames}=byId(id)
    for(let i=0;i<40;i++){
      const pose=poseAt(frames,i/40)
      const paths=apparatus.strokes(key,pose,ctx).map(([d])=>d)
      for(const joint of key==='footBand'?[5,6,11,12]:key==='swing'?[5]:[5,6]){
        const contact=pose[joint].map(n=>Math.round(10*n)/10).join(',')
        assert.ok(paths.some(d=>d.includes(contact)),id+' '+joint)
      }
    }
  }
  assert.deepEqual(byId('Band_Assisted_Pull-Up').setup.items,['Pull-up bar','Resistance band'])
  assert.match(byId('Kneeling_Cable_Triceps_Extension').html,/Exercise mat.*Bench.*data-machine=.*data-part="mat"/)
})
test('all animated props retain valid path counts and fit the SVG at 33 points',()=>{
  for(const e of exercises){
    const {html,frames,ctx,setup}=read(e)
    if(!ctx)continue
    const [x,y,width,height]=html.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
    for(const part of setup.parts){
      const count=apparatus.strokes(part,frames[0],ctx).length
      assert.ok(count,e.id)
      for(let step=0;step<=32;step++){
        const pose=poseAt(frames,step/32)
        const paths=apparatus.strokes(part,pose,ctx)
        assert.equal(paths.length,count,e.id)
        for(const [d,,w] of paths){
          assert.doesNotMatch(d,/NaN|undefined|Infinity/,e.id)
          const r=w/2
          for(const [,a,b] of d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)){
            assert.ok(a-r>=x-1&&b-r>=y-1&&+a+r<=x+width+1&&+b+r<=y+height+1,e.id+' '+part)
          }
        }
      }
    }
  }
})
test('home drills without a catalog record use their own equipment and instruction',()=>{
  for(const [name,part] of [['Chair squats','squatChair'],['Light bottle lateral raises','bottles'],['Supported light backpack rows','pack'],
    ['Towel squeezes','towel'],['Supported step-ups','step'],['Bird dogs','mat'],['Seated heel raises','chair'],['Wall push-ups','wall'],
    ['Goblet squat with a dumbbell','singleDB'],['Seated dumbbell press','dbs'],['Walk through cones','cones'],['Prone W raises','mat']]){
    const html=guide(name)
    assert.ok(html.includes('data-part="'+part+'"'),name)
    assert.doesNotMatch(html,/NaN|undefined|Equipment omitted|ask a coach/,name)
  }
  assert.doesNotMatch(guide('Goblet squat with a dumbbell'),/chair/i)
  assert.doesNotMatch(guide('unweighted lateral raises'),/Dumbbell/)
})

test('two-handed bars stay level, one-handed presses keep a single grip and hold positions stay still',()=>{
  const holds=[]
  for(const e of exercises){
    const {setup,frames}=read(e)
    if(!frames)holds.push(e.id)
    if(!setup.parts.some(x=>['bar','ez','shortBar','axle','hex','log'].includes(x)))continue
    for(let i=0;i<=32;i++){
      const p=poseAt(frames,i/32)
      assert.equal(p[5][1],p[6][1],e.id)
    }
  }
  assert.deepEqual(holds,['Brachialis-SMR','Plank'])
  for(const id of ['One_Arm_Floor_Press','One-Arm_Side_Deadlift'])assert.ok(byId(id).setup.parts.includes('oneBar'))
})

test('similar names keep distinct setups and no extra kit leaks into bodyweight drills',()=>{
  assert.deepEqual(byId('Sit_Squats').setup.items,[])
  assert.deepEqual(byId('Janda_Sit-Up').setup.items,['Exercise mat'])
  assert.deepEqual(equipmentFor('Chair squats').items,['Chair'])
  assert.deepEqual(equipmentFor('Chair sit-to-stands').items,['Chair'])
  assert.deepEqual(byId('Decline_Push-Up').setup.items,['Exercise mat','Bench'])
  const hands=name=>Math.abs(byId(name).frames[0][5][0]-byId(name).frames[0][6][0])
  assert.ok(hands('Chin-Up')<hands('Pullups'))
})
