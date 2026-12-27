const test=require('node:test')
const assert=require('node:assert/strict')
const {exercises}=require('./catalog')
const machines=require('./machines')
const guides=require('./guides')
const motion=require('./motion')

test('every cable and machine exercise draws its apparatus and keeps its written guide',()=>{
  const required=exercises.filter(e=>['machine','cable'].includes(e.equipment))
  assert.equal(required.length,149)
  for(const e of required){
    const html=guides.guide(e.name,e)
    assert.ok(html.includes('data-machine="'+e.id+'"'),e.id)
    assert.match(html,/machine-frame.*machine-back.*class="solid".*machine-front/s)
    assert.match(html,/data-frames=.*motionToggle.*guideSteps/s)
    assert.doesNotMatch(html,/Equipment omitted|Estimated from photos/)
    assert.equal(html.match(/<li>/g).length,e.instructions.length)
  }
  for(const id of ['Smith_Incline_Shoulder_Raise','Donkey_Calf_Raises','London_Bridges','Knee_Hip_Raise_On_Parallel_Bars'])assert.ok(machines.get(id))
  assert.match(guides.guide('Rowing endurance'),/data-machine="Rowing_Stationary"/)
  assert.doesNotMatch(guides.guide('Bodyweight Squat',exercises.find(e=>e.id==='Bodyweight_Squat')),/data-machine=/)
})

test('moving parts have stable path counts and finite coordinates through each loop',()=>{
  for(const {id} of exercises){
    const scene=machines.get(id)
    if(!scene)continue
    const layers={}
    const paint=machines.bind({dataset:{machine:id},querySelectorAll(selector){
      const layer=selector.includes('back')?'back':'front'
      return layers[layer]=Array.from(machines.markup(scene,scene.poses[0],layer).matchAll(/<path /g),()=>({
        setAttribute(key,value){assert.equal(key,'d');this.d=value}
      }))
    }})
    for(let i=0;i<=32;i++){
      const pose=motion.poseAt(scene.poses,i/32)
      for(const path of Object.values(layers).flat())delete path.d
      paint(pose)
      for(const [name,paths] of Object.entries(layers)){
        const expected=machines.markup(scene,pose,name)
        assert.doesNotMatch(expected,/NaN|Infinity|undefined/,id)
        assert.deepEqual(paths.map(p=>p.d),Array.from(expected.matchAll(/ d="([^"]+)"/g),m=>m[1]),id)
      }
    }
  }
})

test('the preacher lever stays pivoted, both rope ends follow the hands and the weight stacks lift',()=>{
  for(const id of ['Machine_Bicep_Curl','Cable_Hammer_Curls_-_Rope_Attachment']){
    const scene=machines.get(id)
    assert.equal(scene.stacks[0].lift(scene.poses[0]),0)
    assert.ok(scene.stacks[0].lift(scene.poses[1])>10)
    for(let i=0;i<=64;i++){
      const p=motion.poseAt(scene.poses,i/64)
      assert.deepEqual(p[3],scene.poses[0][3])
      assert.deepEqual(p.slice(7),scene.poses[0].slice(7))
      for(const index of id==='Machine_Bicep_Curl'?[5]:[5,6]){
        const end=p[index].map(v=>Math.round(v*10)/10).join(',')
        assert.ok(scene.track(p).some(([d])=>d.endsWith('L'+end)),id)
        assert.ok(scene.contacts(p).some(([d])=>d.endsWith('L'+end)),id)
      }
    }
  }
})

test('the local server includes every script loaded by the offline and hosted pages',()=>{
  const fs=require('node:fs')
  const html=fs.readFileSync(__dirname+'/index.html','utf8')
  const server=fs.readFileSync(__dirname+'/server.mjs','utf8')
  for(const [,path] of html.matchAll(/<script src="([\w.-]+\.js)/g)){
    assert.ok(fs.existsSync(__dirname+'/'+path),path)
    assert.ok(server.includes("'/"+path+"'"),path)
  }
  assert.ok(html.indexOf('machines.js')<html.indexOf('motion.js'))
})
