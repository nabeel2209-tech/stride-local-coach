// The embedding index contains normalized text features, never user photographs.
let ready
async function load(){
  const {env,CLIPVisionModelWithProjection,Tensor}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js')
  env.allowLocalModels=false
  env.backends.onnx.wasm.numThreads=1
  const [model,labels]=await Promise.all([
    CLIPVisionModelWithProjection.from_pretrained('Xenova/clip-vit-base-patch32',{revision:'6b7c523703ae26e39be4b03774966f8571c7f523'}),
    fetch('./food-vectors.json').then(r=>r.json())
  ])
  return {model,labels,Tensor}
}
function cosine(a,b){
  let dot=0,aa=0,bb=0
  for(let i=0;i<a.length;i++){
    dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]
  }
  return dot/Math.sqrt(aa*bb)
}
self.onmessage=async({data})=>{
  try{
    const {model,labels,Tensor}=await (ready??=load())
    const scores=[]
    for(const pixels of data){
      const n=224*224,x=new Float32Array(n*3)
      const mean=[.48145466,.4578275,.40821073],sd=[.26862954,.26130258,.27577711]
      for(let c=0;c<3;c++)for(let i=0;i<n;i++)x[c*n+i]=(pixels[4*i+c]/255-mean[c])/sd[c]
      const result=await model({pixel_values:new Tensor('float32',x,[1,3,224,224])})
      scores.push(labels.map(([label,v])=>[label,cosine(result.image_embeds.data,v)]).sort((a,b)=>b[1]-a[1]))
    }
    self.postMessage(scores)
  }catch{self.postMessage(null)}
}
