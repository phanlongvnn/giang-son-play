'use strict'
const tierNames=['Thường','Hiếm','Sử thi','Huyền thoại']
const cardStats={hp:['Máu','heart'],attack:['Công','attack'],armor:['Giáp','armor'],attackRate:['Tốc đánh','speed']}
const statKey=key=>key==='luc'?'attack':key
const roleSlot={passive_pool:0,active_pool:1,ultimate_pool:2}
const skillSlots=['Nội tại','Chủ động','Tuyệt chiêu']
function rankText(v){
 if(typeof v==='string')return v
 if(!v)return ''
 const pct=n=>fmt(n*100)+'%',sec=n=>fmt(n)+' giây'
 const words={
  extraArrowCount:n=>'Thêm '+n+' mũi',eachArrowAttackCoefficient:n=>pct(n)+' công mỗi mũi',
  extraTargets:n=>'Thêm '+n+' mục tiêu',eachTargetAttackCoefficient:n=>pct(n)+' công mỗi mục tiêu',
  slowFraction:n=>'Làm chậm '+pct(n),slowSeconds:sec,movementLockSeconds:n=>'Giữ chân '+sec(n),
  primaryAttacksPerTrigger:n=>'Mỗi '+n+' đòn',attackCoefficient:n=>pct(n)+' công',internalCooldownSeconds:n=>'Hồi '+sec(n),
  shieldMaxHpFraction:n=>'Khiên '+pct(n)+' máu',shieldSeconds:sec,retreatPixels:n=>'Lùi '+n,
  waveDamageFactors:a=>a.map(pct).join(' / '),waveSpacingSeconds:n=>'Cách '+sec(n),
  fieldSeconds:sec,radiusPixels:n=>'Bán kính '+n,damageCoefficientPerSecond:n=>pct(n)+' công/giây'
 }
 return Object.entries(v).map(([k,n])=>words[k]?.(n)).filter(Boolean).join(' · ')
}
function statCardPreview(f,o){
 const people=statGroup(f),before=Q.resolved(f,people),after=Q.resolved({...f,statCards:[...(f.statCards||[]),o]},people)
 return (o.stat==='attackRate'?['attackRate','moveSpeed']:[statKey(o.stat)]).map(k=>{
  const name=cardStats[k]?.[0]||'Tốc chạy',unit=k==='attackRate'?'/s':''
  const delta=before[k]===after[k]?' · Chưa đổi':' → <b>'+fmt(after[k])+unit+'</b>'
  return '<span>'+name+' '+fmt(before[k])+unit+delta+'</span>'
 }).join('')
}

let deckState
// Entry points used by the season, dossier, keyboard and the original inline actions.
function cards(first,chosen=-1){return draftDeck.open(first,chosen)}
function chooseOffer(i){draftDeck.choose(i)}
function acceptOffer(){draftDeck.take()}
function rollOffer(){draftDeck.roll()}
function readOffer(i){draftDeck.read(i)}
function validOffer(){return draftDeck.valid()}
function optionInfo(p,c,o){return draftDeck.info(p,c,o)}

