// A retrieval check only. Compare each stored example to its 94% centre
// crop, then to all other crops, one saved example at a time.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import photo from '../photo.js'
import worker from '../vision-worker.js'
import food from '../food-text.js'
const rows=JSON.parse(readFileSync(new URL('../evaluation/vision/fresh.json',import.meta.url)))
const signature=(id,ext)=>{
  const [frame]=JSON.parse(readFileSync(join(process.argv[2],id+ext)))
  return worker.rank([frame],[],null,{prompts:[],references:[]}).signature
}
const copies=rows.map(({id})=>({id,key:signature(id,'.repeat')}))
const cases=rows.map(({id},i)=>{
  const confirmed=food.parse((100+i)+' g rice',true)
  const stored=photo.learn([],signature(id,'.features'),confirmed)
  const matches=copies.filter(c=>photo.recall(stored,c.key)===stored[0].draft)
  return {id,recovered:matches.some(c=>c.id===id),otherMatches:matches.filter(c=>c.id!==id).map(c=>c.id)}
})
console.log(JSON.stringify({cropFraction:.94,examples:cases.length,recovered:cases.filter(c=>c.recovered).length,
  differentPairs:cases.length*(cases.length-1),otherMatches:cases.reduce((sum,c)=>sum+c.otherMatches.length,0),cases},null,2))
