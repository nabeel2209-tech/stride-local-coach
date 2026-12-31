// The generated report is usable offline. Include all comparisons even without JS.
import {readFileSync} from 'node:fs'
import {study} from './model-study.mjs'

const load=name=>JSON.parse(readFileSync(new URL('../evaluation/'+name+'.json',import.meta.url)))
const pipelines=[
  ['offline','Offline focus'],
  ['minilm','MiniLM hybrid'],
  ['qwen-default','Qwen · original runner'],
  ['qwen-cpu','Qwen · CPU replay']
]
const time=ms=>ms===null?'—':ms<1?'&lt;1 ms':ms>=1000?(ms/1000).toFixed(1)+' s':ms+' ms'
export function studyReport({rows,repo,esc}){
  const coding=load('day6/coding')
  const trials=study()
  const prompts=[...load('day3/goals'),...load('day6/goals')]
  const comparison=rows(['Coding model','Requested effort','Summary','Schedule','Source'],coding.runs.map(run=>[
    esc(run.model),run.effort,run.compare.passed+'/'+run.compare.total,run.schedule.passed+'/'+run.schedule.total,
    '<a href="'+repo+'evaluation/day6/trials/'+run.model+'-'+run.effort+'.mjs">Module ↗</a>'
  ]),true)
  const runtime=rows(['App path','Correct','Failures','False specializations','First call','Warm p95'],
    pipelines.map(([name,label])=>{
      const s=trials[name].summary
      return [label,s.correct+'/'+s.total,s.failed,s.failed===s.total?'No predictions':s.falseSpecializations+'/'+s.controls,time(s.firstMs),time(s.warmP95)]
    }),true)
  const label=value=>value===null?'Unavailable':esc(value)
  const columns=['Offline','MiniLM raw','Browser','Qwen raw','Local']
  const cases=prompts.map(([id,text,expected],i)=>{
    const found=pipelines.map(([name])=>trials[name].rows[i])
    const browser=found[1]
    const gained=browser.pick===expected&&browser.offline!==expected
    return '<tr data-case="'+id+'" data-missed="'+(browser.pick!==expected)+'" data-gained="'+gained+'" data-control="'+(expected==='general')+'">'+
      '<td><b>'+id+'</b> · '+esc(text)+'</td><td data-label="Expected">'+esc(expected)+'</td>'+
      [found[0].pick,browser.rawTop,browser.pick,found[3].rawTop,found[3].pick].map((value,j)=>
        '<td data-label="'+columns[j]+'" class="'+(value===expected?'hit':'miss')+'">'+label(value)+(value===expected?' ✓':'')+'</td>').join('')+'</tr>'
  }).join('')
  return `<section id="day6"><small>Day 6 / Model selection</small>
  <h2>Did higher effort improve the code?</h2>
  <p>Four independent submissions solved the same two problems. The grader checked each against 24 fixed examples and 200 seeded cases. Every submission passed. No coding model won this comparison.</p>
  <div class="duo"><article><h3>One attempt per setting</h3>${comparison}
  <a href="day6/coding.json">Frozen scores</a> · <a href="day6/effort.json">Effort record</a> · <a href="${repo}evaluation/day6/protocol.md">Protocol ↗</a></article>
  <article><h3>What the tie missed</h3>
  <p>Both high-effort versions used exact integer sums. In a later test with unusually large priorities, both low-effort versions rounded different totals into a tie.</p>
  <p>This exploratory case is separate from the 224 checks. One answer per setting cannot establish a general advantage. Usage and price per trial were unavailable.</p>
  <a href="day6/boundary.json">See the extra test</a> · <a href="${repo}docs/CASES.md">Five case studies ↗</a></article></div>
  <h3>Which goal matcher should Stride use?</h3>
  <p>Keep instant offline suggestions and offer MiniLM for difficult wording. It recovered three more goals, all paraphrases. Both paths assigned workouts to three unrelated activities. Review the focus before creating a plan.</p>
  ${runtime}
  <p>30 fictional goals included eight unrelated or unclear requests. The local runner could not initialize Metal. The CPU replay gained two cases over MiniLM and lost one. On U61 and U63 the local model first chose general, but Stride overrode it. Failed requests count as misses. Timings exclude the first call from the warm distribution. Offline timing covers only focus selection. AI timings include candidate ranking.</p>
  <details id="goal-cases"><summary>Explore all 30 predictions</summary>
  <div class="row"><label>Show <select id="case-filter"><option value="all">All prompts</option><option value="missed">Browser misses</option><option value="gained">Browser gains</option><option value="control">Unrelated or unclear</option></select></label>
  <span id="case-total" role="status">30 prompts</span></div>
  <p>✓ marks the expected focus. Raw is the model’s first choice before Stride applies its rules. The original Qwen run returned no predictions. Both Qwen columns below use the CPU replay.</p>
  <div class="scroll" tabindex="0" role="region" aria-label="Goal predictions"><table><thead><tr><th>Goal</th><th>Expected</th>${columns.map(column=>'<th>'+column+'</th>').join('')}</tr></thead><tbody>${cases}</tbody></table></div></details>
  <a href="${repo}docs/DAY6.md">Model selection and limits ↗</a> · <a href="day6/summary.json">Results</a> · <a href="${repo}EVIDENCE.md">Codex Evidence Pack ↗</a>
  </section>`
}
