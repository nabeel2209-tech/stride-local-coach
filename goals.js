const GoalManager=(()=>{
  const limit=3
  function count(state){return state.goals.filter(g=>!g.demo).length}
  function canAdd(state){return state.developer||count(state)<limit}
  function add(state,goal){
    if(!canAdd(state))return false
    state.goals=state.goals.filter(g=>!g.demo)
    state.active=state.goals.push(goal)-1
    return true
  }
  function archive(state,index,demo){
    if(!state.goals[index]||state.goals[index].demo)return
    state.archived??=[]
    state.archived.push(state.goals.splice(index,1)[0])
    if(!state.goals.length)state.goals=[demo]
    if(index<state.active)state.active--
    state.active=Math.min(state.active,state.goals.length-1)
  }
  function restore(state,i){
    if(state.archived?.[i]&&canAdd(state))add(state,state.archived.splice(i,1)[0])
  }
  function mode(state,enabled){
    if(!enabled&&count(state)>limit){
      const chosen=state.goals[state.active]
      const keep=state.goals.slice(0,limit)
      if(!keep.includes(chosen))keep[limit-1]=chosen
      state.archived??=[]
      state.archived.push(...state.goals.filter(g=>!keep.includes(g)))
      state.goals=keep
      state.active=keep.indexOf(chosen)
    }
    state.developer=enabled
  }
  return {count,canAdd,add,archive,restore,mode,limit}
})()
if(typeof module!=='undefined')module.exports=GoalManager
