const Stride = (() => {
  // Each entry describes a reusable session, independently of a user's goal label.
  const guidance=typeof module==='undefined'?Guidance:require('./guidance.js')
  const training=typeof module==='undefined'?Training:require('./training.js')
  const library = {
    arms:['Arm strength','Wall presses · self-resisted curls · narrow wall push-ups','Gentle triceps stretch','curls'],
    glutes:['Hip strength','Glute bridges · standing hip extensions · chair squats','Gentle hip flexor stretch','bridges'],
    calves:['Calf strength','Supported heel raises · seated heel raises · toe raises','Standing calf stretch','raises'],
    swimming:['Pool endurance','Confident swimmers only. Use a lifeguarded pool. Swim short familiar lengths, resting at the wall between lengths. For a first lesson, work with an instructor.','Gentle shoulder stretch','m swum'],
    rowing:['Rowing endurance','Use a rowing machine with familiar technique. Alternate gentle strokes and easy recovery.','Gentle upper back stretch','m rowed'],
    sprint:['Running mechanics','March with arm drive · controlled knee lifts · quick low steps in place','Standing calf stretch','rounds'],
    badminton:['Badminton footwork','Ready stance shifts · short side steps · controlled returns to centre','Supported calf stretch','rounds'],
    tennis:['Tennis movement','Ready stance rehearsal · side steps to a marker · shadow forehands','Cross-body shoulder stretch','rounds'],
    basketball:['Basketball movement','Gentle defensive slides · controlled stops · stationary ball handling','Standing quad stretch','rounds'],
    soccer:['Football movement','Walk through cones · slow dribble turns · lateral taps','Standing calf stretch','rounds'],
    yoga:['Gentle yoga','Mountain pose · supported tree pose · seated side bends','Gentle seated twist','rounds'],
    pilates:['Pilates basics','Pelvic tilts · heel slides · glute bridges','Gentle hip flexor stretch','rounds'],
    composition:['Full-body conditioning','Chair squats · wall push-ups · glute bridges','Supported quad stretch','squats'],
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
    swimming:/swim|freestyle|breaststroke|front crawl|backstroke|butterfly stroke/, rowing:/rowing|ergometer/,
    badminton:/badminton/,basketball:/basketball/,tennis:/tennis/,soccer:/soccer|football/,
    sprint:/sprint|100 ?metre|100 ?meter/,yoga:/yoga/,pilates:/pilates/,
    composition:/lose weight|weight loss|fat loss|lose fat|body recomposition|leaner/,
    arms:/\barms?\b|biceps?|triceps?/,glutes:/glute|booty/,calves:/calves|calf strength/,
    hiking:/trek|hik|mountain trail|backpack|trail walk|climb stairs|stair climb/,
    cycling:/cycl|bike|biking|bicycle|century ride|\bpedal(?:s|ing|ling)?\b/, running:/marathon|\brun|jog|\b(5|10)\s?k\b/,
    legs:/quads|leg strength|(?:bigger|stronger|powerful|strong|muscular) legs?\b|hamstring/, pushing:/push.?up|bench press|chest|tricep/,
    grip:/grip|boulder|climbing|dead[ -]?hang|(?:hang|hold)(?:ing)?\b.{0,30}\b(?:bar|ledge|rings)\b/, posture:/posture|upper back/, coordination:/footwork|dance/,
    shoulders:/shoulder|delt/, core:/\babs\b|core|six.?pack/,
    pulling:/pull.?up|chin.?up|climbing|boulder/, mobility:/flexib|mobil|stretch|\bsplits?\b(?! squat)|(?:touch|reach).{0,14}\btoes\b|range of motion/,
    balance:/balance|stabil|surf|skating|handstand/, power:/jump|\bleap(?:s|ing)?\b|power|explos|volleyball/, walking:/walk|steps|stamina/,
    strength:/strength|strong|muscl|lift|carry|suitcase|bulk|squat|powerlift/
  }
  // A sport mentioned as media, an event to organize or a figurative
  // "run" isn't enough to pick a workout. Keep this check ahead of both
  // the keyword matcher and model suggestions.
  function needsClarification(text){
    const t=text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
    const media=/\b(?:films?|movies?|series|episodes?|tv|documentar(?:y|ies)|netflix|anime|reading|gaming|coding|streaming)\b/
    const sport=/\b(?:tennis|soccer|football|basketball|badminton|cycling|golf|swimming|running|marathon|racing)\b/
    const physical=/\b(?:real world|on court|at the gym|in person|physical training|running pace|run(?:ning)? (?:a )?\d+\s*(?:km?|miles?|metres?))\b/
    const training=/\b(?:workouts?|training for|train for|prepare for|practice my)\b/
    if(physical.test(t))return false

    // Distinguish managing an activity from training for one. A running
    // club is also a group of runners, so don't treat that noun as a verb.
    const object=t.match(/\b(?:run|running) (?!club\b)(?:(?:an?|the|my|our|this|their) )?(.+)/)?.[1]
    if(object&&!training.test(t)){
      if(/^(?:\w+ ){0,3}(?:scripts?|code|programs?|software|meetings?|business|clubs?|society|campaign|office|server|tests?|channel|website|school|startup|errands)\b/.test(object))return true
      const athletic=/\b(?:races?|marathons?|ultramarathon|miles?|km|kilomet\w+|laps?|sprint|trail|track|distance|pace|relay|ultra|park\s?run|runs?|jog|triathlon|\d+\s*k(?:m)?|faster|further|longer|minutes?|hours?|daily|week)\b/
      if(/\b(?:run|running) (?:an?|the|my|our)\b/.test(t)&&!athletic.test(object))return true
    }
    if(!sport.test(t))return false
    if(/\b(?:organize|organise|host|manage|stream|watch|watching|broadcast|commentate on|write about)\b/.test(t)&&!training.test(t))return true
    return (/\bmarathon\b/.test(t)&&media.test(t))||
      /\b(?:video games?|videogames?|console|playstation|xbox|esports?|virtual|gaming|online|simulator|fantasy league)\b/.test(t)
  }
  function clarification(){
    return {clarify:true,areas:['general'],coverage:'foundation',exercises:[],foods:[],evidence:[],
      question:'What physical activity do you want to train for?'}
  }
  function match(text) {
    if(needsClarification(text))return ['general']
    const lower=text.toLowerCase()
    if(/triathlon|ironman/.test(lower))return ['swimming','cycling','running']
    if(/duathlon/.test(lower))return ['running','cycling']
    if(/obstacle course|spartan race/.test(lower))return ['running','grip','pulling']
    if(/handstand/.test(lower))return ['balance','shoulders','core']
    if(/carry.*(groceries|shopping|bags|luggage)/.test(lower))return ['strength','grip','walking']
    const hits=Object.keys(patterns).filter(key=>patterns[key].test(lower))
    if(!hits.length)return [training.inferArea(text)]
    const support={composition:['walking'],sprint:['legs'],swimming:['pulling'],rowing:['legs'],basketball:['power','coordination'],tennis:['coordination','core'],badminton:['balance','coordination'],soccer:['coordination','sprint']}
    return [...new Set([...hits,...(support[hits[0]]||[])])].slice(0,3)
  }
  function reconcile(text,suggestions){
    if(needsClarification(text))return ['general']
    const matched=match(text)
    const narrow=['arms','glutes','calves','shoulders','core','legs','pushing','pulling','grip','posture']
    if(matched.length===1 && narrow.includes(matched[0]))return matched
    const explicit=matched.filter(a=>a!=='general')
    const valid=suggestions.filter(a=>Object.hasOwn(library,a) && (a!=='general'||!explicit.length))
    return [...new Set([...explicit,...valid])].slice(0,3)
  }
  const {references}=typeof module==='undefined'?Knowledge:require('./knowledge.js')
  const menu=typeof module==='undefined'?Nutrition:require('./nutrition.js')
  const aerobic=['swimming','rowing','hiking','running','walking','cycling']
  const lifting=['arms','glutes','calves','composition','legs','pushing','grip','posture','strength','shoulders','core','pulling','power']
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
    legs:['Goblet squat with a dumbbell','Light dumbbell hip hinge','Supported calf raises'],
    grip:['Light dumbbell suitcase hold and release','Finger spreads','Towel squeezes'],
    pushing:['Dumbbell floor press','Light seated press','Wall push-ups'],
    strength:['Goblet squat with a dumbbell','Supported dumbbell row','Dumbbell floor press'],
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
  function session(goal,index,rows,choices) {
    const area=selectArea(goal,index,rows)
    const [title,work,stretch,unit]=library[area]
    const history=goal.logs.filter(log=>log.area===area && log.index<index)
    const previous=history.at(-1)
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
    const refs=guidance.workout(goal,area,previous)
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
    const sequence=rows.filter(r=>r.area===area).length+(goal.variant==='alternate'?1:0)
    const variant=sequence%2
    if(!choices.has(area))choices.set(area,{
      main:training.rank(goal,area),stretches:training.rank(goal,area,'stretch')
    })
    const {main,stretches}=choices.get(area)
    const pick=pool=>pool.length?pool[pool[0].pin?0:sequence%pool.length].e:null
    const cooldown=pick(stretches)
    const selectedIds=[]
    if(active){
      refs.push('pace')
      let instruction=work
      if(area==='running'){
        refs.push('run')
        const ready=history.length>=3 && history.slice(-3).every(log=>['Easy','Moderate'].includes(log.effort))
        if(beginner){
          instruction=ready?'Alternate 90 seconds of gentle jogging and 2 minutes of walking. Return to the shorter interval if needed.':'Alternate 1 min of gentle jogging with 90 seconds of walking. Walk any remaining time.'
          if(ready && previous.effort==='Easy' && minutes>previous.minutes){
            instruction='Keep the 1 min jog and 90 second walk intervals while trying the longer duration.'
          }
        } else {
          instruction=variant && previous?.effort!=='Hard'?'Alternate 3 minutes steady and 2 minutes easy, then jog easily for the remaining time.':'Run easily on familiar terrain. Walk whenever needed.'
        }
      }
      if(area==='hiking'){
        refs.push('hike')
        instruction=goal.terrain==='flat'?'Use a flat route with short brisk sections. This leaves hills and descents to practice separately.':'Alternate easy climbs and controlled descents on a familiar gentle slope. Practice without adding pack weight.'
      }
      if(variant && !['running','swimming'].includes(area) && previous?.effort!=='Hard')instruction+=' Alternate steady and easier sections every few minutes.'
      if(goal.distance && area===goal.areas[0]){
        const latest=Number(previous?.metric)||goal.distance
        const duration=Number(previous?.metric)?previous.minutes:goal.baseline
        const estimate=Number((latest*minutes/duration).toFixed(2))
        instruction+=' At your last reported pace this session would cover about '+estimate+' '+unit+'. Let effort set the pace.'
      }
      const drill=pick(main)
      if(drill)selectedIds.push(drill.id)
      steps.push([drill?.name||title,block,instruction+(area==='swimming'?' Recover fully at the wall.':' Slow down if you cannot speak comfortably.')])
    } else {
      let exercises=variant && alternatives[area]?alternatives[area]:work.split(' · ')
      if(goal.equipment==='dumbbells' && weights[area] && !variant)exercises=weights[area]
      if(goal.equipment!=='dumbbells')exercises=exercises.map(x=>x.replace('light bottle lateral raises','unweighted lateral raises').replace('supported light backpack rows','prone elbow pulls'))
      exercises=training.choose(goal,area,sequence,exercises,main)
      const isLift=lifting.includes(area)
      if(isLift)refs.push('strength')
      if(['strength','shoulders','pulling'].includes(area))refs.push('muscle')
      if(['balance','coordination'].includes(area))refs.push('balance')
      if(area==='power')refs.push('concurrent')
      const sets=references.strength.values.sets
      const afterHard=previous?.effort==='Hard'
      const rounds=beginner||block<10||afterHard?1:block>=21 && goal.priority!=='endurance'?sets[1]:sets[0]
      const baseReps=beginner?5:phase==='Practice'?8:6
      const reps=goal.priority==='endurance' && previous?.effort!=='Hard'?baseReps+2:baseReps
      if(!exercises.length)exercises=['Gentle movement break']
      if(goal.priority==='strength' && isLift && !refs.includes('order'))refs.push('order')
      const count=Math.min(exercises.length,Math.floor(block/2))
      for(let i=0;i<count;i++){
        const time=Math.floor(block/count)+(i<block%count?1:0)
        const movement=training.byName.get(exercises[i])
        if(movement)selectedIds.push(movement.id)
        let cue='Move slowly through a comfortable range. Pause often and use support for balance.'
        if(movement?.category==='stretching')cue='Hold gently within a comfortable range. Switch sides as needed.'
        else if(movement?.category==='plyometrics')cue='Use low, controlled efforts with full recovery between attempts. Stop when landings lose control.'
        else if(movement?.category==='cardio')cue='Keep a conversational pace and recover as needed.'
        else if(isLift && exercises[i]!=='Gentle movement break'){
          const rest=refs.includes('restDuration')||goal.priority==='strength'?'90 seconds or longer':'60–90 seconds'
          cue=rounds+' × '+reps+' controlled reps. Rest '+rest+' as needed. Finish with reps to spare.'
          if(/plank|isometric|hold/i.test(exercises[i]))cue='Use short comfortable holds with full breaks. Breathe normally.'
          if(refs.includes('range'))cue+=' Work through the full range you can control comfortably.'
          if(refs.includes('recovery'))cue+=' Reduce the resistance after the previous hard effort.'
        }
        steps.push([exercises[i],time,cue+' Time includes rest.'])
      }
    }
    refs.push('flex')
    if(cooldown)selectedIds.push(cooldown.id)
    steps.push([cooldown?.name||'Cool-down',cool,(cooldown?'Cool-down':stretch)+'. Ease out slowly. If comfortable, accumulate '+references.flex.values.seconds+' seconds in short holds.'])
    return {title,area,minutes,unit,reason,steps,phase,selectedIds,refs:[...new Set(refs)]}
  }
  function related(topics,offset=0,limit=4){
    const ids=Object.values(references).filter(ref=>ref.topics?.some(t=>topics.includes(t))).map(ref=>ref.id)
    if(!ids.length)return []
    const start=offset%ids.length
    return ids.slice(start).concat(ids.slice(0,start)).slice(0,limit)
  }
  function mealPlan(goal,day,optionSlot=null){
    const last=goal.logs.at(-1)
    if(!day)return menu.day(goal,last||plan(goal)[0])
    const offset=Math.round((new Date(day+'T12:00:00')-new Date(goal.start+'T12:00:00'))/86400000)
    const completed=goal.logs.filter(s=>s.completed===day)
    const calendar=plan(goal)
    const planned=completed.length?null:calendar.find(s=>s.date===day&&!s.done)
    const trainingIndex=new Set(calendar.map(s=>s.done?s.completed:s.date).filter(date=>date&&date<day)).size
    const session=completed.length?{
      sessions:completed,minutes:completed.reduce((sum,s)=>sum+s.minutes,0),
      title:completed.map(s=>s.title+' ('+s.minutes+' min, '+s.effort+')').join(' + '),actual:true
    }:planned
    return menu.day(goal,session,offset,day,trainingIndex,optionSlot)
  }

  function mealOptions(goal,day,slot){
    if(!day||!menu.logSlots.includes(slot))return []
    return mealPlan(goal,day,slot)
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
    const choices=new Map()
    for(let i=0;i<goal.days*goal.weeks;i++){
      const log=goal.logs.find(log=>log.index===i)
      rows.push({...log || session(goal,i,rows,choices),index:i,date:dateString(dateFor(goal,i)),done:Boolean(log)})
    }
    return rows
  }
  return {library,needsClarification,clarification,match,reconcile,related,plan,mealPlan,mealOptions,dateString}
})()
if(typeof module!=='undefined') module.exports=Stride
