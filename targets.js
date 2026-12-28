// Health Canada DRI energy equations for adults 19+, ordered by activity category.
// Coefficients: intercept, years, height in cm, mass in kg.
const Targets=(()=>{
  const coefficients={
    female:[[584.90,-7.01,5.72,11.71],[575.77,-7.01,6.60,12.14],[710.25,-7.01,6.54,12.34],[511.83,-7.01,9.07,12.56]],
    male:[[753.07,-10.83,6.50,14.10],[581.47,-10.83,8.30,14.94],[1004.82,-10.83,6.52,15.91],[-517.88,-10.83,15.61,19.11]]
  }
  const activities=['Inactive','Low active','Active','Very active']
  // Planning defaults, not part of the DRI equation. Energy factor, protein g/kg, fat share.
  const goals={
    maintain:['Maintain weight',1,1.4,0.30],
    gain:['Build muscle · gain gradually',1.05,1.6,0.30],
    loss:['Lose weight gradually',0.95,1.6,0.30],
    strength:['Improve strength · maintain weight',1,1.6,0.30],
    endurance:['Endurance · maintain weight',1,1.4,0.25]
  }
  const keys=['kcal','protein','carbs','fat']
  function estimate(p){
    if(!p||p.eligible!==true)return null
    const {sex,age,height,weight,activity,aim}=p
    if(!Object.hasOwn(coefficients,sex)||!Object.hasOwn(goals,aim)||
       !Number.isInteger(activity)||!activities[activity]||!Number.isInteger(age)||age<19||age>100||
       !Number.isFinite(height)||height<120||height>230||!Number.isFinite(weight)||weight<30||weight>300)return null
    const [base,y,h,w]=coefficients[sex][activity]
    const maintenance=Math.round(base+y*age+h*height+w*weight)
    const [title,factor,rate,fatShare]=goals[aim]
    const kcal=Math.round(maintenance*factor)
    const bmi=weight/(height/100)**2
    if(bmi<18.5||bmi>=45||kcal<1500||kcal>5500||(aim==='loss'&&bmi<20))return null
    const protein=Math.round(Math.min(kcal*0.25/4,Math.max(kcal*0.10/4,rate*weight)))
    const fat=Math.round(kcal*fatShare/9)
    const carbs=Math.round((kcal-4*protein-9*fat)/4)
    return {maintenance,title,target:{kcal,protein,carbs,fat}}
  }
  function difference(target,used){
    return Object.fromEntries(keys.map(k=>[k,Number((target[k]-used[k]).toFixed(1))]))
  }
  // Use the same relative energy and macro weights to rank complete previews.
  const weights={kcal:5,protein:2,carbs:1,fat:1}
  function fitError(amount,target,budget=target){
    return keys.reduce((sum,k)=>sum+weights[k]*((amount[k]-Math.max(0,budget[k]))/target[k])**2,0)
  }
  // Coordinate search over discrete serving choices. Logged food and planned snacks are fixed.
  function fit({dishes,actual,target,foods,nutrients,pools,rotatedProtein,gramsFor,size,breakfast}){
    const planned=dishes.filter(d=>d.label!=='Already eaten')
    const variables=[]
    const bases=planned.slice(1,3).map(d=>d.items[0]?.[0])
    for(const dish of planned){
      if(!dish.items.length||dish.name==='Your planned snack'||!['Breakfast','Lunch','Dinner','Snack'].includes(dish.label))continue
      const original=dish.items
      if(dish.label==='Breakfast'||dish.label==='Snack'){
        const options=[1,.7,.85,1.15,1.3].map(scale=>({
          items:original.map(([key,g])=>[key,Math.max(1,Math.round(g*scale))]),scale
        }))
        variables.push({dish,options,apply:o=>{dish.items=o.items;dish.scale=o.scale}})
        continue
      }
      original.forEach(([name,g],i)=>{
        if(name===dish.fixedGrain||dish.accompaniments?.includes(name))return
        if(name===dish.topping){
          const options=[5,10,15].map(grams=>({grams,scale:grams/12}))
          variables.push({dish,options,apply:o=>{dish.items[i]=[name,o.grams]}})
          return
        }
        const role=['protein','grain','fat'].find(r=>pools[r].some(x=>x.label===name))
        if(!role)return
        const options=[{name,g,scale:1}]
        const alternates=role==='protein'&&!dish.keepProtein&&!pools.protein.some(x=>x.requested)?
          rotatedProtein.filter(k=>!bases.includes(k)):[]
        for(const key of [name,...alternates]){
          const base=key===name?g:gramsFor(key)*size
          for(const scale of [.65,.8,1,1.15,1.3,1.45]){
            let grams=Math.round(base*scale)
            if(role==='protein')grams=Math.min(grams,key==='Boiled egg'?150:250)
            if(role==='grain')grams=Math.min(grams,foods[key].fdc===171844?160:350)
            if(role==='fat')grams=Math.min(grams,foods[key].category===4?20:120)
            options.push({name:key,g:grams,scale,swap:key!==name})
          }
        }
        variables.push({dish,options,apply:o=>{dish.items[i]=[o.name,o.g]}})
      })
    }
    const budget=difference(target,actual)
    function error(){
      const rest=nutrients(planned.flatMap(d=>d.items))
      return fitError(rest,target,budget)
    }
    for(let pass=0;pass<4;pass++){
      for(const v of variables){
        let best=Infinity,choice
        for(const o of v.options){
          if(o.swap && planned.some(other=>other!==v.dish && ['Lunch','Dinner'].includes(other.label)&&other.items[0]?.[0]===o.name))continue
          v.apply(o)
          const cost=error()+0.012*(o.scale-1)**2+(o.swap?0.002:0)
          if(cost<best){best=cost;choice=o}
        }
        v.apply(choice)
      }
    }
    for(const dish of planned){
      if(!dish.items.length)continue
      if(dish.label==='Breakfast'&&dish.steps&&breakfast) dish.portion=breakfast(size*dish.scale).portion
      if(['Lunch','Dinner'].includes(dish.label))dish.name=dish.items.slice(0,2).map(([key])=>key).join(' + ')
      Object.assign(dish,nutrients(dish.items))
    }
  }
  return {estimate,difference,goals,activities,keys,fit,fitError}
})()
if(typeof module!=='undefined')module.exports=Targets
