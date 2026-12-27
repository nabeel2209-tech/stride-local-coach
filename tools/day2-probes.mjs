// Evaluate today's counterexamples separately from the current release gates.
// Replace the input adapter with coordinator output once the shared calendar exists.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const defaultPath=new URL('../evaluation/baseline/verified.json',import.meta.url)
const snapshot=JSON.parse(readFileSync(process.argv[2]||defaultPath,'utf8'))
const {plannedMinutes,dailyBudget,loggedKcalVisible}=snapshot.quality.multiGoal
const totals=Object.values(plannedMinutes)
const checks={
  S04:()=>{
    assert.ok(totals.length>0&&totals.every(n=>Number.isFinite(n)&&n>=0&&n<=dailyBudget),
      'Expected each accepted date to fit '+dailyBudget+' minutes, got '+totals.join(', '))
    assert.equal(totals.reduce((a,b)=>a+b,0),270,'This reschedule-only fixture must retain all 270 minutes')
  },
  S05:()=>assert.deepEqual(loggedKcalVisible,[475,475,475],'One confirmed breakfast should appear once in each view')
}
for(const [id,run] of Object.entries(checks)){
  try{run();console.log(id,'PASS')}
  catch(error){console.error(id,'OPEN',error.message.split('\n')[0]);process.exitCode=1}
}
