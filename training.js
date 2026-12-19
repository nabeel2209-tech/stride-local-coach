const Training=(()=>{
  const {exercises}=typeof module==='undefined'?Catalog:require('./catalog.js')
  const byId=new Map(exercises.map(e=>[e.id,e]))
  const byName=new Map(exercises.map(e=>[e.name,e]))
  // Only explicitly selected movements are eligible for automatic programming.
  const movements={
    legs:['Bodyweight Squat','Chair Squat','Butt Lift (Bridge)','Dumbbell Squat','Goblet Squat','Squats - With Bands','Leg Press','Leg Extensions','Seated Leg Curl','Lying Leg Curls'],
    pushing:['Incline Push-Up','Incline Push-Up Medium','Pushups','Machine Bench Press','Leverage Chest Press','Cable Chest Press','Dumbbell Bench Press','Incline Dumbbell Press'],
    pulling:['Band Pull Apart','Back Flyes - With Bands','Bent Over Two-Dumbbell Row','Seated Cable Rows','One Arm Lat Pulldown','Close-Grip Front Lat Pulldown','Leverage Iso Row','Leverage High Row','Dumbbell Incline Row'],
    shoulders:['Lateral Raise - With Bands','Shoulder Press - With Bands','Dumbbell Scaption','Front Dumbbell Raise','Alternating Deltoid Raise','Side Lateral Raise','Machine Shoulder (Military) Press','Cable Rear Delt Fly','Reverse Machine Flyes','Front Cable Raise'],
    core:['Dead Bug','Alternate Heel Touchers','Bent-Knee Hip Raise','Crunches','Reverse Crunch','Cross-Body Crunch','Pallof Press'],
    grip:['Seated Dumbbell Palms-Down Wrist Curl','Seated Dumbbell Palms-Up Wrist Curl','Cable Wrist Curl','Hammer Curls'],
    arms:['Dumbbell Bicep Curl','Alternate Hammer Curl','Cross Body Hammer Curl','Hammer Curls','Machine Bicep Curl','Machine Triceps Extension','Cable Hammer Curls - Rope Attachment','Triceps Pushdown','Incline Push-Up Close-Grip'],
    glutes:['Glute Kickback','Butt Lift (Bridge)','Bodyweight Squat','Monster Walk','Hip Lift with Band','Dumbbell Squat','Goblet Squat','Leg Press'],
    calves:['Calf Raises - With Bands','Seated Calf Raise','Standing Calf Raises','Calf Press On The Leg Press Machine','Dumbbell Seated One-Leg Calf Raise'],
    posture:['Band Pull Apart','Back Flyes - With Bands','Seated Cable Rows','Reverse Machine Flyes','Leverage Iso Row'],
    strength:['Bodyweight Squat','Incline Push-Up','Dead Bug','Squats - With Bands','Band Pull Apart','Shoulder Press - With Bands','Dumbbell Squat','Bent Over Two-Dumbbell Row','Dumbbell Scaption','Leg Press','Machine Bench Press','Seated Cable Rows']
  }
  const equipment={home:['body only'],bands:['bands','body only'],dumbbells:['dumbbell','body only'],gym:['machine','cable','dumbbell','kettlebells','body only']}
  const needsBench=/Bench|Incline Dumbbell|Over A Bench/
  const moreDemanding=new Set(['Pushups','Bent Over Two-Dumbbell Row','Reverse Crunch','Cross-Body Crunch'])
  function eligible(goal,area){
    const allowed=equipment[goal.equipment]||equipment.home
    const avoid=goal.avoid||[]
    return (movements[area]||[]).map(name=>byName.get(name)).filter(e=>{
      if(!e||!allowed.includes(e.equipment)||avoid.includes(e.id))return false
      if(goal.equipment!=='gym' && needsBench.test(e.name))return false
      if(goal.level!=='Regular' && (moreDemanding.has(e.name)||e.level!=='beginner'))return false
      return true
    }).sort((a,b)=>allowed.indexOf(a.equipment)-allowed.indexOf(b.equipment))
  }
  function choose(goal,area,sequence,defaults){
    const pool=eligible(goal,area)
    const normalized=name=>name.toLowerCase().replace(/s$/,'').replace(/[^a-z]/g,'')
    const excluded=new Set((goal.avoid||[]).map(id=>normalized(byId.get(id)?.name||'')))
    const fallback=defaults.filter(name=>!excluded.has(normalized(name)))
    if(!pool.length)return fallback
    if(goal.equipment==='dumbbells' && sequence%2===0 && !goal.favorites?.length && !goal.avoid?.length && !goal.aiExercise)return fallback
    const offset=sequence%pool.length
    const choices=pool.slice(offset).concat(pool.slice(0,offset))
    const favorite=choices.find(e=>goal.favorites?.includes(e.id))||choices.find(e=>e.id===goal.aiExercise && sequence%2===0)
    const first=favorite||choices[0]
    const result=[...fallback]
    if(goal.equipment==='gym'||goal.equipment==='bands'||favorite||sequence>0||['arms','glutes','calves'].includes(area)){
      result[0]=first.name
      if(area==='strength' && goal.equipment==='gym' && !favorite)return ['Leg Press','Machine Bench Press','Seated Cable Rows'].filter(name=>pool.some(e=>e.name===name)).concat(fallback).slice(0,3)
      const other=choices.find(e=>e!==first && e.primaryMuscles[0]!==first.primaryMuscles[0])
      if(other && area!=='strength')result[1]=other.name
    }
    return [...new Set([...result,...fallback,...choices.map(e=>e.name)])].slice(0,3)
  }
  return {eligible,choose,movements,byName}
})()
if(typeof module!=='undefined')module.exports=Training
