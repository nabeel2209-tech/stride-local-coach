const $ = id=>document.getElementById(id)
const escapeText = value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const today=()=>Stride.dateString(new Date())
const demo={name:'Build hiking endurance',start:today(),days:3,weeks:6,minutes:35,baseline:25,level:'New',areas:['hiking','strength','walking'],diet:'vegetarian',logs:[],demo:true}
let state=JSON.parse(localStorage.getItem('stride-v1')||'null') || {goals:[demo],active:0}
let page='Today'
let week=0
const current=()=>state.goals[state.active]
const dateLabel=date=>new Date(date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})
function save(){
  localStorage.setItem('stride-v1',JSON.stringify(state))
  render()
}
function openModal(title,html){
  $('modal').innerHTML='<div class="heading"><h2>'+title+'</h2><button aria-label="Close" id="close">✕</button></div>'+html
  $('close').onclick=()=>$('modal').close()
  $('modal').showModal()
}
function art(){
  const c=$('art')
  if(!c)return
  const ctx=c.getContext('2d')
  const w=c.width=1300,h=c.height=600
  const sky=ctx.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#ed9863')
  sky.addColorStop(.57,'#ffe2a0')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#fff2b7'
  ctx.beginPath()
  ctx.arc(1000,205,108,0,Math.PI*2)
  ctx.fill()
  let seed=17
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  ;['#d77c54','#ac5845','#6c5141','#355547','#152f28'].forEach((color,i)=>{
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.moveTo(0,h)
    let jitter=0
    for(let x=0;x<=w;x+=2){
      jitter=.94*jitter+(random()-.5)*11
      const y=220+i*72+Math.sin(x/113+i*2)*58+Math.sin(x/41+i*4)*12+jitter
      ctx.lineTo(x,y)
      if(i>2 && random()<.43){
        const size=random()*55
        ctx.lineTo(x+5,y-size)
        ctx.lineTo(x+10,y+5)
      }
    }
    ctx.lineTo(w,h)
    ctx.fill()
  })
  const shade=ctx.createLinearGradient(0,0,w,0)
  shade.addColorStop(0,'#102d24')
  shade.addColorStop(.42,'#102d24ce')
  shade.addColorStop(.8,'#102d2400')
  ctx.fillStyle=shade
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#fff9d61a'
  for(let i=0;i<50000;i++)ctx.fillRect(random()*w,random()*h,1.5,1.5)
}
function row(tag,title,detail,action='',done=false){
  return '<div class="row"><b class="'+(done?'done':'')+'">'+escapeText(tag)+'</b><div><h3>'+escapeText(title)+'</h3><p>'+escapeText(detail)+'</p></div>'+action+'</div>'
}
function card(title,body,action=''){
  return '<section class="card"><div class="heading"><h2>'+title+'</h2>'+action+'</div>'+body+'</section>'
}
function render(){
  const goal=current(), plan=Stride.plan(goal), next=plan.find(s=>!s.done)
  const count=goal.logs.length
  const nextWeek=Math.floor((next?.index??plan.length-1)/goal.days)
  if(page==='Today')week=nextWeek
  $('tabs').innerHTML=['Today','Plan','Nutrition','Progress'].map(label=>'<button data-page="'+label+'" class="'+(label===page?'current':'')+'">'+label+'</button>').join('')
  $('context').textContent=(goal.demo?'Sample goal':'Your goal')+'  /  Week '+(nextWeek+1)+' of '+goal.weeks
  $('title').textContent=goal.name
  $('goals').innerHTML=state.goals.map((g,i)=>'<option value="'+i+'">'+escapeText(g.name)+'</option>').join('')
  $('goals').value=state.active
  $('goals').hidden=state.goals.length===1
  const hero='<section class="hero"><canvas id="art" aria-hidden="true"></canvas><small>'+(next?'Up next  /  '+dateLabel(next.date):'Plan complete')+'</small><h2>'+(next?.title||'All sessions done')+'</h2><p>'+(next?next.minutes+' minutes &nbsp; · &nbsp; 3 stages':'Review your progress and start a new goal.')+'</p><button class="orange" '+(next?'data-session="'+next.index+'"':'data-page="Progress"')+'>'+(next?'Start session':'See progress')+' &nbsp; →</button></section>'
  const summary=card('Goal progress','<div class="stat">'+count+' <span>/ '+plan.length+' sessions</span></div><div class="meter"><i style="width:'+100*count/plan.length+'%"></i></div><p>'+goal.logs.reduce((sum,s)=>sum+s.minutes,0)+' min logged · '+goal.days+' sessions per week</p>'+(next?'<div class="note">'+next.reason+'</div>':''),'<button data-page="Progress">Details ↗</button>')
  const schedule=card(page==='Today'?'This week':'Week '+(week+1),plan.slice(week*goal.days,(week+1)*goal.days).map(s=>row(s.done?'✓':dateLabel(s.date),s.title,s.minutes+' min · '+(s.done?s.effort:'Planned'),'<button data-session="'+s.index+'">'+(s.done?'Review':'View')+' →</button>',s.done)).join(''),page==='Today'?'<button data-page="Plan">Full plan ↗</button>':'<div>'+(week?'<button data-week="-1">←</button>':'')+(week<goal.weeks-1?'<button data-week="1">→</button>':'')+'</div>')
  const food=Stride.mealPlan(goal)
  const nutrition=card('Training day meals',food.meals.map((m,i)=>row(['AM','PM','Eve'][i],m,['Breakfast','Lunch','Dinner'][i])).join('')+'<div class="note">'+food.note+'</div>','<button id="diet">'+goal.diet+' ▾</button>')
  const log=card('Training history',goal.logs.length?goal.logs.slice().reverse().map(s=>row(dateLabel(s.completed),s.title,s.minutes+' min · '+s.effort+(s.metric!==''?' · '+s.metric+' '+s.unit:''))).join('')+'<br><button id="undo">Undo last log</button>':'<p>Complete a session to see your time, effort and performance here.</p>')
  const focus=card('Training focus',goal.areas.map(a=>row('→',Stride.library[a][0],Stride.library[a][1])).join('')+'<p class="note">Starter schedule for general fitness. Adjust around other activities and rest as needed. Stop if a movement causes pain.</p>')
  const left={Today:hero+schedule,Plan:schedule,Progress:log,Nutrition:nutrition}
  const right={Today:summary+card('Meal idea','<h3>'+food.meals[1]+'</h3><p class="note">'+food.note+'</p>','<button data-page="Nutrition">All meals ↗</button>'),Plan:focus,Progress:summary,Nutrition:card('Food preferences','<p>Showing '+goal.diet+' ideas. Check ingredients for allergies and choose portions that meet your needs.</p>')}
  $('view').innerHTML='<div class="grid"><div class="stack">'+left[page]+'</div><div class="stack">'+right[page]+'</div></div>'
  art()
}
function newGoal(){
  const options=Object.keys(Stride.library).map(k=>'<option>'+k+'</option>').join('')
  openModal('New goal',`<form id="create">
    <label>What would you like to achieve?<input name="name" required maxlength="120" placeholder="Describe one goal in your own words"></label>
    <button type="button" id="suggest" class="dark">Suggest training focus</button>
    <p class="note" id="advice">Choose a focus or use the suggestion. Each goal has its own schedule.</p>
    <div class="pair"><label>Primary focus<select name="primary">${options}</select></label><label>Supporting focus<select name="secondary"><option value="">None</option>${options}</select></label></div>
    <div class="pair"><label>Start date<input type="date" name="start" required value="${today()}"></label><label>Weeks<input type="number" name="weeks" min="1" max="52" value="6" required></label></div>
    <div class="pair"><label>Sessions per week<select name="days"><option>1</option><option>2</option><option selected>3</option><option>4</option><option>5</option></select></label><label>Experience<select name="level"><option>New</option><option>Regular</option></select></label></div>
    <div class="pair"><label>Comfortable minutes<input type="number" name="baseline" min="10" max="90" value="20" required></label><label>Time limit (min)<input type="number" name="minutes" min="10" max="90" value="30" required></label></div>
    <label>Meals<select name="diet"><option>mixed</option><option>vegetarian</option><option>vegan</option></select></label>
    <button type="submit" class="orange">Create my plan →</button></form>`)
  const form=$('create'),fields=form.elements
  fields.primary.value='general'
  let edited=false
  fields.primary.onchange=fields.secondary.onchange=()=>{edited=true}
  fields.name.oninput=()=>{
    if(edited)return
    const [a,b]=Stride.match(fields.name.value)
    fields.primary.value=a
    fields.secondary.value=b||''
  }
  $('suggest').onclick=async event=>{
    const goal=fields.name.value.trim()
    if(!goal)return fields.name.reportValidity()
    const button=event.target
    button.disabled=true
    button.textContent='Checking local coach…'
    let areas=Stride.match(goal),advice='Offline match · Check the focus and your comfortable duration before continuing.'
    try{
      if(location.protocol==='file:')throw Error()
      const response=await fetch('/interpret',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({goal})})
      const result=await response.json()
      areas=result.areas
      advice='Local Qwen · '+result.question
    }catch{/* Offline matching remains available. */}
    if(form.isConnected && fields.name.value.trim()===goal){
      fields.primary.value=areas[0]
      fields.secondary.value=areas[1]||''
      $('advice').textContent=advice
    }
    button.textContent='Suggest training focus'
    button.disabled=false
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(form))
    if(!data.name.trim())return
    for(const key of ['days','weeks','minutes','baseline'])data[key]=Number(data[key])
    data.areas=[...new Set([data.primary,data.secondary].filter(Boolean))]
    data.logs=[]
    if(current().demo)state.goals=[]
    state.active=state.goals.push(data)-1
    page='Today'
    $('modal').close()
    save()
  }
}
function showSession(index){
  const goal=current(),s=Stride.plan(goal)[index]
  const canLog=index===goal.logs.length
  openModal(s.title,'<p>'+dateLabel(s.date)+' · '+s.minutes+' min</p>'+s.steps.map(([title,time,detail])=>row(time+' min',title,detail)).join('')+'<div class="note">'+s.reason+'</div>'+(canLog?`
    <form id="log"><div class="pair"><label>Actual minutes<input type="number" name="minutes" min="1" max="600" required value="${s.minutes}"></label>
    <label>Effort<select name="effort"><option>Easy</option><option selected>Moderate</option><option>Hard</option></select></label></div>
    <label>Performance · ${s.unit} (optional)<input name="metric" type="number" min="0" step="any"></label>
    <button class="orange" type="submit">Log completed session</button></form>`:'<p class="note">'+(s.done?'Logged '+dateLabel(s.completed)+' · '+s.effort:'Preview · Complete earlier sessions first.')+'</p>'))
  if(canLog)$('log').onsubmit=e=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(e.target))
    goal.logs.push({...s,...data,minutes:Number(data.minutes),completed:today()})
    $('modal').close()
    save()
  }
}
$('add').onclick=newGoal
$('goals').onchange=e=>{state.active=Number(e.target.value);page='Today';save()}
document.addEventListener('click',e=>{
  const {page:target,session,week:offset}=e.target.dataset
  if(target){page=target;render()}
  if(offset){week+=Number(offset);render()}
  if(session!==undefined)showSession(Number(session))
  if(e.target.id==='undo'){current().logs.pop();save()}
  if(e.target.id==='diet'){
    const diets=['mixed','vegetarian','vegan']
    current().diet=diets[(diets.indexOf(current().diet)+1)%3]
    save()
  }
})
render()
