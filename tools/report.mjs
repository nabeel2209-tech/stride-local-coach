// Materialize the versioned evaluation snapshots. The report works from file:// too.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {studyReport} from './study-report.mjs'
const file=name=>new URL('../evaluation/'+name,import.meta.url)
const load=name=>JSON.parse(readFileSync(file(name+'.json'),'utf8'))
const first=load('baseline/initial'),day=load('baseline/verified'),model=load('baseline/minilm-verified')
const latest=load('day2/verified'),updates={...load('day2/resolutions'),...load('day3/resolutions'),...load('day4/resolutions'),...load('day5/resolutions'),...load('day6/resolutions'),...load('day7/resolutions')}
const ci=load('day5/ci'),audit=load('day5/privacy'),baselineAudit=load('day5/baseline')
const regression=load('day5/browser').runs.filter(r=>r.version==='after')
const passed=run=>run.runs.filter(r=>r.passed).length
const scenarios={
  'hosted-private-flow':'Blocked AI downloads and manual fallback',
  'worker-completion':'Workers with simulated model output',
  'malformed-nested-record':'Malformed food record',
  'blocked-storage':'Storage permission denied',
  'unreadable-storage':'Unreadable JSON',
  'quota-retry':'Plan save fails',
  'meal-quota-retry':'Meal save fails',
  'legacy-isolation':'Damaged legacy copy',
  'newer-diary-wins':'Concurrent diary edits',
  'abandoned-work':'Discarded goal, meal and photo',
  'erase-and-stale-tab':'Erasure across tabs'
}
const browser=load('day4/browser'),journeys=browser.runs.filter(r=>r.version==='after')
const prior=load('day3/before'),current=load('day3/after'),photos=load('day3/photo-test'),sources=load('day3/photos')
const day3model=load('day3/minilm'),hold0=load('day3/hold-before'),hold1=load('day3/hold-after')
const pct=x=>(x*100).toFixed(1)+'%'
const shared=latest.quality.multiGoal,indian=latest.quality.indian
const issues=[...load('issues'),...load('day6/issues')].map(t=>({...t,...updates[t.id]})),goals=new Map(load('goals').map(([id,q])=>[id,q]))
const repo='https://github.com/nabeel2209-tech/stride-local-coach/blob/main/'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const count=v=>v.passed+'/'+v.total
const labels={guide:'Illustrated guides',apparatus:'Machine coverage',source:'Source fields',schedule:'Schedule dates',time:'Session minutes',evidence:'Reference IDs',exercise:'Level and exclusions',gear:'Equipment',adapt:'Hard effort response',landRun:'Land running',review:'Unknown food review',slots:'Daily meal slots',unique:'Distinct options',swap:'Swap and reload',pantry:'Diet and pantry',diary:'Diary arithmetic'}
const all=Object.keys(labels)
const score=s=>s+'/'+model.rows.length
const attempts=load('day6/coding').runs
const qualified=attempts.filter(r=>!r.compare.misses.length&&!r.schedule.misses.length)
const previous=load('day7/before').summary,release=load('day7/after').summary
const cards=[
  [qualified.length+'/'+attempts.length,'Codex submissions','Passed all 224 frozen checks'],
  [release.all.hybrid+'/'+release.all.n,'Goal decisions','Compared with '+release.all.offline+' offline'],
  [count(current.text.indian.positive),'Indian text cases','Exact dishes and portion defaults'],
  [count(day.gates.apparatus),'Machine guides','Cable and machine catalog entries']
]
const rows=(head,body,compact=false)=>'<div class="scroll"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body.map(row=>'<tr>'+row.map((v,i)=>'<td'+(compact?' data-label="'+esc(head[i])+'"':'')+'>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const bar=(n,total)=>'<progress max="'+total+'" value="'+n+'">'+n+'/'+total+'</progress> <b>'+n+'/'+total+'</b>'
const lanes=[
  ['Goal','Explicit or semantic match','Eligible catalog IDs','User confirms focus','Dated sessions'],
  ['Workout','Actual minutes and effort','History per goal','Shared time and recovery','Next session'],
  ['Food','Indian pantry and meal estimates','User reviews portions','One shared diary and budget','Remaining servings']
]
const sourceLink=link=>link.startsWith('../')?repo+link.slice(3):link
const metric=(key,label)=>[label,day.quality.gaps[key].medianPercent+'%',day.quality.gaps[key].p95Percent+'%',bar(day.quality.gaps[key].within10,day.gates.diary.total)]
const ms=model.rows.slice(1).map(r=>r.ms).sort((a,b)=>a-b)
const trouble=model.rows.filter(r=>r.hybrid!==r.expected)
const gateRows=all.map(key=>[labels[key],count(first.gates[key]),'<b>'+count(day.gates[key])+'</b>'])
const plates=load('vision/results'),freshImages=load('vision/fresh'),repeat=load('vision/recall')
function plateReport(){
  const report=plates.fresh
  const exact=m=>m.exact+'/'+m.meals
  const pair=(title,fn)=>[title,...['before','after'].map(fn)]
  const shown=list=>esc(list.join(', ')||'No suggestion')
  return `<section id="photos"><small>Indian meals / On-device CLIP</small>
  <h2>Can Stride identify the whole plate?</h2>
  <p>We compared automatic drafts on 16 new public photos. We recorded labels first, then froze the recognizer before scoring. No personal examples, edits or saved portions contributed. A plate only passes if every named dish is present and there are no extras.</p>
  ${rows(['New photos','Previous','Current'],[
    pair('Complete meals by dish family',k=>exact(report.all[k])),
    pair('Complete mixed plates',k=>exact(report.mixed[k])),
    pair('Exact names including variants',k=>exact(report.strict[k])),
    pair('Sambar and chutney found',k=>report.sides[k].tp+'/'+(report.sides[k].tp+report.sides[k].fn)),
    pair('Dish precision',k=>pct(report.all[k].precision)),
    pair('Dish recall',k=>pct(report.all[k].recall)),
    pair('Dish F1',k=>pct(report.all[k].f1)),
    pair('Correct idli or vada counts',k=>report.pieces[k].exact+'/'+report.pieces[k].groups),
    pair('Mean absolute error in pieces',k=>report.pieces[k].mae)
  ])}
  <p>Chutneys count together, as do dosa and dal variants. A wrong variant can change the nutrition estimate. There were still ${report.all.after.fp} extra guesses and ${report.all.after.fn} missed dishes. We have no weighed portions, so gram, calorie and macro accuracy are unknown.</p>
  <details><summary>See all new photos, predictions and piece counts</summary>
  ${rows(['Source','Labels','Previous','Current','Pieces · actual / previous / current'],report.predictions.map(r=>[
    '<a href="'+esc(freshImages.find(s=>s.id===r.id).page)+'">'+r.id+' ↗</a>',shown(r.expected),shown(r.before),shown(r.after),
    r.groups.map(g=>esc(g.name)+' '+[g.expected,g.before,g.after].join(' / ')).join('<br>')||'—'
  ]))}
  <p>Labels use file descriptions and visual inspection. The sample is small and breakfast-heavy. A missed piece dish counts as zero. Household amounts remain editable.</p></details>
  <div class="duo"><article><h3>Earlier photos used for development</h3>
  <p>Complete meals improved from ${exact(plates.regression.all.before)} to ${exact(plates.regression.all.after)}. Mixed plates improved from ${exact(plates.regression.mixed.before)} to ${exact(plates.regression.mixed.after)}. Both versions rejected all four non-food photos. These examples helped tune the rules.</p></article>
  <article><h3>Remembering a correction</h3><p>In a separate test, the app retrieved ${repeat.recovered} of ${repeat.examples} saved examples after cropping 3% off each edge. It matched ${repeat.otherMatches} of ${repeat.differentPairs} unrelated pairs. We tested copies of the same image. A new photo of the same food may behave differently.</p></article></div>
  <a href="vision/results.json">Predictions</a> · <a href="vision/fresh.json">Credits</a> · <a href="vision/recall.json">Correction test</a> · <a href="${repo}evaluation/vision/PROTOCOL.md">Scoring rules ↗</a></section>`
}
export function render(){
return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Stride · Coaching evaluation</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f5ee;color:#142d24;font:16px/1.52 system-ui,sans-serif}main,nav{width:min(1120px,92%);margin:auto}
a{color:inherit;text-underline-offset:4px}nav,.row,summary,aside{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
nav{padding:22px 0}nav a{font-size:14px;font-weight:650;text-decoration:none}nav a:hover{text-decoration:underline}nav strong{font-size:25px;letter-spacing:-1px}
nav strong:before{content:"";display:inline-block;background:#ff6b3d;transform:skew(-20deg);width:8px;height:20px;box-shadow:11px 0 #ff6b3d;margin-right:22px}
header{background:#12382c;color:#fff9e8;padding:clamp(20px,4vw,50px);border-radius:24px}h1,h2,h3,p{margin:0}h1,h2{line-height:1.06;letter-spacing:-.045em}
h1{font-size:clamp(36px,5vw,64px);margin:15px 0 20px;max-width:840px}header p{max-width:720px;color:#d7e7df}small{font-size:12px;letter-spacing:1.5px;text-transform:uppercase;font-weight:750}header small{color:#ffab82}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:30px}.grid div{border-top:1px solid #60877c;padding-top:14px}.grid b,.grid span{display:block}.grid b{font-size:clamp(25px,3vw,40px);letter-spacing:-1px;font-variant-numeric:tabular-nums}.grid span{font-size:13px;color:#c0d8ce;margin-top:5px}
section{margin:32px 0;border-top:1px solid #cdd5cb;padding:22px 0 0;scroll-margin:16px}h2{font-size:clamp(27px,3.3vw,38px);margin:8px 0 14px}h3{font-size:19px;line-height:1.25;margin-bottom:8px}p{max-width:78ch;color:#44594e;margin:8px 0 15px}article,aside,details{background:white;border:1px solid #dbe0d8;border-radius:16px;padding:20px;margin:12px 0;min-width:0}aside{background:#ffe6d6;border-color:#ffd1b8}aside p{margin:0;color:#392819}
.duo{display:grid;grid-template-columns:1fr 1fr;gap:14px}summary,select,button{cursor:pointer}summary{font-weight:700;justify-content:flex-start}summary:before{content:'+';color:#157055}details[open]>summary:before{content:'−'}summary::-webkit-details-marker{display:none}
.scroll{max-width:100%;overflow:auto}table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}th,td{padding:10px 6px;text-align:left;border-bottom:1px solid #e0e5df}th{font-size:12px;color:#54685c}tr:last-child td{border:0}progress{height:12px;accent-color:#1a7959;width:45%;vertical-align:middle}img{width:100%;height:auto;margin:8px 0}button,select{padding:10px 14px;border:1px solid #bacbc0;border-radius:10px;background:white;font:600 14px system-ui;color:inherit}
button[aria-pressed=true],.pill{background:#164b38;color:white}.pill{border-radius:18px;padding:4px 10px;font-size:12px}.open{background:#ffddc5;color:#732c10}.ticket summary{gap:8px}.ticket p{font-size:15px}.ticket a,article a,section>a{font-size:14px;font-weight:650}
.lane{display:grid;grid-template-columns:100px repeat(4,1fr);gap:20px;align-items:stretch;margin:12px 0}.lane span{position:relative;padding:14px;border-radius:12px;background:#e2eee6;font-weight:600;font-size:14px;display:flex;align-items:center}.lane span:first-child{color:white;background:#194839}.lane span:last-child{background:#ffddc5}.lane span+span:before{content:'→';position:absolute;left:-17px;color:#48675a}
footer{font-size:14px;margin:35px 0}a:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid #f37538;outline-offset:3px}
@media(max-width:780px){.grid{grid-template-columns:1fr 1fr}.duo{grid-template-columns:1fr;gap:0}.lane{display:flex;flex-direction:column;gap:16px;flex:1;min-width:0}.flows{display:flex;gap:6px}.lane span+span:before{content:'↓';top:-17px;left:45%}.lane span{font-size:12px;padding:8px;overflow-wrap:anywhere;flex:1}.lane span:first-child{flex:none}article,details,aside{padding:14px}nav .row{gap:10px}td,th{font-size:12px}progress{display:none}.grid span{font-size:12px}}
@media print{header{background:white;color:#142d24}header p,header small,.grid span{color:inherit}.ticket,article{break-inside:avoid}button,nav{display:none}}
.gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:16px auto 0;max-width:900px}
.gallery figure{margin:0}.gallery img{border-radius:12px;border:1px solid #dbe0d8}.gallery figcaption{font-weight:600;font-size:14px}
@media(max-width:630px){.gallery{grid-template-columns:1fr;max-width:330px}}
#goal-cases table{min-width:810px}#goal-cases td:first-child{min-width:200px}#goal-cases .hit{color:#135d42;font-weight:650}#goal-cases .miss{color:#993815}
#goal-cases .row{margin-top:18px}#day6 article{overflow-wrap:break-word}#day6 article table{min-width:390px;margin-bottom:16px}
#day6 h3{margin-top:12px}#day6 .scroll{border-radius:10px}#day6>.scroll{background:white;padding:0 10px}
@media(max-width:1150px){#day6 .duo{grid-template-columns:1fr;gap:0}}
@media(max-width:740px){
  #day6 article,#day6 details{padding:16px}
  #day6 table,#day6 article table,#day6 tbody{display:block;min-width:0}
  #day6 thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  #day6 tr:not([hidden]){display:block;padding:10px 0;border-bottom:1px solid #dbe0d8}
  #day6 tr:last-child{border:0}
  #day6 td{display:flex;justify-content:space-between;align-items:baseline;gap:10px;text-align:right;padding:3px 0;border:0;line-height:1.4}
  #day6 td:first-child{display:block;text-align:left;font-weight:750;font-size:16px;margin-bottom:4px}
  #day6 td[data-label]:not(:first-child):before{content:attr(data-label);text-align:left;color:#44594e;font-size:13px;font-weight:400}
  #day6 select{max-width:100%}
}
</style></head><body><nav><strong>Stride</strong><div class="row"><a href="#photos">Meal photos</a><a href="#day7">Release</a><a href="#day6">Model trials</a><a href="#day5">Quality</a><a href="#system">Architecture</a><a href="#day4">Experience</a><a href="#day3">Evaluation</a><a href="#issues">Issues</a><a href="../index.html">Open app ↗</a></div></nav>
<main><header><small>Days 1–7 • Engineering report</small>
<h1>What the coach gets right.<br>Where it needs work.</h1>
<p>We tested ${day.counts.plans} training plans, ${day.counts.sessions.toLocaleString('en-US')} sessions and 21 days of meals. Explore four Codex trials, compare goal predictions and inspect the failures that shaped the release.</p>
<div class="grid">${cards.map(([v,l,s])=>'<div><b>'+v+'</b>'+l+'<span>'+s+'</span></div>').join('')}</div></header>
<aside><p><b>New Indian meal test</b> · Stride found ${plates.fresh.sides.after.tp} of 15 named sides. Only ${plates.fresh.all.after.exact} of 16 plates matched fully by dish family.</p><a href="#photos">See the results ↓</a></aside>
${plateReport()}
<section id="day7"><small>Day 7 / Release</small><h2>Should “run a book club” start a workout?</h2>
<p>The old matcher read “run” and picked a sport. Stride now checks for non-training contexts before matching. It asks you to reword the goal or choose a physical focus. <a href="../demo/index.html">Watch the walkthrough ↗</a></p>
<div class="duo"><article><h3>Same 54 prompts, same MiniLM worker</h3>
<p>Before · ${bar(previous.all.hybrid,previous.all.n)}</p><p>After · ${bar(release.all.hybrid,release.all.n)}</p>
<p>The offline path went from ${previous.all.offline} to ${release.all.offline} correct. Both paths avoided a sport assignment on all ${release.U.n} unrelated prompts. The app intercepted 15 before inference.</p></article>
<article><h3>What still goes wrong?</h3><p>Five training prompts still miss their intended focus. Rowing, grip and cycling fell back to general. Mobility became legs and hiking became strength.</p>
<p>We added 24 author-written examples to the previous 30. These are regression checks. Independent validation remains open.</p>
<a href="day7/before.json">Before</a> · <a href="day7/after.json">After</a> · <a href="day7/goals.json">New prompts</a> · <a href="${repo}docs/DAY7.md">Release guide ↗</a></article></div></section>
${studyReport({rows,repo,esc})}
<section id="day5"><small>Day 5 / Engineering quality</small><h2>Can the diary survive a failed save?</h2>
<p>A failed meal save could leave the same form ready to submit again. A second attempt could count breakfast twice. Stride now keeps the entry in memory and lets you retry the save once without re-entering it.</p>
<div class="duo"><article><h3>Chrome privacy and recovery tests</h3>
<p>Previous release · ${baselineAudit.commit.slice(0,7)}<br>${bar(passed(baselineAudit),baselineAudit.runs.length)}</p>
<p>After fixes · ${audit.commit.slice(0,7)}<br>${bar(passed(audit),audit.runs.length)}</p>
<a href="day5/baseline.json">Previous results</a> · <a href="day5/privacy.json">Replay results</a></article>
<article><h3>Release checks</h3>
<p><b>${ci.jobs.filter(j=>j.conclusion==='success').length} CI jobs passed</b> across Node 22 and 24, static review, dependency audit and two browser suites.</p>
<p>The full journey covered ${regression.length} layouts and ${regression.reduce((sum,r)=>sum+Object.keys(r.screens).length,0)} page and dialog width checks.</p>
<a href="${ci.run}">Inspect the recorded run ↗</a> · <a href="day5/browser.json">Browser measurements</a></article></div>
<details><summary>Inspect the same ${audit.runs.length} scenarios on both releases</summary>
${rows(['Scenario','Previous','Replay','Unexpected requests on replay'],audit.runs.map(r=>{
  const before=baselineAudit.runs.find(b=>b.test===r.test)
  return [esc(scenarios[r.test]),before.passed?'Pass':'Fail',r.passed?'Pass':'Fail',r.unexpected]
}))}</details>
<p>The browser intercepted requests, blocked three runtime downloads and tested worker completion with simulated output. The controlled replay checks what Stride requests. It cannot establish how live third-party code handles data.</p>
<a href="${repo}docs/REVIEW.md">Independent AI review ↗</a> · <a href="${repo}docs/PRIVACY.md">Privacy audit ↗</a> · <a href="${repo}docs/DAY5.md">Verification guide ↗</a></section>
<section id="day4"><small>Day 4 / Product experience</small><h2>From a first goal to a logged week</h2>
<p>The old setup presented training and diet together. The new first step asks for a goal, experience and equipment. Users can review the schedule before saving and choose how to match a goal.</p>
${rows(['Chrome viewport','Initial fields','Navigation targets ≥ 44 × 44 px','Screens without horizontal overflow','Full journey'],journeys.map(r=>{
  const before=browser.runs.find(b=>b.version==='before'&&b.width===r.width)
  const overflow=Object.values(r.screens)
  return [r.width+' × '+r.height,before.setup.fields+' → '+r.setup.fields,before.home.targets+'/5 → '+r.home.targets+'/5',overflow.filter(n=>n===0).length+'/'+overflow.length,esc(r.journey)]
}))}
<p>These measurements cover open controls, five navigation buttons and the width of the page or active dialog. Tests ran in desktop Chrome with simulated viewports. A usability study and physical device checks remain open.</p>
<details open><summary>Compare setup and inspect logged progress</summary>
<div class="gallery">${[['before-390-setup','Before · long form'],['after-390-setup','After · guided setup'],['after-390-training','After · selected day']].map(([id,label])=>`<figure><figcaption>${label}</figcaption><a href="../evidence/day4/${id}.png"><img loading="lazy" width="390" height="844" src="../evidence/day4/${id}.png" alt="${label} on a phone layout"></a></figure>`).join('')}</div></details>
<p>Four example workouts added up to 120 minutes. A second goal showed zero. Switching back restored 120 and undoing the most recent 40-minute entry left 80. Both goals used the same food diary.</p>
<a href="${repo}docs/DAY4.md">Read the walkthrough ↗</a> · <a href="day4/browser.json">Browser measurements</a> · <a href="${repo}tools/experience.mjs">Replay script ↗</a></section>
<section id="day3"><small>Day 3 / Recognition and recommendations</small><h2>What changed on real meal photos?</h2>
<p>We reserved 19 meal photos and four non-food controls for testing. A separate set of 20 photos provided reference examples. We counted named dishes and grouped similar variants such as dosa and masala dosa.</p>
${rows(['Held-out photos','Before','After'],[
 ['Dish precision',pct(photos.all.before.precision),pct(photos.all.after.precision)],
 ['Dish recall',pct(photos.all.before.recall),pct(photos.all.after.recall)],
 ['Meals needing a correction',pct(photos.all.before.correctionRate),pct(photos.all.after.correctionRate)],
 ['Exact meals',photos.all.before.exact+'/19',photos.all.after.exact+'/19'],
 ['Mixed plate recall',pct(photos.mixed.before.recall),pct(photos.mixed.after.recall)],
 ['Non-food controls rejected',photos.all.before.rejected+'/4',photos.all.after.rejected+'/4']
])}
<p>With exact dish names, precision was ${pct(photos.strict.after.precision)} and recall was ${pct(photos.strict.after.recall)}. We had no weighed photo portions. The Day 3 version started with typical or previously corrected servings. People can check individual regions and edit grams before logging.</p>
<details><summary>Inspect the 23 predictions and credited originals</summary>
${rows(['Case','Named dishes','Before','After'],photos.predictions.map(r=>{
 const source=sources.find(s=>s.id===r.id)
 return ['<a href="'+esc(source.page)+'">'+r.id+' ↗</a>',esc(r.expected.join(', ')||'Non-food'),esc(r.before.join(', ')||'None'),esc(r.after.join(', ')||'None')]
}))}
<p>Labels come from file descriptions and titles. Some visible sides may have gone unnamed. <a href="day3/photos.json">Photo sources and licensing</a></p></details>
<div class="duo"><article><h3>Meal descriptions</h3>
${rows(['Indian text','Before','After'],[
 ['Dish and portion',count(prior.text.indian.positive),count(current.text.indian.positive)],
 ['Review controls',count(prior.text.indian.controls),count(current.text.indian.controls)],
 ['Macro cases parsed',prior.portions.evaluated+'/8',current.portions.evaluated+'/8']
])}
<p>These are regression cases. The eight arithmetic checks use the same nutrient records as the app. They cannot establish the true calories in a home recipe.</p></article>
<article><h3>Workout focus</h3>
${rows(['Hybrid matcher','Before','After'],[
 ['Original cases',score(model.summary.all.hybrid),score(day3model.summary.all.hybrid)],
 ['Separate cases',hold0.summary.all.hybrid+'/18',hold1.summary.all.hybrid+'/18']
])}
<p>Three new prompts still missed. The 42 offline plans all fit the time limit, cited a reference and reduced a later session after a hard log. These checks cannot establish training outcomes.</p></article></div>
<article><h3>Remaining nutrition gaps</h3><p>Mean absolute percentage error per target over seven dates per diet. Each cell compares the shared planner before and after the update.</p>
${rows(['Diet','Calories','Protein','Carbs','Fat'],current.nutrition.map((r,i)=>[r.diet,...['kcal','protein','carbs','fat'].map(k=>prior.nutrition[i].meanAbsolutePercent[k]+'% → '+r.meanAbsolutePercent[k]+'%')]))}
<p>The nine-item vegan shopping list allowed almonds but no oil. Measured toppings improved the fit. Carbs and fat still missed the 10% comparison band on all seven dates. Meals stayed within the selected pantry.</p></article>
<a href="${repo}docs/DAY3.md">Methods and limits ↗</a> · <a href="day3/photo-test.json">Photo results</a> · <a href="day3/after.json">Planner results</a> · <a href="day3/hold-after.json">Goal results</a>
</section>
<section id="day2"><small>Day 2 / Adaptive coaching</small><h2>Three goals, 45 minutes a day</h2>
<p>Each goal requested 30 minutes on Monday, Wednesday and Friday. The coordinator tried whole sessions first. Two sessions moved into the optional extra week.</p>
${rows(['Synthetic case','Day 1','Day 2'],[
 ['Minutes on busiest date',Math.max(...Object.values(day.quality.multiGoal.plannedMinutes)),Math.max(...Object.values(shared.plannedMinutes))],
 ['Dates over 45 minutes',day.quality.multiGoal.overBudgetDates,shared.overBudgetDates],
 ['Total scheduled minutes',Object.values(day.quality.multiGoal.plannedMinutes).reduce((a,b)=>a+b),Object.values(shared.plannedMinutes).reduce((a,b)=>a+b)],
 ['Breakfast kcal by goal',day.quality.multiGoal.loggedKcalVisible.join(' / '),shared.loggedKcalVisible.join(' / ')]
])}
<div class="duo"><article><h3>${shared.sessions} sessions · ${shared.pending} unresolved</h3><p>The planner protects actual logs and event deadlines. Sessions that cannot fit stay visible. Recovery rules use broad activity categories.</p>
<details><summary>Inspect each training date</summary>${rows(['Date','Used / limit (min)'],Object.entries(shared.plannedMinutes).sort().map(([date,n])=>[date,n+' / '+shared.dailyBudget]))}</details></article>
<article><h3>${indian.ingredients} Indian pantry entries</h3><p>All three views showed ${shared.remainingKcal[0].toLocaleString('en-US')} kcal remaining. In a separate ${indian.days}-day test, ${indian.withChoice} of ${indian.slots} meals had at least two alternatives. ${count(latest.gates.indianSwap)} swaps respected the pantry, preserved other recipes and reproduced the preview totals.</p></article></div>
<a href="day2/verified.json">Day 2 JSON · ${latest.commit.slice(0,7)}</a> · <a href="${repo}docs/DAY2.md">Scheduling rules and migration tests ↗</a></section>
<section id="system"><small>01 / Current architecture</small><h2>How a decision reaches the user</h2>
<p>The browser runs the hosted planner. Models help match goals, foods and exercises. The application enforces eligibility and computes portions from recorded quantities.</p>
<div class="flows">${lanes.map(lane=>'<div class="lane">'+lane.map(v=>'<span>'+v+'</span>').join('')+'</div>').join('')}</div>
<details><summary>Where the models and personal data live</summary><p>MiniLM ranks text candidates and CLIP estimates meal labels in browser workers. The browser downloads their assets. A local file copy can use offline rules. A separate loopback server supports optional Qwen inference. Goal histories and food entries stay in this browser’s storage. A privacy and network review remains open.</p></details>
<a href="${repo}docs/ARCHITECTURE.md">See three architecture diagrams ↗</a> · <a href="${repo}docs/REQUIREMENTS.md">Review the 14 requirements ↗</a></section>
<section id="quality"><small>02 / Day 1 paired comparison</small><h2>Five more goals matched with MiniLM</h2>
<p>Each method received the same 24 fictional inputs. The hybrid path keeps explicit matches and uses the model for uncertain goals. These are development examples, with four general fallbacks included in both totals.</p>
<article>${rows(['Input group','Offline rules','Rules + MiniLM'],Object.entries(model.summary).map(([k,s])=>[{D:'Direct',P:'Indirect',U:'General fallback',all:'All prompts'}[k],bar(s.offline,s.n),bar(s.hybrid,s.n)]))}</article>
<article><div class="row"><h3>Inspect the predictions</h3><button id="misses" aria-pressed="true">Show misses only</button></div>
<div id="predictions">${rows(['Input','Expected','Offline','Hybrid'],model.rows.map(r=>[r.id+' · '+esc(goals.get(r.id)),esc(r.expected),esc(r.offline),esc(r.hybrid)]))}</div>
<p>The model ranked legs first for D08. The explicit match overrode it with strength. For P10, cycling scored 0.3655, below the 0.38 threshold. These errors call for different fixes.</p></article>
<details><summary>Worker timing and evaluation limits</summary><p>The verified run took ${(model.rows[0].ms/1000).toFixed(2)} seconds for the first prompt and a median of ${ms[Math.floor(ms.length/2)]} ms for the remaining prompts. The Node bridge reused a single worker. The app starts a worker per request, so these times do not measure a real phone experience. All results are from the pinned MiniLM runtime. This comparison does not measure image accuracy.</p></details>
<div class="duo"><article><h3>Meal recognition and variety</h3><p>${count(day.quality.text)} meal descriptions matched every expected dish and portion. M13–M16 missed a glass of milk, medu vadas, appams and rasam. Four additional unknown inputs were flagged for review.</p><p>${day.quality.choiceCoverage.withChoice}/${day.quality.choiceCoverage.checked} slots had two or more alternatives. All ${day.gates.swap.total} saved choices reproduced the preview.</p>
${rows(['Distinct dishes','AM','Lunch','Dinner','Snack'],day.quality.menus.map(m=>[m.diet,m.unique.Breakfast,m.unique.Lunch,m.unique.Dinner,m.unique.Snack]))}</article>
<article><h3>How close were the menus?</h3><p>Absolute percentage gap from each daily target. The 10% band is for comparison only.</p>
${rows(['Target','Median','p95','Within 10%'],[metric('kcal','Energy'),metric('protein','Protein'),metric('carbs','Carbs'),metric('fat','Fat')])}
<p>All four calorie misses came from the nine-item vegan pantry. The largest fat gap was 67.53%. Ingredient restrictions remained in force.</p></article></div></section>
<section><small>03 / Repaired defects</small><h2>From a missing machine to a moving guide</h2>
<article><img src="../evidence/machines.gif" alt="Animated arm curl lever, low cable rope and leg extension roller"><p>Both curl guides previously showed the body alone. All 149 machine and cable entries now include the apparatus. Contact tests sample both curls at 65 points per loop. The drawings illustrate motion and do not assess form.</p></article>
<div class="duo"><article><h3>Selection regressions</h3>${rows(['Check','Initial','Replay'],['gear','landRun'].map(k=>[labels[k],count(first.gates[k]),count(day.gates[k])]))}<p>Restricted the sport exception to main drills and separated ordinary running from pool jogging. Some cases overlap.</p></article>
<article><h3>Local planning time</h3>${rows(['40 warm runs','Median','p95'],Object.entries(day.latency).map(([k,v])=>[k,v.medianMs+' ms',v.p95Ms+' ms']))}<p>Node CPU-side calls exclude browser rendering and inference.</p></article></div>
<details><summary>Inspect all ${all.length} checks</summary>${rows(['Check','Initial','Replay'],gateRows)}<p>The first and second columns here already include the machine update. The earlier guide comparison uses d852e6f.</p></details></section>
<section id="issues"><small>04 / Issue tracker</small><h2>What needs to change next</h2>
<p>The <a href="${repo}docs/BUGS.md">bug register</a> traces S01–S09 and seven earlier findings to their causes, commits and tests. <a href="day3/bug-register.csv" download>Download the CSV</a></p>
<div class="row"><label>Show <select id="filter"><option value="all">All issues</option><option>Open</option><option>Verified</option><option value="P0">P0 issues</option></select></label><span role="status" id="total"></span></div>
${[...issues].sort((a,b)=>a.state.localeCompare(b.state)).map(t=>`<details class="ticket" id="${t.id}" data-state="${t.state}" data-priority="${t.priority}"><summary><span class="pill ${t.state==='Open'?'open':''}">${t.state} · ${t.priority}</span> ${t.id} · ${esc(t.title)}</summary>
<p><b>Day ${t.day} · ${t.req}</b> · ${esc(t.evidence)}</p><p><b>Reproduce</b> · ${esc(t.repro)}</p><p><b>Acceptance</b> · ${esc(t.accept)}</p><a href="${sourceLink(t.link)}">Inspect evidence ↗</a></details>`).join('')}</section>
<footer><p>Day 1 snapshot · ${day.commit.slice(0,7)} · ${day.node} · ${day.platform} ${day.arch}. Plans and diary examples are fictional. The photo evaluation uses public images. This evaluation cannot establish medical suitability or training outcomes.</p>
<a href="${repo}evaluation/README.md">Run it yourself</a> · <a href="baseline/initial.json">Initial JSON</a> · <a href="baseline/verified.json">Replay JSON</a> · <a href="baseline/minilm-verified.json">MiniLM results</a> · <a href="${repo}EVIDENCE.md">Codex evidence</a></footer></main>
<script>
const misses=document.getElementById('misses'),correct=${JSON.stringify(model.rows.map(r=>!trouble.includes(r)))}
function showPredictions(){
  document.querySelectorAll('#predictions tbody tr').forEach((r,i)=>r.hidden=correct[i]&&misses.getAttribute('aria-pressed')==='true')
}
misses.onclick=()=>{misses.setAttribute('aria-pressed',misses.getAttribute('aria-pressed')!=='true');showPredictions()}
showPredictions()
const caseFilter=document.getElementById('case-filter')
function selectCases(){
  let count=0
  for(const row of document.querySelectorAll('[data-case]')){
    row.hidden=caseFilter.value!=='all'&&row.dataset[caseFilter.value]!=='true'
    if(!row.hidden)count++
  }
  document.getElementById('case-total').textContent=count+' prompts'
}
caseFilter.onchange=selectCases
selectCases()
const filter=document.getElementById('filter')
function selectTickets(){
  let count=0
  document.querySelectorAll('.ticket').forEach(t=>{
    t.hidden=![t.dataset.state,t.dataset.priority,'all'].includes(filter.value)
    if(!t.hidden)count++
  })
  document.getElementById('total').textContent=count+' issues shown'
}
filter.onchange=selectTickets
selectTickets()
function findTicket(){
  const t=document.getElementById(location.hash.slice(1))
  if(t?.classList.contains('ticket')){filter.value='all';selectTickets();t.open=true;t.scrollIntoView()}
}
window.addEventListener('hashchange',findTicket)
findTicket()
</script></body></html>\n`
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))writeFileSync(file('index.html'),render())
