// Derive a display-only view of the prescribed steps. Logged time can differ.
const Routine=(()=>{
  const training=typeof module==='undefined'?Training:require('./training')
  const cardio=new Set(['walking','running','hiking','cycling','swimming','rowing'])
  const skills=new Set(['sprint','badminton','tennis','basketball','soccer','coordination','balance'])
  const defaults={
    'Warm-up':'warm',Cardio:'cardio',Core:'core',Stretch:'stretch',Strength:'strength',
    Footwork:'skills',Balance:'skills',Mobility:'skills',Yoga:'skills',Pilates:'skills',Power:'cardio'
  }
  function category(session,i){
    if(i===0)return 'Warm-up'
    if(i===session.steps.length-1)return 'Stretch'
    const name=session.steps[i][0],exercise=training.byName.get(name)
    const area=session.area
    if(exercise?.category==='cardio'||(cardio.has(area)&&i===1&&!exercise))return 'Cardio'
    if(area==='yoga')return 'Yoga'
    if(area==='pilates')return 'Pilates'
    if(area==='mobility'||exercise?.category==='stretching')return 'Mobility'
    if(area==='core'||exercise?.primaryMuscles.includes('abdominals')||/bird dog|dead bug|plank/i.test(name))return 'Core'
    if(exercise?.category==='plyometrics')return 'Power'
    if(skills.has(area)&&!exercise)return area==='balance'?'Balance':'Footwork'
    return 'Strength'
  }
  const firstSentence=s=>s.match(/^.*?[.!?](?= |$)/)?.[0]||s
  function describe(s,plan,goal){
    const groups=[],tiles=[]
    let minutes=0
    s.steps.forEach(([name,time,detail],i)=>{
      const label=category(s,i)
      if(groups.at(-1)?.label!==label){
        const part={label,color:defaults[label],index:i,minutes:0,steps:[]}
        groups.push(part)
        if(!tiles.some(t=>t.label===label))tiles.push({label,color:part.color,index:i,minutes:0})
      }
      const section=groups.at(-1)
      section.steps.push({name,time,detail,index:i})
      section.minutes+=time
      tiles.find(t=>t.label===label).minutes+=time
      minutes+=time
    })
    const mains=tiles.slice(1,-1)
    const focus=mains.map(t=>t.label.toLowerCase()).join(' and ')
    const day=s.date&&goal.start&&s.date>=goal.start?1+(Date.parse(s.date)-Date.parse(goal.start))/86400000:1+Math.floor(s.index*7/goal.days)
    const title='Day '+day+(goal.equipment==='gym'?' gym':'')+' routine'
    const when=s.done?'Logged '+s.minutes+' min · '+s.effort+' effort. ':''
    const previous=plan.slice(0,s.index).reverse().find(item=>item.done&&item.area===s.area)
    const context=previous?.effort==='Hard'&&minutes<previous.minutes?
      'This session is shorter because your last '+s.title.toLowerCase()+' session felt hard. ':''
    const summary=when+(s.done?'Planned for ':'About ')+minutes+' minutes. '+context+'Start with a '+tiles[0].minutes+
      '-minute warm-up, then spend '+mains.reduce((sum,t)=>sum+t.minutes,0)+' minutes on '+focus+'. Finish with '+s.steps.at(-1)[0].replace(/^Cool-down$/,'a cool-down')+'.'
    const next=plan[s.index+1]
    const cue=s.steps[1][2]
    const sets=cue.match(/^(\d+ × \d+) controlled reps\. (Rest [^.]+\.)/)
    const isCardio=cardio.has(s.area)
    const interval=cue.match(/^Alternate (1 min|90 seconds) of gentle jogging (?:with|and) (90 seconds|2 minutes) of walking/)
    const coaching=interval?[interval[1]+' jog','Then walk for '+interval[2]+'. Repeat within the cardio block.']:sets?[sets[1]+' reps',s.steps[1][0]+'. '+sets[2]]:
      [isCardio?'Pace':'First move',isCardio?firstSentence(cue):s.steps[1][0]+' · '+s.steps[1][1]+' min']
    const effort=isCardio&&s.area!=='swimming'?['Talk test','Slow down if you can’t speak comfortably.']:
      s.area==='swimming'?['Recovery','Rest at the wall between lengths.']:
      ['Timing','Rest is included in each exercise block.']
    const cards=[coaching,effort,[s.phase||'Plan',s.reason],next?
      ['Next session',!next.date?'Needs a date in Plan':next.title+' · '+new Date(next.date+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})]:
      ['Last session','Review your training history in Progress.']]
    return {title,summary,minutes,tiles,groups,cards}
  }
  return {describe}
})()
if(typeof module!=='undefined')module.exports=Routine
