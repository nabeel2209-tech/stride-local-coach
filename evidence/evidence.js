// All records are embedded in the static HTML. No search or tracking requests.
const byId=id=>document.getElementById(id)
const all=(root,selector)=>Array.from(root.querySelectorAll(selector))
const pages=all(document,'[data-page]')
const nav=byId('navigation')
const toggle=byId('menu')
const dialog=document.querySelector('dialog')
const query=dialog.querySelector('input')
const rows=byId('results')

if(location.protocol==='file:'){
  for(const a of all(document,'[data-offline]'))a.href=a.dataset.offline
}

function setMenu(show){
  toggle.setAttribute('aria-expanded',String(show))
  nav.classList.toggle('show',show)
}
toggle.onclick=()=>{
  const opening=!nav.classList.contains('show')
  setMenu(opening)
  if(opening)nav.querySelector('[aria-current]')?.focus()
}
document.addEventListener('click',e=>{
  if(!nav.contains(e.target)&&!toggle.contains(e.target))setMenu(false)
})
document.addEventListener('focusin',e=>{
  if(!nav.contains(e.target)&&e.target!==toggle)setMenu(false)
})

function filter(select){
  const region=select.closest('[data-filter-group],[data-page]')
  const items=all(region,'[data-filter]')
  let visible=0
  for(const item of items){
    item.hidden=!!select.value&&!item.dataset.filter.split(' ').includes(select.value)
    if(!item.hidden)visible++
  }
  const total=region.querySelector('output')
  if(total)total.textContent=visible+' of '+items.length
}
for(const select of all(document,'main select')){
  filter(select)
  select.onchange=()=>filter(select)
}

function route(focus){
  const target=byId(location.hash.slice(1))
  const page=target?.closest('[data-page]')||byId('overview')
  const item=target?.closest('[data-page]')?target:page
  setMenu(false)
  for(const view of pages)view.hidden=view!==page
  for(const a of all(nav,'nav a')){
    if(a.hash==='#'+page.id)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  document.title=page.dataset.page+' · Codex Evidence Dashboard · Stride'
  const filtered=item.closest('[data-filter][hidden]')
  if(filtered){
    const select=filtered.closest('[data-filter-group],[data-page]').querySelector('select')
    select.value=''
    filter(select)
  }
  const details=item.closest('details')
  if(details)details.open=true
  const anchor=item===page?page.querySelector('h1'):item
  if(focus){
    anchor.tabIndex=-1
    anchor.focus({preventScroll:true})
  }
  if(item===page)window.scrollTo(0,0)
  else anchor.scrollIntoView({block:'start'})
}
window.addEventListener('hashchange',()=>route(true))
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]')
  if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  if(dialog.open)dialog.close()
  if(link.hash==='#content'){
    e.preventDefault()
    byId('content').focus()
  }else if(link.hash===location.hash){
    e.preventDefault()
    route(true)
  }
})

const index=pages.flatMap(page=>[page,...all(page,'[data-name]')].map(el=>{
  const title=el.dataset.name||page.dataset.page
  const body=el.matches('[data-page],[data-filter-group]')?'':el.textContent
  return {id:el.id,section:page.dataset.page,title,text:(title+' '+body).toLowerCase()}
}))
function search(){
  const q=query.value.toLowerCase().trim()
  const hits=index.filter(item=>q?item.text.includes(q):item.title===item.section)
  rows.replaceChildren()
  dialog.querySelector('[role=status]').textContent=q?hits.length+' results':'Dashboard sections'
  for(const hit of hits){
    const a=document.createElement('a')
    a.href='#'+hit.id
    if(hit.title!==hit.section){
      const small=document.createElement('small')
      small.textContent=hit.section
      a.append(small)
    }
    a.append(hit.title)
    rows.append(a)
  }
  if(!hits.length)rows.textContent='No matches. Try “meal”, “S14” or a short commit hash.'
  rows.scrollTop=0
}
function startSearch(){
  query.value=''
  search()
  dialog.showModal()
  query.focus()
}
query.oninput=search
query.onkeydown=e=>{
  if(e.key==='Enter')rows.querySelector('a')?.click()
  if(e.key==='ArrowDown'){e.preventDefault();rows.querySelector('a')?.focus()}
}
byId('find').onclick=startSearch
dialog.querySelector('button').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
document.addEventListener('keydown',e=>{
  if(dialog.open)return
  if(e.key==='Escape'&&nav.classList.contains('show')){
    setMenu(false)
    toggle.focus()
  }
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,select,textarea')){
    e.preventDefault()
    startSearch()
  }
})
document.documentElement.classList.add('ready')
route(false)
