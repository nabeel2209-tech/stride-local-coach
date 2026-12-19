const Nutrition = (() => {
  const {foods,references,groups}=typeof module==='undefined'?Knowledge:require('./knowledge.js')
  const proteins={
    mixed:['Roasted chicken','Cooked salmon','Boiled egg','Cooked lentils','Firm tofu'],
    vegetarian:['Cooked chickpeas','Firm tofu','Cooked lentils','Cooked black beans','Greek yogurt'],
    vegan:['Firm tofu','Cooked lentils','Cooked black beans','Cooked chickpeas']
  }
  for(const [diet,items] of Object.entries(proteins)){
    items.push(...groups.plant)
    if(diet!=='vegan')items.push(...groups.dairy)
    if(diet==='mixed')items.push(...groups.animal)
  }
  const grains=['Cooked brown rice','Cooked quinoa','Baked sweet potato',...groups.grain]
  const vegetables=['Cooked broccoli','Carrot','Spinach','Tomato',...groups.veg]
  const fruits=['Banana','Apple','Blueberries','Orange',...groups.fruit]
  const portions={'Cooked tempeh':120,'Cooked shrimp':120,'Cooked cod':140,'Cooked trout':130,'Cooked tilapia':140,'Roast turkey':110,'Cottage cheese':160,'Roasted chicken':110,'Cooked salmon':130,'Boiled egg':100,'Firm tofu':150,'Greek yogurt':180}
  function nutrients(items){
    const total={kcal:0,protein:0,carbs:0,fat:0}
    for(const [name,grams] of items){
      for(const key of Object.keys(total)) total[key]+=foods[name][key]*grams/100
    }
    return Object.fromEntries(Object.entries(total).map(([k,v])=>[k,Math.round(v)]))
  }
  function day(goal,session,offset=0){
    const blocked=new Set(goal.exclude||[])
    const prefer=goal.prefer||[]
    const ordered=list=>list.filter(name=>!blocked.has(name)).sort((a,b)=>Number(prefer.includes(b))-Number(prefer.includes(a)))
    const pick=(list,n)=>{
      const available=ordered(list)
      if(n%2===0 && prefer.includes(available[0]))return available[0]
      return available[n%available.length]
    }
    const protein=proteins[goal.diet]||proteins.mixed
    const base=goal.grain && grains.includes(goal.grain)?[goal.grain,...grains.filter(x=>x!==goal.grain)]:grains
    const aerobic=['cycling','walking','running','hiking','rowing','swimming','soccer','basketball','badminton','tennis','sprint'].includes(session?.area)
    const extended=aerobic && session.minutes>=references.fuel.values.minutes[0]
    const size=Number(goal.portion)||1
    const dishes=[]
    function add(label,name,items){
      const weights=items.map(([food,g])=>[food,Math.round(g*size)])
      dishes.push({label,name,items:weights,...nutrients(weights)})
    }
    const breakfast=pick(['Dry oats','Cooked quinoa','Cooked millet','Cooked buckwheat','Cooked amaranth'],offset)
    const side=pick(goal.diet==='vegan'?['Pumpkin seeds','Almonds',...groups.snack]:['Greek yogurt','Pumpkin seeds','Almonds',...groups.snack],offset)
    const fruit=pick(fruits,offset)
    const snack=pick(['Almonds','Pumpkin seeds','Avocado',...groups.snack],offset+1)
    const fat=pick(['Olive oil','Avocado'],0)
    if(![breakfast,side,fruit,snack,fat,pick(base,0),pick(vegetables,0),pick(protein,0)].every(Boolean)){
      return {meals:[],dishes:[],note:'No complete menu fits these exclusions. Review available ingredients in Food settings.',refs:['food']}
    }
    add('Breakfast',fruit+' & '+breakfast.toLowerCase(),[[breakfast,breakfast==='Dry oats'?75:225],[fruit,150],[side,side==='Greek yogurt'?180:35]])
    for(let i=0;i<2;i++){
      const main=pick(protein,offset*2+i)
      const grain=pick(base,offset+i)
      const veg=pick(vegetables,offset*2+i)
      add(i?'Dinner':'Lunch',main+' with '+grain.toLowerCase(),[
        [main,portions[main]||180],[grain,extended?260:aerobic?220:180],[veg,180],[fat,fat==='Olive oil'?15:85]
      ])
    }
    add('Snack',pick(fruits,offset+1)+' & '+snack.toLowerCase(),[[pick(fruits,offset+1),150],[snack,snack==='Avocado'?90:30]])
    const strengthGoal=goal.areas.some(a=>['pulling','strength','core','shoulders','power','pushing','legs','arms','calves','glutes','composition'].includes(a))
    const showProtein=Boolean(goal.weight && goal.adult && strengthGoal)
    const [low,high]=references.protein.values.gramsPerKgPerDay.map(g=>Math.round(g*goal.weight))
    if(showProtein){
      // Rank only compatible portions. Never inflate portions indefinitely to reach a reference.
      const choices=ordered(protein).flatMap(name=>{
        const grams=Math.round((portions[name]||180)*size)
        return [[name,grams],[name,Math.min(name==='Boiled egg'?150:250,Math.round(grams*1.3))]]
      })
      const [morning,lunch,dinner,evening]=dishes
      const fixed=[...morning.items,...evening.items,...lunch.items.slice(1),...dinner.items.slice(1)]
      const baseProtein=nutrients(fixed).protein
      let best=Infinity
      let selected
      for(const a of choices)for(const b of choices){
        const amount=baseProtein+nutrients([a,b]).protein
        const gap=Math.max(0,low-amount,amount-high)
        const score=gap*10+Number(a[0]===b[0])*3+Number(a[0]!==lunch.items[0][0])+Number(b[0]!==dinner.items[0][0])+(a[1]+b[1])/1000
        if(score<best){
          selected=[a,b]
          best=score
        }
      }
      for(const [i,dish] of [lunch,dinner].entries()){
        dish.items[0]=selected[i]
        dish.name=selected[i][0]+' with '+dish.items[1][0].toLowerCase()
        Object.assign(dish,nutrients(dish.items))
      }
    }
    const items=dishes.flatMap(d=>d.items)
    const total=nutrients(items)
    const produce=items.reduce((sum,[name,g])=>sum+([...fruits,...vegetables].includes(name)?g:0),0)
    const refs=['food']
    const topics=aerobic?['enduranceFood']:strengthGoal?['nutrition']:[]
    if(strengthGoal)topics.push('muscleFood')
    if(goal.diet!=='mixed')topics.push('plantFood')
    for(const topic of topics){
      const matching=Object.values(references).filter(ref=>ref.topics?.includes(topic))
      if(matching.length)refs.push(matching[offset%matching.length].id)
    }
    let note=session ? session.minutes+' min · '+session.title+'. ' : 'Recovery day. '
    note+=extended?'Larger grain servings reflect the longer session.':aerobic?'The bowls include extra carbohydrate for aerobic work.':'Spread protein foods across meals.'
    if(extended && session.minutes<=references.fuel.values.minutes[1]) refs.push('fuel')
    if(showProtein){
      note+=' For healthy adults training for muscle, the sports nutrition reference at your weight is '+low+'–'+high+' g protein/day. Your example menu supplies about '+total.protein+' g.'
      if(total.protein<low)note+=' This leaves a gap of '+(low-total.protein)+' g below the reference with these ingredients.'
      if(total.protein>high)note+=' This example exceeds the reference range.'
      refs.push('protein','plateau')
    }
    const micros={}
    for(const key of ['fiber','calcium','iron','potassium','sodium','b12']){
      if(items.every(([name])=>foods[name][key]!=null)){
        micros[key]=Math.round(items.reduce((sum,[name,g])=>sum+foods[name][key]*g/100,0)*10)/10
      }
    }
    return {meals:dishes.map(d=>d.name),dishes,note,total,produce,refs,micros}
  }
  return {day,nutrients}
})()
if(typeof module!=='undefined') module.exports=Nutrition
