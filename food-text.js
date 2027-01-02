// Approximate edible portions. Composite dishes use USDA ingredient equivalents,
// including dry rice and urad in batter. Water contributes no energy.
const FoodText=(()=>{
  const n=typeof module==='undefined'?Nutrition:require('./nutrition')
  const label=k=>typeof k==='number'?n.byId.get(k).label:k
  const rules=new Map()
  function add(names,grams,unit,parts,amount=1){
    const [name,...aliases]=names.split('|')
    const items=Array.isArray(parts)?parts.map(([k,g])=>[label(k),g]):[[label(parts),grams]]
    const entry={name,grams,unit,items,amount}
    for(const alias of [name,...aliases])rules.set(alias,entry)
  }
  const rice='Cooked white rice',dal='Cooked pigeon peas'
  const batter=[[169756,20],[174259,20/3]]
  add('idli|idili|idilis|idlis|idly|idlies|idlys|rice idli|steamed idli',50,'piece',batter)
  add('sambar|sambhar|sambaar|sambaru|sambaaru',150,'katori',[[dal,55],['Tomato',25],['Carrot',20],[170000,10],[171016,3],[170923,1]])
  add('coconut chutney|coconut chatni|coconut chutni|nariyal chutney|thengai chutney',15,'tbsp',170169,2)
  add('peanut chutney|groundnut chutney',15,'tbsp',[[173806,10]],2)
  add('dosa|dosas|dosai|dosais|dose|plain dosa|plain dosas',90,'piece',[[169756,30],[174259,10],[171016,2.5]])
  add('masala dosa|masala dosas',180,'piece',[[169756,30],[174259,10],[171016,6],[170440,80],[170000,15]])
  add('uttapam|uttapams|onion uttapam|uthappam',115,'piece',[[169756,30],[174259,10],[170000,22],[171016,3]])
  add('pesarattu|moong dosa',100,'piece',[[174256,42.5],[171016,2.5]])
  add('upma|rava upma|uppittu',150,'katori',[[168933,50],['Carrot',30],[171016,4]])
  add('pongal|ven pongal',150,'katori',[[rice,90],['Cooked mung beans',60],[173412,4]])
  add('curd rice|thayir sadam|yogurt rice',150,'katori',[[rice,82],[171284,68]])
  add('lemon rice|chitranna',150,'katori',[[rice,130],[167747,10],[173806,10],[171016,4]])
  add('khichdi|kichdi|khichri|dal khichdi',150,'katori',[[rice,85],['Cooked mung beans',60],[173412,5]])
  add('roti|rotis|chapati|chapatis|chapathi|chapathis|phulka|phulkas|chapatti|chapattis',40,'piece',171844)
  add('rice|white rice|cooked rice|cooked white rice|chawal|steamed rice|boiled rice',150,'katori',rice)
  add('brown rice|cooked brown rice',150,'katori','Cooked brown rice')
  add('dal|daal|lentils|masoor dal|dhal',150,'katori','Cooked lentils')
  add('dal tadka|tadka dal',150,'katori',[[dal,135],[171016,5],[170000,10]])
  add('toor dal|arhar dal',150,'katori',dal)
  add('moong dal|green gram',150,'katori','Cooked mung beans')
  add('rajma|kidney beans',150,'katori','Cooked kidney beans')
  add('chana|chickpeas|channa',150,'katori','Cooked chickpeas')
  for(const [names,base] of [['chole|chhole|chholay|chole masala|chana masala','Cooked chickpeas'],['rajma curry','Cooked kidney beans'],['chicken curry','Roasted chicken']]){
    add(names,150,'katori',[[base,100],['Tomato',25],[170000,20],[171016,5]])
  }
  add('chicken biryani|chicken biriyani',300,'plate',[[rice,175],['Roasted chicken',90],[170000,20],[173412,12],[171284,20]])
  add('veg biryani|vegetable biryani|veg pulao',300,'plate',[[rice,200],['Carrot',40],['Cooked peas',40],[171016,10]])
  add('egg|eggs|boiled egg|boiled eggs|anda',50,'piece','Boiled egg')
  add('omelette|omelet',100,'piece',172185)
  add('chicken|roasted chicken|grilled chicken|chicken breast',100,'serving','Roasted chicken')
  add('tofu|firm tofu',100,'serving','Firm tofu')
  add('curd|dahi|plain curd|yogurt|plain yogurt',150,'katori',171284)
  add('milk|whole milk',240,'cup',171265)
  add('chai|tea|milk tea|masala chai',150,'cup',[[171265,75],[169655,5]])
  add('coffee|milk coffee|filter coffee',150,'cup',[[171265,90],[171890,55],[169655,5]])
  add('black coffee',240,'cup',171890)
  add('ghee',5,'tsp',173412)
  add('sugar',4,'tsp',169655)
  add('oil|sesame oil',5,'tsp',171016)
  add('bread|whole wheat bread|toast|wheat toast',30,'slice',172688)
  add('oats|dry oats',40,'serving','Dry oats')
  for(const [name,g] of Object.entries({Banana:118,Apple:180,Orange:130,Mango:200,Guava:100,Almonds:1.2,Cashews:1.6})){
    const key=name.toLowerCase().replace(/s$/,'')
    add(key+'|'+key+'s',g,'piece',name)
  }
  const extras=[
    ['naan|naans',90,'piece',171845],['paratha|parathas',80,'piece',[[168893,50],[171314,8]]],
    ['poori|puri|pooris|puris',35,'piece',[[168893,22],[171016,6]]],
    ['vada|medu vada|vadas|medu vadas|medhu vada|vadai|vadais|medu vadai|medu vadais|uddina vade',60,'piece',[[174259,20],[171016,6]]],
    ['appam|appams|palappam|palappams|paal appam',80,'piece',[[169756,20],[170169,3],['Dry poha',1],[169655,1]]],
    ['rasam|tomato rasam|thakkali rasam|saaru',150,'bowl',[['Tomato',40],[167763,3],[171314,1],[169230,1],[170923,.5],[170931,.3]]],
    ['samosa|samosas',90,'piece',[[168893,25],[170440,45],[171016,12],['Cooked peas',8]]],
    ['paneer',100,'serving','Paneer'],['palak paneer',150,'katori',[['Paneer',60],['Spinach',80],[171016,5],[170000,10]]],
    ['paneer curry|paneer masala|paneer butter masala',150,'katori',[['Paneer',70],['Tomato',50],[170000,15],[171314,8],['Cashews',8]]],
    ['pasta',150,'bowl',168928],['pizza|cheese pizza',110,'slice',170317],
    ['noodles|egg noodles',180,'bowl',168919],['besan chilla|chilla',80,'piece',[[174288,38],[170000,15],[171016,3]]],
    ['aloo|potato|potatoes',150,'katori',170440],['bhindi|okra',100,'katori','Cooked okra'],
    ['palak|spinach',100,'katori','Spinach'],['gobi|cauliflower',100,'katori','Cooked cauliflower'],
    ['baingan|eggplant',100,'katori','Cooked eggplant'],['matar|peas',100,'katori','Cooked peas'],
    ['cucumber|kheera',100,'serving','Cucumber'],['tomato|tamatar',100,'piece','Tomato'],
    ['badam',1.2,'piece','Almonds'],['peanuts|groundnuts',30,'serving',173806],
    ['kaju',1.6,'piece','Cashews'],['rava|sooji',50,'serving',168933],
    ['urad dal',150,'katori',172427],['chana dal',150,'katori','Cooked chickpeas'],
    ['hummus',30,'serving',172454],['pita|pita bread',60,'piece',174916],
    ['feta|feta cheese',30,'serving',173420],['bulgur',150,'bowl',170287],['salmon',100,'serving',175168],
    ['edamame',100,'serving',168411],['soy sauce',15,'tbsp',174277],['bok choy|pak choi',100,'serving',170391],
    ['broccoli',100,'serving',169967],
    ['watermelon',150,'serving','Watermelon'],['coconut water',240,'glass',170174]
  ]
  for(const args of extras)add(...args)
  add('poha|aval|kanda poha|aval upma',180,'katori',[['Dry poha',60],[170000,25],[171016,5]])
  add('potato sandwich|aloo sandwich|potato sandwiches',150,'piece',[[172688,60],[170440,90]])
  add('avocado toast|avocado tost|avocado on toast',90,'slice',[[172688,30],['Avocado',60]])
  add('peanut butter|pb',16,'tbsp',172470)
  add('date|dates|khajur',24,'piece',168191)
  add('protein shake|whey protein shake|whey shake|whey protein|whey|protein powder',30,'scoop',173180)
  add('soy protein|soy protein shake',30,'scoop',173181)
  add('mutton|goat|roasted goat',100,'serving',175304)
  add('fish|grilled fish|tilapia',100,'serving',175177)
  add('light rice|little rice|small portion of rice',100,'serving',rice)
  add('avocado',100,'serving','Avocado')
  // Approximate cooked portions for Indian plate components. Keep aliases
  // specific so a curry is never silently mapped to an individual ingredient.
  add('green chutney|mint chutney|coriander chutney|hari chutney|pudina chutney',15,'tbsp',[[169997,7],[173474,4],[170497,1],[167747,3]],2)
  add('tomato chutney|tomato chatni',15,'tbsp',[['Tomato',12],[170000,2],[171016,1]],2)
  add('raita|boondi raita|cucumber raita',150,'katori',[[171284,120],[168409,25],[170000,5]])
  add('buttermilk|chaas|chaach|majjige',200,'glass',[[171284,90],[169997,2]])
  add('bhatura|bhature|bhatoora|batura|bature',90,'piece',[[168893,55],[171284,10],[171016,13]])
  add('egg curry|anda curry|anda masala',150,'katori',[['Boiled egg',75],['Tomato',40],[170000,30],[171016,5]])
  add('mutton curry|goat curry|mutton masala',150,'katori',[[175304,85],['Tomato',35],[170000,25],[171016,5]])
  add('fish curry|meen curry',150,'katori',[[175177,80],['Tomato',35],[170000,15],[170172,20]])
  add('fish fry|fried fish',100,'piece',[[175177,88],[169714,5],[171016,7]])
  add('sabzi|sabji|bhaji|mixed vegetables|mixed veg|mixed veg curry|vegetable curry|veg curry',150,'katori',[
    [170397,40],[170420,30],[170393,25],[170440,30],[170000,20],[171016,5]])
  add('papad|papadam|papadum|pappadum|pappadam|appalam',12,'piece',168106)
  add('salad|kachumber|vegetable salad',100,'katori',[[168409,40],['Tomato',30],[170393,20],[170000,10]])
  add('pickle|achar|achaar|mango pickle',5,'tsp',[[169910,3],[171016,1.5],[171319,.5]])
  add('kheer|rice pudding|rice kheer|payasam',150,'katori',[[171265,110],[rice,25],[169655,15]])
  add('halwa|suji halwa|sheera|sooji halwa|kesari',100,'katori',[[168933,32],[169655,18],[173412,12]])
  const words={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,half:0.5,quarter:0.25}
  const units={g:1,gm:1,gms:1,gram:1,kg:1000,ml:1,katori:150,bowl:150,tbsp:15,tablespoon:15,tsp:5,teaspoon:5,cup:240,glass:240,plate:300,piece:null,pc:null,slice:null,scoop:null,serving:null}
  const normal=s=>s.toLowerCase().trim().replace(/\s+/g,' ')
  for(const entry of n.index){
    const key=normal(entry.label)
    if(!rules.has(key)&&/^[a-z -]+$/.test(key))add(key,100,'serving',entry.label)
  }
  function parse(text,indianOnly=false,servings={}){
    const clean=normal(text.replace(/\n/g,',').replace(/\b(?:pre[\s-]*work[\s-]*out|post[\s-]*work[\s-]*out|before (?:the )?(?:gym|training|workout)|after (?:the )?(?:gym|training|workout))\b\s*[:–—-]?/gi,'')).replace(/peanut butter on (?:wheat )?toast/g,'peanut butter with toast').replace(/^(?:today )?(?:i )?(?:just )?(?:ate|had|have eaten|consumed)\s+/,'')
      .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+) and (?:a |one )?(half|quarter)\b/g,
        (_,n,f)=>String((words[n]??Number(n))+(f==='half'?0.5:0.25)))
      .replace(/\b(katoris?|bowls?|glasses|glass|cups?)\s+of\s+/g,'$1 ')
      .replace(/[.!]+$/,'').replace(/\b(\d+) 1\/2\b/g,'$1.5').replace(/\b(\d+) 1\/4\b/g,'$1.25').replace(/(\d)½/g,'$1.5').replace(/(\d)¼/g,'$1.25').replace(/(\d)¾/g,'$1.75').replace(/¾|3\/4/g,'0.75').replace(/½|1\/2/g,'0.5').replace(/¼|1\/4/g,'0.25')
      .replace(/\b(for )?(breakfast|lunch|dinner|snacks?)\b\s*[:–—-]?/g,'').replace(/(\d)(gms?|grams?|ml|kg|g)\b/g,'$1 $2')
      .replace(/\s+(?=\d+(?:\.\d+)?\s+[a-z])/g,(space,i,str)=>/[a-z]$/.test(str.slice(0,i))?',':space)
    const chunks=clean.split(/[,;+&]|\b(?:and|with|plus|along with)\b/).map(normal).filter(Boolean)
    const parts=[],unknown=[]
    for(const [index,chunk] of chunks.entries()){
      const tokens=chunk.split(' ')
      const number=Object.hasOwn(words,tokens[0])?words[tokens[0]]:/^\d+(\.\d+)?$/.test(tokens[0])?Number(tokens[0]):null
      if(number!==null)tokens.shift()
      if(number===0.5&&tokens[0]==='a')tokens.shift()
      const size={small:.75,medium:1,large:1.5,mini:.4}
      const factor=Object.hasOwn(size,tokens[0])?size[tokens.shift()]:1
      const token=tokens[0]
      const unit=Object.hasOwn(units,token)?token:token==='glasses'?'glass':token?.replace(/s$/,'')
      const explicit=Object.hasOwn(units,unit)
      if(explicit)tokens.shift()
      if(tokens[0]==='of')tokens.shift()
      const key=tokens.join(' ')
      const r=rules.get(key)
      if(!r||indianOnly&&!r.items.every(([label])=>n.isIndian(label))){unknown.push({chunk,key,prefix:chunk.slice(0,chunk.length-key.length)});continue}
      const u=explicit?unit:r.unit
      if(explicit&&['piece','pc','slice','scoop'].includes(unit)&&unit!==r.unit&&!(unit==='pc'&&r.unit==='piece')){
        unknown.push({chunk,key:''})
        continue
      }
      const count=number??(explicit?1:r.amount)
      const measured=['g','gm','gms','gram','kg','ml'].includes(unit)
      const portionKey=r.name+'|'+u
      const personal=!measured&&factor===1&&Number.isFinite(servings[portionKey])&&servings[portionKey]>0
      const base=personal?servings[portionKey]:u===r.unit||units[u]===null?r.grams:units[u]
      const mass=base*count*factor
      if(!Number.isFinite(mass)||mass<0.1||mass>5000){unknown.push({chunk,key:''});continue}
      const items=r.items.map(([label,g])=>[label,Math.max(.1,Math.round(g*mass/r.grams*10)/10)])
      const portion=(personal?'Your serving · ':number===null?'Assumed ':'')+count+' '+u+
        (count>1&&u==='glass'?'es':count>1&&['katori','bowl','cup','piece','slice','serving','plate'].includes(u)?'s':'')
      parts.push({name:r.name,portion,index,portionKey,personal,measured,canRemember:!measured&&factor===1,
        unit:u,count,grams:Number(mass.toFixed(1)),items,...n.nutrients(items)})
    }
    const items=parts.flatMap(p=>p.items)
    return {parts,items,unknown,total:n.nutrients(items),chunks}
  }
  function weighed(part,grams){
    if(!Number.isFinite(grams)||grams<.1||grams>5000)throw RangeError('Check the serving weight')
    return Number(grams.toFixed(1))+' g '+part.name
  }
  const names=[...new Set([...rules.values()].map(r=>r.name))]
  // Pantry aliases are for recognizing habits only. Never assume 100 g of a
  // spice or an oil when someone logs a meal without specifying an amount.
  const localNames=new Map()
  for(const [id,description] of n.india){
    const label=n.byId.get(id).label
    for(const alias of description.toLowerCase().split(' · ')[0].split(' / ')){
      localNames.set(alias.replace(/ *\(.*\)/,''),label)
    }
  }
  const headings=/\b(?:pre[\s-]*work[\s-]*out|post[\s-]*work[\s-]*out|before (?:the )?(?:gym|training|workout)|after (?:the )?(?:gym|training|workout)|breakfast|lunch|dinner|(?:evening )?snacks?)\b/gi
  function mealLabel(text){
    const label=text.match(headings)?.[0].toLowerCase()
    if(!label)return null
    if(/^(pre|before)/.test(label))return 'Pre-workout'
    if(/^(post|after)/.test(label))return 'Post-workout'
    if(/snack/.test(label))return 'Snack'
    return label[0].toUpperCase()+label.slice(1)
  }
  function regular(text){
    const regularFoods=[],regularDishes=[],unknown=[],mealPrefs={}
    // Preserve combinations within a meal and separate alternatives introduced by “or”.
    const headingsFound=[...text.matchAll(headings)]
    const sections=[]
    if(headingsFound.length){
      const before=text.slice(0,headingsFound[0].index).trim()
      if(before)sections.push([null,before])
      headingsFound.forEach((m,i)=>{
        sections.push([mealLabel(m[0]),text.slice(m.index+m[0].length,headingsFound[i+1]?.index)])
      })
    }else{
      const lines=text.split(/\n/).filter(s=>s.trim())
      const order=lines.length===3?['Breakfast','Lunch','Dinner']:[]
      lines.forEach((line,i)=>sections.push([order[i],line]))
    }
    for(const [slot,raw] of sections){
      const chunks=raw.toLowerCase().replace(/^[\s:–—=-]+|[\s,.;-]+$/g,'').replace(/^(?:is |i (?:usually )?(?:have|eat) )/,'')
        .replace(/([^0-9])\/(?=[^0-9])/g,'$1|').split(/\bor\b|[;|\n]/)
      for(const option of chunks){
        const daily=option.search(/\b(?:daily|every ?day)\b/)
        const group=mealPrefs[slot]?.length||0
        const parts=option.replace(/peanut butter on (?:wheat )?toast/g,'peanut butter with toast').split(/[,;+&]|\b(?:and|with|plus|along with)\b/)
        let position=0
        for(const piece of parts){
          const start=option.indexOf(piece,position)
          position=start+piece.length
          const rare=/\b(?:rarely|occasionally|seldom)\b/.test(piece)
          const key=piece.replace(/\b(?:rarely|occasionally|seldom|just|usually|daily|every ?day|sometimes)\b|[()]/g,' ').trim().replace(/\.$/,'')
          if(!key)continue
          const parsed=parse(key)
          const entries=parsed.parts.map(p=>({name:p.name,items:p.items,grams:p.grams,
            measured:!p.portion.startsWith('Assumed ')||p.name==='light rice'}))
          for(const u of parsed.unknown){
            const label=localNames.get(u.key)
            if(label)entries.push({name:u.key,items:[[label,0]]})
            else if(/^(?:mixed )?(?:veggies|vegetables|veg|sabzi)$/.test(u.key))entries.push({name:'vegetables',items:[]})
            else unknown.push(u)
          }
          for(const entry of entries){
            regularDishes.push(entry.name)
            regularFoods.push(...entry.items.map(([name])=>name))
            if(slot)(mealPrefs[slot]??=[]).push({...entry,group,rare,daily:daily>=0&&start<daily})
          }
        }
      }
    }
    const south=regularDishes.some(d=>/idli|dosa|chutney|sambar|pongal|uttapam|pesarattu|upma|curd rice/.test(d))
    const north=regularDishes.some(d=>/roti|naan|paratha|paneer|rajma|chole|chilla/.test(d))
    const indian=regularDishes.some(d=>/dal|poha|biryani|poori|chana|bhindi|lauki|karela|khichdi|besan|jeera|atta|aloo|palak/.test(d))
    const east=regularDishes.some(d=>/edamame|soy sauce|bok choy/.test(d))
    const mediterranean=regularDishes.some(d=>/hummus|pita|bulgur|feta/.test(d))
    const cuisine=Number(east)+Number(mediterranean)+Number(south||north||indian)>1?'global':
      south&&north?'indian':south?'south':north?'north':indian?'indian':
      east?'east':mediterranean?'mediterranean':'global'
    return {regularFoods,regularDishes,cuisine,mealPrefs,unknown}
  }
  const indianNames=names.filter(name=>rules.get(name).items.every(([key])=>n.isIndian(key)))
  return {parse,weighed,names,indianNames,regular,mealLabel}
})()
if(typeof module!=='undefined')module.exports=FoodText
