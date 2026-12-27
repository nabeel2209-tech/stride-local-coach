const Training=(()=>{
  const {exercises}=typeof module==='undefined'?Catalog:require('./catalog.js')
  const byId=new Map(exercises.map(e=>[e.id,e]))
  const byName=new Map(exercises.map(e=>[e.name,e]))
  const equipment={
    home:['body only'],bands:['bands','body only'],dumbbells:['dumbbell','body only'],
    gym:[...new Set(exercises.map(e=>e.equipment))]
  }
  const lower=['quadriceps','glutes','hamstrings','calves','abductors','adductors']
  const muscles={
    legs:lower,glutes:['glutes'],calves:['calves'],core:['abdominals'],arms:['biceps','triceps'],
    pushing:['chest','triceps'],pulling:['lats','middle back','biceps'],grip:['forearms'],
    shoulders:['shoulders'],posture:['middle back','traps','lower back'],
    power:lower,sprint:lower,coordination:lower,badminton:lower,tennis:lower,basketball:lower,
    soccer:lower,pilates:['abdominals','glutes'],balance:lower,swimming:['shoulders','lats'],
    running:lower,walking:lower,cycling:lower,hiking:lower,rowing:['middle back','lats','hamstrings']
  }
  const cardio={running:/running|jogging/i,cycling:/bike|bicycl/i,walking:/walking/i,
    hiking:/stair|step mill|trail/i,rowing:/rowing/i,swimming:/swimming/i}
  const levels={New:0,Regular:1,Advanced:2}
  const difficulty={beginner:0,intermediate:1,expert:2}
  const normalize=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
  const tokens=text=>normalize(text).split(' ').filter(s=>s.length>=3)
  const metadata=exercises.map(e=>({
    e, title:normalize(e.name),words:tokens(e.name),
    setup:/bench|pull.up bar|chin.up bar|squat rack|cable machine|partner|exercise ball|parallel bars/i.test(e.name+' '+e.instructions.join(' ')),
    specialist:/strongman|olympic weightlifting|powerlifting/.test(e.category)
  }))
  function rank(goal,area,mode='main'){
    const gear=equipment[goal.equipment]||equipment.home
    const level=levels[goal.level]??0
    const goalText=normalize(goal.name||'')
    const words=new Set(tokens(goalText))
    const avoided=new Set(goal.avoid)
    const favorites=new Set(goal.favorites)
    const ai=new Map((goal.aiExercises||[goal.aiExercise]).map((id,i)=>[id,100-i*10]))
    const target=muscles[area]
    const evidence=typeof module==='undefined'?Guidance:require('./guidance.js')
    const findings=evidence.workout(goal,area)
    const scored=[]
    for(const {e,title,words:terms,setup,specialist} of metadata){
      if(avoided.has(e.id)||difficulty[e.level]>level)continue
      const exact=title.length>3 && (' '+goalText+' ').includes(' '+title+' ')
      const preferred=favorites.has(e.id)
      const matches=terms.filter(w=>words.has(w)).length
      const relevant=!target || e.primaryMuscles.some(m=>target.includes(m))
      if(mode==='stretch'||['mobility','yoga'].includes(area)){
        if(e.category!=='stretching'||!relevant)continue
      }else if(cardio[area]){
        if(e.category!=='cardio'||!cardio[area].test(e.name))continue
        if(e.id==='Aqua_Jogging'&&area==='running'&&!preferred&&!exact&&!/\b(pool|water|aqua)\b/.test(goalText))continue
      }else{
        if(!relevant)continue
        if(e.category==='stretching')continue
        if(e.category==='cardio' && !['composition','general','coordination','sprint'].includes(area) && !exact)continue
        if(e.category==='plyometrics' && (level===0||!['power','sprint','basketball','soccer','coordination','badminton','tennis'].includes(area)&&!exact&&!preferred))continue
        if(specialist && (level<2||!preferred&&!exact&&!goalText.includes(e.category)))continue
      }
      // A sport implies its own equipment only during that sport's main drill.
      const sportSetup=mode==='main'&&cardio[area]&&e.category==='cardio'&&e.equipment==='other'
      if(!gear.includes(e.equipment)&&!sportSetup)continue
      if(goal.equipment!=='gym' && setup)continue
      if(level===0 && /behind the neck|decline push|headstand|handstand|chin.up|pull.up|muscle.up|neck|partner|hanging|one.arm push/i.test(e.name))continue
      if(/partner/i.test(e.name) && !preferred)continue
      if(e.primaryMuscles.includes('neck') && !exact && !preferred)continue
      if(!e.instructions.length && !preferred && !exact)continue
      let score=matches*15+Number(exact)*180+Number(preferred)*300+(ai.get(e.id)||0)
      if(goal.equipment!=='gym' && e.equipment===gear[0])score+=12
      if(goal.equipment==='gym' && ['machine','cable'].includes(e.equipment))score+=5
      if(e.category==='strength')score+=5
      if(e.category==='plyometrics' && area==='power')score+=12
      if(/squat|chest press|leg press|lateral raise|bicep curl|lat pulldown|seated cable rows|bridge|dead bug/i.test(e.name))score+=5
      if(area==='legs' && e.name==='Goblet Squat')score+=2
      if(findings.includes('unilateral') && /one leg|single leg|single arm|one arm|unilateral/.test(goalText) && /one|single/.test(title))score+=25
      if(findings.includes('jumpSpecific') && /jump/.test(goalText) && /jump/.test(title))score+=18
      if(findings.includes('elastic') && e.equipment==='bands')score+=10
      if(findings.includes('order') && /press|squat|row|deadlift|pulldown/i.test(e.name))score+=6
      if(e.level==='beginner')score+=2
      scored.push({e,score,fixed:preferred||exact,pin:preferred||exact||ai.has(e.id)})
    }
    return scored.sort((a,b)=>b.score-a.score||a.e.name.localeCompare(b.e.name))
  }
  function eligible(goal,area,mode){
    return rank(goal,area,mode).map(item=>item.e)
  }
  function choose(goal,area,sequence,defaults,ranked=rank(goal,area)){
    const blocked=new Set((goal.avoid||[]).map(id=>normalize(byId.get(id)?.name||'').replace(/s$/,'')))
    const fallback=defaults.filter(name=>!blocked.has(normalize(name).replace(/s$/,'')))
    const sport=['sprint','tennis','basketball','soccer','badminton','balance','coordination','pilates','yoga'].includes(area)
    const chosen=[]
    const seen=new Set()
    const pool=ranked.filter(r=>!r.pin)
    const offset=pool.length?(sequence*2)%pool.length:0
    const pinned=ranked.filter(r=>r.pin)
    const rotate=sequence%3===2 && pool.length && pinned.length>=3
    const ordered=pinned.filter((r,i)=>!rotate||r.fixed||i<2).concat(pool.slice(offset),pool.slice(0,offset))
    for(const {e,pin} of ordered){
      const muscle=e.primaryMuscles[0]
      if(seen.has(muscle)&&!pin&&['strength','composition','general','legs'].includes(area))continue
      seen.add(muscle)
      chosen.push(e.name)
      if(chosen.length===(sport?1:3))break
    }
    if(sport)return [...new Set([...fallback.slice(0,2),...chosen,...fallback])].slice(0,3)
    return [...new Set([...chosen,...fallback])].slice(0,3)
  }
  function inferArea(text){
    const title=normalize(text)
    const hit=metadata.filter(m=>m.title.length>=4 && (' '+title+' ').includes(' '+m.title+' ')).sort((a,b)=>b.title.length-a.title.length)[0]
    if(!hit)return 'general'
    if(hit.e.category==='stretching')return 'mobility'
    const muscle=hit.e.primaryMuscles[0]
    return ['arms','calves','glutes','legs','core','shoulders','grip','pushing','pulling','posture'].find(key=>muscles[key].includes(muscle))||'general'
  }
  return {inferArea,rank,eligible,choose,byName,byId}
})()
if(typeof module!=='undefined')module.exports=Training
