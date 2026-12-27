// Side and front projections in the guide's 240 × 158 coordinate system.
// The pose and moving parts share landmarks, including in the paused view.
const Machines=(()=>{
  const steel='#758896',light='#b5c3cb',pale='#d9e1e5',dark='#415665'
  const pad='#28776f',edge='#154d4b',gold='#efa633',cord='#344b5b'
  const pt=([x,y])=>[Math.round(x*10)/10,Math.round(y*10)/10]
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
  const add=([x,y],dx,dy)=>[x+dx,y+dy]
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  const toward=(a,b,d)=>add(a,(b[0]-a[0])*d/Math.max(1,length(a,b)),(b[1]-a[1])*d/Math.max(1,length(a,b)))
  const line=(color,w,...points)=>['M'+points.map(pt).join(' L'),color,w]
  const dot=(p,r,color)=>line(color,2*r,p,p)
  const axis=p=>[dot(p,5,dark),dot(p,2.6,pale),dot(p,1.3,steel)]
  const wheel=(p,r=7)=>[dot(p,r,dark),dot(p,r-2,light),...axis(p)]
  const cushion=(a,b)=>[line(edge,10,add(a,0,1),add(b,0,1)),line(pad,8,a,b)]
  const frame=(...points)=>[line(steel,6,...points),line(light,2,...points.map(p=>add(p,0,-1.5)))]
  const base=(x,y=141,w=17)=>[line(dark,6,[x-w,y],[x+w,y])]
  const post=(x,y)=>[...frame([x,y],[x,140]),...base(x),dot([x,y+12],2,gold)]
  const bench=(a,b)=>[...post(a[0],a[1]),...post(b[0],b[1]),...cushion(a,b)]
  const chair=(x,y,back=true)=>[...post(x,y),...cushion([x-12,y],[x+18,y]),...(back?cushion([x-11,y-11],[x-15,y-51]):[])]
  const handle=p=>[dot(p,4.1,edge),dot(p,2.5,gold)]
  const plate=p=>[dot(p,12,dark),dot(p,9,steel),dot(p,6,dark),dot(p,2.5,gold)]
  const both=(p,i)=>mid(p[i],p[i+1])
  const wrist=p=>both(p,5),foot=p=>both(p,11)
  const set=(p,parts)=>p.map((q,i)=>parts[i]||q)
  const pair=(a,d=4)=>[a,add(a,d,-1)]
  const side=(h,s,e,w,b,k,f)=>[h,...pair(s),...pair(e),...pair(w),...pair(b),...pair(k),...pair(f,8)]
  const arms=(p,e,w)=>set(p,{3:e,4:add(e,4,-1),5:w,6:add(w,4,-1)})
  const standing=side([86,21],[82,39],[85,64],[91,87],[81,82],[85,111],[78,139])
  const seated=side([81,39],[76,56],[82,79],[105,80],[77,99],[111,101],[111,139])
  const front=[[120,20],[105,38],[135,38],[101,62],[139,62],[100,85],[140,85],[111,81],[129,81],[107,110],[133,110],[104,139],[136,139]]
  const frontSeat=[[120,34],[104,52],[136,52],[96,74],[144,74],[97,96],[143,96],[111,96],[129,96],[101,106],[139,106],[100,139],[140,139]]
  const spread=(p,e,w)=>set(p,{3:e,4:[240-e[0],e[1]],5:w,6:[240-w[0],w[1]]})
  const bent=side([122,57],[104,61],[103,86],[108,110],[72,90],[91,113],[77,139])
  const kneel=side([89,40],[86,57],[103,74],[120,59],[81,102],[88,139],[55,139])
  const move=(pose,x,y)=>pose.map(p=>add(p,x,y))
  // A pre-drawn arrow keeps short movements visible next to the apparatus.
  const arc=(from,ctrl,to)=>{
    const [x,y]=toward(to,ctrl,7),dx=(x-to[0])*.53,dy=(y-to[1])*.53
    return 'M'+from+' Q'+ctrl+' '+to+' M'+pt([x-dy,y+dx])+' L'+to+' L'+pt([x+dy,y-dx])
  }
  const up=(x,y,h=23)=>arc([x,y],[x+6,y-h/2],[x,y-h])
  const down=(x,y,h=23)=>arc([x,y],[x+6,y+h/2],[x,y+h])
  const registry=new Map()
  function register(ids,build){
    for(const id of ids.split(' '))registry.set(id,build)
  }
  const cache=new Map()
  function get(id){
    if(!registry.has(id))return null
    if(!cache.has(id))cache.set(id,{id,...registry.get(id)(id)})
    return cache.get(id)
  }
  // Each part has a fixed style. Only its path changes during playback.
  function draw(parts){
    return parts.map(([d,color,w])=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'"/>').join('')
  }
  function group(parts,kind){
    return '<g class="'+kind+'" stroke-linejoin="round" stroke-linecap="round" fill="none">'+draw(parts)+'</g>'
  }
  function parts(scene,p,layer){
    if(layer==='front')return scene.contacts?.(p)||[]
    return (scene.track?.(p)||[]).concat((scene.stacks||[]).flatMap(({x,lift})=>{
      const y=94-Math.min(47,Math.max(0,lift(p)))
      return [...Array.from({length:5},(_,i)=>line(dark,4,[x-8,y+i*5],[x+8,y+i*5])),
        line(pad,4,[x-8,y],[x+8,y]),dot([x+3,y+15],2,gold)]
    }))
  }
  function markup(scene,pose,layer){
    return group(parts(scene,pose,layer),'machine-'+layer)
  }
  function bind(svg){
    const scene=get(svg.dataset.machine)
    if(!scene)return null
    const layers=['back','front'].map(layer=>[layer,svg.querySelectorAll('.machine-'+layer+' path')])
    return p=>{
      for(const [layer,paths] of layers){
        parts(scene,p,layer).forEach(([d],i)=>paths[i].setAttribute('d',d))
      }
    }
  }
  function tower(x,top=14){
    return [line(pale,26,[x,top+10],[x,133]),...frame([x-14,138],[x-14,top+3],[x+14,top+3],[x+14,138]),
      ...base(x,141,22),line(dark,7,[x-14,top+3],[x+14,top+3]),
      ...[-5,5].map(dx=>line(light,2,[x+dx,top+7],[x+dx,120])),
      ...Array.from({length:4},(_,i)=>line(steel,4,[x-8,119+i*5],[x+8,119+i*5])),
      line(edge,5,[x-9,top+12],[x+9,top+12]),line(gold,1.7,[x-4,top+12],[x+4,top+12])]
  }
  function stack(scene,x,lift){
    scene.fixed.push(...tower(x))
    scene.stacks??=[]
    scene.stacks.push({x,lift})
    return scene
  }
  // The rope splits at a travelling ferrule. Each end follows its own wrist.
  function cable(poses,height,{left=false,dual=false,cross=false,rope=false,pick=wrist,fixed=[],trace,label,bar=false,cuff=false}={}){
    const sides=dual?[-1,1]:[left?-1:1]
    const scene={poses,trace,label:label||((height<40?'High':height>105?'Low':'Mid')+' pulley · '+(rope?'rope attachment':cuff?'ankle strap':dual?'dual cables':bar?'bar attachment':'handle')),fixed:[...fixed]}
    const routes=sides.map(sign=>{
      const x=120+sign*(dual?89:79),hub=[x-sign*(dual?18:24),height]
      const target=dual?p=>p[(sign<0)!==cross?5:6]:pick
      const reach=p=>length(target(p),hub)
      const initial=reach(poses[0])
      stack(scene,x,p=>(reach(p)-initial)*.77)
      scene.fixed.push(line(steel,7,[x-sign*14,height],hub),line(cord,1.8,[x,93],[x,23],[x-sign*21,23],hub),...wheel(hub))
      return {hub,target}
    })
    scene.track=p=>routes.flatMap(({hub,target})=>{
      const end=target(p),clip=toward(end,hub,rope?17:7)
      const parts=[line(cord,2.1,hub,clip),dot(hub,2.3,gold),dot(clip,3.5,dark)]
      if(rope){
        for(const i of [5,6])parts.push(line(edge,4.3,clip,p[i]),line('#55aaa0',1.3,clip,p[i]))
      }else parts.push(line(steel,3,clip,end))
      return parts
    })
    scene.contacts=p=>{
      if(rope)return [...handle(p[6]),...handle(p[5])]
      if(cuff)return [line(edge,7,add(pick(p),-3,0),add(pick(p),3,0)),dot(pick(p),2,gold)]
      if(bar)return [line(edge,5,add(p[5],-6,0),add(p[6],6,0)),...handle(p[5]),...handle(p[6])]
      return routes.flatMap(({target})=>handle(target(p)))
    }
    return scene
  }
  function preacher(id){
    const a=side([84,34],[79,52],[104,71],[133,86],[67,98],[101,103],[104,139])
    const b=arms(a,[104,71],[107,39])
    const fixed=[...chair(69,106,false),...post(93,80),...cushion([82,65],[107,84]),
      ...frame([68,137],[136,137],[136,104],[106,71]),...frame([136,137],[182,137])]
    const trace=arc([151,79],[156,47],[128,32])
    if(id==='Cable_Preacher_Curl')return cable([a,b],126,{bar:true,fixed:[...chair(69,106,false),...post(93,80),...cushion([82,65],[107,84])],trace,label:'Preacher bench · low pulley'})
    const extend=id==='Machine_Triceps_Extension',poses=extend?[b,a]:[a,b]
    const pivot=[104,71]
    const scene={poses,label:'Arm machine · upper-arm pad and lever',fixed,
      trace:extend?arc([124,40],[148,50],[144,79]):trace,
      track:p=>{
        const [x,y]=p[5],offset=[(71-y)*.29,(x-104)*.29]
        return [line(steel,5,pivot,add(pivot,...offset),add(p[5],...offset),p[5])]
      },
      contacts:p=>[...axis(pivot),dot(pivot,2,gold),...handle(p[5])]}
    fixed.push(line(dark,2,[106,71],[143,104],[177,104],[177,26],[193,26],[193,93]),...wheel([143,104]))
    return stack(scene,193,p=>length(poses[0][5],p[5])*.72)
  }
  register('Machine_Bicep_Curl Machine_Preacher_Curls Machine_Triceps_Extension Cable_Preacher_Curl',preacher)
  register('Cable_Hammer_Curls_-_Rope_Attachment Reverse_Cable_Curl Standing_Biceps_Cable_Curl Standing_One-Arm_Cable_Curl',id=>{
    const rope=id.includes('Hammer'),single=id.includes('One-Arm')
    const pose=end=>set(standing,{3:[85,64],4:single?[82,62]:[96,61],5:end?[98,41]:[96,88],
      6:single?[79,85]:end?[109,38]:[107,85],12:[91,139]})
    return cable([pose(false),pose(true)],129,{rope,pick:single?p=>p[5]:wrist,bar:!single&&!rope,trace:arc([139,76],[151,53],[126,34])})
  })

  // Cable columns and pulley heights follow the setup in each exercise.
  register('Triceps_Pushdown Triceps_Pushdown_-_Rope_Attachment Triceps_Pushdown_-_V-Bar_Attachment Reverse_Grip_Triceps_Pushdown Cable_One_Arm_Tricep_Extension',id=>{
    const rope=id.includes('Rope'),one=id.includes('One_Arm')
    const a=arms(standing,[90,61],[113,55]),b=arms(a,[90,61],[97,86])
    const poses=[a,b].map(p=>one?set(p,{4:[81,62],6:[81,84]}):rope?set(p,{6:add(p[6],8,-4)}):p)
    return cable(poses,24,{rope,bar:!rope&&!one,pick:one?p=>p[5]:wrist,trace:arc([133,59],[133,83],[113,91])})
  })
  register('Face_Pull Rope_Straight-Arm_Pulldown Straight-Arm_Pulldown',id=>{
    const face=id==='Face_Pull',rope=face||id.startsWith('Rope')
    const a=arms(standing,[107,38],[131,34])
    const b=face?set(a,{3:[76,42],4:[89,47],5:[98,28],6:[107,35]}):arms(a,[94,62],[97,86])
    return cable([a,b],20,{rope,bar:!rope,trace:face?arc([135,16],[121,9],[105,15]):arc([146,52],[139,82],[115,89])})
  })
  register('Cable_Rope_Overhead_Triceps_Extension Triceps_Overhead_Extension_with_Rope Standing_Low-Pulley_One-Arm_Triceps_Extension',id=>{
    const one=id.includes('One-Arm')
    const a=side([142,40],[140,56],[130,33],[109,45],[139,90],[144,114],[136,139])
    const b=arms(a,[130,33],[132,10])
    return cable([a,b].map(p=>one?set(p,{4:[149,74],6:[139,88]}):set(p,{6:add(p[6],6,1)})),131,
      {left:true,rope:!one,pick:one?p=>p[5]:wrist,trace:arc([97,37],[95,14],[116,10])})
  })
  register('Cable_Shrugs Upright_Cable_Row Front_Cable_Raise Shotgun_Row',id=>{
    if(id==='Shotgun_Row'){
      const a=set(standing,{3:[108,44],5:[133,48],4:[72,60],6:[84,76],11:[59,138],10:[107,106],12:[119,138]})
      return cable([a,set(a,{3:[71,59],5:[95,58]})],53,{pick:p=>p[5],trace:arc([135,32],[119,27],[103,38])})
    }
    if(id==='Front_Cable_Raise'){
      const a=move(standing,47,0)
      return cable([a,set(a,{3:[154,39],5:[178,37]})],129,{left:true,pick:p=>p[5],trace:arc([156,88],[188,82],[192,51])})
    }
    const shrug=id==='Cable_Shrugs'
    const a=arms(standing,[95,61],[104,84])
    const b=shrug?set(a,{1:[82,32],2:[86,31],3:[95,54],4:[99,53],5:[104,77],6:[108,76]}):arms(a,[79,38],[101,46])
    return cable([a,b],128,{bar:true,trace:up(122,shrug?86:72,shrug?17:28)})
  })
  register('Cable_Deadlifts Pull_Through',id=>{
    if(id==='Pull_Through'){
      const a=arms(move(bent,45,0),[144,86],[120,103])
      return cable([a,arms(move(standing,49,0),[134,63],[133,88])],130,{left:true,rope:true,trace:arc([179,72],[185,35],[154,20])})
    }
    const a=set(front,{0:[120,52],1:[103,67],2:[137,67],3:[91,87],4:[149,87],5:[86,109],6:[154,109],7:[109,104],8:[131,104],9:[94,112],10:[146,112]})
    return cable([a,spread(front,[99,62],[94,85])],130,{dual:true,trace:up(75,100,33)})
  })
  register('Cable_Hip_Adduction One-Legged_Cable_Kickback Cable_Reverse_Crunch',id=>{
    if(id==='Cable_Reverse_Crunch'){
      const a=side([43,123],[61,125],[87,131],[110,135],[106,128],[121,99],[153,104])
      const b=set(a,{7:[100,117],8:[104,116],9:[89,87],10:[93,86],11:[119,82],12:[127,82]})
      return cable([a,b],131,{cuff:true,pick:foot,trace:arc([154,87],[146,62],[116,65])})
    }
    if(id==='Cable_Hip_Adduction'){
      const a=set(front,{10:[142,108],12:[156,133]})
      return cable([a,set(a,{10:[116,108],12:[97,135]})],132,{cuff:true,pick:p=>p[12],trace:arc([148,112],[128,120],[108,113])})
    }
    const a=side([148,32],[133,45],[158,42],[184,39],[111,82],[114,111],[112,139])
    return cable([a,set(a,{9:[90,102],11:[65,117]})],131,{cuff:true,pick:p=>p[11],trace:arc([91,136],[65,138],[54,119])})
  })
  register('Cable_Wrist_Curl Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl',()=>{
    const a=arms(seated,[89,91],[119,99])
    return cable([a,arms(a,[89,91],[119,83])],130,{bar:true,fixed:chair(78,107,false),trace:up(138,94,18)})
  })
  register('Seated_Cable_Rows Seated_One-arm_Cable_Pulley_Rows Elevated_Cable_Rows Cable_Rope_Rear-Delt_Rows Low_Pulley_Row_To_Neck Kneeling_High_Pulley_Row Kneeling_Single-Arm_High_Pulley_Row',id=>{
    const kneeling=id.startsWith('Kneeling'),high=id.includes('Neck')||id.includes('Rear-Delt')
    const one=/One-arm|Single-Arm/.test(id),rope=/Rope|Kneeling_High|Neck/.test(id)
    const a=kneeling?arms(kneel,[107,44],[128,32]):side([86,39],[81,56],[105,60],[131,63],[76,99],[112,91],[149,106])
    const b=arms(a,[64,high?51:69],[89,high?49:69])
    const fixed=kneeling?[]:[...bench([56,107],[97,107]),...frame([91,137],[160,137],[160,91]),...cushion([151,116],[164,94])]
    return cable([a,b].map(p=>one?set(p,{4:[94,76],6:[108,90]}):rope?set(p,{6:add(p[6],5,-4)}):p),
      kneeling?18:76,{fixed,rope,pick:one?p=>p[5]:wrist,trace:kneeling?arc([118,19],[90,18],[78,34]):arc([132,44],[119,31],[102,36])})
  })
  register('Close-Grip_Front_Lat_Pulldown Full_Range-Of-Motion_Lat_Pulldown One_Arm_Lat_Pulldown Underhand_Cable_Pulldowns V-Bar_Pulldown Wide-Grip_Lat_Pulldown Wide-Grip_Pulldown_Behind_The_Neck',id=>{
    const one=id.startsWith('One'),wide=id.startsWith('Wide'),dual=id.startsWith('Full')
    const center=111,span=wide?39:id.startsWith('V-')?8:20
    const pose=end=>{
      const p=move(spread(set(frontSeat,{0:[120,46],1:[105,62],2:[135,62],7:[111,102],8:[129,102]}),
        end?[85,79]:[109-span*.65,42],[120-span,end?65:22]),-9,0)
      return one?set(p,{4:[137,82],6:[129,98]}):p
    }
    const poses=[pose(false),pose(true)]
    const fixed=[...chair(center,111,false),...cushion([86,98],[136,98]),...frame([184,14],[center,14]),...wheel([center,12],6)]
    const scene={poses,label:'Lat pulldown · thigh pad and '+(one?'handle':dual?'twin cables':'bar'),fixed,trace:down(57,34,36),
      track:p=>{
        const end=one?p[5]:wrist(p)
        const cables=dual?[line(cord,2,[center,12],p[5]),line(cord,2,[center,12],p[6])]:[line(cord,2,[center,12],end)]
        return [...cables,...(dual||one?[]:[line(dark,4,add(p[5],-7,3),p[5],p[6],add(p[6],7,3))])]
      },contacts:p=>[...handle(p[5]),...(one?[]:handle(p[6]))]}
    return stack(scene,198,p=>(p[5][1]-22)*.8)
  })
  register('Cable_Chest_Press Standing_Cable_Chest_Press Incline_Cable_Chest_Press Cable_Shoulder_Press Seated_Cable_Shoulder_Press Alternating_Cable_Shoulder_Press Cable_Crossover Low_Cable_Crossover Cable_Iron_Cross Single-Arm_Cable_Crossover Cable_Rear_Delt_Fly Cable_Seated_Lateral_Raise High_Cable_Curls Overhead_Cable_Curl',id=>{
    const tall=/Standing|Alternating|^Cable_Shoulder|Crossover|Cross|Rear_Delt|Curl/.test(id)
    const body=tall?front:frontSeat
    const fixed=tall?[]:chair(120,104)
    const y=body[1][1]
    let a,b,height,trace,cross=false
    if(id.includes('Shoulder')){
      const start=spread(body,[80,y+5],[81,y-18]),end=spread(body,[99,y-22],[106,10])
      a=id.startsWith('Alternating')?set(start,{4:end[4],6:end[6]}):start
      b=id.startsWith('Alternating')?set(end,{4:start[4],6:start[6]}):end
      height=130
      trace=up(64,46,27)
    }else if(id.includes('Curl')){
      a=spread(body,[82,39],[60,38])
      b=spread(body,[82,39],[97,20])
      height=16
      trace=arc([57,27],[64,7],[82,13])
    }else if(id.includes('Chest')){
      a=spread(body,[85,y+18],[94,y+5])
      b=spread(body,[99,y],[114,id.startsWith('Incline')?y-16:y+1])
      height=y+15
      trace=arc([72,40],[82,26],[99,28])
    }else{
      const raise=id.includes('Lateral'),low=id.includes('Low'),back=id.includes('Rear')
      const wide=spread(body,[81,y+4],[59,y+2])
      const close=spread(body,[94,y+24],[113,y+41])
      a=raise?close:back?spread(body,[100,43],[115,44]):low?spread(body,[86,57],[76,78]):wide
      b=raise||back?wide:low?spread(body,[98,52],[114,35]):close
      height=low||raise?130:17
      cross=back||raise
      trace=raise||back?arc([94,76],[69,76],[61,60]):low?arc([68,62],[70,36],[93,31]):arc([65,55],[69,78],[90,84])
    }
    if(id.startsWith('Single-Arm')){
      const closed=b
      b=set(a,{4:closed[4],6:closed[6]})
      a=closed
      trace=arc([93,82],[62,83],[58,57])
    }
    return cable([a,b],height,{dual:true,cross,fixed,trace})
  })
  register('Standing_Low-Pulley_Deltoid_Raise Bent_Over_Low-Pulley_Side_Lateral External_Rotation_with_Cable Cable_Internal_Rotation',id=>{
    const rotation=id.includes('Rotation'),internal=id.includes('Internal'),lean=id.includes('Bent')
    const body=internal?set(frontSeat,{0:[120,62],1:[105,80],2:[135,80],7:[111,130],8:[129,130],9:[95,133],10:[145,133],11:[88,139],12:[152,139]}):
      lean?set(front,{0:[120,60],1:[103,70],2:[137,70],4:[147,89],6:[135,106]}):front
    const elbow=internal?[103,103]:[102,62]
    const a=rotation?set(body,{3:elbow,5:add(elbow,internal?-23:22,-2)}):set(body,{3:[107,lean?91:60],5:[122,lean?108:81]})
    const b=rotation?set(a,{5:add(elbow,internal?22:-23,-2)}):set(a,{3:[80,lean?73:41],5:[58,lean?69:37]})
    return cable([a,b],rotation?elbow[1]:130,{left:internal,pick:p=>p[5],trace:rotation?
      (internal?arc([84,86],[101,75],[120,88]):arc([113,51],[96,37],[80,49])):arc([89,lean?106:80],[56,lean?104:79],[50,lean?78:52])})
  })


  register('Cable_Crunch Rope_Crunch Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists Standing_Rope_Crunch Cable_Seated_Crunch',id=>{
    const sit=id.includes('Seated'),stand=id.includes('Standing'),left=sit||stand
    const a=sit?move(arms(seated,[94,73],[90,51]),44,0):stand?move(arms(standing,[100,54],[95,36]),41,0):
      arms(kneel,[105,71],[102,46])
    const b=set(a,{0:stand?[174,59]:[left?174:119,95],1:[left?157:103,left&&stand?50:86],
      2:[left?161:107,left&&stand?49:85],3:[left?141:100,stand?70:109],4:[left?147:107,stand?69:107],
      5:[left?163:130,stand?70:104],6:[left?171:135,stand?68:101]})
    return cable([a,b],19,{rope:true,left,fixed:sit?chair(122,107,false):[],trace:left?down(189,stand?28:52):down(144,62,35)})
  })
  register('Kneeling_Cable_Triceps_Extension',()=>{
    const a=side([159,84],[142,81],[169,83],[149,64],[110,108],[124,139],[93,139])
    return cable([a,arms(a,[169,83],[195,78])],20,{bar:true,left:true,fixed:bench([149,99],[181,99]),trace:arc([161,51],[193,42],[204,66])})
  })
  register('Cable_Lying_Triceps_Extension Low_Cable_Triceps_Extension Cable_Incline_Pushdown Cable_Incline_Triceps_Extension Lying_Close-Grip_Bar_Curl_On_High_Pulley Lying_Cable_Curl',id=>{
    if(id==='Lying_Cable_Curl'){
      const a=side([35,125],[54,129],[80,121],[106,115],[103,129],[139,129],[174,129])
      return cable([a,arms(a,[80,121],[67,97])],130,{bar:true,fixed:cushion([25,139],[154,139]),trace:arc([118,104],[111,81],[81,83])})
    }
    const incline=id.includes('Incline'),curl=id.includes('Curl'),rope=id.startsWith('Low')
    const a=incline?side([87,50],[100,64],[119,48],[142,34],[130,97],[162,102],[166,139]):
      side([84,86],[103,87],[103,62],[103,36],[148,87],[181,103],[184,139])
    const b=incline?arms(a,[119,48],[97,31]):arms(a,[103,62],curl?[124,77]:[79,55])
    const poses=id.includes('Pushdown')?[arms(a,[119,77],[144,86]),a]:rope?[b,a]:[a,b]
    const fixed=incline?[...chair(134,105,false),...cushion([82,59],[121,103])]:bench([84,98],[158,98])
    return cable(poses,incline||curl?20:130,{bar:!rope,rope,left:true,fixed,trace:incline?undefined:curl?down(141,40,27):rope?arc([82,39],[80,26],[96,21]):arc([99,21],[75,21],[69,45])})
  })
  register('Flat_Bench_Cable_Flyes Incline_Cable_Flye',id=>{
    const incline=id.includes('Incline')
    const body=set(frontSeat,{0:[120,incline?56:84],1:[105,78],2:[135,78],7:[111,105],8:[129,105],9:[90,113],10:[150,113],11:[85,139],12:[155,139]})
    return cable([spread(body,[82,76],[61,69]),spread(body,[99,53],[114,33])],130,
      {fixed:[...chair(120,113,false),...cushion([120,incline?52:78],[120,105])],dual:true,trace:arc([62,51],[69,27],[96,25])})
  })
  register('One-Arm_High-Pulley_Cable_Side_Bends Standing_Cable_Wood_Chop Standing_Cable_Lift Cable_Judo_Flip Pallof_Press Pallof_Press_With_Rotation',id=>{
    if(id.includes('Side_Bends')){
      const a=set(front,{3:[89,61],5:[112,79],4:[145,60],6:[151,37]})
      return cable([a,set(a,{0:[144,26],1:[118,33],2:[144,47],3:[98,53],4:[147,70],6:[164,50]})],15,{pick:p=>p[6],trace:down(101,15,18)})
    }
    if(id.startsWith('Pallof')){
      const a=move(arms(standing,[93,58],[106,45]),43,0)
      const b=arms(a,[151,45],[175,44])
      return cable([a,b],44,{left:true,trace:arc([150,28],[166,19],[181,29])})
    }
    const flip=id.includes('Judo'),low=id.includes('Lift')||flip
    const pose=(e,w)=>set(front,{3:e,4:add(e,20,3),5:w,6:add(w,6,2),11:[91,139],12:[149,139]})
    return cable([pose([124,low?61:40],[148,low?77:24]),pose([94,low?42:63],[80,low?24:82])],
      low?130:18,{rope:flip,trace:low?arc([111,76],[86,69],[75,43]):arc([108,27],[84,37],[77,63])})
  })
  register('Cable_Russian_Twists Bosu_Ball_Cable_Crunch_With_Side_Bends',id=>{
    if(id.startsWith('Bosu')){
      const a=set(frontSeat,{0:[120,87],1:[105,100],2:[135,100],3:[101,78],4:[139,78],5:[102,55],6:[138,55],7:[111,128],8:[129,128],9:[88,106],10:[152,106],11:[74,139],12:[166,139]})
      return cable([a,set(a,{0:[105,69],1:[93,87],2:[122,79],3:[85,68],4:[125,58],5:[83,46],6:[123,36]})],129,
        {dual:true,fixed:[['M86 139 A34 34 0 0 1 154 139 Z',pad,6],...base(120,140,39)],trace:up(163,98,31)})
    }
    const a=side([86,63],[106,68],[106,44],[106,19],[146,77],[179,94],[179,138])
    return cable([a,arms(a,[122,50],[145,39])],52,{left:true,fixed:[dot([111,109],33,edge),dot([111,109],30,'#70b5aa')],trace:arc([122,14],[147,12],[155,28])})
  })


  // Resistance machines. Rollers, pads and levers use the same body landmarks
  // as the animation. The selector stack travels a bounded illustrative distance.
  function resistance(poses,label,fixed,pivot,attach,trace,{roller=false,loaded=false}={}){
    const scene={poses,label,fixed,trace,
      track:p=>{
        const point=attach(p)
        return [...frame(pivot,point),...axis(pivot),...(loaded?plate(toward(point,pivot,17)):[])]
      },
      contacts:p=>roller?[dot(attach(p),7,edge),dot(attach(p),4,pad),dot(attach(p),2,gold)]:handle(attach(p))}
    if(loaded)return scene
    fixed.push(...frame([76,138],[196,138]))
    return stack(scene,198,p=>length(attach(poses[0]),attach(p))*.78)
  }
  register('Machine_Bench_Press Leverage_Chest_Press Leverage_Decline_Chest_Press Leverage_Incline_Chest_Press Machine_Shoulder_Military_Press Leverage_Shoulder_Press Dip_Machine Leverage_Iso_Row Leverage_High_Row',id=>{
    const high=id.includes('High'),row=id.includes('Row'),press=id.includes('Shoulder'),dip=id==='Dip_Machine'
    const loaded=id.startsWith('Leverage')
    const a=row?arms(seated,[98,high?40:58],[123,high?26:60]):
      press?arms(seated,[103,55],[104,32]):dip?arms(seated,[61,72],[86,77]):arms(seated,[67,78],[94,63])
    const b=row?arms(seated,[66,77],[91,70]):press?arms(seated,[88,33],[88,10]):
      dip?arms(seated,[77,79],[84,102]):arms(seated,[100,57],[124,id.includes('Decline')?76:id.includes('Incline')?39:56])
    const pivot=press?[42,53]:dip?[44,89]:row?[149,high?69:110]:[106,19]
    const fixed=[...chair(78,107,!row),...frame([47,138],[147,138]),...base(49),...base(148)]
    if(row)fixed.push(...frame([149,138],pivot),...cushion([94,87],[94,61]))
    else if(press||dip)fixed.push(...frame([47,138],pivot))
    else fixed.push(...frame([47,138],[47,19],pivot))
    return resistance([a,b],dip?'Seated dip machine':row?'Lever row · chest support':(loaded?'Plate-loaded':'Seated')+(press?' shoulder press':' chest press'),fixed,pivot,p=>p[5],
      row?arc([135,45],[136,77],[111,80]):press?up(124,40,26):dip?down(53,77):arc([97,41],[118,26],[136,42]),{loaded})
  })
  register('Leverage_Deadlift Leverage_Shrug Lying_T-Bar_Row',id=>{
    const row=id.includes('Row'),shrug=id.includes('Shrug')
    const a=row?side([133,43],[116,61],[119,84],[124,107],[85,93],[66,116],[46,136]):shrug?standing:bent
    const b=row?arms(a,[95,78],[120,80]):shrug?set(a,{1:[82,31],2:[86,30],3:[85,56],4:[89,55],5:[91,79],6:[95,78]}):standing
    const pivot=[178,129],fixed=[...base(174,140,24),...frame(pivot,[178,138],[49,138]),...base(52)]
    if(row)fixed.push(...post(105,89),...cushion([99,87],[124,64]))
    return resistance([a,b],row?'Chest-supported T-bar row':'Plate-loaded lever machine',fixed,pivot,p=>p[5],up(row?143:121,shrug?84:97),{loaded:true})
  })
  register('Butterfly Reverse_Machine_Flyes Thigh_Abductor Thigh_Adductor',id=>{
    const legs=id.startsWith('Thigh')
    const close=legs?set(frontSeat,{9:[115,113],10:[125,113],11:[114,139],12:[126,139]}):spread(frontSeat,[99,54],[113,46])
    const wide=legs?set(frontSeat,{9:[82,104],10:[158,104],11:[76,139],12:[164,139]}):spread(frontSeat,[82,55],[61,49])
    const outward=id.includes('Abductor')||id.includes('Reverse')
    const poses=outward?[close,wide]:[wide,close]
    const fixed=[...post(120,106),...cushion([99,106],[141,106]),...cushion([120,94],[120,52]),...frame([120,138],[199,138])]
    if(!legs)fixed.push(...frame([120,103],[120,12],[195,12]),...frame([92,12],[148,12]))
    const hinges=legs?[[114,125],[126,125]]:[[92,12],[148,12]]
    const contact=(p,i)=>legs?add(p[9+i],(i?1:-1)*(outward?7:-6),0):p[5+i]
    const scene={poses,label:legs?'Hip machine · thigh pads':'Pec deck · pivoting arms',fixed,
      trace:outward?arc([99,legs?89:41],[78,legs?78:24],[60,legs?92:34]):arc([60,legs?89:35],[78,legs?78:21],[99,legs?91:33]),
      track:p=>hinges.flatMap((v,i)=>[...frame(v,contact(p,i)),...axis(v)]),
      contacts:p=>hinges.flatMap((_,i)=>legs?cushion(add(contact(p,i),0,-3),add(contact(p,i),0,4)):handle(contact(p,i)))}
    return stack(scene,206,p=>length(poses[0][legs?9:5],p[legs?9:5])*.73)
  })
  register('Leg_Extensions Single-Leg_Leg_Extension Seated_Leg_Curl Lying_Leg_Curls Standing_Leg_Curl',id=>{
    const lie=id.startsWith('Lying'),stand=id.startsWith('Standing'),curl=id.includes('Curl')
    let a,b,fixed
    if(lie){
      a=side([42,71],[61,77],[57,99],[40,89],[106,73],[140,83],[173,90])
      b=set(a,{11:[145,49],12:[152,50]})
      fixed=[...bench([51,89],[126,89]),...cushion([70,87],[104,82]),...cushion([104,82],[133,92]),...frame([126,113],[140,83])]
    }else if(stand){
      a=side([138,32],[123,45],[122,69],[146,66],[94,80],[97,110],[98,139])
      b=set(a,{11:[67,109]})
      fixed=[...post(137,75),...cushion([120,76],[150,76]),...frame([137,137],[97,110])]
    }else{
      a=arms(seated,[74,80],[88,96])
      b=set(a,{11:[149,97],12:id.startsWith('Single')?a[12]:[155,96]})
      fixed=[...chair(78,108),...frame([79,133],[111,101])]
      if(curl)fixed.push(...cushion([90,92],[106,93]))
    }
    const poses=curl&&!stand&&!lie?[b,a]:[a,b]
    const axisPoint=a[9]
    return resistance(poses,curl?'Leg curl · ankle roller':'Leg extension · shin roller',fixed,axisPoint,
      p=>toward(p[11],p[9],5),lie?arc([167,65],[174,42],[156,35]):stand?arc([83,133],[61,138],[54,113]):
      curl?arc([166,101],[158,135],[130,138]):arc([130,138],[162,135],[166,103]),{roller:true})
  })
  register('Leg_Press Narrow_Stance_Leg_Press Calf_Press_On_The_Leg_Press_Machine Calf_Press Lying_Machine_Squat',id=>{
    const calf=id.startsWith('Calf'),flat=id==='Calf_Press'||id.startsWith('Lying')
    const a=side([42,62],[53,78],[67,102],[84,109],[84,111],[91,75],[123,flat?110:83])
    const b=set(a,{9:flat?[121,104]:[109,81],10:flat?[125,104]:[113,80],11:flat?[157,110]:[137,59],12:flat?[162,109]:[142,58]})
    const poses=calf?[b,set(b,{11:add(b[11],6,flat?0:-5),12:add(b[12],6,flat?0:-5)})]:[a,b]
    const fixed=[...frame([50,138],[185,138]),...base(52),...base(186),...post(89,119),...cushion([69,120],[106,120]),...cushion([37,72],[74,117]),
      ...frame([99,133],flat?[199,133]:[195,31]),...frame([184,137],flat?[184,133]:[195,31])]
    return {poses,label:calf?'Calf press · sliding platform':'Leg press · sliding sled',fixed,
      track:p=>{
        const q=foot(p),c=add(q,flat?18:15,flat?0:-11)
        return [...frame(q,c,add(c,flat?0:12,flat?21:12)),...plate(c),
          ...cushion(add(q,flat?5:-10,flat?-19:-18),add(q,flat?5:18,flat?19:10))]
      },trace:flat?arc([130,85],[151,77],[170,85]):arc([108,62],[109,44],[130,34])}
  })
  register('Hack_Squat Narrow_Stance_Hack_Squats',()=>{
    const a=side([70,34],[80,49],[105,63],[91,43],[105,83],[127,109],[150,136])
    const b=side([45,63],[55,78],[80,92],[66,72],[80,112],[114,110],[150,136])
    return {poses:[a,b],label:'Hack squat · angled carriage',fixed:[...frame([39,140],[136,20]),...frame([137,21],[137,139],[38,139]),...base(51),...base(149),...cushion([138,143],[173,120])],
      track:p=>[...cushion(add(p[1],-9,3),add(p[7],-9,4)),...cushion(add(p[1],-7,-9),add(p[1],10,-8)),...plate(add(p[1],-16,17))],
      trace:arc([50,28],[25,37],[24,67])}
  })
  register('Seated_Calf_Raise Standing_Calf_Raises Calf-Machine_Shoulder_Shrug Donkey_Calf_Raises',id=>{
    const sit=id.startsWith('Seated'),shrug=id.includes('Shrug'),donkey=id.includes('Donkey')
    const a=sit?arms(seated,[85,77],[109,88]):donkey?side([138,80],[119,76],[121,100],[147,99],[74,81],[77,109],[77,138]):arms(standing,[105,52],[96,33])
    const b=sit?set(a,{9:[111,94],10:[115,93],11:[110,132],12:[118,132]}):
      set(move(a,0,-7),shrug?{7:a[7],8:a[8],9:a[9],10:a[10],11:a[11],12:a[12]}:donkey?{1:a[1],2:a[2],3:a[3],4:a[4],5:a[5],6:a[6],0:a[0]}:{})
    const fixed=[...post(163,23),...frame([162,137],[73,137]),...(sit?chair(79,106,false):[]),...(donkey?cushion([123,106],[163,106]):[])]
    const contact=p=>sit?add(p[9],0,-9):donkey?add(p[7],0,-10):add(p[1],0,-7)
    const scene={poses:[a,b],label:'Calf machine · padded lever',fixed,trace:up(sit?143:54,sit?97:72),
      track:p=>[...frame([163,contact(p)[1]],contact(p)),...axis([163,contact(p)[1]]),...cushion(add(contact(p),-7,0),add(contact(p),11,0))],
      contacts:p=>[line('#18191c',5,p[11],[a[11][0]+12,140])]}
    return stack(scene,195,p=>length(contact(p),contact(a))*2)
  })
  register('Ab_Crunch_Machine Knee_Hip_Raise_On_Parallel_Bars',id=>{
    if(id.startsWith('Knee')){
      const a=arms(standing,[82,63],[106,63])
      return {poses:[a,set(a,{9:[109,76],10:[113,75],11:[117,105],12:[125,104]})],
        label:'Vertical knee raise · arm supports',fixed:[...post(69,28),...frame([69,75],[105,75],[105,63]),...cushion([70,76],[70,43]),...cushion([76,71],[98,71]),...base(90,141,43)],
        contacts:p=>handle(p[5]),trace:arc([110,132],[140,125],[136,96])}
    }
    const a=arms(seated,[100,72],[92,49])
    const b=side([128,79],[111,73],[106,95],[128,88],[77,99],[111,101],[111,139])
    return resistance([a,b],'Ab crunch · hinged handles',[...chair(78,107),...frame([46,139],[46,65],[71,80]),...cushion([108,132],[122,132])],[71,80],p=>p[5],arc([111,35],[146,40],[149,76]))
  })
  register('Glute_Ham_Raise Reverse_Hyperextension Hyperextensions_Back_Extensions',id=>{
    const reverse=id.startsWith('Reverse'),gh=id.startsWith('Glute')
    const a=reverse?side([40,54],[58,62],[62,87],[40,83],[104,63],[108,99],[105,132]):
      gh?side([184,69],[166,72],[149,86],[163,71],[124,76],[92,78],[57,79]):side([157,108],[151,90],[133,99],[149,90],[113,72],[87,97],[61,123])
    const b=reverse?set(a,{9:[139,66],10:[143,65],11:[173,69],12:[179,68]}):
      gh?side([98,12],[99,29],[86,50],[107,34],[103,67],[92,78],[57,79]):side([159,26],[145,41],[144,65],[149,46],[113,72],[87,97],[61,123])
    const fixed=reverse?[...bench([57,73],[101,73]),...frame([57,98],[40,83])]:
      [...post(56,gh?74:112),...post(gh?92:110,gh?87:81),...cushion([55,gh?68:111],[55,gh?87:128]),dot([gh?92:110,gh?90:83],11,pad)]
    return {poses:[a,b],fixed,label:gh?'Glute-ham developer':'Hyperextension bench',trace:reverse?arc([137,131],[176,121],[187,87]):arc([192,gh?50:95],[198,16],[gh?135:165,13]),
      track:reverse?p=>[...frame([105,75],p[11]),dot(p[11],8,pad)]:undefined}
  })


  // A Smith carriage travels vertically on guides. The locked rail is also
  // used as an elevated support in exercises that list it as a setup option.
  function rack(poses,contact,trace,fixed=[],locked=false){
    fixed.push(...frame([42,139],[42,9],[198,9],[198,139]))
    for(const x of [42,198]){
      fixed.push(...base(x),line(dark,2,[x,15],[x,137]))
      for(let y=27;y<134;y+=12)fixed.push(dot([x,y],1.5,pale))
    }
    return {poses,label:locked?'Smith rack · fixed bar':'Smith machine · guided bar',fixed,trace,
      track:p=>{
        const y=contact(p)[1]
        const parts=[line(dark,5,[31,y],[209,y]),line(light,1,[31,y-1],[209,y-1])]
        for(const x of [42,198]){
          parts.push(line(edge,10,[x,y-4],[x,y+4]),dot([x,y],2,gold))
          if(!locked){
            const plate=x===42?56:184
            parts.push(line(dark,9,[plate,y-9],[plate,y+9]),line(steel,3,[plate-1,y-9],[plate-1,y+9]))
          }
        }
        return parts
      },contacts:p=>handle(contact(p))}
  }
  register('Smith_Machine_Bench_Press Smith_Machine_Close-Grip_Bench_Press Smith_Machine_Decline_Press Decline_Smith_Press Smith_Machine_Incline_Bench_Press Smith_Incline_Shoulder_Raise Smith_Machine_Overhead_Shoulder_Press',id=>{
    const overhead=id.includes('Overhead'),incline=id.includes('Incline'),raise=id.endsWith('Raise')
    const y=incline?65:id.includes('Decline')?105:90
    const a=overhead?arms(seated,[103,57],[100,37]):side([73,y-6],[90,y],[111,y+7],[105,y-14],[133,93],[158,105],[163,139])
    const b=overhead?arms(a,[86,35],[92,15]):arms(a,[97,y-24],[105,y-46])
    const fixed=overhead?chair(76,105):[...post(96,y+11),...post(141,103),...cushion([71,y+6],[141,104])]
    return rack([raise?arms(a,[101,y-19],[105,y-39]):a,b],p=>p[5],up(130,overhead?42:y-14,overhead||raise?18:30),fixed)
  })
  register('Smith_Machine_Leg_Press Smith_Machine_Hip_Raise',id=>{
    const hip=id.includes('Hip')
    const a=side([72,103],[88,105],[110,105],[130,107],[132,105],[112,76],[136,61])
    const b=set(a,{9:[128,70],10:[132,69],11:[136,35],12:[143,35]})
    return rack(hip?[b,set(b,{7:[131,94],8:[135,93],9:[127,59],10:[131,58],11:[136,24],12:[143,24]})]:[a,b],foot,up(158,hip?46:64),bench([78,116],[141,116]))
  })
  register('Smith_Machine_Behind_the_Back_Shrug Smith_Machine_Upright_Row Smith_Machine_One-Arm_Upright_Row Smith_Machine_Hang_Power_Clean Smith_Machine_Bent_Over_Row Smith_Machine_Stiff-Legged_Deadlift',id=>{
    const row=id.includes('Bent'),dead=id.includes('Deadlift'),clean=id.includes('Clean'),shrug=id.includes('Shrug')
    const start=move(standing,28,3)
    const a=shrug?arms(start,[102,64],[98,88]):row||dead||clean?move(bent,8,0):arms(start,[119,64],[124,90])
    let b=shrug?set(a,{1:[110,35],2:[114,34],3:[102,57],4:[106,56],5:[98,81],6:[102,80]}):
      row?arms(a,[94,64],[116,77]):dead?arms(start,[114,66],[116,90]):clean?arms(start,[137,48],[116,44]):arms(start,[99,39],[124,48])
    if(id.includes('One-Arm'))b=set(b,{4:[110,64],6:[109,87]})
    return rack([a,b],p=>p[5],up(151,row||dead?107:82,shrug?17:27))
  })
  register('Chair_Squat Smith_Machine_Squat Smith_Machine_Pistol_Squat Smith_Single-Leg_Split_Squat Lunge_Sprint Smith_Machine_Calf_Raise Smith_Machine_Reverse_Calf_Raises',id=>{
    const calf=id.includes('Calf'),reverse=id.includes('Reverse'),split=id.includes('Split'),lunge=id==='Lunge_Sprint'
    let a=side([113,26],[112,43],[131,60],[121,41],[108,84],[120,110],[121,138])
    let b=side([118,60],[112,77],[131,94],[121,75],[95,112],[128,113],[121,138])
    const fixed=[]
    if(split||lunge){
      a=set(a,{9:[126,111],11:[146,138],10:[98,114],12:split?[77,103]:[75,138]})
      b=set(b,{7:[108,109],8:[112,108],9:[140,110],11:a[11],10:[98,134],12:a[12]})
      if(split)fixed.push(...chair(79,111,false))
    }else if(id.includes('Pistol')){
      a=set(a,{10:[140,101],12:[164,117]})
      b=set(b,{10:[133,103],12:[166,103]})
    }else if(calf){
      a=move(a,0,-4)
      b=move(a,0,reverse?2:-7)
      fixed.push(line(dark,7,[113,141],[145,141]))
    }
    const scene=rack([a,b],p=>p[5],calf?up(153,66):down(153,40,36),fixed)
    if(calf)scene.contacts=p=>[...handle(p[5]),line('#18191c',5,p[11],reverse?[136,136-(p[11][1]-134)*5]:[136,136])]
    return scene
  })
  register('Incline_Push-Up_Close-Grip Incline_Push-Up_Medium Incline_Push-Up_Reverse_Grip Incline_Push-Up_Wide Inverted_Row London_Bridges',id=>{
    if(id==='Inverted_Row'){
      const a=side([68,98],[86,99],[86,76],[86,52],[120,113],[149,125],[177,139])
      const b=side([89,39],[99,54],[109,74],[86,52],[125,90],[151,116],[177,139])
      return rack([a,b],p=>p[5],up(132,80,29),[],true)
    }
    if(id==='London_Bridges'){
      const a=side([120,25],[119,41],[137,54],[151,38],[129,81],[139,108],[150,136])
      const b=side([81,79],[92,91],[113,79],[137,73],[112,109],[131,123],[150,136])
      const scene=rack([a,b],foot,down(83,32,28),[],true)
      scene.contacts=p=>[line(pad,3,[151,10],p[5],foot(p)),...handle(p[5])]
      return scene
    }
    const a=side([156,33],[142,46],[150,66],[159,85],[113,82],[92,110],[72,138])
    const b=side([174,63],[158,70],[137,77],[159,85],[123,97],[97,117],[72,138])
    return rack([a,b],p=>p[5],down(125,30),[],true)
  })
  register('Dips_-_Chest_Version Parallel_Bar_Dip',id=>{
    const a=side([122,21],[115,38],[113,62],[112,86],[111,79],[114,107],[91,123])
    const b=side([136,44],[123,57],[100,70],[112,86],[108,98],[110,128],[80,134])
    if(id==='Parallel_Bar_Dip'){b[0]=[123,41];b[1]=[114,58];b[2]=[118,57]}
    return {poses:[a,b],label:'Parallel bars',fixed:[...post(72,86),...post(165,86),...frame([72,86],[165,86])],contacts:p=>handle(p[5]),trace:down(156,26)}
  })


  // Cyclic equipment follows the crank or slide. Solve the intervening knee
  // position from the hip and pedal so both feet stay connected.
  const cycle=fn=>Array.from({length:24},(_,i)=>fn(i*Math.PI/12))
  function joint(a,b,r,dir=1){
    const d=Math.max(.1,length(a,b)),k=dir*Math.sqrt(Math.max(0,r*r-d*d/4))/d
    return add(mid(a,b),(b[1]-a[1])*k,(a[0]-b[0])*k)
  }
  register('Bicycling_Stationary Fan_Bike Recumbent_Bike Elliptical_Trainer',id=>{
    const low=id==='Recumbent_Bike',fan=id==='Fan_Bike',elliptic=id==='Elliptical_Trainer'
    const crank=low?[149,107]:elliptic?[117,121]:[107,112]
    const poses=cycle(a=>{
      const p=low?side([64,55],[71,72],[85,93],[102,98],[92,109],[119,90],[150,115]):
        elliptic?side([107,25],[102,43],[122,61],[148,53],[99,82],[131,108],[111,123]):
        side([126,27],[111,42],[124,62],[149,54],[91,78],[121,97],[104,124])
      for(let i=0;i<2;i++){
        const t=a+i*Math.PI
        const f=add(crank,(elliptic?25:13)*Math.cos(t),(elliptic?9:13)*Math.sin(t))
        p[11+i]=f
        p[9+i]=joint(p[7+i],f,low?35:26)
        if(fan||elliptic){
          p[5+i]=[146-11*Math.cos(t),50]
          p[3+i]=joint(p[1+i],p[5+i],25,-1)
        }
      }
      return p
    })
    const hub=elliptic?[176,114]:low?[148,107]:[160,108]
    const fixed=[...frame([69,137],[180,137]),...base(69),...base(180),
      ...frame([91,136],crank,hub,[174,137]),...wheel(hub,fan?29:23)]
    if(low)fixed.push(...chair(92,117))
    else{
      fixed.push(...frame([159,129],[160,50],[150,50]),...cushion([151,46],[166,43]))
      if(!elliptic)fixed.push(...frame([101,128],[90,86]),...cushion([79,86],[101,86]))
    }
    return {poses,fixed,label:elliptic?'Elliptical · linked handles and pedals':low?'Recumbent bike':fan?'Fan bike · moving handles':'Stationary bike · pedal crank',
      trace:arc([64,96],[44,110],[62,124]),track:p=>{
        const pieces=elliptic?[]:[line(dark,4,p[11],p[12]),...axis(crank)]
        for(const i of [0,1]){
          const f=p[11+i]
          if(elliptic)pieces.push(line(steel,4,hub,add(f,0,6)))
          if(fan||elliptic)pieces.push(line(steel,4,p[5+i],[158,87],elliptic?add(f,0,6):hub),...axis([158,87]))
          pieces.push(line(edge,5,add(f,-6,5),add(f,9,5)))
        }
        return pieces
      },contacts:p=>low?[]:[...handle(p[5]),...handle(p[6])]}
  })
  register('Walking_Treadmill Jogging_Treadmill Running_Treadmill Stairmaster Step_Mill',id=>{
    const stairs=id==='Step_Mill'||id==='Stairmaster'
    const run=id==='Running_Treadmill'
    const poses=cycle(a=>{
      const p=move(standing,23,-4)
      p[0]=[111,20]
      p[7]=[103,79];p[8]=[107,79]
      for(let i=0;i<2;i++){
        const t=a+i*Math.PI,c=Math.cos(t),s=Math.sin(t)
        const f=stairs?[110+12*c,116-13*c+6*s]:[106+(run?31:24)*c,132-Math.max(0,-s)*(run?24:13)]
        p[11+i]=f
        p[9+i]=joint(p[7+i],f,stairs?28:31)
        p[3+i]=stairs?[125,52]:[106-16*c,54]
        p[5+i]=stairs?[150,54]:[122-17*c,run?49+13*c:68+6*c]
      }
      return p
    })
    const fixed=[...frame([181,135],[172,48],[149,54]),...cushion([161,30],[179,42]),...frame([166,35],[172,48]),
      ...base(174,141,24),...base(61,141,21)]
    if(!stairs)fixed.push(line(dark,8,[49,140],[188,140]),line(pad,2,[50,136],[184,136]),...wheel([48,140],5),...wheel([187,140],5))
    else fixed.push(...frame([56,137],[168,89],[176,133]),...frame([56,137],[177,137]))
    return {poses,fixed,finish:.25,label:stairs?'Stair climber · alternating steps':'Treadmill · moving belt',
      trace:stairs?arc([71,115],[72,93],[91,86]):arc([84,89],[64,101],[69,120]),
      track:p=>stairs?p.slice(11).map(f=>line(pad,6,add(f,-10,6),add(f,11,6))):
        [line(gold,2,[p[11][0]-10,140],[p[11][0],140])]}
  })
  register('Rowing_Stationary',()=>{
    const a=side([132,42],[119,58],[139,65],[161,70],[99,96],[124,72],[141,107])
    const drive=side([75,38],[75,55],[99,61],[122,70],[72,96],[108,89],[141,107])
    const b=side([54,40],[62,56],[48,78],[73,75],[74,96],[108,89],[141,107])
    const fixed=[...frame([44,112],[184,112]),...post(49,114),...post(183,114),...wheel([189,93],25),
      ...frame([136,120],[154,99]),...cushion([138,113],[150,98]),line(steel,4,[190,83],[180,53]),...cushion([173,47],[185,50])]
    return {poses:[a,drive,b,drive],fixed,label:'Rowing machine · sliding seat',
      trace:arc([147,36],[118,16],[94,32]),track:p=>[...cushion(add(p[7],-10,9),add(p[7],14,9)),line(cord,2,[186,74],p[5])],contacts:p=>handle(p[5])}
  })

  return {get,bind,markup,background:scene=>group(scene.fixed,'machine-frame')}
})()
if(typeof module!=='undefined')module.exports=Machines
