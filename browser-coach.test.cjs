const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const Stride=require('./engine')
const Training=require('./training')
const Nutrition=require('./nutrition')
const Knowledge=require('./knowledge')
const Guidance=require('./guidance')
const coach=vm.runInNewContext(fs.readFileSync(__dirname+'/browser-coach.js','utf8')+';BrowserCoach',
  {Stride,Training,Nutrition,Knowledge,Guidance})
const profile={level:'New',equipment:'gym',diet:'vegan',exclude:['Firm tofu'],prefer:['Spelt, cooked']}
const similarities=async texts=>texts.slice(1).map(s=>s.startsWith('hiking ')?0.65:0.1)
test('browser AI preserves explicit goals and filters eligible picks before ranking',async()=>{
  const result=await coach.interpret('Broader shoulders',profile,similarities)
  assert.equal(result.areas[0],'shoulders')
  assert.ok(result.exercises.length && result.exercises.every(id=>Training.byId.get(id).level==='beginner'))
  assert.ok(result.foods.includes(Knowledge.foods['Spelt, cooked'].fdc))
  assert.ok(result.foods.every(id=>Nutrition.allowed(Nutrition.byId.get(id),profile)))
  assert.ok(result.evidence.length && result.evidence.every(id=>Knowledge.references[id]))
})
test('semantic matching proposes a foundation for unfamiliar goals and falls back at low similarity',async()=>{
  const name='prepare for a mountain expedition'
  const result=await coach.interpret(name,profile,similarities)
  assert.equal(result.areas[0],'hiking')
  assert.equal(result.coverage,'foundation')
  const fallback=await coach.interpret(name,profile,async texts=>texts.slice(1).map(()=>0))
  assert.equal(fallback.areas[0],'general')
})
test('browser AI chooses a compatible South Indian recipe that drives the first menu',async()=>{
  const settings={...profile,india:true,areas:['shoulders']}
  const result=await coach.interpret('shoulders',settings,async texts=>texts.slice(1).map(text=>text.includes('Pesarattu')?0.9:0))
  assert.equal(result.breakfast,'Pesarattu')
  assert.match(Nutrition.day({...settings,aiBreakfast:result.breakfast,aiFoods:result.foods}).meals[0],/Pesarattu/)
})
