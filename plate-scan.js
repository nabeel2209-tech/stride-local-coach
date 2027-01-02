// The visual model proposes food names. Only the Indian parser creates
// diary portions and nutrient estimates. Free text never enters the diary.
const PlateScan=(()=>{
  const parser=()=>typeof module==='undefined'?FoodText:require('./food-text')
  const family=name=>name.endsWith('chutney')?'chutney':name==='masala dosa'?'dosa':name==='dal tadka'?'dal':name
  const aliases=new Map([
    ['chutney','coconut chutney'],['white chutney','coconut chutney'],['red chutney','tomato chutney'],
    ['coconut','coconut chutney'],['medhu vada','vada'],['idly','idli'],['sambhar','sambar'],
    ['sambal','sambar'],['puri','poori'],['curry leaves',''],['fried papad','papad'],
    ['chickpea curry','chole'],['chana curry','chole'],['chana masala','chole'],
    ['aloo sabzi','aloo'],['potato curry','aloo'],['aloo masala','aloo'],['batata bhaji','aloo'],
    ['mix veg','sabzi'],['vegetable sabzi','sabzi'],['vegetable salad','salad'],['mixed vegetable curry','sabzi'],
    ['plain rice','rice'],['jeera rice','rice'],['steamed white rice','rice'],['chapathi','roti']
  ])
  function readNames(text){
    if(typeof text!=='string'||text.length>450)return null
    const line=text.trim().toLowerCase()
    if(line==='none')return []
    const names=new Map()
    for(const word of line.split(/[,;\n]|\band\b|\bwith\b/)){
      const key=word.trim().replace(/^[-*•]\s*/,'').replace(/\.$/,'')
      if(!/^[a-z][a-z ]{1,45}$/.test(key))continue
      const part=parser().parse(aliases.get(key)??key,true)
      if(part.unknown.length||part.parts.length!==1||part.parts[0].measured)continue
      const name=part.parts[0].name
      if(!names.has(family(name)))names.set(family(name),name)
    }
    if(names.size===0||names.size>10)return null
    return [...names.values()]
  }
  function detail(text,quick){
    const selected=readNames(text)
    if(!selected)return null
    if(!selected.length)return {selected,options:[],background:true,uncertain:true}
    const counts=quick.counts||{}
    const draft=selected.map(name=>counts[name]?counts[name]+' '+name:name).join(', ')
    return {selected,options:[...new Set([...selected,...quick.options])],draft,uncertain:true}
  }
  function quick(base){
    return base
  }
  return {quick,detail,readNames,family}
})()
if(typeof module!=='undefined')module.exports=PlateScan