const draftDeck=(()=>{
 const script=document.currentScript?.src
 const base=script&&!script.startsWith('blob:')?script:document.baseURI
 const link=document.createElement('link')
 link.rel='stylesheet'
 link.href=new URL('draft-cards.css',base).href
 if(![...document.querySelectorAll('link[rel=stylesheet]')].some(l=>l.href===link.href))document.head.append(link)

 const statArt={hp:'mau',attack:'cong',armor:'giap',attackRate:'toc'}
 const warm=()=>{for(const name of new Set([...Object.values(statArt),'trong'])){const img=new Image();img.src=new URL('the/'+name+'.webp',base).href;img.decode?.().catch(()=>{})}}
 ;(window.requestIdleCallback||(fn=>setTimeout(fn,1500)))(warm,{timeout:6000})
 const highlight=text=>GSSkillTooltip.highlight(text)
 const sound=(name,o)=>{if(typeof cardSound==='object')cardSound.play(name,o)}
 const hush=()=>{if(typeof cardSound==='object')cardSound.stop()}
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||s?.motion===false
 const inside=d=>!!d&&modal.open&&modal.classList.contains('upgradeDeck')&&modal.contains(d.deck)&&d===deckState
 const get=sel=>modal.querySelector(sel)
 const focus=el=>el?.focus({preventScroll:true})
 const image=src=>'<img alt="" draggable="false" src="'+attr(src)+'">'
 const text=t=>String(t??'').trim()
 const svg=(path,box='0 0 24 24')=>`<svg viewBox="${box}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="bevel" stroke-linecap="square"><path d="${path}"/></svg>`
 const tick=svg('M3 12l6 6L21 6')
 const refresh=svg('M21 4v6h-6M3 20v-6h6M4 9a8.5 8.5 0 0 1 14-3l3 4M20 15a8.5 8.5 0 0 1-14 3l-3-4')
 const plate=key=>image(new URL('the/'+key+'.webp',base).href)

 const kheFillers={BK16:'th_ren_a',BK17:'th_nhanh',BK36:'th_ren_u',BK37:'th_nen'}
 function branchImages(p,c,o,branch){
  const id=branch?.id||o.id
  const images=[]
  if(/^khe_th_[apu][ab]$/.test(id)||(branch&&!branch.filler&&/^BK\d+$/.test(id))){
   images.push(image(id+'.webp'))
  }else if(branch){
   const file=branch.filler?(kheFillers[id]||id.replace(/^[a-z]+_/,'')):id
   images.push(image('../../../pc/approved-screens/doi-hinh/branches/'+encodeURIComponent(file)+'.webp'))
  }
  images.push(skillImage(p,roleSlot[c.kind]??2))
  return {art:images.shift(),fallback:images}
 }
 function concise(value){
  return value.replace(/(\d+%) Công mỗi giây/g,'$1 Công/s')
   .replace(/(\d+%) Công mỗi nhịp, (\d+) nhịp/g,'$1 Công/nhịp × $2')
   .replace(/\.$/,'')
 }
 function info(p,c,o){
  if(o.type==='stat'){
   const k=statKey(o.stat),title=cardStats[k][0],tone=o.rarity
   const value='+'+fmt(o.flat?o.value:o.value*100)+(o.flat?'':'%')
   const desc={hp:'Chịu thêm sát thương trước khi gục.',attack:'Tăng sức mạnh đòn đánh.',armor:'Giảm sát thương phải nhận.',attackRate:'Đánh và di chuyển nhanh hơn.'}[k]
   const detail=statCardPreview(p.source,o)
   return {title,value,grade:tierNames[tone],tone,desc,detail,stat:true,
    art:plate(statArt[k]),fallback:[ink(cardStats[k][1])],
    more:detail.includes('Chưa đổi')?'Mức tăng được cộng dồn trước khi làm tròn.':''}
  }
  const branch=Q.unitCards(p.source||p)?.find(v=>v.id===o.id)
  const rank=o.rank||1,previous=p.source.upgrades?.[o.id]??rank-1
  const grade=previous?'Bậc '+previous+' → '+rank:(o.maxRank??branch?.maxRank)>1?'Bậc '+rank:''
  const effect=rankText(branch?.rankEffects?.[rank-1]??o.effect)
  const old=rankText(branch?.rankEffects?.[previous-1])
  const title=text(o.name||branch?.name)
  const {art,fallback}=branchImages(p,c,o,branch)
  const gain=text(o.gain??branch?.gain),loss=text(o.loss??branch?.loss)
  const description=text(o.description||branch?.behavior).replace(/(?:gói )?\bdamage\b/g,'sát thương')
  const [lead,...rest]=description.split(/(?<=[.!?])\s+/u)
  // Some offers carry the numbers in a second sentence instead of rankEffects.
  let value=branch?.headline||effect
  if(!value&&rest.length&&/\d/.test(rest[0]))value=rest.shift()
  if(value===lead)value=''
  const detail=[rest.join(' '),old&&effect&&old!==effect?old+' → '+effect:'',
   o.conditionAndLimit||branch?.conditionAndLimit].filter(t=>t&&t!==value&&t!==lead)
  if(gain&&loss&&value&&(gain.includes(value)||loss.includes(value)))value=''
  const more=highlight([...new Set(detail)].join(' · '))
  return {title,grade,value:concise(value),art,fallback,desc:branch?.summary||lead,detail:more,more,gain,loss,tone:'Skill'}
 }

 function face(o,i){
  const grade=o.grade?`<span class="dcGrade">${o.stat?'<i aria-hidden="true">'+'◆'.repeat(o.tone+1)+'</i>':''}${attr(o.grade)}</span>`:''
  const trade=o.gain&&o.loss
  const result=o.value?`<span class="dcValue">${o.stat?attr(o.value):highlight(o.value)}</span>`:''
  const summary=trade?`<span class="dcTrade"><span><b>Được</b> ${highlight(o.gain)}</span><span><b>Mất</b> ${highlight(o.loss)}</span></span>`:
   o.stat?`<span class="dcForecast">${o.detail}</span>`:''
  const desc=o.stat||trade&&([o.gain,o.loss].includes(o.desc)||/^Được\b/.test(o.desc))?'':o.desc
  const copy=desc?`<span class="dcSentence">${highlight(desc)}</span>`:''
  const label=[i+1,o.title,o.grade,desc,o.value,trade?'Được '+o.gain+'. Mất '+o.loss:'',
   o.stat?o.detail.replace(/<[^>]*>/g,' '):''].filter(Boolean).join('. ')
  return `<div class="dcSlot">
   <button type="button" class="offer tone${o.tone}" aria-pressed="false" aria-keyshortcuts="${i+1}" aria-label="${attr(label)}">
    <span class="dcBack dcSide" aria-hidden="true"></span>
    <span class="dcFront dcSide">
     <span class="dcFrame">
      <span class="dcArt ${o.stat?'dcStat dcBranch':'dcBranch'}" aria-hidden="true">${o.art}</span>
      <kbd aria-hidden="true">${i+1}</kbd>
      <span class="dcBand"><span class="dcName">${attr(o.title)}</span></span>
      <span class="dcCopy">
       ${grade}<span class="dcLines">${copy}${result}${summary}</span>
      </span>
      <span class="dcEdge" aria-hidden="true"></span>
     </span>
     <span class="dcCheck" aria-hidden="true">${tick}</span>
     <span class="dcSeal" aria-hidden="true">Đã nhận</span>
    </span>
   </button>
  </div>`
 }
 function identity(p,queue){
  const ids=[...new Set(queue.map(x=>x.id))]
  const name=ids.length>1?`<select aria-label="Đấu sĩ chờ nhận thẻ" title="${attr(p.name)}">${ids.map(id=>
   `<option value="${id}"${id===p.id?' selected':''}>${attr(me(id).name)}</option>`).join('')}</select>`:
   '<strong>'+attr(p.name)+'</strong>'
  return `<div class="dcWho">${portrait(p,'dcPortrait')}<div>${name}<span>${attr(p.type)}</span></div></div>`
 }
 function controls(c,branch){
  const fee=gameCost(),left=silver()-fee,locked=c.rerolled||left<0
  const roll=c.rerolled?'Đã đổi bộ':left<0?'Thiếu '+money(-left):'Đổi bộ · '+money(fee)
  return `${branch?'':`<span class="dcWallet">${badge('purse',money(silver()))}</span>`}
   ${branch?'':`<button type="button" class="jade dcRoll" ${locked?'disabled':''} aria-label="${attr(left<0&&!c.rerolled?'Đổi bộ · '+roll:roll)}">${refresh}${roll}</button>`}
   <button type="button" class="red takeOffer" disabled>Nhận thẻ</button>`
 }

 function open(first,chosen,continuing=false){
  const prev=deckState
  // season.pickCard re-enters cards() synchronously, after saveGame and render.
  if(prev?.phase==='saving'){prev.next=first;return}
  if(prev?.phase==='leaving'&&inside(prev))return
  const queue=cardQueue(),c=queue.find(v=>v.id===first)||queue[0]
  if(!c)return pop('Thẻ phát triển',note('Đã chọn hết thẻ hiện có.'))
  if(dirty())return toastInBook('Áp dụng hoặc hủy nháp đội hình trước.')
  const p=me(c.id),opts=c.options.map(o=>optionInfo(p,c,o))
  const slot=skillSlots[roleSlot[c.kind]],special=opts.every(o=>o.gain&&o.loss)
  const kind=c.kind==='stat'?'chỉ số':special?'Tuyệt Học':slot?.toLowerCase()||'kỹ năng'
  const d=deckState={c,opts,chosen:-1,rev,run,person:p.source.id,snapshot:JSON.stringify(c.options),
   phase:'opening',motion:[],hover:-1,keyboard:-1,reduced:reduced()}
  const body=`<div class="dcGlass" aria-hidden="true"></div>
   <div class="dcScene" aria-hidden="true"></div>
   <div class="offerDeck" role="group" aria-label="Chọn một thẻ">${opts.map(face).join('')}</div>
   <div class="deckRead" aria-live="polite" aria-atomic="true"></div>
   <div class="dcError" role="alert"></div>`
  pop('Chọn thẻ '+kind,body,controls(c,special),'wide upgradeDeck',back)
  window.GSInsights?.offer(game,p.source,c)
  d.deck=get('.offerDeck')
  d.items=[...d.deck.querySelectorAll('.offer')]
  const header=get('header'),title=get('#dialog-title'),leave=get('.cross')
  header.insertAdjacentHTML('afterbegin',identity(p,queue))
  const meta=[special&&slot,'Mốc cấp '+c.level,'Còn '+queue.length+' lượt'].filter(Boolean)
  title.insertAdjacentHTML('afterend',`<div class="dcMeta">${meta.join('<i aria-hidden="true"></i>')}</div>`)
  title.tabIndex=-1
  leave.innerHTML='Để sau '+svg('M5 5l14 14M19 5L5 19')
  leave.removeAttribute('data-tip')
  leave.setAttribute('aria-label','Để sau · Esc')
  leave.setAttribute('aria-keyshortcuts','Escape')
  const person=get('.dcWho select')
  if(person)person.onchange=()=>{if(inside(d)&&d.phase==='ready')open(+person.value,-1,true)}
  if(!special)get('.dcRoll').onclick=rollOffer
  get('.takeOffer').onclick=acceptOffer
  d.items.forEach((el,i)=>{
   const art=el.querySelector('.dcArt')
   art.addEventListener('error',()=>{
    const fallback=opts[i].fallback.shift()
    if(!fallback)return
    art.className='dcArt dcBranch'
    art.innerHTML=fallback
   },true)
   el.onclick=()=>{if(inside(d))choose(i)}
   el.onpointerenter=()=>{
    d.hover=i
    preview(d)
    if(d.phase==='ready'&&i!==d.chosen&&performance.now()-d.readyAt>120)brush(d)
   }
   el.onpointerleave=()=>{d.hover=-1;preview(d)}
   el.onfocus=()=>{if(el.matches(':focus-visible')){d.keyboard=i;read(i)}}
   el.onblur=()=>{d.keyboard=-1;preview(d)}
  })
  modal.classList.toggle('dcStill',d.reduced)
  modal.classList.toggle('dcLite',navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2)
  focus(title)
  fit(d)
  document.fonts.ready.then(()=>{if(inside(d))fit(d)})
  const waiting=[d.deck,get('header'),get('.actions')]
  waiting.forEach(el=>{el.style.visibility='hidden'})
  const ready=Promise.all([...d.deck.querySelectorAll('img')].map(img=>img.decode().catch(()=>{})))
  Promise.race([ready,new Promise(go=>setTimeout(go,250))]).then(()=>{
   if(!inside(d))return
   waiting.forEach(el=>{el.style.visibility=''})
   if(d.phase==='opening')deal(d,continuing,chosen)
  })
 }

 function fit(d){
  for(const el of d.items){
   const band=el.querySelector('.dcBand'),name=band.querySelector('.dcName')
   name.style.removeProperty('font-size')
   const width=band.clientWidth-2*parseFloat(getComputedStyle(band).paddingLeft)
   if(name.scrollWidth>width){
    const size=parseFloat(getComputedStyle(name).fontSize)*width/name.scrollWidth
    name.style.fontSize=size+'px'
   }
   const box=el.querySelector('.dcCopy'),line=box.querySelector('.dcSentence')
   const o=d.opts[d.items.indexOf(el)]
   if(line)line.hidden=false
   o.extended=false
   el.removeAttribute('data-fit')
   for(const mode of ['tight','dense','long']){
    if(box.scrollHeight<=box.clientHeight+1)break
    el.dataset.fit=mode
   }
   // For especially long authored descriptions keep the title and trade-off
   // intact. Show the full sentence in the reading area, also on focus.
   if(line&&box.scrollHeight>box.clientHeight+1){
    o.extended=true
    line.hidden=true
   }
  }
 }
 function preview(d){
  if(!inside(d)||d.phase!=='ready')return
  read(d.hover>=0?d.hover:d.keyboard>=0?d.keyboard:d.chosen)
 }
 function read(i){
  const d=deckState
  if(!inside(d)||d.phase!=='ready')return
  const o=d.opts[i],box=get('.deckRead'),selected=d.opts[d.chosen]
  const extra=item=>[item?.extended&&highlight(item.desc),item?.more].filter(Boolean).join(' · ')
  const line=item=>'<span><b>'+attr(item.title)+'</b> '+extra(item)+'</span>'
  const pinned=extra(selected),preview=extra(o)
  box.innerHTML=pinned?line(selected):''
  if(preview&&preview!==pinned)box.insertAdjacentHTML('beforeend',line(o))
  box.classList.remove('dcVerbose')
  if(box.scrollHeight>box.clientHeight+1)box.classList.add('dcVerbose')
  if(box.children.length>1&&box.scrollHeight>box.clientHeight+1)box.innerHTML=line(o)
 }
 function brush(d){
  const now=performance.now()
  if(now-(d.brushed||0)<70)return
  d.brushed=now
  sound('re',{gain:.22})
 }
 function choose(i){
  const d=deckState
  if(!inside(d)||d.phase!=='ready'||!d.items[i])return
  if(d.chosen!==i)sound('chon',{gain:.75,rate:[.96,1,1.04][i]})
  d.chosen=i
  d.deck.classList.add('dcPicked')
  d.items.forEach((el,n)=>el.setAttribute('aria-pressed',String(n===i)))
  get('.takeOffer').disabled=false
  get('.dcError').textContent=''
  read(i)
 }
 function error(message){
  get('.feedback')?.remove()
  get('.dcError').textContent=message
 }
 function valid(){
  const d=deckState
  if(!inside(d)||!['ready','confirm'].includes(d.phase))return false
  const c=cardQueue().find(x=>x.id===d.c.id)
  if(d.rev===rev&&d.run===run&&d.person===me(d.c.id)?.source.id&&c&&c.level===d.c.level&&
    c.kind===d.c.kind&&!!c.rerolled===!!d.c.rerolled&&JSON.stringify(c.options)===d.snapshot)return true
  error('Bộ thẻ đã thay đổi. Hãy mở lại.')
  return false
 }
 function back(){
  const d=deckState
  if(!inside(d))return
  if(d.phase==='confirm')return cancelRoll(d)
  if(d.phase==='opening')return finishDeal(d)
  if(d.phase!=='ready')return
  sound('rut',{gain:.4})
  close(d)
 }
 function close(d){
  d.phase='closed'
  modalBack=null
  dismiss()
  if(!lastSource?.isConnected)focus(root.querySelector('button[onclick="cards()"],nav [aria-current="page"]'))
 }
 function roll(){
  const d=deckState
  if(d?.phase!=='ready'||!get('.dcRoll')||!valid()||d.c.rerolled)return
  const fee=gameCost()
  if(silver()<fee)return error('Thiếu '+money(fee-silver()))
  d.phase='confirm'
  modal.insertAdjacentHTML('beforeend',`<div class="dcConfirm" role="alertdialog" aria-modal="true" aria-labelledby="dcQuestion" aria-describedby="dcPrice">
   <section><h2 id="dcQuestion">Đổi cả bộ thẻ?</h2>
   <p id="dcPrice">Còn ${money(silver()-fee)} sau khi đổi.<br>Chỉ đổi một lần ở mốc này. Thẻ mới có thể trùng thẻ cũ.</p>
   <button type="button" class="jade">Hủy</button><button type="button" class="red">Đổi · ${money(fee)}</button></section></div>`)
  const [cancel,pay]=modal.querySelectorAll('.dcConfirm button')
  cancel.onclick=()=>cancelRoll(d)
  pay.onclick=()=>{
   if(!inside(d)||d.phase!=='confirm')return
   cancelRoll(d)
   if(!valid()||d.c.rerolled)return
   if(fee!==gameCost())return error('Giá đổi đã thay đổi. Hãy mở lại.')
   if(silver()<fee)return error('Thiếu '+money(fee-silver()))
   save(d,-1)
  }
  focus(cancel)
  for(const el of modal.querySelectorAll(':scope > header,:scope > .body,:scope > .actions'))el.inert=true
 }
 function cancelRoll(d){
  if(!inside(d)||d.phase!=='confirm')return
  get('.dcConfirm').remove()
  for(const el of modal.querySelectorAll(':scope > [inert]'))el.inert=false
  d.phase='ready'
  focus(get('.dcRoll'))
 }
 function take(){
  const d=deckState
  if(d?.phase==='ready'&&d.items[d.chosen]&&valid())save(d,d.chosen)
 }

 function save(d,index){
  // Saving redraws the whole screen underneath and blocks for a few hundred ms.
  // Do it while the stamped card rests in the centre, so no motion is cut.
  // Input stays locked and pickCard runs exactly once. Leaving before the stamp
  // keeps the turn unspent.
  d.phase='saving'
  get('.dcError').textContent=''
  const controls=[...modal.querySelectorAll('button,select')].filter(el=>!el.disabled)
  for(const el of controls)el.disabled=true
  const more=index<0||cardQueue().length>1
  const leaving=depart(d,index,more)
  const commit=()=>{
   let failure
   try{pickCard(index,d.c.id)}catch(err){failure=err}
   const queue=cardQueue(),same=queue.find(x=>x.id===d.c.id&&x.level===d.c.level)
   const committed=run===d.run&&rev!==d.rev&&(index<0?same?.rerolled:!same)
   if(!committed){
    leaving.anim.forEach(a=>a.cancel())
    hush()
    d.items.forEach(el=>{el.parentElement.style.zIndex=''})
    for(const el of controls)el.disabled=false
    d.phase='ready'
    if(inside(d))error(get('.feedback')?.textContent||failure?.message||'Chưa lưu được thẻ. Hãy thử lại.')
    return
   }
   // render() closed the dialog, leaving its nodes intact. Restore it in the
   // same task so no frame of the underlying home screen leaks between deals.
   if(!modal.contains(d.deck)||!modal.classList.contains('upgradeDeck')){d.phase='closed';return}
   d.phase='leaving'
   modalBack=back
   modal.classList.add('dcBusy')
   if(!modal.open)modal.showModal()
   focus(get('#dialog-title'))
   const next=queue.length>0
   leaving.finally(()=>{
    d.phase='closed'
    if(!inside(d))return
    if(next&&run===d.run)return open(d.next??d.c.id,-1,true)
    close(d)
   })
  }
  const hold=d.reduced?100:index<0?0:555
  setTimeout(async()=>{
   leaving.anim.forEach(a=>{if(a.playState==='running')a.pause()})
   // Lưu chặn luồng chính vài trăm ms. Chờ lệnh dừng lên màn đã, không thì thẻ mờ tiếp trong lúc lưu rồi bật sáng lại.
   await Promise.race([new Promise(go=>requestAnimationFrame(()=>requestAnimationFrame(go))),new Promise(go=>setTimeout(go,150))])
   commit()
   requestAnimationFrame(()=>requestAnimationFrame(()=>leaving.anim.forEach(a=>{if(a.playState==='paused')a.play()})))
  },hold)
 }
 function play(el,frames,duration,delay=0,fill='both'){
  // Ease each interval separately, keeping the flip and seal at their intended times.
  return el.animate(frames.map(f=>({easing:'ease-out',...f})),{duration,delay,fill})
 }
 const done=animations=>Promise.all(animations.map(a=>a.finished.catch(()=>{})))
 // Blur the live view independently of the wash, so its sharp text never
 // shines through a second, translucent copy of the same view.
 function veil(list,enter,time,delay=0){
    const ramp=(el,from,to)=>list.push(play(el,enter?[from,to]:[to,from],time,delay,enter?'backwards':'both'))
  ramp(get('.dcScene'),{opacity:0},{opacity:1})
  ramp(get('.dcGlass'),{opacity:0},{opacity:1})
 }
 function flip(el,fromBack,time,delay,fill){
  const angles=fromBack?[180,164,-5,0]:[0,12,179,180]
  return ['.dcFront','.dcBack'].map((sel,side)=>play(el.querySelector(sel),angles.map((angle,j)=>({
   offset:[0,.28,.8,1][j],easing:'ease-in-out',transform:`perspective(1100px) rotateY(${angle-side*180}deg)`
  })),time,delay,fill))
 }
 function deal(d,continuing,chosen){
  const motion=d.motion
  const fade=(el,time)=>motion.push(play(el,[{opacity:0},{opacity:1}],d.reduced?100:time,0,'backwards'))
  if(!continuing)veil(motion,true,d.reduced?100:310)
  fade(get('header'),260)
  fade(get('.actions'),350)
  d.deck.classList.add('dcDealing')
  if(d.reduced)sound('dat',{gain:.5})
  d.items.forEach((el,i)=>{
   const slot=el.parentElement,side=i-(d.items.length-1)/2
   if(d.reduced)return fade(slot,100)
   const tilt=side*6-2,delay=i*90,rate=[.94,1,1.07][i%3]
   sound('bay',{at:(delay+40)/1000,gain:.5,rate})
   sound('dat',{at:(delay+535)/1000,gain:.5,rate})
   motion.push(play(slot,[
    {opacity:0,transform:`translate(${-side*34}%,89vh) rotate(${tilt}deg) scale(.71)`},
    {opacity:1,transform:`translate(${-side*13}%,14vh) rotate(${tilt}deg) scale(.9)`,offset:.28},
    {opacity:1,transform:'translateY(-1.6vh) scale(1.014)',offset:.8},
    {opacity:1,transform:'none'}
   ],680,delay,'backwards'),...flip(el,true,680,delay,'backwards'))
  })
  d.preselect=chosen
  done(motion).then(()=>finishDeal(d,true))
 }
 function finishDeal(d,landed){
  if(!inside(d)||d.phase!=='opening')return
  if(!landed){hush();sound('dat',{gain:.6})}
  for(const el of [d.deck,get('header'),get('.actions')])el.style.visibility=''
  d.phase='ready'
  d.readyAt=performance.now()
  d.motion.forEach(a=>a.cancel())
  d.motion=[]
  d.deck.classList.remove('dcDealing')
  if(d.preselect>=0)choose(d.preselect)
  else preview(d)
 }
 function depart(d,index,next){
  // Con dấu chạm thẻ ở 466 ms. Mẫu 'dau' có đỉnh ở 87 ms.
  if(index<0)sound('doi',{gain:.85})
  else{
   const stamp=d.reduced?0:.379
   if(!d.reduced)sound('rut',{gain:.5})
   sound('dau',{at:stamp,gain:1.05})
   sound('nhan',{at:stamp+.13,gain:.42})
  }
  const anim=[],fade=(el,time,delay=0)=>anim.push(play(el,[{opacity:1},{opacity:0}],time,delay))
  if(d.reduced){
   for(const el of [d.deck,get('header'),get('.actions'),get('.deckRead')])fade(el,100)
   if(!next)fade(get('.dcScene'),100)
   return Object.assign(done(anim),{anim})
  }
  const reroll=index<0
  fade(get('.deckRead'),130)
  fade(get('.actions'),180)
  fade(get('header'),reroll?200:320)
  if(!next)veil(anim,false,260,580)
  d.items.forEach((el,i)=>{
   const slot=el.parentElement,side=i-(d.items.length-1)/2
   if(reroll){
    anim.push(...flip(el,false,270,36*i,'both'),play(slot,[
     {transform:'none',opacity:1},
     {transform:'translateY(-3vh) scale(.95)',opacity:1,offset:.48},
     {transform:`translate(${side*14}%,-68vh) rotate(${side*9}deg) scale(.63)`,opacity:0}
    ],415,36*i))
   }else if(i!==index){
    anim.push(play(slot,[{opacity:1,transform:'none'},{opacity:0,transform:`translateY(10vh) rotate(${side*6}deg) scale(.9)`}],330))
   }else{
    const r=slot.getBoundingClientRect()
    const center=`translate(${innerWidth/2-r.left-r.width/2}px,${innerHeight/2-r.top-r.height/2}px)`
    slot.style.zIndex=4
    anim.push(play(slot,[
     {transform:'none',opacity:1},
     {transform:center+' scale(1.037)',opacity:1,offset:.42},
     {transform:center+' scale(1)',opacity:1,offset:.53},
     {transform:center+' scale(1.02)',opacity:1,offset:.72},
     {transform:center+' translateY(-3vh) scale(.92)',opacity:0}
    ],840),play(el.querySelector('.dcSeal'),[
     {transform:'rotate(-18deg) scale(2.1)',opacity:0},
     {transform:'rotate(-11deg) scale(.94)',opacity:1,offset:.67},
     {transform:'rotate(-11deg) scale(1)',opacity:1}
    ],210,325))
   }
  })
  return Object.assign(done(anim),{anim})
 }
 function block(e){e.preventDefault();e.stopImmediatePropagation()}
 function key(e){
  const d=deckState
  if(!inside(d)||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
  if(d.phase==='saving'||d.phase==='leaving')return block(e)
  if(e.repeat&&['Enter',' ','Escape','1','2','3'].includes(e.key))return block(e)
  if(d.phase==='opening'){block(e);finishDeal(d);return}
  if(e.key==='Escape'){block(e);back();return}
  if(e.key==='Tab'){
   const scope=d.phase==='confirm'?get('.dcConfirm'):modal
   const list=[...scope.querySelectorAll('button:enabled,select:enabled')]
   const i=list.indexOf(document.activeElement)
   block(e)
   focus(list[i<0?(e.shiftKey?list.length-1:0):(i+(e.shiftKey?-1:1)+list.length)%list.length])
   return
  }
  if(d.phase!=='ready'||e.target.matches?.('select,input,textarea'))return
  const i=d.items.indexOf(e.target)
  if(/^[123]$/.test(e.key)){
   const k=Number(e.key)-1
   block(e);focus(d.items[k]);choose(k)
  }else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   const dir=['ArrowRight','ArrowDown'].includes(e.key)?1:-1,n=d.items.length
   block(e);focus(d.items[i<0?(d.chosen>=0?d.chosen:dir>0?0:n-1):(i+dir+n)%n]);brush(d)
  }else if(e.key==='Enter'&&i>=0){
   block(e)
   if(d.chosen===i)take()
   else choose(i)
  }
 }
 window.addEventListener('keydown',key,true)
 modal.addEventListener('cancel',e=>{if(inside(deckState)){block(e);back()}},true)
 modal.addEventListener('click',e=>{
  const d=deckState
  if(!inside(d))return
  if(d.phase==='opening'){block(e);finishDeal(d)}
  else if(d.phase==='saving'||d.phase==='leaving'||e.detail>1)block(e)
 },true)
 window.addEventListener('resize',()=>{
  const d=deckState
  if(inside(d)){fit(d);preview(d)}
 })
 return {open,choose,read,valid,take,roll,info}
})()
