// Catalog equipment describes only one item. Select the actual setup shown,
// including supports, attachments and floor work, independently of ranking.
const Equipment=(()=>{
  const demos=typeof module==='undefined'?Demonstrations:require('./demonstrations')
  const machines=typeof module==='undefined'?Machines:require('./machines')
  const labels={
    kneelBench:'Bench',rollBar:'Barbell',upperRoll:'Foam roller',declinePad:'Decline bench',longBench:'Bench',toeStrap:'Stretch strap',
    jumpBox:'Plyo box',rearPost:'Band anchor',frontPost:'Band anchor',toeBand:'Resistance band',step:'Step',backPanel:'Wall',mat:'Exercise mat',chair:'Chair',squatChair:'Chair',edgeChair:'Chair',support:'Sturdy support',holdChair:'Chair',wall:'Wall',wallBack:'Wall',
    bench:'Bench',incline:'Incline bench',decline:'Decline bench',preacher:'Preacher bench',pressBench:'Bench',fingerBench:'Bench',rowBench:'Bench',flatBench:'Bench',
    heelBench:'Bench',handBench:'Bench',benches:'Two benches',box:'Plyo box',boxes:'Two boxes',block:'Step',blocks:'Blocks',rack:'Rack',board:'Press board',
    oneBar:'Barbell',thrustBench:'Bench',hipBar:'Barbell with pad',groundPlate:'Weight plate',highBell:'Kettlebell',floorBell:'Kettlebell',
    bar:'Barbell',shortBar:'Barbell',ez:'EZ curl bar',pairEZ:'Two EZ bars',axle:'Axle bar',hex:'Trap bar',landmine:'Landmine bar',log:'Log bar',pivot:'Pivot arm',
    db:'Dumbbell',singleDB:'Dumbbell',dbs:'Dumbbells',footDB:'Dumbbell',calfDB:'Dumbbell',bell:'Kettlebell',bells:'Kettlebells',swing:'Kettlebell',goblet:'Kettlebell',horns:'Kettlebell',
    plate:'Weight plate',plates:'Weight plates',lapPlate:'Weight plate',headPlate:'Weight plate',belt:'Weighted belt',harness:'Head harness',chains:'Chains',chainHandles:'Chain handles',
    pullBar:'Pull-up bar',fixedBar:'Fixed bar',parallel:'Parallel bars',vGrip:'V-bar',rings:'Gym rings',straps:'Suspension straps',footStraps:'Suspension straps',ankleStrap:'Stretch strap',
    pullBand:'Resistance band',footBand:'Resistance band',highBand:'Resistance band',lowBand:'Resistance band',postBand:'Resistance band',ankleBand:'Resistance band',kneeBand:'Resistance band',loopBand:'Two resistance bands',
    hipBand:'Resistance band',neckBand:'Resistance band',postNeckBand:'Resistance band',barBands:'Resistance bands',reverseBands:'Resistance bands',post:'Band anchor',pegs:'Band anchors',
    ball:'Exercise ball',legBall:'Exercise ball',armBall:'Exercise ball',hugBall:'Exercise ball',bigBall:'Exercise ball',medBall:'Medicine ball',oneBall:'Medicine ball',
    foam:'Foam roller',legRoll:'Foam roller',armRoll:'Foam roller',backRoll:'Foam roller',handRoll:'Massage roller',neckRoll:'Massage roller',footRoll:'Foot roller',
    ankleBrace:'Foot support',wheel:'Ab wheel',stick:'Broomstick',rope:'Climbing rope',jumpRope:'Jump rope',ropes:'Battle ropes',towel:'Towel',heelTowel:'Towel',wrist:'Wrist roller',
    balance:'Balance board',cones:'Cones',cone:'Marker cone',hurdle:'Hurdles',pool:'Pool',float:'Flotation belt (optional)',kickboard:'Kickboard',boat:'Boat & paddle',bike:'Bicycle',skates:'Skates',
    bottles:'Water bottles',pack:'Backpack',basketball:'Basketball',football:'Football',sled:'Sled & straps',pushSled:'Push sled',sledHarness:'Sled harness',tire:'Tire',hammer:'Sledgehammer',
    bag:'Heavy bag',sandbag:'Sandbag',stone:'Atlas stone',trainer:'Stone trainer',keg:'Keg',platform:'Loading platform',stairs:'Stairs',carry:'Carry handles',frame:'Lifting frame',yoke:'Yoke',partner:'Partner'
  }
  const accessories=new Map()
  function assign(parts,ids){
    for(const id of ids.split(/\s+/).filter(Boolean))accessories.set(id,[...accessories.get(id)||[],...parts.split(' ')])
  }
  assign('mat',`3_4_Sit-Up 90_90_Hamstring Adductor_Groin Air_Bike All_Fours_Quad_Stretch Alternate_Heel_Touchers Ankle_On_The_Knee Bent-Knee_Hip_Raise Body-Up Bottoms_Up Burpees Butt-Ups Butt_Lift_Bridge
    Cat_Stretch Childs_Pose Clock_Push-Up Close-Grip_Push-Up_off_of_a_Dumbbell Cocoons Cross-Body_Crunch Crunch_-_Hands_Overhead Crunch_-_Legs_On_Exercise_Ball Crunches Dancers_Stretch Dead_Bug
    Elbow_to_Knee Floor_Glute-Ham_Raise Frog_Sit-Ups Glute_Kickback Groiners Hip_Circles_prone Hug_Knees_To_Chest Iron_Crosses_stretch Isometric_Wipers Jackknife_Sit-Up Janda_Sit-Up
    Knee_Across_The_Body Kneeling_Arm_Drill Kneeling_Hip_Flexor Leg-Up_Hamstring_Stretch Leg_Pull-In Looking_At_Ceiling Lower_Back_Curl Lying_Crossover Lying_Glute Lying_Prone_Quadriceps
    Mountain_Climbers Natural_Glute_Ham_Raise Oblique_Crunches Oblique_Crunches_-_On_The_Floor On_Your_Side_Quad_Stretch One_Half_Locust One_Knee_To_Chest Pelvic_Tilt_Into_Bridge Plank Plyo_Push-up
    Prone_Manual_Hamstring Push-Up_Wide Push_Up_to_Side_Plank Pushups_Close_and_Wide_Hand_Positions Rear_Leg_Raises Reverse_Crunch Russian_Twist Scissor_Kick Seated_Biceps Seated_Calf_Stretch
    Seated_Floor_Hamstring_Stretch Seated_Front_Deltoid Seated_Glute Seated_Hamstring Seated_Overhead_Stretch Side-Lying_Floor_Stretch Side_Bridge Side_Jackknife Side_Lying_Groin_Stretch
    Single-Arm_Push-Up Single_Leg_Glute_Bridge Sit-Up Superman The_Straddle Toe_Touchers Tuck_Crunch Ab_Roller Behind_Head_Chest_Stretch Lying_Bent_Leg_Groin Lying_Hamstring Otis-Up Overhead_Lat Plate_Twist
    Barbell_Ab_Rollout_-_On_Knees Barbell_Glute_Bridge Kneeling_Jump_Squat Kneeling_Squat Kettlebell_Seated_Press Hip_Lift_with_Band Weighted_Crunches Cable_Crunch Cable_Reverse_Crunch Rope_Crunch Lying_Cable_Curl`)
  assign('mat','Groin_and_Back_Stretch Windmills Spider_Crawl Worlds_Greatest_Stretch')
  assign('ankleStrap','Seated_Calf_Stretch')
  assign('partner','Backward_Medicine_Ball_Throw Medicine_Ball_Chest_Pass')
  assign('dbs','Incline_Bench_Pull')
  assign('support','One-Arm_Side_Laterals')
  assign('mat','Barbell_Ab_Rollout Glute_Kickback Kettlebell_Seated_Press')
  assign('plate','Car_Drivers')
  assign('chains','Hanging_Bar_Good_Morning')
  assign('ankleBrace','3_4_Sit-Up Floor_Glute-Ham_Raise Natural_Glute_Ham_Raise Janda_Sit-Up Russian_Twist Sit-Up Otis-Up')
  assign('partner',`Adductor_Groin Behind_Head_Chest_Stretch Lying_Bent_Leg_Groin Lying_Crossover Lying_Glute Lying_Hamstring Lying_Prone_Quadriceps Overhead_Lat Overhead_Triceps Prone_Manual_Hamstring
    Seated_Biceps Seated_Front_Deltoid Seated_Glute Seated_Hamstring Standing_Towel_Triceps_Extension Hyperextensions_With_No_Hyperextension_Bench Catch_and_Overhead_Throw Medicine_Ball_Full_Twist Return_Push_from_Stance
    Supine_Chest_Throw Supine_One-Arm_Overhead_Throw Supine_Two-Arm_Overhead_Throw`)
  assign('holdChair','Front_Leg_Raises Leg_Lift Side_Leg_Raises')
  assign('support','Ankle_Circles Standing_Hip_Circles Calf_Raise_On_A_Dumbbell')
  assign('wall','Calf_Stretch_Elbows_Against_Wall Calf_Stretch_Hands_Against_Wall Linear_Acceleration_Wall_Drill One_Arm_Against_Wall Chest_Push_multiple_response')
  assign('wallBack','Handstand_Push-Ups')
  assign('fixedBar','Body_Tricep_Press Bodyweight_Mid_Row')
  assign('pullBar','Hanging_Leg_Raise Hanging_Pike Gorilla_Chin_Crunch Wind_Sprints Scapular_Pull-Up Gironda_Sternum_Chins Mixed_Grip_Chin One_Arm_Chin-Up One_Handed_Hang Rocky_Pull-Ups_Pulldowns Side_To_Side_Chins V-Bar_Pullup')
  assign('vGrip','V-Bar_Pullup')
  assign('parallel','Dips_-_Triceps_Version')
  assign('groundPlate','Squat_with_Plate_Movers')
  assign('oneBar','One-Arm_Side_Deadlift One_Arm_Floor_Press')
  assign('partner','One_Arm_Floor_Press')
  assign('towel','Standing_Towel_Triceps_Extension One_Arm_Chin-Up')
  assign('belt','Weighted_Pull_Ups')
  assign('kneeBand','Band_Assisted_Pull-Up')
  assign('db','Close-Grip_Push-Up_off_of_a_Dumbbell Circus_Bell')
  assign('dbs','Crucifix')
  assign('legBall','Crunch_-_Legs_On_Exercise_Ball')
  assign('handBench','Incline_Push-Up Bench_Dips Weighted_Bench_Dip')
  assign('heelBench','Push-Ups_With_Feet_Elevated Decline_Push-Up Split_Squat_with_Dumbbells One_Leg_Barbell_Squat Standing_Elevated_Quad_Stretch Weighted_Bench_Dip Barbell_Rollout_from_Bench')
  assign('lapPlate','Weighted_Bench_Dip')
  assign('bench','Hyperextensions_With_No_Hyperextension_Bench Flat_Bench_Leg_Pull-In Flat_Bench_Lying_Leg_Raise Flutter_Kicks Seated_Flat_Bench_Leg_Pull-In Seated_Leg_Tucks Seated_Band_Hamstring_Curl Seated_Head_Harness_Neck_Resistance On-Your-Back_Quad_Stretch Lying_Face_Down_Plate_Neck_Resistance Lying_Face_Up_Plate_Neck_Resistance Seated_Good_Mornings Barbell_Guillotine_Bench_Press')
  assign('decline','Decline_Crunch Decline_Oblique_Crunch Decline_Reverse_Crunch Weighted_Sit-Ups_-_With_Bands')
  assign('box','Bench_Jump Bench_Sprint Step-up_with_Knee_Raise Front_Box_Jump Lateral_Box_Jump Quick_Leap Side_to_Side_Box_Shuffle Single-Leg_High_Box_Squat Single-Leg_Stride_Jump Single_Leg_Push-off Stride_Jump_Crossover Box_Jump_Multiple_Response Box_Skip Incline_Push-Up_Depth_Jump Dumbbell_Seated_Box_Jump')
  assign('boxes','Depth_Jump_Leap Linear_Depth_Jump Drop_Push')
  assign('blocks','Incline_Push-Up_Depth_Jump')
  assign('block','Standing_Gastrocnemius_Calf_Stretch Barbell_Step_Ups Dumbbell_Step_Ups Elevated_Back_Lunge Standing_Dumbbell_Calf_Raise Standing_Barbell_Calf_Raise Barbell_Seated_Calf_Raise Dumbbell_Seated_One-Leg_Calf_Raise Deficit_Deadlift Romanian_Deadlift_from_Deficit')
  assign('cones','Front_Cone_Hops_or_hurdle_hops Lateral_Cone_Hops Single-Leg_Hop_Progression')
  assign('cone','Side_Hop-Sprint Single-Cone_Sprint_Drill Single-Leg_Lateral_Hop')
  assign('hurdle','Hurdle_Hops')
  assign('wheel','Ab_Roller')
  assign('handRoll','Anterior_Tibialis-SMR')
  assign('neckRoll','Neck-SMR')
  assign('footRoll bench','Foot-SMR')
  assign('stone platform','Atlas_Stones')
  assign('trainer','Atlas_Stone_Trainer')
  assign('axle','Axle_Deadlift')
  assign('sled','Backward_Drag Forward_Drag_with_Press Sled_Overhead_Backward_Walk Sled_Overhead_Triceps_Extension Sled_Reverse_Flye Sled_Row')
  assign('sledHarness','Bear_Crawl_Sled_Drags Sled_Drag_-_Harness')
  assign('pushSled','Prowler_Sprint Sled_Push')
  assign('balance','Balance_Board')
  assign('ropes','Battling_Ropes')
  assign('frame','Car_Deadlift Rickshaw_Carry Rickshaw_Deadlift')
  assign('chainHandles bench','Chain_Handle_Extension Chain_Press')
  assign('stick','Chest_And_Front_Of_Shoulder_Stretch Round_The_World_Shoulder_Stretch')
  assign('pivot','Conans_Wheel')
  assign('carry','Farmers_Walk')
  assign('plate','Front_Plate_Raise Otis-Up Plate_Twist Reverse_Plate_Curls Weighted_Sissy_Squat Weighted_Ball_Hyperextension Weighted_Ball_Side_Bend')
  assign('plates','Plate_Pinch Standing_Olympic_Plate_Hand_Squeeze Svend_Press')
  assign('headPlate','Lying_Face_Down_Plate_Neck_Resistance Lying_Face_Up_Plate_Neck_Resistance')
  assign('ankleStrap mat','Hamstring_Stretch IT_Band_and_Glute_Stretch Intermediate_Groin_Stretch Intermediate_Hip_Flexor_and_Quad_Stretch Peroneals_Stretch Posterior_Tibialis_Stretch Quad_Stretch Seated_Hamstring_and_Calf_Stretch')
  assign('ankleStrap','Standing_Hamstring_and_Calf_Stretch')
  assign('bag','Heavy_Bag_Thrust')
  assign('keg platform','Keg_Load')
  assign('sandbag platform','Sandbag_Load')
  assign('log','Log_Lift')
  assign('rings','Kipping_Muscle_Up Muscle_Up Ring_Dips')
  assign('straps','Inverted_Row_with_Straps Suspended_Fallout Suspended_Push-Up Suspended_Row')
  assign('footStraps','Suspended_Reverse_Crunch Suspended_Split_Squat')
  assign('heelTowel','Platform_Hamstring_Slides')
  assign('stairs carry','Power_Stairs')
  assign('rope','Rope_Climb')
  assign('jumpRope','Rope_Jumping')
  assign('post ankleBand','Seated_Band_Hamstring_Curl')
  assign('harness','Seated_Head_Harness_Neck_Resistance')
  assign('rack highBand','Single-Leg_High_Box_Squat')
  assign('skates','Skating')
  assign('tire hammer','Sledgehammer_Swings')
  assign('tire','Tire_Flip')
  assign('hex','Trap_Bar_Deadlift')
  assign('lowBand','Weighted_Sit-Ups_-_With_Bands')
  assign('belt benches','Weighted_Squat')
  assign('wrist','Wrist_Roller')
  assign('yoke','Yoke_Walk')
  assign('pool','Swimming_Backstroke Swimming_Breaststroke Swimming_Butterfly Swimming_Freestyle')
  assign('pool kickboard','Kickboard_Swimming')
  assign('pool float','Aqua_Jogging')
  assign('bike','Bicycling')
  assign('boat','Rowing_On_Water')
  assign('post postBand','Back_Flyes_-_With_Bands Cross_Over_-_With_Bands External_Rotation_with_Band Internal_Rotation_with_Band')
  assign('post ankleBand','Band_Hip_Adductions Hip_Extension_with_Bands Hip_Flexion_with_Band')
  assign('neckBand','Band_Good_Morning')
  assign('post postNeckBand','Band_Good_Morning_Pull_Through')
  assign('bench lowBand','Band_Skull_Crusher Bench_Press_-_With_Bands')
  assign('pegs hipBand','Hip_Lift_with_Band')
  assign('loopBand','Monster_Walk')
  assign('incline lowBand','Speed_Band_Overhead_Triceps')
  assign('footBand','Calf_Raises_-_With_Bands Shoulder_Press_-_With_Bands Squats_-_With_Bands Upright_Row_-_With_Bands')
  assign('board','Board_Press')
  assign('blocks','Clean_from_Blocks Snatch_from_Blocks Power_Clean_from_Blocks Power_Snatch_from_Blocks')
  assign('chains','Bench_Press_with_Chains Box_Squat_with_Chains Deadlift_with_Chains Floor_Press_with_Chains Squat_with_Chains Sumo_Deadlift_with_Chains')

  function catalogParts(e){
    const id=e.id,kind=e.equipment,text=e.instructions.join(' ')
    const parts=[...accessories.get(id)||[]]
    if(/\bmats?\b|\bkneeling position|^kneel\b|^lie (?:down )?(?:flat )?on (?:the |your )?(?:floor|ground)/i.test(text)||
       /Floor_Press|Turkish_Get-Up|Supine_.*Throw|^Kneeling_|^Alternating_Renegade/.test(id))parts.push('mat')
    if(machines.get(id))return parts
    if(kind==='dumbbell'){
      if(id==='Calf_Raise_On_A_Dumbbell')parts.push('footDB')
      else if(id==='Dumbbell_Seated_One-Leg_Calf_Raise')parts.push('calfDB')
      else if(/Pullover|Plie_Dumbbell_Squat|Single_Dumbbell_Raise|Seated_Triceps_Press|Standing_Dumbbell_Triceps_Extension|Vertical_Swing/.test(id))parts.push('singleDB')
      else if(/One[-_]Arm|Concentration|Tricep_Dumbbell_Kickback|Side_Bend|Lying_Pronation|Lying_Supination|External_Rotation$/.test(id)&&!/^Reverse_Flyes/.test(id))parts.push('db')
      else parts.push('dbs')
    }
    if(kind==='kettlebells'){
      if(/Windmill$|^One-Arm_Overhead_Kettlebell_Squats/.test(id)&&!id.startsWith('Double'))parts.push('highBell')
      else if(id==='Plyo_Kettlebell_Pushups')parts.push('floorBell','mat')
      else if(/^(Double_|Two-Arm_|Alternating_|Front_Squats|Kettlebell_(Seesaw|Thruster))/.test(id))parts.push('bells')
      else if(/Halo/.test(id))parts.push('horns')
      else if(/Pistol|Pirate|Sumo|Triceps_Extension/.test(id))parts.push('goblet')
      else parts.push('bell')
    }
    if(['barbell','e-z curl bar'].includes(kind)){
      if(!parts.includes('oneBar')&&!['Weighted_Sissy_Squat','Car_Drivers','Incline_Bench_Pull'].includes(id))parts.push(/Landmine|Linear_Jammer|Long_Bar_Row/.test(id)?'landmine':id==='Bodyweight_Flyes'?'pairEZ':kind==='e-z curl bar'?'ez':'bar')
      if(/\brack\b/i.test(text)||/Reverse_Band/.test(id))parts.push('rack')
      if(/Box_Squat/.test(id))parts.push('box')
      if(/Band/.test(id))parts.push(id.startsWith('Reverse')?'reverseBands':'barBands')
    }
    if(/\bbench\b/i.test(text)&&['dumbbell','barbell','e-z curl bar'].includes(kind)&&
       !/Step_Ups|Rollout_from_Bench|One_Leg_Barbell_Squat|One_Arm_Floor_Press|Standing_Palm-In|One-Arm_Side_Laterals|Barbell_Rear_Delt_Row/.test(id)){
      parts.push(/preacher|Spider_Curl/i.test(id)?'preacher':/incline/i.test(id)?'incline':/decline/i.test(id)?'decline':'bench')
    }
    if(kind==='foam roll')parts.push(/Calves|Hamstring|Peroneals/.test(id)?'legRoll':/Brachialis/.test(id)?'armRoll':/Rhomboids|Lower_Back|Latissimus/.test(id)?'backRoll':'foam')
    if(kind==='medicine ball')parts.push(/One-Arm/.test(id)?'oneBall':'medBall')
    if(kind==='exercise ball')parts.push(/Leg_Curl|Pull-In|Feet/.test(id)?'legBall':/Chest_Stretch/.test(id)?'armBall':/Torso_Rotation/.test(id)?'bigBall':/Hug/.test(id)?'hugBall':'ball')
    return parts
  }
  function otherParts(name){
    const parts=[]
    if(/floor|prone|bird dog|glute bridge|dead bug|pelvic tilt|heel slide|kneeling/i.test(name))parts.push('mat')
    if(/wall slide/i.test(name))parts.push('wallBack')
    else if(/wall|tree pose/i.test(name))parts.push('wall')
    else if(/seated/i.test(name))parts.push('chair')
    else if(/supported|near support|calf raises?|heel (taps|raises)|toe raises/i.test(name))parts.push('support')
    if(/towel/i.test(name))parts.push('towel')
    if(/step.up/i.test(name))parts.push('block')
    if(/marker/i.test(name))parts.push('cone')
    if(/cones/i.test(name))parts.push('cones')
    if(/dribble/i.test(name))parts.push('football')
    if(/ball handling/i.test(name))parts.push('basketball')
    if(/suitcase/i.test(name))parts.push('db')
    else if(/dumbbell|reverse fly/i.test(name))parts.push('dbs')
    if(/swim|pool/i.test(name))parts.push('pool')
    if(/endurance ride/i.test(name))parts.push('bike')
    return parts
  }
  function resolve(name,e,detail=''){
    const machineId=e?.id||(/rowing endurance/i.test(name)?'Rowing_Stationary':/warm.up/i.test(name)&&/pedal/i.test(detail)?'Bicycling_Stationary':null)
    const machine=machines.get(machineId)
    const demo=demos.get(name,e)
    const keys=demo?demo.parts:e?catalogParts(e):otherParts(name)
    const parts=[...new Set(keys)]
    const equipment=parts.map(k=>labels[k]).filter(Boolean)
    if(machine){
      equipment.unshift(machine.label)
      if(e?.id==='Cable_Russian_Twists')equipment.push('Exercise ball')
      if(e?.id==='Bosu_Ball_Cable_Crunch_With_Side_Bends')equipment.push('BOSU ball')
      if(e?.id==='London_Bridges')equipment.push('Climbing rope')
      if(/Bench|Cable_(?:Incline|Lying_Triceps|Seated|Wrist)|Cable_Flye|Kneeling_Cable_Triceps|Low_Cable_Triceps_Extension|Lying_Close-Grip_Bar_Curl|Low-Pulley_Wrist_Curl/.test(e?.id||''))equipment.push('Bench')
    }
    return {...demo,machineId,machine:!!machine,parts,items:[...new Set(equipment)]}
  }
  return {resolve,labels}
})()
if(typeof module!=='undefined')module.exports=Equipment
