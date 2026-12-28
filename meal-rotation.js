// Deterministic choices, indexed by calendar day (or by training day for workout food).
const MealRotation=(()=>{
  const mod=(i,n)=>((i%n)+n)%n
  const at=(list,i)=>list.length?list[mod(i,list.length)]:undefined
  const trainingSlots=['Pre-workout','Post-workout']
  function create({goal,pools,foods,byId,usable,offset,swaps,trainingIndex}){
    const prefs=goal.mealPrefs||{}
    const parts=slot=>prefs[slot]||[]
    const roleOf=(name,role)=>byId.get(foods[name].fdc).tags.includes(role)
    const names=(slot,role)=>[...new Set(parts(slot).filter(p=>role!=='vegetable'||p.items.length===1).flatMap(p=>p.items.map(([key])=>key)).filter(k=>usable(k)&&roleOf(k,role)))]
    const turn=offset+swaps
    const rare=new Set(Object.values(prefs).flat().filter(p=>p.rare).flatMap(p=>p.items.map(([key])=>key)))
    const isRareDay=mod(offset,14)===12
    const reserved=new Set(trainingSlots.flatMap(slot=>parts(slot).flatMap(p=>p.items.map(([key])=>key))))
    const slotFoods=new Set(Object.values(prefs).flat().flatMap(p=>p.items.map(([key])=>key)))
    // Keep occasional foods out of the ordinary rotation and macro alternatives.
    const eligible=key=>!rare.has(key)||isRareDay
    const available=role=>pools[role].filter(e=>eligible(e.label))
    function pick(role,slot,step=0){
      const primary=names(slot,role).filter(eligible)
      const pool=available(role)
      const compatible=pool.filter(e=>!reserved.has(e.label)||e.requested||primary.includes(e.label))
      const whole=compatible.length?compatible:pool
      const preferred=whole.filter(e=>primary.includes(e.label))
      const rest=whole.filter(e=>!primary.includes(e.label))
      const start=slot==='Dinner'||slot==='Snack'?1:0
      const ordered=[...preferred,...rest]
      if(!ordered.length)return null
      const shift=preferred.length?0:start
      const stride=ordered.length%2===1 && !preferred.length && role!=='breakfast'?2:1
      const i=offset*stride+swaps+shift+step
      return at(ordered,i).label
    }
    function main(slot,other){
      const usual=parts(slot)
      const daily=usual.filter(p=>p.daily).flatMap(p=>p.items.map(([key])=>key)).filter(key=>usable(key)&&eligible(key))
      const proteinNames=names(slot,'protein').filter(eligible)
      const stapleNames=names(slot,'grain').filter(eligible)
      const dailyProtein=daily.find(key=>roleOf(key,'protein'))
      const dailyGrain=daily.find(key=>roleOf(key,'grain'))
      const dinner=slot==='Dinner'
      const grain=dailyGrain||at(stapleNames,turn)||pick('grain',slot)
      const measured=usual.find(p=>p.measured&&p.items.length===1&&p.items[0][0]===grain)
      let protein
      if(dailyProtein){
        const additions=proteinNames.filter(k=>!daily.includes(k)&&!rare.has(k))
        const occasional=proteinNames.filter(k=>rare.has(k))
        const vegetables=usual.some(p=>p.name==='vegetables')
        const options=vegetables?[null,...additions]:additions
        protein=at(occasional,Math.floor(offset/14))||at(options,turn)||dailyProtein
      }else if(proteinNames.length){
        protein=at(proteinNames,turn)
      }else{
        // Meat named at lunch should not replace a light vegetarian dinner.
        const choices=available('protein').filter(e=>!slotFoods.has(e.label)||e.requested)
        const vegetarian=choices.filter(e=>byId.get(e.fdc).diet!=='mixed')
        const preferred=usual.length&&vegetarian.length?vegetarian:choices
        protein=usual.length&&preferred.length?at(preferred,turn)?.label:pick('protein',slot)
        if(protein===other&&available('protein').length>1){
          protein=preferred.find(e=>e.label!==other)?.label||available('protein').find(e=>e.label!==other)?.label
        }
      }
      const sideKeys=[...new Set([...daily,...names(slot,'side').filter(key=>foods[key].fdc===171284)])]
      const accompaniments=sideKeys.filter(key=>key!==protein&&key!==grain&&
        (roleOf(key,'protein')||foods[key].fdc===171284))
      const vegetables=names(slot,'vegetable').filter(eligible)
      const multiple=available('vegetable').length>vegetables.length
      let veg=vegetables.length&&turn%2===0?at(vegetables,turn/2):pick('vegetable',slot)
      if(vegetables.length&&multiple&&turn%2!==0){
        veg=at(available('vegetable').filter(e=>!vegetables.includes(e.label)),Math.floor(turn/2)).label
      }
      const oil=available('fat').filter(e=>foods[e.label].category===4)
      const fat=goal.india&&oil.length?at(oil,turn+Number(dinner)).label:pick('fat',slot)
      return {protein,grain,veg,fat,accompaniments,grainWeight:measured?.grams,
        keepSeparate:!!dailyGrain,keepProtein:!!usual.length||rare.size>0}
    }
    function snack(role){
      const preferred=names('Snack',role).filter(eligible)
      const selected=available(role).filter(e=>!reserved.has(e.label)&&!rare.has(e.label))
      if(preferred.length){
        const alternatives=selected.filter(e=>!preferred.includes(e.label))
        if(preferred.length===1&&alternatives.length&&mod(turn,2)===1)return at(alternatives,Math.floor(turn/2)).label
        return at(preferred,turn)
      }
      return selected.length?at(selected,turn+1).label:pick(role,'Snack')
    }
    function workout(slot,nutrients,variation=0){
      const options=new Map()
      for(const part of parts(slot)){
        const {group,items}=part
        if(!options.has(group))options.set(group,[])
        if(!items.length||!items.every(([key,g])=>g>0&&usable(key)&&eligible(key)))continue
        // Only use recognizable ready-to-eat portions, never dry batter or raw meal ingredients.
        const ready=items.every(([key])=>{
          const id=foods[key].fdc
          return [173180,173181,172470,171265,171890,170174,172688,171284,168191,171705,172185].includes(id)||
            ['Boiled egg','Greek yogurt','Paneer','Dry oats','Roasted chicken','Firm tofu'].includes(key)||
            roleOf(key,'fruit')||roleOf(key,'side')
        })
        if(ready)options.get(group).push(part)
      }
      const recipes=[...options.values()].filter(list=>list.length)
      if(goal.indianOnly&&!recipes.length&&parts(slot).length){
        const choices=slot==='Pre-workout'?
          [['banana',173944,118],['date',168191,24],['roasted peanuts',173806,25]]:
          [['dahi',171284,150],['milk',171265,200],['roasted peanuts',173806,30]]
        for(const [name,id,grams] of choices){
          const key=byId.get(id).label
          if(usable(key)&&eligible(key))recipes.push([{name,grams,items:[[key,grams]]}])
        }
      }
      if(!recipes.length)return null
      let selected=at(recipes,trainingIndex+swaps)
      if(variation){
        // Offer the other saved combinations first. Keep portions intact and
        // only include a supplement when it was in this slot's regular diet.
        const combos=recipes.map((_,i)=>at(recipes,trainingIndex+swaps-variation+i))
        for(const recipe of recipes){
          if(recipe.length<2)continue
          const powder=recipe.find(p=>p.items.some(([key])=>[173180,173181].includes(foods[key].fdc)))
          if(powder&&recipe.length>2)combos.push([powder])
          for(let i=recipe.length-1;i>=0;i--){
            if(recipe[i]===powder)continue
            combos.push(recipe.filter((_,j)=>i!==j))
          }
        }
        const part=(name,id,grams)=>({name,grams,items:[[byId.get(id).label,grams]]})
        const banana=part('banana',173944,118),curd=part('dahi',171284,150)
        const bread=part('bread',172688,30),spread=part('peanut butter',172470,16)
        const dates=part('date',168191,24)
        for(const combo of [[curd,banana],[bread,spread],[banana,spread],[curd,dates],[banana],[dates]]){
          if(combo.every(p=>p.items.every(([key])=>usable(key)&&eligible(key))))combos.push(combo)
        }
        selected=at(combos,variation)
      }
      const items=selected.flatMap(p=>p.items.map(pair=>pair.slice()))
      const names=selected.map(p=>p.name==='date'?'dates':p.name==='protein shake'?'whey shake':p.name)
      const powder=items.find(([key])=>[173180,173181].includes(foods[key].fdc))
      const steps=[]
      if(powder)steps.push('Mix '+powder[1]+' g of '+(foods[powder[0]].fdc===173180?'whey':'soy')+' powder with '+(names.includes('milk')?'the measured milk':'water')+'. Check your label and adjust the grams or enter the macros if different.')
      if(names.includes('oats'))steps.push('Cook the oats with water until soft.')
      if(names.includes('bread')&&names.includes('peanut butter'))steps.push('Toast the bread and spread the measured peanut butter over it.')
      if(names.includes('dates'))steps.push('Remove date pits before weighing. '+(powder?'Blend the fruit into the shake or serve alongside.':'Serve the measured fruit.'))
      if(!steps.length)steps.push('Measure the listed portions and serve.')
      const name=names.join(' + ').replace(/^./,c=>c.toUpperCase())
      const portion=selected.map(p=>{
        const unit={bread:[30,'slice of bread','slices of bread'],banana:[118,'banana','bananas'],date:[24,'date','dates']}[p.name]
        if(unit&&p.grams%unit[0]===0){
          const amount=p.grams/unit[0]
          return amount+' '+unit[amount===1?1:2]+' ('+p.grams+' g)'
        }
        if(p.name==='peanut butter'&&p.grams%16===0)return p.grams/16+' tbsp peanut butter'
        return p.grams+' g '+p.name.replace('protein shake','whey powder')
      }).join(' · ')
      return {label:slot,name,items,steps,portion,...nutrients(items)}
    }
    return {main,workout,snack,pick}
  }
  return {create,trainingSlots}
})()
if(typeof module!=='undefined')module.exports=MealRotation
