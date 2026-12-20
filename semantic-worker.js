// Run the embedding model off the UI thread. Only short texts enter this worker.
let loading
async function load(){
  const {env,pipeline}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js')
  env.allowLocalModels=false
  env.backends.onnx.wasm.numThreads=1
  return pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{
    revision:'751bff37182d3f1213fa05d7196b954e230abad9',quantized:true
  })
}
self.onmessage=async ({data})=>{
  try{
    const encode=await (loading??=load())
    const vectors=[]
    for(let i=0;i<data.length;i+=6){
      const batch=await encode(data.slice(i,i+6),{pooling:'mean',normalize:true})
      vectors.push(...batch.tolist())
    }
    const [query,...others]=vectors
    self.postMessage(others.map(v=>v.reduce((sum,x,i)=>sum+x*query[i],0)))
  }catch{
    self.postMessage(null)
  }
}
