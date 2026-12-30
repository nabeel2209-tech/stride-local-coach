// Keep the last bytes we read. Never replace an unreadable diary or a newer
// tab's snapshot with the sample. localStorage has no atomic compare-and-swap.
const StrideStorage=(()=>{
  const main='stride-v2',original='stride-v1',backup='stride-previous'
  const keys=[original,backup,main]
  const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
  const rows=value=>Array.isArray(value)&&value.every(object)
  const library=typeof module==='undefined'?Stride.library:require('./engine').library
  const items=value=>Array.isArray(value)&&value.every(pair=>Array.isArray(pair)&&typeof pair[0]==='string'&&Number.isFinite(Number(pair[1])))
  function food(data){
    for(const name of ['exclude','prefer','regularFoods','regularDishes']){
      const list=data[name]
      if(list!=null&&(!Array.isArray(list)||!list.every(item=>typeof item==='string')))return false
    }
    if(data.usual!=null&&typeof data.usual!=='string')return false
    if(data.intake!==undefined&&(!rows(data.intake)||!data.intake.every(row=>row.items==null||items(row.items))))return false
    const prefs=data.mealPrefs
    return prefs==null||object(prefs)&&Object.values(prefs).every(parts=>rows(parts)&&parts.every(part=>items(part.items)))
  }
  function goal(g){
    return object(g)&&typeof g.name==='string'&&rows(g.logs)&&
      Array.isArray(g.areas)&&g.areas.length>0&&g.areas.every(a=>typeof a==='string'&&Object.hasOwn(library,a))&&
      Number.isFinite(Date.parse(g.start))&&[g.weeks,g.days,g.minutes].every(n=>Number(n)>0&&Number.isFinite(Number(n)))&&
      food(g)
  }
  function decode(raw,legacy=false){
    if(raw===null)return null
    try{
      const data=JSON.parse(raw)
      if(!object(data)||!Array.isArray(data.goals)||!data.goals.length||!data.goals.every(goal)||
        !Number.isInteger(data.active??0)||!data.goals[data.active??0]||
        !Array.isArray(data.archived??[])||!(data.archived??[]).every(goal))return null
      if(legacy)return data.schema===undefined||data.schema===1?data:null
      if(data.schema!==2||!Number.isInteger(data.active)||!Number.isInteger(data.seq)||
        !Array.isArray(data.archived)||!Array.isArray(data.weekdays)||!Number.isFinite(data.dailyLimit)||
        !object(data.nutrition)||!Array.isArray(data.nutrition.intake)||!food(data.nutrition))return null
      return data
    }catch{return null}
  }
  function open(getStorage){
    let db,status='',raw={}
    try{
      db=getStorage()
      raw=Object.fromEntries(keys.map(k=>[k,db.getItem(k)]))
    }catch{status='blocked'}
    const saved=decode(raw[main])
    const legacy=decode(raw[original],true)
    if(!status&&(!saved&&(raw[main]!==null||(!legacy&&raw[original]!==null))))status='unreadable'
    function current(){
      if(status&&status!=='unsaved')return false
      if(keys.some(k=>db.getItem(k)!==raw[k])){
        status='stale'
        return false
      }
      return true
    }
    function put(key,value){
      if(value===null)db.removeItem(key)
      else db.setItem(key,value)
      raw[key]=value
    }
    function save(state){
      try{
        if(!current())return false
        put(main,JSON.stringify(state))
        status=''
        return true
      }catch{status='unsaved';return false}
    }
    // Save the old version before replacement. If the second write fails,
    // recover the previous undo snapshot without touching the current diary.
    function replace(state,previous){
      if(status)return false
      const prior=raw[backup]
      try{
        if(!current()||(previous&&prior!==null&&!decode(prior)))return false
        if(previous)put(backup,JSON.stringify(previous))
        put(main,JSON.stringify(state))
      }catch{
        if(raw[backup]!==prior){
          try{put(backup,prior)}catch{status='stale'}
        }
        return false
      }
      if(!previous){
        try{put(backup,null)}catch{status='stale'}
      }
      return true
    }
    function erase(){
      try{
        for(const key of keys)put(key,null)
        return keys.every(key=>db.getItem(key)===null)
      }catch{status='blocked';return false}
    }
    function changed(key){
      if(key!==null&&!keys.includes(key))return
      try{
        if(db.getItem(main)===null&&(key===null||raw[main]!=null||db.getItem(original)===null))return 'reload'
        current()
      }catch{status='blocked'}
    }
    return {saved,legacy:status?null:legacy,previous:()=>decode(raw[backup]),save,replace,erase,changed,get status(){return status}}
  }
  return {open}
})()
if(typeof module!=='undefined')module.exports=StrideStorage
