// The browser and CLI share the model, image processor, prompt and greedy decoding.
// Only the named runtime, public model files and ONNX runtime are downloaded.
const model='onnx-community/Qwen3.5-4B-ONNX-OPT'
const revision='bb072268d0912bdc5cf4f41c8c6f53a03fd68624'
const runtime='https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0/dist/transformers.min.js'
const dtype={embed_tokens:'q4',vision_encoder:'q8',decoder_model_merged:'q4'}
const prompt='Identify the Indian meal in this photo. List all distinct dishes actually visible, including side bowls and dips, once each. Ignore cutlery, garnish, raw onion, lemon, spices and individual ingredients. Do not assume missing sides. Use Indian dish names like idli, vada, dosa, sambar, coconut chutney, poha, upma, samosa, rice, dal, roti, chole, bhatura, poori, curd or a specific curry. Give ONLY comma-separated names, or NONE for no food.'
function dimensions(w,h){
  const scale=Math.min(1,480/Math.max(w,h))
  return [w,h].map(n=>Math.max(32,32*Math.round(n*scale/32)))
}
async function loadDetail(lib,id,options){
  const opts={revision,dtype,...options}
  const processor=await lib.AutoProcessor.from_pretrained(id,opts)
  const chat=processor.apply_chat_template([{role:'user',content:[{type:'image'},{type:'text',text:prompt}]}],
    {tokenize:false,add_generation_prompt:true,enable_thinking:false})
  const net=await lib.Qwen3_5ForConditionalGeneration.from_pretrained(id,opts)
  return {
    async scan({width,height,pixels}){
      const image=new lib.RawImage(pixels,width,height,3)
      const inputs=await processor(chat,image)
      const output=await net.generate({...inputs,do_sample:false,max_new_tokens:48})
      return processor.batch_decode(output.slice(null,[inputs.input_ids.dims[1],null]),{skip_special_tokens:true})[0].trim()
    },
    dispose:()=>net.dispose()
  }
}
if(typeof module!=='undefined')module.exports={loadDetail,dimensions,runtime,model,revision,dtype,prompt}
else self.onmessage=async({data})=>{
  try{
    if(!navigator.gpu||!await navigator.gpu.requestAdapter())throw Error('WebGPU unavailable')
    const lib=await import(runtime)
    lib.env.allowLocalModels=false
    const loaded=new Map()
    let last=0
    const progress_callback=event=>{
      if(event.status!=='progress'||!Number.isFinite(event.loaded))return
      loaded.set(event.file,event.loaded)
      if(Date.now()-last<750)return
      last=Date.now()
      self.postMessage({loaded:Math.round([...loaded.values()].reduce((a,b)=>a+b,0)/1e6)})
    }
    const engine=await loadDetail(lib,model,{device:'webgpu',progress_callback})
    self.postMessage({scanning:true})
    self.postMessage({answer:await engine.scan(data)})
  }catch{self.postMessage({error:true})}
}
