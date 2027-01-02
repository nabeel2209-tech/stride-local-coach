// Optional real-model replay. Labels are joined only after automatic inference.
// The pinned vision model is local. Keep all image, model and feature files outside git.
import {readFileSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import photo from '../photo.js'
import old from '../evaluation/vision/original/photo.js'
import food from '../food-text.js'
import worker from '../vision-worker.js'
import detail from '../detail-worker.js'
import scan from '../plate-scan.js'
import {summarize} from './scan-metrics.mjs'

if(!process.argv[2])throw Error('Supply an external cache directory')
const dir=resolve(process.argv[2])
const fromCache=createRequire(join(dir,'loader.cjs'))
const jpeg=fromCache('jpeg-js')
const root=file=>readFileSync(new URL('../'+file,import.meta.url))
const json=path=>JSON.parse(root(path+'.json'))
const digest=b=>createHash('sha256').update(b).digest('hex')
const base=json('photo-index'),extra=json('plate-index'),vectors=json('food-vectors'),examples=json('plate-examples')
const held=json('evaluation/plates/holdout')
const lib=await import(pathToFileURL(fromCache.resolve('@huggingface/transformers')))
const runtime=lib.default||lib
if(runtime.env.version!=='4.4.0')throw Error('Use Transformers.js 4.4.0')
const local=join(dir,detail.model.split('/').at(-1))
const offline=existsSync(join(local,'config.json'))
const session=await detail.loadDetail(runtime,offline?local:detail.model,{device:'cpu',local_files_only:offline,
  cache_dir:dir,session_options:{intraOpNumThreads:6,interOpNumThreads:1}})
function decode(bytes){
  const img=jpeg.decode(bytes,{useTArray:true,maxMemoryUsageInMB:1350})
  const [width,height]=detail.dimensions(img.width,img.height)
  const pixels=new Uint8ClampedArray(width*height*3)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const sx=Math.floor((x+.5)*img.width/width),sy=Math.floor((y+.5)*img.height/height)
    for(let c=0;c<3;c++)pixels[3*(y*width+x)+c]=img.data[4*(sy*img.width+sx)+c]
  }
  return {width,height,pixels}
}
const predictions=[]
try{
  for(const {id,sha256} of held){
    const bytes=readFileSync(join(dir,id+'.jpg'))
    if(digest(bytes)!==sha256)throw Error('Unexpected image '+id)
    const features=JSON.parse(readFileSync(join(dir,id+'.features')))
    if(features.length!==10||features.some(v=>v.length!==512||!v.every(Number.isFinite)))throw Error('Missing features '+id)
    const scores=worker.rank(features,vectors,base,extra)
    const before=old.review(scores).selected
    const quick=scan.quick(photo.review(scores),scores,examples)
    let response=null
    try{response=await session.scan(decode(bytes))}catch{console.error('Inference failed',id)}
    const proposal=scan.detail(response,quick)
    const final=proposal||quick
    for(const result of [quick,final]){
      const parsed=food.parse(result.draft||'',true)
      if(parsed.unknown.length||parsed.parts.map(r=>r.name).join()!==result.selected.join())throw Error('Draft mismatch '+id)
    }
    predictions.push({id,before,quick:quick.selected,raw:response,detailed:final.selected,fallback:!proposal})
    console.error('Processed',id)
  }
}finally{await session.dispose()}
for(const [i,r] of predictions.entries())r.expected=held[i].expected
const code=Object.fromEntries(['detail-worker.js','plate-scan.js','photo.js','food-text.js','vision-worker.js',
  'plate-examples.json','tools/scan-evaluate.mjs','tools/scan-metrics.mjs','evaluation/plates/holdout.json']
  .map(path=>[path,digest(root(path))]))
console.log(JSON.stringify({model:detail.model,revision:detail.revision,device:'cpu',runtime:runtime.env.version,
  code,...summarize(predictions),predictions},null,2))
