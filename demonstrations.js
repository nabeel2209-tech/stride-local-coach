// Deliberate projections for movements where estimated full-body landmarks
// obscure the grip, contact surface or direction of travel. Coordinates are
// in Motion's 240 × 158 frame. Parts use those same anchors during playback.
const Demonstrations=(()=>{
  const set=(pose,changes)=>pose.map((point,i)=>changes[i]||point)
  const pair=([x,y],gap=5)=>[[x,y],[x+gap,y-1]]
  const side=(head,s,e,w,h,k,f)=>[head,...pair(s),...pair(e),...pair(w),...pair(h),...pair(k),...pair(f,8)]
  const front=[[120,23],[105,41],[135,41],[100,64],[140,64],[96,87],[144,87],[111,83],[129,83],[109,111],[131,111],[107,139],[133,139]]
  const seated=set(front,{0:[120,36],1:[104,54],2:[136,54],3:[97,77],4:[143,77],5:[93,99],6:[147,99],7:[111,98],8:[129,98],9:[101,106],10:[139,106],11:[101,139],12:[139,139]})
  const entries=new Map()
  function add(ids,parts,poses,cue,trace){
    for(const id of ids.split(' '))entries.set(id,{parts:parts.split(' ').filter(Boolean),poses,cue,trace})
  }

  // Front view. The left hand and both sit bones remain on the chair.
  const reach=set(seated,{4:[143,32],6:[135,12]})
  add('Chair_Lower_Back_Stretch','chair feet',[reach,set(reach,{
    0:[89,46],1:[87,69],2:[114,54],3:[78,86],4:[104,32],6:[83,26]})],
    'Keep one hand on the seat. Reach the other arm overhead and bend sideways, keeping both hips down. Repeat on the other side.',
    'M104 10 Q78 8 58 32 M60 22 L58 32 L68 30')
  const back=side([135,23],[128,41],[119,64],[109,86],[129,83],[130,111],[127,139])
  const clasp=set(back,{6:[109,86],4:[121,63]})
  add('Standing_Biceps_Stretch','clasp sideFeet',[clasp,set(clasp,{3:[107,53],4:[109,52],5:[85,63],6:[85,63]})],
    'Side view. Clasp your hands behind you, straighten your arms and turn your palms down. Lift your joined hands behind you.',
    'M100 99 Q76 93 70 66 M66 74 L70 66 L77 72')
  // Leave the right half of the view for an enlarged side view of the hand.
  const curl=[[67,42],[59,59],[88,59],[44,88],[98,88],[46,114],[96,114],[62,94],[80,94],[39,94],[103,94],[31,139],[111,139]]
  add('Finger_Curls','fingerBench shortBar grip feet',[curl,set(curl,{5:[46,105],6:[96,105]})],
    'Sit on the bench with forearms supported on your thighs, palms up. The close-up shows the bar rolling from your fingertips back into your palm.',
    'M209 100 Q195 115 174 101 M183 100 L174 101 L177 110')
  const kneel=[[178,68],[157,78],[166,76],[156,108],[171,106],[154,141],[175,141],[97,83],[105,81],[97,140],[109,139],[49,140],[60,139]]
  add('Kneeling_Forearm_Stretch','mat palms',[kneel,set(kneel,{
    0:[151,76],1:[127,85],2:[137,84],3:[140,112],4:[156,111],7:[69,91],8:[77,89]})],
    'Point your fingers back toward your knees. Keep your palms flat on the mat as you shift your hips back toward your heels.',
    'M129 57 Q91 45 60 71 M63 61 L60 71 L70 71')

  const lower=side([115,21],[111,39],[111,63],[112,87],[111,82],[113,110],[111,139])
  const sit=side([132,53],[117,65],[139,65],[163,65],[94,105],[127,108],[111,139])
  add('Sit_Squats','sideFeet',[lower,set(sit,{0:[133,39],1:[118,52],2:[123,51],3:[140,52],4:[145,51],5:[162,52],6:[167,51],7:[98,91],8:[103,90]})],
    'Sit your hips back into a partial squat and return to standing before your thighs reach parallel.')
  add('chairSquat','squatChair sideFeet',[lower,sit],
    'Stand just in front of the seat. Reach forward as you lower your hips back to the chair, then stand up.',
    'M92 67 Q72 78 75 97 M70 90 L75 97 L81 90')
  add('Chair_Leg_Extended_Stretch','chair',[seated,set(seated,{10:[151,97],12:[184,93]})],
    'Hold both sides of the seat. Straighten one knee to extend the leg in front of you.')
  const edge=side([141,41],[134,58],[111,56],[90,51],[133,101],[166,103],[165,139])
  add('Chair_Upper_Body_Stretch','edgeChair sideFeet',[edge,set(edge,{0:[159,53],1:[143,64],2:[148,63],3:[117,58],4:[122,57]})],
    'Sit at the front edge, reach back to the backrest and keep hold as you lean forward.')
  add('seatedTwist','chair feet',[seated,set(seated,{1:[112,51],2:[132,53],3:[90,66],4:[109,62],5:[75,53],6:[82,52]})],
    'Sit upright with feet planted. Rotate your chest while keeping your hips on the seat.')
  const start=set(front,{3:[97,63],4:[143,63],5:[96,86],6:[144,86]})
  const raised=set(start,{3:[81,43],4:[159,43],5:[58,41],6:[182,41]})
  const flex=set(start,{5:[92,41],6:[148,41]})
  add('Side_Lateral_Raise lateral','dbs',[start,raised],'Start with a weight at each side and raise both arms out to shoulder level with a slight bend at the elbows.')
  add('bottles','bottles',[start,raised],'Hold a light bottle in each hand and lift both out to the sides.')
  add('Lateral_Raise_-_With_Bands','footBand',[start,raised],'Stand on the middle of the band and raise both handles out to the sides.')
  add('Dumbbell_Bicep_Curl Hammer_Curls hammer','dbs',[start,flex],'Keep both upper arms close to your sides as you curl the weights up.')
  add('EZ-Bar_Curl','ez',[start,flex],'Hold the angled grips and keep your elbows near your ribs as you curl the bar.')
  add('Barbell_Curl','bar',[start,flex],'Keep your elbows near your ribs as you curl the bar toward your shoulders.')
  add('Band_Pull_Apart','pullBand',[set(start,{3:[105,47],4:[135,47],5:[112,50],6:[128,50]}),raised],
    'Hold the band in front of your chest. Open your arms out to either side, then slowly return.')
  const press=set(seated,{3:[88,63],4:[152,63],5:[88,41],6:[152,41]})
  add('Seated_Dumbbell_Press Dumbbell_Shoulder_Press seatedPress','bench dbs feet',[press,set(press,{3:[98,33],4:[142,33],5:[103,12],6:[137,12]})],
    'Sit tall with feet on the floor. Press both weights from shoulder height to overhead and return.')
  const goblet=set(front,{3:[100,62],4:[140,62],5:[115,52],6:[125,52],11:[93,139],12:[147,139]})
  const deep=set(goblet.map(([x,y])=>[x,y+27]),{9:[84,104],10:[156,104],11:goblet[11],12:goblet[12]})
  for(const [name,weight] of [['Goblet_Squat','goblet'],['gobletDB','singleDB']]){
    add(name,weight+' feet',[goblet,deep],'Hold one weight at your chest with both hands. Keep it close as you sit down into the squat and stand up.')
  }
  const swing=side([139,56],[122,65],[107,82],[94,100],[87,89],[118,109],[102,139])
  const top=side([107,23],[103,41],[127,42],[150,43],[104,83],[105,111],[102,139])
  add('One-Arm_Kettlebell_Swings','swing sideFeet',[set(swing,{4:[80,72],6:[58,82]}),set(top,{4:[87,60],6:[77,81]})],
    'Side view. The bell swings between the legs, then forward as your hips extend. The free arm stays clear.',
    'M130 98 Q164 89 172 53 M165 59 L172 53 L176 62')
  const row=[[141,60],[122,68],[129,67],[123,91],[137,90],[124,115],[145,114],[83,87],[89,86],[90,114],[126,110],[80,139],[95,113]]
  for(const [name,weight] of [['One-Arm_Dumbbell_Row','db'],['supportedRow','db'],['packRow','pack']]){
    add(name,'rowBench '+weight,[row,set(row,{3:[101,58],5:[108,82]})],
      'Brace one hand and knee on the bench. Pull the weight toward your hip with the other arm, then lower it.')
  }
  const prone=[[63,114],[80,119],[85,116],[90,136],[94,133],[71,137],[76,134],[128,127],[131,125],[161,133],[164,131],[198,138],[201,136]]
  add('Pushups Push-Ups_-_Close_Triceps_Position','mat',[set(prone,{0:[64,76],1:[79,87],2:[84,84],3:[75,112],4:[80,109],7:[125,106],8:[128,104],9:[160,121],10:[163,119]}),prone],
    'Keep hands and toes in place. Lower your shoulders and hips together and press back up.')
  const wall=side([123,31],[115,49],[140,49],[165,49],[99,88],[86,113],[73,139])
  const near=set(wall,{0:[155,45],1:[142,57],2:[147,56],3:[159,73],4:[164,72],7:[116,93],8:[121,92],9:[94,116],10:[99,115]})
  add('wallPress','wall sideFeet',[wall,near],'Face the wall. Plant your palms at shoulder height and bend both elbows to approach it. Press back.')
  add('wallTap','wall sideFeet',[wall,set(wall,{3:[140,65],5:[119,49]})],
    'Keep one palm on the wall and tap the opposite shoulder with your free hand. Return and alternate.')
  const hang=set(front,{0:[120,64],1:[105,79],2:[135,79],3:[96,52],4:[144,52],5:[86,24],6:[154,24],7:[111,109],8:[129,109],9:[109,130],10:[131,130],11:[103,143],12:[137,143]})
  const pull=set(hang,{0:[120,14],1:[105,30],2:[135,30],3:[89,50],4:[151,50],7:[111,60],8:[129,60],9:[109,81],10:[131,81],11:[103,94],12:[137,94]})
  add('Pullups Chin-Up Wide-Grip_Rear_Pull-Up Band_Assisted_Pull-Up Weighted_Pull_Ups','pullBar',[hang,pull],
    'Keep both hands fixed to the bar. Follow the grip in the steps below as you pull up, then lower under control.',
    'M188 93 Q198 65 188 36 M183 45 L188 36 L197 42')
  for(const [id,extra] of [['Band_Assisted_Pull-Up','kneeBand'],['Weighted_Pull_Ups','belt']]){
    const entry=entries.get(id)
    entries.set(id,{...entry,parts:[...entry.parts,extra]})
  }
  const closeGrip={5:[110,24],6:[130,24]}
  const chin=entries.get('Chin-Up')
  entries.set('Chin-Up',{...chin,poses:[set(hang,{...closeGrip,3:[107,52],4:[133,52]}),set(pull,{...closeGrip,3:[98,52],4:[142,52]})],
    cue:'Grip the bar with palms facing you and hands closer than shoulder width. Pull yourself up and lower under control.'})
  const declinePush=side([57,79],[75,86],[75,113],[75,139],[124,93],[163,100],[196,106])
  add('Decline_Push-Up Push-Ups_With_Feet_Elevated','mat heelBench',[declinePush,set(declinePush,{
    0:[55,123],1:[75,121],2:[80,120],3:[99,131],4:[104,130],7:[124,114],8:[129,113],9:[163,110],10:[168,109]})],
    'Rest your feet on the bench and keep both palms on the mat. Lower and press your body as one unit.')
  const floorPress=[[57,132],[73,135],[80,132],[96,137],[99,133],[96,110],[104,106],[128,138],[133,136],[158,103],[165,101],[183,139],[194,137]]
  add('Dumbbell_Floor_Press floorPress','mat dbs',[floorPress,set(floorPress,{3:[73,109],4:[85,106],5:[71,82],6:[89,79]})],
    'Lie on the mat with knees bent. Press the weights up over your chest, then lower your upper arms to the mat.')
  const flat=[[120,76],[102,87],[138,87],[78,98],[162,98],[78,71],[162,71],[111,110],[129,110],[85,112],[155,112],[79,139],[161,139]]
  const lock=set(flat,{3:[95,60],4:[145,60],5:[94,33],6:[146,33]})
  add('Dumbbell_Bench_Press Dumbbell_Bench_Press_with_Neutral_Grip','pressBench dbs feet',[flat,lock],
    'View from the foot of the bench. Keep both feet planted as you press the weights above your chest.')
  const bench=side([57,90],[73,95],[96,105],[93,81],[122,99],[157,102],[158,139])
  add('Barbell_Bench_Press_-_Medium_Grip Wide-Grip_Barbell_Bench_Press Close-Grip_Barbell_Bench_Press','flatBench rack bar sideFeet',
    [bench,set(bench,{3:[81,71],4:[86,70],5:[81,47],6:[86,46]})],
    'Side view. Keep your back supported by the bench as you lower and press the bar.')
  const rowStand=set(front,{3:[100,65],4:[140,65],5:[98,88],6:[142,88]})
  const barSquat=set(front,{3:[83,57],4:[157,57],5:[80,41],6:[160,41],11:[93,139],12:[147,139]})
  add('Barbell_Squat Barbell_Full_Squat','rack bar feet',[barSquat,set(barSquat.map(([x,y])=>[x,y+27]),{9:deep[9],10:deep[10],11:deep[11],12:deep[12]})],
    'Keep the bar supported across your upper back as you bend at the knees and hips, then stand.')
  const barLow=set(rowStand,{0:[120,51],1:[103,69],2:[137,69],3:[98,94],4:[142,94],5:[94,119],6:[146,119],7:[111,98],8:[129,98],9:[108,117],10:[132,117]})
  add('Barbell_Deadlift','bar feet',[barLow,rowStand],'Keep the bar close as you extend the hips and knees, then return it to the floor.')
  const support=set(front,{4:[156,55],6:[165,77],5:[107,79]})
  const stillHand='Keep one hand on the support and your standing foot in place.'
  add('Side_Leg_Raises','holdChair',[support,set(support,{9:[90,101],11:[69,119]})],stillHand+' Lift your other leg out to the side.')
  const legSwing=side([116,23],[111,41],[115,65],[111,83],[109,83],[110,111],[108,139])
  const stable=set(legSwing,{4:[94,57],6:[78,75]})
  add('Front_Leg_Raises','holdChair',[set(stable,{9:[97,108],11:[83,131]}),set(stable,{9:[133,98],11:[156,113]})],stillHand+' Swing the other leg forward.')
  add('Leg_Lift','holdChair',[stable,set(stable,{9:[93,106],11:[75,128]})],stillHand+' Extend the other leg behind you.')
  const tip=set(support.map(([x,y])=>[x,y-8]),{4:[156,52],6:[165,77]})
  add('heelLift','support toes',[support,tip],'Hold the support. Rise onto the balls of your feet, then slowly lower your heels.','M78 126 L78 101 M72 108 L78 101 L84 108')
  add('seatedHeel','chair toes',[seated,set(seated,{9:[101,99],10:[139,99],11:[101,131],12:[139,131]})],
    'Stay seated. Keep the balls of your feet down while raising and lowering both heels.')
  const step=set(support,{9:[99,103],11:[95,114]})
  add('stepUp','support step',[step,set(step.map(([x,y])=>[x,y-25]),{4:[155,42],6:[165,77],9:[102,87],11:[95,114],12:[129,114]})],
    'Plant the whole leading foot on the step. Hold the support, step up, then step down with control.')
  const ankleUp=set(support,{9:[91,100],11:[91,122]})
  add('Ankle_Circles ankle','support toeCircle',[ankleUp,set(ankleUp,{11:[85,116]}),set(ankleUp,{11:[80,122]}),set(ankleUp,{11:[86,129]})],
    'Hold the support. Lift one foot and make a small circle at the ankle. Reverse and switch feet.','M74 109 Q54 119 70 136 M60 135 L70 136 L68 126')
  const wallCalf=set(wall,{10:[134,111],12:[132,139]})
  add('Calf_Stretch_Hands_Against_Wall','wall sideFeet',[wallCalf,set(wallCalf,{0:[138,39],1:[126,55],2:[131,54],3:[147,62],4:[152,61],7:[103,91],8:[108,90],10:[142,113]})],
    'Stagger your feet. Keep both palms on the wall and your rear heel down as you lean forward.')
  const fore=set(wall,{3:[145,53],4:[150,52],5:[145,30],6:[150,29]})
  add('Calf_Stretch_Elbows_Against_Wall','wall sideFeet',[fore,set(fore,{0:[137,37],1:[126,53],2:[131,52],7:[103,91],8:[108,90]})],
    'Keep forearms against the wall and lean forward with your heels grounded.')
  const plank=side([187,99],[168,107],[168,139],[198,139],[114,118],[79,129],[40,139])
  add('Plank','mat',[plank],'Side view. Hold a straight line from shoulders to heels with elbows under your shoulders and forearms on the mat.')
  const allFours=side([169,72],[149,77],[149,108],[149,139],[91,77],[91,139],[45,139])
  add('birdDog','mat',[allFours,set(allFours,{3:[179,77],5:[209,77],10:[62,76],12:[29,76]})],
    'Start on hands and knees. Extend one arm and the opposite leg. Keep your other hand and knee planted, then return and switch.')
  const proneRest=side([174,123],[154,130],[130,133],[113,135],[105,136],[73,137],[39,138])
  add('proneW','mat',[proneRest,set(proneRest,{3:[130,119],4:[135,118],5:[147,102],6:[152,101]})],
    'Side view. Lie face down with elbows bent in a W. Squeeze your shoulder blades and lift your arms slightly, then lower.')
  add('proneY','mat',[set(proneRest,{3:[179,133],4:[184,132],5:[204,136],6:[209,135]}),set(proneRest,{3:[179,118],4:[184,117],5:[201,106],6:[206,105]})],
    'Side view. Lie face down, reach your arms forward in a Y, then lift them slightly off the mat.')
  const roll=side([160,66],[141,77],[146,102],[150,128],[89,84],[90,139],[47,139])
  add('Ab_Roller','wheel mat',[roll,set(roll,{0:[166,103],1:[150,111],2:[155,110],3:[174,120],4:[179,119],5:[198,128],6:[203,127],7:[112,121],8:[117,120]})],
    'Kneel on the mat and hold the handles. Roll forward, keeping your knees in place, then draw the wheel back.')
  const seatedReach=side([86,65],[85,84],[110,95],[135,104],[85,136],[132,137],[180,139])
  const bentKnee=set(seatedReach,{10:[103,108],12:[119,137]})
  add('Seated_Floor_Hamstring_Stretch','mat',[bentKnee,set(bentKnee,{0:[136,96],1:[120,101],2:[125,100],3:[145,115],4:[150,114],5:[170,130],6:[175,129]})],
    'Sit on the mat with one leg extended. Hinge from the hips and reach toward that ankle.')
  const raisedArms=set(front,{3:[82,41],4:[158,41],5:[82,19],6:[158,19]})
  add('wallSlide','backPanel feet',[raisedArms,set(raisedArms,{3:[94,26],4:[146,26],5:[96,5],6:[144,5]})],
    'Keep your back against the wall as you slide your arms up and down.')
  const twist=set(seated,{3:[83,41],4:[157,41],5:[111,32],6:[129,32]})
  add('Spinal_Stretch','chair feet',[twist,set(twist,{1:[103,54],2:[122,54],3:[80,46],4:[134,45],5:[102,32],6:[119,32],0:[110,36]})],
    'Sit tall with feet flat. Interlace your fingers behind your head and turn your chest to one side.')
  const towel=set(front,{3:[100,65],4:[140,65],5:[103,51],6:[137,51]})
  add('towel','towel feet',[towel,set(towel,{5:[111,59],6:[129,45]})],
    'Hold a rolled towel in both hands. Squeeze gently or twist as indicated, then release.')
  add('suitcase','db feet',[set(start,{5:[89,86]}),set(start,{5:[87,81]})],
    'Hold the dumbbell at one side, staying tall. Keep your wrist neutral, then set the weight down before changing sides.')
  const hinge=side([121,22],[116,40],[118,65],[120,90],[115,83],[115,111],[110,139])
  add('hinge','dbs sideFeet',[hinge,set(hinge,{0:[157,55],1:[138,65],2:[143,64],3:[134,89],4:[140,88],5:[129,114],6:[138,113],7:[89,86],8:[94,85],9:[108,111],10:[113,110]})],
    'Stand with a weight in each hand. Soften your knees and push your hips back, keeping the weights near your legs. Stand up again.')
  const halo=set(front,{0:[120,43],1:[105,61],2:[135,61],3:[100,83],4:[140,83],5:[115,66],6:[125,66],7:[111,98],8:[129,98]})
  const leftHalo=set(halo,{3:[80,60],4:[124,39],5:[86,41],6:[96,41]})
  const highHalo=set(halo,{3:[95,36],4:[145,36],5:[115,21],6:[125,21]})
  const rightHalo=set(halo,{3:[116,39],4:[160,60],5:[144,41],6:[154,41]})
  add('Kettlebell_Halo','horns feet',[halo,leftHalo,highHalo,rightHalo],'Grip both horns with the bell upside down. Circle it around your head and return to chest height.',
    'M82 27 Q115 -5 158 26 M149 26 L158 26 L156 18')
  add('Kettlebell_Halo_With_Overhead_Extension','horns feet',[halo,leftHalo,highHalo,rightHalo,halo,highHalo],
    'Hold both horns. Circle around your head, return to your chest, then extend overhead.','M82 27 Q115 -5 158 26 M149 26 L158 26 L156 18')
  const kettleHinge=set(hinge,{4:[100,61],6:[86,80]})
  add('Kettlebell_One-Legged_Deadlift','bell sideFeet',[kettleHinge,set(kettleHinge,{
    0:[173,65],1:[154,73],2:[159,72],3:[154,98],5:[154,122],4:[133,82],6:[111,91],7:[110,84],8:[115,83],10:[81,84],12:[49,84]})],
    'Hold the bell on the side of the standing leg. Hinge forward as the opposite leg extends behind you.')
  const split=set(support,{9:[89,109],10:[141,110],11:[74,139],12:[158,139]})
  add('split','support',[split,set(split.map(([x,y])=>[x,y+17]),{4:[155,69],6:[165,77],9:[76,115],10:[142,128],11:split[11],12:split[12]})],
    'Stand in a split stance beside the support. Keep your feet in place while you bend both knees and rise.')
  const toe=set(support,{11:[96,138],12:[139,138]})
  add('toe','support toeUp',[toe,set(toe,{11:[96,139],12:[139,139]})],
    'Keep both heels down. Lift the front of your feet, then gently lower your toes.','M77 135 L77 117 M71 123 L77 117 L83 123')
  const supine=side([50,131],[66,136],[87,137],[108,138],[119,138],[145,101],[175,139])
  add('heelSlide','mat',[supine,set(supine,{9:[161,133],11:[206,139]})],
    'Lie with knees bent. Slide one heel out along the mat and bring it back. Alternate legs.')
  add('tilt','mat',[supine,set(supine,{7:[116,135],8:[121,134],9:[143,100],10:[148,99]})],
    'Lie on your back with knees bent and feet down. Gently rock your pelvis to flatten the lower back, then release.','M110 113 Q101 114 102 125 M97 120 L102 125 L107 119')
  const half=set(front,{3:[98,59],4:[142,59],5:[86,42],6:[154,42]})
  add('spread','spreadHands',[half,set(half,{5:[78,47],6:[162,47]})],
    'Open your hands, spread your fingers apart, then bring them back together.')
  const bridgeStart=set(supine,{3:[92,129],4:[97,128],5:[117,132],6:[122,131]})
  const bridgeTop=side([50,131],[66,136],[91,118],[117,100],[119,106],[168,99],[175,139])
  add('Barbell_Glute_Bridge','mat hipBar sideFeet',[bridgeStart,bridgeTop],
    'Side view. Hold the padded bar across your hips. Keep your shoulders on the mat and raise your hips.',
    'M138 120 L138 84 M132 91 L138 84 L144 91')
  const thrust=side([57,81],[70,97],[92,108],[113,123],[113,129],[152,104],[169,139])
  add('Barbell_Hip_Thrust','thrustBench hipBar sideFeet',[thrust,side([53,93],[70,97],[98,94],[125,89],[125,95],[169,96],[169,139])],
    'Rest your upper back on the bench and hold the padded bar across your hips. Lift your hips while both feet stay planted.',
    'M141 122 L141 77 M135 84 L141 77 L147 84')
  const stride=set(front,{9:[97,111],10:[143,111],11:[91,139],12:[149,139]})
  add('Monster_Walk','loopBand feet',[stride,set(stride,{9:[86,106],11:[73,133],7:[102,82],8:[120,82]}),stride,
    set(stride,{10:[154,106],12:[167,133],7:[120,82],8:[138,82]})],
    'One loop goes around the knees and another around the ankles. Keep tension in both loops as you alternate short steps.',
    'M65 122 L65 98 M59 105 L65 98 L71 105')
  // Keep the floor and supports stationary in common routine movements.
  const translate=(p,x,y)=>p.map(([a,b])=>[a+x,b+y])
  const fixedFeet=(p,dx,dy)=>set(translate(p,dx,dy),{11:p[11],12:p[12]})
  const lowBody=set(supine,{3:[86,139],4:[91,138],5:[111,139],6:[116,138],9:[159,99],10:[164,98]})
  const highBody=set(lowBody,{7:[113,116],8:[118,115],9:[157,96],10:[162,95]})
  add('Butt_Lift_Bridge Pelvic_Tilt_Into_Bridge homeBridge','mat sideFeet',[lowBody,highBody],
    'Keep your shoulders and both feet on the mat. Lift your hips, then lower back to the mat.',
    'M119 108 L119 75 M113 82 L119 75 L125 82')
  add('Single_Leg_Glute_Bridge','mat',[set(lowBody,{9:[92,100],11:[132,80]}),set(highBody,{9:[87,78],11:[127,58]})],
    'Draw one knee toward your chest. Press through the foot on the mat to lift your hips, then lower.')
  const ham=set(lowBody,{3:[92,119],4:[97,118],5:[116,106],6:[121,105],9:[119,92],10:[166,137],11:[165,92],12:[210,139]})
  add('90_90_Hamstring','mat',[ham,set(ham,{11:[119,46]})],
    'Start with one hip and knee bent to right angles. Keep your thigh still as you straighten that knee toward the ceiling.')
  const crossed=set(lowBody,{3:[97,121],4:[102,120],5:[126,107],6:[131,106],9:[108,98],11:[159,98]})
  add('Ankle_On_The_Knee','mat',[crossed,set(crossed,{3:[89,114],4:[94,113],5:[108,100],6:[113,99],9:[86,99],10:[127,88],11:[123,88],12:[174,99]})],
    'Rest one ankle across the opposite knee. Draw the supporting thigh toward your chest while keeping your shoulders down.')
  const bug=set(lowBody,{3:[66,110],4:[76,109],5:[66,84],6:[76,83],9:[119,92],10:[129,91],11:[165,92],12:[175,91]})
  add('Dead_Bug homeBug','mat',[bug,set(bug,{3:[41,129],5:[17,120],10:[166,128],12:[210,121]})],
    'Reach one arm back as you extend the opposite leg above the mat. Return to the start and alternate sides.')
  add('Glute_Kickback','mat',[allFours,set(allFours,{9:[32,77],11:[32,29]})],
    'Keep both hands and one knee on the mat. Lift your bent leg behind you with the sole of your foot pointing up.')
  const sitUp=set(lowBody,{3:[79,110],4:[84,109],5:[56,125],6:[61,124]})
  add('3_4_Sit-Up','mat ankleBrace',[sitUp,set(sitUp,{0:[120,67],1:[118,85],2:[123,84],3:[145,79],4:[150,78],5:[126,67],6:[131,66]})],
    'Keep your feet secured. Curl your torso up toward your knees, then lower part of the way.')
  const dbSquat=set(front,{3:[92,63],4:[148,63],5:[82,86],6:[158,86],11:[97,139],12:[143,139]})
  add('Dumbbell_Squat','dbs feet',[dbSquat,set(fixedFeet(dbSquat,0,27),{9:[99,107],10:[141,107],5:[77,113],6:[163,113]})],
    'Let the dumbbells hang at your sides while your knees and hips bend. Keep the weights clear of your legs.')
  const bandSquat=set(dbSquat,{3:[90,59],4:[150,59],5:[87,36],6:[153,36]})
  add('Squats_-_With_Bands','footBand feet',[bandSquat,set(fixedFeet(bandSquat,0,27),{9:[99,107],10:[141,107]})],
    'Stand on the middle of the band. Hold each end near a shoulder as you lower your hips and stand.')
  add('Calf_Raises_-_With_Bands','toeBand toes',[bandSquat,translate(bandSquat,0,-9)],
    'Anchor the band under the balls of your feet. Keep your hands near your shoulders as your heels rise and lower.',
    'M67 131 L67 104 M61 111 L67 104 L73 111')
  const pressLow=set(bandSquat,{3:[88,58],4:[152,58],5:[88,34],6:[152,34]})
  add('Shoulder_Press_-_With_Bands','footBand feet',[pressLow,set(pressLow,{3:[97,24],4:[143,24],5:[104,4],6:[136,4]})],
    'Stand on the band. Press the handles up from shoulder height, then lower with control.')
  const hipStart=set(legSwing,{3:[101,63],5:[118,78],4:[118,60],6:[112,81]})
  add('Hip_Flexion_with_Band','rearPost ankleBand sideFeet',[hipStart,set(hipStart,{9:[137,85],11:[138,114]})],
    'Face away from the low anchor. Keep one foot planted and raise the banded knee in front of you.')
  add('Hip_Extension_with_Bands','frontPost ankleBand sideFeet',[hipStart,set(hipStart,{9:[93,106],11:[74,126]})],
    'Face the low anchor. Extend the banded leg behind you and return slowly.')
  const hipSide=set(front,{9:[88,105],11:[67,129]})
  add('Band_Hip_Adductions','rearPost ankleBand feet',[hipSide,set(hipSide,{9:[119,109],11:[128,137]})],
    'Stand sideways to the anchor. Bring the banded ankle inward toward the standing leg, then return.')
  const curlLeft=set(start,{5:flex[5]}),curlRight=set(start,{6:flex[6]})
  add('Alternate_Hammer_Curl Dumbbell_Alternate_Bicep_Curl','dbs feet',[start,curlLeft,start,curlRight],
    'Curl one weight while the other remains by your side. Lower the first weight before lifting the other.',
    'M77 80 Q61 64 77 41 M69 44 L77 41 L78 50')
  const stagger=set(legSwing,{0:[123,23],1:[118,41],2:[128,41],3:[111,65],4:[135,65],5:[106,88],6:[140,88],
    7:[120,83],8:[125,83],9:[144,108],10:[103,108],11:[152,139],12:[70,109]})
  const lunge=set(fixedFeet(stagger,0,24),{9:[156,108],10:[99,130],5:[94,111],6:[136,111]})
  add('Split_Squat_with_Dumbbells','heelBench dbs sideFeet',[stagger,lunge],
    'Place the rear foot on the bench. Keep the front foot down and the weights beside your hips as you lower and rise.')
  const dip=side([95,28],[90,46],[80,72],[71,98],[98,93],[143,118],[190,139])
  add('Bench_Dips','handBench sideFeet',[dip,set(fixedFeet(dip,6,25),{3:[66,78],4:[71,77],5:dip[5],6:dip[6],9:[147,128],10:[152,127]})],
    'Grip the edge of the bench behind you. Keep your heels down as your elbows bend and straighten.')
  const dipBars=set(front,{0:[120,16],1:[105,34],2:[135,34],3:[98,57],4:[142,57],5:[93,80],6:[147,80],7:[111,75],8:[129,75],9:[106,101],10:[134,101],11:[111,113],12:[129,113]})
  add('Dips_-_Triceps_Version','parallel',[dipBars,set(translate(dipBars,0,23),{3:[84,70],4:[156,70],5:dipBars[5],6:dipBars[6]})],
    'Start supported above the bars. Keep your hands fixed while you lower, then press back to the start.')
  const jumpStart=translate(legSwing,-50,0)
  const up=side([143,11],[137,27],[147,47],[164,36],[133,65],[143,89],[148,114])
  const land=side([177,47],[161,54],[179,65],[194,49],[140,81],[169,86],[157,114])
  const air=side([126,20],[114,35],[130,51],[144,35],[100,67],[127,80],[102,98])
  add('Front_Box_Jump Bench_Jump Quick_Leap','jumpBox sideFeet',[jumpStart,air,land,air],
    'Face the box. Jump up and land with both feet on the top, knees bent. Reset before the next jump.',
    'M41 87 Q40 26 94 15 M87 11 L94 15 L89 23')
  const stepping=set(legSwing,{9:[142,98],11:[149,114]})
  add('Step-up_with_Knee_Raise','jumpBox sideFeet',[stepping,set(up,{10:[168,67],12:[169,95]})],
    'Plant the front foot on the box, step up through that leg and raise the other knee in front of you.')
  const flyLow=set(flat,{3:[73,90],4:[167,90],5:[51,78],6:[189,78]})
  add('Dumbbell_Flyes','pressBench dbs feet',[set(lock,{5:[107,30],6:[133,30]}),flyLow],
    'View from the foot of the bench. Lower both weights out to the sides in a wide arc with elbows slightly bent.')
  add('Seated_Dumbbell_Curl','bench dbs feet',[set(seated,{5:[78,93],6:[162,93]}),set(seated,{5:[83,55],6:[157,55]})],
    'Stay seated with your upper arms at your sides and curl the dumbbells toward your shoulders.')
  for(const id of ['Monster_Walk','Alternate_Hammer_Curl','Dumbbell_Alternate_Bicep_Curl'])entries.get(id).finish=.25
  entries.set('Stiff-Legged_Dumbbell_Deadlift',entries.get('hinge'))
  // Reference poses and small movements that were missing a distinct frame.
  const rollout=side([162,72],[142,78],[146,103],[153,127],[88,57],[80,95],[39,95])
  add('Barbell_Rollout_from_Bench','kneelBench rollBar',[rollout,
    set(rollout,{0:[170,102],1:[151,103],2:[156,102],3:[176,114],4:[181,113],5:[202,127],6:[207,126],7:[110,96],8:[115,95]})],
    'Keep both knees on the end of the bench. Roll the bar along the floor away from the bench, then draw it back.',
    'M148 145 L200 145 M192 139 L200 145 L192 151')
  const armRoll=side([44,112],[64,119],[88,121],[108,114],[119,124],[161,130],[200,139])
  add('Brachialis-SMR','upperRoll',[armRoll],
    'Side view. Keep the roller under the outside of your upper arm. Hold the supported position, then switch sides.')
  const declinePress=side([50,102],[71,98],[71,71],[71,43],[124,83],[163,71],[175,103])
  add('Decline_Dumbbell_Triceps_Extension','declinePad dbs',[declinePress,set(declinePress,{5:[43,77],6:[48,76]})],
    'Secure your feet on the decline bench. Bend at the elbows to lower the weights toward your ears, then extend.')
  const rotate=side([56,83],[78,91],[103,92],[104,123],[127,92],[164,93],[195,91])
  const proneRotate=set(rotate,{4:[71,96],6:[51,94]})
  add('Dumbbell_Lying_Pronation','longBench db',[proneRotate,set(proneRotate,{5:[74,98]})],
    'Lie face down. With your elbow bent at a right angle, rotate your forearm to move the weight up and forward.')
  const legRaise=side([50,86],[69,92],[95,92],[120,93],[125,94],[165,94],[205,94])
  add('Flat_Bench_Lying_Leg_Raise','flatBench',[legRaise,set(legRaise,{9:[125,54],10:[130,53],11:[125,14],12:[133,13]})],
    'Support your hips on the end of the bench. Lift your straight legs together, then lower them slowly.')
  const footMassage=side([93,35],[90,53],[107,75],[131,91],[88,96],[130,96],[141,125])
  const massage=set(footMassage,{10:[121,103],12:[113,139]})
  add('Foot-SMR','bench footRoll',[massage,set(massage,{11:[158,116]})],
    'Sit on the bench. Keep the roller under the arch of one foot as you move that foot forward and back.')
  const handstand=[[120,107],[105,95],[135,95],[102,117],[138,117],[99,139],[141,139],[111,60],[129,60],[111,35],[129,35],[111,10],[129,10]]
  add('Handstand_Push-Ups','backPanel',[handstand,set(translate(handstand,0,21),{3:[86,126],4:[154,126],5:handstand[5],6:handstand[6]})],
    'Front view. Your feet slide down the wall as your elbows bend. Press back up with both hands planted.')
  const pike=side([94,42],[89,58],[91,34],[94,11],[99,102],[137,103],[138,140])
  add('Hanging_Pike','pullBar',[pike,set(pike,{7:[128,80],8:[133,79],9:[142,48],10:[147,47],11:[137,12],12:[145,11]})],
    'Keep both hands on the bar. Begin with knees bent, then lift your legs toward the bar and lower them slowly.')
  const singleWall=set(front,{4:[159,40],6:[159,15]})
  add('One_Arm_Against_Wall','wall feet',[singleWall,set(singleWall,{0:[143,24],1:[119,37],2:[145,44],3:[103,54],5:[91,76]})],
    'Rest one bent forearm against the wall. Lean your chest toward that side while your feet stay still.')
  const bentRow=side([162,49],[142,57],[140,82],[138,107],[95,77],[114,106],[102,139])
  add('Reverse_Grip_Bent-Over_Rows','bar sideFeet',[bentRow,set(bentRow,{3:[117,45],4:[122,44],5:[121,71],6:[126,70]})],
    'With palms up, keep your torso inclined while drawing the bar toward your waist. Lower it under control.')
  add('Rocking_Standing_Calf_Raise','rack bar toes',[barSquat,translate(barSquat,0,-9)],
    'Lift your heels while supporting the bar across your shoulders. Follow the steps for the rocking motion.',
    'M66 133 L66 105 M61 112 L66 105 L71 112')
  const wristCurl=set(seated,{3:[100,91],4:[140,91],5:[88,112],6:[152,112]})
  add('Seated_Dumbbell_Palms-Down_Wrist_Curl Seated_Dumbbell_Palms-Up_Wrist_Curl','bench dbs feet',
    [wristCurl,set(wristCurl,{5:[81,98],6:[159,98]})],
    'Support your forearms on your thighs. Let the hands extend past the knees and curl the dumbbells at the wrists.')
  const strapLeg=set(legSwing,{9:[142,111],11:[170,139],10:[100,111],12:[94,139]})
  add('Standing_Hamstring_and_Calf_Stretch','toeStrap',[strapLeg,set(strapLeg,{0:[160,43],1:[144,52],2:[149,51],3:[137,76],4:[142,75],5:[151,96],6:[156,95]})],
    'Loop the strap over your front foot. Keep that leg straight and draw the toes toward you as you lean forward.')
  const rearGrip=set(legSwing,{3:[100,65],4:[104,64],5:[93,88],6:[97,88]})
  add('Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl','bar sideFeet',[rearGrip,set(rearGrip,{5:[85,81],6:[89,81]})],
    'Side view. With the bar behind your hips, keep your upper arms still and curl your hands upward.',
    'M50 107 Q35 98 43 73 M36 79 L43 73 L47 82')
  const straddle=set(seated,{0:[120,48],1:[104,66],2:[136,66],3:[101,90],4:[139,90],5:[104,114],6:[136,114],7:[111,111],8:[129,111],9:[74,125],10:[166,125],11:[37,139],12:[203,139]})
  add('The_Straddle','mat',[straddle,set(straddle,{0:[120,89],1:[104,90],2:[136,90],3:[97,113],4:[143,113],5:[105,136],6:[135,136]})],
    'Sit on the mat with your legs apart in a V. Walk your hands forward between your legs as you lean from the hips.')
  function get(name,exercise){
    if(exercise)return entries.get(exercise.id)
    if(/^sit squats$/i.test(name))return entries.get('Sit_Squats')
    for(const [pattern,key] of [
      [/glute bridge/i,'homeBridge'],[/dead bug/i,'homeBug'],
      [/split squat/i,'split'],[/toe raises/i,'toe'],[/heel slide/i,'heelSlide'],[/pelvic tilt/i,'tilt'],[/finger (spread|extension)/i,'spread'],
      [/seated heel/i,'seatedHeel'],[/heel raise|calf raise/i,'heelLift'],[/step.up/i,'stepUp'],
      [/ankle circle/i,'ankle'],[/bird dog/i,'birdDog'],[/prone w|prone elbow/i,'proneW'],[/prone y/i,'proneY'],
      [/wall slide/i,'wallSlide'],[/towel/i,'towel'],[/suitcase/i,'suitcase'],[/dumbbell hip hinge/i,'hinge'],
      [/chair squats?|sit.to.stand/i,'chairSquat'],[/seated side bend/i,'Chair_Lower_Back_Stretch'],
      [/seated rotation/i,'seatedTwist'],[/bottle/i,'bottles'],[/dumbbell lateral/i,'lateral'],
      [/hammer curl/i,'hammer'],[/seated (dumbbell )?press/i,'seatedPress'],[/goblet squat/i,'gobletDB'],
      [/backpack row/i,'packRow'],[/supported dumbbell row/i,'supportedRow'],[/floor press/i,'floorPress'],
      [/tap.*wall/i,'wallTap'],[/wall (press|push)|push.*wall/i,'wallPress']
    ])if(pattern.test(name))return entries.get(key)
  }
  return {get}
})()
if(typeof module!=='undefined')module.exports=Demonstrations
