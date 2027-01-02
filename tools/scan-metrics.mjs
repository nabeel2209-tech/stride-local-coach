import scan from '../plate-scan.js'
import {metrics} from './plate-metrics.mjs'

const sections=['Idli','Dosa','Lunch','Fried breads','Poha and upma','Samosas and roti']
function measure(rows,method){
  const converted=rows.map(row=>({expected:row.expected,before:row[method],after:row[method],groups:[]}))
  const strict=metrics(converted).strict.before
  const normalized=converted.map(row=>({...row,expected:row.expected.map(scan.family),
    before:row.before.map(scan.family),after:row.after.map(scan.family)}))
  const {all,mixed,sides}=metrics(normalized)
  return {all:all.before,mixed:mixed.before,strict,sides:sides.before}
}
export function summarize(predictions){
  const methods=['before','quick','detailed']
  const compare=rows=>Object.fromEntries(methods.map(key=>[key,measure(rows,key)]))
  const summary=compare(predictions)
  const categories=sections.map((name,i)=>{
    const ids=[0,10,16,24,29,36,40]
    const rows=predictions.slice(ids[i],ids[i+1])
    return {name,n:rows.length,...Object.fromEntries(methods.map(key=>[key,measure(rows,key).all.exact]))}
  })
  return {summary,categories,metTarget:summary.detailed.all.exact>=32&&summary.detailed.mixed.exact>=24,
    fallbacks:predictions.filter(r=>r.fallback).length}
}
