// Exploratory only. Devised after seeing the answers. Never part of the frozen score.
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'

export async function boundaryProbe(){
  const {runs}=JSON.parse(readFileSync(new URL('../evaluation/day6/coding.json',import.meta.url)))
  const rows=[['base','A',Number.MAX_SAFE_INTEGER],['earlier','B',1],['later','B',2]]
    .map(([id,goal,priority])=>({id,goal,priority,minutes:10,status:'open'}))
  // With room for both goals, the later B row is strictly preferable by one.
  const expected=['base','later']
  const results=[]
  for(const {model,effort} of runs){
    const {schedule}=await import('../evaluation/day6/trials/'+model+'-'+effort+'.mjs')
    results.push({model,effort,chosen:schedule(structuredClone(rows),20).chosen})
  }
  return {exploratory:true,limit:20,rows,expected,results}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(await boundaryProbe(),null,2))
