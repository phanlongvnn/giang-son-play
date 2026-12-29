'use strict'
// Chỉ giữ trạng thái xem ở UI. Mọi quyết định nhân sự đều qua dispatch.
window.GSRetirement=(()=>{
 let dialog,source,seen='',busy=false
 const job=f=>Q.D.units[f.key]?.displayName||'Đấu sĩ'
 const thumb=f=>'<img loading="lazy" decoding="async" src="'+art(f)+'" alt="">'
 const face=f=>'<img src="'+portraitURL(f,512)+'" alt="">'
 const action=(id,label,main=false,disabled=false)=>'<button type="button" data-act="'+id+'"'+(main?' class="px-xong"':'')+(disabled?' disabled':'')+'>'+label+'</button>'
 const foot=(...buttons)=>'<footer>'+buttons.join('')+'</footer>'
 function close(){
  dialog?.close();dialog?.remove();dialog=null
  if(source?.isConnected)source.focus({preventScroll:true})
  else root.querySelector('.offseason button,nav button')?.focus({preventScroll:true})
 }
 function show(title,body,handlers,back=close,focus){
  if(!dialog){
   source=document.activeElement
   dialog=document.createElement('dialog')
   dialog.className='px-hop nh';dialog.onkeydown=e=>{e.stopPropagation();if(e.repeat&&['Enter',' ','Escape'].includes(e.key))e.preventDefault()}
   document.body.append(dialog)
  }
  dialog.setAttribute('aria-label',title)
  let panel=dialog.querySelector('.nh-sheet')
  if(!panel){
   dialog.innerHTML='<img class="px-nen" src="phan-xu/cao-lui-small.webp" alt=""><section class="px-giay nh-sheet"></section>'
   panel=dialog.querySelector('.nh-sheet')
   retirementArt(dialog.firstElementChild,'cao-lui')
  }
  panel.innerHTML=body+'<div role="alert"></div>'
  panel.scrollTop=0
  dialog.oncancel=e=>{e.preventDefault();if(!busy)back()}
  dialog.onclick=e=>{
   const b=e.target.closest('button[data-act]')
   if(!busy&&b&&!b.disabled)handlers[b.dataset.act]?.()
  }
  if(!dialog.open)dialog.showModal()
  const target=focus&&dialog.querySelector('[data-act="'+focus+'"]')
  ;(target||dialog.querySelector('button:enabled'))?.focus({preventScroll:true})
 }
 function commit(a,after=openSeason){
  if(busy)return
  busy=true
  try{
   if(!dispatch(a,'home')){
    dialog.querySelector('[role=alert]').textContent='Chưa lưu được quyết định. Kiểm tra bạc và bản lưu rồi thử lại.'
    return
   }
   close();after()
  }finally{busy=false}
 }
 function openSeason(){
  if(busy||dialog||game.phase!=='off')return
  const f=game.roster.find(f=>Q.pendingRetirement(game,f))
  if(f)return notice(f)
  const key=run+'/'+game.summary.id
  const i=game.summary.legacies.findIndex(l=>!l.plan&&!l.discarded)
  if(i>=0&&key!==seen){seen=key;honor(i)}
 }
 function scene(f,title,content){
  return '<div class="nh-scene"><figure>'+face(f)+'</figure><article><small>'+title+'</small><h2>'+attr(f.name)+'</h2><div>'+job(f)+' · '+f.age+' tuổi'+(f.foundingVeteran?' · Công thần đời trước':'')+'</div>'+content+'</article></div>'
 }
 const lines={
  songkiem:'Ta vẫn muốn người ta nhớ dáng ta rút song kiếm. Cho ta thêm một mùa, rồi xin gác kiếm.',
  khienmay:'Ta đã giữ tuyến trước đủ lâu rồi. Hết mùa tới, xin giao lại tấm khiên này.',
  cungthu:'Tay ta còn vững, mắt ta còn tinh. Ta muốn tự chọn ngày buông cung. Xin đánh hết mùa tới rồi lui.',
  thaythuoc:'Mải lo thuốc cho cả phủ, ta quên mình cũng đã già. Hết mùa tới, ta xin về chăm vườn thuốc.',
  trongtran:'Cho ta đánh trọn một mùa trống nữa. Rồi ta xin về dạy tụi nhỏ trong làng.',
  nongbinh:'Ruộng nhà chờ ta đã bao vụ rồi. Hết mùa tới, ta xin về cày lại thửa ruộng xưa.',
  tangnhan:'Thêm một mùa nữa thôi, ta xin về chùa. Ta nhớ mùi cơm mới bên bếp nhỏ rồi.',
  phuthuyen:'Bến cũ còn neo con thuyền của ta. Đánh nốt mùa tới, ta xin trở về với dòng sông.',
  giaodai:'Cho ta một mùa nữa để chỉnh đốn hàng ngũ. Rồi xin phép Phủ chủ cho ta lui.',
  hoaho:'Lửa trong ta vẫn cháy. Cứ để ta cháy hết mình mùa tới, rồi ta xin lui.',
  codong:'Quẻ nào ta bói cũng sai. Riêng chuyện này ta đã nghĩ kỹ. Hết mùa tới, ta xin về quê.',
  nguoinhai:'Ta nhớ tiếng nước đêm ở quê. Xin ở lại thêm một mùa, rồi ta về.',
  dovat:'Ôm được bao nhiêu đối thủ rồi, cũng đến lúc ta về ôm lũ cháu. Xin đánh hết mùa tới.',
  lienchau:'Một mùa nữa thôi. Ta định nói thật nhanh, mà sao đến đây lại khó mở lời quá.',
  thanco:'Lần này ta nghe rõ lắm. Là tiếng quê nhà gọi đấy. Hết mùa tới, ta xin lui.',
  thanhdong:'Thêm mùa chung bước bên nhau,\nRồi xin về lại vườn cau quê nhà.'
 }
 function notice(f){
  const words=(f.foundingVeteran?'Từ đời Phủ chủ trước, ta đã đứng dưới lá cờ này. Nay thấy người cầm quân, ta yên lòng rồi. ':'')+(lines[f.key]||'Phủ chủ, cho ta đánh hết mùa tới rồi xin cáo lui.')
  const accept=()=>commit({type:'retirement-notice',fid:f.id})
  show('Lời cáo lui',scene(f,'Lời cáo lui · Mùa '+game.season,'<blockquote>“'+words+'”</blockquote><b>Giải nghệ cuối mùa '+f.retirement.finalSeason+'</b>')+
   foot(action('keep','Giữ người'),action('accept','Tôn trọng ý nguyện',true)),{keep:()=>retain(f,()=>notice(f)),accept},()=>{},'accept')
 }
 function retain(f,back){
  const fee=4*Q.wage(game,f),n=game.vd?.items?.truongsinh||0
  const potion=Q.pendingRetirement(game,f)&&!f.travelId&&!f.retireBonus&&n>0
  function stay(a){
   commit(a,()=>show('Ở lại phủ',scene(f,'Ở lại phủ','<blockquote>“Được. Vậy ta cùng Phủ chủ đi thêm một đoạn đường nữa.”</blockquote>')+foot(action('ok','Tiếp tục',true)),{ok:done},done))
  }
  function done(){close();openSeason()}
  show('Giữ người',scene(f,'Giữ người','<blockquote>“Phủ chủ vẫn còn cần ta sao?”</blockquote><b>Gia hạn đến hết mùa '+(f.retirement.finalSeason+1)+'</b><p>Ngân khố · '+money(game.silver)+(game.silver<fee?' · Thiếu '+money(fee-game.silver):'')+'</p>')+
   foot(action('back','Quay lại'),potion?action('use','Thuốc Trường Sinh · Còn '+n):'',action('extend','Gia hạn · '+money(fee),true,game.silver<fee)),
   {back,extend:()=>stay({type:'extend',fid:f.id}),use:()=>show('Thuốc Trường Sinh',scene(f,'Thuốc Trường Sinh','<blockquote>Hoãn tuổi xét giải nghệ thêm 10 năm và hủy thông báo mùa cuối.</blockquote>')+foot(action('back','Quay lại'),action('yes','Dùng 1 bình',true)),{back:()=>retain(f,back),yes:()=>stay({type:'van-du',op:'use',item:'truongsinh',fid:f.id})},()=>retain(f,back))},back)
 }
 function honor(i){
  const l=game.summary.legacies[i],f=game.roster.find(x=>x.id===l.teacherId)
  if(!f)return legacy(i)
  const years=Q.serviceYears(game,f),memory=GSPhuChu.thu(f).slice(1,-1)[0]
  const stats=[[years,'Mùa trọn tại phủ'],[f.apps,'Ván ra sân'],[f.careerKills,'Đối thủ đã hạ']].filter(([n])=>Number.isFinite(n))
  const more=game.summary.legacies.length>1?' · '+(i+1)+' / '+game.summary.legacies.length:''
  show('Vinh danh',scene(f,'Một đời chinh chiến'+more,'<div class="nh-numbers">'+stats.map(([n,t])=>'<div><strong>'+fmt(n)+'</strong>'+t+'</div>').join('')+'</div><blockquote>“'+attr(memory||GSPhuChu.thu(f).at(-1))+'”</blockquote>')+
   foot(action('back','Tổng kết mùa'),f.retirement&&!f.retirement.extended?action('keep','Giữ người'):'',l.discarded?'':action('next',l.plan?'Xem di sản':'Trao di sản',true)),
   {back:close,keep:()=>retain(f,()=>honor(i)),next:()=>legacy(i)},close,l.discarded?'back':'next')
 }
 function effect(card){
  const labels={hp:'HP',dmg:'Sát thương',armor:'Giáp',spd:'Tốc độ',crit:'Chí mạng',dodge:'Né tránh',ls:'Hút máu',shieldP:'Khiên',thorn:'Phản đòn',team:'HP toàn đội'}
  return Object.entries(Q.heritageFx(card)).filter(([k])=>labels[k]).map(([k,v])=>labels[k]+' +'+(k==='armor'?v:Math.round((v.hp??v)*100)+'%')).join(' · ')
 }
 function legacy(i,who,slot,focus){
  const l=game.summary.legacies[i],teacher=game.roster.find(x=>x.id===l.teacherId)
  const others=game.summary.legacies.filter(x=>x!==l&&x.plan)
  const people=Q.projection(game).roster.filter(f=>!others.some(x=>x.plan.recipientId===f.id))
  const selected=people.find(f=>f.id===(who??l.plan?.recipientId??teacher?.retirement?.successorId))||people[0]
  const f=game.roster.find(x=>x.id===selected?.id)||game.summary.candidates.find(c=>c.f.id===selected?.id)?.f||selected
  const xp=f?Math.max(0,Math.min(Q.xpAt(60)-f.xp,Q.legacyXp(game,l))):0
  const back=()=>teacher?honor(i):close()
  const actions={back,summary:close}
  slot??=l.plan?.index
  const row=(x,title)=>'<div>'+ (x?face(x):'')+'<small>'+title+'</small><b>'+attr(x?.name||l.name)+'</b></div>'
  const cards=l.options.map((c,j)=>{
   actions['c'+j]=()=>legacy(i,f?.id,j,'c'+j)
   const [title,...desc]=Q.cardName(c).split(' · ')
   return '<button data-act="c'+j+'" aria-pressed="'+(j===slot)+'"><b>'+attr(title)+'</b><small>'+attr(desc.join(' · '))+'</small>'+effect(c)+'</button>'
  }).join('')
  const pageSize=3,offset=Math.floor(Math.max(0,people.indexOf(selected))/pageSize)*pageSize
  const pageButton=(id,label,n)=>{
   if(people.length<=pageSize)return ''
   actions[id]=()=>legacy(i,people[n].id,slot,'h'+n)
   return '<button class="nh-arrow" aria-label="'+label+'" data-act="'+id+'"'+(people[n]?'':' disabled')+'>'+(id==='prev'?'‹':'›')+'</button>'
  }
  const heirs=people.slice(offset,offset+pageSize).map((x,k)=>{
   const j=k+offset
   actions['h'+j]=()=>legacy(i,x.id,slot,'h'+j)
   return '<button data-act="h'+j+'" aria-pressed="'+(x.id===f.id)+'">'+thumb(x)+'<span>'+attr(x.name)+'<small>'+job(x)+' · Cấp '+Q.level(x)+'</small></span></button>'
  }).join('')
  const current=f&&'<div class="nh-pair">'+row(teacher,'Người trao')+'<section><b>⟶</b>'+(xp?'+'+fmt(xp)+' XP · Cấp '+Q.level(f)+' → '+Q.level({...f,xp:f.xp+xp}):Q.legacyXp(game,l)?'Đã đạt cấp 60':'Chỉ truyền thẻ · '+Q.serviceYears(game,teacher)+'/'+Q.marketRules.serviceSeasons+' mùa')+'</section>'+row(f,'Người nhận')+'</div>'
  actions.confirm=()=>{
   const redo=()=>legacy(i,f.id,slot,'confirm')
   show('Xác nhận truyền thừa','<h2>Trao cho '+attr(f.name)+'?</h2>'+current+'<p>'+attr(Q.cardName(l.options[slot]))+'</p><p>'+(f.inherited?'Thay '+attr(Q.cardName(f.inherited))+'. ':'')+'Áp dụng khi sang mùa.</p>'+
    foot(action('back','Quay lại'),action('ok','Xác nhận trao',true)),{back:redo,ok:()=>commit({type:'legacy',teacherId:l.teacherId,recipientId:f.id,index:slot,replaceConfirmed:true})},redo)
  }
  show('Trao di sản','<h2>Trao di sản</h2>'+(current||'<p>Hãy nhận thêm người ở Tổng kết mùa hoặc đổi người nhận di sản khác.</p>')+
   '<div class="nh-heirs">'+pageButton('prev','Người nhận trước',offset-1)+heirs+pageButton('more','Người nhận tiếp',offset+pageSize)+'</div><div class="nh-cards">'+cards+'</div>'+
   foot(action('back','Quay lại'),action('summary','Tổng kết mùa'),action('confirm','Truyền thừa',true,!f||slot==null)),actions,back,focus)

 }
 // Người kế tục chỉ là dự định. Người chơi vẫn phải chọn thẻ ở tổng kết.
 function nominate(id,who){
  const f=me(id)?.source
  if(!f||f.retirement?.finalSeason!==game.season)return
  const saved=f.retirement.successorId
  const people=game.roster.filter(x=>x!==f&&Q.supported(x)&&x.retirement?.finalSeason!==game.season&&!game.roster.some(t=>t!==f&&t.retirement?.successorId===x.id))
  const heir=people.find(x=>x.id===(who??saved))||people[0]
  const save=recipientId=>commit({type:'nominate-heir',fid:f.id,recipientId},()=>dossier(id,3))
  const handlers={back:close,clear:()=>save(null),save:()=>save(heir.id)}
  const tiles=people.map((x,j)=>{
   handlers['pick'+j]=()=>nominate(id,x.id)
   return '<button data-act="pick'+j+'" aria-pressed="'+(x===heir)+'">'+thumb(x)+'<span>'+attr(x.name)+'<small>'+job(x)+' · Cấp '+Q.level(x)+'</small></span></button>'
  }).join('')
  const pair=heir?'<div class="nh-pair"><div>'+face(f)+'<b>'+attr(f.name)+'</b></div><section><b>⟶</b>Cuối mùa '+game.season+'</section><div>'+face(heir)+'<b>'+attr(heir.name)+'</b></div></div>':'<p>Chưa có người kế tục phù hợp trong phủ.</p>'
  show('Chọn người kế tục','<h2>Chọn người kế tục</h2>'+pair+'<div class="nh-grid">'+tiles+'</div>'+
   (heir?'<p>Thẻ và XP chỉ được trao khi chốt di sản cuối mùa.</p>':'')+
   foot(action('back','Quay lại'),saved?action('clear','Bỏ chỉ định'):'',action('save','Chỉ định kế tục',true,!heir||heir.id===saved)),
   handlers,close,who?'pick'+people.indexOf(heir):'back')
  dialog.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
 function album(index,focus){
  const f=game.retired[index]
  if(!f){
   const handlers={back:close}
   const rows=game.retired.map((x,i)=>{
    handlers['view'+i]=()=>album(i)
    return '<button data-act="view'+i+'">'+thumb(x)+'<span>'+attr(x.name)+'<small>'+job(x)+' · Mùa '+(x.retiredSeason||'—')+'</small></span></button>'
   }).reverse().join('')
   show('Sổ danh dự','<h2>Sổ danh dự</h2><div class="nh-grid">'+rows+'</div>'+(!rows?'<p>Chưa có đấu sĩ rời phủ.</p>':'')+foot(action('back','Đóng')),handlers,close,focus)
   if(focus)dialog.querySelector('[data-act="'+focus+'"]')?.scrollIntoView({block:'nearest'})
   return
  }
  const r=f.inheritedTo,cv=Q.careerOf(f),letter=f.farewell
  const heir=r?.recipientName||[...game.roster,...game.retired].find(x=>x.id===r?.recipientId)?.name
  const honors=[cv.cups?cv.cups+' cúp':'',cv.promotions?cv.promotions+' lần lên hạng':'',cv.mvp?cv.mvp+' Công đầu':'',...cv.titles].filter(Boolean)
  const back=()=>album(null,'view'+index)
  const info='<div class="nh-numbers">'+[[f.service?.completed,'Mùa trọn tại phủ'],[f.apps,'Ván ra sân'],[f.careerKills,'Đối thủ đã hạ']].map(([n,t])=>'<div><strong>'+(n==null?'—':fmt(n))+'</strong>'+t+'</div>').join('')+'</div>'+
   '<p>Cấp '+Q.level(f)+(honors.length?' · '+attr(honors.join(' · ')):'')+'</p>'+
   (r?'<b>Truyền cho '+attr(heir||'người kế tục')+'</b><p>'+attr([r.card,r.xp!=null?'+'+fmt(r.xp)+' XP':''].filter(Boolean).join(' · '))+'</p>':'')
  const read=()=>{
   const again=()=>album(index)
   show('Thư từ biệt','<h2>Thư từ biệt</h2><div class="nh-read"><p>Kính gửi Phủ chủ,</p>'+letter.lines.map(x=>'<p>'+attr(x)+'</p>').join('')+'<b>'+attr(f.name)+'</b>'+(letter.reply?'<blockquote>“'+attr(letter.reply)+'”</blockquote>':'')+'</div>'+foot(action('back','Trở lại hồ sơ',true)),{back:again},again)
  }
  show('Sổ danh dự',scene(f,(f.leftBy==='teach'?'Truyền nghề':'Giải nghệ')+' · Mùa '+(f.retiredSeason||'—'),info)+foot(action('back','Sổ danh dự'),letter?.lines?.length?action('read','Đọc lại thư',true):'',action('exit','Đóng')),{back,read,exit:close},back)
 }

 return {openSeason,honor,nominate,album}
})()
