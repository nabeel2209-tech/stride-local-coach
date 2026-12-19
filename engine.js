const Stride = (() => {
  // Each entry describes a reusable session, independently of a user's goal label.
  const library = {
    legs: ['Lower-body strength','Chair squats · glute bridges · supported calf raises','Standing quad stretch','squats'],
    pushing: ['Pressing strength','Wall push-ups · shoulder taps against a wall · narrow wall push-ups','Gentle chest stretch','push-ups'],
    grip: ['Grip practice','Towel squeezes · slow finger extensions · gentle towel twists','Gentle forearm stretch','squeezes'],
    posture: ['Upper back control','Wall slides · prone W raises · seated rotations','Gentle chest stretch','wall slides'],
    coordination: ['Footwork practice','Side steps · alternating toe taps · easy backward steps near support','Supported calf stretch','rounds'],
    running: ['Easy run', 'Alternate comfortable jogging and walking. Keep a conversational pace.', 'Standing calf stretch', 'km'],
    hiking: ['Hill practice', 'Walk a gentle slope at a steady pace. Use level ground for recovery.', 'Supported calf stretch', 'm climbed'],
    walking: ['Brisk walk', 'Take a flat route. Switch between brisk and relaxed walking.', 'Standing calf stretch', 'km'],
    cycling: ['Endurance ride', 'Ride on familiar terrain in an easy gear at conversational effort.', 'Standing quad stretch', 'km'],
    strength: ['Full-body strength', 'Chair squats · wall push-ups · glute bridges', 'Standing quad stretch', 'squats'],
    shoulders: ['Shoulder strength', 'Wall slides · light bottle lateral raises · wall push-ups', 'Cross-body shoulder stretch', 'raises'],
    core: ['Core control', 'Bird dogs · dead bugs · glute bridges', 'Gentle kneeling hip flexor stretch', 'dead bugs'],
    pulling: ['Pulling strength', 'Prone W raises · supported light backpack rows · shoulder blade squeezes', 'Gentle overhead reach', 'rows'],
    mobility: ['Mobility flow', 'Shoulder circles · seated rotations · ankle rocks', 'Gentle side reach', 'rounds'],
    balance: ['Steady footing', 'Supported weight shifts · heel-to-toe walks beside a wall · supported calf raises', 'Supported calf stretch', 'rounds'],
    power: ['Leg strength base', 'Chair squats · calf raises · glute bridges', 'Standing quad stretch', 'squats'],
    general: ['Movement basics', 'Easy marching · chair squats · wall push-ups', 'Gentle side reach', 'rounds']
  }
  const patterns = {
    hiking:/trek|hik|mountain trail|backpack|trail walk|climb stairs/,
    cycling:/cycl|bike|biking|bicycle/, running:/marathon|\brun|jog|\b(5|10)\s?k\b/,
    legs:/glute|quads|leg strength|bigger legs|hamstring/, pushing:/push.?up|bench press|chest|tricep/,
    grip:/grip|boulder|climbing/, posture:/posture|upper back/, coordination:/footwork|soccer|football|badminton|tennis|dance/,
    shoulders:/shoulder|delt/, core:/\babs\b|core|six.?pack/,
    pulling:/pull.?up|chin.?up|rowing|climbing|boulder/, mobility:/flexib|mobil|stretch|splits/,
    balance:/balance|stabil|surf|skating|handstand/, power:/jump|power|explos|basketball|volleyball/, walking:/walk|steps|stamina/,
    strength:/strength|strong|muscl|lift|carry|suitcase|bulk|squat/
  }
  function match(text) {
    const hits=Object.keys(patterns).filter(key=>patterns[key].test(text.toLowerCase()))
    return hits.length ? hits.slice(0,3) : ['general']
  }
  function reconcile(text,suggestions){
    const matched=match(text)
    const narrow=['shoulders','core','legs','pushing','pulling','grip','posture']
    if(matched.length===1 && narrow.includes(matched[0]))return matched
    const explicit=matched.filter(a=>a!=='general')
    const valid=suggestions.filter(a=>Object.hasOwn(library,a) && (a!=='general'||!explicit.length))
    return [...new Set([...explicit,...valid])].slice(0,3)
  }
  const {references}=typeof module==='undefined'?Knowledge:require('./knowledge.js')
  const menu=typeof module==='undefined'?Nutrition:require('./nutrition.js')
  const aerobic=['hiking','running','walking','cycling']
  const lifting=['legs','pushing','grip','posture','strength','shoulders','core','pulling','power']
  const alternatives={
    legs:['Supported split squats','Side steps','Hip hinges'],
    pushing:['Standing wall presses','Incline wall push-ups','Wall slides'],
    grip:['Gentle towel twists','Towel squeezes','Finger spreads'],
    posture:['Shoulder blade squeezes','Shoulder rolls','Prone Y raises'],
    coordination:['March in place','Heel taps','Side steps around a marker'],
    strength:['Supported split squats','Incline push-ups against a wall','Bird dogs'],
    shoulders:['Prone W raises','Wall push-ups','Slow wall slides'],
    core:['Heel taps','Bird dogs','Alternating bent-knee lifts'],
    pulling:['Shoulder blade squeezes','Prone Y raises','Prone W raises'],
    power:['Supported step-ups','Sit-to-stands','Supported heel raises'],
    mobility:['Ankle circles','Seated side bends','Shoulder rolls'],
    balance:['Supported heel-to-toe stance','Supported side steps','Supported knee lifts'],
    general:['Easy side steps','Wall push-ups','Chair sit-to-stands']
  }
  const weights={
    legs:['Goblet squat','Light dumbbell hip hinge','Supported calf raises'],
    grip:['Light dumbbell suitcase hold and release','Finger spreads','Towel squeezes'],
    pushing:['Dumbbell floor press','Light seated press','Wall push-ups'],
    strength:['Goblet squat','Supported dumbbell row','Dumbbell floor press'],
    shoulders:['Light dumbbell lateral raise','Seated dumbbell press','Supported reverse fly'],
    pulling:['Supported dumbbell row','Light hammer curl','Prone W raise']
  }
  function selectArea(goal,index,rows){
    const slots=goal.areas
    const primary=slots[0]
    const position=index%goal.days
    let area=slots[index%slots.length]
    if(goal.days>=3 && position===0)area=primary
    if(goal.days>=3 && position===1 && slots.length>1)area=slots[1]
    if(goal.days>=3 && position===2)area=slots[2]||primary
    const previous=rows.at(-1)
    const gap=Math.floor(index*7/goal.days)-Math.floor((index-1)*7/goal.days)
    if(previous && gap<=references.run.values.recoveryDays){
      if(area==='running' && previous.area==='running')return 'mobility'
      if(lifting.includes(area) && lifting.includes(previous.area))return 'mobility'
    }
    return area
  }
  function session(goal,index,rows) {
    const area=selectArea(goal,index,rows)
    const [title,work,stretch,unit]=library[area]
    const previous=goal.logs.filter(log=>log.area===area && log.index<index).at(-1)
    const week=Math.floor(index/goal.days)
    const beginner=goal.level==='New'
    const active=aerobic.includes(area)
    const event=goal.event && goal.weeks>=4 && week===goal.weeks-1 && active && !beginner && ['running','cycling'].includes(area)
    const phase=event?'Taper':week===0?'Foundation':week%4===3?'Consolidate':'Practice'
    const ceiling=Math.min(goal.minutes,goal.baseline)
    let minutes=Math.min(goal.minutes,Math.max(10,previous?.minutes ?? ceiling))
    let reason='Starts from your comfortable duration and time limit.'
    if(previous?.effort==='Hard'){
      minutes=Math.max(10,minutes-5)
      reason='Last time felt hard. Use a lighter effort and take extra breaks.'
    } else if(previous?.effort==='Easy' && minutes<goal.minutes && phase!=='Consolidate'){
      minutes=Math.min(goal.minutes,minutes+5)
      reason='Last time felt easy. Try up to five more minutes if comfortable.'
    } else if(previous) reason='Repeat the duration within your available time.'
    const refs=[]
    if(area==='mobility' && rows.at(-1)?.area==='running')refs.push('run')
    if(event){
      const [min,max]=references.taper.values.reductionPercent
      minutes=Math.max(10,Math.round(ceiling*(1-(min+max)/200)))
      minutes=Math.min(minutes,previous?.effort==='Hard'?Math.max(10,previous.minutes-5):goal.minutes)
      refs.push('taper')
      reason='Shorter event-week practice based on your starting duration. This is a planning estimate.'
    }
    const warm=minutes>=20?5:3
    const cool=minutes>=20?3:2
    const block=minutes-warm-cool
    const steps=[['Warm-up',warm,area==='cycling'?'Pedal gently.':active?'Walk easily on level ground.':'March gently, then rehearse the first movement without load.']]
    const variant=(rows.filter(r=>r.area===area).length+(goal.variant==='alternate'?1:0))%2
    if(active){
      refs.push('pace')
      let instruction=work
      if(area==='running'){
        refs.push('run')
        instruction=beginner?'Alternate 1 min of gentle jogging with 90 seconds of walking. Walk any remaining time.':'Run easily on familiar terrain. Walk whenever needed.'
      }
      if(area==='hiking'){
        refs.push('hike')
        instruction=goal.terrain==='flat'?'Use a flat route with short brisk sections. This leaves hills and descents to practice separately.':'Alternate easy climbs and controlled descents on a familiar gentle slope. Practice without adding pack weight.'
      }
      if(variant && area!=='running')instruction+=' Alternate steady and easier sections every few minutes.'
      steps.push([title,block,instruction+' Slow down if you cannot speak comfortably.'])
    } else {
      let exercises=variant?alternatives[area]:work.split(' · ')
      if(goal.equipment==='dumbbells' && weights[area] && !variant)exercises=weights[area]
      if(goal.equipment!=='dumbbells')exercises=exercises.map(x=>x.replace('light bottle lateral raises','unweighted lateral raises').replace('supported light backpack rows','prone elbow pulls'))
      const isLift=lifting.includes(area)
      if(isLift)refs.push('strength')
      if(['strength','shoulders','pulling'].includes(area))refs.push('muscle')
      if(['balance','coordination'].includes(area))refs.push('balance')
      if(area==='power')refs.push('concurrent')
      const sets=references.strength.values.sets
      const rounds=beginner||block<10||previous?.effort==='Hard'?1:block>=21?sets[1]:sets[0]
      const reps=beginner?5:phase==='Practice'?8:6
      const count=Math.min(exercises.length,Math.floor(block/2))
      for(let i=0;i<count;i++){
        const time=Math.floor(block/count)+(i<block%count?1:0)
        const cue=isLift?rounds+' × '+reps+' controlled reps. Rest 60–90 seconds as needed. Finish with reps to spare.':'Move slowly through a comfortable range. Pause often and use support for balance.'
        steps.push([exercises[i],time,cue+' Time includes rest.'])
      }
    }
    refs.push('flex')
    steps.push(['Cool-down',cool,stretch+'. Ease out slowly. If comfortable, accumulate '+references.flex.values.seconds+' seconds in short holds.'])
    return {title,area,minutes,unit,reason,steps,phase,refs}
  }
  function mealPlan(goal,day){
    const last=goal.logs.at(-1)
    if(!day)return menu.day(goal,last||plan(goal)[0])
    const offset=Math.round((new Date(day+'T12:00:00')-new Date(goal.start+'T12:00:00'))/86400000)
    const session=goal.logs.findLast(s=>s.completed===day)||plan(goal).find(s=>s.date===day)
    return menu.day(goal,session,Math.max(0,offset))
  }

  function dateFor(goal,index) {
    const date=new Date(goal.start+'T12:00:00')
    date.setDate(date.getDate()+Math.floor(index*7/goal.days))
    return date
  }
  function dateString(date) {
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
  }
  function plan(goal) {
    const rows=[]
    for(let i=0;i<goal.days*goal.weeks;i++){
      const log=goal.logs.find(log=>log.index===i)
      rows.push({...log || session(goal,i,rows),index:i,date:dateString(dateFor(goal,i)),done:Boolean(log)})
    }
    return rows
  }
  return {library,match,reconcile,plan,mealPlan,dateString}
})()
if(typeof module!=='undefined') module.exports=Stride
