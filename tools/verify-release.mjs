// Run after Pages has published this checkout. No browser data or credentials.
import {execFileSync} from 'node:child_process'
import {readdirSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const root='https://nabeel2209-tech.github.io/stride-local-coach/'
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const home=readFileSync('index.html','utf8')
const files=new Set(['index.html','evaluation/index.html',
  'demo/index.html','demo/poster.jpg','demo/stride.mp4',
  ...['evidence/day7','evaluation/day7','evaluation/vision'].flatMap(dir=>readdirSync(dir).filter(f=>/\.(png|json)$/.test(f)).map(f=>dir+'/'+f)),
  ...['coding','summary','effort','boundary','goals','minilm','qwen-default','qwen-cpu','issues','resolutions'].map(name=>'evaluation/day6/'+name+'.json'),
  'ridge.svg','vision-worker.js?v=plates1','plate-index.json?v=1','plate-examples.json?v=2','detail-worker.js?v=1',
  'semantic-worker.js','photo-index.json?v=day3','food-vectors.json',
  ...Array.from(home.matchAll(/(?:src|href)="([\w.-]+(?:\?v=[\w.-]+)?)"/g),m=>m[1])])
async function verify(path){
  const url=new URL(path,root)
  url.searchParams.set('release',revision)
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(60000)})
  assert.equal(response.status,200,path)
  const local=readFileSync(path.split('?')[0])
  assert.ok(local.equals(Buffer.from(await response.arrayBuffer())),path+' differs from the checkout')
}
const list=Array.from(files)
for(let i=0;i<list.length;i+=6)await Promise.all(list.slice(i,i+6).map(verify))
console.log(files.size,'public files match',revision)

for(const path of ['evidence/','evidence/index.html','evidence/evidence.css','evidence/evidence.js']){
  const response=await fetch(new URL(path,root),{redirect:'error',signal:AbortSignal.timeout(30000)})
  assert.equal(response.status,404,path+' must stay unpublished')
}
console.log('Former dashboard routes are unavailable')
