// Frames hold nose, then paired shoulders, elbows, wrists, hips, knees and ankles.
const Guides=(()=>{
  const stand=[[50,9],[40,22],[60,22],[38,39],[62,39],[36,55],[64,55],[44,53],[56,53],[42,75],[58,75],[40,97],[60,97]]
  const change=(pose,map)=>pose.map((p,i)=>map[i]||p)
  const arms=(points,pose=stand)=>change(pose,{3:points[0],4:points[1],5:points[2],6:points[3]})
  const wide=arms([[22,22],[78,22],[5,22],[95,22]])
  const overhead=arms([[36,4],[64,4],[40,-14],[60,-14]])
  const bend=arms([[24,26],[76,26],[24,9],[76,9]])
  const walking=change(stand,{3:[39,37],4:[65,33],5:[53,45],6:[77,42],9:[28,70],10:[67,72],11:[15,89],12:[75,92]})
  const knee=change(stand,{9:[21,56],11:[23,78],3:[22,34],5:[31,48]})
  const hinge=[[79,34],[67,39],[70,41],[68,57],[71,59],[69,73],[72,75],[40,55],[43,57],[51,76],[54,76],[48,97],[53,97]]
  const floor=[[12,44],[26,46],[26,49],[43,44],[43,49],[59,43],[59,50],[56,46],[56,49],[77,46],[77,49],[97,46],[97,49]]
  const seated=change(stand,{7:[43,53],8:[56,53],9:[22,55],10:[34,56],11:[22,78],12:[34,79]})
  const wall=[[65,12],[61,24],[63,25],[79,24],[80,26],[97,24],[97,26],[52,55],[54,55],[46,76],[48,77],[40,97],[42,97]]
  const push=change(wall,{0:[84,21],1:[78,32],2:[80,33],3:[81,48],4:[83,49],7:[62,59],8:[64,60],9:[52,78],10:[54,79]})
  const side=change(stand,{0:[69,13],1:[50,19],2:[69,27],3:[50,1],5:[66,-7],4:[68,44],6:[64,59]})
  const tree=change(stand,{9:[24,58],11:[50,68]})
  const squat=[[62,27],[51,35],[55,35],[68,35],[72,35],[85,35],[89,35],[33,65],[37,65],[54,68],[58,68],[49,91],[54,91]]
  const quadruped=change(floor,{3:[25,62],4:[28,64],5:[25,78],6:[28,80],9:[55,68],10:[58,70],11:[76,68],12:[79,70]})
  const streamline=arms([[12,44],[12,49],[-4,44],[-4,49]],floor)
  const custom=[
    [/kickboard/i,[streamline,change(streamline,{11:[95,57],12:[95,35]})],'Hold the board ahead. Kick from the hips with a small relaxed movement.'],
    [/swimming|pool endurance/i,[streamline,arms([[19,23],[33,65],[37,12],[48,52]],floor)],'Keep the body long and use your familiar stroke. Rest at the wall.'],
    [/aqua jog/i,[walking,knee],'Alternate high steps in shallow water.'],
    [/burpees/i,[squat,change(floor,{3:[25,62],4:[28,64],5:[25,78],6:[28,80],7:[56,60],8:[56,61],9:[77,69],10:[78,70],11:[97,78],12:[97,80]})],'Move through a squat to a supported floor position.'],
    [/jumping jacks/i,[stand,change(overhead,{11:[21,89],12:[79,89]})],'Open the arms and legs together and return with control.'],
    [/halo/i,[bend,arms([[34,7],[66,7],[53,1],[55,1]])],'Keep the movement smooth around the head.'],
    [/shadow boxing|forehand/i,[bend,arms([[25,23],[78,22],[36,10],[95,22]])],'Stay balanced as you extend one arm, then reset.'],
    [/seated rotation/i,[seated,change(seated,{1:[49,24],2:[55,21],3:[35,35],4:[37,32],5:[26,27],6:[26,23]})],'Sit tall with feet grounded. Turn your chest a short distance, keeping your hips still. Return to centre and alternate.'],
    [/pelvic tilt|heel slide/i,[floor,change(floor,{9:[74,25],11:[83,46]})],'Lie on your back with knees bent. For heel slides, slide one heel out and back. For pelvic tilts, gently rock the pelvis without lifting the hips.'],
    [/heel tap/i,[stand,walking],'Use a support, extend one leg slightly and touch your heel down. Return and alternate.'],
    [/floor press/i,[floor,arms([[26,30],[26,31],[26,14],[26,15]],floor)],'Lie on your back with elbows resting near the floor. Press above the chest, then lower gently.'],
    [/calf|heel raise/i,[stand,change(stand,{11:[40,90],12:[60,90]})],'Use support and keep knees soft. Rise onto your toes and lower slowly.'],
    [/rowing endurance/i,[seated,change(seated,{9:[24,61],11:[6,69],10:[37,64],12:[15,72]})],'Push through the feet, open the hips, then draw the handle toward the lower ribs. Reverse that sequence to reset.'],
    [/dribble|rehearsal|toe tap|touch|stride/i,[stand,walking],'Take small, controlled steps. Keep your knees soft and return to a balanced position before changing direction.'],
    [/slow.*roll|standing.*reach/i,[stand,side],'Reach gently, then return with control.'],
    [/wall slide/i,[bend,overhead],'Stand against a wall with elbows bent. Slide your arms upward as far as comfortable while keeping your ribs relaxed. Slide back down slowly.'],
    [/wall press|wall push|against a wall/i,[wall,push],'Face a wall with palms at shoulder height. Keep your body straight, bend your elbows to approach the wall, then press away.'],
    [/lateral raise/i,[stand,wide],'Keep elbows slightly bent. Lift your arms out to the sides to shoulder level, then lower slowly.'],
    [/prone w|prone elbow|shoulder blade|reverse fly/i,[wide,bend],'From the stated starting position, draw the shoulder blades gently together. Keep your neck relaxed and release slowly.'],
    [/prone y/i,[wide,overhead],'Lie face down with arms reaching in a Y. Lift the arms slightly, then lower with control.'],
    [/bird dog/i,[quadruped,change(quadruped,{3:[10,46],5:[-6,46],10:[77,49],12:[97,49]})],'Start on hands and knees. Reach one arm and the opposite leg away from you. Keep hips level, return and alternate.'],
    [/heel raise|calf raise|toe raise/i,[stand,change(stand,{11:[40,90],12:[60,90]})],'Use support. For heel raises, rise onto the balls of your feet. For toe raises, keep heels grounded and lift the forefoot. Lower slowly.'],
    [/hinge/i,[stand,hinge],'Soften your knees and send the hips back while keeping the spine long. Drive through your feet to stand.'],
    [/squat|sit.to.stand|sit squats/i,[stand,squat],'Set a stable chair behind you. Bend hips and knees to lower toward the seat, then push through both feet to stand.'],
    [/split squat|step.up/i,[walking,change(walking,{9:[33,80],10:[74,64],12:[76,88]})],'Use a stable support. Keep the leading knee tracking over the foot as you bend and straighten the legs.'],
    [/tree pose/i,[stand,tree],'Use a wall for balance. Rest one foot against the opposite ankle or calf, away from the knee joint. Return and switch.'],
    [/seated side|side bend/i,[stand,side],'Keep the hips steady. Reach one arm overhead and lean gently sideways, then return and switch sides.'],
    [/towel|finger|suitcase|grip/i,[stand,arms([[39,39],[61,39],[51,38],[55,38]])],'Keep your wrists neutral. Slowly perform the indicated hand action with light pressure, relax fully, then repeat.'],
    [/press/i,[bend,overhead],'Start with your hands near shoulder height. Press smoothly without arching your back and lower under control.'],
    [/hammer curl/i,[stand,arms([[38,39],[62,39],[39,24],[61,24]])],'Keep elbows near your ribs with palms facing in. Bend your elbows, then lower slowly.'],
    [/row/i,[hinge,arms([[49,41],[53,42],[58,55],[62,56]],hinge)],'Draw your elbows toward your ribs, pause briefly and extend the arms under control.'],
    [/shoulder roll|arm circle/i,[stand,wide],'Keep your shoulders relaxed and trace small, controlled circles. Reverse direction halfway through.'],
    [/ankle circle|heel slide|pelvic tilt|seated rotat/i,[seated,change(seated,{11:[4,61]})],'Use a comfortable range and keep the rest of the body supported. Move slowly and return to the start.'],
    [/shift|side step|slide|ready stance/i,[stand,change(stand,{11:[16,94],9:[30,72]})],'Start with soft knees. Shift weight laterally and return to the middle. Alternate directions with control.'],
    [/knee lift|march|warm.up/i,[stand,knee],'Begin gently. Alternate lifting one foot at a time, landing softly and swinging the opposite arm.'],
    [/tree|mountain pose/i,[stand],'Stand tall on both feet. Relax your shoulders, lengthen through the crown of your head and breathe steadily.'],
    [/walk|running|cool.down|heel.to.toe|toe tap|turn|stop/i,[stand,walking],'Use short controlled steps with a stable posture. Slow down gradually and keep your breathing easy.']
  ]
  const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  function draw(p,x,y,width,height){
    const xs=p.map(q=>q[0]),ys=p.map(q=>q[1])
    const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2
    const scale=Math.min((width-30)/Math.max(1,Math.max(...xs)-Math.min(...xs)),(height-28)/Math.max(1,Math.max(...ys)-Math.min(...ys)))
    const coords=p.map(([a,b])=>[x+width/2+(a-cx)*scale,y+height/2+(b-cy)*scale])
    const mid=i=>coords[i].map((v,k)=>(v+coords[i+1][k])/2)
    const line=(ids,color,weight)=>'<polyline points="'+ids.map(id=>Array.isArray(id)?id.join(','):coords[id].join(',')).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+weight+'" stroke-linecap="round" stroke-linejoin="round"/>'
    const dot=(i,r,c)=>'<circle cx="'+coords[i][0]+'" cy="'+coords[i][1]+'" r="'+r+'" fill="'+c+'"/>'
    const ink='#153f33',far='#749b88'
    return line([6,4,2],far,5)+line([8,10,12],far,6)+line([1,2],ink,5)+line([0,mid(1),mid(7)],ink,7)+line([7,8],ink,5)+line([7,9,11],ink,6)+line([1,3,5],ink,5)+dot(0,9,ink)+dot(5,3.6,'#e86132')+dot(6,3.6,'#e86132')+dot(11,3.5,ink)+dot(12,3.5,far)
  }
  function guide(name,exercise,detail='',frames=typeof module==='undefined'?ExerciseFrames:require('./exercise-frames')){
    const matched=custom.find(([re])=>re.test(name))
    let poses=exercise&&frames[exercise.id]
    const related={
      Bodyweight_Mid_Row:'Inverted_Row',Fan_Bike:'Bicycling_Stationary',Kettlebell_Overhead_Triceps_Extension:'Standing_Dumbbell_Triceps_Extension',
      Reverse_Band_Bench_Press:'Barbell_Bench_Press_-_Medium_Grip',Rowing_On_Water:'Rowing_Stationary'
    }
    const exact=!!poses
    if(!poses&&exercise)poses=frames[related[exercise.id]]
    if(!exercise&&/warm.up/i.test(name)&&/pedal/i.test(detail))poses=frames.Bicycling_Stationary
    const extra={
      Iron_Cross:'Stand with light dumbbells at your sides. Bend into a squat while bringing your arms forward. Stand up as you open your arms to the sides. Lower with control.',
      Side_Jackknife:'Lie on one side with your knees slightly bent. Lift your upper body and legs toward one another. Lower gently, then repeat on the other side.'
    }
    const steps=exercise?.instructions?.length?exercise.instructions:[extra[exercise?.id]||(/warm.up|cool.down/i.test(name)&&detail)||matched?.[2]||detail||'Use the written session instructions and ask a coach to demonstrate unfamiliar movements.']
    poses=poses||matched?.[1]||[stand]
    const chosen=poses.length<=2?poses:[poses[0],poses.at(-1)]
    const svg=chosen.map((p,i)=>draw(p,170*i,0,156,155)).join('')
    const diagram='<figure class="guide"><svg role="img" aria-label="'+escape(name).replaceAll('"','&quot;')+' position guide" viewBox="0 0 '+(chosen.length===1?156:326)+' 155">'+svg+(chosen.length===2?'<path d="M154 77h18m-6-6 6 6-6 6" fill="none" stroke="#ed6538" stroke-width="3"/>':'')+'</svg><figcaption>'+(exact?'Estimated from demonstration photos':'Simplified movement reference')+' · Equipment omitted</figcaption></figure>'
    return diagram+'<ol class="guideSteps">'+steps.map(s=>'<li>'+escape(s)+'</li>').join('')+'</ol>'
  }
  return {guide}
})()
if(typeof module!=='undefined')module.exports=Guides
