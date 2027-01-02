// Use the same browser runtime as vision-worker.js. See EVIDENCE.md.
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const runtime=pathToFileURL(process.argv[2])
const extra=process.argv[3]
if(extra&&!['counts','descriptions'].includes(extra))throw Error('Expected counts or descriptions')
const input=extra?'../evaluation/vision/'+extra+'.json':'./food-prompts.json'
const output=extra?(extra==='counts'?'count-vectors.json':'additions.json'):new URL('../food-vectors.json',import.meta.url)

globalThis.self=globalThis
globalThis.location=new URL('https://nabeel2209-tech.github.io/stride-local-coach/')
// Force the browser path inside this isolated CLI, as in the worker replay.
delete globalThis.process
const {env,CLIPTextModelWithProjection,AutoTokenizer}=await import(runtime)
env.allowLocalModels=false
env.backends.onnx.wasm.numThreads=1
const key='Xenova/clip-vit-base-patch32',opts={revision:'6b7c523703ae26e39be4b03774966f8571c7f523'}
const tokenizer=await AutoTokenizer.from_pretrained(key,opts)
const model=await CLIPTextModelWithProjection.from_pretrained(key,opts)
const labels=JSON.parse(fs.readFileSync(new URL(input,import.meta.url)))
const vectors=[]
for(let i=0;i<labels.length;i+=8){
 const texts=labels.slice(i,i+8).map(([,desc])=>'a photo of '+desc+' served on a plate')
 const {text_embeds}=await model(tokenizer(texts,{padding:true,truncation:true}))
 vectors.push(...text_embeds.tolist())
}
console.log(vectors.length,vectors[0].length)
fs.writeFileSync(output,JSON.stringify(labels.map(([label],i)=>[label,vectors[i].map(x=>+x.toFixed(5))])))
