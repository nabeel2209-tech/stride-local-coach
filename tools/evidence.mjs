// Build the review dashboard from the same records as the engineering report.
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {repo,release,commits,issues,open,tickets,stages,decisions,review,trials,boundary,matchers,benchmark,privacy,cases,metrics} from './evidence-data.mjs'

const icons={
  overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  timeline:'M5 9v6M8 6h12M8 18h12M2 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  architecture:'M9 2h6v5H9zM2 16h6v5H2zM16 16h6v5h-6zM12 7v5m-7 4v-4h14v4',
  models:'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10',
  performance:'M3 3v18h18M8 16v-4m5 4V6m5 10V9',
  issues:'M8 8h8q2 0 2 3v4a6 6 0 0 1-12 0v-4q0-3 2-3M8 8a4 4 0 1 1 8 0M12 13v8M5 5l2 3m12-3-2 3M3 13h3m12 0h3M3 20l4-3m14 3-4-3',
  review:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',
  commits:'M2 12h5m10 0h5M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
  limits:'M10.3 4q1.7-3 3.4 0l8 14q1.5 2.8-2 2.8H4q-3.2 0-1.7-2.8zM12 9v4m0 3.5v.2',
  search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0Zm-2 5.4 5 5',
  right:'m9 6 6 6-6 6',arrow:'M4 12h16m-6-6 6 6-6 6',out:'M6 18 18 6M6 6h12v12',
  menu:'M3 6h18M3 12h18M3 18h18',close:'m6 6 12 12M6 18 18 6',
  book:'M5 18.5A2.5 2.5 0 0 1 7.5 16H20V3H7a2 2 0 0 0-2 2v14q0 2 2 2h13M18 16v5M9 7h7m-7 4h4',
  play:'M7 4v16l13-8z',check:'M22 12a10 10 0 1 1-10-10q3 0 5 1.5M8 11l4 4 9-10',
  branch:'M6 8v8M3 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 19a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M18 8q0 9-9 11',
  code:'m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',
  tag:'M2 3h10l10 10-9 9L2 11zM7 7h.1'
}
const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`
const pages={overview:'Overview',timeline:'Timeline',architecture:'Architecture',models:'Model trials',performance:'Performance',issues:'Bug tracker',review:'Code review',commits:'Commits',limits:'Limitations'}
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const map=(arr,fn)=>arr.map(fn).join('')
const gh=(url,text)=>`<a href="${escape(url)}">${escape(text)}${icon('out')}</a>`
const source=(file,text)=>gh(repo+'/blob/'+release+'/'+file,text)
const internal=(id,label)=>`<a href="#${id}">${escape(label)}${icon('arrow')}</a>`
const revision=hash=>gh(repo+'/commit/'+hash,hash.slice(0,7))
const commit=id=>revision(commits.find(c=>c.hash.startsWith(id)).hash)
const page=(id,title,intro,content)=>`<section id="${id}" data-page="${pages[id]}" aria-labelledby="${id}-heading">
  <h1 id="${id}-heading" tabindex="-1">${title}</h1><p class="lead">${intro}</p>${content}</section>`
const group=html=>`<div class="links">${html}</div>`
const label=(key,text)=>text?`<div><b>${key}</b><p>${escape(text)}</p></div>`:''
const entry=(id,name,badge,body,attrs='')=>`<details id="${id}" class="entry" data-name="${escape(name)}" ${attrs}>
  <summary>${badge}<strong>${escape(name)}</strong>${icon('right')}</summary><div class="body">${body}</div></details>`
const flag=(text,style='')=>`<span class="flag ${style}">${escape(text)}</span>`
const options=(name,values)=>`<label>${name} <select>${map(values,([value,text])=>`<option value="${escape(value)}">${escape(text)}</option>`)}</select></label>`

const criteria=[
  ['Lifecycle coverage and depth',30,'timeline','Trace a change from requirements to release'],
  ['Codex capability use and fit',25,'review','Inspect the independent review and retest'],
  ['Model and reasoning-effort discipline',20,'models','Compare four submissions and a follow-up probe'],
  ['Working result and engineering craft',15,'performance','Check what improved and what still fails'],
  ['Problem worth solving and originality',10,'calendar','See how three goals share one day']
]
function chart(){
  return `<article class="card chart">
    <div class="row"><h2>Before and after</h2>${internal('performance','Details')}</div>
    <div class="legend"><span>Before</span><span>After</span></div>
    <div class="plot">
      <div class="scale" aria-hidden="true">${map([100,75,50,25,0],val=>`<span>${val}%</span>`)}</div>
      ${map(metrics,m=>`<a href="#${m.id}" aria-label="${m.label}. Before ${m.counts[0]} of ${m.total}, after ${m.counts[1]} of ${m.total}">
        <div class="bars">${map(m.counts,n=>`<div style="height:${100*n/m.total}%"><b>${n}/${m.total}</b></div>`)}</div>
        <span>${m.title}</span></a>`)}
    </div>
    <p class="caption">Each pair uses the same test cases. Select a pair to inspect the results.</p>
  </article>`
}
function overview(){
  const checks=Object.values(benchmark.gates).reduce((n,g)=>n+g.passed,0)
  const stats=[
    ['check',checks.toLocaleString('en-US'),'Structural checks passed','checks'],
    ['models',trials.length,'Codex trials','models'],
    ['branch',commits.length,'Release commits','commits'],
    ['limits',open.length,'Open issues','limits']
  ]
  return `<section id="overview" data-page="Overview" aria-labelledby="overview-heading">
    <div class="hero">
      <div class="eyebrow">Stride <i></i> Release ${release}</div>
      <h1 id="overview-heading" tabindex="-1">Codex Evidence Dashboard</h1>
      <div class="links"><a class="cta" data-offline="../demo/index.html" href="https://nabeel2209-tech.github.io/stride-local-coach/demo/">${icon('play')}Watch demo</a>
      ${source('EVIDENCE.md','Evidence pack')}</div>
    </div>
    <div class="stats">${map(stats,([key,n,title,id])=>`<a class="card" href="#${id}"><span class="tile ${key}">${icon(key)}</span><span><b>${n}</b>${title}</span></a>`)}</div>
    <div class="columns">${chart()}
      <article class="card timeline">
        <div class="row"><h2>Development timeline</h2>${internal('timeline','View all')}</div>
        <ol>${map(stages,([name],i)=>`<li><a href="#day-${i+1}"><span>Day ${i+1}</span>${name}${icon('right')}</a></li>`)}</ol>
      </article>
    </div>
    <article class="card criteria"><h2>Judging criteria</h2>
      ${map(criteria,([title,weight,id,why])=>`<a href="#${id}"><b>${title}</b><span>${why}</span>${flag(weight+' pts','neutral')}${icon('right')}</a>`)}
      <p class="caption">Points indicate the maximum weight for each criterion.</p>
    </article>
  </section>`
}
function timeline(){
  return page('timeline','Development timeline','Seven project stages, from the first measurements to the verified release. Days describe the work plan. Git dates appear in the commit history.',
    map(stages,([title,task,problem,action,to,why,hash],i)=>`<article class="card stage" id="day-${i+1}" data-name="Day ${i+1} · ${title}">
      <div class="eyebrow">Day ${i+1} · ${title}</div><h2>${task}</h2><p>${problem}</p><p>${action}</p>
      ${group(internal(to,why)+commit(hash)+source('docs/DAY'+(i+1)+'.md','Day '+(i+1)+' notes'))}</article>`))
}
function architecture(){
  return page('architecture','Architecture decisions','Codex helped implement this boundary. Models rank candidates, the planner enforces constraints and the user confirms what gets saved.',
    map(decisions,([id,name,...d])=>{
      const [why,risk,src,test,ticket,hash]=d.slice(4)
      return `<article class="card stage" id="${id}" data-name="${name}">
        <h2>${name}</h2><ol class="flow">${map(d.slice(0,4),step=>`<li>${step}</li>`)}</ol>
        <p>${why}</p><p>${risk}</p>
        ${group(source(src,src)+source(test,'Tests')+internal(ticket,ticket)+commit(hash))}</article>`
    })+group(source('docs/ARCHITECTURE.md','Full architecture diagrams')+source('docs/PRIVACY.md','Privacy audit')))
}
const ms=n=>n===null?'Unavailable':n<1?'Under 1 ms':n<1000?n+' ms':(n/1000).toFixed(1)+' s'
function models(){
  const names={offline:'Offline rules',minilm:'MiniLM hybrid','qwen-default':'Qwen · first attempt','qwen-cpu':'Qwen · CPU replay'}
  return page('models','Model selection experiments','Day 6 measured Codex coding and Stride’s goal matcher separately. The settings shown are the requested configurations.',
    `<article class="card stage" id="coding" data-filter-group data-name="Coding models and reasoning effort">
      <div class="row"><h2>Codex coding trials</h2>${options('Effort',[['','Both'],['low','Low'],['high','High']])}</div>
      <p>One attempt per setting. Each agent received the same instructions for summarizing a model run and scheduling one date. All four passed the original 224 checks.</p>
      ${map(trials,r=>{
        const extra=boundary.results.find(b=>b.model===r.model&&b.effort===r.effort)
        const passed=extra.chosen.join(',')===boundary.expected.join(',')
        return entry(r.model+'-'+r.effort,r.model.replace('gpt-6.2-sol','GPT-6.2 Sol').replace('gpt-6.2-astra','GPT-6.2 Astra')+' · '+r.effort+' effort',flag((r.compare.passed+r.schedule.passed)+'/224'),
          label('Frozen grader',r.compare.passed+'/112 summary checks and '+r.schedule.passed+'/112 scheduling checks passed.')+
          label('Later boundary probe', (passed?'Passed. ':'Missed. ')+'Expected '+boundary.expected.join(' + ')+'. Selected '+extra.chosen.join(' + ')+'.')+
          group(source('evaluation/day6/trials/'+r.model+'-'+r.effort+'.mjs','Submitted code')),'data-filter="'+r.effort+'"')
      })}
      <p>Both high-effort versions handled a later test with unusually large priority sums. The low-effort versions rounded different sums into a tie. This exploratory probe has no effect on the score.</p>
      <p>For small, tightly specified tasks, start at low effort. Reserve higher effort and review for ambiguous or high-impact changes. A single run per setting cannot establish a winner. Per-trial token counts, costs and timings were unavailable.</p>
      ${group(source('evaluation/day6/protocol.md','Protocol')+source('evaluation/day6/effort.json','Effort record')+source('evaluation/day6/coding.json','Scores')+source('evaluation/day6/boundary.json','Probe')+commit('6c0b7d9'))}
    </article>
    <article class="card stage" id="matching" data-name="Goal matcher comparison">
      <h2>Which matcher should Stride use?</h2><p>The original replay used 30 prompts, including eight controls. Each row shows correct decisions and median warm latency.</p>
      ${map(Object.entries(matchers),([key,m])=>entry('matcher-'+key,names[key]+' · '+ms(m.warmMedian),flag(m.correct+'/'+m.total,m.failed?'warn':''),label('Warm median',ms(m.warmMedian))+
        label('Observed result',m.failed?'All 30 requests failed when the local runner could not initialize Metal. The CPU replay is recorded separately.':
          m.supportedCorrect+' of '+m.supported+' fitness requests matched. '+m.falseSpecializations+' of '+m.controls+' controls received an incorrect workout assignment.')))}
      <p>Stride offers offline matching immediately. MiniLM recovered three paraphrases and works in the browser. Qwen on CPU matched one additional prompt overall but required a local service. The offline timer covers only focus selection. AI timings include ranking.</p>
      ${group(source('evaluation/day6/summary.json','Saved comparison')+source('docs/DAY6.md','Experiment notes')+internal('goals','Day 7 replay'))}
    </article>`)
}
function performance(){
  const gates=Object.entries(benchmark.gates)
  const labels={
    guide:'Illustrated guides',apparatus:'Machine coverage',source:'Source fields',schedule:'Schedule dates',
    time:'Session minutes',evidence:'Reference IDs',exercise:'Level and exclusions',gear:'Equipment',
    adapt:'Hard effort response',landRun:'Land running',review:'Unknown food review',slots:'Daily meal slots',
    unique:'Distinct options',swap:'Swap and reload',pantry:'Diet and pantry',diary:'Diary arithmetic',
    sharedCalendar:'Shared calendar',sharedDiary:'Shared diary',indianCoverage:'Indian pantry coverage',
    indianMenu:'Indian menus',indianSwap:'Indian meal swaps'
  }
  return page('performance','Before and after','Each comparison uses paired inputs. A passing check tells you about the tested behavior. It cannot establish real-world coaching outcomes.',
    map(metrics,m=>`<article class="card stage" id="${m.id}" data-name="${m.label}">
      <h2>${m.label}</h2><p>${m.scope}</p>
      ${map(m.counts,(n,i)=>`<div class="measure"><span>${i?'After':'Before'}</span><div><i style="width:${100*n/m.total}%"></i></div><b>${n}/${m.total}</b></div>`)}
      <p>${m.note}</p>
      ${group(internal(m.ticket,'Issue '+m.ticket)+map(m.files,(f,i)=>source('evaluation/'+f+'.json',m.files.length===1?'Results':i?'After':'Before')))}
