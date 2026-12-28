const Nutrition = (() => {
  const guidance=typeof module==='undefined'?Guidance:require('./guidance.js')
  const {foods:usda,references}=typeof module==='undefined'?Knowledge:require('./knowledge.js')
  const targets=typeof module==='undefined'?Targets:require('./targets.js')
  const rotationEngine=typeof module==='undefined'?MealRotation:require('./meal-rotation')
  const recipes=typeof module==='undefined'?IndianRecipes:require('./recipes.js')
  // Product label outside the USDA snapshot. Negative IDs are local to Stride.
  const foods={...usda}
  foods.Paneer={name:'Paneer (Everest whole milk)',fdc:-1,category:1,kcal:347,protein:20.9,carbs:4.1,fat:27.7,
    source:'https://www.tesco.com/shop/en-GB/products/282412588'}
  foods['Dry poha']={name:'Rice flakes, medium poha, dry (Vijay Gold)',fdc:-2,category:20,kcal:356.7,protein:8.03,carbs:79.03,fat:.94,fiber:8.05,
    source:'https://www.bigbasket.com/pd/40216184/vijay-medium-poha-1-kg/'}
  const byId=new Map()
  // Local names map to existing USDA records. These are ingredients, not recipe estimates.
  const india=new Map([
    ...recipes.pantry,[173412,'Ghee · butter oil'],[169655,'Cheeni / sugar'],[168106,'Papad'],
    [-2,'Poha / aval · dry rice flakes'],[172470,'Peanut butter'],['Avocado','Avocado'],
    [175304,'Mutton · roasted goat'],[175177,'Fish · cooked tilapia'],[173180,'Whey protein powder'],
    [173181,'Soy protein powder'],[171890,'Black coffee'],
    ['Paneer','Paneer · whole milk'],[174288,'Besan / gram flour'],[168893,'Atta / whole wheat flour'],
    [168943,'Jowar flour'],[169697,'Makka / maize meal'],[171845,'Naan'],[169714,'Rice flour'],
    [169999,'Sweet corn'],[168449,'Kaddu / pumpkin'],[169146,'Beetroot'],[168532,'Drumstick pods'],
    [168394,'Karela / bitter gourd'],[168415,'Turai / ridge gourd'],[169233,'Lauki / bottle gourd'],
    [168452,'Mooli / radish'],[169257,'Sarson / mustard greens'],[169211,'Bamboo shoots'],
    [170005,'Spring onion'],[169230,'Lehsun / garlic'],[170497,'Hari mirch'],[170922,'Dhania seeds'],
    [171324,'Methi seeds'],[170931,'Black pepper'],[171319,'Chili powder'],[173474,'Pudina / mint'],
    [170172,'Coconut milk'],[170174,'Coconut water'],[167763,'Imli / tamarind'],[171314,'Ghee'],
    [170150,'Til seeds'],[171017,'Sunflower oil'],[168191,'Khajur / dates'],[171265,'Whole milk'],
    [172427,'Cooked urad'],[172688,'Wheat bread'],[172185,'Omelette'],[168928,'Cooked pasta'],
    ['Firm tofu','Tofu'],['Cooked soybeans','Soybeans'],['Cooked green beans','French beans'],
    ['Cooked mushrooms','Mushrooms'],['Green bell pepper','Capsicum'],['Baked sweet potato','Shakarkandi'],
    ['Cooked barley','Jau / barley'],['Cooked quinoa','Quinoa'],['Greek yogurt','Greek yogurt'],
    ['Pistachios','Pista'],['Walnuts','Akhrot'],['Pumpkin seeds','Pumpkin seeds'],
    ['Pear','Nashpati'],['Strawberries','Strawberries'],['Grapes','Grapes / angoor'],
    ['Cooked lentils','Masoor dal'],['Cooked pigeon peas','Toor dal / arhar dal'],
    ['Cooked mung beans','Moong dal'],['Cooked chickpeas','Chana / chole'],
    ['Cooked kidney beans','Rajma'],['Cooked black-eyed peas','Lobia'],
    ['Cooked white rice','Chawal / white rice'],['Cooked brown rice','Brown rice'],['Cooked millet','Millet'],
    [171844,'Roti / chapati (prepared)'],[170440,'Aloo (boiled)'],[171284,'Dahi / plain curd'],
    [173806,'Moongphali / roasted peanuts'],[171410,'Groundnut oil'],[171016,'Til / sesame oil'],
    ['Cooked okra','Bhindi'],['Cooked cauliflower','Gobi'],['Cooked eggplant','Baingan'],
    ['Cooked peas','Matar'],['Spinach','Palak'],['Cucumber','Kheera'],['Tomato','Tamatar'],
    ['Carrot','Gajar'],['Cabbage','Patta gobi'],['Banana','Kela'],['Apple','Seb'],
    ['Papaya','Papita'],['Guava','Amrood'],['Orange','Santra'],['Mango','Aam'],
    ['Watermelon','Tarbooz'],['Pomegranate arils','Anar'],['Dry oats','Oats'],
    ['Boiled egg','Anda'],['Roasted chicken','Chicken'],['Almonds','Badam'],['Cashews','Kaju']
  ].map(([key,name])=>[foods[key]?.fdc??key,name]))
  // Keep the broad lookup for historical diary entries. Only curated staples
  // may enter the shared planner, even if an old preference explicitly pins one.
  const staples=new Set([...recipes.pantry.map(([id])=>id),
    -2,175304,175177,171890,-1,174288,168893,168943,169697,171845,169714,
    169999,168449,169146,168532,168394,168415,169233,168452,169257,169211,170005,
    169230,170497,170922,171324,170931,171319,173474,170172,170174,167763,171314,
    170150,171017,168191,171265,172427,172185,174271,169141,169252,170427,168483,
    170285,170184,170187,170556,169118,174683,172421,172437,174257,173757,175194,
    173759,169757,169704,168871,171844,170440,171284,173806,171410,171016,169261,
    170397,169229,170420,168462,168409,170457,170393,169975,173944,171688,169926,
    173044,169097,169910,167765,169134,173424,171477,170567,170162,173412,169655,168106])
  const isIndian=label=>staples.has(foods[label]?.fdc)
  const display=label=>india.get(foods[label]?.fdc)||label
  const roles=['protein','grain','vegetable','fruit','breakfast','side','fat']
  // Classify every USDA row. A zero-role record remains available as a weighed intake.
  function classify(label,food){
    const {category:c,protein,carbs,kcal,fat,sodium}=food
    const name=food.name.toLowerCase()
    const tags=[]
    const animal=[5,7,10,13,15,17].includes(c)
    const dairy=c===1&&!/egg/.test(name)
    const diet=[170169,170172,172470].includes(food.fdc)?'vegan':animal||/meat|chicken|beef|pork|fish|egg\b|lard|bacon|turkey|shellfish|gelatin|shrimp|anchov/.test(name)?'mixed':
      dairy||/milk|cream|butter|yogurt|whey|cheese|honey/.test(name)?'vegetarian':'vegan'
    const unsuitable=/feet,|oranges, raw, with peel|elderberr|breadfruit|plantain|orange peel|, skin,|skin only|souffle|chili with|lupins|poppy seed|taro|fiddlehead|pokeberry|unripe|marrow|tripe|gizzard|brain|industrial|lecithin|cosmetic|infant|babyfood|alcohol|formula|uncooked|dehydrated|unprepared|not prepared|powder|concentrate|seasoning|condiment|artificial|syrup|candied|in brine|pickled|raw sprouts|sprouted|wild game|organ meats|giblets|liver|kidney, cooked|lungs|brains|heart,|tongue|blood|rendered|shortening|discard|inedible/.test(name)
    const cooked=/\bcooked\b|roasted|grilled|steamed|baked|broiled|boiled|poached|canned/.test(name)
    const whole=!/hot peppers|juice|nectar|peel only|flour|leaves only|jam|sauce|pie filling|\boil\b|seeds only|drink|dried|frozen|puree|chips/.test(name)
    if(!unsuitable && kcal>0 && (sodium??0)<650){
      if(food.fdc===-1||food.fdc===172185)tags.push('protein')
      if(food.fdc===171845||food.fdc===172688)tags.push('grain')
      if(food.fdc===171844)tags.push('grain','breakfast')
      if(food.fdc===173806)tags.push('side')
      if(animal && cooked && !/raw|breaded|fried|bones|fat only|skin only/.test(name) && protein>=14 && fat<22)tags.push('protein')
      if(c===16 && (cooked||/^tofu/.test(name)) && protein>=5 && kcal<245 && !/raw beans|flour|fried|soy sauce/.test(name))tags.push('protein')
      if(c===1 && /^(yogurt|cheese, cottage|egg, whole, cooked)/.test(name) && protein>=7 && kcal<200)tags.push('protein')
      if(c===20 && cooked && carbs>=12 && kcal<200)tags.push('grain')
      if(c===11 && cooked && /potato|yam,|plantain|corn, sweet/.test(name) && carbs>=12 && kcal<185)tags.push('grain')
      if(c===11 && whole && carbs<18 && (cooked||/^(tomatoes|spinach|cucumber|lettuce|carrots|peppers, sweet|cabbage|radishes|celery|arugula|kale|cauliflower|broccoli)/.test(name)) &&
         !/garlic|pepper, hot|hot chili|jalapeno|hot chile|seaweed|shallot|chives|ginger|horseradish|hot green|onions|peppers, hot/.test(name))tags.push('vegetable')
      if(food.fdc===168191)tags.push('side')
      if(c===9 && whole && /raw|canned/.test(name) && carbs>5 && kcal<125 && !/lemon|lime|rhubarb|olive|avocado|cranberr|zest/.test(name))tags.push('fruit')
      if((c===20 && cooked && kcal<200 && !/pasta|flour|, dry/.test(name) && /oats|millet|quinoa|amaranth|buckwheat|rice, brown/.test(name))||label==='Dry oats'||(c===8 && /cooked with water/.test(name)))tags.push('breakfast')
      if((c===12 && fat>20 && !/brazil|butter|paste|oil|flour|acorn|ginkgo|cottonseed|pili|coconut milk/.test(name))||/^yogurt/.test(name)||label==='Avocado')tags.push('side')
      if((c===4 && name.startsWith('oil,') && /olive|canola|sunflower|soybean|safflower|avocado|peanut|sesame/.test(name)&&!name.includes('hydrogenated'))||label==='Avocado')tags.push('fat')
    }
    const entry={label,food,diet,tags}
    byId.set(food.fdc,entry)
    return entry
  }
  const index=Object.entries(foods).map(([label,food])=>classify(label,food))
  function exclusions(goal){
    const exact=new Set(goal.exclude)
    const family=text=>text.toLowerCase().replace(/^(nuts|seeds|oil|fish|crustaceans|mollusks),\s*/,'').split(',')[0].replace(/\b(cooked|firm|raw|dry|baked|boiled|roasted|grilled|plain|fresh|unsalted|steamed|nuts|seeds)\b/g,'').trim().replace(/ies$/,'y').replace(/s$/,'')
    const terms=new Set([...exact].map(label=>family(foods[label]?.name||label)).filter(t=>t.length>=3))
    if(!terms.size)return entry=>exact.has(entry.label)
    return entry=>exact.has(entry.label)||(terms.has('peanut')&&entry.food.fdc===172470)||terms.has(family(entry.food.name)) ||
      entry.food.name.toLowerCase().split(/[^a-z]+/).some(w=>terms.has(w)||terms.has(w.replace(/s$/,'')))
  }
  const indianIndex=index.filter(e=>isIndian(e.label))
  function allowed(entry,goal,blocked=exclusions(goal)){
    if(goal.indianOnly&&!isIndian(entry.label))return false
    if(blocked(entry))return false
    if(goal.diet==='vegan')return entry.diet==='vegan'
    if(goal.diet==='vegetarian')return entry.diet!=='mixed'
    return true
  }
  function habits(goal){
    const counts=new Map()
    const record=(labels,weight=1)=>{
      for(const name of new Set(labels))if(foods[name])counts.set(name,(counts.get(name)||0)+weight)
    }
    for(const label of goal.regularFoods||[])record([label],2)
    if(goal.learnDiet!==false){
      for(const row of (goal.intake||[]).filter(r=>!r.planned).slice(-60)){
        if(row.items)record(row.items.map(pair=>pair[0]))
        else if(byId.has(row.fdc))record([byId.get(row.fdc).label])
      }
    }
    return counts
  }
  function candidates(goal,session){
    const pools=Object.fromEntries(roles.map(key=>[key,[]]))
    const blocked=exclusions(goal)
    const preferred=new Set(goal.prefer)
    const counts=habits(goal)
    const style={
      south:/Chawal|Toor|Moong|Urad|Coconut|Dahi|Tomato|Til |Millet|Drumstick/i,
      north:/Roti|Paneer|Rajma|Chana|Naan|Aloo|Palak|Masoor|Dahi/i,
      mediterranean:/olive|Greek yogurt|Chickpeas|salmon|cucumber|tomato|lentils|bulgur|almond|walnut/i,
      east:/rice|tofu|soybeans|sesame|cabbage|mushrooms|fish|ginger|noodles/i
    }[goal.cuisine]
    const ai=new Set(goal.aiFoods)
    const terms=(goal.name||'').toLowerCase().split(/[^a-z]+/).filter(t=>t.length>3)
    const endurance=['cycling','walking','running','hiking','rowing','swimming','soccer','basketball','badminton','tennis','sprint'].includes(session?.area)
    for(const entry of goal.indianOnly?indianIndex:index){
      if(!entry.tags.length||!allowed(entry,goal,blocked))continue
      const {label,food,tags}=entry
      const requested=preferred.has(label)
      if(goal.onlyAvailable && !requested)continue
      if(goal.india && !requested && !india.has(food.fdc))continue
      const picked=ai.has(food.fdc)
      for(const role of tags){
        if(goal.indianOnly&&role==='grain'&&![169757,169704,168871,171844,171845,170285].includes(food.fdc))continue
        let score=(requested?500:0)+(picked?120:0)+(label===goal.grain?80:0)
        score+=Math.min(8,counts.get(label)||0)*45
        if(style?.test(display(label)))score+=35
        const text=food.name.toLowerCase()
        score+=terms.filter(t=>text.includes(t)).length*20
        score+=Math.min(4,food.fiber||0)-Math.min(6,(food.sodium||0)/100)
        if(role==='protein' && food.protein>=15 && food.sodium<20 && food.kcal<160)score+=5
        if(role==='protein'){
          score+=Math.min(9,food.protein/2)
          if(food.protein>=20 && food.fat<15)score+=7
          if(/^yogurt/.test(text))score-=5
        }
        if(role==='grain' && endurance)score+=food.carbs/3
        if(role==='fruit' && endurance)score+=food.carbs/4
        if(label.length<25)score+=3
        if(/without salt|plain|unsalted/.test(text))score+=2
        if(/added sugar|sweetened|with salt|fried/.test(text))score-=6
        pools[role].push({label,score,requested,pin:requested||(picked&&!goal.india),fdc:food.fdc})
      }
    }
    for(const pool of Object.values(pools))pool.sort((a,b)=>b.score-a.score||a.fdc-b.fdc)
    return pools
  }
  function gramsFor(name){
    const food=foods[name]
    if(name==='Paneer')return 80
    if(name==='Boiled egg')return 100
    return Math.max(90,Math.min(200,Math.round(24000/food.kcal/5)*5))
  }
  function nutrients(items){
    const total={kcal:0,protein:0,carbs:0,fat:0}
    for(const [name,grams] of items){
      for(const key of Object.keys(total)) total[key]+=foods[name][key]*grams/100
    }
    return Object.fromEntries(Object.entries(total).map(([k,v])=>[k,Math.round(v)]))
  }
  function recipeBook(goal,pools=candidates(goal)){
    return recipes.create({foods,byId,allowed,blocked:exclusions(goal),goal,display,pools,counts:habits(goal)})
  }
  const slots=['Breakfast','Lunch','Dinner','Snack']
  const enduranceAreas=['cycling','walking','running','hiking','rowing','swimming','soccer','basketball','badminton','tennis','sprint']
  const resistanceAreas=['pulling','strength','core','shoulders','power','pushing','legs','arms','calves','glutes','composition','grip','posture']
  function activity(session){
    const sessions=session?.sessions||(session?[session]:[])
    const cardio=sessions.filter(s=>enduranceAreas.includes(s.area))
    const lifts=sessions.filter(s=>resistanceAreas.includes(s.area))
    const minutes=list=>list.reduce((n,s)=>n+Number(s.minutes),0)
    const hard=list=>list.some(s=>s.effort==='Hard')
    const extended=minutes(cardio)>=references.fuel.values.minutes[0]
    // Bounded serving examples. These do not estimate energy expenditure.
    const grain=180+(cardio.length?(extended?80:40):0)+(hard(cardio)?20:0)+
      (lifts.length&&(hard(lifts)||minutes(lifts)>=45)?30:0)
    const protein=lifts.length?(hard(lifts)||minutes(lifts)>=45?1.2:1.1):1
    return {aerobic:!!cardio.length,extended,grain,protein,area:cardio[0]?.area||sessions[0]?.area,
      strength:!!lifts.length,actual:!!session?.actual,
      reason:[cardio.length?'More carbohydrate from staples for aerobic work.':'',lifts.length?'Larger protein portions for resistance training.':''].filter(Boolean).join(' ')||'Standard portions for a lighter day.',
      description:session?.description||(session?(session.actual?'Completed':'Scheduled')+' · '+session.minutes+' min · '+session.title:'No workout recorded or scheduled')}
  }
  function diary(goal,date){
    const rows=[]
    for(const [index,item] of (goal.intake||[]).entries()){
      if(item.date!==date||item.planned)continue
      const entry=byId.get(item.fdc)
      const items=entry&&item.grams>0?[[entry.label,item.grams]]:item.items||[]
      if(!items.length&&!item.manual)continue
      rows.push({index,slot:item.slot||(item.snack?'Snack':'Extra'),name:item.name||entry?.label,
        items,manual:item.manual,...(item.manual||nutrients(items))})
    }
    return rows
  }
  function sumMeals(rows){
    const measured=nutrients(rows.flatMap(row=>row.items))
    for(const key of Object.keys(measured)){
      measured[key]=Math.round((measured[key]+rows.reduce((n,r)=>n+(r.manual?.[key]||0),0))*10)/10
    }
    return measured
  }
  function restorePreferences(goal){
    if(!goal.usual||goal.mealPrefs)return goal
    const parser=typeof module==='undefined'?FoodText:require('./food-text')
    const {unknown,...parsed}=parser.regular(goal.usual)
    const cuisine=goal.styleChoice&&goal.styleChoice!=='auto'?goal.styleChoice:parsed.cuisine
    return {...goal,...parsed,cuisine,india:['south','north','indian'].includes(cuisine)||(!goal.styleChoice&&goal.india)}
  }
  const logSlots=[...slots,...rotationEngine.trainingSlots]
  function copyBase(dish){
    return {...dish,items:dish.items.map(pair=>pair.slice())}
  }
  function applyMealOption(goal,date,option){
    const previous=goal.mealChoices?.[date],intake=goal.intake
    goal.mealChoices??={}
    goal.mealChoices[date]={...previous,...option.selection}
    if(option.replacePlanned)goal.intake=intake.filter(row=>row.date!==date||!row.planned)
    return ()=>{
      if(previous)goal.mealChoices[date]=previous
      else delete goal.mealChoices[date]
      if(option.replacePlanned)goal.intake=intake
    }
  }
  function alternatives({slot,bases,dishes,assemble,fitMenu,eaten,estimate,preferences}){
    const index=dishes.findIndex(d=>d.label===slot&&d.items.length)
    if(index<0)return []
    const replacePlanned=dishes[index].name==='Your planned snack'
    const seen=new Set([dishes[index].name])
    const options=[]
    const workout=rotationEngine.trainingSlots.includes(slot)
    const familiar=new Set(preferences?.flatMap(p=>p.items.map(([key])=>key)))
    const shake=[...familiar].find(key=>[173180,173181].includes(foods[key]?.fdc))
    for(let shift=0;shift<14;shift++){
      const candidate=assemble(shift,replacePlanned).dishes.find(d=>d.label===slot)
      if(!candidate?.items.length)continue
      const drafts=bases.map((d,i)=>copyBase(i===index?candidate:d))
      drafts[index].chosen=true
      // Freeze both mains, including any protein picked during the initial fit.
      for(const d of drafts)if(['Lunch','Dinner'].includes(d.label))d.keepProtein=true
      const trial=drafts.map(copyBase)
      fitMenu(trial)
      const dish=trial[index]
      if(!dish.name||seen.has(dish.name))continue
      seen.add(dish.name)
      const remaining=trial.filter(d=>d.label!=='Already eaten'&&d.items.length)
      const total=sumMeals([...remaining,...eaten])
      const score=estimate?targets.fitError(total,estimate.target):0
      // Keep the recipes for this date, never estimated totals or diary entries.
      const selection={}
      for(const {kcal,protein,carbs,fat,...base} of drafts){
        if(base.items.length&&base.label!=='Already eaten'&&base.name!=='Your planned snack')selection[base.label]=base
      }
      const preferred=workout&&dish.items.every(([key])=>familiar.has(key))&&
        (!shake||dish.items.some(([key])=>key===shake))
      options.push({dish,remaining,total,score,selection,preferred,replacePlanned})
    }
    options.sort((a,b)=>Number(b.preferred)-Number(a.preferred)||a.score-b.score)
    if(['Lunch','Dinner'].includes(slot)){
      // Include the best-fitting version of each main before repeating one
      // with a different side. Keep the selected options ordered by fit.
      const mains=new Set(),distinct=[]
      for(const option of options){
        const key=option.dish.items[0][0]
        if(!mains.has(key))distinct.push(option)
        mains.add(key)
      }
      const shortlist=[...new Set([...distinct,...options])].slice(0,6)
      return options.filter(o=>shortlist.includes(o))
    }
    return options.slice(0,6)
  }
  function day(goal,session,offset=0,date=null,trainingIndex=offset,optionSlot=null){
    goal=restorePreferences(goal)
    const work=activity(session)
    // Keep the order stable between rest and training days. Workouts change the amounts.
    const pools=candidates(goal,date?null:work)
    const eaten=diary(goal,date)
    const actual=sumMeals(eaten)
    const estimate=targets.estimate(goal.profile)
    const budget=estimate?targets.difference(estimate.target,actual):null
    const taken=new Set(eaten.map(row=>row.slot))
    const book=goal.india||goal.onlyAvailable||goal.mealPrefs?.Breakfast?.some(p=>['poha','potato sandwich','avocado toast'].includes(p.name))?recipeBook(goal,pools):null
    const familiarFoods=habits(goal)
    const swaps=goal.recipeSwaps?.[date]||0
    const blocked=exclusions(goal)
    const usable=key=>!!foods[key]&&(!goal.onlyAvailable||goal.prefer?.includes(key))&&allowed(byId.get(foods[key].fdc),goal,blocked)
    const {aerobic,extended}=work
    const size=Number(goal.portion)||1
    const intake=(goal.intake||[]).filter(item=>item.date===date && byId.has(item.fdc) && item.grams>0)
    const planned=intake.filter(item=>item.planned && usable(byId.get(item.fdc).label))
      .map(item=>[byId.get(item.fdc).label,item.grams])
    const logged=eaten.flatMap(row=>row.items)
    const title=label=>book?display(label):label
    const nameFor=items=>items.slice(0,2).map(([label])=>title(label)).join(' + ')
    const grainGrams=(name,grams)=>foods[name].fdc===171844?(grams>=220?120:80):grams
    const portionFor=name=>Math.min(name==='Boiled egg'?150:250,Math.round(gramsFor(name)*work.protein))
    // Rerank compatible recipes after a workout. Explicit ingredient priorities stay first.
    if(book && !book.personal && work.actual && (work.strength||work.aerobic)){
      const scored=book.choices.map((recipe,i)=>{
        const {items}=book.breakfast(i,size)
        const macros=nutrients(items)
        const recovery=(work.strength?macros.protein:0)+(work.aerobic?macros.carbs/4:0)
        return {recipe,score:recipe.score*4+recovery}
      })
      book.choices.splice(0,book.choices.length,...scored.sort((a,b)=>b.score-a.score).map(x=>x.recipe))
    }
    const baseBreakfast=offset+(book?.personal&&book.choices.length===7?3:1)*swaps
    function assemble(shift=0,replacePlanned=false){
      const rotation=offset+swaps+shift
      const rotationPlan=rotationEngine.create({goal,pools,foods,byId,usable,offset,swaps:swaps+shift,trainingIndex})
      const {pick}=rotationPlan
      const dishes=[]
      function add(label,name,items){
        const weights=items.map(([food,g])=>[food,Math.round(g*size)])
        dishes.push({label,name,items:weights,baseSize:size,...nutrients(weights)})
      }
      const breakfast=pick('breakfast','Breakfast')||pick('grain','Breakfast')||pick('protein','Breakfast')
      const fruit=pick('fruit','Breakfast')
      const side=pick('side','Breakfast')
      const snack=rotationPlan.snack('side')
      const sideGrams=name=>foods[name].category===1?180:name==='Avocado'?90:30
      const morningItems=[]
      if(breakfast)morningItems.push([breakfast,breakfast==='Dry oats'?75:
        byId.get(foods[breakfast].fdc).tags.includes('protein')?gramsFor(breakfast):grainGrams(breakfast,225)])
      if(fruit)morningItems.push([fruit,150])
      if(side)morningItems.push([side,sideGrams(side)])
      // Skip tomorrow's default when swapping a full week of breakfast choices.
      const breakfastIndex=baseBreakfast+shift
      const south=book?.breakfast(breakfastIndex,size)
      if(south){
        add('Breakfast',south.name,south.items)
        Object.assign(dishes[0],{steps:south.steps,portion:south.portion,template:south.template})
      }else add('Breakfast',nameFor(morningItems),morningItems)
      for(let i=0;i<2;i++){
        const slot=i?'Dinner':'Lunch'
        const {protein:main,grain,veg,fat,accompaniments,grainWeight,keepSeparate,keepProtein}=rotationPlan.main(slot,dishes[1]?.items[0]?.[0])
        const parts=[]
        if(main)parts.push([main,portionFor(main)])
        if(grain)parts.push([grain,grainGrams(grain,work.grain)])
        if(veg)parts.push([veg,180])
        if(book && main){
          if(veg!=='Tomato' && book.usable('Tomato'))parts.push(['Tomato',80])
          const seasoning=[[170000,35],[170923,1],[172231,1],[169231,4]]
          for(const pair of [[169230,4],[170497,2],[170922,1],[171324,1],[170931,1],[171319,1]]){
            const label=book.label(pair[0])
            if(familiarFoods.has(label)||goal.prefer?.includes(label))seasoning.push(pair)
          }
          for(const [id,g] of seasoning){
            if(book.usable(id))parts.push([book.label(id),g])
          }
        }
        if(fat && parts.length)parts.push([fat,foods[fat].category===4?15:85])
        // If a strict list lacks cooking oil, allow a measured topping from
        // explicitly selected nuts/seeds. It is part of the recipe and swap.
        const topping=estimate&&goal.indianOnly&&goal.onlyAvailable&&!fat&&main&&budget.fat>0?
          pools.side.find(e=>e.requested&&foods[e.label].category===12&&foods[e.label].fat>=40&&
            !parts.some(([k])=>k===e.label)&&!goal.mealPrefs?.[slot]?.some(p=>p.rare&&p.items.some(([k])=>k===e.label)))?.label:null
        if(topping)parts.push([topping,12])
        for(const key of accompaniments)parts.push([key,foods[key].fdc===171284?120:100])
        add(slot,nameFor(parts),parts)
        const dish=dishes.at(-1)
        if(topping)dish.topping=topping
        dish.preparation=rotation
        if(main)dish.baseProtein=work.protein
        if(grain&&!grainWeight){
          dish.staple=grain
          dish.baseGrain=work.grain
        }
        if(grainWeight){
          dish.items.find(([key])=>key===grain)[1]=grainWeight
          dish.fixedGrain=grain
          Object.assign(dish,nutrients(dish.items))
        }
        if(accompaniments.length)dish.accompaniments=accompaniments
        if(keepSeparate)dish.keepSeparate=true
        if(keepProtein)dish.keepProtein=true
      }
      const second=rotationPlan.snack('fruit')
      const extras=[]
      if(second)extras.push([second,150])
      if(snack)extras.push([snack,sideGrams(snack)])
      if(intake.some(item=>item.snack))add('Snack','Replaced by logged food',[])
      else if(planned.length&&!replacePlanned)dishes.push({label:'Snack',name:'Your planned snack',items:planned,...nutrients(planned)})
      else add('Snack',nameFor(extras),extras)
      if(session)for(const slot of rotationEngine.trainingSlots){
        if(!taken.has(slot)&&goal.mealPrefs?.[slot]?.length){
          const extra=rotationPlan.workout(slot,nutrients,optionSlot===slot?shift:0)
          if(extra)dishes.push(extra)
        }
      }
      return {dishes,breakfast,south,pick}
    }
    const {dishes,breakfast,south,pick}=assemble()
    const saved=goal.mealChoices?.[date]||{}
    for(const [i,dish] of dishes.entries()){
      const choice=saved[dish.label]
      if(!choice||dish.name==='Your planned snack'||!dish.items.length)continue
      if(choice.label!==dish.label||!choice.items?.length||!choice.items.every(([name,g])=>usable(name)&&g>0&&Number.isFinite(g)))continue
      const restored=copyBase(choice)
      if(restored.baseSize&&restored.baseSize!==size){
        for(const pair of restored.items){
          if(pair[0]!==restored.fixedGrain)pair[1]=Math.max(1,Math.round(pair[1]*size/restored.baseSize))
        }
        if(restored.template)restored.portion=recipes.scalePortion(restored.template,size)
        restored.baseSize=size
      }
      // A completed workout can replace a lighter scheduled one after a swap.
      if(restored.baseProtein&&restored.baseProtein!==work.protein){
        restored.items[0][1]=Math.round(portionFor(restored.items[0][0])*size)
        restored.baseProtein=work.protein
      }
      if(restored.staple&&restored.baseGrain!==work.grain){
        const grain=restored.items.find(([key])=>key===restored.staple)
        grain[1]=Math.round(grainGrams(restored.staple,work.grain)*size)
        restored.baseGrain=work.grain
      }
      dishes[i]={...restored,...nutrients(restored.items)}
    }
    for(const dish of dishes)if(taken.has(dish.label))dish.items=[]
    if(eaten.length)dishes.push({label:'Already eaten',name:'Logged foods',items:logged,...actual})
    const missing=roles.filter(role=>!pools[role].length && !(role==='breakfast'&&(breakfast||south)))
    const labels={protein:'protein (dal or chana)',grain:'staples (rice or roti)',vegetable:'vegetables',fruit:'fruit',breakfast:'breakfast foods',side:'sides (curd or nuts)',fat:goal.indianOnly?'groundnut or sesame oil':'cooking oil or avocado'}
    const gaps=missing.length?'Missing groups — '+missing.map(k=>labels[k]).join(', ')+'. ':''

    const strengthGoal=work.strength||goal.areas.some(a=>resistanceAreas.includes(a))
    const showProtein=Boolean(!estimate && goal.weight && goal.adult && strengthGoal && pools.protein.length)
    const [low,high]=references.protein.values.gramsPerKgPerDay.map(g=>Math.round(g*goal.weight))
    // Rotate through compatible proteins before fitting portions. A small pantry
    // keeps both meal choices. A larger one offers an additional alternative.
    const rotatedProtein=pools.protein.length?Array.from({length:Math.min(3,pools.protein.length)},(_,i)=>
      pick('protein','Lunch',i)).filter(Boolean):[]
    if(showProtein && !dishes.some(d=>d.keepProtein) && (!taken.has('Lunch')||!taken.has('Dinner'))){
      // Rank only compatible portions. Never inflate portions indefinitely to reach a reference.
      const shortlist=new Set([dishes[1].items[0]?.[0],dishes[2].items[0]?.[0],...(offset||swaps?rotatedProtein:pools.protein.filter(r=>!pools.protein[0].requested||r.requested).slice(0,18).map(r=>r.label))])
      const choices=[...shortlist].filter(Boolean).flatMap(name=>{
        const grams=Math.round(portionFor(name)*size)
        return [[name,grams],[name,Math.min(name==='Boiled egg'?150:250,Math.round(grams*1.3))]]
      })
      const [morning,lunch,dinner,evening]=dishes
      const fixed=[...morning.items,...evening.items,...lunch.items.slice(1),...dinner.items.slice(1),...dishes.slice(4).filter(d=>d.label!=='Already eaten').flatMap(d=>d.items)]
      const baseProtein=actual.protein+nutrients(fixed).protein
      let best=Infinity
      let selected
      const available=dish=>dish.items.length?choices:[[null,0]]
      for(const a of available(lunch))for(const b of available(dinner)){
        if(shortlist.size>1 && a[0] && a[0]===b[0])continue
        const amount=baseProtein+nutrients([a,b].filter(([name])=>name)).protein
        const gap=Math.max(0,low-amount,amount-high)
        const score=Number(!offset && pools.protein[0].pin && ![a[0],b[0]].includes(pools.protein[0].label))*10000+gap*10+Number(a[0]===b[0])*3+Number(a[0]!==lunch.items[0]?.[0])+Number(b[0]!==dinner.items[0]?.[0])+(a[1]+b[1])/1000
        if(score<best){
          selected=[a,b]
          best=score
        }
      }
      for(const [i,dish] of [lunch,dinner].entries()){
        if(!dish.items.length)continue
        dish.items[0]=selected[i]
        dish.name=nameFor(dish.items)
        Object.assign(dish,nutrients(dish.items))
      }
    }
    // Recipes and portions have separate lifetimes. Always fit from base grams,
    // so repeated swaps or reloads cannot compound previous serving multipliers.
    function fitMenu(rows){
      const template=rows[0].template
      if(estimate)targets.fit({dishes:rows,actual,target:estimate.target,foods,nutrients,pools,rotatedProtein,gramsFor:portionFor,size,
        breakfast:template?factor=>({portion:recipes.scalePortion(template,factor)}):null})
      if(book)for(const dish of rows)if(dish.items.length)book.prepare(dish,dish.preparation??0)
    }
    const bases=optionSlot?dishes.map(copyBase):null
    fitMenu(dishes)
    if(optionSlot){
      // A first, automatic fit can choose a different protein. Preserve the
      // food the user actually saw, while still allowing its portion to move.
      for(const [i,base] of bases.entries()){
        if(!['Lunch','Dinner'].includes(base.label)||!base.items.length)continue
        const chosen=dishes[i].items[0][0]
        if(chosen!==base.items[0][0])base.items[0]=[chosen,Math.round(portionFor(chosen)*size)]
      }
      return alternatives({slot:optionSlot,bases,dishes,assemble,fitMenu,eaten,estimate,preferences:goal.mealPrefs?.[optionSlot]})
    }
    for(let i=3;i>=0;i--)if(!dishes[i].items.length)dishes.splice(i,1)
    if(!dishes.length)return {estimate,budget,actual,eaten,work,meals:[],dishes:[],refs:['food'],note:goal.onlyAvailable?'No usable foods selected. In Food settings, add foods under Foods I can buy or switch off “Use only foods I select”. Check Foods to avoid for conflicts.':'No meal ingredients available. In Food settings, check Foods to avoid and select foods you can buy.'}
    const items=dishes.flatMap(d=>d.items)
    const remaining=dishes.filter(d=>d.label!=='Already eaten')
    const total=sumMeals([...remaining,...eaten])
    const produce=items.reduce((sum,[name,g])=>sum+(byId.get(foods[name].fdc).tags.some(t=>['fruit','vegetable'].includes(t))?g:0),0)
    const refs=guidance.meal(goal,aerobic,strengthGoal)
    let note=work.description+'. '
    if(work.strength)note+='Resistance training increases the suggested protein portions. '
    if(work.grain>180)note+='Staple portions reflect workout type, duration and effort. '
    if(book&&!south)note+='For a South Indian breakfast, select dry rava, or dry white rice and dry urad dal. '
    if(missing.length)note+='Partial menu. '+gaps+'Adjust Food settings to add choices. Totals cover listed foods only. '
    if(pools.grain.length && pools.protein.length)note+=extended?'Larger grain servings reflect the longer session.':aerobic?'The bowls include extra carbohydrate for aerobic work.':'Spread protein foods across meals.'
    if(refs.includes('quickRecovery'))note+=' When sessions are close together, include carbohydrate in recovery meals.'
    if(extended && session.minutes<=references.fuel.values.minutes[1]) refs.push('fuel')
    if(showProtein){
      note+=' For healthy adults training for muscle, the sports nutrition reference at your weight is '+low+'–'+high+' g protein/day. Your day including suggested meals supplies about '+total.protein+' g.'
      if(total.protein<low)note+=' This leaves a gap of '+Number((low-total.protein).toFixed(1))+' g below the reference with these ingredients.'
      if(total.protein>high)note+=' This example exceeds the reference range.'
      refs.push('protein','plateau')
    }
    let limitation=''
    if(estimate&&goal.onlyAvailable&&remaining.length){
      const gap=targets.difference(estimate.target,total)
      const short=targets.keys.filter(k=>gap[k]>estimate.target[k]*.10)
      if(short.length){
        const lacksOil=short.includes('fat')&&!pools.fat.length
        limitation='Selected foods and portion limits leave '+short.map(k=>gap[k]+(k==='kcal'?' kcal':' g '+k)).join(' and ')+' unfilled.'+
          (lacksOil?' No eligible cooking oil is selected.':'')+' Review Food settings if you want more options.'
      }
    }
    const micros={}
    for(const key of ['fiber','calcium','iron','potassium','sodium','b12']){
      if(!eaten.some(r=>r.manual)&&items.every(([name])=>foods[name][key]!=null)){
        micros[key]=Math.round(items.reduce((sum,[name,g])=>sum+foods[name][key]*g/100,0)*10)/10
      }
    }
    if(intake.some(item=>item.planned) && (!planned.length||intake.some(item=>item.snack)))note+=' A custom snack is hidden by your dietary settings or a logged replacement.'
    if(eaten.length)note+=' Logged meals replace suggestions. Portions are examples.'
    const limited=goal.onlyAvailable&&(book.choices.length<3||pools.protein.length<2&&pools.grain.length<2||pools.vegetable.length<2||pools.side.length*pools.fruit.length<3)
    return {limited,limitation,estimate,budget,work,eaten,actual,remaining,proteinRange:showProtein?[low,high]:null,meals:remaining.map(d=>d.name),dishes,note,total,produce,refs,micros}
  }
  return {foods,habits,activity,diary,sumMeals,slots,logSlots,restorePreferences,recipeBook,india,display,day,applyMealOption,nutrients,byId,index,indianIndex,isIndian,allowed,candidates,roles}
})()
if(typeof module!=='undefined') module.exports=Nutrition
