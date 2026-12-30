import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {interpret} from './model.mjs'
import {pathToFileURL} from 'node:url'
import SharedCoach from './coach.js'

const files = {'/storage.js':'storage.js','/ridge.svg':'ridge.svg','/dashboard.js':'dashboard.js','/progress.js':'progress.js','/photo-index.json':'photo-index.json','/coach.js':'coach.js','/demonstrations.js':'demonstrations.js','/equipment.js':'equipment.js','/apparatus.js':'apparatus.js','/machines.js':'machines.js','/meal-rotation.js':'meal-rotation.js','/motion.js':'motion.js','/routine.js':'routine.js','/exercise-frames.js':'exercise-frames.js','/food-vectors.json':'food-vectors.json','/photo.js':'photo.js','/vision-worker.js':'vision-worker.js','/goals.js':'goals.js','/guides.js':'guides.js','/food-text.js':'food-text.js','/targets.js':'targets.js','/recipes.js':'recipes.js','/browser-coach.js':'browser-coach.js','/semantic-worker.js':'semantic-worker.js','/guidance.js':'guidance.js','/catalog.js':'catalog.js','/training.js':'training.js','/knowledge.js':'knowledge.js','/nutrition.js':'nutrition.js','/':'index.html','/index.html':'index.html','/app.js':'app.js','/engine.js':'engine.js','/style.css':'style.css'}
export function strideServer(match=interpret){
  return createServer(async (req,res)=>{
    const port=req.socket.localPort
    const host=req.headers.host
    res.setHeader('X-Content-Type-Options','nosniff')
    if(host!=='127.0.0.1:'+port&&host!=='localhost:'+port)return res.writeHead(403).end()
    const path=req.url.split('?')[0]
    try{
      if(req.method==='POST'&&path==='/interpret'){
        res.setHeader('Cache-Control','no-store')
        if(req.headers.origin!==undefined&&req.headers.origin!=='http://'+host)return res.writeHead(403).end()
        if(req.headers['content-type']!=='application/json')return res.writeHead(415).end()
        let raw=''
        for await(const chunk of req.setEncoding('utf8')){
          raw+=chunk
          if(raw.length>100000)return res.writeHead(413).end()
        }
        let data
        try{data=JSON.parse(raw)}catch{return res.writeHead(400).end()}
        if(typeof data?.goal!=='string'||!data.goal.trim())return res.writeHead(400).end()
        const cancel=new AbortController()
        res.on('close',()=>cancel.abort())
        const result=await match(data.goal,SharedCoach.localProfile(data.profile),cancel.signal)
        res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result))
      }else if(req.method==='GET'&&Object.hasOwn(files,path)){
        const file=files[path]
        const type=file.endsWith('.svg')?'image/svg+xml':file.endsWith('.json')?'application/json':file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html'
        const content=await readFile(new URL(file,import.meta.url))
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(content)
      }else res.writeHead(404).end()
    }catch{
      if(!res.destroyed)res.writeHead(503).end('Local service unavailable')
    }
  })
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const port=Number(process.env.PORT||4173)
  strideServer().listen(port,'127.0.0.1',()=>console.log('Stride running at http://127.0.0.1:'+port))
}
