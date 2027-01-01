// Read only the versioned, synthetic evaluation fixtures. No network, Git or app state.
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../evaluation/'+name,import.meta.url),'utf8')
const load=name=>JSON.parse(read(name+'.json'))

export const repo='https://github.com/nabeel2209-tech/stride-local-coach'
export const release='v1.0.0'
export const commits=load('day7/commits')
const updates=Object.assign({},...[2,3,4,5,6,7].map(day=>load('day'+day+'/resolutions')))
export const tickets=[...load('issues'),...load('day6/issues')].map(row=>({...row,...updates[row.id]}))
export const open=tickets.filter(t=>t.state==='Open')

// The original bug register is a fixed, single-line CSV with quoted commas.
function parseRow(line){
  const fields=[]
  const cell=/(?:^|,)("(?:[^"]|"")*"|[^,"]*)(?=,|$)/g
  for(const [,value] of line.matchAll(cell)){
    fields.push(value.startsWith('"')?value.slice(1,-1).replaceAll('""','"'):value)
  }
  if(fields.length!==14)throw Error('Unexpected bug register format')
  const [id,stage,priority,req,state,title,repro,cause,fix,evidence,limits,commit,ui,record]=fields
  if(![commit,ui,record].every(s=>!s||s.startsWith(repo+'/')))throw Error('Unexpected register URL')
  return {id,stage,priority,req,state,title,repro,cause,fix,evidence,limits,commit,ui,record}
}
const register=read('day3/bug-register.csv').trim().split(/\r?\n/).slice(1).map(parseRow)
const related={S10:'5dce51f',S11:'db9b991',S12:'ae7d869',S13:'aa41e08',S14:'3bf7e0e'}
export const issues=[...tickets.map(t=>{
  const item=register.find(r=>r.id===t.id)
  const revision=commits.find(c=>related[t.id]&&c.hash.startsWith(related[t.id]))
  const extra=t.id==='S14'?{
    cause:'Both the keyword rule and later ranking could treat a sport reference as a request to train.',
    fix:'Pause before inference. Ask for a physical activity and reset the manual focus if the user edits the goal.'
  }:{}
  return {...item,...t,...extra,stage:'Day '+t.day,kind:t.day>=4&&t.id!=='S14'?'Milestone':'Defect',
    commit:item?.commit??repo+'/commit/'+revision.hash}
}),...register.filter(r=>r.id.startsWith('H')).map(r=>({...r,kind:'Historical'}))]

export const stages=[
  ['Architecture & evaluation','Establish a baseline','Three separate plans could reserve 90 minutes on a 45-minute day. The first replay also found 52 equipment mismatches across 2,160 sessions.',
    'Codex traced the selection rules, narrowed the cardio exception and separated pool jogging from ordinary runs. Both equipment and running checks passed on replay.','S02','Eligibility bug','3f5b627'],
  ['Adaptive coaching','Fit three goals into one day','Each goal owned a separate calendar and diary. A 475 kcal breakfast appeared in just one of three goal views.',
    'Codex built one coordinator and a migration path. The replay retained nine sessions and 270 minutes with no day over budget. Two sessions needed the optional extra week.','calendar','Scheduling decision','c9a8d14'],
  ['AI accuracy','Measure meal recognition','Household terms and regional dish names failed the parser. The photo pipeline missed sides on mixed plates.',
    'Codex replayed the parser and image ranking separately. Typed meals improved to 16 of 16. All 12 mixed plates still needed a correction, so users can inspect regions and edit portions.','photos','Photo evaluation','5579b83'],
  ['Product experience','Make setup usable on a phone','The original form exposed 24 controls at once. Short screens could hide the setup action.',
    'Codex reduced the first step to three fields, charted separate training histories and replayed five Chrome layouts. The layouts simulate phones. Physical devices still need testing.','S10','Browser checks','5dce51f'],
  ['Engineering quality','Protect the shared diary','A failed save could let a second submission count the same meal twice. Another tab could overwrite a newer diary.',
    'A separate Codex agent reproduced five defects. The implementing agent changed the save and recovery paths, then used Chrome to replay failures and reloads.','review','Review findings','c7a0f98'],
  ['Model selection','Compare models and effort','Four Codex configurations received the same two functions, a fixed prompt and one attempt each. In parallel experiments, Stride also compared three goal matching approaches.',
    'All four coding submissions passed the original 224 checks. A later boundary test found a difference in integer handling. It stayed outside the original score.','models','Trial results','ae7d869'],
  ['Release verification','Catch misleading goals','“Run a book club” triggered an exercise plan. The earlier matcher interpreted the word “run” as a physical activity.',
    'Codex added a clarification step, replayed 54 prompts, captured the offline demonstration and verified the tagged release. All 15 gains came from unrelated controls.','goals','Paired replay','3bf7e0e']
]

