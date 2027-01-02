// Inference runs entirely in this worker. Only public index files are fetched.
let ready
async function load(){
  const {env,CLIPVisionModelWithProjection,Tensor}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js')
  env.allowLocalModels=false
  env.backends.onnx.wasm.numThreads=1
  const [model,labels,index,plates]=await Promise.all([
    CLIPVisionModelWithProjection.from_pretrained('Xenova/clip-vit-base-patch32',{revision:'6b7c523703ae26e39be4b03774966f8571c7f523'}),
    fetch('./food-vectors.json').then(r=>r.json()),
    fetch('./photo-index.json?v=day3').then(r=>r.json()),
    fetch('./plate-index.json?v=1').then(r=>r.json())
  ])
  return {model,labels,index,plates,Tensor}
}
function cosine(a,b){
  let dot=0,aa=0,bb=0
  for(let i=0;i<a.length;i++){
    dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]
  }
  return dot/Math.sqrt(aa*bb)
}
// Rank by visual similarity to public reference meals as well as dish prompts.
// No photo, embedding or training history is written by the browser worker.
function compare(features,prompts){
  return features.map(f=>{
    const best=new Map()
    for(const [name,vec] of prompts)best.set(name,Math.max(best.get(name)??-1,cosine(f,vec)))
    return [...best].sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,+v.toFixed(6)])
  })
}
function rank(features,labels,index,plates){
  const scores=compare(features,index?[...labels,...index.prompts]:labels)
  const nearest=refs=>refs.map(({id,labels,vector})=>({
    id,labels,score:+cosine(features[0],vector).toFixed(6)
  })).sort((a,b)=>b.score-a.score)
  const neighbors=nearest(index?.references||[])
  if(!plates)return {scores,neighbors}
  const context=compare(features,plates.prompts.filter(([name])=>!name.includes('#')))
  const [counts]=compare([features[0]],plates.prompts.filter(([name])=>name.includes('#')))
  const norm=Math.hypot(...features[0])
  const signature=features[0].map(x=>Math.round(512*x/norm))
  const matches=[...neighbors,...nearest(plates.references)].sort((a,b)=>b.score-a.score)
  return {scores,neighbors,matches,context,counts,signature}
}
async function extract(data){
    const {model,Tensor}=await (ready??=load())
    const features=[]
    for(const pixels of data){
      const n=224*224,x=new Float32Array(n*3)
      const mean=[.48145466,.4578275,.40821073],sd=[.26862954,.26130258,.27577711]
      for(let c=0;c<3;c++)for(let i=0;i<n;i++)x[c*n+i]=(pixels[4*i+c]/255-mean[c])/sd[c]
      const result=await model({pixel_values:new Tensor('float32',x,[1,3,224,224])})
      features.push(Array.from(result.image_embeds.data))
    }
    return features
}
if(typeof module!=='undefined')module.exports={rank}
else self.onmessage=async({data})=>{
  try{
    const features=await extract(data)
    const {labels,index,plates}=await ready
    self.postMessage(rank(features,labels,index,plates))
  }catch{self.postMessage(null)}
}
