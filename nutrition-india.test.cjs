const test=require('node:test')
const assert=require('node:assert/strict')
const n=require('./nutrition')
const {foods}=require('./knowledge')
const goal={areas:['strength'],diet:'vegetarian',india:true,adult:true,weight:65}
const items=m=>m.dishes.flatMap(d=>d.items)
test('Indian staples rotate for a month and preserve dietary restrictions',()=>{
  for(const diet of ['mixed','vegetarian','vegan']){
    const profile={...goal,diet,exclude:['Almonds','Avocado','Cooked kidney beans'],aiFoods:[foods.Avocado.fdc]}
    for(let i=0;i<30;i++){
      const m=n.day(profile,null,i)
      assert.equal(m.dishes.length,4)
      assert.deepEqual(m.total,n.nutrients(items(m)))
      for(const [label,g] of items(m)){
        const e=n.byId.get(foods[label].fdc)
        assert.ok(g>0 && n.india.has(e.food.fdc) && n.allowed(e,profile))
      }
    }
  }
})
test('rice, dal and cucumber still make meals without any breakfast, side, oil or fruit choices',()=>{
  const prefer=['Cooked white rice','Cooked lentils','Cucumber']
  const menu=n.day({...goal,onlyAvailable:true,prefer})
  assert.equal(menu.dishes.length,3)
  assert.match(menu.meals[1],/Masoor dal.*Chawal/)
  assert.match(menu.note,/Partial menu/)
  assert.deepEqual(new Set(items(menu).map(x=>x[0])),new Set(prefer))
  assert.deepEqual(menu.total,n.nutrients(items(menu)))
})
test('existing exclusions eliminating all fats preserve lunch and dinner',()=>{
  const exclude=n.index.filter(e=>e.tags.includes('fat')).map(e=>e.label)
  const m=n.day({...goal,india:false,exclude})
  assert.equal(m.dishes.length,4)
  assert.match(m.note,/cooking oil/)
  assert.ok(items(m).every(([label])=>!exclude.includes(label)))
})
test('only roti and fruit, conflicts, and fully excluded menus are handled',()=>{
  const roti=n.byId.get(171844).label
  const profile={...goal,onlyAvailable:true,prefer:[roti,'Banana','Boiled egg','Almonds'],exclude:['Almonds']}
  const m=n.day(profile)
  assert.match(m.note,/protein \(dal/)
  assert.ok(items(m).every(([label])=>[roti,'Banana'].includes(label)))
  const empty=n.day({...profile,prefer:[]})
  assert.equal(empty.dishes.length,0)
  assert.match(empty.note,/Foods I can buy/)
})
