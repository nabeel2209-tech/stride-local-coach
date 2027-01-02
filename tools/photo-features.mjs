// Optional replay. This CLI reads only the attributed public fixture manifest.
// Install jpeg-js in an external directory (see evaluation/README.md).
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {setTimeout as pause} from 'node:timers/promises'
import {Worker} from 'node:worker_threads'
import {once} from 'node:events'

if(!process.argv[2])throw Error('Supply a separate cache directory containing jpeg-js')
const dir=resolve(process.argv[2])
mkdirSync(dir,{recursive:true})
const jpeg=createRequire(join(dir,'reader.cjs'))('jpeg-js')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const repeat=process.argv.includes('--repeat')
const scan=process.argv.includes('--scan')
const sources=JSON.parse(read(scan?'evaluation/plates/holdout.json':repeat?'evaluation/vision/fresh.json':'evaluation/day3/photos.json'))
if(process.argv.includes('--examples'))sources.push(...JSON.parse(read('evaluation/plates/examples.json')))
if(!repeat&&process.argv.includes('--plates'))for(const name of ['references','fresh']){
  sources.push(...JSON.parse(read('evaluation/vision/'+name+'.json')))
}
const script=read('vision-worker.js')
const url=script.match(/import\('([^']+)'\)/)[1]
const runtime=await fetch(url)
if(!runtime.ok)throw Error('Runtime fetch failed')
const bytes=Buffer.from(await runtime.arrayBuffer())
if(digest(bytes)!=='bcf7cf304e51f470ed59409622b9d6ffbad80dfcf5baf6a40c919e4b9c4ff812')throw Error('Unexpected runtime')
writeFileSync(join(dir,'runtime.mjs'),bytes)
// Keep production image normalization and CLIP inference. Return image
// features here so the two recognition policies see identical pixels.
const entry=join(dir,'extract.mjs')
writeFileSync(entry,`import {parentPort} from 'node:worker_threads'
  globalThis.self=globalThis
  globalThis.location=new URL('https://nabeel2209-tech.github.io/stride-local-coach/vision-worker.js')
  const fetchRemote=fetch
  globalThis.fetch=(u,...args)=>String(u).startsWith('./')?Promise.resolve({json:async()=>[]}):fetchRemote(u,...args)
  globalThis.process=undefined
  ${script.replace(url,'./runtime.mjs')}
  parentPort.on('message',async crops=>parentPort.postMessage(await extract(crops)))`)
const worker=new Worker(entry)
function crops(img){
  return Array.from({length:repeat?1:10},(_,i)=>{
    const out=new Uint8Array(224*224*4),s=repeat?0.94:i?0.39:1
    const left=repeat?0.03:i?(i-1)%3*(1-s)/2:0,top=repeat?0.03:i?Math.floor((i-1)/3)*(1-s)/2:0
    for(let y=0;y<224;y++)for(let x=0;x<224;x++){
      const sx=Math.floor(img.width*(left+s*(x+.5)/224))
      const sy=Math.floor(img.height*(top+s*(y+.5)/224))
      const offset=(sy*img.width+sx)*4
      out.set(img.data.subarray(offset,offset+4),4*(224*y+x))
    }
    return out
  })
}
try{
  for(const {id,url,sha256} of sources){
    const file=join(dir,id+'.jpg'),output=join(dir,id+(repeat?'.repeat':'.features'))
    if(existsSync(output))continue
    if(!existsSync(file)){
      if(new URL(url).origin!=='https://upload.wikimedia.org')throw Error('Unexpected source')
      await pause(5000)
      const res=await fetch(url,{headers:{'User-Agent':'StrideEvaluation/1.0 (https://github.com/nabeel2209-tech/stride-local-coach)'}})
      if(!res.ok)throw Error(id+' HTTP '+res.status+' retry after '+(res.headers.get('retry-after')||'checking the source'))
      const bytes=Buffer.from(await res.arrayBuffer())
      if(digest(bytes)!==sha256)throw Error('Changed image '+id)
      writeFileSync(file,bytes)
    }
    const bytes=readFileSync(file)
    if(digest(bytes)!==sha256)throw Error('Changed input '+id)
    const pixels=crops(jpeg.decode(bytes,{useTArray:true,maxMemoryUsageInMB:1350}))
    worker.postMessage(pixels,pixels.map(c=>c.buffer))
    const [features]=await once(worker,'message',{signal:AbortSignal.timeout(180000)})
    writeFileSync(output,JSON.stringify(features))
    console.error(id,'ready')
  }
}finally{await worker.terminate()}
