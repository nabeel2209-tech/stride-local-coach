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
  function review({scores,neighbors}){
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
    return row.filter(([name,score])=>name!=='other'&&score>.22&&
      parser.parse(name,true).parts.length>0).slice(0,5).map(([name])=>name)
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
      ['Thali',['rice','roti','dal','chole','rajma curry','paneer curry','curd','cucumber','poori']],
      ['Tiffin',['idli','vada','dosa','masala dosa','appam','poha','upma','pongal','samosa']],
      ['Sides',['sambar','rasam','coconut chutney','peanut chutney','curd','ghee']]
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
  let cancel
  function run(file){
    if(!file)return
    cancel?.()
    const get=id=>document.getElementById(id)
    const field=get('ateText')
    const target=get('photoStatus')
    target.replaceChildren()
    const img=new Image()
    img.alt='Meal preview'
    const note=document.createElement('p')
    note.textContent='Reading photo…'
    const close=document.createElement('button')
    close.type='button'
    close.textContent='Clear photo'
    target.append(img,note,close)
    let worker,timer
    const url=URL.createObjectURL(file)
    function stop(){
      clearTimeout(timer)
      worker?.terminate()
      URL.revokeObjectURL(url)
    }
    close.onclick=()=>{stop();target.replaceChildren();cancel=null}
    cancel=close.onclick
    img.onerror=()=>{stop();note.textContent='Cannot read this image. Try a JPEG or PNG.'}
    img.onload=async()=>{
      try{
        if(!img.isConnected)return
        note.textContent='Checking the whole plate and nine regions on this device. First use downloads about 90 MB plus the runtime.'
        const pixels=crops(img)
        worker=new Worker('./vision-worker.js?v=day3',{type:'module'})
        const scores=await new Promise((resolve,reject)=>{
          worker.onmessage=e=>resolve(e.data)
          worker.onerror=reject
          timer=setTimeout(reject,180000)
          worker.postMessage(pixels,pixels.map(p=>p.buffer))
        })
        if(!img.isConnected)return
        const {selected,options,uncertain,background}=review(scores)
        note.className='photoReview'
        note.textContent=background?'No clear meal detected. Try a closer photo or describe what you ate.':
          !selected.length?'Unsure of the dish. Choose a possible match or type the meal.':
          uncertain?'Several dishes look similar. Check the draft below.':'Possible matches. Check the draft below.'
        const add=name=>{
          // Crop coverage cannot establish grams or piece counts. Start with
          // editable household servings and honor prior corrections.
          field.value=[field.value,name].filter(Boolean).join(', ')
          field.dispatchEvent(new Event('input',{bubbles:true}))
        }
        const auto=!field.value.trim()
        if(auto)selected.forEach(add)
        const tip=document.createElement('p')
        tip.textContent='Portions start from your saved servings or typical amounts. Check the number of pieces, weight and sides. Oil and fillings can be hidden.'
        target.append(tip)
        if(!background)inspectPlate(img,target,scores,options,field,add)
      }catch{
        note.textContent='Photo AI could not load. Check the connection and device memory, or type your meal below.'
      }finally{stop();if(cancel===close.onclick)cancel=null}
    }
    img.src=url
  }
  return {run,analyse,review,family,regionOptions}
})()
if(typeof module!=='undefined')module.exports=MealPhoto
