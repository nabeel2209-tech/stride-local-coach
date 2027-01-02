const $ = id=>document.getElementById(id)
const escapeText = value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const today=()=>Stride.dateString(new Date())
const demo={name:'Build hiking endurance',start:today(),days:3,weeks:6,minutes:35,baseline:25,level:'New',areas:['hiking','strength','walking'],diet:'vegetarian',logs:[],demo:true}
const diary=StrideStorage.open(()=>localStorage)
const {legacy,saved}=diary
let matchingGoal,matchingFood
let state=saved||SharedCoach.migrate(legacy||{goals:[demo],active:0})
if(!state.developer&&GoalManager.count(state)>3)GoalManager.mode(state,false)
let page='Today'
let week=0
let progressDays=7
let calendar
let undoFood=null
const current=()=>state.goals[state.active]
const shared=()=>state.nutrition
const menu=(date,slot=null)=>SharedCoach.menu(state,date,slot,calendar)
const dateLabel=date=>new Date(date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})
function storageNotice(){
  const messages={
    blocked:'Temporary session. Browser storage is unavailable. Changes will be lost when you leave.',
    unreadable:'Temporary session. The saved diary could not be read. The original data is untouched. Changes here will be lost when you leave.',
    unsaved:'Changes are only in this tab. Free some browser storage, then retry without entering them again.',
    stale:'Your saved diary changed in another tab. This tab cannot save. Reload to see the latest diary and discard edits here.'
  }
  const status=diary.status
  $('storageNotice').hidden=!status
  $('saveStatus').textContent=messages[status]||''
  $('retrySave').hidden=status!=='unsaved'
  $('refreshData').hidden=status!=='stale'
  $('storageLabel').textContent=status?'Changes are temporary':'Stored in this browser'
}
function persist(){
  SharedCoach.setIds(state)
  const ok=diary.save(state)
  storageNotice()
  return ok
}
function save(){
  const ok=persist()
  // Even temporary edits consume the form. Retry writes this same snapshot.
  render()
  return ok
}
function clearMealDraft(){
  matchingFood?.abort()
  // Use the same cleanup as Clear photo, including its worker and blob URL.
  $('photoStatus')?.querySelector(':scope > button')?.click()
}
function releaseDialog(){
  matchingGoal?.abort()
  Motion.release($('modal'))
  $('modal').replaceChildren()
}
function privacy(){
  openModal('Privacy &amp; data',`<h3>In this browser</h3>
    <p>Stride keeps goals, workouts, profile, food preferences, portions, meals and any import backups in this browser. No account or sync. These records are readable by people using this browser profile and scripts on the same origin.</p>
    <h3>Optional AI</h3>
    <p>Photo and food matching ${hosted?'and goal matching ':''}run in browser workers. They can download software and model files from jsDelivr and Hugging Face. Those services can see connection details. Photos stay out of storage. If you choose to remember a plate when logging, this browser saves its visual signature and corrected dishes and portions. You can clear these examples separately in Nutrition.</p>
    ${!hosted&&location.protocol!=='file:'?'<p>Generate with local AI sends the goal, training settings and food preferences to the local server and Ollama.</p>':''}
    <h3>Erase this copy</h3><p>This removes Stride records and import backups for this site in this browser. Other devices, downloaded models and your original photos are unaffected.</p>
    <button id="eraseData">Erase Stride data</button><p id="eraseStatus" role="status"></p>`)
  $('eraseData').onclick=()=>{
    if(!confirm('Permanently erase all Stride goals, training history, meals, profile and import backups here?'))return
    clearMealDraft()
    if(diary.erase())location.reload()
    else{
      storageNotice()
      $('eraseStatus').textContent='Could not confirm complete erasure. Check site data in your browser settings.'
    }
  }
}
$('privacy').onclick=privacy
$('retrySave').onclick=persist
$('refreshData').onclick=()=>location.reload()
function checkStorage(key){
  if(diary.changed(key)==='reload')return location.reload()
  storageNotice()
}
window.addEventListener('storage',event=>checkStorage(event.key))
window.addEventListener('pagehide',()=>{
  clearMealDraft()
  if($('modal').open)$('modal').close()
  releaseDialog()
})
window.addEventListener('pageshow',event=>{
  if(event.persisted){
    checkStorage('stride-v2')
    if(!saved&&legacy&&!$('view').childElementCount)importDiary()
    else render()
  }
})
storageNotice()
function importDiary(restart=false){
  const {owners,profiles,base,profileBase,sources,duplicates}=SharedCoach.review(legacy)
  function select(name,ids,selected,summary){
    return '<select name="'+name+'">'+ids.map(i=>'<option value="'+i+'" '+(selected===i?'selected':'')+'>'+
      escapeText(sources[i].name+' · '+summary(sources[i]))+'</option>').join('')+'</select>'
  }
  const rows=duplicates.map(({owner,row,id})=>{
    const caption=[sources[owner].name,row.date,row.slot||'Extra',row.name||Nutrition.byId.get(row.fdc)?.label,
      row.manual?row.manual.kcal+' kcal':row.grams?row.grams+' g':Nutrition.nutrients(row.items).kcal+' kcal',row.planned?'Planned':''].filter(Boolean).join(' · ')
    return '<label class="check"><input type="checkbox" name="keep" value="'+id+'" checked> '+escapeText(caption)+'</label>'
  })
  openModal('One shared food diary',`<form id="importDiary">
    <p>${restart?'This replaces your current plans and diary with the original import. A copy of the current version will be available in Goals. ':''}Your original goals and logs stay on this device. All food logs, including archived goals, will be combined. Foods to avoid are combined too.</p>
    <label>Use these food settings and resolve conflicting menu choices with
      ${select('source',owners.length?owners:[base],base,g=>(g.diet||'mixed')+' · '+(g.usual||g.cuisine||'Indian').slice(0,70))}</label>
    ${profiles.length?'<label>Daily profile for all goals'+select('profile',profiles,profileBase,g=>(g.profile?.weight||g.weight)+' kg · '+(g.profile?.aim||'reference only'))+'</label>':''}
    ${rows.length?'<h3>Possible duplicates</h3><p>Checked entries will be kept. Uncheck an entry only if it repeats the same meal.</p>'+rows.join(''):''}
    <p>New suggestions use Indian ingredients. You can edit your profile and food settings in Nutrition.</p>
    <button type="submit" class="orange">${restart?'Restore original plans and import':'Confirm shared diary'}</button></form>`)
  if(!restart){
    $('close').hidden=true
    $('modal').oncancel=e=>e.preventDefault()
  }
  $('importDiary').onsubmit=e=>{
    e.preventDefault()
    const data=new FormData(e.target)
    const omit=duplicates.map(r=>r.id).filter(id=>!data.getAll('keep').includes(id))
    const next=SharedCoach.migrate(legacy,{source:Number(data.get('source')),profile:data.has('profile')?Number(data.get('profile')):undefined,omit})
    if(!next.developer&&GoalManager.count(next)>3)GoalManager.mode(next,false)
    if(restart&&!diary.replace(next,state)){
      storageNotice()
      return alert('Could not safely replace the diary. Check storage, backups and other tabs. Current plans are unchanged.')
    }
    state=next
    page='Today'
    undoFood=null
    $('modal').oncancel=null
    $('modal').close()
    if(restart)render()
    else save()
  }
}
function openModal(title,html){
  releaseDialog()
  $('modal').classList.remove('routine','setup')
  $('modal').innerHTML='<div class="heading"><h2 id="modalTitle">'+title+'</h2><button aria-label="Close" id="close">✕</button></div>'+html
  $('close').onclick=()=>$('modal').close()
  $('modal').showModal()
  $('modal').scrollTop=0
}
function row(tag,title,detail,action='',done=false){
  return '<div class="row"><b class="'+(done?'done':'')+'">'+escapeText(tag)+'</b><div><h3>'+escapeText(title)+'</h3><p>'+escapeText(detail)+'</p></div>'+action+'</div>'
}
function card(title,body,action=''){
  return '<section class="card"><div class="heading"><h2>'+title+'</h2>'+action+'</div>'+body+'</section>'
}
const nutrientLabels={kcal:'Energy (kcal)',protein:'Protein (g)',carbs:'Carbs (g)',fat:'Fat (g)',fiber:'Fiber (g)',calcium:'Calcium (mg)',iron:'Iron (mg)',sodium:'Sodium (mg)',potassium:'Potassium (mg)',b12:'B12 (µg)'}
function nutrientRows(data,factor=1){
  return Object.entries(nutrientLabels).filter(([key])=>data[key]!=null).map(([key,label])=>
    '<div class="ingredient"><span>'+label+'</span><b>'+Number((data[key]*factor).toFixed(2))+'</b></div>').join('')
}
function instructions(e){
  return Guides.guide(e.name,e)
}
function renderLibrary(){
  const sources=Object.values(Knowledge.references)
  $('view').innerHTML=card('Explore the library',`
    <div class="filters"><select aria-label="Library" id="kind">
    <option value="exercises">Exercises · ${Catalog.exercises.length}</option>
    <option value="foods">Indian foods · ${Nutrition.indianIndex.length}</option>
    <option value="research">Research · ${sources.length}</option></select>
    <input type="search" id="search" aria-label="Search library" placeholder="Search by name, muscle or equipment">
    <label id="portionLabel" hidden>Grams<input type="number" id="grams" min="1" max="5000" value="100"></label></div>
    <p id="matches" aria-live="polite"></p><div id="results"></div><button id="more">Show more ↓</button>`)
  const equipment=new Map(Catalog.exercises.map(e=>[e,Guides.equipmentFor(e.name,e).items.join(' · ')]))
  let limit=20
  function update(){
    const kind=$('kind').value
    const terms=$('search').value.trim().toLowerCase().split(/\s+/)
    const grams=Number($('grams').value)
    $('portionLabel').hidden=kind!=='foods'
    const pool=kind==='research'?sources:kind==='foods'?Nutrition.indianIndex.map(e=>e.food):Catalog[kind]
    const matching=pool.filter(entry=>{
      const text=kind==='research'?[entry.title,entry.finding,entry.population,...entry.topics||[]].join(' '):
        [entry.name,Nutrition.india.get(entry.fdc),entry.category,entry.level,entry.equipment,equipment.get(entry),entry.primaryMuscles,entry.fdc].join(' ')
      return terms.every(term=>text.toLowerCase().includes(term))
    })
    const valid=kind!=='foods'||(grams>=1&&grams<=5000)
    $('matches').textContent=valid?matching.length+' results · '+(kind==='foods'?'USDA and product labels · weights as described':kind==='exercises'?'Free Exercise DB · reference instructions':'Research summaries · open a record for its source'):'Enter 1 to 5,000 grams.'
    $('more').hidden=!valid||matching.length<=limit
    Motion.release($('results'))
    $('results').innerHTML=valid?matching.slice(0,limit).map(entry=>{
      let summary,content
      if(kind==='research'){
        summary=escapeText(entry.title)
        content='<p>'+escapeText(entry.finding)+'</p><p>'+escapeText(entry.population)+'</p><a href="'+entry.url+'" target="_blank" rel="noopener noreferrer">View source ↗</a>'
      } else if(kind==='foods'){
        summary=escapeText(Nutrition.india.get(entry.fdc))+' · '+Math.round(entry.kcal*grams/100)+' kcal'
        content=nutrientRows(entry,grams/100)+'<a target="_blank" rel="noopener noreferrer" href="'+foodLink(entry)+'">'+(entry.source?'Product label':'USDA '+entry.fdc)+' ↗</a>'
        if(Nutrition.allowed(Nutrition.byId.get(entry.fdc),shared())&&(!shared().onlyAvailable||shared().prefer.includes(Nutrition.byId.get(entry.fdc).label)))content+='<p>Use your own weighed ingredient in place of the suggested snack. Check preparation and suitability.</p><button data-intake="'+entry.fdc+'" data-planned="yes">Plan my own snack</button>'
        if(foodDay<=today())content+='<p>For '+dateLabel(foodDay)+' · '+grams+' g</p><button data-intake="'+entry.fdc+'">Log as extra</button> <button data-intake="'+entry.fdc+'" data-snack="yes">Log instead of snack</button>'
      } else {
        summary=escapeText(entry.name)+' · '+escapeText(equipment.get(entry)||'Body only')+' · '+escapeText(entry.level)
        content='<p>'+escapeText(entry.primaryMuscles.join(', '))+'</p>'+instructions(entry)
      }
      return '<details><summary>'+summary+'</summary>'+content+'</details>'
    }).join(''):''
    if(kind==='exercises')Motion.observe($('results'))
  }
  $('kind').onchange=()=>{
    $('search').value=''
    $('search').placeholder={foods:'Search foods or USDA ID',exercises:'Search by name, muscle or equipment',research:'Search by outcome, activity or title'}[$('kind').value]
    limit=20
    update()
  }
  $('grams').oninput=update
  $('search').oninput=()=>{limit=20;update()}
  $('more').onclick=()=>{limit+=20;update()}
  update()
}
function trainingSettings(){
  const goal=current()
  const selectable={...goal,avoid:[],favorites:Catalog.exercises.map(e=>e.id)}
  const options=[...new Set(goal.areas.flatMap(area=>['main','stretch'].flatMap(mode=>Training.eligible(selectable,area,mode))))].sort((a,b)=>a.name.localeCompare(b.name))
  openModal('Exercise preferences','<form id="trainingPrefs"><p>Apply to future sessions for this goal. Check equipment and technique. Explicit preferences can include partner drills and specialist exercises at advanced levels.</p>'+
    options.map(e=>'<label>'+escapeText(e.name)+'<select name="'+escapeText(e.id)+'"><option value="">Rotate</option><option value="favorites" '+(goal.favorites?.includes(e.id)?'selected':'')+'>Prefer</option><option value="avoid" '+(goal.avoid?.includes(e.id)?'selected':'')+'>Exclude</option></select></label>').join('')+
    '<button type="submit" class="orange">Apply to plan</button></form>')
  $('trainingPrefs').onsubmit=event=>{
    event.preventDefault()
    const choices=[...new FormData(event.target)]
    for(const key of ['favorites','avoid'])goal[key]=choices.filter(([,value])=>value===key).map(([id])=>id)
    $('modal').close()
    save()
  }
}


