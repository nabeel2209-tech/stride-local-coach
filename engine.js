const Stride = (() => {
  // Each entry describes a reusable session, independently of a user's goal label.
  const library = {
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
    hiking:/trek|hik|mountain|backpack|trail walk|climb stairs/,
    running:/marathon|\brun|jog|\b(5|10)\s?k\b|race/,
    cycling:/cycl|bike|biking/, shoulders:/shoulder|delt/, core:/\babs\b|core|six.?pack/,
    pulling:/pull.?up|chin.?up|rowing/, mobility:/flexib|mobil|stretch|splits/,
    balance:/balance|stabil/, power:/jump|power|explos/, walking:/walk|steps/,
    strength:/strength|strong|muscl|lift|bulk|squat/
  }
  function match(text) {
    const hits=Object.keys(patterns).filter(key=>patterns[key].test(text.toLowerCase()))
    return hits.length ? hits.slice(0,3) : ['general']
  }
  const meals = {
    mixed: ['Eggs on toast with fruit','Rice, chicken and vegetables','Baked fish with potatoes and greens'],
    vegetarian:['Oats, yogurt and banana','Chickpea rice bowl with cucumber','Dal, roti and curd'],
    vegan:['Oats, soy milk and berries','Tofu, rice and greens','Chickpea curry and roti']
  }
  function session(goal,index) {
    const area=goal.areas[index%goal.areas.length]
    const [title,work,stretch,unit]=library[area]
    const previous=goal.logs.filter(log=>log.area===area && log.index<index).at(-1)
    const active=['hiking','walking','cycling','running'].includes(area)
    const ceiling=Math.min(goal.minutes,goal.baseline)
    let minutes=Math.min(goal.minutes,Math.max(10,previous?.minutes ?? ceiling))
    let reason='Based on your comfortable duration and available time.'
    if(previous?.effort==='Hard'){
      minutes=Math.max(10,minutes-5)
      reason='Your last similar session felt hard. Keep the effort light and take extra breaks.'
    } else if(previous?.effort==='Easy' && minutes<goal.minutes) {
      minutes=Math.min(goal.minutes,minutes+5)
      reason='Your last similar session felt easy. Try a little longer if comfortable.'
    } else if(previous) reason='Repeat your last duration and compare how it feels.'
    const main=active ? work : work+'. Do up to '+(goal.level==='Regular'?8:5)+' controlled reps each, resting between rounds. Finish early if needed.'
    return {title,area,minutes,unit,reason,steps:[
      ['Warm-up',3,area==='cycling'?'Pedal gently.':'March gently and circle your shoulders.'],
      [title,minutes-5,main],
      ['Cool-down',2,stretch+'. Move slowly within a comfortable range.']
    ]}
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
      rows.push({...log || session(goal,i),index:i,date:dateString(dateFor(goal,i)),done:Boolean(log)})
    }
    return rows
  }
  function mealPlan(goal) {
    const last=goal.logs.at(-1)
    const context=last ? 'After your '+last.minutes+' min '+last.title.toLowerCase() : 'For your first training day'
    const long=last && ['running','hiking','cycling','walking'].includes(last.area)
    return {meals:meals[goal.diet],note:context+(long?', pair a carbohydrate source such as rice or potatoes with protein and water.':', include a protein source such as beans or tofu with your meal and drink water.')}
  }
  return {library,match,plan,mealPlan,dateString}
})()
if(typeof module!=='undefined') module.exports=Stride
