// Weights are per serving. Each recipe uses the preparation state of the linked food.
const IndianRecipes=(()=>{
  const pantry=[
    [169756,'White rice · dry for batter'],[174259,'Urad dal · dry black gram'],
    [168933,'Rava / sooji · dry semolina'],[174256,'Whole green moong · dry'],
    [170169,'Fresh coconut'],[170000,'Onion'],[169231,'Ginger'],[170923,'Jeera / cumin'],
    [172231,'Haldi / turmeric'],[167747,'Lemon juice'],[169997,'Coriander leaves']
  ]
  const rice='Cooked white rice',moong='Cooked mung beans'
  const batter=[[169756,60],[174259,20]]
  const batterPrep='Use fermented rice–urad batter. The dry weights below are one serving’s share. For a batch, soak rice and urad separately, grind with water, combine and ferment until risen and airy.'
  const breakfasts=[
    ['Idli',batter,'3 medium idlis',[batterPrep,'Divide the thick batter among steamed idli moulds. Steam for 10–12 minutes until a skewer comes out clean. Rest briefly before unmoulding.']],
    ['Ven pongal',[[rice,180],[moong,120]],'2 katoris',[ 'Simmer the cooked white rice and moong together with a splash of water.','Mash lightly and stir until soft and creamy. Fold in the tempering if listed.']],
    ['Plain dosa',batter,'2 medium dosas',[batterPrep,'Thin the batter with water to pouring consistency. Spread in spirals on a hot nonstick tawa. Cook until crisp and fully set, then fold.']],
    ['Rava upma',[[168933,75]],'1½ katoris',['Dry-roast the rava over low heat until fragrant and set aside.','Bring about 2½ volumes of water per volume of rava to a simmer. Sprinkle in the rava while stirring. Cover and cook until tender and fluffy.']],
    ['Pesarattu',[[174256,85]],'2 medium pesarattu',['Soak the dry whole green moong until soft, drain and grind with fresh water to a smooth batter.','Spread thinly on a hot nonstick tawa. Cook both sides until golden and fully cooked.']],
    ['Onion uttapam',[...batter,[170000,45]],'2 small uttapams',[batterPrep,'Pour thick circles on a hot nonstick tawa. Press chopped onion into the tops. Cover until set, flip and cook through.']],
    ['Thayir sadam',[[rice,180],[171284,150]],'2 katoris',['Lightly mash freshly cooked white rice. Let the steam dissipate.','Fold in plain curd and serve promptly.']],
    ['Lemon rice',[[rice,200],[167747,15]],'1½ katoris',['Fluff the cooked white rice and separate the grains.','Toss with the tempering if listed. Remove from heat and fold in lemon juice.']],
    ['Oats upma',[['Dry oats',65]],'1½ katoris',['Dry-toast the oats until fragrant.','Add hot water a little at a time. Cook until tender, then fluff with a fork.']],
    ['Millet pongal',[['Cooked millet',180],[moong,120]],'2 katoris',['Simmer cooked millet and moong with enough water to loosen.','Mash gently and stir until the grains form a soft porridge.']]
  ]
  const simple=['Idli','Plain dosa','Pesarattu','Onion uttapam']
  function create({foods,byId,allowed,blocked,goal,display,pools,counts}){
    const label=key=>typeof key==='number'?byId.get(key).label:key
    const preferred=new Set(goal.prefer)
    const usable=key=>{
      const name=label(key)
      return (!goal.onlyAvailable||preferred.has(name)) && allowed(byId.get(foods[name].fdc),goal,blocked)
    }
    const oil=pools.fat.find(x=>foods[x.label].category===4)?.label
    const options=breakfasts.slice()
    if(goal.indianOnly||goal.cuisine==='north'||goal.regularFoods?.length){
      options.push(['Besan chilla',[[174288,75],[170000,30]],'2 chillas',['Whisk gram flour with water into a smooth batter. Fold in finely chopped onion.','Spread thin rounds on a hot nonstick pan. Cook on both sides until set and browned.']],
        ['Paneer roti roll',[[171844,80],['Paneer',70]],'2 rolls',['Warm the rotis. Crumble and heat the paneer in a nonstick pan.','Divide the hot paneer between the rotis and roll tightly.']])
    }
    if(goal.cuisine==='north'){
      options.push(
        ['Aloo paratha',[[168893,65],[170440,100]],'2 parathas',['Knead the atta with water, rest briefly and divide in two. Mash the boiled potato and split between flattened dough rounds.','Seal the edges, roll gently and cook both sides on a hot tawa until browned and cooked through.']],
        ['Chana roti roll',[[171844,80],['Cooked chickpeas',100],['Cucumber',50]],'2 rolls',['Warm the cooked chana and mash lightly. Thinly slice the cucumber.','Warm the rotis, fill with the chana and cucumber and roll tightly.']],
        ['Moong chilla',[[174256,80],[170000,30]],'2 chillas',['Soak green moong until soft. Drain, blend with a little water and stir in minced onion.','Spread two thin rounds on a hot nonstick pan and cook both sides until fully set.']],
        ['Dahi with banana and oats',[['Dry oats',50],[171284,150],['Banana',100]],'2 katoris',['Cook the oats with water until soft and let cool.','Fold in the curd and top with sliced banana.']])
    }
    const favourites=goal.mealPrefs?.Breakfast?.map(item=>item.name)||[]
    const specials=[
      ['poha','Poha',[[-2,60]],'1½ katoris',['Rinse the dry poha briefly and drain until soft.','Fold the flakes into the pan with a splash of water. Cover and steam until hot and fluffy.']],
      ['potato sandwich','Potato sandwich',[[172688,60],[170440,90]],'1 sandwich',['Mash the boiled potato. Spread between the bread slices.','Toast both sides in a dry pan until golden and hot through.']],
      ['avocado toast','Avocado toast',[[172688,60],['Avocado',90]],'2 slices',['Toast the bread. Mash the weighed avocado flesh and spread it over the toast.']],
      ['oats','Oat porridge',[['Dry oats',65]],'1½ katoris',['Simmer the oats in water until soft. Stir to thicken.']],
      ['egg','Boiled eggs on toast',[['Boiled egg',100],[172688,60]],'2 slices',['Toast the bread. Slice the peeled cooked eggs and arrange them on top.']],
      ['omelette','Omelette with toast',[[172185,100],[172688,60]],'1 omelette + 2 slices',['Serve the cooked omelette with warm toast.']],
      ['paratha','Plain paratha',[[168893,80],[171314,10]],'2 parathas',['Knead the flour with water, rest and divide into two. Roll out and fold with the measured ghee. Roll again and cook thoroughly on both sides on a hot tawa.']]
    ]
    for(const [key,...option] of specials){
      if((goal.indianOnly&&['poha','paratha'].includes(key))||favourites.includes(key)||goal.regularDishes?.includes(key)||preferred.has(label(option[1][0][0])))options.push(option)
    }
    const choices=options.filter(([,parts])=>parts.every(([key])=>usable(key))).map(([name,parts,yieldText,steps])=>{
      const score=(goal.cuisine==='north'&&/roll|chilla|paratha|Dahi/.test(name)?14:0)+
        (goal.regularDishes||[]).filter(d=>name.toLowerCase().includes(d)).length*16+
        parts.reduce((sum,[key])=>sum+Math.min(6,counts.get(label(key))||0),0)+parts.filter(([key])=>preferred.has(label(key))).length*10+
        Number(goal.aiBreakfast===name)*3+Number(parts.some(([key])=>goal.aiFoods?.includes(foods[label(key)].fdc)))
      const alias={'Plain dosa':'dosa','Rava upma':'upma','Ven pongal':'pongal','Onion uttapam':'uttapam','Thayir sadam':'curd rice'}
      const canonical=alias[name]||specials.find(row=>row[1]===name)?.[0]||name.toLowerCase()
      const priority=favourites.indexOf(canonical)
      return {name,parts,yieldText,steps,score,priority}
    }).sort((a,b)=>b.score-a.score)
    // With a short list, vary the preparation as well as the staple.
    if(goal.onlyAvailable && choices.length<3 && usable(rice)){
      choices.push({name:'Rice kanji',parts:[[rice,180]],yieldText:'2 katoris',score:0,
        steps:['Cover the cooked white rice with water. Simmer until the grains break down.','Mash lightly, thinning with hot water to a pourable consistency.']})
      const pulse=['Cooked lentils','Cooked mung beans','Cooked pigeon peas'].find(usable)
      if(pulse){
        choices.push({name:'Rice and dal pancakes',parts:[[rice,120],[pulse,100]],yieldText:'2 pancakes',score:0,
          steps:['Blend the cooked rice and cooked dal with just enough water for a thick batter.','Spread small rounds on a hot nonstick pan. Cook until the edges set, turn gently and brown the second side.']})
        choices.push({name:'Steamed dal rice dumplings',parts:[[rice,140],[pulse,80]],yieldText:'4 dumplings',score:0,
          steps:['Drain the cooked dal well. Mash with the warm cooked rice until the mixture holds together.','Shape into small balls with damp hands and steam until hot throughout.']})
      }
    }
    // Keep familiar dishes in the rotation even after AI ranking. Fill a short
    // list with compatible alternatives, without repeating a single favourite daily.
    const usual=choices.filter(c=>c.priority>=0).sort((a,b)=>a.priority-b.priority)
    if(usual.length){
      const rest=choices.filter(c=>!usual.includes(c))
      const cycle=usual.slice()
      while(cycle.length<7&&rest.length)cycle.push(rest.shift())
      choices.splice(0,choices.length,...cycle)
    }
    function breakfast(index,size){
      if(!choices.length)return null
      const recipe=choices[((index%choices.length)+choices.length)%choices.length]
      const items=recipe.parts.map(([key,g])=>[label(key),g])
      const steps=[...recipe.steps]
      let name=recipe.name
      let portion=recipe.yieldText
      const add=(id,g)=>items.push([label(id),g])
      if(simple.includes(name)){
        if(oil && name!=='Idli'){
          add(oil,5)
          steps.splice(1,0,'Use the measured oil to lightly grease the tawa between batches.')
        }
        const affinity=id=>Number(preferred.has(label(id)))*100+(counts.get(label(id))||0)
        const chutney=[170169,173806].filter(usable).sort((a,b)=>affinity(b)-affinity(a))[0]
        if(chutney){
          const ingredient=chutney===170169?'coconut':'roasted peanut'
          name+=' with '+ingredient+' chutney'
          add(chutney,chutney===170169?30:20)
          portion+=' + 2 tbsp chutney'
          steps.push('Grind the '+ingredient+' with a little water into a thick chutney. Serve alongside.')
        }
      }else if(!specials.some(row=>row[1]===name&&name!=='Poha')){
        if(name==='Poha'&&usable(170000)){
          add(170000,25)
          steps.splice(1,0,'Finely chop the onion and soften in a pan with a little water.')
        }
        const seasoning=[[170923,1],[169231,4]].filter(([id])=>usable(id))
        if(name!=='Dahi with banana and oats' && (oil || seasoning.length)){
          if(oil)add(oil,5)
          seasoning.forEach(([id,g])=>add(id,g))
          const aromatics=seasoning.map(([id])=>display(label(id))).join(' and ')
          steps.unshift(aromatics?'Toast '+aromatics+(oil?' in the measured oil':' in a dry pan')+' until fragrant. Reserve to stir into the dish.':'Warm the measured oil and fold it into the finished dish.')
        }
        if(name.includes('upma') && usable('Carrot')){
          add('Carrot',60)
          name='Carrot '+name.toLowerCase()
          steps.splice(steps.length-1,0,'Finely dice the carrot and simmer in the cooking water until tender.')
        }
        if(name==='Lemon rice' && usable(173806)){
          add(173806,20)
          steps.push('Scatter crushed roasted peanuts on top.')
        }
      }
      const template=portion
      portion=scalePortion(template,size)
      return {name,items,steps,portion,template}
    }
    const amount=(g,unit)=>Number((g/unit).toFixed(1))
    function measure([key,g]){
      const id=foods[key].fdc
      const tags=byId.get(id).tags
      if(id===171844)return g===40?'1 roti':amount(g,40)+' rotis'
      if(foods[key].category===4)return amount(g,5)+' tsp oil'
      if(key==='Boiled egg')return amount(g,50)+' eggs'
      if(key==='Paneer')return g+' g paneer'
      if(key==='Roasted chicken')return g+' g chicken'
      if(tags.includes('grain')||tags.includes('protein')||id===171284||tags.includes('vegetable')){
        const count=amount(g,tags.includes('vegetable')?100:150)
        return count+(count===1?' katori ':' katoris ')+display(key)
      }
      return g+' g '+display(key)
    }
    function prepare(dish,rotation=0){
      if(dish.steps||!dish.items.length||dish.label==='Already eaten'||dish.name==='Your planned snack')return
      const pick=role=>dish.items.find(([key])=>byId.get(foods[key].fdc).tags.includes(role))?.[0]
      const protein=pick('protein'),grain=pick('grain'),veg=pick('vegetable')
      const steps=[]
      dish.portion=dish.items.filter(([key])=>!pantry.some(([id])=>id===foods[key].fdc)||foods[key].fdc===170169).map(([key,g])=>key===rice&&dish.fixedGrain===key&&g===100?'Light rice · 100 g (⅔ katori)':measure([key,g])).join(' · ')
      if(dish.label==='Snack'||dish.label==='Breakfast' && !grain&&!protein){
        const fruit=pick('fruit'),side=pick('side')
        if(fruit||side){
          dish.name=fruit && side?display(fruit)+' with '+display(side):display(fruit||side)
          steps.push(fruit?'Wash and cut the fruit, discarding any inedible peel or seeds. Serve the weighed edible portion.':'Measure the listed serving.')
          if(fruit&&side)steps.push('Add the measured side just before serving.')
        }
      }else{
        const seasonings=dish.items.filter(([key])=>[170000,170923,172231,169231,169230,170497,170922,171324,170931,171319].includes(foods[key].fdc))
        const oil=dish.items.some(([key])=>foods[key].category===4)
        const rotis=grain && foods[grain].fdc===171844
        const curry={'Paneer':'Paneer masala','Cooked kidney beans':'Rajma curry','Cooked chickpeas':'Chana masala','Cooked lentils':'Masoor dal',
          'Cooked mung beans':'Moong dal','Cooked pigeon peas':'Toor dal','Cooked black-eyed peas':'Lobia curry',
          'Boiled egg':'Anda curry','Roasted chicken':'Chicken masala',
          [label(175304)]:'Mutton curry',[label(175177)]:'Fish curry'}
        const tomato=dish.items.some(([key])=>key==='Tomato')
        const palak=veg==='Spinach' && /dal$/.test(curry[protein])
        const riceDal=protein && grain===rice && /dal$/.test(curry[protein])
        const combine=riceDal && !dish.keepSeparate && (rotation%2===0)===(dish.label==='Dinner')
        dish.name=combine?curry[protein]+' khichdi':[protein && (curry[protein]||display(protein)),grain&&display(grain)].filter(Boolean).join(' with ')
        if(palak&&!combine)dish.name='Dal palak'+(grain?' with '+display(grain):'')
        if(veg && !palak && !(protein && veg==='Tomato'))dish.name+=(dish.name?' + ':'')+display(veg)+(veg==='Cucumber'?' salad':' sabzi')
        if(seasonings.length)steps.push('Finely chop any onion, ginger, garlic or green chilli. Soften '+seasonings.map(([key])=>display(key)).join(', ')+(oil?' in the measured oil':' with a splash of water')+' over medium heat until fragrant.')
        else if(oil)steps.push('Warm the measured oil in a pan over medium heat.')
        if(tomato)steps.push('Dice the tomato and cook down until pulpy. Press with a spoon to form the base of the sauce.')
        if(palak)steps.push('Rinse and chop the spinach. Stir it into the pan and cook until wilted.')
        if(veg && !palak && veg!=='Tomato')steps.push(veg==='Cucumber'?'Slice the cucumber and set aside for a fresh side salad.':veg==='Cooked peas'?'Warm the cooked peas with a spoonful of water. Set aside as a side dish.':'Cut the '+display(veg)+' into bite-size pieces. Cook with a splash of water until tender, or just warm through if already cooked. Set aside.')
        if(protein){
          if(combine)steps.push('Stir in the cooked dal and white rice. Add water to loosen, simmer until soft and mash gently.')
          else if(['Cooked chickpeas','Cooked kidney beans','Cooked black-eyed peas'].includes(protein))steps.push('Add the fully cooked '+display(protein)+' with a splash of water. Crush a few beans against the pan and simmer until the gravy coats the rest.')
          else if(protein==='Boiled egg')steps.push('Halve the peeled boiled eggs. Nestle them in the sauce, add a splash of water and simmer until hot.')
          else if(protein===label(175304)||protein===label(175177))steps.push('Fold in the cooked '+(protein===label(175304)?'goat':'boneless fish')+' and heat through gently with a splash of water.')
          else if(protein==='Roasted chicken')steps.push('Shred the roast chicken and toss it through the pan with a splash of water. Heat thoroughly.')
          else steps.push('Stir in the prepared '+display(protein)+' with a little water. Simmer until hot and thickened.')
        }
        if(grain&&!combine)steps.push(rotis?'Warm the prepared rotis on a dry tawa and serve alongside.':'Serve the weighed portion of '+display(grain)+' warm.')
        if(!steps.length)steps.push('Serve the listed ingredients in the measured amounts.')
      }
      if(dish.topping){
        dish.name+=' + '+display(dish.topping)
        steps.push('Serve the measured '+display(dish.topping)+' alongside or crush and sprinkle on top.')
      }
      if(dish.accompaniments?.length){
        for(const key of dish.accompaniments){
          const curd=foods[key].fdc===171284
          dish.name+=' + '+(curd?'dahi':display(key))
          steps.push(curd?'Serve the measured plain curd alongside.':'Warm the cooked '+display(key)+' with a splash of water and serve alongside.')
        }
      }
      dish.steps=steps
    }
    return {choices,breakfast,prepare,usable,label,personal:usual.length>0}
  }
  function scalePortion(portion,size){
    return portion.replace(/(\d+½?)/g,n=>String(Number(((parseInt(n)+(n.endsWith('½')?0.5:0))*size).toFixed(1))))
  }
  return {pantry,create,scalePortion}
})()
if(typeof module!=='undefined')module.exports=IndianRecipes