let foodDay=null
let lastToday=today()
function refreshDay(){
  const date=today()
  if(lastToday===date||$('modal').open||$('ateText')?.value||$('photoStatus')?.childElementCount)return
  if(foodDay===lastToday)foodDay=date
  lastToday=date
  render()
}
window.addEventListener('focus',refreshDay)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay()})
function research(ids=[]){
  if(!ids.length)return ''
  return '<details class="research"><summary>Why this plan? · '+ids.length+' sources</summary><p>Published guidance informs the plan. Exercise choices, portion sizes and time adjustments are Stride estimates.</p>'+
    ids.map(id=>{
      const ref=Knowledge.references[id]
      return '<article><a target="_blank" rel="noopener noreferrer" href="'+ref.url+'">'+escapeText(ref.title)+' ↗</a><p>'+escapeText(ref.finding)+'</p><small>'+escapeText(ref.population)+'</small></article>'
    }).join('')+'</details>'
}
function foodChoices(field,selected,query=''){
  const tokens=query.trim().toLowerCase().split(/\s+/)
  const options=Nutrition.indianIndex.filter(({label,food})=>
    tokens.every(t=>(label+' '+Nutrition.display(label)+' '+food.name+' '+food.fdc).toLowerCase().includes(t)))
    .map(e=>e.label).sort((a,b)=>Nutrition.display(a).localeCompare(Nutrition.display(b)))
  selected=selected.filter(Nutrition.isIndian)
  return [...new Set([...selected,...options])].map(name=>'<label class="check"><input type="checkbox" name="'+field+'" value="'+escapeText(name)+'" '+(selected.includes(name)?'checked':'')+'>'+escapeText(Nutrition.display(name))+'</label>').join('')||'<p>No menu ingredients found. Try a shorter search.</p>'
}
document.addEventListener('input',event=>{
  if(['usual','styleChoice','learnDiet','diet','prefer','exclude','onlyAvailable'].includes(event.target.name))showHabits(event.target.form)
  const field=event.target.dataset.foodFilter
  if(!field)return
  const list=event.target.nextElementSibling
  const selected=[...list.querySelectorAll('input:checked')].map(e=>e.value)
  list.innerHTML=foodChoices(field,selected,event.target.value)
})
function profileEditor(){
  const goal=shared()
  const p=goal.profile||{weight:goal.weight||''}
  const option=(id,name,value)=>'<option value="'+id+'" '+(String(value)===String(id)?'selected':'')+'>'+name+'</option>'
  openModal('Daily targets',`<form id="targetForm">
    <p>One profile for all goals. Saved in this browser only.</p>
    <div class="pair"><label>Age in years<input name="age" type="number" min="19" max="100" required value="${p.age||''}"></label>
    <label>Sex for equation<select name="sex" required><option value="">Choose</option>${option('female','Female',p.sex)+option('male','Male',p.sex)}</select></label></div>
    <p>The published equation has two sex categories. Select the one appropriate for this calculation.</p>
    <div class="pair"><label>Height (cm)<input name="height" type="number" step="0.1" min="120" max="230" required value="${p.height||''}"></label>
    <label>Weight (kg)<input name="weight" type="number" step="0.1" min="30" max="300" required value="${p.weight||''}"></label></div>
    <label>Usual activity, including workouts<select required name="activity"><option value="">Choose activity</option>${Targets.activities.map((name,i)=>option(i,name+' · '+['mostly seated','some regular movement','regular sustained activity','very demanding training or work'][i],p.activity)).join('')}</select></label>
    <label>Nutrition goal<select required name="aim"><option value="">Choose goal</option>${Object.entries(Targets.goals).map(([key,[name]])=>option(key,name,p.aim)).join('')}</select></label>
    <label class="check"><input type="checkbox" name="eligible" required ${p.eligible?'checked':''}> I’m 19 or older, not pregnant or breastfeeding, and have no medical or eating disorder needs requiring individual dietary guidance.</label>
    <div class="note" id="estimatePreview" aria-live="polite"></div>
    <button type="submit" class="orange">Apply to remaining meals</button>
    ${goal.profile?'<button type="button" id="clearProfile">Remove targets and profile</button>':''}
    <details><summary>How Stride estimates targets</summary><p>The <a href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html" target="_blank" rel="noopener noreferrer">adult energy equations</a> include usual activity. Individual workouts affect the menu without adding their calories twice.</p>
    <p>Stride uses a 5% increase for gain or a 5% decrease for loss, otherwise maintenance. Protein starts at 1.4 g/kg or 1.6 g/kg for strength, gain or loss, bounded to 10–25% of calories. Fat is 30% or 25% for endurance. Carbohydrates fill the balance. These are planning assumptions within <a href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html" target="_blank" rel="noopener noreferrer">adult macro ranges</a>. Needs vary.</p></details>
  </form>`)
  const form=$('targetForm')
  function preview(){
    const values=Object.fromEntries(new FormData(form))
    const profile={...values,eligible:!!values.eligible}
    for(const key of ['age','height','weight','activity'])profile[key]=values[key]===''?null:Number(values[key])
    const estimate=Targets.estimate(profile)
    const ready=[...form.elements].every(field=>field.validity.valid)
    $('estimatePreview').textContent=estimate?'Estimated maintenance '+estimate.maintenance+' kcal/day. Goal estimate · '+macroLine(estimate.target):
      ready?'This profile falls outside Stride’s automatic planning range. Check your measurements or seek individualized advice.':'Complete the form to preview estimated daily calories and macros.'
    form.querySelector('[type=submit]').disabled=!estimate
    return estimate?profile:null
  }
  form.oninput=form.onchange=preview
  preview()
  form.onsubmit=e=>{
    e.preventDefault()
    const profile=preview()
    if(!profile)return
    goal.profile=profile
    delete goal.weight
    delete goal.adult
    $('modal').close()
    save()
  }
  if($('clearProfile'))$('clearProfile').onclick=()=>{
    delete goal.profile
    $('modal').close()
    save()
  }
}
function targetPanel(food){
  const e=food.estimate
  if(!e)return '<div class="targetIntro"><button class="dark" id="targets">Set daily targets</button><p>Set one calorie and macro target for all goals.</p></div>'
  const rows=Targets.keys.map((k,i)=>{
    const value=food.budget[k]
    return '<tr><td>'+['kcal','Protein (g)','Carbs (g)','Fat (g)'][i]+'</td><td>'+e.target[k]+'</td><td>'+food.actual[k]+'</td><td>'+Math.abs(value)+(value<0?' over':'')+'</td></tr>'
  }).join('')
  const gap=Targets.difference(e.target,food.total||food.actual)
  const summary=Targets.keys.map((k,i)=>Math.abs(gap[k])+[' kcal',' g protein',' g carbs',' g fat'][i]+(gap[k]<0?' over':gap[k]>0?' short':' on target')).filter((_,i)=>gap[Targets.keys[i]]!==0)
  return '<section class="targetPanel"><div class="heading"><h3>Daily targets</h3><button id="targets">Edit profile</button></div><p>'+e.title+' · maintenance ≈ '+e.maintenance+' kcal</p>'+
    '<table class="macros"><thead><tr><th>Daily</th><th>Target</th><th>Eaten</th><th>Left</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    (food.limitation?'<p class="foodWarning">'+escapeText(food.limitation)+'</p>':'')+
    '<p>Projected with suggestions · '+(summary.join(' · ')||'On target')+'</p><p>Portions stay within practical limits. Treat these as estimates. You don’t need to skip meals to match a number.</p></section>'
}

