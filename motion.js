// Pose order: head, paired shoulders, elbows, wrists, hips, knees and ankles.
const Motion=(()=>{
  const machines=typeof module==='undefined'?Machines:require('./machines')
  const apparatus=typeof module==='undefined'?Apparatus:require('./apparatus')
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  const mid=(p,i)=>mix(p[i],p[i+1],.5)
  const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
  const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])
  const polar=([x,y],r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)]
  const round=([x,y])=>[Math.round(x*10)/10,Math.round(y*10)/10]
  const torso=p=>dist(mid(p,1),mid(p,7))
  const shift=(p,anchor,target,k)=>p.map(([x,y])=>[(x-anchor[0])*k+target[0],(y-anchor[1])*k+target[1]])
  // Compensate for a change in camera zoom and position across source photos.
  function align(a,b){
    const size=torso(a)/Math.max(1,torso(b))
    const k=Math.max(.68,Math.min(1.45,size))
    const center=[128,128]
    const normalized=shift(b,center,center,k)
    const anchors=[11,12,7,8,1,2,5,6]
    const anchor=anchors.sort((i,j)=>dist(a[i],normalized[i])-dist(a[j],normalized[j]))[0]
    return shift(b,b[anchor],a[anchor],k)
  }
  // Interpolate joint angles along the short arc. Blend toward the photographed
  // projections where foreshortening or a planted hand or foot constrains a limb.
  function interpolate(a,b,t){
    const result=a.map((q,i)=>mix(q,b[i],t))
    for(const [parent,joint] of [[1,3],[2,4],[7,9],[8,10],[3,5],[4,6],[9,11],[10,12]]){
      const start=angle(a[parent],a[joint]),delta=angle(b[parent],b[joint])-start
      const radians=start+Math.atan2(Math.sin(delta),Math.cos(delta))*t
      const length=dist(a[parent],a[joint])*(1-t)+dist(b[parent],b[joint])*t
      const movement=dist(a[joint],b[joint])
      const weight=Math.min(1,movement/18)*(Math.abs(Math.sin(delta/2))>.94 ? .25 : .85)
      result[joint]=mix(result[joint],polar(result[parent],length,radians),weight)
    }
    // Interpolating two elbows independently can separate hands that are
    // clasped or gripping a horizontal bar. Preserve the shared coordinates.
    for(const axis of [0,1]){
      if(a[5][axis]===a[6][axis]&&b[5][axis]===b[6][axis]){
        result[5][axis]=result[6][axis]=(result[5][axis]+result[6][axis])/2
      }
    }
    return result
  }
  function poseAt(frames,phase){
    if(frames.length===1)return frames[0]
    if(frames.length===2){
      const t=Math.max(0,Math.min(1,(Math.min(phase,1-phase)-.055)/.38))
      return interpolate(frames[0],frames[1],(1-Math.cos(Math.PI*t))/2)
    }
    const progress=phase*frames.length,i=Math.floor(progress)%frames.length
    return interpolate(frames[i],frames[(i+1)%frames.length],progress%1)
  }
  function fit(input,photographed){
    let poses=input
    if(photographed&&input.length>1)poses=[input[0],align(input[0],input.at(-1))]
    const points=poses.flat()
    const xs=points.map(q=>q[0]),ys=points.map(q=>q[1])
    const width=Math.max(...xs)-Math.min(...xs),height=Math.max(...ys)-Math.min(...ys)
    const scale=Math.min(158/Math.max(width,1),116/Math.max(height,1))
    const origin=[(Math.min(...xs)+Math.max(...xs))/2,Math.max(...ys)]
    const target=[120,Math.min(135,80+height*scale/2)]
    return poses.map(p=>shift(p,origin,target,scale).map(round))
  }
  function paths(p){
    const shoulder=mid(p,1),hip=mid(p,7)
    const head=polar(shoulder,Math.max(14,Math.min(24,dist(p[0],shoulder))),angle(shoulder,p[0]))
    return [[p[8],p[10],p[12]],[p[2],p[4],p[6]],[p[7],p[8]],[p[1],p[2]],
      [shoulder,hip],[p[7],p[9],p[11]],[p[1],p[3],p[5]],[shoulder,head],[head]].map(line=>line.map(round))
  }
  function body(p,solid,feet){
    const widths=[7,6,7,7,11,7,6,5]
    return '<g class="'+(solid?'solid':'ghost')+'" opacity="'+(solid?1:.23)+'" stroke-linecap="round" stroke-linejoin="round">'+
      paths(p).map((pts,i)=>{
        if(i===8)return '<circle cx="'+pts[0][0]+'" cy="'+pts[0][1]+'" r="9.3" fill="#18191c"/>'
        const stroke=i<2?'#404247':'#18191c'
        const line=(width,color)=>'<polyline data-bone="'+i+'" points="'+pts.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>'
        return (i===5||i===6?line(widths[i]+2.5,'#f2f3f4'):'')+line(widths[i],stroke)
      }).join('')+(feet?'<path d="M'+p[11]+' h10" stroke="#18191c" stroke-width="7"/>':'')+'</g>'
  }
  function arrow(start,end){
    const ids=[7,8,5,6,11,12,0,9,10,3,4,1,2]
    const travel=i=>dist(start[i],end[i])
    const i=ids.sort((a,b)=>travel(b)-travel(a))[0]
    if(travel(i)<5)return ''
    const a=start[i],b=end[i],center=mix(a,b,.5)
    const turn=angle(a,b)
    const normal=turn+Math.PI/2
    const direction=(center[0]-120)*Math.cos(normal)+(center[1]-80)*Math.sin(normal)>=0?1:-1
    const bend=normal+(direction===1?0:Math.PI)
    const clamp=([x,y])=>[Math.max(11,Math.min(229,x)),Math.max(10,Math.min(147,y))]
    const base=clamp(polar(center,20,bend))
    const length=Math.max(12,Math.min(25,travel(i)*.45))
    const from=clamp(polar(base,-length,turn)),to=clamp(polar(base,length,turn))
    const ctrl=clamp(polar(base,13,bend))
    const tangent=angle(ctrl,to)
    const tip=[polar(to,-8,tangent-.5),to,polar(to,-8,tangent+.5)]
    return '<path d="M'+round(from)+' Q'+round(ctrl)+' '+round(to)+' M'+tip.map(round).join(' L')+'" fill="none" stroke="#dc371f" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/>'
  }
  function diagram(name,input,photographed=false,variant='',machineId,setup={}){
    const scene=machines.get(machineId)
    const parts=setup.parts||[]
    const frames=scene?.poses||apparatus.align(parts,setup.poses||fit(input,photographed))
    const feet=!setup.poses&&variant==='squat'
    const finish=scene?.finish??setup.finish??(variant==='gait' ? .25 : .5)
    const start=frames[0],end=poseAt(frames,finish)
    const trace=setup.trace|| (scene?scene.trace:feet?'M82 67 Q69 82 76 98 M69 93 L76 98 L79 89':
      variant==='overhead'?'M77 56 Q72 34 85 20 M78 22 L85 20 L86 28':'')
    const pointer=trace?'<path d="'+trace+'" fill="none" stroke="#dc371f" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/>':arrow(start,end)
    const moving=!!pointer
    const ground=scene||setup.poses?145:Math.max(...frames.flat().map(pt=>pt[1]))+5
    const gear=apparatus.context(parts,frames,ground)
    const equipment=setup.items?.join(' · ')||scene?.label
    const alt=(name+(equipment?' · '+equipment:'')+' · '+(moving?'movement from faded start to solid finish':'position reference')).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
    const svg='<svg role="img" aria-label="'+alt+'" viewBox="'+apparatus.bounds(gear,frames)+'"'+(parts.length?' data-floor="'+ground+'"':'')+(scene?' data-machine="'+scene.id+'"':'')+(moving?' data-finish="'+finish+'" data-frames="'+JSON.stringify(frames)+'"':'')+'>'+
      '<path d="M25 '+ground+' H215" stroke="#888e98" stroke-width="2.6" stroke-linecap="round"/>'+
      (scene?machines.background(scene)+machines.markup(scene,end,'back'):'')+
      apparatus.markup(gear,end,false)+(moving?body(start,false,feet):'')+body(end,true,feet)+apparatus.markup(gear,end,true)+
      (scene?machines.markup(scene,end,'front'):'')+pointer+'</svg>'
    return {svg,moving,equipment}
  }
  function paint(svg,p){
    const state=controls.get(svg)
    state.paintMachine?.(p)
    state.paintEquipment?.(p)
    const bones=paths(p)
    const group=svg.querySelector('.solid')
    for(const line of group.querySelectorAll('polyline'))line.setAttribute('points',bones[line.dataset.bone].join(' '))
    const head=group.querySelector('circle')
    head.setAttribute('cx',bones[8][0][0])
    head.setAttribute('cy',bones[8][0][1])
  }
  const duration=2600
  const active=new Map()
  const controls=new WeakMap()
  let observer,request
  function animate(now){
    request=null
    for(const [svg,state] of active){
      if(!svg.isConnected||svg.closest('dialog:not([open])')){
        active.delete(svg)
        continue
      }
      state.start??=now-state.phase*duration
      state.phase=((now-state.start)%duration)/duration
      paint(svg,poseAt(state.frames,state.phase))
    }
    if(active.size)request=requestAnimationFrame(animate)
  }
  function sync(svg){
    const state=controls.get(svg)
    if(!state)return
    if(state.visible&&state.play){
      svg.querySelector('.ghost')?.setAttribute('opacity','.23')
      active.set(svg,state)
      if(request==null)request=requestAnimationFrame(animate)
    }else{
      active.delete(svg)
      state.start=null
      const start=state.still==='start'
      svg.querySelector('.ghost')?.setAttribute('opacity',start?'0':'.23')
      if(state.still!=='paused')paint(svg,poseAt(state.frames,start?0:Number(svg.dataset.finish)))
    }
    for(const control of state.stills)control.setAttribute('aria-pressed',String(!state.play&&state.still===control.dataset.pose))
    if(state.button){
      state.button.textContent=state.play?'Pause':'Play'
      state.button.setAttribute('aria-label',state.button.textContent+' movement demo')
    }
  }
  function observe(root){
    if(typeof IntersectionObserver!=='undefined')observer??=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const state=controls.get(entry.target)
        if(!state)continue
        state.visible=entry.isIntersecting&&entry.intersectionRatio>0
        sync(entry.target)
      }
    },{threshold:[0,.01]})
    for(const svg of root.querySelectorAll('svg[data-frames]')){
      if(controls.has(svg))continue
      const button=svg.closest('.guide,.movementKey')?.querySelector('.motionToggle')
      const frames=JSON.parse(svg.dataset.frames)
      const stills=svg.closest('.guide')?.querySelectorAll('[data-pose]')||[]
      const state={frames,paintMachine:machines.bind(svg),paintEquipment:apparatus.bind(svg,frames),
        play:!!observer&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,visible:!observer,button,stills,phase:0,still:'finish'}
      controls.set(svg,state)
      if(button){
        button.hidden=false
        button.onclick=()=>{
          state.play=!state.play
          if(!state.play)state.still='paused'
          else if(state.still!=='paused')state.phase=0
          sync(svg)
        }
      }
      for(const control of stills)control.onclick=()=>{
        state.play=false
        state.still=control.dataset.pose
        sync(svg)
      }
      sync(svg)
      observer?.observe(svg)
    }
  }
  function release(root){
    for(const svg of root.querySelectorAll('svg[data-frames]')){
      observer?.unobserve(svg)
      active.delete(svg)
      controls.delete(svg)
    }
  }
  return {diagram,observe,release,poseAt,duration}
})()
if(typeof module!=='undefined')module.exports=Motion
