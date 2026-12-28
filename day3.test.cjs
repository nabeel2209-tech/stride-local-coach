const test=require('node:test')
const assert=require('node:assert/strict')
const food=require('./food-text')
const nutrition=require('./nutrition')
const photo=require('./photo')
const model=require('./vision-worker')
const index=require('./photo-index.json')
const sources=require('./evaluation/day3/photos.json')
const labels=require('./food-vectors.json')
const coach=require('./coach')
const stride=require('./engine')
const positive=require('./evaluation/day3/text.json')
const before=require('./evaluation/day3/before.json')

test('regional dishes and household amounts, including unsupported fragments',()=>{
  for(const [id,input,expected] of positive){
    const result=food.parse(input,true)
    if(!expected){assert.ok(result.unknown.length,id);continue}
    assert.deepEqual(result.unknown,[],id)
    assert.deepEqual(result.parts.map(p=>[p.name,p.grams]),expected,id)
    assert.deepEqual(result.total,nutrition.nutrients(result.items))
  }
  for(const [id,input,expected] of require('./evaluation/meals.json')){
    const result=food.parse(input)
    if(expected)assert.deepEqual(result.parts.map(p=>[p.name,p.grams]),expected,id)
    else assert.ok(result.unknown.length,id)
  }
  assert.deepEqual(food.parse('2 glasses of milk').parts.map(p=>p.grams),[480])
  assert.ok(food.parse('2 scoops dal',true).unknown.length)
  assert.ok(food.parse('whey and dates',true).unknown.length)
})
test('serving correction is specific to the dish and unit and respects a specified weight',()=>{
  const sizes={'idli|piece':38,'dal|katori':120,'milk|glass':200}
  const input='3 idlis + 1.5 katoris dal, half a glass milk, 1 bowl dal, 135 g idli'
  const result=food.parse(input,true,sizes)
  assert.deepEqual(result.parts.map(p=>p.grams),[114,180,100,150,135])
  assert.deepEqual(result.parts.map(p=>p.personal),[true,true,true,false,false])
  const changed=food.weighed(result.parts[1],132.6)
  const portion=food.parse(changed,true,sizes).parts[0]
  assert.equal(portion.grams,132.6)
  assert.equal(portion.canRemember,false)
  assert.equal(portion.index,0)
  assert.throws(()=>food.weighed(portion,NaN))
  assert.equal(food.parse('2 idlis').parts[0].grams,100)
})
test('macro reference arithmetic and totals for all known quantities',()=>{
  for(const [id,input,expected] of require('./evaluation/day3/portions.json')){
    const items=expected.map(([key,g])=>[typeof key==='string'?key:nutrition.byId.get(key).label,g])
    const result=food.parse(input,true)
    assert.equal(result.unknown.length,0,id)
    assert.deepEqual(result.total,nutrition.nutrients(items),id)
  }
})
test('no held-out image is in the runtime index, and every reference has attribution',()=>{
  assert.equal(index.references.length,20)
  assert.equal(sources.filter(r=>r.id.startsWith('B')).length,23)
  assert.equal(new Set(sources.map(r=>r.sha256)).size,sources.length)
  for(const ref of index.references){
    const src=sources.find(r=>r.id===ref.id)
    assert.ok(src.id.startsWith('A'))
    assert.ok(src.author&&src.license&&src.page&&src.terms)
    assert.equal(ref.page,src.page)
    assert.ok(ref.vector.length===512&&ref.vector.every(Number.isFinite))
  }
  for(const [name,v] of index.prompts){
    assert.ok(v.length===512&&v.every(Number.isFinite))
    if(name!=='other')assert.equal(food.parse(name,true).unknown.length,0)
  }
})
test('photo review rejects tableware, most background tiles and insufficient evidence',()=>{
  const empty=index.references.find(x=>!x.labels.length)
  const detect=model.rank(Array(10).fill(empty.vector),labels,index)
  assert.equal(detect.neighbors[0].score,1)
  assert.deepEqual(photo.review(detect).selected,[])
  const neighbors=[{score:.85,labels:['idli','vada']}]
  const foodRow=[['idli',.31],['other',.22]],other=[['other',.31],['idli',.23]]
  assert.ok(photo.review({neighbors,scores:[foodRow,...Array(9).fill(other)]}).background)
  assert.deepEqual(photo.review({neighbors,scores:[[['rice',.1]]]}).selected,[])
  assert.throws(()=>photo.review({scores:[]}))
})
test('visual retrieval is restricted to pantry entries and regional predictions can be corrected',()=>{
  for(const r of index.references){
    const result=photo.review(model.rank(Array(10).fill(r.vector),labels,index))
    for(const name of [...result.options,...result.selected]){
      assert.deepEqual(food.parse(name,true).unknown,[])
      assert.ok(food.parse(name,true).items.every(([key])=>nutrition.isIndian(key)))
    }
    assert.ok(result.selected.length<=4)
  }
})
test('new intent patterns preserve foundation and split squat behavior',()=>{
  for(const [id,text,expected] of require('./evaluation/goals.json')){
    if(['D08','D10','P02','P03','P06','P08','P10'].includes(id)||id.startsWith('U'))assert.equal(stride.match(text)[0],expected,id)
  }
  assert.notEqual(stride.match('practice split squats')[0],'mobility')
})
test('small vegan pantry improves fit, explains residual shortfalls, keeps logged food and exclusions',()=>{
  const start='2027-01-04'
  const profile={age:31,height:170,weight:68,sex:'female',aim:'maintain',activity:1,eligible:true}
  const prefer=['Banana','Apple','Almonds','Cooked lentils','Cooked mung beans','Cooked white rice','Cucumber','Carrot','Spinach']
  const g={name:'Full-body strength',level:'New',equipment:'gym',minutes:35,baseline:30,days:3,weeks:2,areas:['strength'],logs:[],start,profile,prefer,diet:'vegan',onlyAvailable:true}
  const state=coach.migrate({goals:[g]})
  const old=before.nutrition.find(r=>r.diet==='vegan')
  const gaps=[]
  for(let i=0;i<7;i++){
    const date=coach.shift(start,i)
    const m=coach.menu(state,date)
    assert.ok(m.remaining.every(d=>d.items.every(([k])=>prefer.includes(k))))
    assert.match(m.limitation,/fat/)
    assert.ok(m.remaining.filter(d=>d.topping).every(d=>d.items.some(([k,g])=>k===d.topping&&g<=15)))
    gaps.push(Object.fromEntries(Object.keys(m.total).map(k=>[k,Math.abs(m.total[k]/m.estimate.target[k]-1)*100])))
  }
  for(const k of Object.keys(gaps[0]))assert.ok(gaps.reduce((s,g)=>s+g[k],0)/7<old.meanAbsolutePercent[k],k)
  state.nutrition.exclude=['Almonds']
  state.nutrition.intake.push({slot:'Lunch',date:start,items:[['Cooked white rice',176]]})
  const menu=coach.menu(state,start)
  assert.ok(menu.remaining.every(d=>d.label!=='Lunch'&&!d.items.some(([k])=>k==='Almonds')))
  assert.deepEqual(menu.actual,nutrition.nutrients([['Cooked white rice',176]]))
})
test('each local photo region uses only Indian alternatives and can abstain on an empty crop',()=>{
  const scores=[[],[['other',.32],['idli',.21]],[['pizza',.35],['idli',.31],['sambar',.28],['curd',.2]]]
  assert.deepEqual(photo.regionOptions({scores},0),[])
  assert.deepEqual(photo.regionOptions({scores},1),['idli','sambar'])
  assert.deepEqual(photo.regionOptions({scores},2),[])
})