function manageGoals(){
  const count=GoalManager.count(state),full=!GoalManager.canAdd(state)
  const rows=state.goals.map((g,i)=>'<article><h3>'+escapeText(g.name)+'</h3><p>'+g.logs.length+' sessions logged</p><button data-switch="'+i+'">'+(i===state.active?'Current goal':'Open goal')+'</button>'+(g.demo?'':'<button data-archive="'+i+'">Archive</button>')+'</article>').join('')
  const old=(state.archived||[]).map((g,i)=>'<article><h3>'+escapeText(g.name)+'</h3><button data-restore="'+i+'" '+(full?'disabled':'')+'>Restore</button></article>').join('')
  openModal('Manage goals','<p>'+count+' active '+(state.developer?'· Developer mode':'of 3')+'. Training histories are separate. Your schedule, profile and food diary are shared.</p>'+rows+
    (full?'<p class="note">Archive a goal to free a slot. Its history stays on this device.</p>':'<button class="orange" id="newFromManager">＋ Add goal</button>')+
    (old?'<h3>Archived goals</h3>'+old:'')+
    (legacy?'<details><summary>Original import</summary><button id="restartImport">Review original goals and diary</button>'+
      (diary.previous()?'<button id="undoImport">Undo last import</button>':'')+'</details>':'')+
    '<label class="check"><input type="checkbox" id="developer"  '+(state.developer?'checked':'')+'> Developer mode · unlimited goals</label><p>Local testing only. Turning this off keeps your current goal and up to two others active. Additional goals move to the archive.</p>')
  if($('restartImport'))$('restartImport').onclick=()=>{$('modal').close();importDiary(true)}
  if($('undoImport'))$('undoImport').onclick=()=>{
    if(!confirm('Restore the snapshot saved before your last import? This replaces any edits since that import.'))return
    const next=diary.previous()
    if(!next||!diary.replace(next)){
      storageNotice()
      return alert('Could not safely restore this backup. Current plans are unchanged.')
    }
    state=next
    undoFood=null
    page='Today'
    $('modal').close()
    storageNotice()
    render()
    manageGoals()
  }
  $('developer').onchange=e=>{
    GoalManager.mode(state,e.target.checked)
    finish()
  }
  function finish(reopen=true){
    $('modal').close()
    page='Today'
    save()
    if(reopen)manageGoals()
  }
  $('modal').querySelectorAll('[data-switch],[data-archive],[data-restore],#newFromManager').forEach(button=>button.onclick=()=>{
    const d=button.dataset
    if(d.switch!==undefined){state.active=Number(d.switch);finish(false);return}
    if(d.archive!==undefined)GoalManager.archive(state,Number(d.archive),SharedCoach.training({...demo,start:today()}))
    if(d.restore!==undefined)GoalManager.restore(state,Number(d.restore))
    if(button.id==='newFromManager'){$('modal').close();newGoal();return}
    finish()
  })
}
const cuisineLabels={auto:'Auto-detect',south:'South Indian',north:'North Indian',indian:'Mixed Indian'}
function regularDiet(form){
  const usual=form.elements.usual.value.trim()
  const parsed=FoodText.regular(usual)
  const style=form.elements.styleChoice.value
  const cuisine=style==='auto'?parsed.cuisine:style
  return {...parsed,usual,styleChoice:style,cuisine:['north','south'].includes(cuisine)?cuisine:'indian',
    regularFoods:parsed.regularFoods.filter(Nutrition.isIndian),learnDiet:form.elements.learnDiet.checked}
}
function showHabits(form){
  const {unknown,regularFoods,cuisine,learnDiet,mealPrefs}=regularDiet(form)
  const counts=Nutrition.habits({regularFoods,learnDiet,intake:shared().intake})
  const top=[...counts].filter(([k])=>Nutrition.isIndian(k)).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k])=>Nutrition.display(k))
  const data=new FormData(form)
  const settings={indianOnly:true,mealPrefs,diet:data.get('diet'),onlyAvailable:data.has('onlyAvailable'),prefer:data.getAll('prefer'),exclude:data.getAll('exclude')}
  const warning=preferenceNote(settings)
  const details=Object.entries(mealPrefs).map(([slot,parts])=>{
    const foods=[...new Set(parts.map(p=>p.name+(p.daily?' (daily)':p.rare?' (rarely)':'')))]
    return '<div><b>'+escapeText(slot)+'</b> · '+escapeText(foods.join(', '))+'</div>'
  })
  form.querySelector('.usualPreview').innerHTML='<b>'+escapeText(cuisineLabels[cuisine])+'</b>'+
    (details.length?details.join(''):top.length?' · Frequent ingredients include '+escapeText(top.join(', ')):' · List a few meals to personalize your plan.')+
    (unknown.length?'<p>Could not match '+escapeText(unknown.map(x=>x.chunk).join(', '))+'.</p>':'')+
    (warning?'<p class="foodWarning">'+escapeText(warning)+'</p>':'')
  const include=form.querySelector('.addUsual')
  const {missing}=mealConflicts(settings)
  include.hidden=!missing.length
  include.onclick=()=>{
    const search=form.querySelector('[data-food-filter=prefer]')
    search.value=''
    search.nextElementSibling.innerHTML=foodChoices('prefer',[...settings.prefer,...missing])
    showHabits(form)
  }
}
function foodLink(food){return food.source||'https://fdc.nal.usda.gov/food-details/'+food.fdc+'/nutrients'}

function foodSettings(goal,setup=false){
  const style=goal.styleChoice||(goal.india?'indian':'auto')
  return `<h3>Indian food for all goals</h3>
  ${Object.keys(goal.mealChoices||{}).length?'<p class="note">Changing your regular diet text or cuisine refreshes saved menus across all goals. Logged food stays unchanged.</p>':''}
  <label>Regular diet · one labelled meal per line<textarea name="usual" rows="${setup?4:7}" maxlength="1500" placeholder="Breakfast - idli or poha&#10;Lunch - rice and dal daily with vegetables&#10;Snack - apple and almonds&#10;Pre-workout - banana&#10;Post-workout - milk and dates&#10;Dinner - roti with paneer">${escapeText(goal.usual||'')}</textarea></label>
  <p>Use “or” for alternatives. Mark staples “daily” and occasional choices “rarely”. Workout meals appear on scheduled or logged training days.</p>
  <div class="pair">  <label>Meal preference<select name="diet">${['mixed','vegetarian','vegan'].map(d=>'<option '+(goal.diet===d?'selected':'')+'>'+d+'</option>').join('')}</select></label>
  <label>Preferred cuisine<select name="styleChoice">${Object.entries(cuisineLabels).map(([key,text])=>'<option value="'+key+'" '+(style===key?'selected':'')+'>'+text+'</option>').join('')}</select></label>
  </div>
  <label class="check"><input type="checkbox" name="learnDiet" ${goal.learnDiet===false?'':'checked'}> Learn from the last 60 shared food entries</label>
  <div class="usualPreview" aria-live="polite"></div>
  <button type="button" class="addUsual dark" hidden>Add missing usual ingredients to my shopping list</button>
  ${setup?'<details><summary>Portions, shopping list & exclusions</summary>':''}
  <div class="pair"><label>Serving size<select name="portion">${[0.9,1,1.15,1.3].map(p=>'<option value="'+p+'" '+((goal.portion||1)===p?'selected':'')+'>'+Math.round(p*100)+'%</option>').join('')}</select></label>
  ${goal.profile?'<p>Weight and nutrition goal are in Edit profile.</p>':`  <label>Weight in kg · optional<input type="number" name="weight" min="30" max="300" step="0.1" value="${goal.weight||''}"></label>
  <label class="check"><input type="checkbox" name="adult" ${goal.adult?'checked':''}> Show muscle protein reference for healthy exercising adults</label>
`}</div>
  <p>Meals and swaps use the same ${Nutrition.indianIndex.length} Indian pantry entries for every goal. Other ingredients from past logs stay in your history.</p>
  <p>Select cooked white rice for meals. For idli and dosa, select dry white rice and urad dal. For upma, select rava. Diet and exclusions still apply. Estimates use USDA records and labels for paneer and poha.</p>
  <label class="check"><input type="checkbox" name="onlyAvailable" ${goal.onlyAvailable?'checked':''}> Use only foods I select below</label>
  <p>Search by local name, English name or USDA ID. Foods to avoid stay excluded, including common variants. Check labels for allergens.</p>
  `+['prefer','exclude'].map(field=>'<details><summary>'+(field==='exclude'?'Foods to avoid · exclude':'Foods I can buy · prefer')+'</summary><input aria-label="'+(field==='exclude'?'Search foods to avoid':'Search foods I can buy')+'" type="search" data-food-filter="'+field+'" placeholder="Try rajma, dahi or roti"><div class="choices">'+foodChoices(field,goal[field]||[])+'</div></details>').join('')+(setup?'</details>':'')
}
function readFood(form){
  const data=new FormData(form)
  const {unknown,...dietInfo}=regularDiet(form)
  return {...dietInfo,india:true,indianOnly:true,onlyAvailable:data.has('onlyAvailable'),diet:data.get('diet'),portion:Number(data.get('portion')),adult:data.has('adult'),weight:Number(data.get('weight')),exclude:data.getAll('exclude'),prefer:data.getAll('prefer')}
}
function macroLine(m){
  return m.kcal+' kcal · '+m.protein+' g protein · '+m.carbs+' g carbs · '+m.fat+' g fat'
}
function mealEditor(slot='Extra',index=null,suggestion=null){
  const goal=shared()
  const prior=Nutrition.diary(goal,foodDay).find(r=>r.index===index)
  const source=prior||suggestion
  let items=(source?.items||[]).map(pair=>pair.slice())
  const keys=['kcal','protein','carbs','fat']
  openModal(prior?'Edit food log':'Log what you ate',`<form id="mealEntry">
    <p>${dateLabel(foodDay)} · Choose the meal this replaces, or Extra to keep all suggestions.</p>
    ${prior||suggestion?'':'<button type="button" id="describeMeal">Type what I ate instead</button>'}
    <div class="pair"><label>Meal<select name="slot">${[...Nutrition.logSlots,'Extra'].map(s=>'<option '+(s===(prior?.slot||slot)?'selected':'')+'>'+s+'</option>').join('')}</select></label>
    <label>Entry method<select id="method"><option value="foods">Ingredients</option><option value="manual">Enter macros</option></select></label></div>
    <label>Meal name<input name="mealName" maxlength="100" placeholder="e.g. Homemade biryani" value="${escapeText(source?.name||'')}"></label>
    <fieldset id="weighed">
      <label>Find a food<input id="findFood" type="search" placeholder="Search rice, dal, roti or USDA ID"></label>
      <div id="foodHits"></div><div id="weighedRows"></div>
      <p>Adjust quantities to the amount you ate. Check cooked and dry weights.</p>
    </fieldset>
    <fieldset id="manualMacros"><p>Enter totals for the portion eaten, using a label or your own estimate.</p>
      <div class="pair">${keys.map(k=>'<label>'+({kcal:'Calories (kcal)',protein:'Protein (g)',carbs:'Carbs (g)',fat:'Fat (g)'})[k]+'<input required type="number" step="0.1" min="0" max="50000" name="'+k+'" value="'+(prior?.manual?.[k]??'')+'"></label>').join('')}</div>
    </fieldset>
    <p class="note" id="mealPreview" aria-live="polite"></p>
    <button class="orange" type="submit">Save eaten meal</button></form>`)
  const form=$('mealEntry')
  if($('describeMeal'))$('describeMeal').onclick=()=>{
    $('quickSlot').value=form.elements.slot.value
    $('modal').close()
    $('ateText').focus()
  }
  const manual=()=>$('method').value==='manual'
  const macros=()=>Object.fromEntries(keys.map(k=>[k,Number(form.elements[k].value)]))
  function preview(){
    $('mealPreview').textContent=macroLine(manual()?macros():Nutrition.nutrients(items))
    form.querySelector('[type=submit]').disabled=!manual()&&!items.length
  }
  function fields(){
    $('weighed').disabled=$('weighed').hidden=manual()
    $('manualMacros').disabled=$('manualMacros').hidden=!manual()
    form.elements.mealName.required=manual()
    preview()
  }
  function draw(){
    $('weighedRows').innerHTML=items.map(([name,g],i)=>'<div class="weighed"><label>'+escapeText(Nutrition.display(name))+' · grams<input data-amount="'+i+'" type="number" min="0.1" max="5000" step="0.1" required value="'+g+'"></label><button type="button" data-drop="'+i+'">Remove</button></div>').join('')
    preview()
  }
  $('method').value=prior?.manual?'manual':'foods'
  $('method').onchange=fields
  $('findFood').oninput=()=>{
    const query=$('findFood').value.toLowerCase().trim()
    const results=query?Nutrition.indianIndex.filter(({label,food})=>query.split(/\s+/).every(q=>(Nutrition.display(label)+' '+label+' '+food.name+' '+food.fdc).toLowerCase().includes(q)))
      .sort((a,b)=>Number(Nutrition.india.has(b.food.fdc))-Number(Nutrition.india.has(a.food.fdc))||a.label.length-b.label.length).slice(0,25):[]
    $('foodHits').innerHTML=results.map(({food,label})=>'<button type="button" data-pick="'+food.fdc+'">＋ '+escapeText(Nutrition.display(label))+' · '+food.kcal+' kcal / 100 g</button>').join('')||(query?'No matches. Try a shorter search or enter macros.':'')
  }
  form.onclick=e=>{
    const {pick,drop}=e.target.dataset
    if(pick){
      items.push([Nutrition.byId.get(Number(pick)).label,100])
      $('findFood').value=''
      $('foodHits').innerHTML=''
      draw()
    }
    if(drop!==undefined){items.splice(Number(drop),1);draw()}
  }
  form.oninput=e=>{
    const i=e.target.dataset.amount
    if(i!==undefined)items[i][1]=Number(e.target.value)
    preview()
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const name=form.elements.mealName.value.trim()||items.map(([name])=>Nutrition.display(name)).join(' + ')
    if(!name||(!manual()&&!items.length))return
    const row={date:foodDay,slot:form.elements.slot.value,name,...(manual()?{manual:macros()}:{items})}
    goal.intake??=[]
    if(prior){
      undoFood={before:goal.intake[index],index}
      goal.intake[index]={...row,uid:undoFood.before.uid}
    }else goal.intake.push(row)
    $('modal').close()
    save()
  }
  draw()
  fields()
}

