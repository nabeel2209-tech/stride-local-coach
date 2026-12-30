// Calendar dates only. Count a session on the date it was logged as completed.
const Progress=(()=>{
  const {shift}=typeof module==='undefined'?SharedCoach:require('./coach')
  const food=typeof module==='undefined'?Nutrition:require('./nutrition')
  const sum=logs=>logs.reduce((n,s)=>n+Number(s.minutes),0)
  function trend(goal,end,days=7){
    if(![7,28].includes(days))throw RangeError('Choose 7 or 28 days')
    const start=shift(end,1-days),step=days===7?1:7
    const all=goal.logs.filter(s=>s.completed&&s.completed<=end).slice().sort((a,b)=>a.completed.localeCompare(b.completed))
    const logs=all.filter(s=>s.completed>=start)
    const previous=all.filter(s=>s.completed>=shift(start,-days)&&s.completed<start)
    const buckets=Array.from({length:days/step},(_,i)=>{
      const from=shift(start,i*step),to=shift(from,step-1)
      const entries=logs.filter(s=>s.completed>=from&&s.completed<=to)
      return {from,to,sessions:entries.length,minutes:sum(entries)}
    })
    const effort=['Easy','Moderate','Hard'].map(label=>({label,count:logs.filter(s=>s.effort===label).length}))
    // Never compare different activities just because both happen to use kilometres.
    const series=new Map()
    for(const s of logs){
      if(!s.unit||s.metric==null||String(s.metric).trim()===''||!Number.isFinite(Number(s.metric)))continue
      const key=JSON.stringify([s.area||s.title,s.unit])
      if(!series.has(key))series.set(key,{label:s.title,unit:s.unit,values:[]})
      series.get(key).values.push({date:s.completed,value:Number(s.metric)})
    }
    return {start,end,buckets,effort,series:[...series.values()],sessions:logs.length,minutes:sum(logs),
      activeDays:new Set(logs.map(s=>s.completed)).size,previous:previous.length?sum(previous):null,
      totalMinutes:sum(all),completed:all.length,planned:goal.days*goal.weeks}
  }
  function diary(nutrition,start,end){
    const dates=[...new Set(nutrition.intake.filter(r=>!r.planned&&r.date>=start&&r.date<=end).map(r=>r.date))]
    const totals=dates.map(date=>food.sumMeals(food.diary(nutrition,date)))
    return {days:dates.length,average:dates.length?Object.fromEntries(['kcal','protein','carbs','fat'].map(key=>
      [key,Math.round(totals.reduce((sum,r)=>sum+r[key],0)/dates.length)])):null}
  }
  return {trend,diary}
})()
if(typeof module!=='undefined')module.exports=Progress
