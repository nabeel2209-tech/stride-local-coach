// A single profile, pantry and diary for one person. Training stays per goal.
const SharedCoach=(()=>{
  const engine=typeof module==='undefined'?Stride:require('./engine')
  const food=typeof module==='undefined'?Nutrition:require('./nutrition')
  const shift=(date,days)=>new Date(Date.parse(date)+days*86400000).toISOString().slice(0,10)
  const daysBetween=(start,date)=>(Date.parse(date)-Date.parse(start))/86400000
  const settings=['diet','usual','styleChoice','cuisine','regularFoods','regularDishes','mealPrefs',
    'learnDiet','onlyAvailable','prefer','portion','aiFoods','aiBreakfast','grain']
  const profile=['profile','weight','adult']
  const nutritionKeys=[...settings,...profile,'india','indianOnly','exclude','recipeSwaps','mealChoices','intake']
  const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>obj[k]!==undefined).map(k=>[k,obj[k]]))
  // Shared by the local client and server. A diet profile, free-text meal
  // diary or training log should never be serialized to the local LLM.
  function localProfile(input){
    const result={}
    for(const key of ['level','days','baseline','minutes','weeks','equipment','terrain','priority','diet','cuisine','india','indianOnly','onlyAvailable']){
      if(['string','boolean','number'].includes(typeof input?.[key]))result[key]=input[key]
    }
    for(const key of ['regularFoods','regularDishes','prefer','exclude']){
      if(Array.isArray(input?.[key])&&input[key].every(value=>typeof value==='string'))result[key]=input[key]
    }
    return result
  }
  const training=g=>Object.fromEntries(Object.entries(g).filter(([k])=>!nutritionKeys.includes(k)))
  const setIds=state=>{
    for(const entry of [...state.goals,...state.archived,...state.nutrition.intake]){
      if(!entry.uid)entry.uid='s'+(++state.seq)
    }
  }
  function indian(data){
    const result=food.restorePreferences({...data})
    result.india=result.indianOnly=true
    if(!['auto','north','south','indian'].includes(result.styleChoice))result.styleChoice='auto'
    if(!['north','south'].includes(result.cuisine))result.cuisine='indian'
    for(const k of ['regularFoods','prefer'])result[k]=(result[k]||[]).filter(food.isIndian)
    result.aiFoods=(result.aiFoods||[]).filter(id=>food.isIndian(food.byId.get(id)?.label))
    return result
  }
  // Compare different source diaries only. A repeated serving within one diary is intentional.
  function signature(r){
    const items=r.items?.length?r.items:r.fdc?[[food.byId.get(r.fdc)?.label||r.fdc,r.grams]]:[]
    const macros=r.manual?['kcal','protein','carbs','fat'].map(k=>r.manual[k]):null
    return JSON.stringify([r.date,r.slot||(r.snack?'Snack':'Extra'),!!r.planned,[...items].sort(),macros])
  }
  function review(legacy){
    const sources=[...legacy.goals,...legacy.archived||[]]
    const owners=sources.map((g,i)=>i).filter(i=>!sources[i].demo)
    const base=owners.includes(legacy.active)?legacy.active:owners[0]??0
    const profiles=owners.filter(i=>sources[i].profile||sources[i].weight)
    const conflicts=(indices,keys)=>new Set(indices.map(i=>JSON.stringify(pick(sources[i],keys)))).size>1
    const dates=new Map(),duplicates=[],seen=new Map()
    for(const [owner,g] of sources.entries()){
      for(const [i,row] of (g.intake||[]).entries()){
        const key=signature(row),other=seen.get(key)
        const entry={owner,row,id:owner+'-'+i}
        if(other&&other.owner!==owner){
          if(!duplicates.includes(other))duplicates.push(other)
          duplicates.push(entry)
        }else if(!other)seen.set(key,entry)
      }
      for(const field of ['mealChoices','recipeSwaps']){
        for(const [date,value] of Object.entries(g[field]||{})){
          const key=field+date
          if(!dates.has(key))dates.set(key,new Set())
          dates.get(key).add(JSON.stringify(value))
        }
      }
    }
    const profileBase=profiles.includes(base)?base:profiles[0]??base
    const needed=!!duplicates.length||conflicts(owners,settings)||conflicts(profiles,profile)||
      [...dates.values()].some(v=>v.size>1)
    return {needed,owners,sources,base,profiles,profileBase,duplicates}
  }
  function migrate(legacy,choices={}){
    if(legacy.schema===2)return legacy
    // Imports must remain reusable after nested log and portion edits.
    legacy=JSON.parse(JSON.stringify(legacy))
    const {sources,base,profileBase}=review(legacy)
    const chosen=sources[choices.source??base]
    const ordered=[...sources,chosen]
    const omit=new Set(choices.omit)
    const nutrition=indian({
      ...pick(chosen,settings),...pick(sources[choices.profile??profileBase],profile),
      start:sources.filter(g=>!g.demo).map(g=>g.start).sort()[0]||chosen.start,
      exclude:[...new Set(sources.flatMap(g=>g.exclude||[]))],
      mealChoices:Object.assign({},...ordered.map(g=>g.mealChoices)),
      recipeSwaps:Object.assign({},...ordered.map(g=>g.recipeSwaps)),
      intake:sources.flatMap((g,i)=>(g.intake||[]).flatMap((row,j)=>omit.has(i+'-'+j)?[]:[{...row}]))
    })
    const result={schema:2,seq:0,active:legacy.active||0,developer:!!legacy.developer,
      goals:legacy.goals.map(training),archived:(legacy.archived||[]).map(training),nutrition,
      weekdays:[0,1,2,3,4,5,6],dailyLimit:Math.min(...legacy.goals.map(g=>Number(g.minutes)||30)),
      priorityGoal:'',allowExtra:true}
    setIds(result)
    return result
  }

  const recovery={
    shoulders:['upper'],arms:['upper'],pulling:['upper'],pushing:['upper'],grip:['upper'],posture:['upper'],
    legs:['lower'],glutes:['lower'],calves:['lower'],power:['lower'],core:['core'],
    strength:['lower','upper','core'],composition:['lower','upper','core'],
    running:['impact'],sprint:['impact'],soccer:['impact'],basketball:['impact'],tennis:['impact'],badminton:['impact']
  }
  function clash(a,b,sameDay){
    const left=recovery[a.area]||[],right=recovery[b.area]||[]
    if(left.some(k=>right.includes(k)))return true
    const lower=s=>['hiking','cycling'].includes(s.area)||(recovery[s.area]||[]).some(k=>['impact','lower'].includes(k))
    return (sameDay||b.effort==='Hard')&&lower(a)&&lower(b)
  }
  function calendar(state,asOf){
    const full=assign(state,asOf,false)
    if(!full.pending.length||state.dailyLimit<20)return full
    // Only sacrifice duration if sharing leftover minutes saves sessions.
    const compact=assign(state,asOf,true)
    return compact.pending.length<full.pending.length&&
      compact.plans.every((plan,i)=>plan.filter(s=>s.date).length>=full.plans[i].filter(s=>s.date).length)?compact:full
  }
  function assign(state,asOf,compact){
    const {goals,dailyLimit,weekdays,priorityGoal,allowExtra}=state
    const shorter=new Map()
    const byDate=new Map(),totals={},pending=[],changed=[],queue=[],last=new Map()
    function book(s,date){
      s.date=date
      if(!byDate.has(date))byDate.set(date,[])
      byDate.get(date).push(s)
      totals[date]=(totals[date]||0)+Number(s.minutes)
    }
    // Pin actual work first, even for a goal that was later archived.
    for(const g of state.archived){
      for(const log of g.logs)if(log.completed)book({...log,sessionId:g.uid+'-'+log.index,goalId:g.uid,goalName:g.name,done:true,archived:true},log.completed)
    }
    const plans=goals.map((g,goalIndex)=>{
      if(g.demo&&state.archived.length)return []
      const cap=Math.min(g.minutes,dailyLimit)
      const original=engine.plan(g)
      const plan=original.some(s=>!s.done&&s.minutes>cap)?engine.plan({...g,minutes:cap}):original
      const delay=!g.event&&g.resumeOn?Math.max(0,daysBetween(g.start,g.resumeOn)-Math.floor(g.resumeIndex*7/g.days)):0
      const deadline=shift(g.start,g.weeks*7-1+delay)
      const end=g.event||!allowExtra?deadline:shift(deadline,7)
      return plan.map((item,i)=>{
        const s={...item,sessionId:g.uid+'-'+i,goalId:g.uid,goalIndex,goalName:g.name,originalDate:item.date,
          originalMinutes:original[i].minutes,deadline,changes:[]}
        if(s.done){
          if(s.completed){
            book(s,s.completed)
            if(!last.has(g.uid)||last.get(g.uid)<s.completed)last.set(g.uid,s.completed)
          }else s.date=null
        }else{
          if(delay){s.date=shift(s.date,delay);s.changes.push('Resumed plan')}
          queue.push({g,s,end})
        }
        return s
      })
    })
    // Give fixed deadlines first pick, then the preferred goal on tied dates.
    // Rotate ties by session so equally ranked goals take turns.
    const rank=({s})=>(s.goalIndex-s.index%goals.length+goals.length)%goals.length
    queue.sort((a,b)=>Number(!!b.g.event)-Number(!!a.g.event)||a.s.date.localeCompare(b.s.date)||
      Number(b.g.uid===priorityGoal)-Number(a.g.uid===priorityGoal)||rank(a)-rank(b))
    for(const {g,s,end} of queue){
      const reasons=new Set(s.changes)
      if(s.minutes<s.originalMinutes)reasons.add('Shortened from '+s.originalMinutes+' min to fit the daily limit')
      let date=s.date
      if(asOf&&date<asOf){date=asOf;reasons.add('Earlier session still open')}
      const previous=last.get(g.uid)
      if(previous===null){date=null;reasons.add('Earlier session needs a date')}
      else if(previous&&previous>=date){date=shift(previous,1);reasons.add('Keep sessions in order')}
      while(date&&date<=end){
        if(!weekdays.includes(new Date(date).getUTCDay()))reasons.add('Unavailable day')
        else{
          const room=dailyLimit-(totals[date]||0)
          const conflict=[0,-1,1].flatMap(n=>(byDate.get(shift(date,n))||[]).filter(x=>clash(s,x,n===0)))[0]
          if(conflict)reasons.add('Recovery around '+conflict.title)
          else if(room>=s.minutes)break
          else if(compact&&room>=10){
            const key=g.uid+'-'+room
            if(!shorter.has(key))shorter.set(key,engine.plan({...g,minutes:room}))
            const reduced=shorter.get(key)[s.index]
            const {minutes,steps,selectedIds,refs,reason}=reduced
            Object.assign(s,{minutes,steps,selectedIds,refs,reason})
            reasons.add('Shortened to '+minutes+' min to share the day')
            break
          }else reasons.add('Daily time limit')
        }
        date=shift(date,1)
      }
      if(!date||date>end){
        reasons.add(g.event?'Fixed event deadline':allowExtra?'Extra week full':'Plan end reached')
        s.date=null
        pending.push(s)
      }else{
        if(date>s.deadline)reasons.add('Extra week')
        book(s,date)
        if(reasons.size)changed.push(s)
      }
      s.changes=[...reasons]
      last.set(g.uid,s.date)
    }
    const dates=[...byDate.keys()].sort()
    return {plans,byDate,dates,totals,changed,pending,over:dates.filter(d=>totals[d]>dailyLimit)}
  }
  function menu(state,date,slot=null,cal=calendar(state)){
    const sessions=cal.byDate.get(date)||[]
    const duration=list=>list.reduce((sum,s)=>sum+Number(s.minutes),0)
    const done=sessions.filter(s=>s.done)
    const session=sessions.length?{sessions,minutes:duration(sessions),actual:done.length>0,
      title:sessions.map(s=>s.title+' ('+s.minutes+' min)').join(' + '),
      description:done.length&&done.length<sessions.length?
        duration(done)+' min completed · '+(duration(sessions)-duration(done))+' min scheduled · '+sessions.map(s=>s.title).join(' + '):null}:null
    const goal={...state.nutrition,india:true,indianOnly:true,areas:[...new Set(state.goals.flatMap(g=>g.demo&&state.archived.length?[]:g.areas))]}
    return food.day(goal,session,daysBetween(goal.start,date),date,cal.dates.filter(d=>d<date).length,slot)
  }
  return {shift,daysBetween,calendar,menu,migrate,review,training,indian,setIds,localProfile}
})()
if(typeof module!=='undefined')module.exports=SharedCoach