function servingControls(p,i){
  if(!p.canRemember)return ''
  const step=['katori','cup','glass','plate','bowl','serving'].includes(p.unit)?.5:1
  const swap={'coconut chutney':'peanut chutney','peanut chutney':'coconut chutney',dosa:'masala dosa','masala dosa':'dosa',upma:'poha',poha:'upma',roti:'poori',poori:'roti'}[p.name]
  const change=(delta,label,symbol,disabled)=>`<button type="button" data-step="${delta}" data-part="${i}" aria-label="${label} ${escapeText(p.name)} by ${step} ${p.unit}" ${disabled?'disabled':''}>${symbol}</button>`
  return `<div class="servingCount">${change(-step,'Decrease','−',p.count<=step)}
    <strong>${p.count} ${p.unit}</strong>${change(step,'Increase','+',p.grams*(1+step/p.count)>5000)}
    ${swap?'<button type="button" data-variant="'+swap+'" data-part="'+i+'">Switch to '+swap+'</button>':''}</div>`
}
function quickLog(food){
  const saved=MealPhoto.examples(shared().photoMemory).length
  const taken=new Set(food.eaten.map(r=>r.slot))
  const first=food.remaining?.[0]?.label||'Extra'
  return `<form id="quickLog">
    <label for="ateText">What did you eat?</label>
    <details class="scanMode"><summary>Photo options · Quick scan by default</summary>
      <p>Quick scan uses about 90 MB on first use. Both modes process the photo on this device.</p>
      <label class="check"><input type="checkbox" id="detailedPhoto"> Detailed scan for mixed plates</label>
      <p>Optional · About 3.5 GB more on first use. Choose Wi-Fi and a device with WebGPU and enough memory. If unavailable, quick scan stays active.</p>
    </details>
    <div class="capture"><label>Take photo<input type="file" id="takePhoto" accept="image/*" capture="environment"></label><label>Choose photo<input type="file" id="choosePhoto" accept="image/*"></label></div>
    <p>Use a clear overhead photo. Check the dishes and portions before logging. Photos stay out of the diary.</p>
    ${saved?'<button type="button" id="forgetPlates">Forget saved plates ('+saved+')</button>':''}
    <div id="photoStatus" aria-live="polite"></div>
    <input id="ateText" maxlength="300" autocomplete="off" placeholder="3 idlis with sambar and coconut chutney">
    <div id="parsedMeal" aria-live="polite"></div>
    <div class="quickActions"><select aria-label="Log as meal" id="quickSlot">${[...Nutrition.logSlots,'Extra'].map(s=>'<option value="'+s+'" '+(s===first?'selected':'')+'>'+s+(taken.has(s)&&s!=='Extra'?' + more':'')+'</option>').join('')}</select>
    <button class="orange" type="submit" disabled>Log meal</button></div>
    <p>Choose the meal this replaces. Extra keeps all suggestions.</p>
  </form>`
}
function wireQuickLog(){
  const form=$('quickLog')
  if(!form)return
  $('detailedPhoto').onchange=e=>{
    form.querySelector('.scanMode summary').textContent=e.target.checked?'Detailed scan · Extra 3.5 GB on first use':'Photo options · Quick scan by default'
  }
  for(const id of ['takePhoto','choosePhoto'])$(id).onchange=event=>{
    const file=event.target.files[0]
    event.target.value=''
    MealPhoto.run(file,shared())
  }
  const input=$('ateText'),slot=$('quickSlot'),output=$('parsedMeal')
  let parsed
  function update(){
    matchingFood?.abort()
    delete form.dataset.pendingPortions
    parsed=FoodText.parse(input.value,true,shared().servings)
    const explicit=FoodText.mealLabel(input.value)
    if(explicit)slot.value=explicit
    const ready=parsed.parts.length>0&&!parsed.unknown.length
    form.querySelector('[type=submit]').disabled=!ready
    output.setAttribute('aria-live','polite')
    output.innerHTML=parsed.parts.map((p,i)=>`<div class="portionCheck">
      <div class="ingredient"><span><strong>${escapeText(p.name)}</strong> · ${escapeText(p.portion)}</span><b>${p.kcal} kcal</b></div>
      <p>${p.protein} g protein · ${p.carbs} g carbs · ${p.fat} g fat</p>
      ${servingControls(p,i)}
      <div class="gramsEdit"><label>${p.measured?'Weight':'Est. weight'} <input type="number" step="0.1" min="0.1" max="5000" required data-portion="${i}" aria-label="${escapeText(p.name)} grams" value="${p.grams}"> g</label>
        <button type="button" data-update-portion="${i}">Apply</button><button type="button" data-drop-portion="${i}">Remove</button></div>
      ${p.canRemember?'<label class="check"><input type="checkbox" data-remember="'+i+'"> Remember grams per '+escapeText(p.unit)+' for '+escapeText(p.name)+'</label>':''}
      ${p.personal?'<button type="button" data-reset-portion="'+i+'">Reset saved serving</button>':''}</div>`).join('')+
      parsed.unknown.map((u,i)=>'<div class="unmatched">Check “'+escapeText(u.chunk)+'”. '+(u.key?'Try a different name or use the food library.':'Check the amount and food name.')+(u.key&&location.protocol!=='file:'?'<button type="button" data-match-food="'+i+'">Find AI matches</button>':'')+'</div>').join('')+
      (ready?'<p class="note">'+macroLine(parsed.total)+'</p><details><summary>Estimated ingredients and portions</summary><p>Grams refer to the full serving you ate. Recipe estimates use dry equivalents for batter. Oil, ghee and preparation vary. Apply weight edits before logging.</p>'+
        parsed.parts.map(p=>'<p><b>'+escapeText(p.name)+'</b> · '+p.items.map(([name,g])=>escapeText(Nutrition.display(name))+' '+g+' g').join(', ')+'</p>').join('')+'</details>':'')
  }
  input.oninput=()=>{form.querySelector('.knownPlate')?.remove();update()}
  output.oninput=e=>{
    if(!e.target.matches('[data-portion],[data-remember]'))return
    form.querySelector('.knownPlate')?.remove()
    form.dataset.pendingPortions='yes'
    form.querySelector('[type=submit]').disabled=true
    for(const b of output.querySelectorAll('[data-part],[data-reset-portion]'))b.disabled=true
    for(const b of output.querySelectorAll('[data-update-portion]'))b.textContent='Apply edits'
  }
  form.onclick=async e=>{
    const button=e.target
    if(button.id==='forgetPlates'){
      delete shared().photoMemory
      const ok=persist()
      button.disabled=true
      button.textContent=ok?'Saved plates cleared. Diary kept.':'Cleared in this tab. Check storage.'
      const opt=$('learnPlate')
      if(opt)opt.checked=false
      return
    }
    if(button.dataset.part!==undefined){
      if(form.dataset.pendingPortions)return
      const p=parsed.parts[Number(button.dataset.part)]
      const chunks=parsed.chunks.slice()
      const count=+(p.count+Number(button.dataset.step||0)).toFixed(3)
      const name=button.dataset.variant||p.name
      chunks[p.index]=count+' '+p.unit+' '+name
      const next=chunks.join(', ')
      if(FoodText.parse(next,true,shared().servings).parts.length!==parsed.parts.length)return
      input.value=next
      input.dispatchEvent(new Event('input',{bubbles:true}))
      const same=output.querySelector('[data-part="'+button.dataset.part+'"]'+(button.dataset.variant?'[data-variant]':'[data-step="'+button.dataset.step+'"]'))
      if(same?.disabled)output.querySelector('[data-part="'+button.dataset.part+'"]:enabled')?.focus()
      else same?.focus()
      return
    }
    if(button.dataset.resetPortion!==undefined){
      delete shared().servings[parsed.parts[Number(button.dataset.resetPortion)].portionKey]
      persist()
      update()
      return
    }
    if(button.dataset.dropPortion!==undefined||button.dataset.updatePortion!==undefined){
      const removing=Number(button.dataset.dropPortion)
      const chunks=parsed.chunks.slice()
      let changed=false
      for(const [i,p] of parsed.parts.entries()){
        if(i===removing){chunks[p.index]='';continue}
        const grams=output.querySelector('[data-portion="'+i+'"]')
        if(!grams.reportValidity())return
      }
      for(const [i,p] of parsed.parts.entries()){
        if(i===removing)continue
        const grams=Number(output.querySelector('[data-portion="'+i+'"]').value)
        if(output.querySelector('[data-remember="'+i+'"]')?.checked){
          shared().servings??={}
          shared().servings[p.portionKey]=grams/p.count
          changed=true
        }else if(grams!==p.grams)chunks[p.index]=FoodText.weighed(p,grams)
      }
      if(changed)persist()
      input.value=chunks.filter(Boolean).join(', ')
      update()
      return
    }
    if(button.dataset.useFood!==undefined){
      const u=parsed.unknown[Number(button.dataset.unmatched)]
      const chunks=parsed.chunks.slice()
      chunks[chunks.indexOf(u.chunk)]=u.prefix+FoodText.indianNames[Number(button.dataset.useFood)]
      input.value=chunks.join(', ')
      update()
      return
    }
    if(button.dataset.matchFood===undefined)return
    const i=Number(button.dataset.matchFood)
    const query=parsed.unknown[i].key
    button.disabled=true
    button.textContent='Matching on this device…'
    matchingFood?.abort()
    matchingFood=new AbortController()
    const {signal}=matchingFood
    try{
      const matches=await BrowserCoach.foodMatches(query,FoodText.indianNames,signal)
      if(signal.aborted||!button.isConnected)return
      button.parentElement.innerHTML='Choose a match for “'+escapeText(query)+'” only if correct. '+matches.map(index=>'<button type="button" data-unmatched="'+i+'" data-use-food="'+index+'">'+escapeText(FoodText.indianNames[index])+'</button>').join('')
    }catch{
      button.disabled=false
      button.textContent=signal.aborted?'Try AI match':'AI unavailable. Try ingredients or manual macros.'
    }
  }
  form.onsubmit=e=>{
    e.preventDefault()
    if(form.querySelector('[type=submit]').disabled||!parsed?.parts.length||parsed.unknown.length||foodDay>today())return
    const goal=shared()
    goal.intake??=[]
    MealPhoto.learnOnLog(form,goal,parsed)
    goal.intake.push({date:foodDay,slot:slot.value,name:input.value.trim(),items:parsed.items})
    save()
  }
}

