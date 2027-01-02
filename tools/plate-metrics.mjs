import original from '../evaluation/day3/original/photo.js'
const round=n=>+n.toFixed(3)
const divide=(a,b)=>b?round(a/b):null
function score(rows,key,convert){
  let exact=0,meals=0,rejected=0,tp=0,fp=0,fn=0
  for(const r of rows){
    const names=list=>new Set(list.map(convert))
    const pred=names(r[key]),truth=names(r.expected)
    const correct=[...pred].filter(k=>truth.has(k)).length
    tp+=correct
    fp+=pred.size-correct
    fn+=truth.size-correct
    if(truth.size){
      meals++
      if(correct===truth.size&&correct===pred.size)exact++
    }else if(!pred.size)rejected++
  }
  return {exact,meals,controls:rows.length-meals,rejected,tp,fp,fn,
    precision:divide(tp,tp+fp),recall:divide(tp,tp+fn),f1:divide(2*tp,2*tp+fp+fn)}
}
export function metrics(rows){
  const pair=fn=>({before:fn('before'),after:fn('after')})
  const groups=rows.flatMap(r=>r.groups)
  const sides=list=>list.map(original.family).filter(k=>['chutney','sambar'].includes(k))
  const filtered=rows.map(r=>({before:sides(r.before),after:sides(r.after),expected:sides(r.expected)}))
  return {
    all:pair(key=>score(rows,key,original.family)),
    mixed:pair(key=>score(rows.filter(r=>r.expected.length>1),key,original.family)),
    strict:pair(key=>score(rows,key,x=>x)),
    sides:pair(key=>score(filtered,key,x=>x)),
    pieces:pair(key=>({groups:groups.length,exact:groups.filter(g=>g[key]===g.expected).length,
      mae:divide(groups.reduce((n,g)=>n+Math.abs(g[key]-g.expected),0),groups.length)}))
  }
}