${m.id==='goals'?promptCases():''}
    </article>`)+`<article class="card stage" id="checks" data-name="Structural checks">
      <h2>Structural checks</h2><p>${benchmark.counts.plans} plans and ${benchmark.counts.sessions.toLocaleString('en-US')} sessions contributed repeated checks across ${gates.length} groups. These counts exclude recognition quality.</p>
      <dl class="checks">${map(gates,([name,g])=>`<div><dt>${escape(labels[name]||name)}</dt><dd>${g.passed}/${g.total}</dd></div>`)}</dl>
      ${group(source('evaluation/day7/benchmark.json','Full benchmark')+source('tools/benchmark.mjs','Test code'))}</article>`)
}
function promptCases(){
  return `<details class="entry" id="prompts" data-filter-group data-name="Explore 54 goal decisions">
    <summary><strong>Explore all ${cases.length} prompts</strong>${icon('right')}</summary>
    <div class="body">
      <div class="row">${options('Result',[['','All decisions'],['Improved','Improved'],['Missed','Still missed'],['Retained','Stayed correct']])}<output></output></div>
      ${map(cases,r=>`<div id="prompt-${r.id}" class="prompt" data-name="${r.id} · ${escape(r.text)}" data-filter="${r.result}"><b>${r.id} · ${escape(r.text)}</b>
        <div>${flag(r.result,r.result==='Missed'?'warn':'')} ${escape(r.before)} → ${r.clarify?'clarify':escape(r.after)} · Expected ${escape(r.expected)}</div></div>`)}
    </div></details>`
}

function tracker(){
  return page('issues','Bugs and milestones','The release tracker contains '+tickets.length+' items, including four planned milestones. Seven older defects have their own historical records. A verified fix applies to the reported case.',
    `<div class="row filters">
      ${options('Show',[['','All records'],['Open','Open'],['Verified','Verified'],['Sample-only','Sample only'],['Defect','Tracked defects'],['Milestone','Planned milestones'],['Historical','Historical defects'],['P0','P0 priority']])}
      <output></output></div>`+
    map(issues,t=>{
      const links=gh(t.commit,t.commit.split('/').pop().slice(0,7))+(t.ui?gh(t.ui,'UI revision'):'')+
        (t.record?gh(t.record,'Original evidence'):'')+(t.link?source(t.link.startsWith('../')?t.link.slice(3):'evaluation/'+t.link,'Release evidence'):'')
      return entry(t.id,t.id+' · '+t.title,flag(t.state,t.state==='Open'?'warn':t.state==='Verified'?'':'neutral'),
        `<div class="eyebrow">${escape([t.kind,t.stage,t.priority,t.req].filter(Boolean).join(' · '))}</div>`+
        label(t.kind==='Milestone'?'Starting point':'Reproduce',t.repro)+label('Root cause',t.cause)+
        label(t.state==='Verified'?'Change':'Mitigation',t.fix)+label('Verification',t.evidence)+label('Limits',t.limits)+label('Acceptance criteria',t.accept)+
        group(links),'data-filter="'+escape([t.state.replace(' ','-'),t.priority,t.kind].join(' '))+'"')
    })+group(source('docs/BUGS.md','Full bug register')+source('docs/REQUIREMENTS.md','Acceptance evidence')))
}
function findings(){
  return page('review','Independent code review','A separate read-only Codex GPT-6 agent reproduced five defects in Node and jsdom, then repeated the original cases on the fixed revision. Both agents used the same model family. No human audit took place.',
    `<div class="card stage"><h2>Five findings retested</h2>
    ${map(review,([name,cause,fix,tests],i)=>entry('finding-'+(i+1),name,flag(i<3?'P1':'P2',i<3?'warn':'neutral'),
      label('Failure',cause)+label('Change',fix)+
      map(tests,test=>{
        const results=privacy.map(s=>s.runs.find(r=>r.test===test).passed?'Pass':'Fail')
        return `<div class="test"><code>${test}</code> <b>${results.join(' → ')}</b></div>`
      })+group(commit('c7a0f98')+source(tests.length?'tools/privacy.mjs':'storage.test.cjs',tests.length?'Chrome replay':'Node regression'))))}
    <p>The second pass also found malformed nested records. The implementing agent added validation and a Chrome scenario. The subsequent patches have automated tests only.</p>
    ${group(commit('e256df2')+source('docs/REVIEW.md','Review notes')+internal('privacy','Paired results'))}
    </div><article class="card stage"><h2>Static analysis</h2>
    <p>The follow-up scan still flagged 22 functions above the complexity threshold. The release kept the changes focused on recovery. Splitting large planning and menu functions remains open.</p>
    ${group(source('evaluation/day5/follow-up.json','Scan results')+source('docs/PRIVACY.md','Privacy boundaries'))}</article>`)
}
function historyPage(){
  return page('commits','GitHub commits','The '+commits.length+' commits in the seven development stages, newest first. Dates come from Git. The release snapshot ends at '+release+'.',
    `<div class="row filters">${options('Stage',[['','All days'],...stages.map((s,i)=>[String(i+1),'Day '+(i+1)])])}<output></output></div>
    <div class="card history">${map([...commits].reverse(),c=>`<article id="rev-${c.hash.slice(0,7)}" data-name="${escape(c.hash.slice(0,7)+' · '+c.subject)}" data-filter="${c.day}">
      <div><a href="#day-${c.day}">Day ${c.day}</a> · <time>${c.date}</time></div>
      <b>${escape(c.subject)}</b>${revision(c.hash)}</article>`)}</div>
    ${group(gh(repo+'/commits/'+release,'Full history')+gh(repo+'/releases/tag/'+release,'Release archive'))}`)
}
function limits(){
  return page('limits','Remaining limitations','Three issues were open at release. Each entry links to its acceptance criteria and the evidence collected so far.',
    map(open,t=>`<article id="risk-${t.id}" class="card stage" data-name="${escape(t.title)}">
      <div class="eyebrow">${t.id} · ${t.priority} · Open</div><h2>${escape(t.title)}</h2><p>${escape(t.evidence)}</p>
      <p><b>Next check</b> · ${escape(t.accept)}</p>${group(internal(t.id,'Issue and evidence'))}</article>`)+
    `<article class="card stage"><h2>What the evidence cannot establish</h2>
    <p>The Chrome journeys simulate screen sizes. Physical devices and assistive technologies need separate tests. There is no human usability study or clinical outcome validation.</p>
    <p>Private data stays readable in the current browser profile. Optional hosted AI downloads still depend on third-party code and network availability.</p>
    ${group(source('docs/PRIVACY.md','Privacy audit')+source('docs/REQUIREMENTS.md','Requirements'))}</article>`)
}
function navigation(){
  return map(Object.entries(pages),([id,title])=>`${id==='overview'?'<small>Explore</small>':id==='issues'?'<small>Verification</small>':''}
    <a href="#${id}">${icon(id)}${title}${id==='limits'?flag(open.length,'warn'):''}</a>`)
}
export function renderDashboard(){
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Codex Evidence Dashboard · Stride</title>
<link rel="stylesheet" href="evidence.css">
<script defer src="evidence.js"></script>
</head>
<body>
<a class="skip" href="#content">Skip to content</a>
<header>
  <button id="menu" aria-label="Sections" aria-expanded="false" aria-controls="navigation">${icon('menu')}</button>
  <a class="brand" href="#overview" aria-label="Stride evidence overview"><i></i>stride</a>
  <span class="header-title">Project evidence</span>
  <button id="find" aria-label="Search evidence">${icon('search')}<span>Search evidence</span><kbd>/</kbd></button>
  <a class="github" href="${repo}">${icon('branch')}GitHub</a>
  <a class="app" href="../index.html">Open app ${icon('out')}</a>
</header>
<div class="shell">
  <aside id="navigation">
    <nav aria-label="Dashboard sections">${navigation()}</nav>
    <div class="resources">
      <small>Resources</small>
      <a data-offline="../evaluation/index.html" href="https://nabeel2209-tech.github.io/stride-local-coach/evaluation/">${icon('book')}Full report ${icon('out')}</a>
      <a href="${repo}/releases/tag/${release}">${icon('tag')}Release ${release} ${icon('out')}</a>
    </div>
  </aside>
  <main id="content" tabindex="-1">
    ${overview()}${timeline()}${architecture()}${models()}${performance()}${tracker()}${findings()}${historyPage()}${limits()}
    <footer>Stride · Evidence for ${release} · ${gh(repo+'/actions/runs/53024637435','Release CI')}</footer>
  </main>
</div>
<dialog aria-label="Search evidence">
  <div class="searchbox">${icon('search')}<input type="search" aria-label="Find evidence" placeholder="Search cases, decisions, commits…" autocomplete="off" autofocus>
    <button aria-label="Close search">${icon('close')}</button></div>
  <p role="status"></p><div id="results"></div>
</dialog>
</body>
</html>
`
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  writeFileSync(new URL('../evidence/index.html',import.meta.url),renderDashboard())
}