function mealConflicts(goal){
  const incompatible=new Set(),missing=new Set()
  for(const parts of Object.values(goal.mealPrefs||{}))for(const part of parts){
    for(const [key] of part.items){
      const entry=Nutrition.byId.get(Nutrition.foods[key]?.fdc)
      if(!entry||!Nutrition.allowed(entry,goal))incompatible.add(part.name)
      else if(goal.onlyAvailable&&!goal.prefer?.includes(key))missing.add(key)
    }
  }
  return {incompatible:[...incompatible],missing:[...missing]}
}
function preferenceNote(goal){
  const {incompatible,missing}=mealConflicts(goal)
  const notes=[]
  if(incompatible.length)notes.push('The Indian pantry, diet or exclusions limit '+incompatible.join(', ')+'.')
  if(missing.length)notes.push('Your shopping list is missing '+missing.slice(0,4).map(Nutrition.display).join(', ')+(missing.length>4?' and '+(missing.length-4)+' more':'')+'.')
  return notes.join(' ')
}
function showWeek(){
  const start=new Date(foodDay+'T12:00:00')
  const days=Array.from({length:7},(_,i)=>{
    const date=new Date(start)
    date.setDate(date.getDate()+i)
    const key=Stride.dateString(date),food=menu(key)
    const meals=[...food.eaten.map(row=>[row.slot,'✓ '+(row.name||'Logged')]),...(food.remaining||[]).map(row=>[row.label,row.name])]
    const priority=slot=>Nutrition.logSlots.includes(slot)?Nutrition.logSlots.indexOf(slot):100
    meals.sort((a,b)=>priority(a[0])-priority(b[0]))
    return '<section class="weekDay"><div class="heading"><h3>'+date.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+'</h3><button type="button" data-menu-date="'+key+'">View day →</button></div>'+
      '<p>'+escapeText(food.work.description)+'</p>'+
      (meals.length?'<dl>'+meals.map(([slot,name])=>'<dt>'+escapeText(slot)+'</dt><dd>'+escapeText(name)+'</dd>').join('')+'</dl>':'<p>Review food settings for available meals.</p>')+
      (food.total?'<p>'+macroLine(food.total)+'</p>':'')+'</section>'
  }).join('')
  openModal('7-day menu','<p>From the selected day. ✓ marks logged meals. Estimates include remaining suggestions.</p>'+days)
  for(const button of $('modal').querySelectorAll('[data-menu-date]'))button.onclick=()=>{
    foodDay=button.dataset.menuDate
    $('modal').close()
    render()
  }
}
function mealDetail(d,indian){
  return `${d.items.map(([name,g])=>'<div class="ingredient"><a href="'+foodLink(Nutrition.foods[name])+'" target="_blank" rel="noopener noreferrer">'+escapeText(indian?Nutrition.display(name):name)+'</a><b>'+g+' g</b></div>').join('')}
    ${d.steps?'<ol>'+d.steps.map(step=>'<li>'+escapeText(step)+'</li>').join('')+'</ol>':''}`
}
function chooseMeal(slot){
  const goal=shared(),date=foodDay,food=menu(date)
  const selected=food.remaining?.find(d=>d.label===slot)
  if(!selected)return
  const options=menu(date,slot)
  const target=food.estimate?.target
  const indian=goal.india||goal.onlyAvailable
  function changes(option){
    const rows=[]
    for(const d of option.remaining){
      if(d.label===slot)continue
      const before=food.remaining.find(row=>row.label===d.label)
      const amounts=d.items.flatMap(([key,g],i)=>{
        const old=before.items[i][1]
        return g===old?[]:[escapeText(indian?Nutrition.display(key):key)+' '+old+' → '+g+' g']
      })
      if(amounts.length)rows.push('<p><b>'+escapeText(d.label)+'</b> · '+amounts.join(' · ')+'</p>')
    }
    return rows
  }
  const cards=options.map((option,i)=>{
    const {dish,total}=option,updates=changes(option)
    const summary=updates.length?updates.length+' other '+(updates.length===1?'serving changes':'servings change'):'Other portions unchanged'
    const projection=target?'<table class="macros"><thead><tr><th>Day</th><th>Projected</th><th>Target</th></tr></thead><tbody>'+
      Targets.keys.map((key,i)=>'<tr><td>'+['kcal','Protein (g)','Carbs (g)','Fat (g)'][i]+'</td><td>'+total[key]+'</td><td>'+target[key]+'</td></tr>').join('')+
      '</tbody></table>':'<p>Projected day · '+macroLine(total)+'</p>'
    return `<article class="mealOption">
      <h3>${escapeText(dish.name)}</h3>
      <p>≈ ${dish.portion?escapeText(dish.portion):dish.items.reduce((sum,[,g])=>sum+g,0)+' g of ingredients'}</p>
      <p class="optionMacros">${macroLine(dish)}</p>
      <div class="projection"><b>Day · ${total.kcal}${target?' / '+target.kcal:''} kcal</b><span>${summary}</span></div>
      <details><summary>Daily macros & portion changes</summary>${projection}${updates.join('')}</details>
      <details><summary>Ingredients${dish.steps?' & recipe':''}</summary>${mealDetail(dish,indian)}</details>
      <button type="button" class="dark" data-select-meal="${i}" aria-label="Choose ${escapeText(dish.name)}">Choose this meal</button>
    </article>`
  }).join('')
  const help=target?'Servings adjust toward your daily calorie and macro targets. Estimates can fall short or go over.':'Use Set daily targets in Nutrition to adjust serving sizes automatically.'
  openModal('Change '+escapeText(slot.toLowerCase()),`
    <p class="currentMeal"><b>${dateLabel(date)} · Current</b> · ${escapeText(selected.name)} · ${selected.kcal} kcal</p>
    ${options[0]?.replacePlanned?'<p class="foodWarning">Choosing a snack replaces the weighed snack ingredients you planned for this date.</p>':''}
    ${cards?'<p>Other dishes and logged food stay in place. '+help+'</p>'+cards:
      '<p class="note">No other recipes match this meal and your current food settings. Check the ingredients available for this meal.</p>'}`)
  for(const button of $('modal').querySelectorAll('[data-select-meal]'))button.onclick=()=>{
    const option=options[Number(button.dataset.selectMeal)]
    const draft=$('ateText')?.value,logSlot=$('quickSlot')?.value
    function refresh(){
      save()
      if(draft&&$('ateText')){
        $('ateText').value=draft
        $('ateText').dispatchEvent(new Event('input'))
        $('quickSlot').value=logSlot
      }
      const control=document.querySelector('[data-meal-options="'+slot+'"]')
      control?.focus({preventScroll:true})
      control?.parentElement.previousElementSibling.scrollIntoView({block:'nearest'})
      return control
    }
    const undo=Nutrition.applyMealOption(goal,date,option)
    $('modal').close()
    const control=refresh()
    const notice=document.createElement('div')
    notice.className='mealNotice'
    notice.setAttribute('role','status')
    notice.innerHTML='<span>'+escapeText(slot)+' changed · Day ≈ '+option.total.kcal+' kcal</span><button type="button">Undo</button>'
    control.parentElement.after(notice)
    notice.scrollIntoView({block:'nearest'})
    notice.querySelector('button').onclick=()=>{
      undo()
      refresh()
    }
  }
}
function nutritionCard(goal,food){
  const action='<button id="diet">Food settings ↗</button>'
  const days='<div class="heading"><button aria-label="Previous day" data-day="-1">←</button><input aria-label="Food log date" id="diaryDate" type="date" value="'+foodDay+'"><button aria-label="Next day" data-day="1">→</button></div>'
  const warning=preferenceNote(goal)
  const mealControls='<div class="menuControls"><button type="button" class="dark" id="weekMenu">7-day menu</button>'+
    (foodDay!==today()?'<button id="todayMenu">Today</button>':'')+
    '<button id="changeRecipes">Change all meals</button></div>'+
    (warning?'<p class="foodWarning">'+escapeText(warning)+' Check Food settings.</p>':'')
  const indian=goal.india||goal.onlyAvailable
  const past=foodDay<=today()
  const menu=(food.remaining||[]).map((d,i)=>`<details class="dish"><summary><small>${d.label}</small>${d.chosen?'<span class="choiceTag">Your choice</span>':''}<h3>${escapeText(d.name)}</h3>
    ${d.portion?'<p class="portion">≈ '+escapeText(d.portion)+'</p>':''}<p>${d.kcal} kcal · ${d.protein} g protein · ${d.carbs} g carbs · ${d.fat} g fat</p>${d.steps?'<span class="cook">Ingredients & recipe</span>':''}</summary>
    ${mealDetail(d,indian)}</details>
    <div class="mealActions">
      <button type="button" class="changeMeal" data-meal-options="${d.label}" aria-label="Change ${d.label.toLowerCase()}">Change meal</button>
      ${past?'<button class="dark" data-eat="'+i+'">Ate this</button><button data-adjust="'+i+'">Adjust portion</button><button data-instead="'+d.label+'">Ate something else</button>':''}</div>`).join('')
  const logged=food.eaten.map(r=>'<article class="eaten"><small>✓ '+escapeText(r.slot)+'</small><h3>'+escapeText(r.name)+'</h3><p>'+macroLine(r)+'</p><button data-edit-meal="'+r.index+'">Edit</button><button data-remove-food="'+r.index+'">Remove</button></article>').join('')
  const intake=(goal.intake||[]).map((item,i)=>item.date===foodDay&&item.planned?
    '<p>'+escapeText(Nutrition.display(Nutrition.byId.get(item.fdc).label))+' · '+item.grams+' g planned snack <button data-remove-food="'+i+'">Remove</button></p>':'').join('')
  const diary=targetPanel(food)+'<div class="dayActual"><small>Eaten · '+dateLabel(foodDay)+'</small><h3>'+macroLine(food.actual)+'</h3></div>'+logged+
    (past?quickLog(food)+'<button id="logMeal">Log ingredients or enter macros</button>':'<p>Future menu preview</p>')
  const preset='<p>'+(goal.onlyAvailable?'Selected foods only':'Indian staples enabled')+' · Edit in Food settings</p><p class="note">Approximate portions for one person. We use 150 g per katori of rice, dal or curd, 100 g for vegetables and 40 g per roti. Calories and macros use ingredient weights. Water adds no calories.</p>'
  const undo=undoFood?.before.date===foodDay?'<div class="mealNotice"><span>Diary changed</span><button id="undoFood">Undo</button></div>':''
  return card('Daily menu',days+undo+mealControls+'<div class="quickJump"><button class="soft" data-jump="remaining">See meals ↓</button>'+(past?'<button class="soft" data-jump="quickLog">Log food ↓</button>':'')+'</div><details><summary>Training and meal portions</summary><p>'+escapeText(food.work.description)+'<br>'+escapeText(food.work.reason)+'</p></details>'+diary+'<h3 class="remaining" id="remaining" tabindex="-1">Remaining suggestions</h3>'+(food.limited?'<p class="note">Some meals may repeat with this shopping list. Add more vegetables, fruit, sides or breakfast options for variety.</p>':'')+preset+(menu||'<p>No further meal suggestions.</p>')+'<button id="addFood">Browse food library</button>'+intake+'<p class="note">'+escapeText(food.note)+'</p>'+research(food.refs),action)
}
function foodHistory(goal){
  const days=[...new Set((goal.intake||[]).filter(r=>!r.planned).map(r=>r.date))].sort().reverse()
  if(!days.length)return ''
  return card('Food history',days.slice(0,7).map(date=>{
    const totals=Nutrition.sumMeals(Nutrition.diary(goal,date))
    return row(dateLabel(date),totals.kcal+' kcal',totals.protein+' g protein · '+totals.carbs+' g carbs · '+totals.fat+' g fat','<button data-history="'+date+'">View</button>')
  }).join('')+'<p>Latest seven logged days. Use the calendar for earlier dates.</p>')
}
function foodSummary(food){
  const {total,actual}=food
  if(!total)return card('Ingredient availability','<p>'+escapeText(food.note)+'</p>')
  const range=food.proteinRange
  const progress=range?'<p class="note">Protein reference '+range.join('–')+' g · '+actual.protein+' g logged. '+(actual.protein<range[0]?Math.round((range[0]-actual.protein)*10)/10+' g below the lower end.':'')+'</p>':''
  return card('Daily macros','<table class="macros"><thead><tr><th>Nutrition</th><th>Eaten</th><th>With suggestions</th></tr></thead><tbody>'+
    [['kcal','Calories'],['protein','Protein (g)'],['carbs','Carbs (g)'],['fat','Fat (g)']].map(([k,title])=>'<tr><td>'+title+'</td><td>'+actual[k]+'</td><td>'+total[k]+'</td></tr>').join('')+
    '</tbody></table><p>With suggestions includes the remaining meals. Daily values are estimates.</p>'+progress+
    '<details><summary>Projected fiber & micronutrients</summary>'+nutrientRows(food.micros)+'<p>Shown when every ingredient has recorded values.</p></details>'+
    '<p class="note">Portions reflect the combined training day. Check ingredients for allergies. Workouts alone cannot establish your energy needs.</p>')
}


