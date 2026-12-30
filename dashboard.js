/* exported Dashboard */
// Screen components use the existing app's escaped text, session links and shared diary.
const Dashboard=(()=>{
  const paths={
    Today:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
    Plan:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
    Nutrition:'M3 11a9 9 0 0 0 18 0ZM7 21h10M7 8l3-5m2 5 3-5M3 11h18',
    Progress:'M4 20v-6M10 20V9m6 11v-8m5 8V4',
    Library:'M3 4h4v16H3zM10 4h3v16h-3zm6 1 3-1 3 15-3 1Z',
    clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
    target:'M21 10a9 9 0 1 1-7-7M16 12a4 4 0 1 1-4-4M12 12 21 3m-4 1 1 3 3 1',
    layers:'M12 3 2 8l10 5 10-5ZM2 12l10 5 10-5M2 16l10 5 10-5',
    arrow:'M4 12h15m-6-6 6 6-6 6',
    warm:'M12 2C9 6 11 10 6 11L5 8c-6 14 12 18 15 7 1-4-1-7-3-9l-1 5Z M10 21q-2-3 2-7 5 5 1 7',
    cardio:'M2 12h5l3-8 4 16 3-8h5',
    strength:'m5 7 12 12m-14-9 7-7M14 21l7-7M2 7l5-5M17 22l5-5',
    stretch:'M14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M3 6l9 5 9-5M12 11v4m0 0-6 6m6-6 6 6',
    skills:'M3 18 9 5l3 7 3-7 6 13ZM8 18l4-6 4 6',
    core:'M8 4 5 6l-2 7 9 8 9-8-2-7-3-2-4 3Z M9 10h6m-5 4h4',
    done:'M4 12l5 5L20 6'
  }
  const icon=key=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[key]+'"/></svg>'
  const arrow=icon('arrow')
  const nav=page=>['Today','Plan','Nutrition','Progress','Library'].map(label=>
    '<button data-page="'+label+'" '+(label===page?'class="current" aria-current="page"':'')+'>'+icon(label)+label+'</button>').join('')
  function intro(){
    return `<section class="card intro"><small>${icon('target')} Sample plan</small><h2>Make it yours</h2>
      <p>Build a routine around your goals, your schedule and the Indian meals you already eat.</p>
      <button data-create-goal="yes" class="dark">Set up my plan ${arrow}</button>
      <p class="privacy">No account needed · Saved in this browser</p></section>`
  }
  function hero(next,empty,unresolved){
    const title=next?next.title:empty?'Ready for a new goal?':unresolved?'Find time to train':'Plan complete'
    const action=next?sessionLink(next):empty?'data-create-goal="yes"':unresolved?'data-page="Plan"':'data-page="Progress"'
    const info=next?'<div class="heroMeta">'+icon('clock')+next.minutes+' min <i></i>'+icon('layers')+next.steps.length+' stages</div>':
      '<p>'+(empty?'Restore a goal in Goals, or add one.':unresolved?unresolved+' sessions need dates.':'Review your training history.')+'</p>'
    return `<section class="hero">
      <small><i></i>${next?'Up next · '+(next.date===today()?'Today':dateLabel(next.date)):'Training'}</small>
      <h2>${escapeText(title)}</h2>${next?'<p>'+escapeText(next.goalName)+'</p>':''}${info}
      <button class="orange" ${action}>${next?'Open session':empty?'New goal':unresolved?'Review schedule':'Progress'} ${arrow}</button></section>`
  }
  function overview(next,routine){
    const blocks=routine.tiles.map(t=>`<button class="phase ${t.color}" ${sessionLink(next)} data-block="${t.index}">
      ${icon(t.color)}<span><strong>${t.label}</strong>${t.minutes} min</span></button>`).join('')
    return '<div class="overview">'+card('Routine overview','<div class="phases">'+blocks+'</div>',
      '<button '+sessionLink(next)+'>Full routine '+arrow+'</button>')+'</div>'
  }
  function completion(goal,plan,data,details){
    const percent=Math.min(100,Math.round(data.completed*100/data.planned))
    const next=plan.find(s=>!s.done)
    const body=`<div class="completion">
      <div class="ring" style="--fill:${percent}%"><b>${percent}%</b></div>
      <div><h3>${escapeText(goal.name)}</h3><p>${data.completed} of ${data.planned} sessions</p>
      <p>${data.totalMinutes} min logged</p></div>
      </div>${next?'<p class="reason">'+(next.date?dateLabel(next.date):'Needs a date')+' · '+escapeText(next.reason)+'</p>':''}`
    return card('Goal progress',body,details?'<button data-page="Progress">Details '+arrow+'</button>':'')
  }
  function meters(amounts,target){
    return ['protein','carbs','fat'].map((key,i)=>{
      const amount=amounts[key],limit=target?.[key]
      return '<div class="nutrient"><div><span>'+['Protein','Carbs','Fat'][i]+'</span><b>'+amount+(limit?' / '+limit:'')+' g</b></div>'+
        (limit?'<div class="meter"><i style="width:'+Math.min(100,amount/limit*100)+'%"></i></div>':'')+'</div>'
    }).join('')
  }
  function meals(food){
    const dish=food.remaining?.[0]
    const target=food.estimate?.target
    const logged=food.eaten.length||target?`<div class="actuals"><b>${food.actual.kcal}${target?' / '+target.kcal:''} kcal</b> logged
      ${meters(food.actual,target)}</div>`:''
    return card('Nutrition today',logged+(dish?`<div class="mealPeek"><small>${icon('Nutrition')}${escapeText(dish.label)} idea</small>
      <h3>${escapeText(dish.name)}</h3><p>${dish.kcal} kcal · ${dish.protein} g protein</p></div>`:'<p>Check today’s diary and food settings.</p>')+
      '<button class="soft" data-log-food>Log a meal '+arrow+'</button>','<button data-page="Nutrition">Menu '+arrow+'</button>')
  }
  function plot(data,days,example=false){
    const max=Math.max(1,...data.buckets.map(b=>b.minutes))
    const bars=data.buckets.map((b,i)=>{
      const text=b.from===b.to?dayName(b.from):dateLabel(b.from)
      const name=dateLabel(b.from)+(b.from===b.to?'':' to '+dateLabel(b.to))
      return `<button data-bucket="${i}" aria-pressed="false" aria-label="${name}, ${b.minutes} minutes, ${b.sessions} logged sessions"><b>${b.minutes||'–'}</b>
        <span class="barRail"><i style="height:${100*b.minutes/max}%"></i></span><span>${text}</span></button>`
    }).join('')
    const previous=data.previous===null?'No entries in the previous '+days+' days':
      data.minutes===data.previous?'Same time as the previous '+days+' days':Math.abs(data.minutes-data.previous)+' min '+(data.minutes>data.previous?'more':'less')+' than the previous '+days+' days'
    const range=[7,28].map(n=>'<button data-period="'+n+'" aria-pressed="'+(n===days)+'">'+(n===7?'7 days':'4 weeks')+'</button>').join('')
    return card(example?'Example week':'Training time',`<p>${dateLabel(data.start)} – ${dateLabel(data.end)} · ${example?'Fictional sessions · Nothing saved':'Selected goal'}</p>
      <div class="metrics"><div><b>${data.minutes}</b>Minutes</div><div><b>${data.sessions}</b>Sessions</div><div><b>${data.activeDays}</b>Active days</div></div>
      <p>${previous}</p>
      ${data.sessions?'<div class="bars" role="group" aria-label="Logged minutes by '+(days===7?'day':'week')+'">'+bars+'</div><p class="bucketDetail reason" aria-live="polite">Select a bar to inspect the logged sessions.</p>':
        '<p class="reason">Log a workout to see your time by day or week. Select a bar to review the session.</p><button class="soft" data-page="Plan">View calendar '+arrow+'</button>'}`,
      example?'':'<div class="period" role="group" aria-label="Time range">'+range+'</div>')
  }
  function effort(data){
    if(!data.sessions)return ''
    return card('How it felt',data.effort.map(({label,count})=>
      '<div class="effort"><span>'+label+'</span><div class="meter"><i style="width:'+100*count/data.sessions+'%"></i></div><b>'+count+'</b></div>').join('')+
      '<p>Effort ratings from the selected period help adjust your next similar session.</p>')
  }
  function performance(data){
    if(!data.series.length)return ''
    return card('Performance',data.series.map(({label,unit,values})=>{
      const top=Math.max(...values.map(x=>x.value),1)
      const latest=values.at(-1),change=Number((latest.value-values[0].value).toFixed(2))
      return `<div class="series"><h3>${escapeText(label)}</h3><b>${latest.value} ${escapeText(unit)}</b>
        <p>${dateLabel(latest.date)} · ${values.length>1?(change>0?'+':'')+change+' '+escapeText(unit)+' since '+dateLabel(values[0].date):'First entry in this period'}</p>
        ${values.length>1?'<div class="spark" aria-hidden="true">'+values.map(x=>'<i style="height:'+Math.max(3,x.value/top*100)+'%"></i>').join('')+'</div>':''}</div>`
    }).join(''))
  }
  function compare(goals,active,days){
    if(goals.length<2)return ''
    const rows=goals.map((goal,index)=>{
      const stats=Progress.trend(goal,today(),days)
      const pct=Math.min(100,Math.round(100*stats.completed/stats.planned))
      return `<button class="compare" data-compare="${index}" aria-pressed="${index===active}">
        <strong>${escapeText(goal.name)}</strong><span>${stats.minutes} min</span>
        <div class="meter"><i style="width:${pct}%"></i></div><span>${pct}%</span>
      </button>`
    }).join('')
    return card('Compare goals','<p>Time logged in the last '+days+' days and overall session completion. Select a goal for details.</p>'+rows)
  }
  function exampleWeek(){
    // A separate display-only preview. Never write example sessions to a goal.
    return {logs:[20,30,15,25].map((minutes,i)=>({
      completed:SharedCoach.shift(today(),2*i-6),minutes,title:['Easy run','Strength','Mobility','Easy run'][i],
      effort:['Easy','Moderate','Easy','Moderate'][i]
    })),days:4,weeks:1}
  }
  function progress(goal,plan,shared,days,history,goals,active){

    const data=Progress.trend(goal,today(),days)
    const food=Progress.diary(shared,data.start,data.end)
    const diet=card('Shared food diary',food.average?
      '<p>Average per logged day · '+food.days+' of '+days+' days</p><div class="actuals"><b>'+food.average.kcal+' kcal</b>'+meters(food.average)+'</div><p>Includes partial entries across all goals. Days without logs are excluded.</p>':
      '<p>No meals logged for these dates. Shared totals will appear here.</p>','<button data-page="Nutrition">Diary '+arrow+'</button>')
    const example=!data.completed?'<details class="example"><summary>Preview an example week</summary>'+plot(Progress.trend(exampleWeek(),today()),7,true)+'</details>':''
    const historyBlock=data.completed?'<div class="history">'+history+'</div>':''
    return '<div class="grid progressGrid"><div class="stack">'+plot(data,days)+example+performance(data)+historyBlock+
      '</div><div class="stack">'+completion(goal,plan,data,false)+compare(goals,active,days)+effort(data)+diet+'</div></div>'
  }
  return {icon,nav,intro,hero,overview,completion,meals,progress,exampleWeek}
})()