export const decisions=[
  ['intent','Interpret a goal','Goal text','Offline rules','Optional MiniLM','User confirms',
    'Offer instant matching on the device. For harder wording, the browser worker can rank candidates. The user can change the focus before saving.',
    'Running a book club used to select a running plan. A shared context check now asks for a physical focus before either path can rank exercises. The heuristic still misses unfamiliar language.',
    'engine.js','intent.test.mjs','S14','3bf7e0e'],
  ['calendar','Schedule a workout','Goal plans','Reserve actuals','Resolve conflicts','One calendar',
    'Keep progress separate for each goal. The coordinator reserves recorded time first and places future sessions around availability, recovery, event dates and priorities.',
    'Independent schedules overbooked the day. When the remaining sessions cannot fit, the planner can use an optional extra week for flexible goals or flag unresolved work.',
    'coach.js','coach.test.cjs','S04','c9a8d14'],
  ['meals','Adjust a meal','Text or photo','Review servings','Shared diary','Refit portions',
    'Use dish matches as suggestions. Only confirmed intake counts. A lunch swap locks the other recipes while the planner adjusts the remaining portions within the selected pantry.',
    'The same breakfast could disappear when switching goals. One dated diary now supplies every goal. Restricted ingredients can still prevent a close macro match.',
    'nutrition.js','meal-options.test.cjs','S05','c9a8d14'],
  ['storage','Save and recover','Edited diary','Check version','Local storage','Retry or reload',
    'Keep the current snapshot in this browser. Check for newer data before writing and keep an unsaved entry available to retry without resubmitting the meal.',
    'A newer tab can invalidate the old snapshot. The app offers a reload and protects unreadable records. Browser storage is readable by people sharing the profile. Multi-tab writes are not atomic.',
    'storage.js','storage.test.cjs','S11','c7a0f98']
]

export const review=[
  ['Duplicate diary entry','After a failed write, the active form could append breakfast twice.','Consume the form once. Retry the same in-memory snapshot and reload to check for one entry.',['meal-quota-retry']],
  ['Stale tab overwrite','A whole-state write in an older tab could erase a newer meal.','Check the last read snapshot, offer an explicit reload and handle erasure across tabs.',['newer-diary-wins','erase-and-stale-tab']],
  ['Inaccessible diary','Unreadable legacy JSON or denied storage could block startup.','Decode each key independently. Protect damaged records and label temporary sessions.',['blocked-storage','unreadable-storage','legacy-isolation']],
  ['Changed import source','Nested objects remained shared with the original import. Later edits changed the source.','Copy the imported records. The Node test changes a workout and a meal, then repeats the import.',[]],
  ['Discarded input retained','A closed form retained its fields. A discarded photo left its worker and object URL active.','Remove the discarded fields, cancel pending requests and release the worker and URL on navigation.',['abandoned-work']]
]
export const trials=load('day6/coding').runs
export const boundary=load('day6/boundary')
export const matchers=load('day6/summary')
export const benchmark=load('day7/benchmark')
export const privacy=[load('day5/baseline'),load('day5/privacy')]
export const goals=[load('day7/before'),load('day7/after')]
const prompts=[3,6,7].flatMap(d=>load('day'+d+'/goals'))
export const cases=prompts.map(([id,text,expected],i)=>{
  const [before,after]=goals.map(g=>g.rows[i])
  if([before,after].some(r=>r.id!==id||r.expected!==expected))throw Error('Mismatched replay '+id)
  const result=after.hybrid!==expected?'Missed':before.hybrid===expected?'Retained':'Improved'
  return {id,text,expected,before:before.hybrid,after:after.hybrid,clarify:after.coverage==='clarify',result}
})
const photos=load('day3/photo-test')
const meals=['before','after'].map(s=>load('day3/'+s).text.indian.positive)
export const metrics=[
  {id:'goals',title:'Goal matching',label:'Goal decisions',counts:goals.map(g=>g.summary.all.hybrid),total:goals[0].rows.length,
    scope:'Day 7 · Correct first decision across 54 prompts using the hybrid path.',
    note:'All 15 gains were unrelated requests caught before inference. Five fitness requests still missed. The 24 new prompts were visible during development. Independent validation remains open.',
    ticket:'S14',files:['day7/before','day7/after']},
  {id:'text',title:'Meal text',label:'Meal descriptions',counts:meals.map(m=>m.passed),total:meals[0].total,
    scope:'Day 3 · Indian descriptions with matching dishes and reference portions.',
    note:'Changes covered regional names, household measures and quantities. These regression examples check the parser. The default portions are estimates for homemade food.',
    ticket:'S07',files:['day3/before','day3/after']},
  {id:'photos',title:'Meal photos',label:'Exact photo matches',counts:['before','after'].map(s=>photos.all[s].exact),total:photos.all.after.meals,
    scope:'Day 3 · Meals with an exact match for the set of dish families. Four non-food controls are excluded.',
    note:'The ranking policy changed while the image model stayed fixed. All 12 mixed plates needed a correction. No measured serving weights were available.',
    ticket:'S09',files:['day3/photo-test']},
  {id:'privacy',title:'Privacy',label:'Privacy and recovery',counts:privacy.map(r=>r.runs.filter(t=>t.passed).length),total:privacy[0].runs.length,
    scope:'Day 5 · Identical Chrome scenarios with intercepted requests before and after the fixes.',
    note:'The tests simulate failed downloads and storage errors. They cannot establish how live providers process data. Day 7 added a twelfth scenario outside this comparison.',
    ticket:'S11',files:['day5/baseline','day5/privacy']}
]
