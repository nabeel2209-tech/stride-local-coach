import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {interpret} from './model.mjs'

const port = Number(process.env.PORT || 4173)
const files = {'/storage.js':'storage.js','/ridge.svg':'ridge.svg','/dashboard.js':'dashboard.js','/progress.js':'progress.js','/photo-index.json':'photo-index.json','/coach.js':'coach.js','/demonstrations.js':'demonstrations.js','/equipment.js':'equipment.js','/apparatus.js':'apparatus.js','/machines.js':'machines.js','/meal-rotation.js':'meal-rotation.js','/motion.js':'motion.js','/routine.js':'routine.js','/exercise-frames.js':'exercise-frames.js','/food-vectors.json':'food-vectors.json','/photo.js':'photo.js','/vision-worker.js':'vision-worker.js','/goals.js':'goals.js','/guides.js':'guides.js','/food-text.js':'food-text.js','/targets.js':'targets.js','/recipes.js':'recipes.js','/browser-coach.js':'browser-coach.js','/semantic-worker.js':'semantic-worker.js','/guidance.js':'guidance.js','/catalog.js':'catalog.js','/training.js':'training.js','/knowledge.js':'knowledge.js','/nutrition.js':'nutrition.js','/':'index.html','/index.html':'index.html','/app.js':'app.js','/engine.js':'engine.js','/style.css':'style.css'}
createServer(async (req,res)=>{
  try {
    req.url=req.url.split('?')[0]
    if(req.headers.host !== '127.0.0.1:'+port && req.headers.host !== 'localhost:'+port) {
      res.writeHead(403).end()
      return
    }
    if(req.method==='POST' && req.url==='/interpret' && req.headers['content-type']==='application/json'){
      let raw=''
      for await (const chunk of req.setEncoding('utf8')) {
        raw+=chunk
        if(raw.length>100000) return res.writeHead(413).end()
      }
      const {goal,profile}=JSON.parse(raw)
      if(typeof goal!=='string'|| !goal.trim()) return res.writeHead(400).end()
      const result=await interpret(goal,profile)
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result))
    } else if(req.method==='GET' && Object.hasOwn(files,req.url)){
      const file=files[req.url]
      const type=file.endsWith('.svg')?'image/svg+xml':file.endsWith('.json')?'application/json':file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html'
      const content=await readFile(new URL(file,import.meta.url))
      res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(content)
    } else res.writeHead(404).end()
  } catch {res.writeHead(503).end('Local service unavailable')}
}).listen(port,'127.0.0.1',()=>console.log('Stride running at http://127.0.0.1:'+port))
