// Editorial export only. Run from the repository root after capture-demo.mjs.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const fs=require('node:fs')
const root=process.argv[2]||'browser-results/demo'
const capture=JSON.parse(fs.readFileSync(root+'/capture.json'))
const width=1600,height=900,fps=20
const canvas=createCanvas(width,height),g=canvas.getContext('2d')
const pine='#10352e',cream='#faf8ef',orange='#ff814c'
const ease=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3)
const frames={}
const scenes=[
  [4,'home','01   /   THE CHALLENGE','Two goals.|40 minutes.','A five-day trek and broader shoulders.|How do both fit into one day?',1],
  [3.5,'goal','02   /   SET A GOAL','Start with|the trek.','Describe the trip in your own words.|Check the suggested training focus.',0,'type'],
  [3,'budget','02   /   SET A GOAL','One limit|for the day.','Set 40 minutes across all goals.|Choose three sessions a week.',0],
  [3,'usual','02   /   SET A GOAL','Keep your|usual food.','Idli or dosa for breakfast.|Dal, rice and curd for lunch.',0],
  [3,'second','02   /   SET A GOAL','Add shoulder|strength.','Each goal has its own routine.|They share one calendar.',0],
  [5,'schedule','03   /   THE CALENDAR','20 min hills.|20 min strength.','Both fit on Monday.|Tuesday stays free for rest.',1],
  [3.5,'routine','03   /   THE CALENDAR','Open the|hill session.','5 minutes to warm up, 12 for cardio|and 3 to stretch.',1],
  [5.5,'machine','04   /   THE LIBRARY','See the lift|in motion.','Follow the lever and arm pad.|Pause to compare the start and finish.',1,'rep'],
  [3,'log','05   /   PROGRESS','Log what|you did.','Save the actual time, effort|and elevation climbed.',0],
  [4,'progress','05   /   PROGRESS','Four sessions.|120 minutes.','Inspect any day or switch goals|to see a separate history.',0],
  [3,'menu','06   /   ONE DIARY','Two goals.|One menu.','The same daily targets apply|across both training plans.',1],
  [4.5,'breakfast','06   /   ONE DIARY','What did|you eat?','“3 idlis with sambar and|coconut chutney”',1,'food'],
  [3.5,'confirmMeal','06   /   ONE DIARY','Check the|portions.','One katori of sambar? Two tbsp|of chutney? Edit before saving.',1],
  [4,'macros','06   /   ONE DIARY','507 kcal|logged.','An estimated 15 g of protein eaten.|84 g left for the day.',1],
  [2.5,'lunch','07   /   CHANGE ONE MEAL','Swap just|lunch.','Keep breakfast in the diary.|Choose an alternative to dal and rice.',0],
  [4,'swap','07   /   CHANGE ONE MEAL','Try khichdi|with greens.','Preview the projected total and|two serving changes before choosing.',0],
  [3,'changed','07   /   CHANGE ONE MEAL','Dinner stays.|Portions shift.','The roti and dal stay on the menu.|The revised day comes to 2,697 kcal.',0],
  [4.5,'clarify','08   /   INTENT CHECK','“Run a|book club.”','Stride asks which activity you mean|before assigning a workout.',1],
  [5,'home','09   /   TRY STRIDE','Your goals.|Your day.','No account or paid key required.|Open the demo plan or start your own.',1]
]
const duration=scenes.reduce((sum,s)=>sum+s[0],0)
function rect(x,y,w,h,r,color){
  g.fillStyle=color
  g.beginPath()
  g.roundRect(x,y,w,h,r)
  g.fill()
}
function text(value,x,y,size,weight,color,font='Avenir Next'){
  g.font=weight+' '+size+'px "'+font+'", sans-serif'
  g.fillStyle=color
  g.fillText(value,x,y)
}
function layout(dark,index){
  const ink=dark?cream:pine
  rect(0,0,width,height,0,dark?pine:cream)
  g.save()
  g.translate(1250,452)
  g.rotate(-0.35)
  g.strokeStyle=dark?'#346054':'#dae2d6'
  g.lineWidth=1.4
  for(let i=0;i<26;i++){
    g.beginPath()
    for(let a=0;a<6.31;a+=.05){
      const r=170+16*i+28*Math.sin(3*a+i*.08)+16*Math.sin(5*a)
      g.lineTo(r*.87*Math.cos(a),r*1.25*Math.sin(a))
    }
    g.stroke()
  }
  g.restore()
  g.save()
  g.translate(108,70)
  g.transform(1,0,-.42,1,0,0)
  for(const x of [0,24])rect(x,0,18,49,1,orange)
  g.restore()
  text('stride',157,116,61,800,ink,'Helvetica Neue')
  if(!index||index===scenes.length-1){
    g.save()
    g.globalAlpha=.63
    g.drawImage(frames.ridge,0,260,1600,640)
    g.globalAlpha=1
    const shade=g.createLinearGradient(0,260,0,900)
    shade.addColorStop(0,pine)
    shade.addColorStop(.63,'#10352eab')
    shade.addColorStop(1,'#10352e11')
    rect(0,260,1600,640,0,shade)
    g.restore()
  }
}
function screen(key,x,y,scale){
  const w=390*scale,h=792*scale
  g.save()
  g.shadowColor='#04171255'
  g.shadowBlur=42
  g.shadowOffsetY=18
  rect(x-12,y-12,w+24,h+24,40,'#071d19')
  g.restore()
  g.save()
  rect(x,y,w,h,30,'#fff')
  g.clip()
  g.drawImage(frames[key],x,y,w,h)
  g.restore()
}
function paint(index,t,elapsed,poster=false){
  const [length,key,label,heading,sub,dark,sequence]=scenes[index]
  const ink=dark?cream:pine,accent=dark?'#ff9965':'#ac3c12'
  layout(dark,index)
  const intro=poster?1:ease(t/.52)
  g.save()
  g.translate(94,0)
  text(poster?'PERSONAL TRAINING   /   PRODUCT DEMO':label,0,247,23,700,accent,'Menlo')
  g.globalAlpha=intro
  g.translate(0,(1-intro)*42)
  const lines=heading.split('|')
  let size=114
  do{
    g.font='800 '+size+'px "Avenir Next", sans-serif'
    if(lines.every(line=>g.measureText(line).width<855))break
    size-=2
  }while(size>64)
  lines.forEach((line,i)=>text(line,0,378+i*116,size,800,i?accent:ink))
  sub.split('|').forEach((line,i)=>text(line,2,602+i*52,38,500,ink))
  g.restore()
  const final=index===scenes.length-1
  if(final||poster){
    const button=poster?'▶   Watch the demo':'nabeel2209-tech.github.io/stride-local-coach/'
    rect(94,720,poster?338:825,74,37,orange)
    text(button,125,768,poster?30:28,700,pine,poster?'Avenir Next':'Menlo')
  }else{
    text('OFFLINE WALKTHROUGH    /    SAMPLE DATA',96,801,21,600,dark?'#cce6d8':'#476456','Menlo')
  }
  const scale=1.008+.024*ease(t/length)
  const x=1215-195*scale+(!index?70*(1-intro):0),y=450-396*scale
  let frame=key
  if(sequence==='rep')frame='rep-'+Math.floor(t*fps)%52
  if(sequence==='type'&&t<2.3)frame='type-'+Math.min(24,Math.floor(t*6)*2)
  if(sequence==='food'&&t<3.2)frame='food-'+Math.min(38,Math.floor(t*6.5)*2)
  screen(frame,x,y,scale)
  const point=capture.shots[key]
  if(point&&length-t<.60&&!poster&&!final&&!['machine','routine'].includes(key)&&index){
    const k=(t-length+.6)/.60
    g.beginPath()
    g.arc(x+point[0]*scale,y+point[1]*scale,12+34*k,0,Math.PI*2)
    g.lineWidth=6
    g.globalAlpha=1-k*.88
    g.strokeStyle=orange
    g.stroke()
    g.globalAlpha=1
  }
  if(!poster)rect(0,892,1600*(elapsed+t)/duration,8,0,orange)
}
async function main(){
  for(const name of fs.readdirSync(root)){
    if(!/\.(png|jpg)$/.test(name)||name.startsWith('desktop'))continue
    frames[name.split('.')[0]]=await loadImage(root+'/'+name)
  }
  frames.ridge=await loadImage('ridge.svg')
  paint(0,1,0,true)
  fs.writeFileSync('demo/poster.jpg',canvas.toBuffer('image/jpeg',93))
  if(process.argv.includes('--preview')){
    for(const i of [1,5,7,13,17,18]){
      paint(i,2,15)
      fs.writeFileSync(root+'/preview'+i+'.jpg',canvas.toBuffer('image/jpeg',90))
    }
    return
  }
  const proc=spawn('ffmpeg',['-loglevel','error','-f','rawvideo','-pixel_format','rgba','-video_size',width+'x'+height,'-r',String(fps),'-i','-','-an','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','-y','demo/stride.mp4'],{stdio:['pipe','inherit','inherit']})
  const done=once(proc,'close')
  let elapsed=0
  for(const [i,[length,key]] of scenes.entries()){
    console.log(elapsed,key)
    for(let f=0;f<length*fps;f++){
      paint(i,f/fps,elapsed)
      if(!proc.stdin.write(Buffer.from(canvas.data())))await once(proc.stdin,'drain')
    }
    elapsed+=length
  }
  proc.stdin.end()
  const [code]=await done
  if(code!==0)throw Error('Encoding failed')
  console.log(duration,'seconds')
}
main().catch(e=>{console.error(e);process.exitCode=1})
