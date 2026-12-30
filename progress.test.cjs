const test=require('node:test')
const assert=require('node:assert/strict')
const {trend,diary}=require('./progress')
const log=(completed,minutes,metric='',area='running',unit='km')=>({completed,minutes,area,unit,metric,effort:'Moderate',title:area})
const goal={days:4,weeks:3,logs:[log('2026-12-31',30,'3'),log('2026-12-27',10,'0'),log('2026-12-26',12),log('2027-01-02',35,'7','cycling'),
  log('2027-01-02',15,2,'running','rounds'),log('2027-01-03',25),log(undefined,10)]}
test('7 days include both boundaries and backdated work, ignoring future dates and missing completions',()=>{
  const snapshot=structuredClone(goal)
  const t=trend(goal,'2027-01-02')
  assert.deepEqual(t.buckets.map(b=>b.minutes),[10,0,0,0,30,0,50])
  assert.deepEqual([t.minutes,t.activeDays,t.sessions,t.previous,t.totalMinutes,t.completed,t.planned],[90,3,4,12,102,5,12])
  assert.deepEqual(t.effort.map(e=>e.count),[0,4,0])
  assert.deepEqual(goal,snapshot)
})
test('4 weeks use disjoint 7-day periods across leap day and the year boundary',()=>{
  const logs=Array.from({length:28},(_,i)=>log(new Date(Date.UTC(2024,1,i+4)).toISOString().slice(0,10),i+1))
  const t=trend({...goal,logs},'2024-03-02',28)
  assert.deepEqual(t.buckets.map(r=>r.minutes),[28,77,126,175])
  assert.equal(t.activeDays,28)
  assert.equal(t.previous,null)
  assert.equal(trend(goal,'2027-01-02',28).minutes,102)
  assert.throws(()=>trend(goal,'2027-01-02',0))
})
test('performance preserves a deliberate zero, sorts dates, separates units and activities, and skips blanks',()=>{
  const t=trend(goal,'2027-01-02',28)
  assert.deepEqual(t.series.map(r=>r.values.map(v=>v.value)),[[0,3],[7],[2]])
  assert.equal(trend({...goal,logs:[]},'2027-01-02').series.length,0)
})
test('shared averages count each logged day once, omitting planned snacks and blank days',()=>{
  const entry={date:'2027-01-01',slot:'Lunch',manual:{kcal:250,protein:15,carbs:32,fat:7}}
  const intake=[entry,{...entry,slot:'Extra'},{...entry,date:'2027-01-02'},{...entry,planned:true},{...entry,date:'2027-01-03'}]
  assert.deepEqual(diary({intake},'2026-12-27','2027-01-02'),{days:2,average:{kcal:375,protein:23,carbs:48,fat:11}})
  assert.equal(diary({intake},'2026-12-27','2026-12-31').average,null)
})
