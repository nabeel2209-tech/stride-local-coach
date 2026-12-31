/* exported BrowserCoach */
const BrowserCoach=(()=>{
  const intents={
    hiking:'trekking backpacking over mountain passes with a pack on steep trails',
    pulling:'chin ups pull ups back and lat strength',
    pushing:'bench press push ups chest strength',
    running:'run races marathon distance jogging',
    shoulders:'wide broad shoulders deltoid muscle size',
    composition:'fat loss body recomposition lean physique',
    grip:'bouldering rock climbing grip forearms',
    core:'visible abs six pack trunk stability',
    power:'jump height explosive sports power',
    mobility:'greater flexibility range of motion stretching',
    balance:'steadiness standing on one leg balance',
    coordination:'agility dance footwork change of direction',
    strength:'build muscle gain strength lifting weights'
  }
  async function interpret(name,profile,similarity){
    if(Stride.needsClarification(name))return Stride.clarification()
    const keys=Object.keys(Stride.library)
    const scores=await similarity([name,...keys.map(k=>k+' '+Stride.library[k][0]+' '+(intents[k]||''))])
    const best=scores.indexOf(Math.max(...scores))
    const explicit=Stride.match(name)
    const uncertain=explicit[0]==='general'
    const areas=uncertain && scores[best]>=0.38?[keys[best]]:explicit
    const goal={...profile,name,areas}
    const groups=[]
    const sources=new Set()
    for(const area of areas){
      for(const id of Guidance.workout(goal,area))sources.add(id)
      for(const mode of ['main','stretch']){
        const rows=Training.rank(goal,area,mode).slice(0,mode==='main'?6:3)
        groups.push(rows.map(({e,pin})=>({key:'exercises',id:e.id,text:e.name+' '+e.primaryMuscles.join(' '),pin})))
      }
    }
    const aerobic=areas.some(a=>['cycling','running','walking','hiking','swimming','rowing','sprint','basketball','soccer','tennis','badminton'].includes(a))
    const strength=areas.some(a=>['strength','arms','legs','pushing','pulling','core','shoulders','glutes','power','composition','calves'].includes(a))
    for(const id of Guidance.meal(goal,aerobic,strength))sources.add(id)
    for(const pool of Object.values(Nutrition.candidates(goal,{area:areas[0]}))){
      groups.push(pool.slice(0,4).map(({fdc,label,pin})=>({key:'foods',id:fdc,text:label,pin})))
    }
    if(goal.india||goal.onlyAvailable){
      groups.push(Nutrition.recipeBook(goal).choices.map(({name,parts,score})=>({
        key:'breakfast',id:name,pin:score>=10,text:name+' Indian breakfast '+parts.map(([key])=>typeof key==='number'?Nutrition.india.get(key):key).join(' ')
      })))
    }
    const findings=[...sources].map(id=>({key:'evidence',id,text:Knowledge.references[id].finding}))
    const options=[...groups.flat(),...findings]
    const relevance=await similarity([name,...options.map(item=>item.text)])
    options.forEach((item,i)=>item.score=relevance[i]+Number(Boolean(item.pin))*2)
    const result={areas,exercises:[],foods:[],evidence:[],coverage:uncertain?'foundation':'direct',
      question:'Check your focus, equipment and starting duration.'}
    for(const group of groups){
      if(!group.length)continue
      const winner=group.reduce((a,b)=>a.score>=b.score?a:b)
      if(winner.key==='breakfast')result.breakfast=winner.id
      else result[winner.key].push(winner.id)
    }
    result.evidence=findings.sort((a,b)=>b.score-a.score).slice(0,6).map(x=>x.id)
    return result
  }
  async function runWorker(task,signal){
    const worker=new Worker('./semantic-worker.js',{type:'module'})
    function similarity(texts){
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>fail('Model timeout'),90000)
        function cleanup(){
          clearTimeout(timer)
          signal?.removeEventListener('abort',abort)
        }
        function fail(message){
          cleanup()
          reject(Error(message))
        }
        const abort=()=>fail('Cancelled')
        if(signal?.aborted)return abort()
        signal?.addEventListener('abort',abort)
        worker.onerror=()=>fail('Worker unavailable')
        worker.onmessage=({data})=>{
          cleanup()
          if(!Array.isArray(data)||data.length!==texts.length-1||!data.every(Number.isFinite))reject(Error('Model unavailable'))
          else resolve(data)
        }
        worker.postMessage(texts)
      })
    }
    try{return await task(similarity)}
    finally{worker.terminate()}
  }
  function generate(name,profile,signal){
    if(Stride.needsClarification(name))return Promise.resolve(Stride.clarification())
    return runWorker(similarity=>interpret(name,profile,similarity),signal)
  }
  function foodMatches(query,names,signal){
    return runWorker(async similarity=>{
      const scores=await similarity([query,...names])
      return scores.map((score,i)=>({score,i})).sort((a,b)=>b.score-a.score).slice(0,3).map(r=>r.i)
    },signal)
  }
  return {generate,interpret,foodMatches}
})()
