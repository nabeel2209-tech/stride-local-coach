import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import Stride from './engine.js'

const read=path=>readFileSync(new URL('./evaluation/'+path,import.meta.url),'utf8')
const load=path=>JSON.parse(read(path+'.json'))
const prompts=[3,6,7].flatMap(n=>load('day'+n+'/goals'))
const before=load('day7/before'),after=load('day7/after')

test('release replay compares the same 54 labels, settings and MiniLM runtime',()=>{
  assert.equal(new Set(prompts.map(([id])=>id)).size,54)
  for(const key of ['model','revision','runtime','sha256','settings'])assert.deepEqual(before[key],after[key],key)
  for(const data of [before,after]){
    assert.deepEqual(data.rows.map(r=>[r.id,r.expected]),prompts.map(([id,,label])=>[id,label]))
    for(const key of ['offline','hybrid']){
      assert.equal(data.rows.filter(r=>r[key]===r.expected).length,data.summary.all[key])
    }
  }
  assert.deepEqual(before.summary.all,{n:54,offline:31,hybrid:34})
  assert.deepEqual(after.summary.all,{n:54,offline:46,hybrid:49})
})
test('no new sport assignments on controls or loss of correct training matches',()=>{
  for(const [i,[id,text,expected]] of prompts.entries()){
    const row=after.rows[i]
    assert.equal(Stride.match(text)[0],row.offline,id)
    for(const key of ['offline','hybrid']){
      if(expected==='general'||before.rows[i][key]===expected||i>=30)assert.equal(row[key],expected,id)
    }
    if(row.coverage==='clarify'){
      assert.equal(expected,'general',id)
      assert.deepEqual([...row.exercises,...row.foods],[],id)
    }
  }
  assert.equal(after.rows.filter(r=>r.coverage==='clarify').length,15)
  assert.deepEqual(after.rows.filter(r=>r.expected!==r.hybrid).map(r=>r.id),['D33','P31','P34','P62','P63'])
})

test('release bundles the offline walkthrough and its synthetic Chrome evidence',()=>{
  const {errors,uniquePoses,shots}=load('day7/capture')
  assert.deepEqual(errors,[])
  assert.ok(uniquePoses>=20)
  const asset=name=>readFileSync(new URL(name,import.meta.url))
  for(const name of ['desktop-Today','clarify','progress','schedule','macros','machine','swap']){
    assert.ok(Object.hasOwn(shots,name))
    const png=asset('./evidence/day7/'+name+'.png')
    assert.equal(png.toString('ascii',1,4),'PNG')
    assert.equal(png.readUInt32BE(16),name==='desktop-Today'?2049:585)
  }
  const video=asset('./demo/stride.mp4')
  assert.equal(video.toString('ascii',4,8),'ftyp')
  assert.ok(video.indexOf('moov')>0&&video.indexOf('moov')<video.indexOf('mdat'))
  assert.ok(asset('./demo/index.html').includes('src="stride.mp4"'))
  assert.ok(read('index.html').includes('id="S13" data-state="Verified"'))
})