const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const dayName=date=>weekdays[new Date(date).getUTCDay()]
const dailyField=()=>'<label>Daily limit across all goals (min)<input type="number" name="dailyLimit" min="10" max="180" value="'+state.dailyLimit+'" required></label>'
function conflicts(cal){
  return cal.over.map(date=>'<p class="foodWarning">'+dateLabel(date)+' · '+cal.totals[date]+' min logged above the daily limit. Actual time kept.</p>').join('')+
    (cal.pending.length?'<details class="unplaced" open><summary>'+cal.pending.length+' sessions need dates</summary><p>Try more training days, a different priority or a higher limit.</p>'+
      cal.pending.map(s=>row(dateLabel(s.originalDate),s.goalName+' · '+s.title,s.minutes+' min · '+s.changes.join(' · '))).join('')+'</details>':'')+
    (cal.changed.length?'<details><summary>'+cal.changed.length+' schedule adjustments</summary>'+
      cal.changed.map(s=>row(dateLabel(s.date),s.goalName+' · '+s.title,'Originally '+dateLabel(s.originalDate)+' · '+s.minutes+' min · '+s.changes.join(' · '))).join('')+'</details>':'')
}
function calendarEditor(){
  const choices=state.goals.map(g=>'<option value="'+g.uid+'" '+(g.uid===state.priorityGoal?'selected':'')+'>'+escapeText(g.name)+'</option>')
  openModal('Training schedule',`<form id="scheduleForm">
    ${dailyField()}
    <fieldset class="weekdays"><legend>Available days</legend>${[1,2,3,4,5,6,0].map(d=>'<label><input type="checkbox" name="days" value="'+d+'" '+(state.weekdays.includes(d)?'checked':'')+'>'+weekdays[d]+'</label>').join('')}</fieldset>
    <label>When sessions compete for a date<select name="priorityGoal"><option value="">Take turns</option>${choices.join('')}</select></label>
    <label class="check"><input type="checkbox" name="allowExtra" ${state.allowExtra?'checked':''}> Allow up to one extra week for flexible goals</label>
    ${state.goals.some(g=>!g.event&&g.start<today()&&g.logs.length<g.days*g.weeks)?'<label class="check"><input type="checkbox" name="resume"> Restart unfinished flexible plans from today</label>':''}
    <p>Logged time stays fixed. Event goals go first and keep their deadlines. Sessions can move to leave recovery time or shorten to fit the limit.</p>
    <div id="planPreview" aria-live="polite"></div>
    <button type="submit" class="orange">Apply to all goals</button></form>`)
  const form=$('scheduleForm')
  function preview(){
    const data=new FormData(form)
    const opts={dailyLimit:Number(data.get('dailyLimit')),weekdays:data.getAll('days').map(Number),
      priorityGoal:data.get('priorityGoal'),allowExtra:data.has('allowExtra')}
    if(data.has('resume'))opts.goals=state.goals.map(g=>!g.event&&g.start<today()?
      {...g,resumeOn:today(),resumeIndex:g.logs.length}:g)
    const valid=form.checkValidity()&&opts.weekdays.length>0
    form.querySelector('[type=submit]').disabled=!valid
    if(!valid){
      $('planPreview').textContent='Choose at least one available day and a limit of 10–180 minutes.'
      return
    }
    const cal=SharedCoach.calendar({...state,...opts},today())
    const count=cal.plans.flat().filter(s=>!s.done&&s.date).length
    $('planPreview').innerHTML='<p class="note">'+count+' upcoming · '+cal.pending.length+' unresolved · '+cal.changed.length+' adjusted</p>'+conflicts(cal)
    return opts
  }
  form.oninput=preview
  form.onsubmit=e=>{
    e.preventDefault()
    const opts=preview()
    if(opts){Object.assign(state,opts);week=0;$('modal').close();save()}
  }
  preview()
}
function sessionLink(s){
  return 'data-session="'+s.index+'" data-owner="'+s.goalIndex+'"'
}
function combinedSchedule(){
  const {dates,totals,byDate,pending}=calendar
  const start=SharedCoach.shift(today(),week*7)
  const end=SharedCoach.shift(start,6)
  const showWeek=page==='Plan'
  const range=dateLabel(start)+' – '+dateLabel(end)
  const days=Array.from({length:7},(_,i)=>SharedCoach.shift(start,i))
  const body=days.map(date=>{
    const sessions=byDate.get(date)||[]
    const time=totals[date]||0
    const label=date===today()?'Today':dayName(date)
    const head='<div class="dateRow"><b>'+label+' · '+dateLabel(date)+'</b><span>'+
      (time?time+' / '+state.dailyLimit+' min':state.weekdays.includes(new Date(date).getUTCDay())?'Rest':'Unavailable')+'</span></div>'
    if(!sessions.length)return showWeek?head:''
    return head+sessions.map(s=>row(s.done?'✓':s.minutes+'m',s.title,s.goalName+' · '+
      (s.done?s.minutes+' min logged'+(s.archived?' · archived':''):s.phase)+
      (s.date!==s.originalDate&&s.originalDate?' · moved from '+dateLabel(s.originalDate):'')+
      (s.changes?.length?' · '+s.changes.join(' · '):''),
      s.archived?'':'<button '+sessionLink(s)+'>'+(s.done?'Review':'View')+' →</button>',s.done)).join('')
  }).join('')
  const nav=showWeek?'<div class="heading">'+
    '<button aria-label="Previous week" data-week="-1" '+(dates[0]<start?'':'disabled')+'>←</button>'+
    '<button aria-label="Return to this week" data-week="reset">'+range+'</button>'+
    '<button aria-label="Next week" data-week="1" '+(dates.at(-1)>end?'':'disabled')+'>→</button></div>':''
  const notes='<p class="muted">'+state.dailyLimit+' min per day · '+state.weekdays.length+' available days'+(showWeek?(state.allowExtra?' · Extra week allowed':' · Fixed end dates'):'')+'</p>'
  const adjust=showWeek?conflicts(calendar):calendar.pending.length||calendar.over.length?
    '<button class="foodWarning" data-page="Plan">Review schedule conflicts →</button>':''
  return card(showWeek?'All goals':'Next 7 days',notes+adjust+nav+
    (body||'<p class="note">'+(pending.length?'Review the sessions that need dates.':'No sessions in the next seven days.')+'</p>')+
    (showWeek?'':'<button data-page="Plan">Full calendar →</button>'),'<button class="dark" id="scheduleSettings">Edit schedule</button>')
}
function render(){
  clearMealDraft()
  Motion.release($('view'))
  calendar=SharedCoach.calendar(state,today())
  const goal=current(),plan=calendar.plans[state.active],upcoming=plan.find(s=>!s.done)
  const next=calendar.dates.map(d=>calendar.byDate.get(d).find(s=>!s.done)).find(Boolean)
  const nextWeek=Math.floor((upcoming?.index??plan.length-1)/goal.days)
  if(page==='Today')week=0
  $('tabs').innerHTML=Dashboard.nav(page)
  const empty=goal.demo&&state.archived.length>0
  const sample=goal.demo&&!empty
  const date=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})
  const scope=(sample?'Sample plan':GoalManager.count(state)+' active goal'+(GoalManager.count(state)===1?'':'s'))+' · '+state.dailyLimit+' min per day'
  $('context').textContent=page==='Today'?date:page==='Progress'&&!empty?
    (sample?'Sample · ':'')+'Week '+(nextWeek+1)+' of '+goal.weeks:page==='Library'?'Exercise, food & research':scope
  $('title').textContent=({Today:'Your training day',Plan:'Training calendar',Progress:empty?'Your progress':goal.name,
    Nutrition:'Shared nutrition',Library:'Library'})[page]
  $('add').hidden=!GoalManager.canAdd(state)
  $('manage').setAttribute('aria-label','Manage goals, '+GoalManager.count(state)+' active')
  $('goals').innerHTML=state.goals.map((g,i)=>'<option value="'+i+'">'+escapeText(g.name)+'</option>').join('')
  $('manage').textContent=state.developer?'Dev · '+GoalManager.count(state):'Goals '+GoalManager.count(state)+'/3'
  $('goals').value=state.active
  $('goals').hidden=state.goals.length===1||page==='Library'||page==='Nutrition'
  if(page==='Library'){
    renderLibrary()
    return
  }
  if(page!=='Nutrition'||!foodDay)foodDay=today()
  if(page==='Today'){
    const hero=Dashboard.hero(next,empty,calendar.pending.length)
    const overview=next?Dashboard.overview(next,Routine.describe(next,calendar.plans[next.goalIndex],state.goals[next.goalIndex])):''
    const summary=empty?'':Dashboard.completion(goal,plan,Progress.trend(goal,today()),true)
    const welcome=sample?Dashboard.intro():''
    const food=Dashboard.meals(menu(foodDay))
    $('view').innerHTML='<div class="grid dashboard"><div class="stack">'+hero+overview+'<div class="schedule">'+combinedSchedule()+'</div></div>'+
      '<div class="stack">'+welcome+(sample?food+summary:summary+food)+'</div></div>'
    return
  }
  if(page==='Nutrition'){
    const food=menu(foodDay)
    $('view').innerHTML='<div class="grid"><div class="stack">'+nutritionCard(shared(),food)+'</div><div class="stack">'+foodSummary(food)+foodHistory(shared())+'</div></div>'
    wireQuickLog()
    return
  }
  if(page==='Progress'){
    const history=card('Training history',goal.logs.length?goal.logs.slice().reverse().map(s=>
      row(s.completed?dateLabel(s.completed):'—',s.title,s.minutes+' min · '+s.effort+(s.metric!=null&&s.metric!==''?' · '+s.metric+' '+s.unit:''))).join('')+
      '<button id="undo">Undo last log</button>':'<p>Your actual minutes, effort and optional performance measure will appear after your first session.</p>')
    $('view').innerHTML=empty?card('No active goals','<button data-create-goal="yes" class="dark">Start a plan</button><p>Restore an archived goal in Goals to see its history.</p>'):
      Dashboard.progress(goal,plan,shared(),progressDays,history,state.goals,state.active)
    return
  }
  const focus=empty?'':card('Training focus','<h3>'+escapeText(goal.name)+'</h3>'+goal.areas.map(a=>row('→',Stride.library[a][0],Stride.library[a][3]+' tracked')).join('')+
    (goal.areas.length?'<button class="dark" id="exercisePrefs">Exercise preferences</button>':'')+
    research([...new Set(plan.slice(nextWeek*goal.days,(nextWeek+1)*goal.days).flatMap(s=>s.refs||[]))])+'<p class="note">Foundation plan for healthy adults. Specialized skills and event readiness need a separate assessment. Adjust around other activities and rest as needed. Stop if a movement causes pain.</p>')
  $('view').innerHTML='<div class="grid"><div class="stack">'+combinedSchedule()+'</div><div class="stack">'+focus+'</div></div>'
}
const hosted=location.protocol==='https:' || (location.protocol==='http:' && !['localhost','127.0.0.1'].includes(location.hostname))
const generateLabel=hosted?'Generate with browser AI':'Generate with local AI'
function newGoal(){
  if(!GoalManager.canAdd(state))return manageGoals()
  const first=current().demo&&!state.archived.length
  const options=Object.keys(Stride.library).sort().map(k=>'<option value="'+k+'">'+k[0].toUpperCase()+k.slice(1)+'</option>').join('')
  const examples=['Train for a trek','Run a 5K','Build broader shoulders']
  const stages=['Goal','Schedule',...(first?['Meals']:[]),'Review']
  openModal(first?'Set up my plan':'Add a goal',`<form id="create" novalidate>
    <div class="steps">${stages.map((name,i)=>'<span>'+(i+1)+' · '+name+'</span>').join('')}</div>
    <section data-step>
      <h3>What are you training for?</h3>
      <p>Start with one goal. You can add ${state.developer?'more goals':'up to three goals'} and share one daily schedule.</p>
      <label>Your goal<input name="name" required maxlength="120" placeholder="Describe a goal in your own words"></label>
      <div class="examples">${examples.map(text=>'<button type="button" data-example>'+text+'</button>').join('')}</div>
      <div class="pair"><label>Experience<select name="level"><option>New</option><option>Regular</option><option>Advanced</option></select></label>
      <label>Equipment<select name="equipment"><option value="home">Home basics</option><option value="dumbbells">Dumbbells</option><option value="bands">Resistance bands</option><option value="gym">Full gym</option></select></label></div>
      <p class="reason" id="matchHint" aria-live="polite">We’ll suggest a training focus as you type. You can edit it before saving.</p>
      <label id="clarify" hidden>Which physical activity do you mean?
        <select name="clarifyFocus" disabled aria-describedby="matchHint"><option value="">Choose a training focus</option>${options}</select>
      </label>
    </section>
    <section data-step hidden>
      <h3>How much time do you have?</h3>
      ${dailyField()}
      <p>This cap applies to all goals combined. Adjust days and priorities in Plan.</p>
      <div class="pair"><label>Start date<input type="date" name="start" required value="${today()}"></label><label>Weeks<input type="number" name="weeks" min="1" max="52" value="6" required></label></div>
      <div class="pair"><label>Sessions per week<select name="days"><option>1</option><option>2</option><option selected>3</option><option>4</option><option>5</option></select></label>
      <label>Comfortable minutes<input type="number" name="baseline" min="10" max="90" value="20" required></label></div>
      <details><summary>Session limits, terrain & events</summary>
        <div class="pair"><label>Session max (min)<input type="number" name="minutes" min="10" max="90" value="30" required></label>
        <label>Terrain<select name="terrain"><option value="hill">Hills available</option><option value="flat">Flat only</option></select></label></div>
        <label>Training preference<select name="priority"><option value="balanced">Balanced</option><option value="strength">Strength</option><option value="endurance">Muscular endurance</option></select></label>
        <label class="check"><input type="checkbox" name="event"> Trained runner or cyclist preparing for an event at the end of this plan</label>
      </details>
    </section>
    ${first?'<section data-step hidden><p>Optional · You can edit your preferences anytime in Nutrition.</p>'+foodSettings(shared(),true)+'</section>':''}
    <section data-step hidden>
      <div id="planReview" aria-live="polite"></div>
      <button type="button" id="suggest" class="soft">${generateLabel}</button>
      <p>${hosted?'Optional · First use downloads the model. Matching runs in this browser.':location.protocol==='file:'?'This copy uses offline matching.':'Optional · Requires a running local model.'}</p>
      <p id="result" aria-live="polite"></p>
      <label>Primary focus<select name="primary">${options}</select></label>
      <details id="support"><summary>Supporting focus</summary>
        <div class="pair"><label>Second focus<select name="secondary"><option value="">None</option>${options}</select></label>
        <label>Third focus<select name="third"><option value="">None</option>${options}</select></label></div>
      </details>
      <label id="baseDistance" hidden>Distance in your comfortable time (<span id="distanceUnit"></span>) · optional<input name="distance" type="number" min="0.01" max="100000" step="any"></label>
      <p>For healthy adults. ${first?'Creating a goal replaces the sample and its workouts.':'Your existing food diary and daily targets stay shared.'}</p>
      <label class="check" id="foundation" hidden><input type="checkbox" name="confirmGeneral"> Use a foundation plan. Specialist technique and event readiness need separate assessment.</label>
    </section>
    <div class="stepActions"><button type="button" id="backStep">← Back</button>
      <button type="submit" class="orange">Continue →</button></div>
    </form>`)
  const form=$('create'),fields=form.elements
  const modal=$('modal')
  modal.classList.add('setup')
  if(first)showHabits(form)
  fields.primary.value='general'
  const panels=[...form.querySelectorAll('[data-step]')]
  const submit=form.querySelector('[type=submit]')
  let step=0,draft={},request=0
  function distanceField(){
    const area=fields.primary.value
    $('baseDistance').hidden=!['walking','running','cycling','swimming','rowing'].includes(area)
    fields.distance.disabled=$('baseDistance').hidden
    $('distanceUnit').textContent=Stride.library[area][3]
  }
  function review(){
    distanceField()
    const data=values()
    const preview={...state,goals:state.goals.filter(g=>!g.demo).concat({...SharedCoach.training(data),uid:'preview',logs:[]}),dailyLimit:Number(data.dailyLimit)}
    const cal=SharedCoach.calendar(preview,today())
    const plan=cal.plans.at(-1),start=plan[0]
    const info=first?fields.diet.value+' Indian menu':'Shared Indian menu'
    $('planReview').innerHTML='<h3>'+escapeText(data.name)+'</h3><p>'+plan.length+(plan.length===1?' session':' sessions')+' over '+data.weeks+(data.weeks===1?' week':' weeks')+' · '+info+'</p>'+
      '<p class="reason">'+(start.date?'First session · '+dateLabel(start.date)+' · '+escapeText(start.title)+' · '+start.minutes+' min':'Your first session needs a date.')+'</p>'+
      (cal.pending.length?'<p class="foodWarning">'+cal.pending.length+' sessions across your goals need dates. Go back to adjust time or edit the schedule in Plan.</p>':'')
    const general=data.areas[0]==='general'||draft.coverage==='foundation'
    $('foundation').hidden=!general
    fields.confirmGeneral.required=general
    $('support').querySelector('summary').textContent='Supporting focus · '+(data.areas.slice(1).join(', ')||'None')
  }
  function show(index){
    step=index
    matchingGoal?.abort()
    request++
    submit.disabled=false
    $('suggest').disabled=false
    $('suggest').textContent=generateLabel
    $('suggest').hidden=location.protocol==='file:'||!fields.clarifyFocus.disabled
    $('suggest').nextElementSibling.hidden=!fields.clarifyFocus.disabled
    panels.forEach((panel,i)=>panel.hidden=i!==step)
    form.querySelectorAll('.steps span').forEach((tag,i)=>{
      tag.classList.toggle('past',i<step)
      if(i===step)tag.setAttribute('aria-current','step')
      else tag.removeAttribute('aria-current')
    })
    $('backStep').hidden=!step
    const final=step===panels.length-1
    submit.textContent=final?'Create my plan →':step===panels.length-2?'Review plan →':'Continue →'
    if(final)review()
    modal.scrollTop=0
    const heading=panels[step].querySelector('h3')
    heading.tabIndex=-1
    heading.focus({preventScroll:true})
  }
  $('backStep').onclick=()=>show(step-1)
  for(const button of form.querySelectorAll('[data-example]'))button.onclick=()=>{
    fields.name.value=button.textContent
    fields.name.dispatchEvent(new Event('input',{bubbles:true}))
    fields.name.focus()
  }
  form.oninput=e=>{
    if(e.target===fields.confirmGeneral||e.target===fields.distance)return
    draft={}
    fields.confirmGeneral.checked=false
    $('result').textContent=''
  }
  fields.primary.onchange=fields.secondary.onchange=fields.third.onchange=event=>{
    if(event.target===fields.primary)fields.distance.value=''
    matchingGoal?.abort()
    request++
    submit.disabled=false
    $('suggest').disabled=false
    $('suggest').textContent=generateLabel
    review()
  }
  fields.clarifyFocus.onchange=()=>{
    fields.primary.value=fields.clarifyFocus.value||'general'
    fields.secondary.value=fields.third.value=fields.distance.value=''
  }
  fields.name.oninput=()=>{
    fields.name.setCustomValidity('')
    const clarify=Stride.needsClarification(fields.name.value)
    $('clarify').hidden=!clarify
    fields.clarifyFocus.disabled=!clarify
    fields.clarifyFocus.required=clarify
    fields.clarifyFocus.value=''
    const [a,b,c]=Stride.match(fields.name.value)
    if(a!==fields.primary.value)fields.distance.value=''
    fields.primary.value=a
    fields.secondary.value=b||''
    fields.third.value=c||''
    $('matchHint').textContent=clarify?'This could describe something outside fitness. Reword your goal or choose a physical focus below.':
      a==='general'?'Choose a focus or try AI matching at review.':'Suggested focus · '+[a,b,c].filter(Boolean).join(' + ')+'. You can edit this at review.'
  }
  show(0)
  $('suggest').onclick=async event=>{
    const goal=fields.name.value.trim()
    if(!goal)return fields.name.reportValidity()
    matchingGoal?.abort()
    matchingGoal=new AbortController()
    const {signal}=matchingGoal
    const id=++request
    const button=event.currentTarget
    button.disabled=true
    form.querySelector('[type=submit]').disabled=true
    button.textContent=hosted?'Loading browser AI and matching your goal…':'Checking local coach…'
    const profile=Object.fromEntries(['level','days','baseline','minutes','weeks','equipment','terrain','priority'].map(key=>[key,fields[key].value]))
    const dietInfo=first?readFood(form):shared()
    for(const field of ['india','indianOnly','diet','onlyAvailable','regularFoods','regularDishes','cuisine','mealPrefs'])profile[field]=dietInfo[field]
    for(const field of ['prefer','exclude'])profile[field]=dietInfo[field]||[]
    let result,areas,advice
    try{
      if(location.protocol==='file:')throw Error()
      if(hosted){
        result=await BrowserCoach.generate(goal,profile,signal)
      }else{
        const response=await fetch('/interpret',{signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({goal,profile:SharedCoach.localProfile(profile)})})
        if(!response.ok)throw Error()
        result=await response.json()
      }
      areas=result.areas
      advice=(hosted?'Browser AI · MiniLM · ':'Local Qwen · ')+(result.coverage==='foundation'?'Foundation only · ':'')+areas.join(' + ')+'. '+result.question
      const picks=[...result.exercises.map(id=>Training.byId.get(id)?.name),...result.foods.map(id=>Nutrition.byId.get(id)?.label)].filter(Boolean)
      if(picks.length)advice+=' Suggested choices include '+picks.slice(0,6).join(' · ')+'.'
      advice+=' '+result.evidence.length+' research matches.'
    }catch{
      result={}
      advice=(hosted?'Browser AI':'Local model')+' unavailable. Your current focus is still selected. Review it before continuing.'
    }
    if(signal.aborted||!form.isConnected||!modal.open||id!==request)return
    if(result.areas&&fields.name.value.trim()===goal){
      draft=result
      fields.third.value=areas[2]||''
      if(fields.primary.value!==areas[0])fields.distance.value=''
      fields.primary.value=areas[0]
      distanceField()
      fields.secondary.value=areas[1]||''
      fields.confirmGeneral.checked=false
      review()
    }
    $('result').textContent=advice
    button.textContent=generateLabel
    button.disabled=false
    form.querySelector('[type=submit]').disabled=false
  }
  function values(){
    const data=Object.fromEntries(new FormData(form))
    data.name=data.name.trim()
    for(const key of ['days','weeks','minutes','baseline'])data[key]=Number(data[key])
    data.event=fields.event.checked
    data.areas=[...new Set([data.primary,data.secondary,data.third].filter(Boolean))]
    data.aiExercise=draft.exercise
    data.aiExercises=draft.exercises||[]
    data.aiFoods=draft.foods||[]
    data.aiBreakfast=draft.breakfast
    data.aiEvidence=draft.evidence||[]
    data.distance=$('baseDistance').hidden?0:Number(data.distance)
    data.grain=draft.grain
    data.variant=draft.variant
    data.coverage=draft.coverage

    delete data.clarifyFocus
    delete data.confirmGeneral
    data.logs=[]
    return data
  }
  form.onsubmit=e=>{
    e.preventDefault()
    if(submit.disabled)return
    fields.name.setCustomValidity(fields.name.value.trim()?'':'Enter a goal to continue.')
    for(const input of panels[step].querySelectorAll('input,select,textarea')){
      if(input.checkValidity())continue
      const detail=input.closest('details')
      if(detail)detail.open=true
      input.reportValidity()
      return
    }
    if(step<panels.length-1)return show(step+1)
    const data=values()
    const dailyLimit=Number(data.dailyLimit)
    delete data.dailyLimit
    if(!GoalManager.add(state,SharedCoach.training(data)))return
    state.dailyLimit=dailyLimit
    if(first)state.nutrition=SharedCoach.indian({...shared(),...readFood(form),start:data.start,
      aiFoods:data.aiFoods,grain:data.grain,aiBreakfast:data.aiBreakfast})
    page='Today'
    $('modal').close()
    if(save()){
      $('title').focus({preventScroll:true})
      window.scrollTo(0,0)
    }
  }
}
function categoryTiles(routine,sessionIndex,owner){
  return '<div class="categoryTiles">'+routine.tiles.map(t=>
    '<button class="blockColor '+t.color+'" type="button" data-block="'+t.index+'" '+
    (sessionIndex===undefined?'aria-controls="stage-'+t.index+'"':'data-session="'+sessionIndex+'" data-owner="'+owner+'"')+
    '><strong>'+t.label+'</strong> '+t.minutes+' min</button>'
  ).join('')+'</div>'
}
function routineOverview(s,r){
  const items=new Set(s.steps.flatMap(([name,,detail])=>Guides.equipmentFor(name,Training.byName.get(name),detail).items))
  const kit='<div class="routineKit"><b>What you’ll need</b><span>'+escapeText([...items].join(' · ')||'No equipment')+'</span></div>'
  const legend='<div class="movementKey"><div class="keyDemo">'+Guides.example()+'<button type="button" class="motionToggle" hidden>Play</button></div>'+
    '<div><div><i></i>Faded figure shows the start</div><div><i></i>Solid figure shows the finish</div><div><i></i>Arrow shows the direction</div></div></div>'
  return '<div class="sessionDate">'+escapeText(s.goalName)+' · '+escapeText(s.title)+' · '+dateLabel(s.date)+'</div>'+
    '<p class="brief">'+escapeText(r.summary)+'</p>'+categoryTiles(r)+kit+legend+
    '<div class="cueCards">'+r.cards.map(([key,body])=>'<div><h3>'+escapeText(key)+'</h3><p>'+escapeText(body)+'</p></div>').join('')+'</div>'
}
function routineGroup(group){
  const heading='<div class="stageTitle"><h3><i class="blockColor '+group.color+'"></i>'+group.label+' · '+group.minutes+' min</h3><button type="button" data-overview>Overview ↑</button></div>'
  return '<section class="stage" tabindex="-1" id="stage-'+group.index+'">'+heading+
    group.steps.map(({name,time,detail})=>{
      const exercise=Training.byName.get(name)
      const guide=Guides.guide(name,exercise,detail)
      return '<div class="technique">'+
        '<h4>'+escapeText(name)+'<span>'+time+' min</span></h4><p>'+escapeText(detail)+'</p>'+
        guide+'</div>'
    }).join('')+'</section>'
}
function showSession(index,target,owner){
  const goal=state.goals[owner],plan=calendar.plans[owner],s=plan[index]
  const canLog=!s.done&&s.date&&index===goal.logs.length
  const routine=Routine.describe(s,plan,goal)
  openModal(routine.title,routineOverview(s,routine)+
    '<p class="motionNote">Each loop shows the movement in 2.6 seconds. Follow the written pace and hold times.</p>'+
    routine.groups.map(routineGroup).join('')+research(s.refs)+(canLog?`
    <form id="log"><label>Workout date<input type="date" name="completed" value="${today()}" max="${today()}" required></label><div class="pair"><label>Actual minutes<input type="number" name="minutes" min="1" max="600" required value="${s.minutes}"></label>
    <label>Effort<select name="effort"><option>Easy</option><option selected>Moderate</option><option>Hard</option></select></label></div>
    <label>Performance · ${s.unit} (optional)<input name="metric" type="number" min="0" step="any"></label>
    <button class="orange" type="submit">Log completed session</button></form>`:'<p class="note">'+(s.done?'Logged '+dateLabel(s.completed)+' · '+s.effort:'Preview · Complete earlier sessions first.')+'</p>'))
  const modal=$('modal')
  modal.classList.add('routine')
  if(goal.demo){
    const notice=document.createElement('p')
    notice.textContent='Sample workout · Your first goal will replace this workout and its logs.'
    modal.querySelector('.sessionDate').before(notice)
  }
  if(canLog){
    const jumpToLog=document.createElement('button')
    jumpToLog.className='soft'
    jumpToLog.id='jumpLog'
    jumpToLog.textContent='Log workout ↓'
    modal.querySelector('.sessionDate').after(jumpToLog)
    jumpToLog.onclick=()=>{
      $('log').elements.minutes.focus({preventScroll:true})
      $('log').scrollIntoView({block:'center'})
    }
  }
  function jump(key){
    const section=$('stage-'+key)
    if(section){
      section.focus({preventScroll:true})
      section.scrollIntoView({block:'start'})
    }
  }
  for(const tile of modal.querySelectorAll('[data-block]'))tile.onclick=()=>jump(tile.dataset.block)
  for(const button of modal.querySelectorAll('[data-overview]'))button.onclick=()=>{
    modal.scrollTop=0
    modal.querySelector('[data-block]').focus({preventScroll:true})
  }
  Motion.observe(modal)
  if(target!==undefined)jump(target)
  if(canLog)$('log').onsubmit=e=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(e.target))
    state.active=owner
    goal.logs.push({...s,...data,minutes:Number(data.minutes),completed:data.completed})
    $('modal').close()
    if(save()){
      const notice=document.createElement('div')
      notice.className='success'
      notice.setAttribute('role','status')
      notice.innerHTML=Dashboard.icon('done')+'<b>'+escapeText(data.minutes)+' minutes logged · '+escapeText(s.title)+'</b><button data-page="Progress">View progress →</button>'
      $('view').prepend(notice)
      window.scrollTo(0,0)
    }
  }
}
$('modal').addEventListener('close',()=>{
  if(!$('modal').open)releaseDialog()
})
document.addEventListener('change',event=>{
  if(event.target.id==='diaryDate' && event.target.value){
    foodDay=event.target.value
    render()
  }
})
$('manage').onclick=manageGoals
$('add').onclick=newGoal
$('goals').onchange=e=>{state.active=Number(e.target.value);save()}
document.addEventListener('click',e=>{
  const action=e.target.closest('button')||e.target
  const {page:target,session,week:offset}=action.dataset
  const {eat,adjust,instead,editMeal}=e.target.dataset
  if(action.dataset.createGoal)return newGoal()
  if(action.hasAttribute('data-log-food')){
    foodDay=today()
    page='Nutrition'
    render()
    $('ateText')?.focus()
    $('quickLog')?.scrollIntoView({block:'center'})
    return
  }
  if(action.dataset.period){
    progressDays=Number(action.dataset.period)
    render()
    document.querySelector('[data-period="'+progressDays+'"]').focus({preventScroll:true})
    return
  }
  if(action.dataset.compare!==undefined){
    state.active=Number(action.dataset.compare)
    save()
    $('title').focus({preventScroll:true})
    window.scrollTo(0,0)
    return
  }
  if(action.dataset.bucket!==undefined){
    const example=action.closest('.example')
    const goal=example?Dashboard.exampleWeek():current()
    const bucket=Progress.trend(goal,today(),example?7:progressDays).buckets[Number(action.dataset.bucket)]
    const panel=action.closest('.card')
    for(const button of panel.querySelectorAll('[data-bucket]'))button.setAttribute('aria-pressed',String(button===action))
    const items=goal.logs.filter(s=>s.completed>=bucket.from&&s.completed<=bucket.to)
    const details=panel.querySelector('.bucketDetail')
    details.textContent=dateLabel(bucket.from)+(bucket.from===bucket.to?'':' – '+dateLabel(bucket.to))+' · '+
      (items.map(s=>s.title+' ('+s.minutes+' min, '+s.effort+')').join(' · ')||'No session logged')
    details.scrollIntoView({block:'nearest'})
    return
  }
  if(action.id==='scheduleSettings')return calendarEditor()
  if(action.id==='undoFood'&&undoFood){
    const {before,index}=undoFood
    const i=shared().intake.findIndex(r=>r.uid===before.uid)
    if(i>=0)shared().intake[i]=before
    else shared().intake.splice(index,0,before)
    undoFood=null
    return save()
  }
  if(e.target.dataset.mealOptions)return chooseMeal(e.target.dataset.mealOptions)
  if(eat!==undefined||adjust!==undefined){
    const dish=menu(foodDay).remaining?.[Number(eat??adjust)]
    if(!dish||foodDay>today())return
    if(adjust!==undefined)return mealEditor(dish.label,null,dish)
    shared().intake??=[]
    shared().intake.push({date:foodDay,slot:dish.label,name:dish.name,items:dish.items})
    save()
    return
  }
  if(editMeal!==undefined)return mealEditor('Extra',Number(editMeal))
  if(instead||e.target.id==='logMeal')return mealEditor(instead||'Extra')
  if(e.target.dataset.intake){
    const grams=Number($('grams').value)
    const fdc=Number(e.target.dataset.intake)
    if(!(grams>=1&&grams<=5000&&Nutrition.isIndian(Nutrition.byId.get(fdc)?.label)))return
    shared().intake??=[]
    shared().intake.push({date:foodDay,fdc,grams,planned:Boolean(e.target.dataset.planned),snack:Boolean(e.target.dataset.snack)})
    page='Nutrition'
    save()
    return
  }
  if(e.target.dataset.removeFood!==undefined){
    const index=Number(e.target.dataset.removeFood)
    undoFood={index,before:shared().intake.splice(index,1)[0]}
    save()
    return
  }
  if(target){
    page=target
    render()
    window.scrollTo(0,0)
    $('title').focus({preventScroll:true})
    return
  }
  if(e.target.id==='addFood'){
    page='Library'
    render()
    $('kind').value='foods'
    $('kind').dispatchEvent(new Event('change'))
    $('search').focus()
  }
  if(offset){week=offset==='reset'?0:week+Number(offset);render()}
  if(session!==undefined)showSession(Number(session),action.dataset.block,Number(action.dataset.owner))
  if(e.target.id==='undo'){current().logs.pop();save()}
  if(e.target.dataset.history){
    foodDay=e.target.dataset.history
    render()
    window.scrollTo(0,0)
  }
  if(e.target.dataset.day){
    const date=new Date(foodDay+'T12:00:00')
    date.setDate(date.getDate()+Number(e.target.dataset.day))
    foodDay=Stride.dateString(date)
    render()
  }
  if(e.target.id==='exercisePrefs')trainingSettings()
  if(e.target.id==='weekMenu')return showWeek()
  if(e.target.id==='todayMenu'){foodDay=today();render();return}
  if(e.target.id==='changeRecipes'){
    if(shared().mealChoices)delete shared().mealChoices[foodDay]
    shared().recipeSwaps??={}
    const swaps=shared().recipeSwaps
    swaps[foodDay]=(swaps[foodDay]||0)+1
    save()
  }
  if(e.target.id==='targets')return profileEditor()
  if(e.target.id==='diet'){
    openModal('Food settings','<form id="preferences">'+foodSettings(shared())+'<button type="submit" class="orange">Update menu</button></form>')
    showHabits($('preferences'))
    $('preferences').onsubmit=event=>{
      event.preventDefault()
      const settings=readFood(event.target)
      const goal=shared()
      if((goal.usual||'')!==settings.usual||Boolean(goal.india)!==settings.india||
        (goal.cuisine||'global')!==settings.cuisine)delete goal.mealChoices
      Object.assign(goal,SharedCoach.indian(settings))
      $('modal').close()
      save()
    }
  }
})
if(!saved&&legacy&&SharedCoach.review(legacy).needed)importDiary()
else if(!saved&&legacy)save()
else render()
