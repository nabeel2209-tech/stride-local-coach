// Equipment is drawn underneath or over the moving body. Never generate DOM
// nodes in an animation tick. Each part has a stable list of SVG strokes.
const Apparatus=(()=>{
  const pad='#207b74',edge='#13534f',light='#89cdc0',steel='#718694',dark='#344e5e',gold='#ffb52e',band='#9f4b99',ink='#18191c',white='#f2f3f4'
  const pt=p=>p.map(v=>Math.round(10*v)/10)
  const add=([x,y],a,b)=>[x+a,y+b]
  const mid=(p,i)=>between(p[i],p[i+1])
  const between=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  const line=(color,w,...points)=>['M'+points.map(pt).join(' L'),color,w]
  const dot=(p,r,c)=>line(c,2*r,p,p)
  const h=(p,r,c,w)=>line(c,w,add(p,-r,0),add(p,r,0))
  const v=(p,r,c,w)=>line(c,w,add(p,0,-r),add(p,0,r))
  const curve=(c,w,a,b,d)=>['M'+pt(a)+' Q'+pt(b)+' '+pt(d),c,w]
  const grip=p=>[dot(p,4,ink),dot(p,2.5,gold)]
  const cushion=(a,b)=>[line(edge,9,add(a,0,1),add(b,0,1)),line(pad,7,a,b)]
  const disk=(p,r)=>[dot(p,r,dark),dot(p,r*.74,pad),dot(p,r*.4,edge),dot(p,r*.18,gold)]
  const ball=(p,r)=>[dot(p,r,edge),dot(p,r-2,'#55b3a3'),curve(light,2,add(p,-r*.7,-r*.45),add(p,0,-r),add(p,r*.7,-r*.45))]
  const db=p=>[h(p,11,steel,3),...[-1,1].flatMap(sign=>[v(add(p,sign*8,0),5,edge,5),v(add(p,sign*11,0),3,pad,3)]),...grip(p)]
  function bell(p,x=0,y=1){
    const base=add(p,x*11,y*11)
    return [line(edge,3,add(base,-6*y,6*x),add(p,-4*y,4*x),add(p,4*y,-4*x),add(base,6*y,-6*x)),dot(base,8,edge),dot(base,6,pad),dot(add(base,-2,-2),1.6,light),...grip(p)]
  }
  const rest=(x,y,g)=>[line(steel,4,[x,y],[x,g-3]),h([x,g-3],5,dark,4)]
  const seat=(a,b,g)=>[...rest(a[0]+5,a[1],g),...rest(b[0]-5,b[1],g),...cushion(a,b)]
  const chair=(x,y,g)=>[...seat([x-28,y],[x+28,y],g),...[-20,20].map(dx=>line(steel,4,[x+dx,y],[x+dx,y-37])),...cushion([x-21,y-38],[x+21,y-38]),h([x,y-29],20,pad,6)]
  const box=(x,y,g,r=21)=>[line(steel,4,[x-r,y],[x-r,g-2],[x+r,g-2],[x+r,y]),line('#a9b9c3',3,[x-r,g-2],[x+r,y]),h([x,y],r+2,pad,5)]
  const cone=(x,g)=>[line('#d28318',4,[x-6,g-3],[x,g-20],[x+6,g-3],[x-6,g-3]),h([x,g-9],2,gold,5),h([x,g-2],10,dark,3)]
  // Estimated wrists can project to different heights even on the same
  // rigid bar. Project these grips together before interpolation.
  function align(parts,frames){
    if(!parts.some(key=>['bar','ez','axle','log','hex'].includes(key)))return frames
    return frames.map(p=>{
      const y=mid(p,5)[1]
      return p.map((q,i)=>i===5||i===6?[q[0],y]:q)
    })
  }
  function context(parts,frames,g){
    const a=frames[0],b=frames.at(-1)
    const travel=i=>dist(a[i],b[i])
    const hand=travel(6)>travel(5)?6:5
    const foot=travel(12)>travel(11)?12:11
    const far=([x],[y])=>Math.abs(x-120)>Math.abs(y-120)?x:y
    const wallX=far(a[5],a[6])
    const postX=parts.includes('frontPost')?215:parts.includes('rearPost')||mid(a,5)[0]<120?25:215
    const hip=mid(a,7),shoulder=mid(a,1),feet=mid(a,11),wrist=mid(a,5)
    const seated=Math.abs(hip[1]-shoulder[1])>Math.abs(hip[0]-shoulder[0])
    const left=shoulder[0]<hip[0]?-1:1
    const low=frames.map(p=>mid(p,7)).sort((x,y)=>y[1]-x[1])[0]
    const top=frames.map(p=>mid(p,11)).sort((x,y)=>x[1]-y[1])[0]
    const benchY=Math.min(g-12,low[1]+8)
    const width=Math.max(...frames.map(p=>Math.abs(p[5][0]-p[6][0])))
    const span=parts.includes('shortBar')?45:Math.min(86,Math.max(45,width/2+23))
    return {parts,a,b,g,hand,foot,hip,shoulder,feet,wrist,wallX,postX,seated,left,low,top,benchY,span}
  }
  function strokes(key,p,ctx){
    const {a,g,hand,foot,hip,shoulder,feet,wrist,wallX,postX,seated,left,low,top,benchY,span}=ctx
    const hands=p.slice(5,7),ankles=p.slice(11,13),w=mid(p,5),f=mid(p,11),s=mid(p,1),b=mid(p,7),k=mid(p,9),el=mid(p,3)
    const held=p[hand],ankle=p[foot],under=[hip[0],benchY]
    const barX=Math.min(234-span,Math.max(span+6,w[0])),barY=w[1]
    const ends=[-1,1].map(d=>[barX+d*(span-7),barY])
    const side=postX<120?1:-1
    switch(key){
      case 'mat':return [h([120,g+3],99,edge,6),h([120,g],99,pad,6),h([120,g-1.5],97,light,2),...Array.from({length:4},(_,i)=>v([26+i*4,g],1,edge,1.3))]
      case 'step':return box(114,120,g,29)
      case 'toes':return ankles.map(q=>line(ink,5,q,[q[0]+10,140]))
      case 'toeCircle':return [line(ink,5,p[11],add(p[11],-9,4))]
      case 'backPanel':return [...Array.from({length:14},(_,i)=>h([120,12+9*i],52,'#dde6e8',10)),line(steel,2,[61,6],[61,g],[179,g],[179,6])]
      case 'feet':return [h(add(p[11],-4,0),5,ink,6),h(add(p[12],4,0),5,ink,6)]
      case 'sideFeet':return [h(add(p[12],5,0),6,dark,6),h(add(p[11],5,0),6,ink,6)]
      case 'chair':return chair(hip[0],Math.min(hip[1]+7,g-18),g)
      case 'edgeChair':return [...seat([90,108],[142,108],g),line(steel,5,[94,108],[90,50]),...cushion([90,51],[91,76]),...hands.flatMap(grip)]
      case 'squatChair':return [...seat([53,112],[106,112],g),line(steel,5,[57,111],[51,62]),...cushion([51,61],[53,83])]
      case 'kneelBench':return seat([33,102],[90,102],g)
      case 'longBench':return seat([46,101],[197,101],g)
      case 'declinePad':return [...seat([42,114],[164,78],g),v([178,91],18,steel,4),h([177,106],10,pad,6)]
      case 'rollBar':return [...disk([w[0],130],15),h(w,21,steel,4),...hands.flatMap(grip)]
      case 'upperRoll':return [h([77,134],14,pad,20),...disk([91,134],10)]
      case 'toeStrap':return [line(band,3,p[5],[180,126],p[11],p[6]),line(ink,5,p[11],[180,126])]
      case 'fingerBench':return seat([49,102],[93,102],g)
      case 'pressBench':return [...seat([92,117],[148,117],g),v([120,94],10,pad,34)]
      case 'flatBench':return seat([42,106],[134,106],g)
      case 'rowBench':return seat([96,118],[166,118],g)
      case 'bench':case 'incline':case 'decline':{
        const delta=seated?0:left*34
        const center=add(under,delta,0)
        const r=seated?25:48
        const result=seat(add(center,-r,0),add(center,r,0),g)
        if(key!=='bench')result.push(...cushion(under,add(shoulder,0,8)))
        return result
      }
      case 'preacher':return [...seat(add(under,-18,0),add(under,18,0),g),...rest(el[0],el[1]+6,g),...cushion(add(el,-18,10),add(el,17,4))]
      case 'heelBench':case 'handBench':{
        const q=key==='heelBench'?(a[11][1]<a[12][1]?a[11]:a[12]):wrist
        return seat(add(q,-18,7),add(q,18,7),g)
      }
      case 'benches':return a.slice(11,13).flatMap(q=>seat(add(q,-12,7),add(q,12,7),g))
      case 'support':case 'holdChair':{
        const q=ctx.parts.includes('toes')||ctx.parts.includes('toeUp')||ctx.parts.includes('step')||ctx.parts.includes('toeCircle')||key==='holdChair'?a[6]:a[hand===5?6:5],x=q[0]>120?q[0]+3:q[0]-3,d=x>120?1:-1
        return key==='support'?[...rest(x,q[1],g),h([x,q[1]],9,pad,5)]:
          [line(steel,5,[x,q[1]],[x,g-4]),...seat([Math.min(x,x+d*30),g-29],[Math.max(x,x+d*30),g-29],g),v([x,q[1]+8],9,pad,6)]
      }
      case 'wall':case 'wallBack':{
        const x=key==='wallBack'?feet[0]-left*9:wallX+(wallX>=120?4:-4),d=x<120?-1:1
        return [line('#c7d7de',12,[x+6*d,14],[x+6*d,g-6]),line(steel,3,[x,8],[x,g]),...Array.from({length:7},(_,i)=>line(steel,1.5,[x,24+i*17],[x+10*d,14+i*17]))]
      }
      case 'clasp':return [line(ink,5,p[5],add(p[5],-7,1)),h(add(p[5],-3,0),3,gold,3),dot(add(p[0],9,1),2.5,ink)]
      case 'palms':return hands.flatMap(q=>[line(ink,5,q,add(q,-10,1)),line('#d48111',2.8,add(q,-8,1),add(q,-15,1)),line(ink,2,q,add(q,-3,-4))])
      case 'spreadHands':return hands.flatMap(q=>Array.from({length:5},(_,i)=>{
        const d=(i-2)*(1+Math.abs(q[1]-42)*.65)
        return line(ink,2.4,q,add(q,d,-15+Math.abs(d)*.35))
      }))
      case 'toeUp':return ankles.map(q=>line(ink,5,q,add(q,-11,-(q[1]-138)*10)))
      case 'grip':{
        // A cross-section of the bar travels over an opening/closing finger.
        const t=Math.max(0,Math.min(1,(114-w[1])/9))
        const bar=[201-24*t,79-14*t]
        const joint=[198-6*t,91-11*t],tip=[213-23*t,78-25*t]
        return [dot([186,74],42,'#d4dfe1'),dot([186,74],40,'#fff'),
          line(ink,12,[151,74],[171,78],[183,82]),line(ink,9,[180,82],joint,tip),
          line(ink,7,[164,75],[167,60],[176,58]),...disk(bar,11),
          curve('#b8c7cd',1.8,[126,103],[140,102],[148,89])]
      }
      case 'dbs':return hands.flatMap(db)
      case 'db':return db(held)
      case 'singleDB':return db(w)
      case 'footDB':return db(add(feet,0,6))
      case 'calfDB':return db(add(k,0,-7))
      case 'bell':return bell(held)
      case 'highBell':return bell(p[a[5][1]<a[6][1]?5:6])
      case 'floorBell':return bell([wrist[0],g-19])
      case 'bells':return hands.flatMap(q=>bell(q))
      case 'swing':{
        const angle=(p[5][0]-94)/56*1.57
        return bell(p[5],-Math.cos(angle),Math.sin(angle))
      }
      case 'horns':return bell(w,0,-1)
      case 'goblet':return [...bell(w),...hands.flatMap(grip)]
      case 'oneBar':return [h(held,39,steel,4),...[-33,33].map(x=>v(add(held,x,0),13,edge,7)),...grip(held)]
      case 'hipBar':{
        const q=add(b,0,-6)
        return [h(q,27,steel,5),h(q,15,pad,10),...disk(q,13)]
      }
      case 'thrustBench':return seat([40,105],[90,105],g)
      case 'groundPlate':return [h(add(ankle,0,5),15,edge,5)]
      case 'shortBar':case 'bar':case 'ez':case 'axle':case 'log':case 'hex':{
        const midBar=[barX,barY]
        const shape=key==='ez'?[-26,-16,-8,8,16,26].map((x,i)=>add(midBar,x,[0,5,0,0,5,0][i])):[midBar]
        const radius=key==='shortBar'?10:15
        return [line(steel,key==='log'?16:key==='axle'?7:4,add(midBar,-span,0),...shape,add(midBar,span,0)),
          ...(key==='hex'?[line(steel,3,ends[0],add(w,-17,-11),add(w,17,-11),ends[1])]:[]),
          ...ends.flatMap(q=>[v(q,radius,edge,8),v(q,radius-4,pad,4),v(add(q,q[0]<barX?6:-6,0),4,gold,2)]),
          ...hands.flatMap(grip)]
      }
      case 'pairEZ':return hands.flatMap(q=>[h(q,18,steel,4),v(add(q,-15,0),7,pad,6),v(add(q,15,0),7,pad,6)])
      case 'landmine':case 'pivot':return [line(steel,6,[postX,g-3],w),...disk(w,10),...rest(postX,g-8,g)]
      case 'plates':return hands.flatMap(q=>disk(q,10))
      case 'plate':return disk(w,13)
      case 'headPlate':return disk(add(p[0],0,-7),11)
      case 'lapPlate':return disk(between(b,k),11)
      case 'belt':return [h(b,12,pad,6),v(add(b,0,10),10,steel,3),...disk(add(b,0,22),9)]
      case 'harness':return [h(p[0],10,pad,5),v(add(p[0],0,22),22,steel,2),...disk(add(p[0],0,42),9)]
      case 'rack':return [...rest(38,15,g),...rest(202,15,g),h([120,14],82,steel,4),...[38,202].map(x=>h([x,55],6,edge,4))]
      case 'board':return [h(add(s,0,-10),15,'#bb803c',8)]
      case 'chains':case 'chainHandles':return (key==='chains'?ends:hands).flatMap(q=>[line(steel,3,q,[q[0],g]),...Array.from({length:8},(_,i)=>dot([q[0],q[1]+i*(g-q[1])/8],2.7,dark))])
      case 'pullBar':case 'fixedBar':return [...[45,195].flatMap(x=>key==='fixedBar'?rest(x,wrist[1],g):[v([x,Math.max(6,wrist[1]-7)],6,steel,4)]),h([120,wrist[1]],83,edge,5),...a.slice(5,7).flatMap(grip)]
      case 'parallel':return a.slice(5,7).flatMap(q=>[...rest(q[0],q[1],g),h(q,12,pad,5)])
      case 'vGrip':return [line(steel,4,p[5],add(w,0,-12),p[6])]
      case 'rings':case 'straps':case 'footStraps':return (key==='footStraps'?ankles:hands).flatMap(q=>[line(steel,3,[120,6],q),dot(q,8,pad),dot(q,5,white),...grip(q)])
      case 'rearPost':case 'frontPost':case 'post':return [...rest(postX,23,g),...rest(postX+side*6,g-10,g)]
      case 'pegs':return [...rest(42,g-16,g),...rest(198,g-16,g)]
      case 'pullBand':return [line(band,4,...hands),...hands.flatMap(grip)]
      case 'toeBand':return [line(band,3,p[5],add(a[11],10,1),add(a[12],10,1),p[6]),...hands.flatMap(grip)]
      case 'footBand':return [line(band,3,p[5],p[11],p[12],p[6]),...hands.flatMap(grip)]
      case 'loopBand':return [ankles,p.slice(9,11)].flatMap(points=>[line(band,6,...points),line('#edb0dd',2,...points)])
      case 'kneeBand':return [line(band,3,[116,24],p[9],[124,24]),...grip(p[9])]
      case 'neckBand':return [line(band,3,p[11],p[1],p[2],p[12])]
      case 'postNeckBand':return [line(band,3,[postX,g-10],s)]
      case 'ankleBand':return [line(band,3,[postX,g-13],ankle),...grip(ankle)]
      case 'ankleStrap':return [line(band,3,p[5],ankle,p[6]),...grip(ankle)]
      case 'hipBand':return [line(band,3,[42,g-14],b,[198,g-14])]
      case 'highBand':case 'lowBand':case 'postBand':return hands.flatMap(q=>[line(band,3,[key==='highBand'?120:key==='lowBand'?hip[0]+left*67:postX,key==='highBand'?15:key==='lowBand'?g-5:wrist[1]],q),...grip(q)])
      case 'barBands':case 'reverseBands':return ends.map(q=>line(band,3,q,[q[0],key==='barBands'?g:14]))
      case 'ball':case 'legBall':case 'armBall':case 'hugBall':{
        const q=key==='armBall'?el:key==='legBall'?f:key==='hugBall'?w:between(b,s)
        const radius=Math.max(13,Math.min(45,(g-q[1])/2))
        return ball(add(q,0,radius+2),radius)
      }
      case 'bigBall':return ball(w,22)
      case 'medBall':case 'oneBall':return ball(key==='medBall'?w:held,11)
      case 'basketball':return ball(add(held,0,10),10)
      case 'football':return ball(add(ankle,12,-5),9)
      case 'footRoll':return [h([153,136],15,pad,16),...disk([168,136],8),line(ink,5,p[11],[154,126],[172,126])]
      case 'foam':case 'armRoll':case 'legRoll':case 'backRoll':case 'handRoll':case 'neckRoll':{
        const q={foam:between(b,k),armRoll:between(s,el),legRoll:between(k,f),backRoll:between(s,b),handRoll:w,neckRoll:between(s,p[0])}[key]
        const c=add(q,0,/hand|neck/.test(key)?0:10)
        return [h(c,12,pad,15),...disk(add(c,12,0),7.5)]
      }
      case 'ankleBrace':return [...rest(feet[0],feet[1]-4,g),h(add(feet,0,-4),13,pad,6)]
      case 'wheel':return [...disk(w,11),h(w,12,steel,4),...hands.flatMap(grip)]
      case 'stick':return [h(w,59,'#c18c42',4),...hands.flatMap(grip)]
      case 'rope':return [v([w[0],75],69,'#c18c42',5),...hands.flatMap(grip)]
      case 'jumpRope':return [curve(pad,3,p[5],add(w,0,2*(g-w[1])),p[6]),...hands.flatMap(grip)]
      case 'ropes':return hands.map(q=>curve(pad,5,q,add(q,42,-28),[216,g-4]))
      case 'towel':{
        const end=ctx.parts.includes('partner')?[64,80]:ctx.parts.includes('pullBar')?[wrist[0],wrist[1]]:add(w,0,6)
        return [line('#4d83b7',7,p[5],end,p[6]),...hands.flatMap(grip)]
      }
      case 'heelTowel':return [h(add(ankle,0,5),15,'#4d83b7',5)]
      case 'wrist':return [h(w,21,pad,6),line(steel,2,w,add(w,0,37)),...disk(add(w,0,37),8)]
      case 'balance':return [dot(add(f,0,12),8,dark),h(add(f,0,4),31,pad,6)]
      case 'jumpBox':return box(160,120,g,32)
      case 'box':return box(top[0],Math.min(g-16,top[1]+5),g)
      case 'boxes':return [...box(56,g-22,g),...box(184,g-32,g)]
      case 'block':return box(top[0],top[1]+5,g+11)
      case 'blocks':return [...box(56,g-14,g),...box(184,g-14,g)]
      case 'cones':return [37,122,203].flatMap(x=>cone(x,g))
      case 'cone':return cone(170,g)
      case 'hurdle':return [60,165].map(x=>line(pad,4,[x,g-3],[x,g-30],[x+28,g-30],[x+28,g-3]))
      case 'pool':case 'boat':return [h([120,112],105,'#5495b4',4),h([120,119],95,'#9ed8ed',3),
        ...(key==='boat'?[curve(pad,8,[22,84],[120,141],[218,84]),line(steel,5,w,add(w,60,46))]:[])]
      case 'float':return [h(b,12,gold,7)]
      case 'kickboard':return [h(w,17,gold,10)]
      case 'bike':{
        const hub=add(hip,11,39),rear=add(hub,-46,0),front=add(hub,55,0)
        return [rear,front].flatMap(q=>[dot(q,22,dark),dot(q,19,white),dot(q,3,steel)]).concat([
          line(pad,4,rear,hip,hub,rear),line(pad,4,hub,wrist,front),line(pad,4,hip,wrist),line(steel,3,p[11],hub,p[12]),h(hip,9,edge,5),h(wrist,6,dark,4)])
      }
      case 'skates':return ankles.flatMap(q=>[h(q,8,pad,5),dot(add(q,6,5),3,dark),dot(add(q,-6,5),3,dark)])
      case 'bottles':return hands.flatMap(q=>[v(q,6,'#3685ae',8),h(add(q,0,-10),1,pad,4),...grip(q)])
      case 'pack':return [v(add(held,0,13),6,pad,16),h(add(held,0,17),5,edge,6),...grip(held)]
      case 'sled':case 'pushSled':case 'sledHarness':return [h([postX,g-4],19,dark,5),v([postX,g-16],11,pad,15),...hands.map(q=>line(steel,key==='pushSled'?5:2,[postX,g-7],key==='sledHarness'?b:q))]
      case 'tire':return [dot([171,g-27],27,dark),dot([171,g-27],15,white)]
      case 'hammer':return [line(steel,5,w,add(w,28,-36)),h(add(w,28,-36),9,dark,10)]
      case 'bag':case 'sandbag':case 'keg':return [v(w,11,key==='keg'?steel:pad,27),h(w,13,dark,4)]
      case 'stone':case 'trainer':return [dot(w,19,steel),dot(add(w,-5,-6),6,'#a7b6c1')]
      case 'platform':return box(193,g-57,g)
      case 'stairs':return [line(steel,5,[143,g-2],[143,g-19],[167,g-19],[167,g-36],[191,g-36],[191,g-53],[215,g-53])]
      case 'carry':case 'frame':return hands.flatMap(q=>[v(add(q,0,9),8,steel,4),h(add(q,0,18),12,pad,10)])
      case 'yoke':return [h(s,53,steel,6),...[-48,48].map(x=>v(add(s,x,35),35,pad,5))]
      case 'partner':return [dot([30,58],8,steel),line(steel,6,[30,73],[30,106],[50,128],[19,128]),line(steel,5,[30,77],[48,94],[64,80])]
      default:throw new Error('Unknown equipment part '+key)
    }
  }
  const foreground=new Set('spreadHands toeUp toes toeCircle feet sideFeet clasp palms grip rollBar toeStrap oneBar hipBar highBell dbs db singleDB calfDB bell bells swing goblet horns bar shortBar ez axle hex log pairEZ plate plates lapPlate headPlate belt harness pullBand footBand toeBand loopBand kneeBand neckBand postNeckBand ankleBand ankleStrap hipBand highBand lowBand postBand barBands reverseBands medBall oneBall basketball football wheel stick ropes towel wrist float kickboard skates bottles pack hammer'.split(' '))
  function markup(ctx,p,front){
    return ctx.parts.filter(key=>foreground.has(key)===front).map(key=>
      '<g data-part="'+key+'" stroke-linecap="round" stroke-linejoin="round" fill="none">'+strokes(key,p,ctx).map(([d,c,width])=>
        '<path d="'+d+'" stroke="'+c+'" stroke-width="'+width+'"/>').join('')+'</g>').join('')
  }
  function bind(svg,frames){
    if(!svg.hasAttribute('data-floor'))return
    const layers=Array.from(svg.querySelectorAll('[data-part]'),group=>({key:group.dataset.part,nodes:group.querySelectorAll('path')}))
    const ctx=context(layers.map(l=>l.key),frames,Number(svg.dataset.floor))
    return p=>{
      for(const {key,nodes} of layers)strokes(key,p,ctx).forEach(([d],i)=>{
        if(nodes[i].getAttribute('d')!==d)nodes[i].setAttribute('d',d)
      })
    }
  }
  // Allow room for bars, plates and supports even at the edges of a pose.
  function bounds(ctx,frames){
    const box=[0,0,240,158]
    for(const p of frames){
      const [x,y]=p[0]
      box[1]=Math.min(box[1],Math.floor(y-12))
      box[3]=Math.max(box[3],Math.ceil(y+12))
      box[0]=Math.min(box[0],Math.floor(x-12))
      box[2]=Math.max(box[2],Math.ceil(x+12))
    }
    for(const key of ctx.parts)for(const p of frames){
      for(const [d,,width] of strokes(key,p,ctx)){
        const r=width/2+2
        for(const [,x,y] of d.matchAll(/(-?[0-9.]+),(-?[0-9.]+)/g)){
          box[0]=Math.min(box[0],Math.floor(x-r))
          box[1]=Math.min(box[1],Math.floor(y-r))
          box[2]=Math.max(box[2],Math.ceil(+x+r))
          box[3]=Math.max(box[3],Math.ceil(+y+r))
        }
      }
    }
    return [box[0],box[1],box[2]-box[0],box[3]-box[1]].join(' ')
  }
  return {align,context,markup,bind,strokes,bounds}
})()
if(typeof module!=='undefined')module.exports=Apparatus
