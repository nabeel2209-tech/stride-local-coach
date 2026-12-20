const test=require('node:test')
const assert=require('node:assert/strict')
const n=require('./nutrition')
const {foods}=require('./knowledge')
const goal={india:true,diet:'vegetarian',areas:['shoulders']}
const label=id=>n.byId.get(id).label
test('breakfast rotation, measured recipes and total macros cover all ten days',()=>{
  const names=new Set()
  for(let i=0;i<10;i++){
    const menu=n.day(goal,null,i)
    names.add(menu.meals[0])
    for(const dish of menu.dishes){
      assert.ok(dish.steps.length && dish.portion && dish.name)
      for(const [key,value] of Object.entries(n.nutrients(dish.items)))assert.equal(dish[key],value)
    }
    assert.deepEqual(menu.total,n.nutrients(menu.dishes.flatMap(d=>d.items)))
  }
  assert.equal(names.size,10)
  assert.match([...names].join(' '),/Idli.*dosa.*upma.*Pesarattu/)
})
test('strict dosa uses only selected dry ingredients and recalculates portions',()=>{
  const profile={...goal,aiBreakfast:'Plain dosa',onlyAvailable:true,prefer:[label(169756),label(174259)]}
  const first=n.day(profile).dishes[0]
  assert.equal(first.name,'Plain dosa')
  assert.deepEqual(first.items,[[label(169756),60],[label(174259),20]])
  assert.equal(first.kcal,287)
  assert.equal(first.portion,'2 medium dosas')
  const larger=n.day({...profile,portion:1.3}).dishes[0]
  assert.ok(larger.kcal>first.kcal)
  assert.equal(larger.portion,'2.6 medium dosas')
  assert.equal(n.day({...profile,exclude:[label(174259)]}).dishes.length,0)
})
test('selected cooked rice, roti and dal work without hidden condiments or dry batter',()=>{
  const profile={...goal,onlyAvailable:true,prefer:['Cooked white rice',label(171844),'Cooked lentils']}
  const dishes=n.day(profile).dishes
  assert.match(dishes[1].portion,/katoris Chawal/)
  assert.match(dishes[2].portion,/2 rotis/)
  for(const d of dishes)assert.ok(d.items.every(([key])=>profile.prefer.includes(key)))
})
test('swaps affect only one date and leave a weighed snack untouched',()=>{
  const date='2026-12-10'
  const profile={...goal,recipeSwaps:{[date]:1},intake:[{date,planned:true,fdc:foods.Banana.fdc,grams:123}]}
  const changed=n.day(profile,null,0,date)
  assert.match(changed.meals[0],/pongal/)
  assert.deepEqual(changed.dishes[3].items,[['Banana',123]])
  assert.match(n.day(profile,null,0,'2026-12-11').meals[0],/Idli/)
})
test('vegan recipes and excluded ingredients remain filtered across rotation',()=>{
  const profile={...goal,diet:'vegan',exclude:[label(170169),label(173806),label(170000)]}
  for(let i=0;i<12;i++){
    const menu=n.day(profile,null,i)
    assert.doesNotMatch(menu.meals.join(' '),/chutney|thayir|uttapam/i)
    assert.ok(menu.dishes.flatMap(d=>d.items).every(([key])=>n.allowed(n.byId.get(foods[key].fdc),profile)))
  }
})
