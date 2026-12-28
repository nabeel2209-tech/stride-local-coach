const MealPhoto=(()=>{
  const sides=['sambar','coconut chutney','peanut chutney']
  const south=['idli','dosa','masala dosa','vada','uttapam','pesarattu','upma','pongal']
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
        worker=new Worker('./vision-worker.js',{type:'module'})
        const scores=await new Promise((resolve,reject)=>{
          worker.onmessage=e=>resolve(e.data)
          worker.onerror=reject
          timer=setTimeout(reject,180000)
          worker.postMessage(pixels,pixels.map(p=>p.buffer))
        })
        if(!img.isConnected)return
        const result=analyse(scores),serving=result.serving
        const inPantry=name=>{
          const parsed=FoodText.parse(name,true)
          return parsed.parts.length>0&&!parsed.unknown.length
        }
        const selected=result.selected.filter(inPantry),options=result.options.filter(inPantry)
        note.textContent=(selected.length?'Possible matches. ':'No clear match. ')+
          'Check dishes and amounts before logging. Portions use image coverage and typical servings. Depth, oil and hidden ingredients cannot be measured.'
        const add=name=>{
          field.value=[field.value,serving(name)].filter(Boolean).join(', ')
          field.dispatchEvent(new Event('input',{bubbles:true}))
        }
        if(!field.value.trim())selected.forEach(add)
        const tip=document.createElement('p')
        tip.textContent='Edit the text below or add a possible dish or side.'
        target.append(tip)
        for(const name of options){
          const button=document.createElement('button')
          button.type='button'
          button.textContent='＋ '+name
          button.onclick=()=>add(name)
          target.append(button)
        }
      }catch{
        note.textContent='Photo AI could not load. Check the connection and device memory, or type your meal below.'
      }finally{stop();if(cancel===close.onclick)cancel=null}
    }
    img.src=url
  }
  return {run,analyse}
})()
if(typeof module!=='undefined')module.exports=MealPhoto
