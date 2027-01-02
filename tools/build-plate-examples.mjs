// Compact whole-frame examples from the F development split only.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import worker from '../vision-worker.js'
const list=JSON.parse(readFileSync(new URL('../evaluation/plates/examples.json',import.meta.url)))
const output=list.map(({id,expected:labels,author,license,page,terms})=>{
  if(!/^F\d+$/.test(id))throw Error('Reference split only')
  const [frame]=JSON.parse(readFileSync(join(process.argv[2],id+'.features')))
  if(frame.length!==512||!frame.every(Number.isFinite))throw Error('Invalid feature '+id)
  const {signature:vector}=worker.rank([frame],[],null,{prompts:[],references:[]})
  return {id,labels,author,license,page,terms,vector}
})
writeFileSync(new URL('../plate-examples.json',import.meta.url),JSON.stringify(output))
