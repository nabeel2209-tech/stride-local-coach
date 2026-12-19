import {readFile,writeFile} from 'node:fs/promises'
import {extract} from './model.mjs'
const sources=JSON.parse(await readFile(new URL('sources.json',import.meta.url)))
const records=[]
for(const source of sources.filter(s=>s.excerpt)){
  try {
    const candidate=await extract(source.url,source.excerpt)
    records.push({id:source.id,...candidate})
    console.log(source.id,'matched')
  } catch(error) {
    console.error(source.id,error.message)
    process.exitCode=1
  }
}
if(records.length) await writeFile('candidates.json',JSON.stringify(records,null,2)+'\n')
