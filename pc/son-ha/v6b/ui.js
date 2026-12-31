'use strict'
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
const root=$('#game'),modal=$('#popup')
const icon=k=>`<img class="icon" src="../i-${k}.svg" alt="">`
const crest=(id,c='seal')=>id===0?BQCrest.svg(s.crest,c,'Huy hiệu '+(s.season?attr(game.name):'Long Vân')):`<img class="${c}" alt="" src="../../../pc/approved-home/${GSHomeTeamLogos['Phủ '+clubs[id]]||(clubs[id]==='Đông Sơn'&&GSHomeTeamLogos['Phủ Đông Quan'])||Object.values(GSHomeTeamLogos)[id-1]}">`
// Mặt theo người (face 1..34 do game60 gán). Mặt 1 và ảnh chung của loại quân là <mã>.webp, các mặt khác <mã>_<số>.webp.
const faceKey=p=>{const f=p.source||p;if(f.heroId==='vd-'+p.key&&/^[a-z]+$/.test(p.key))return f.heroId;const n=f.face|0;return p.key+(n>1&&n<=BQGame60.FACE_COUNT?'_'+n:'')}
const portraitURL=(p,size)=>'portraits/'+size+'/'+(p.source?.heroId==='bui-khe'||p.heroId==='bui-khe'?'bui-khe':faceKey(p))+'.webp'
const art=p=>portraitURL(p,128)
// Network-only retry. Leave blob and embedded assets to their own loader.
function retryArtURL(src){
 const u=new URL(src,document.baseURI)
 if(!/^https?:$/.test(u.protocol)||u.origin!==location.origin||u.searchParams.has('gsRetry'))return ''
 u.searchParams.set('gsRetry','1')
 return u.href
}
document.addEventListener('error',e=>{
 const img=e.target
 if(!(img instanceof HTMLImageElement)||!img.isConnected||!img.src.includes('/portraits/'))return
 const next=retryArtURL(img.src)
 if(next)img.src=next
 else if(img.src.includes('/portraits/512/'))img.src=img.src.replace('/portraits/512/','/portraits/128/')
},true)
async function decodeGameArt(img){
 try{await img.decode()}catch(err){
  const next=retryArtURL(img.src)
  if(!next)throw err
  img.src=next
  await img.decode()
 }
}
// Show the preview as soon as either layer is ready. Never delay an action for the full image.
function retirementArt(img,key){
 const base='phan-xu/'+key
 const full=new Image()
 full.decoding='async'
 full.src=base+'.webp'
 const large=decodeGameArt(full).then(()=>{
  if(img.isConnected)img.replaceWith(Object.assign(full,{className:'px-nen',alt:''}))
 })
 return new Promise(resolve=>{
  const end=()=>{clearTimeout(timer);resolve()}
  const timer=setTimeout(end,900)
  Promise.any([decodeGameArt(img),large]).then(end,end)
 })
}
const smallPortraits=new Set(['face','thumb','scoutFace','dcPortrait'])
const portrait=(p,c='face')=>`<img class="${c}" alt="" draggable="false" src="${smallPortraits.has(c)?art(p):portraitURL(p,512)}">`
const cssSprite=p=>`aspect-ratio:${(idle[p.key]||marketIdle[p.key])[0]}/200;background-image:url(../concept-v5/${p.key}.webp)`
// Bản thu nhỏ Song Kiếm còn đốm đen quanh hai lưỡi kiếm. Dùng bộ đứng 6×6 đã nạp của sân đấu.
const actor=p=>p.extra||p.key==='songkiem'?`<i class="actor combatIdle" aria-hidden="true" data-unit="${p.key}" style="aspect-ratio:1;background-image:url(../../../combat60/img/sprite/${p.key}_idle.webp)"></i>`:`<i class="actor" aria-hidden="true" data-unit="${p.key}" style="${cssSprite(p)}"></i>`
const attr=t=>String(t).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const b=(label,action,c='',hint='',extra='')=>`<button type="button" class="${c}" ${action?`onclick="${attr(action)}"`:'disabled'} ${hint&&hint!==label?`data-tip="${attr(hint)}"`:''} ${extra}>${label}</button>`
const primary=(label,action)=>b(label,action,'red')
const green=(label,action)=>b(label,action,'jade')
const row=(k,v)=>`<div class="pair rule"><span>${k}</span><b>${v}</b></div>`
const note=t=>`<p class="muted">${t}</p>`
const tag=t=>`<span class="caption">${t}</span>`
const h=t=>`<h2>${t}</h2>`
const panel=(t,c='')=>`<section class="paper stack ${c}">${t}</section>`
const split=(l,r)=>`<div class="split">${l+r}</div>`
const bar=v=>`<div class="bar"><i style="width:${v}%"></i></div>`
const empty='<span class="empty face">?</span>'
const money=v=>fmt(v)+' bạc'
const cancel=()=>b('Hủy','dismiss()')
const closeButton=()=>green('Đóng','dismiss()')
let reservePage=0,view='home',draft=null,selected=0,moving=null,dragged=null,shopId,statTab=-1,metric='damage'
let toastTimer,tipTimer,tipSource,lastSource,modalBack,raf,matchKey,elapsed=0,lastTime
function toast(t){
 const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>el.hidden=true,2600)
}
function hideHint(){clearTimeout(tipTimer);$('#hint').hidden=true;tipSource=null}
document.addEventListener('pointerdown',hideHint,true)
function hint(e){
 const a=e.target.closest('[data-tip]')
 if(tipSource===a)return
 hideHint();if(!a||dragged!=null)return
 tipSource=a;tipTimer=setTimeout(()=>{
 if(!a.isConnected)return
 const t=$('#hint'),r=a.getBoundingClientRect()
 ;(modal.open?modal:document.body).append(t)
 t.classList.toggle('compareTip',a.matches('.compareStat'))
 if(a.matches('.compareStat'))t.innerHTML=marketTip(a.dataset.tip)
 else if(a.matches('.skillTile'))t.innerHTML=GSSkillTooltip.highlight(a.dataset.tip);else t.textContent=a.dataset.tip;t.hidden=false
 const left=Math.min(innerWidth-t.offsetWidth-10,Math.max(10,r.x+(r.width-t.offsetWidth)/2))
 const y=r.top>t.offsetHeight+14?r.top-t.offsetHeight-8:r.bottom+8
 t.style.cssText=`left:${left}px;top:${Math.min(innerHeight-t.offsetHeight-8,y)}px`
 },320)
}
function closeModal(){
 hideHint()
 document.body.append($('#hint'))
 if(modal.open)modal.close()
 modalBack=null
}
function dismiss(){
 if(modalBack)return modalBack()
 closeModal()
 if(lastSource?.isConnected)lastSource.focus({preventScroll:true})
}
function pop(name,body,buttons=closeButton(),size='',back=null){
 hideHint();document.body.append($('#hint'))
 if(!modal.open)lastSource=document.activeElement
 modalBack=back
 modal.className=size
 modal.innerHTML=`<header>${h(name).replace('<h2>','<h2 id="dialog-title">')}${b('×','dismiss()','cross','Đóng · Esc','aria-label="Đóng"')}</header><div class="body stack">${body}</div>${buttons?`<div class="actions">${buttons}</div>`:''}`
 if(!modal.open)modal.showModal()
 // Nút × nhận focus sẵn khi mở; khung focus chỉ hiện khi người chơi tự Tab tới.
 const cross=modal.querySelector('.cross')
 cross.classList.add('focusSan')
 cross.addEventListener('blur',()=>cross.classList.remove('focusSan'),{once:true})
 cross.focus({preventScroll:true})
 hideHint()
}
function ask(name,body,label,act,back=null){pop(name,body,cancel()+primary(label,act),'',back)}
const menus=[['home','Phủ','phu'],['squad','Đội hình','doiHinh'],['market','Chợ','cho'],['league','Giải đấu','giaiDau'],['facility','Cơ sở','coSo'],['scouts','Thám Báo','thamBao'],['travel','Vân Du','vanDu']]
function signalTasks(){
 if(!s.season||inTraining()||game.phase!=='season')return
 const queue=cardQueue(),offers=game.aiMarket.offers.length
 const injured=s.roster.some(p=>p.inj&&s.team.includes(p.id))
 const festival=!game.series&&GSChoGo.hop()
 const events={
  'GSPhuChu.tiepKhach()':GSPhuChu.coKhach()&&'Có người xin gặp',
  'GSChoGo.vao()':festival&&game.vd.cho.mua!==game.season&&'Chợ Gò',
  'GSChieuHien.open()':festival&&Q.chAvailable(game)&&game.chieuHien?.stage!=='done'&&'Đại Hội Chiêu Hiền'
 }
 const notices={
  home:Object.values(events).filter(Boolean).join(' · '),
  squad:[queue.length?queue.length+' thẻ chờ chọn':'',injured||!ready()?'Cần xếp đội':''].filter(Boolean).join(' · '),
  market:s.rookie?'Tuyển tân binh':offers?offers+' đề nghị hỏi mua':'',
  facility:game.youth?.offer?'Đấu sĩ vừa xuất lò':'',
  scouts:Q.scoutAlerts(game).length?'Có ứng viên phù hợp':''
 }
 const mark=(el,text,showHint=true)=>{
  if(!el||!text||el.disabled)return
  el.classList.add('hasNotice')
  if(s.motion!==false)el.classList.add('noticeMotion')
  if(!showHint)return
  el.dataset.tip=[el.dataset.tip,text].filter(Boolean).join(' · ')
  el.setAttribute('aria-label',(el.getAttribute('aria-label')||el.innerText)+' · '+text)
 }
 root.querySelectorAll('nav button').forEach((el,i)=>mark(el,notices[menus[i]?.[0]]))
 for(const el of root.querySelectorAll('button[onclick]')){
  const action=el.getAttribute('onclick')
  if(Object.hasOwn(events,action))mark(el,events[action],false)
  if(action==='chooseEstate(2)')mark(el,notices.facility)
  if(action==='offers()'&&offers)mark(el,offers+' đề nghị')
  if(action==='cards()'&&queue.length)mark(el,queue.length+' thẻ chờ chọn')
  if(action==='talentList()')mark(el,notices.scouts)
 }
}
function layout(content,foot,commands,kind='',battle=false){
 hideHint()
 const tool=s.season?b(stamp('gear')+'<span>Cài đặt</span>'+GSPhim.kbd('options'),'gameOptions()','test','Cài đặt · '+GSPhim.nhan('options'),'aria-label="Cài đặt"'):b('Kịch bản　<kbd>M</kbd>','review()','test','Đổi tình huống hoặc chơi lại')
 const top=b(crest(0)+'<span>Phủ '+(s.season?attr(game.name):'Long Vân')+'</span>','crests()','brand',(s.season?'Phủ '+game.name+' · ':'')+'Đổi huy hiệu')
 const right=`<div class="line">${b(icon('silver')+'<b>'+money(silver())+'</b>','budget()','coins',s.season?['Ngân khố','Lương toàn đội: '+money(wage())+'/tuần','Sau lương: '+money(silver()-wage())].join('\n'):'Ngân khố và lương tuần')}${s.season?'':b(memoryOnly?'Trong phiên':'Bản lưu','saves()','link')}${window.GSV6Advisor?.nav()||''}${tool}</div>`
 const tier=s.season?['','Quốc tuyển','Trấn','Huyện','Làng'][game.tier]:''
 const time=b(`<small>${tier||competition()}</small>Mùa ${s.season||1} · Tuần ${s.week}/20`,'calendar()','date',competition()+' · Mở lịch mùa')
 const nav=menus.map(([k,n,g])=>b(icon(g)+n+' '+GSPhim.kbd(k),`go('${k}')`,view===k?'active':'','',view===k?'aria-current="page"':'')).join('')
 root.className=(battle?'battle ':'')+kind
 root.innerHTML=(battle?`<div class="top"><div class="brand"><img class="seal" src="../drum.svg" alt="">${competition()}</div><span class="eyeline">Tuần ${s.week}　·　${s.cup?'Thắng hai ván đi tiếp':'Hai ván tính điểm'}</span>${tool}</div>`:`<div><div class="top">${top+time+right}</div><nav aria-label="Điều hướng">${nav}${GSCloud.available&&!previewHud?GSRank.nav():''}</nav></div>`)+`<article>${content}</article><footer><div class="line footnote">${battle?'':window.GSKho?.nut()||''}${foot}</div><div class="line commands">${commands}</div></footer>`
 if(!battle)signalTasks()
}
function clearEdit(){draft=null;reservePage=0;moving=dragged=null;statTab=-1;metric='damage';selected=lineup()[0]??s.roster[0]?.id;shopId=null}
function go(to){
 if(s.season&&(inTraining()||office().phase==='off'))return render()
 if(s.season&&Q.sideOpen(game))return // đang dự Lôi Đài thì chỉ đánh tiếp
 if(dirty()&&to!==view)return leave(to)
 if(view==='squad'&&to==='squad'){closeModal();return}
 if(to==='market'&&s.rookie)return rookies()
 if(to==='market'&&(s.season?!office().progress.firstMatch:s.firstWeek===1&&!s.receipt))return pop('Chợ chưa mở','Bạn đã tuyển tân binh. Chợ thường mở sau trận giải đầu tiên.')
 clearEdit();view=to;render()
}
function work(){
 if(s.rookie)return rookies()
 go(shortage()&&s.phase!=='complete'?'market':'squad')
}
function showUnit(id,other=false){
 if(!other)return dossier(id)
 if(!canScout())return lockedScout()
 const original=other?enemy[id]:me(id)
 const st=travelStats(original.source,statGroup(original.source)),p={...original,hp:st.hp,atk:st.attack,armor:st.armor}
 pop(p.name,`<div class="line profile">${portrait(p,'bust')}<div class="stack grow">${tag(p.role)+h(p.type)+row('Cấp',p.level)+metrics(p,false)+row('Lực chiến',p.power)}${other?'':row('Tình trạng',p.inj?'Dưỡng thương · '+p.inj+' tuần':s.team.includes(id)?'Ra sân':'Dự bị')+row('Lương tuần',money(p.wage))+(p.card?row('Thẻ',p.card):'')}</div></div>`,!other&&pending()&&s.choice.id===id?b('Để sau','dismiss()')+green('Chọn thẻ','cards()'):closeButton())
}
function lockedScout(){pop('Đội hình chưa rõ',`Thám Báo hiện ở cấp ${s.scout}. Từ cấp 4 mới xem được từng đấu sĩ đối phương.`)}
function portraits(ours=true){
 if(!ours)return `<div class="line portraits">${enemy.map((p,i)=>canScout()?b(portrait(p),`showUnit(${i},true)`,'bare',p.type+' · '+p.power+' lực',`aria-label="${p.name}"`):'<span class="maskedRival" tabindex="0" data-tip="Thám Báo cấp '+s.scout+' · Cần cấp 4 để xem đấu sĩ đối phương.">'+empty+'</span>').join('')}</div>`
 return `<div class="line portraits">${Array.from({length:5},(_,i)=>{
 const p=me(lineup()[i])
 return p?b(portrait(p)+`<em>${p.power}</em>`,`showUnit(${p.id})`,'bare',p.name+' · '+p.type,`aria-label="${p.name}"`):b('<span class="face add">+</span>','work()','bare',nextAction(),'aria-label="Bổ sung người"')
 }).join('')}</div>`
}
function matchup(){
 const a=power(s.team),f=foePower(),done=s.phase==='after',end=s.phase==='complete'
 const caption=end?'Đã sang tuần '+s.week:done?'Kết quả cuộc đấu':s.cup?'Tứ kết · Sân nhà':'Trận tới · Sân nhà'
 const teams=`<div class="duel"><div>${crest(0)}<h3>Long Vân</h3></div><strong>${done?s.receipt.score:'VS'}</strong><div>${crest(s.opp)}<h3>${rival()}</h3></div></div>`
 return panel(`${tag(caption)}${end?h('Tuần mới đã bắt đầu')+note('Đã lưu kết quả tuần '+s.firstWeek)+row('Gặp tuần trước',s.closing.opponent)+row('Kết quả',s.receipt.outcome+' '+s.receipt.score)+row('Bạc cuối kỳ',money(s.closing.balance))+green('Xem sổ tuần','ledger()')+note('Hết một tuần chơi thử. Mở Kịch bản để chọn luồng khác.'):teams+`<div class="strength"><div class="pair"><b>${a}</b><span>${done?'Lực đội hiện tại':'Lực chiến'}</span><b>${f}</b></div>${bar(100*a/(a+f))}</div><div class="format">${done?s.receipt.outcome+(s.cup?' · Tứ kết':' · +'+s.receipt.pts+' điểm'):s.cup?'Thắng 2 ván đi tiếp':'Vòng tròn · Đánh đủ 2 ván'}</div>`}
 <div class="stack smallgap"><div class="pair"><b>${done||end?'Đội hiện tại':'Đội ra sân'}</b><b>${lineup().length}/${s.season?target():5}</b></div>${portraits()}</div>
 ${end?'':`<div class="stack smallgap"><div class="pair"><b>Đối thủ</b><span>${canScout()?'Đã do thám':'Cần Thám Báo cấp 4'}</span></div>${portraits(false)}</div>`}`,'matchup')
}
function progress(){
 if(s.phase==='complete')return primary('Thử kịch bản khác','review()')
 if(s.phase==='after')return b('Xem kết quả','revisit()')+primary('Sang tuần','ledger(true)')
 if(!ready())return (canYield()?b('Nhận thua…','yieldDialog()','warn'):'')+primary(nextAction(),'work()')
 return b('Đấu nhanh ván 1','startRound(true)','','Tính đúng một ván')+primary('Xuất trận','startRound()')
}
function home(){
 if(s.season)return manorHome()
 const building=(name,id,x,y)=>b(name,`building(${id})`,'plaque',name+` · Cấp ${office().facilities[facilityKeys[id]]}`,`style="left:${x}%;top:${y}%"`)
 const shown=[0,1,2,3,4].map((_,i)=>{
 const p=me(lineup()[i]);if(!p)return ''
 return b(actor(p),`showUnit(${p.id})`,'villager',`${p.name} · ${p.type}`,`aria-label="${p.name}" style="left:${[29,40,50,62,73][i]}%;bottom:${[23,30,18,29,21][i]}%;--dir:${i>=3?-1:1}"`)
 }).join('')
 const scene=`<div class="scenery"><div class="village">${building('Doanh Trại',0,15,38)+building('Thám Báo',1,85,19)+building('Lò Đào Tạo',2,82,47)+building('Kho Phủ',3,15,60)+shown}</div></div>`
 const state=ready()?'Đủ 5 người':`Thiếu ${5-lineup().length} người`
 const under=`<div class="brief"><div>${tag('Đội ra sân')}<strong>${state}</strong></div>${ready()||s.phase!=='prep'?green(nextAction(),'work()'):b('Cách bổ sung','tasks()','pale')}<div class="grow news">${tag('Tin trong phủ')}<strong>${s.news[0]}</strong></div>${s.season?toolIcon('scroll','Lịch sử','news()','pale'):b('Lịch sử','news()','pale')}</div>`
 const foot=b((s.season?stamp('edict')+' Việc':'Việc cần làm')+(pending()||(!ready()&&s.phase!=='complete')?' · '+(Number(!!pending())+Number(!ready()&&s.phase!=='complete')):''),'tasks()')+b((s.season?stamp('medal')+' Mục tiêu · ':'Nhiệm vụ mùa · ')+missionCount()+'/'+(s.season?office().objectives.items.length:3),'missions()','link')
 layout(split(`<section class="land">${scene+under}</section>`,matchup()),foot,progress(),'home')
}
function revisit(){if(s.phase==='after')commit(()=>s.phase='result')}
function tasks(){
 const items=(!ready()&&s.phase!=='complete'?note(s.rookie?'Chọn một tân binh giảm giá trên Phủ.':shortage()?'Thiếu người khỏe. Ký ở Chợ rồi đặt dự bị vào sân.':'Đủ người khỏe trong phủ. Đưa dự bị vào vị trí còn trống.')+green(nextAction()+` · ${lineup().length}/5`,'work()'):'')+(pending()?green('Chọn thẻ · '+me(s.choice.id).name,'cards()'):'')
 pop('Việc cần làm',items||note('Đã xử lý hết việc đang chờ.')+row('Tiếp theo',s.phase==='after'?'Sang tuần':s.phase==='complete'?'Hết bản thử':'Xuất trận'))
}
function missionCount(){return Number(s.points>=12)+Number(s.choice?.chosen!=null)+Number(s.closing!=null&&wage()<=50)}
function missions(){pop('Nhiệm vụ mùa',row('Tích lũy điểm giải',Math.min(s.points,12)+'/12')+row('Nhận thẻ lên cấp',s.choice?.chosen!=null?'1/1':'0/1')+row('Kết tuần với lương ≤ 50 bạc',s.closing&&wage()<=50?'1/1':'0/1')+note('Mốc minh họa của tuần thử. Chưa tính thưởng cả mùa.'))}
function news(){pop('Tin trong phủ',s.news.map(x=>`<p class="rule">${x}</p>`).join(''))}
function budget(){pop('Ngân khố',row('Bạc hiện tại',money(silver()))+row('Lương mỗi tuần',money(wage()))+row('Quân số',s.roster.length+'/'+capacity())+note('Lương gồm cả dự bị và người đang dưỡng thương.'),b('Đóng','dismiss()')+green('Xem sổ tuần','ledger()'))}
function ledger(finalize=false){
 const closed=s.closing,rows=closed?closed.rows:[...s.transactions,...due()]
 const balance=closed?closed.balance:rows.reduce((n,r)=>n+r.amount,s.opening)
 const hires=rows.filter(r=>r.key.startsWith('hire')).map(r=>r.name.slice(3)).join(', ')||'Không'
 const injuries=s.roster.filter(p=>p.inj).map(p=>p.name+' · còn '+(p.inj-(closed?0:1))+' tuần').join(', ')||'Không'
 const total=balance-(closed?.opening??s.opening)
 pop((finalize?'Kết tuần ':closed?'Sổ tuần ':'Dự toán tuần ')+s.firstWeek,`<div class="two ledger"><div>${tag('Thu chi · bạc')+row('Đầu tuần',fmt(closed?.opening??s.opening))+rows.map(r=>row(r.name,signed(r.amount))).join('')+row('Cuối tuần',fmt(balance)+' ('+signed(total)+')')}</div><div>${tag('Nhân sự')+row('Gia nhập',hires)+row('Rời phủ','Không')+row('Dưỡng thương',injuries)+row('Đội hiện tại',lineup().length+'/5')+note(pending()?'Thẻ chưa chọn sẽ giữ sang tuần sau.':'Người khỏe nhận 1 XP cuối tuần.')}</div></div>`+note(closed?'Đã chốt một lần.':`Sang tuần ${s.firstWeek+1} sẽ cộng thu và trừ lương. Các khoản đã nhận không cộng lại.`),finalize?cancel()+primary('Xác nhận sang tuần','closeWeek()'):closeButton(),'wide')
}
function yieldDialog(){
 if(!canYield())return
 ask('Nhận thua 0–2?',row('Đủ sức ra sân',healthy().length+'/'+(s.season?target():5))+note('Không nhận tiền vé, thưởng trận hay XP thi đấu. Bạn vẫn có thể hủy để tuyển người.'),'Xác nhận nhận thua','forfeit()')
}
