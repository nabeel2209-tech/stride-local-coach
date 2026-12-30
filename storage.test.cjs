const {test}=require('node:test')
const assert=require('node:assert/strict')
const {open}=require('./storage.js')
const {migrate}=require('./coach.js')
const original='stride-v1',backup='stride-previous',main='stride-v2'
function legacy(){
  return {active:0,goals:[{name:'Sample hike',areas:['hiking'],days:2,weeks:2,minutes:30,start:'2026-03-01',logs:[],
    mealChoices:{'2026-03-03':{Breakfast:['test']}},
    intake:[{name:'Rice',items:[['rice',100]],date:'2026-03-03'}]}]}
}
const data=()=>migrate(legacy())
function setup(values={}){
  const rows=new Map(Object.entries(values))
  const db={
    getItem:k=>rows.get(k)??null,
    setItem(k,v){if(k===db.fail)throw Error('quota');rows.set(k,v)},
    removeItem(k){if(k===db.fail)throw Error('blocked');rows.delete(k)}
  }
  return {db,rows,tab:()=>open(()=>db)}
}
test('migration isolates workout logs, menu choices and nested ingredient amounts from repeat imports',()=>{
  const source=legacy(),copy=migrate(source)
  copy.goals[0].logs.push({minutes:30})
  copy.nutrition.mealChoices['2026-03-03'].Breakfast[0]='changed'
  copy.nutrition.intake[0].items[0][1]=200
  assert.deepEqual(source,legacy())
  assert.deepEqual(migrate(source),data())
})
test('blocked storage and corrupt records cannot be overwritten by temporary edits',()=>{
  const blocked=open(()=>{throw Error('denied')})
  assert.equal(blocked.status,'blocked')
  assert.equal(blocked.save(data()),false)
  assert.equal(blocked.erase(),false)
  for(const raw of ['{','null','{}',JSON.stringify({...data(),active:3}),JSON.stringify({...data(),nutrition:null}),
    JSON.stringify({...data(),goals:[null]}),JSON.stringify({...data(),schema:3})]){
    const {rows,tab}=setup({[main]:raw,[original]:JSON.stringify(legacy())})
    const store=tab()
    assert.equal(store.status,'unreadable')
    assert.equal(store.legacy,null)
    assert.equal(store.save(data()),false)
    assert.equal(rows.get(main),raw)
  }
})
test('readable current diary takes priority over damaged legacy data or backup',()=>{
  const {rows,tab}=setup({[main]:JSON.stringify(data()),[original]:'{',[backup]:'{'})
  const store=tab()
  assert.deepEqual(store.saved,data())
  assert.equal(store.previous(),null)
  assert.equal(store.legacy,null)
  assert.equal(store.save(store.saved),true)
  assert.equal(store.replace(data(),store.saved),false)
  assert.equal(rows.get(backup),'{')
})
test('failed replacement preserves the current diary and restores the previous undo snapshot',()=>{
  const old=data(),next=data()
  next.goals[0].name='Second'
  for(const fail of [main,backup]){
    const {db,rows,tab}=setup({[main]:JSON.stringify(next),[backup]:JSON.stringify(old)})
    const store=tab(),before=new Map(rows)
    db.fail=fail
    assert.equal(store.replace(old,next),false)
    assert.deepEqual(rows,before)
    db.fail=null
    assert.ok(store.replace(old,next))
    assert.deepEqual(store.previous(),next)
    assert.ok(store.replace(store.previous()))
    assert.deepEqual(tab().saved,next)
    assert.equal(rows.has(backup),false)
  }
})
test('quota retries and stale writes compare stored bytes even before a storage event arrives',()=>{
  const {db,tab}=setup({[main]:JSON.stringify(data())})
  const first=tab(),second=tab()
  db.fail=main
  assert.equal(first.save(first.saved),false)
  assert.equal(first.status,'unsaved')
  db.fail=null
  second.saved.nutrition.intake.push({name:'Sample'})
  assert.ok(second.save(second.saved))
  assert.equal(first.save(first.saved),false)
  assert.equal(first.status,'stale')
  assert.equal(first.replace(first.saved,data()),false)
  assert.equal(tab().saved.nutrition.intake.length,2)
  assert.ok(second.erase())
  assert.equal(first.changed(main),'reload')
  assert.equal(tab().saved,null)
})
test('erase is scoped and reports partial failure without replacing the current diary',()=>{
  const {db,rows,tab}=setup({other:'keep',[main]:JSON.stringify(data()),[backup]:'{',[original]:'{'})
  const store=tab()
  db.fail=backup
  assert.equal(store.erase(),false)
  assert.ok(rows.get(main))
  db.fail=null
  assert.ok(store.erase())
  assert.deepEqual(Object.fromEntries(rows),{other:'keep'})
})

test('unsupported focus IDs and malformed nested food records preserve the original bytes',()=>{
  for(const invalidate of [
    d=>d.goals[0].areas=['unsupported'],
    d=>d.nutrition.intake[0].items=[null],
    d=>d.nutrition.exclude={},
    d=>d.nutrition.mealPrefs={Breakfast:'text'}
  ]){
    const state=data()
    invalidate(state)
    const raw=JSON.stringify(state)
    const {rows,tab}=setup({[main]:raw})
    const store=tab()
    assert.equal(store.status,'unreadable')
    assert.equal(store.save(data()),false)
    assert.equal(rows.get(main),raw)
  }
})
