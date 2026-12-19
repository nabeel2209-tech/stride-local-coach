const Guidance=(()=>{
  const {references}=typeof module==='undefined'?Knowledge:require('./knowledge.js')
  const indexed=Object.values(references).map(record=>({
    record,
    terms:new Set((record.title+' '+record.finding).toLowerCase().match(/[a-z]{4,}/g))
  }))
  function retrieve(goal,topics,priority=[],limit=6){
    const tokens=(goal.name||'').toLowerCase().match(/[a-z]{4,}/g)||[]
    const explicit=new Set(goal.aiEvidence||[])
    const scored=[]
    for(const {record,terms} of indexed){
      if(record.id==='elastic' && goal.equipment!=='bands')continue
      const rank=priority.indexOf(record.id)
      const match=record.topics?.some(t=>topics.includes(t))
      if(rank<0 && !match)continue
      const overlap=tokens.filter(t=>terms.has(t)).length
      const score=(rank>=0?100-rank:0)+Number(explicit.has(record.id))*20+overlap*3
      scored.push({id:record.id,score})
    }
    return scored.sort((a,b)=>b.score-a.score).slice(0,limit).map(r=>r.id)
  }
  function workout(goal,area,previous){
    const priority=[]
    if(previous?.effort==='Hard')priority.push('recovery')
    if(['strength','legs','shoulders'].includes(area))priority.push('restDuration')
    if(goal.priority==='strength')priority.push('order','strength')
    if(goal.equipment==='bands'&&['shoulders','posture'].includes(area))priority.push('elastic')
    if(area==='power')priority.push('jumpSpecific','concurrent')
    if(area==='balance')priority.push('taskBalance')
    if(area==='mobility')priority.push('stretch','retention')
    if(area==='grip' && /climb|boulder/i.test(goal.name||''))priority.push('climb')
    if(area==='running')priority.push('runLoad','pace')
    if(area==='hiking')priority.push('hike')
    if(area==='composition')priority.push('leanMass','aerobicBody')
    return retrieve(goal,[area],priority,4)
  }
  function meal(goal,endurance,strength){
    const topics=[]
    if(endurance)topics.push('enduranceFood')
    if(strength)topics.push('muscleFood','nutrition')
    if(['vegan','vegetarian'].includes(goal.diet))topics.push('plantFood')
    const priority=['food']
    if(endurance)priority.push('carbPerformance')
    if(strength)priority.push('timing')
    return retrieve(goal,topics,priority,5)
  }
  return {retrieve,workout,meal}
})()
if(typeof module!=='undefined')module.exports=Guidance
