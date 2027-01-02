const MealPhoto=(()=>{
  const sides=['sambar','coconut chutney','peanut chutney']
  const south=['idli','dosa','masala dosa','vada','uttapam','pesarattu','upma','pongal']
  // Frozen Day 2 baseline for paired evaluation only. The app uses review().
  function analyse(scores){
    if(!scores?.length)throw Error('Image analysis unavailable')
    const [full,...tiles]=scores
    const primary=full[0][0]
    const votes=new Map()
    for(const row of tiles){
      const [key,score]=row[0]
      if(key==='other'||score<.22)continue
      votes.set(key,(votes.get(key)||0)+1)
    }
    const selected=[]
    if(primary!=='other'&&full[0][1]>=.235)selected.push(primary)
    for(const [key,count] of [...votes].sort((a,b)=>b[1]-a[1])){
      if(!selected.length||selected.length===4||selected.includes(key))continue
      const strong=tiles.some(r=>r[0][0]===key&&r[0][1]-r[1][1]>.012)
      if((count>=2&&strong)||count>=3)selected.push(key)
    }
    const options=[...new Set([...selected,...votes.keys(),...(south.includes(primary)?sides:[]),...full.slice(0,6).map(r=>r[0])])].filter(k=>k!=='other')
    // Coarse frame coverage is only a serving-size hint, not a weight measurement.
    function serving(key){
      const coverage=(votes.get(key)||0)/Math.max(1,tiles.length)
      const multiple=['idli','vada','roti','poori','boiled egg','bread','samosa']
      const pieces=[...multiple,'dosa','masala dosa','banana','apple','orange','mango','uttapam','naan','paratha','pesarattu','pizza']
      if(pieces.includes(key))return (multiple.includes(key)?coverage>=.6?3:coverage>=.3?2:1:1)+' '+key
      if(key==='sambar'&&!coverage)return '1 katori sambar'
      if(key.includes('chutney'))return '2 tbsp '+key
      if(['coffee','chai'].includes(key))return '1 cup '+key
      if(['chicken biryani','veg biryani'].includes(key))return (coverage<.35?150:300)+' g '+key
      return (coverage>=.65?225:coverage>=.3?150:100)+' g '+key
    }
    return {selected,options,serving}
  }
  const family=name=>({'masala dosa':'dosa','peanut chutney':'chutney','coconut chutney':'chutney','dal tadka':'dal'}[name]||name)
  function baseReview({scores,neighbors}){
    if(!scores?.[0]?.length||!neighbors?.length)throw Error('Missing image results')
    const [whole,...tiles]=scores
    const [top,similarity]=whole[0]
    const negative=whole.find(([name])=>name==='other')?.[1]??-1
    const nearest=neighbors.slice(0,4)
    const empty=nearest[0].labels.length===0
    const isBackground=top==='other'||similarity<.235||negative>=similarity-.008||
      (empty&&nearest[0].score>=.70)||tiles.filter(r=>r[0][0]==='other').length>=7
    if(isBackground)return {selected:[],options:[],uncertain:true,background:true}
    const parser=typeof module==='undefined'?FoodText:require('./food-text')
    const eligible=name=>{
      const p=parser.parse(name,true)
      return p.parts.length&&!p.unknown.length
    }
    const group=new Map()
    for(const [name,score] of whole){
      if(!eligible(name))continue
      const key=family(name)
      if(!group.has(key))group.set(key,{key,name,score})
    }
    const sides=new Set(['chutney','sambar'])
    // Independent weak cues. Scores are cosine similarities, not probabilities.
    for(const dish of group.values()){
      const votes=tiles.filter(row=>family(row[0][0])===dish.key&&row[0][1]>.23)
      const close=nearest.filter(n=>n.score>=.69&&n.labels.some(k=>family(k)===dish.key))
      dish.tiles=votes.length
      dish.support=close.length
      dish.first=close.includes(nearest[0])
      const prominent=dish.name===top&&similarity>=.30&&dish.support>0
      dish.rank=dish.score+(prominent?0.012:0)+Math.min(3,dish.tiles)*.003+
        close.reduce((n,r,i)=>n+Math.min(.024,(r.score-.65)*.18)/(i+1),0)+(dish.first?0.009:0)
    }
    const ranked=[...group.values()].sort((a,b)=>b.rank-a.rank)
    const mains=ranked.filter(d=>!sides.has(d.key))
    const first=mains[0]
    if(!first)return {selected:[],options:[],uncertain:true}
    const clear=first.support>=2||first.first&&first.score>=similarity-.024||
      first.score>=similarity-.004&&first.score>=.275&&(first.tiles>0||first.score-(mains[1]?.score||0)>.009)
    const selected=clear?[first.name]:[]
    const likelySide=ranked[0]&&sides.has(ranked[0].key)&&ranked[0].score>=similarity-.004
    if(!clear&&likelySide&&ranked[0].tiles>=2)selected.push(ranked[0].name)
    // A mixed reference alone cannot establish a second ingredient or filling.
    if(clear)for(const d of ranked){
      if(d===first||selected.length>=4)continue
      const paired=nearest.some(n=>n.labels.some(k=>family(k)===first.key)&&n.labels.some(k=>family(k)===d.key))
      const corroborated=d.support>=2&&(d.tiles>=1||d.score>=similarity-.032)
      const local=d.tiles>=2&&d.score>=similarity-.023
      if(d.key==='chutney'&&Math.abs((whole.find(([k])=>k==='coconut chutney')?.[1]||0)-
        (whole.find(([k])=>k==='peanut chutney')?.[1]||0))<.008)continue
      if(!sides.has(d.key)&&!d.tiles&&d.score<similarity-.020&&!d.first)continue
      if((paired&&(corroborated||local))||(!paired&&local&&d.tiles>=3&&d.support))selected.push(d.name)
    }
    const options=new Set([...selected,...ranked.slice(0,5).map(d=>d.name)])
    if(south.includes(first.name)||first.name==='appam'){
      for(const k of ['sambar','coconut chutney','peanut chutney'])options.add(k)
    }
    if(first.key==='dosa'){options.add('dosa');options.add('masala dosa')}
    if(['poha','upma'].includes(first.name)){options.add('poha');options.add('upma')}
    return {selected,options:[...options],uncertain:!clear||first.rank-(mains[1]?.rank||0)<.012}
  }
  // Text/image cosine scores only rank alternatives. A section of the
  // plate can support a dish even when the whole frame favours another one.
  function evidence({scores,context,matches}){
    const value=(row,key)=>row.find(([name])=>family(name)===family(key))?.[1]??-1
    const gap=(key,row=context[0])=>row[0][1]-value(row,key)
    const votes=key=>context.slice(1).filter(row=>gap(key,row)<.006&&value(row,key)>.245).length
    const local=key=>scores.slice(1).some(row=>gap(key,row)<.013&&value(row,key)>.23)||votes(key)>0
    const close=matches.slice(0,5).filter(r=>r.score>=.69)
    const support=(key,n=5)=>close.slice(0,n).filter(r=>r.labels.some(k=>family(k)===key)).length
    const winners=key=>context.slice(1).filter(row=>row[0][0]===key&&row[0][1]>.245).length
    return {gap,votes,winners,local,support,close,whole:key=>gap(key,scores[0])}
  }
  const lunch=['rice','roti','dal','paneer curry','chole','poori','curd','rajma curry']
  function lunchDraft({gap,winners,whole,support,local}){
    // Guard against rows of chutney bowls being mistaken for a lunch tray.
    if(gap('thali')>.018||gap('dosa')<.008||support('roti',3)<2)return null
    const mains=lunch.filter(k=>whole(k)<.013&&local(k)||winners(k)>=2&&gap(k)<.025||winners(k)&&support(k,3)||
      support(k,3)>=2&&(whole(k)<.025||gap(k)<.02))
    if(!mains.length)return null
    return mains.sort((a,b)=>whole(a)-whole(b)).slice(0,4)
  }
  function breakfastDraft(main,base,{support,gap,local,whole,votes}){
    const names=[main],key=family(main)
    const combo=key==='idli'||key==='dosa'||key==='vada'
    const mixed=gap('tiffin')<.025||votes('tiffin')>=2
    if(combo&&mixed&&key!=='dosa'){
      for(const k of ['idli','vada']){
        if(k!==key&&(base.some(n=>family(n)===k)||support(k,3)>=2&&whole(k)<.024&&local(k)))names.push(k)
      }
    }
    // Do not assume every breakfast comes with sides. Require visual support
    // plus a compatible plate or neighbouring reference, including for upma.
    const paired=combo&&mixed&&(key!=='vada'||names.includes('idli')||support('sambar',3)>=2)
    if((paired&&support('sambar')&&local('sambar'))||votes('sambar')>=3&&whole('sambar')<.025)names.push('sambar')
    if(paired&&support('chutney')&&(local('chutney')||gap('chutney')<.015)||
       votes('chutney')>=2&&support('chutney')>=2&&gap('chutney')<.012){
      names.push(whole('peanut chutney')<.008&&base.includes('peanut chutney')?'peanut chutney':'coconut chutney')
    }
    return names.slice(0,4)
  }
  function compose(data,base){
    const cues=evidence(data)
    const {close,support,gap,votes,whole}=cues
    const tray=lunchDraft(cues)
    if(tray)return {selected:tray,choices:lunch}
    let main=base.selected[0]
    const top=data.scores[0][0][0]
    if(top==='idli'&&gap('tiffin')<.012&&support('idli'))main='idli'
    if(gap('dosa')<.009&&support('dosa',3)&&whole('dosa')<.026&&top!=='idli'){
      main=top==='masala dosa'?'masala dosa':'dosa'
    }else if(gap('samosa')<.005&&top==='samosa'&&votes('samosa')>=2)main='samosa'
    if(['upma','poha',undefined].includes(main)){
      if(support('poha',3)>=2&&close[0]?.labels.includes('poha')&&votes('poha')>votes('upma'))main='poha'
      else if(votes('upma')>=3&&support('upma')&&whole('upma')<.012)main='upma'
    }
    if(!main||!south.includes(main)){
      return {selected:main===base.selected[0]?base.selected:[main],choices:[]}
    }
    return {selected:breakfastDraft(main,base.selected,cues),choices:['idli','vada',...sides]}
  }
  function pieceEstimate(name,counts){
    const candidates=counts.filter(([k])=>k.startsWith(name+'#'))
    if(!candidates.length)return null
    const [key,score]=candidates[0],one=candidates.find(([k])=>k===name+'#1')
    // Avoid multiplying a serving when several count prompts nearly tie.
    if(!one||score<.24||score-one[1]<.003)return 1
    return Number(key.split('#')[1])
  }
  function review(data){
    const base=baseReview(data)
    if(base.background||!data.context)return base
    const {selected,choices}=compose(data,base)
    const options=[...new Set([...selected,...choices,...base.options])]
    const counts=Object.fromEntries(selected.map(k=>[k,pieceEstimate(k,data.counts)]).filter(([,n])=>n))
    const draft=selected.map(name=>counts[name]?counts[name]+' '+name:name).join(', ')
    return {selected,options,counts,draft,uncertain:base.uncertain||selected.length>1}
  }
  function crops(image){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=224
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    const w=image.naturalWidth,h=image.naturalHeight
    return Array.from({length:10},(_,i)=>{
      const s=i ? .39 : 1
      const x=i?(i-1)%3*(1-s)/2:0,y=i?Math.floor((i-1)/3)*(1-s)/2:0
      ctx.drawImage(image,x*w,y*h,s*w,s*h,0,0,224,224)
      return ctx.getImageData(0,0,224,224).data
    })
  }
  function regionOptions(data,i){
    const parser=typeof module==='undefined'?FoodText:require('./food-text')
    const row=data.scores[i+1]
    if(!row||row[0][0]==='other'&&row[0][1]-row[1][1]>.02)return []
    const extra=data.context?.[i+1]||[]
    const valid=([name,score])=>score>.22&&parser.parse(name,true).parts.length>0
    const names=[...row.filter(valid).slice(0,4),...extra.filter(valid).slice(0,3)]
    return [...new Set(names.map(([name])=>name))]

  }
  function inspectPlate(img,target,data,options,field,add){
    const controls=document.createElement('div')
    controls.className='plateControls'
    const panel=document.createElement('div')
    panel.className='dishMatches'
    panel.setAttribute('aria-live','polite')
    const heading=document.createElement('p')
    const plate=document.createElement('div')
    plate.className='selectRegion'
    img.replaceWith(plate)
    plate.append(img)
    const grid=document.createElement('div')
    grid.className='regionGrid'
    plate.append(grid)
    const buttons=[]
    const show=(title,names,active=-1)=>{
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(active===i)))
      heading.textContent=names.length?title:'No clear match here. Try another area or type the dish.'
      panel.replaceChildren(heading)
      for(const name of names){
        const button=document.createElement('button')
        button.type='button'
        button.textContent='＋ '+name
        button.onclick=()=>{
          const canonical=FoodText.parse(name,true).parts[0]?.name
          if(!canonical)return
          if(FoodText.parse(field.value,true).parts.some(p=>p.name===canonical)){
            heading.textContent='Already in your draft. Change the serving amount below.'
            return
          }
          if(field.form.dataset.pendingPortions){
            heading.textContent='Apply your serving edits before adding more dishes.'
            return
          }
          add(name)
          heading.textContent='Added '+name+'. Check its amount below.'
        }
        panel.append(button)
      }
    }
    const hint=document.createElement('p')
    hint.textContent='Tap a part of your photo for local matches or browse common dishes.'
    target.append(hint,controls,panel)
    for(let i=0;i<9;i++){
      const b=document.createElement('button')
      b.type='button'
      const position=['Top','Middle','Bottom'][Math.floor(i/3)]+' '+['left','centre','right'][i%3]
      b.setAttribute('aria-label','Inspect '+position.toLowerCase())
      b.onclick=()=>show(position+' · possible matches',regionOptions(data,i),i)
      buttons.push(b)
      grid.append(b)
    }
    const lists=[
      ['Whole plate',options],
      ['Thali',['rice','roti','dal','chole','rajma curry','paneer curry','curd','cucumber','poori','bhatura','egg curry','sabzi','papad']],
      ['Tiffin',['idli','vada','dosa','masala dosa','appam','poha','upma','pongal','samosa']],
      ['Sides',['sambar','rasam','coconut chutney','peanut chutney','green chutney','tomato chutney','curd','raita','pickle','ghee']]
    ]
    for(const [title,names] of lists){
      const button=document.createElement('button')
      button.type='button'
      button.textContent=title
      button.onclick=()=>show(title==='Whole plate'?'Whole plate · possible matches':title+' · manual choices',names)
      controls.append(button)
    }
    show('Whole plate · possible matches',options)
  }
  // This is local example retrieval. The worker never receives saved entries.
  const limit=12
  const token=signature=>Array.isArray(signature)&&signature.length===512&&
    signature.every(v=>Number.isInteger(v)&&Math.abs(v)<=512)&&Math.hypot(...signature)>0
  const parser=()=>typeof module==='undefined'?FoodText:require('./food-text')
  function validExample(entry){
    if(!token(entry?.signature)||typeof entry.draft!=='string'||entry.draft.length>300)return false
    const parsed=parser().parse(entry.draft,true)
    return !parsed.unknown.length&&parsed.parts.length>0&&parsed.parts.length<=12&&canonicalDraft(parsed)===entry.draft
  }
  function examples(memory){
    return Array.isArray(memory)?memory.slice(0,limit).filter(validExample):[]
  }
  function canonicalDraft(parsed){
    return parsed.parts.map(p=>p.canRemember?p.count+' '+p.unit+' '+p.name:parser().weighed(p,p.grams)).join(', ')
  }
  function similarity(a,b){
    return a.reduce((sum,v,i)=>sum+v*b[i],0)/(Math.hypot(...a)*Math.hypot(...b))
  }
  function learn(memory,signature,parsed){
    if(parsed.unknown.length||!token(signature))return memory
    const entry={signature:signature.slice(),draft:canonicalDraft(parsed)}
    if(!validExample(entry))return memory
    const keep=examples(memory).filter(prev=>similarity(prev.signature,signature)<.96)
    return [entry,...keep].slice(0,limit)
  }
  function recall(memory,signature){
    if(!token(signature))return
    const matches=examples(memory).map(r=>({draft:r.draft,score:similarity(r.signature,signature)}))
      .filter(r=>r.score>=.94).sort((a,b)=>b.score-a.score)
    const best=matches[0]
    if(best&&!matches.some(r=>r.draft!==best.draft&&best.score-r.score<.02))return best.draft
  }
  const active=new WeakMap()
  function learnOnLog(form,goal,parsed){
    const box=form.querySelector('#learnPlate:checked')
    const signature=active.get(box)
    if(!signature)return
    const next=learn(goal.photoMemory,signature,parsed)
    if(next)goal.photoMemory=next
  }
  function showDraft(target,field,result,scores,goal){
    const auto=!field.value.trim()&&!field.form.dataset.pendingPortions
    const draft=result.draft??result.selected.join(', ')
    const saved=auto&&recall(goal.photoMemory,scores.signature)
    const write=value=>{
      field.value=value
      field.dispatchEvent(new Event('input',{bubbles:true}))
    }
    const tip=document.createElement('p')
    tip.textContent='Check the piece counts and portions. Bowl sizes use typical or saved servings. Chutney type, fillings and oil can be hard to see.'
    target.append(tip)
    if(auto){
      write(saved||draft)
      target.dataset.initial=field.value
    }
    else tip.textContent='Your existing draft is unchanged. Tap a suggestion to add it.'
    if(saved){
      const box=document.createElement('div'),reset=document.createElement('button')
      box.className='knownPlate'
      box.textContent='This looks like a saved meal. We used your last portions. '
      reset.type='button'
      reset.textContent='Use fresh estimate'
      reset.onclick=()=>{write(draft);target.dataset.initial=draft;box.remove()}
      box.append(reset)
      target.append(box)
    }
    inspectPlate(target.querySelector('img'),target,scores,result.options,field,name=>{
      write([field.value,name].filter(Boolean).join(', '))
    })
    if(auto&&token(scores.signature)){
      const label=document.createElement('label')
      label.className='check learnPlate'
      const box=document.createElement('input')
      box.type='checkbox'
      box.id='learnPlate'
      active.set(box,scores.signature)
      label.append(box,'Remember this plate when I log it. Save a visual signature, dishes and portions in this browser for similar photos.')
      target.append(label)
    }
  }
  function detailFrame(img){
    const {naturalWidth:w,naturalHeight:h}=img
    const scale=Math.min(1,480/Math.max(w,h))
    const [width,height]=[w,h].map(n=>Math.max(32,32*Math.round(n*scale/32)))
    const canvas=document.createElement('canvas')
    canvas.width=width
    canvas.height=height
    const ctx=canvas.getContext('2d')
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(img,0,0,width,height)
    const raw=ctx.getImageData(0,0,width,height).data,pixels=new Uint8ClampedArray(width*height*3)
    for(let i=0;i<width*height;i++){
      for(let c=0;c<3;c++)pixels[3*i+c]=raw[4*i+c]
    }
    return {pixels,width,height}
  }
  let cancel
  function run(file,goal={}){
    if(!file)return
    cancel?.()
    const get=id=>document.getElementById(id)
    const field=get('ateText')
    const target=get('photoStatus')
    if(field.value===target.dataset.initial&&!field.form.dataset.pendingPortions){
      field.value=''
      field.dispatchEvent(new Event('input',{bubbles:true}))
    }
    delete target.dataset.initial
    target.replaceChildren()
    const img=new Image()
    img.alt='Meal preview'
    const note=document.createElement('p')
    note.textContent='Reading photo…'
    const close=document.createElement('button')
    close.type='button'
    close.textContent='Clear photo'
    target.append(img,note,close)
    let worker,timer,finish,stopped=false
    const url=URL.createObjectURL(file)
    const detailed=get('detailedPhoto')?.checked
    function stop(){
      if(stopped)return
      stopped=true
      finish?.(null)
      URL.revokeObjectURL(url)
    }
    function request(src,data,buffers,timeout){
      return new Promise(resolve=>{
        worker=new Worker(src,{type:'module'})
        finish=answer=>{
          clearTimeout(timer)
          worker.terminate()
          finish=null
          resolve(answer)
        }
        worker.onmessage=({data:message})=>{
          if(message?.loaded!=null)note.textContent='Loading detailed model · '+message.loaded+' MB read of about 3,520 MB'
          else if(message?.scanning)note.textContent='Looking for dishes and side bowls on this device…'
          else finish?.(message)
        }
        worker.onerror=()=>finish?.(null)
        timer=setTimeout(()=>finish?.(null),timeout)
        worker.postMessage(data,buffers)
      })
    }
    close.onclick=()=>{stop();target.replaceChildren();cancel=null}
    cancel=close.onclick
    img.onerror=()=>{stop();note.textContent='Cannot read this image. Try a JPEG or PNG.'}
    img.onload=async()=>{
      try{
        if(!img.isConnected)return
        note.textContent='Checking the plate and nine regions on this device…'
        const pixels=crops(img)
        const [scores,examples]=await Promise.all([
          request('./vision-worker.js?v=plates1',pixels,pixels.map(p=>p.buffer),180000),
          fetch('./plate-examples.json?v=2').then(r=>r.json()).catch(()=>[])
        ])
        if(!img.isConnected)return
        const quick=PlateScan.quick(review(scores),scores,examples)
        let result=quick,mode='Quick scan'
        if(detailed){
          const skip=document.createElement('button')
          skip.type='button'
          skip.textContent='Use quick scan now'
          let skipped=false
          skip.onclick=()=>{skipped=true;finish?.(null)}
          target.append(skip)
          note.textContent='Preparing detailed scan. First download is about 3.5 GB.'
          try{
            const frame=detailFrame(img)
            const reply=await request('./detail-worker.js?v=1',frame,[frame.pixels.buffer],1200000)
            if(!img.isConnected)return
            const refined=PlateScan.detail(reply?.answer,quick)
            if(refined){result=refined;mode='Detailed scan'}
            else if(!skipped)mode='Detailed scan unavailable. Showing quick scan'
          }catch{mode='Detailed scan unavailable. Showing quick scan'}
          finally{skip.remove()}
        }
        if(!img.isConnected)return
        note.className='photoReview'
        note.textContent=mode+' · '+(result.background?'No clear meal. Try a closer photo or type your meal.':
          !result.selected.length?'Choose a match or type the meal.':'Check the draft below before logging.')
        if(!result.background)showDraft(target,field,result,scores,goal)
      }catch{
        note.textContent='Photo AI could not load. Check the connection and device memory, or type your meal below.'
      }finally{stop();if(cancel===close.onclick)cancel=null}
    }
    img.src=url
  }
  return {run,analyse,review,family,regionOptions,learnOnLog,learn,examples,recall}
})()
if(typeof module!=='undefined')module.exports=MealPhoto
