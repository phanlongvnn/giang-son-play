'use strict'
// Các vùng này chỉ chứa HTML từ bộ dựng của game. Giữ nút, ảnh, focus và scroll khi đổi lựa chọn.
const GSFeedback=(()=>{
 const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||typeof vfxNow!=='undefined'&&vfxNow.nhe
 const running=new WeakMap()
 function play(el,frames,duration){
  if(!el?.animate||calm())return
  running.get(el)?.cancel()
  running.set(el,el.animate(frames,{duration,easing:'ease-out'}))
 }
 function light(el){
  play(el,[{filter:'brightness(1.22) saturate(1.2)'},{filter:'none'}],245)
 }
 function paint(el){
  play(el,[{opacity:.68},{opacity:1}],145)
 }
 function fragment(html){
  const tpl=document.createElement('template')
  tpl.innerHTML=html
  return tpl.content
 }
 // Cập nhật tại chỗ các phần tử tương ứng. Không thay cả bảng khi đổi một dòng.
 function sync(parent,next){
  const old=Array.from(parent.childNodes),fresh=Array.from(next.childNodes)
  fresh.forEach((node,i)=>{
   const prev=old[i]
   if(!prev){parent.append(node);return}
   if(prev.nodeName!==node.nodeName){prev.replaceWith(node);return}
   if(node.nodeType!==1){if(prev.nodeValue!==node.nodeValue)prev.nodeValue=node.nodeValue;return}
   for(const key of prev.getAttributeNames())if(!node.hasAttribute(key))prev.removeAttribute(key)
   for(const key of node.getAttributeNames())if(prev.getAttribute(key)!==node.getAttribute(key))prev.setAttribute(key,node.getAttribute(key))
   sync(prev,node)
   if(node.tagName==='SELECT')prev.selectedIndex=node.selectedIndex
  })
  old.slice(fresh.length).forEach(el=>el.remove())
 }
 function plan(body,buttons){
  if(!modal.open||!modal.matches('.commandRoom'))return false
  const content=modal.querySelector('.body'),bar=modal.querySelector('.actions')
  if(!content||!bar)return false
  hideHint()
  const top=modal.scrollTop
  sync(content,fragment(body))
  sync(bar,fragment(buttons))
  modal.scrollTop=top
  light(content.querySelector('.planList .picked'))
  paint(content.querySelector('.planMap>svg>g'))
  return true
 }
 function scout(html){
  const nav=root.querySelector('.scoutNav')
  if(!nav)return false
  hideHint()
  const panel=nav.parentElement
  const current=panel.closest('article')
  const top=current.scrollTop
  nav.querySelectorAll('button').forEach((b,i)=>{
   b.classList.toggle('picked',i===scoutTab)
   b.setAttribute('aria-pressed',String(i===scoutTab))
  })
  if(scoutTab===5&&panel.querySelector('.rankTable')){
   const next=fragment(html)
   sync(nav.nextElementSibling,next.firstElementChild)
   sync(panel.querySelector('.shortList'),next.querySelector('.shortList'))
   paint(panel.querySelector('.rankTable'))
   return true
  }
  while(nav.nextSibling)nav.nextSibling.remove()
  const next=fragment(html)
  const parts=Array.from(next.children)
  panel.append(next)
  current.scrollTop=top
  light(nav.querySelector('.picked'))
  parts.slice(0,10).forEach(paint)
  return true
 }
 function market(right,id){
  const detail=root.querySelector('.detail')
  if(!detail)return false
  hideHint()
  const list=root.querySelector('.marketList')
  list.querySelectorAll('.recruit').forEach(el=>{
   const picked=el.dataset.recruit===String(id)
   el.classList.toggle('picked',picked)
   el.setAttribute('aria-pressed',String(picked))
  })
  sync(detail,fragment(right).firstElementChild)
  const picked=list.querySelector('.picked')
  light(picked)
  paint(detail.querySelector('.marketBio'))
  return true
 }
 function squad(content,foot,commands){
  hideHint()
  stopDrag()
  const next=fragment(content)
  const board=root.querySelector('.board')
  const left=board.parentElement
  const peer=next.querySelector('.board').parentElement
  sync(board,peer.querySelector('.board'))
  sync(left.firstElementChild,peer.firstElementChild)
  sync(left.querySelector('.bench'),peer.querySelector('.bench'))
  sync(left.nextElementSibling,peer.nextElementSibling)
  sync(root.querySelector('footer .commands'),fragment(commands))
  sync(root.querySelector('footer .footnote'),fragment((window.GSKho?.nut()||'')+foot))
  light(root.querySelector('.squadIdentity img'))
 }
 let recent
 function rankChange(){
  if(recent?.run!==run||recent.season!==game.season||game.week<recent.week||game.week>recent.week+1)return ''
  const arrow=recent.rise>0?'↑':recent.rise<0?'↓':''
  return ' · +'+recent.points+' điểm'+(arrow?' '+arrow+Math.abs(recent.rise):'')
 }
 function settled(action,before){
  if((action?.type==='result'||action?.type==='week')&&before.season===game.season&&before.competition&&game.competition){
   const old=Q.standings(before),now=Q.standings(game)
   const a=old.findIndex(r=>r.id==='player'),b=now.findIndex(r=>r.id==='player')
   if(a>=0&&b>=0&&now[b].played>old[a].played)recent={run,season:game.season,week:before.week,points:now[b].points-old[a].points,rise:a-b}
  }
  if(calm())return
  const balance=root.querySelector('.coins b')
  if(balance&&before.silver!==game.silver){
   light(balance)
   const target=game.silver,from=before.silver
   const start=performance.now()
   // Giữ nguyên số thật và kích thước ô. Số đếm chỉ là lớp phủ tạm thời.
   const span=document.createElement('span')
   span.className='uxBalance'
   span.setAttribute('aria-hidden','true')
   balance.classList.add('uxCounting')
   balance.append(span)
   function step(t){
    if(!span.isConnected)return
    const f=Math.max(0,Math.min(1,(t-start)/340))
    if(f===1){balance.classList.remove('uxCounting');span.remove();return}
    span.textContent=money(Math.round(from+(target-from)*(1-(1-f)**3)))
    requestAnimationFrame(step)
   }
   step(start)
  }
  if(action?.type==='upgrade')light(root.querySelector('.workshop .picked'))
  if(action?.type==='buy'||action?.type==='rookie-buy')light(root.querySelector('.bookSwitch h2'))
 }
 function league(heads,body,match){
  const tabs=root.querySelector('.tournament .choicesNav')
  if(!tabs)return false
  hideHint()
  sync(tabs,fragment(heads).firstElementChild)
  while(tabs.nextSibling)tabs.nextSibling.remove()
  tabs.parentElement.append(fragment(body))
  const right=tabs.parentElement.nextElementSibling
  if(right&&match){
   const next=fragment(match).firstElementChild
   if(next&&next.className===right.className)sync(right,next)
   else right.replaceWith(fragment(match))
  }
  light(tabs.querySelector('.picked'))
  paint(tabs.nextElementSibling)
  return true
 }
 function duel(names){
  if(calm()||!modal.open)return
  const layer=document.createElement('div')
  layer.className='uxDuel'
  layer.setAttribute('aria-hidden','true')
  for(const name of names){
   const b=document.createElement('b')
   b.textContent=name
   layer.append(b)
  }
  modal.append(layer)
  layer.onanimationend=e=>{if(e.target===layer)layer.remove()}
  setTimeout(()=>layer.remove(),950)
 }
 return {plan,market,scout,light,paint,settled,squad,league,duel,rankChange}
})()
