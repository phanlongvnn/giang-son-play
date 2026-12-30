'use strict'
const GSRank=(()=>{
 let board,match,draftTeam,focus=0,choice=-1,busy=false,mode,reportData
 const plans={balanced:'Cân bằng',protect:'Bảo vệ chủ lực',pressure:'Ép giao tranh',backline:'Đánh hàng sau'}
 const names={team:'Theo đội',role:'Theo vai',hold:'Giữ tuyến',guard:'Hộ vệ',pursue:'Truy kích',flank:'Vòng sườn',kite:'Giữ khoảng cách',custom:'Chỉnh riêng',nearest:'Gần nhất',finish:'Kết liễu',backline:'Hàng sau'}
 const post=(action,params={})=>GSCloud.rank({op:'rank',action,season:game.season,size:Q.teamSize(game),online:GSCloud.active,slot:String(run),w:board?.w,...params})
 const fmt=n=>Number.isFinite(n)?n.toLocaleString('vi-VN'):'—'
 const all=s=>Array.from(document.querySelectorAll(s))
 const btn=(n,fn,c='')=>b(n,fn?'GSRank.'+fn:'',c)
 const back=()=>btn('Về PvP','open()')
 const label=t=>'<div class="labelP">'+t+'</div>'
 const head=(l,r='')=>'<div class="heading"><strong>'+l+'</strong><span>'+r+'</span></div>'
 const paper=(s,c='')=>'<section class="paper paperP '+c+'">'+s+'</section>'
 const hero=(s,c='')=>'<section class="stageP '+c+'">'+s+'</section>'
 const line=(a,v)=>'<div class="lineP"><span>'+a+'</span><b>'+v+'</b></div>'
 const stats=values=>'<div class="metrics">'+values.map(([k,v])=>'<div><span>'+k+'</span><strong>'+v+'</strong></div>').join('')+'</div>'
 const face=(k,c='')=>'<img class="pf '+c+'" src="portraits/512/'+attr(k)+'.webp" alt="">'
 const chest=open=>'<img class="boxP" alt="" src="arena-ui/'+(open?'open':'closed')+'.png">'
 const mark=name=>name?[...name].reduce((n,c)=>(n*31+c.codePointAt(0))%7,0)+1:0
 const seal=i=>BQCrest.svg(i?'art-'+['','tiger','crane','dragon','bamboo','pavilion','tortoise','carp'][i]:settings?.crest||'art-phoenix','sealP')
 const flag=i=>'<div class="flagP t'+i+'">'+seal(i)+'</div>'
 const club=(name,text)=>'<div class="teamP">'+flag(0)+'<div>'+label(text)+'<div class="nameP">'+attr(name)+'</div></div></div>'
 const level=u=>u.level??Q.level(u)
 const avg=t=>(t.units.reduce((n,u)=>n+level(u),0)/t.units.length).toLocaleString('vi-VN',{maximumFractionDigits:1})
 const strip=t=>'<div class="facesP n'+t.units.length+'">'+t.units.map(u=>'<div class="oneP">'+face(u.key)+'<b>'+level(u)+'</b></div>').join('')+'</div>'
  const leagues=['Đồng','Bạc','Vàng','Bạch Kim','Kim Cương','Cao Thủ','Bá Chủ']
 const division=score=>Math.min(6,Math.max(0,Math.floor((score-1000)/100)))
 const league=score=>leagues[division(score)]
 function progress(score){
  const i=division(score),next=1100+100*i
  if(i===6)return ''
  return '<div class="climbP"><div><i style="width:'+Math.max(0,score-next+100)+'%"></i></div>Còn '+(next-score)+' điểm lên '+leagues[i+1]+'</div>'
 }
 function change(old,points){
  if(!old)return ''
  const i=division(old.score),j=division(old.score+points)
  if(i===j)return label(leagues[j])
  return '<div class="tierShiftP '+(j<i?'down':'')+'">'+(j>i?'Thăng bậc':'Xuống bậc')+' · '+leagues[j]+'</div>'
 }
 const place=x=>x?.games||x?.cpu?'Hạng '+x.pos:'Chưa xếp hạng'
 function nav(){
  const locked=game.season<4
  return b('<span class="rankIcon" aria-hidden="true">⚔</span>PvP'+(locked?'<img src="gs-lock.webp" alt="Đã khóa" width="15">':GSPhim.kbd('pvp')),'GSRank.open()','rankNav',locked?'Mở từ mùa 4':'Đấu xếp hạng')
 }
 function screen(m,html,foot,commands){
  closeModal();closePhuChu();mode=m
  // Sảnh dùng điều hướng thật, khi rời PvP không giữ trạng thái sửa đội mùa giải.
  if(view!=='home'){clearEdit();view='home'}
  layout(html,foot,commands,'pvpV2 screen'+m)
  root.querySelector('.footnote').innerHTML=foot
  root.querySelectorAll('nav .active').forEach(el=>{el.classList.remove('active');el.removeAttribute('aria-current')})
  const nav=root.querySelector('.rankNav')
  nav?.classList.add('active');nav?.setAttribute('aria-current','page')
  enterMotion(m)
 }
 function login(title,body){
  screen(0,hero('<div class="caption">'+label('GIANG SƠN　 /　 PvP')+'<div class="huge">Đấu trường</div><p>Đưa đội đã nuôi lên đường tranh hạng.</p></div>','welcome')+
    paper(head(title)+'<div class="loginP" id="rankLogin">'+club(game.name,'Phủ trên máy')+body+'<p id="gsError" role="alert"></p></div>'),
    b('Về Phủ',"go('home')"),'')
  const submit=root.querySelector('#gsForm button')
  if(submit){submit.setAttribute('form','gsForm');root.querySelector('.commands').append(submit)}
  const enter=root.querySelector('#gsGo')
  if(enter){enter.classList.add('red');root.querySelector('.commands').append(enter)}
  root.querySelector('#gsBack')?.remove()
 }
 async function perform(fn){
  if(busy)return
  busy=true
  const id=run,article=root.querySelector('article')
  const current=()=>id===run&&article?.isConnected
  try{await fn(current)}
  catch(e){
   if(!current())return
   if(e.status===401&&!GSCloud.active){board=null;GSCloud.rankLogin();return}
   pop('Đấu PvP',note(attr(e.message)),btn('Tải lại','open()')+closeButton())
  }finally{busy=false}
 }
 function open(){
  if(game.season<4)return toast('PvP mở từ mùa 4.')
  if(game.phase!=='season'||inTraining())return toast('Vào mùa thi đấu để mở PvP.')
  if(dirty())return toastInBook('Áp dụng hoặc hủy nháp đội hình trước.')
  return perform(async current=>{
   const next=await post('board',{page:0})
   if(!current())return
   board=next
   if((!board.pid||board.refresh)&&!board.locked)entry()
   else hub()
  })
 }
 const logout=()=>perform(async current=>{await GSCloud.rank({op:'logout'});if(current()){board=null;GSCloud.rankLogin()}})
 document.addEventListener('keydown',e=>{
  if(!root.classList.contains('pvpV2')||modal.open||root.inert||document.querySelector('.revealUX')||e.repeat)return
  if(e.key==='Escape'){
   e.preventDefault();e.stopImmediatePropagation()
   if(mode===0||mode===2||mode===1&&!board?.mine)go('home')
   else open()
  }
  if(e.key==='Enter'&&e.target.closest('button, [data-player]')){e.preventDefault();e.stopImmediatePropagation();e.target.closest('button,[data-player]').click()}
 },true)
 const accountLink=()=>GSCloud.active?'':btn('Đăng xuất','logout()','rankExit')
 const findBtn=()=>board.locked?'':btn(board.remaining?'Tìm trận':'Hết lượt hôm nay',board.remaining?'find()':'','red')
 function ranks(data,limit){
  return '<div class="ladderP"><div class="lrP columns"><span>Hạng</span><span>Phủ</span><span>Bậc</span><span>Điểm</span></div>'+data.players.slice(0,limit).map((x,i)=>{
   const own=x.pid===board.pid
   return '<div role="button" tabindex="0" class="lrP '+(own?'my':'')+'" data-player="'+i+'"><div><b class="placeP '+(x.cpu||x.games?'pl'+(x.pos-1):'')+'">'+(x.cpu||x.games?x.pos:'—')+'</b></div><div>'+seal(own?0:mark(x.name))+'<span>'+attr(x.name)+'</span>'+(own?'<small>Bạn</small>':x.cpu?'<small>Máy</small>':'')+'</div><span class="tierP t'+division(x.score)+'">'+league(x.score)+'</span><strong>'+fmt(x.score)+'</strong></div>'
  }).join('')+'</div>'
 }
 function bindRows(fn){
  all('[data-player]').forEach(el=>{el.onclick=()=>fn(+el.dataset.player);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}}})
 }
 function hub(){
  const {mine:t,n,me,remaining:left,locked,due,prizePos}=board
  if(!t&&!locked)return entry()
  const team=locked?note('Tuần này bạn đã đăng đội từ phủ khác.'):club(t.name,plans[t.plan])+strip(t)+'<div class="powerP">'+label('Lực chiến')+'<strong>'+fmt(t.power)+'</strong></div>'
  const claim='<div class="claimP">'+chest(false)+'<div><strong>'+(due!=null?'Rương hạng '+prizePos:'Rương tuần')+'</strong><span>'+(due!=null?'Chưa nhận':'Chốt 0h thứ Hai')+'</span></div>'+btn('Thưởng tuần','tiers()','tiersUX')+(due!=null?btn('Nhận','claim()','jade'):'')+'</div>'
  screen(2,'<div class="duoP">'+hero('<div class="heroCopy">'+label(place(me)+'　 /　 '+n+'v'+n)+'<div class="huge">'+league(me.score)+'</div><div class="valueP">'+fmt(me.score)+' <span>điểm</span></div>'+progress(me.score)+'</div><div class="bottomP"><div><b>'+left+' / 5</b> lượt hôm nay</div><div class="ticksP">'+Array.from({length:5},(_,i)=>'<i class="'+(i<left?'on':'')+'"></i>').join('')+'</div></div>','arenaP')+paper('<div class="squadP">'+team+'</div>','lowP')+'</div>'+paper(head('BXH tuần',btn('Xem BXH ›','ladder()'))+ranks(board,5)+claim,'highP'),
    (locked?'':btn('Cập nhật đội','entry()'))+(board.last?btn('Trận gần nhất','recent()'):'')+accountLink(),findBtn())
  if(!locked)root.querySelector('.squadP').onclick=entry
  bindRows(i=>showPage(board,i))
 }
 function ladder(page=0){perform(async current=>{
  const data=await post('board',{page:page===-1?'mine':page})
  if(current())showPage(data,page===-1?Math.max(0,data.players.findIndex(x=>x.pid===data.pid)):0)
 })}
 function showPage(data,i){
  const pages=Math.max(1,Math.ceil(data.total/6))
  const pager='<div class="pagerP">'+btn('Đầu bảng',data.page?'ladder()':'')+
   btn('‹',data.page?'ladder('+(data.page-1)+')':'')+
   '<select aria-label="Trang xếp hạng">'+Array.from({length:pages},(_,j)=>'<option value="'+j+'" '+(j===data.page?'selected':'')+'>'+(j+1)+' / '+pages+'</option>').join('')+'</select>'+
   btn('›',data.more?'ladder('+(data.page+1)+')':'')+btn('Hạng của tôi',data.me?'ladder(-1)':'','jade')+'</div>'
  screen(6,paper(head('BXH tuần',data.n+'v'+data.n+' · '+data.total+' phủ')+ranks(data,6)+pager,'boardP')+hero('','rivalP'),back()+btn('Thưởng tuần','tiers()'),findBtn())
  root.querySelector('.pagerP select').onchange=e=>ladder(Number(e.target.value))
  function select(index){
   const x=data.players[index]
   if(!x)return
   all('[data-player]').forEach(el=>el.classList.toggle('chosen',+el.dataset.player===index))
   root.querySelector('.rivalP').innerHTML='<div class="crestTop">'+flag(x.pid===board.pid?0:mark(x.name))+label(place(x)+' · '+league(x.score)+' · '+fmt(x.score)+' điểm')+'<div class="bigName">'+attr(x.name)+'</div></div><div class="slateP">'+strip(x.team)+(x.cpu?line('Đối thủ','Đội máy'):stats([['Thắng',x.wins],['Hòa',x.draws],['Thua',x.games-x.draws-x.wins]]))+line('Lực chiến',fmt(x.power))+'</div>'
  }
  bindRows(select);select(i)
 }


 function payload(){
  const {plan,units}=draftTeam
  return {club:game.name,rev:game.revision,...(GSCloud.active?{orders:{plan,units:units.map(({source,row,col,tactic})=>({source,row,col,tactic}))}}:{team:draftTeam})}
 }
 function entry(){
  if(board.locked)return
  draftTeam=GSRankTeam(game);choice=-1;focus=0
  const {units}=draftTeam,t=board.mine
  if(t?.orders?.length===units.length&&t.orders.every(o=>units.some(u=>u.source===o.source))){
   draftTeam.plan=t.plan
   units.forEach(u=>{
    const i=t.orders.findIndex(o=>o.source===u.source),o=t.orders[i]
    u.row=t.units[i].row;u.col=t.units[i].col
    u.tactic={...o.tactic,guard:units.findIndex(v=>v.source===t.orders[o.tactic.guard]?.source)}
   })
  }
  const valid=units.length===board.n
  screen(1,paper(head('Đội ra sân','')+'<div class="formationP"></div><div class="orders"></div>','formationPaper')+
   hero('<div class="crestTop">'+flag(0)+label(t?'Cập nhật đội PvP':'Đăng đội PvP')+'<div class="bigName">'+attr(game.name)+'</div></div><div class="slateP">'+stats([['Lực chiến','…'],['Cấp TB',avg(draftTeam)],['Ra sân',units.length+' / '+board.n]])+line('Chiến thuật',plans[draftTeam.plan])+'<p></p></div>','entryP'),
   (t?back():b('Về Phủ',"go('home')"))+(board.due!=null?btn('Thưởng tuần','tiers()'):'')+accountLink(),valid?btn(t?'Cập nhật đội':'Đăng đội','publish()','red'):b('Đội hình',"go('squad')",'red'))
  $('.formationPaper .heading span').outerHTML='<div class="uxTabs"><button>Vị trí</button><button>Chiến thuật</button></div>'
  all('.uxTabs button').forEach((el,i)=>el.onclick=()=>tab(i))
  $('.entryP .lineP').onclick=()=>tab(1)
  tab(0)
  const power=$('.entryP .metrics strong')
  if(valid)post('estimate',payload()).then(v=>power.textContent=fmt(v.power)).catch(()=>power.textContent='—')
  else power.textContent='—'
 }
 function tab(active){
  choice=-1
  all('.uxTabs button').forEach((el,i)=>el.setAttribute('aria-pressed',i===active))
  $('.formationP').style.display=active?'none':''
  $('.orders').style.display=active?'flex':'none'
  if(active)orders();else edit()
 }
 function edit(){
  const {units}=draftTeam,grid=$('.formationP')
  grid.innerHTML=Array.from({length:9},(_,pos)=>{
   const i=units.findIndex(u=>u.row*3+u.col===pos),u=units[i]
   return u?'<button class="cellP '+(choice===i?'selected':'')+'">'+face(u.key)+'<div><strong>'+(u.captain?'★ ':'')+attr(Q.D.units[u.key].displayName)+'</strong><span>Cấp '+level(u)+'</span></div></button>':'<button class="holeP" aria-label="Ô '+(pos+1)+'">◇</button>'
  }).join('')
  Array.from(grid.children).forEach((el,pos)=>el.onclick=()=>{
   const i=units.findIndex(u=>u.row*3+u.col===pos)
   if(choice<0)choice=i
   else{
    const u=units[choice]
    if(i>=0){units[i].row=u.row;units[i].col=u.col}
    u.row=Math.floor(pos/3);u.col=pos%3;choice=-1
   }
   edit()
  })
  $('.entryP p').textContent=units.length!==board.n?'Cần đủ '+board.n+' quân để đăng đội.':choice<0?'Chọn quân rồi chọn ô muốn chuyển đến.':'Chọn ô trống hoặc quân để đổi chỗ.'
 }
 function orders(refresh=false){
  const {units}=draftTeam,u=units[focus],t=u.tactic
  const f=game.roster.find(x=>String(x.id)===u.source)
  const allowed=Q.allowedBehaviors(u.key)
  const group=(title,k,values,value)=>'<div class="orderGroup"><b>'+title+'</b><div>'+values.map(v=>'<button data-field="'+k+'" data-v="'+v+'" aria-pressed="'+(value===v)+'">'+(k==='guard'?(v+1)+' · '+attr(Q.D.units[units[v].key].displayName):k==='plan'?plans[v]:names[v])+'</button>').join('')+'</div></div>'
  const target=t.behavior==='guard'||t.move==='guard'
  if(target&&t.guard<0)t.guard=focus===0?1:0
  if(!refresh)$('.orders').innerHTML=group('Mẫu đội','plan',Object.keys(plans),draftTeam.plan)+'<div class="soldiers">'+units.map((v,i)=>'<button data-field="unit" data-v="'+i+'">'+face(v.key)+'<span>'+attr(Q.D.units[v.key].displayName)+'</span><small></small></button>').join('')+'</div><div class="orderDetail"></div>'
  all('.soldiers button').forEach((el,i)=>{el.setAttribute('aria-pressed',i===focus);el.querySelector('small').textContent=names[units[i].tactic.behavior]})
  const detail=$('.orderDetail'),scroll=detail.scrollTop
  detail.innerHTML=group('Hành vi','behavior',allowed.filter(k=>Q.behaviorOpen(f,k)),t.behavior)+
   (t.behavior==='custom'?group('Ưu tiên đánh','attack',['role','nearest','finish','backline','guard'],t.attack)+group('Di chuyển','move',['role','hold','guard','pursue','flank','kite'].filter(k=>!['flank','kite'].includes(k)||allowed.includes(k)),t.move):'')+
   (target?group('Hộ vệ ai','guard',units.map((_,i)=>i).filter(i=>i!==focus),t.guard):'')
  detail.scrollTop=scroll
  $('.entryP p').textContent='Lệnh riêng đi theo quân khi đổi chỗ. Chỉ áp dụng cho đội PvP.'
  all('.orders button').forEach(el=>el.onclick=()=>{
   const {field:k,v}=el.dataset
   if(k==='unit'){focus=+v;detail.scrollTop=0}
   else if(k==='plan'){
    draftTeam.plan=v;$('.entryP .lineP b').textContent=plans[v]
    all('.orders [data-field="plan"]').forEach(x=>x.setAttribute('aria-pressed',x===el))
    return
   }else if(k==='behavior')u.tactic={behavior:v,guard:-1,...(v==='custom'?{attack:'role',move:'role'}:{})}
   else {t[k]=k==='guard'?+v:v;if(k==='move'&&v!=='guard')t.guard=-1}
   orders(true)
  })
 }
 function publish(){perform(async current=>{
  await post('publish',payload())
  const data=await post('board',{page:0})
  if(current()){board=data;hub()}
 })}
 function find(){perform(async current=>{
  if(!board.remaining||board.locked||!board.mine)return
  const request=post('find')
  pop('Tìm đối thủ','<div class="seekUX">'+seal(0)+'</div>'+note(board.n+'v'+board.n+' · Lực chiến '+fmt(board.mine.power)),b('Hủy','closeModal()'),'searchUX')
  const marker=modal.querySelector('.seekUX')
  const x=await request
  if(!current()||!modal.open||!marker.isConnected)return
  match=x
  const wings=[x.own,x.team].map((t,i)=>{
   const u=t.units.find(v=>v.captain)||t.units[0]
   return '<div class="wing wing'+i+'">'+face(u.key,'champ')+'<div class="introP">'+seal(i?mark(x.name):0)+'<div class="bigName">'+attr(i?x.name:board.mine.name)+'</div><div class="tagP">'+(i?(x.cpu?'Đội máy':'Người chơi')+(x.score!=null?' · '+league(x.score)+' · '+fmt(x.score):''):league(board.me.score)+' · '+fmt(board.me.score)+' điểm')+'</div><div class="strengthP"><span>Lực chiến</span><b>'+fmt(x.values[i])+'</b></div></div></div>'
  }).join('')
  const sides=[x.own,x.team].map(t=>'<div>'+strip(t)+'<div class="planP">'+plans[t.plan]+'　·　Cấp TB '+avg(t)+'</div></div>').join('')
  sound('air')
  screen(x.cpu?4:3,hero('<div class="fightTitle">'+label('TRẬN XẾP HẠNG　 /　 '+board.n+'v'+board.n)+'</div><div class="wings">'+wings+'<div class="vsP"><span>VS</span></div></div><div class="sidesP">'+sides+'</div><div class="pointP"><span>Thắng <b>+'+x.stakes.win+'</b></span><span>Hòa <b>+'+x.stakes.draw+'</b></span><span>Thua <b>'+x.stakes.lose+'</b></span></div>','fightP'),back(),'<span>Dùng 1 lượt　·　Còn '+board.remaining+' / 5</span>'+btn('Vào trận','fight()','red'))
 })}
 function fight(){perform(async current=>{
  const {ticket,pid}=match
  const transition=new Promise(resolve=>clashUX(resolve))
  try{
   const {report}=await post('fight',{ticket,pid})
   const next=await post('board',{page:0})
   await transition
   if(current()){board=next;result(report)}
  }finally{await transition;root.inert=false}
 })}


 function result(r){
  reportData=r
  const end=r.log.at(-1),max=Math.max(1,...r.log.flat().map(a=>a[1])),top=Math.ceil(max/300)*300
  const x=i=>54+i*590/Math.max(1,r.log.length-1),y=n=>218-194*n/top
  const graph='<svg class="graphP" viewBox="0 0 680 256">'+[0,1,2,3].map(k=>'<g transform="translate(0 '+y(k*top/3)+')"><text y="5">'+fmt(k*top/3)+'</text><path d="M54 0H650" stroke="#987941" opacity=".36"/></g>').join('')+[0,1].map(j=>{
   const color=j?'#a53a21':'#146957'
   return '<path d="'+r.log.map((a,i)=>(i?'L':'M')+x(i)+' '+y(a[j][1])).join(' ')+'" stroke="'+color+'" stroke-width="4.5" stroke-linejoin="round" fill="none"/><circle cx="'+x(r.log.length-1)+'" cy="'+y(end[j][1])+'" r="6" fill="'+color+'"/>'
  }).join('')+r.log.map((_,i)=>'<text x="'+x(i)+'" y="247" text-anchor="middle">'+(i+1)+'</text>').join('')+'</svg>'
  const outcome=r.outcome||(r.points>5?'win':r.points===5?'draw':'lose')
  const old=r.before,score=old?fmt(old.score)+' → '+fmt(old.score+r.points):fmt(board.me?.score)
  const title={win:'Chiến thắng',lose:'Thất bại',draw:'Hòa'}[outcome]
  screen(5,hero('<div class="winP">'+change(old,r.points)+'<div class="huge">'+title+'</div><div class="valueP">'+(r.points>0?'+':'')+r.points+' điểm</div></div><div class="slateP">'+line('Điểm tuần',score)+line('Thứ hạng',(old?.games?old.pos+' → ':'')+place(board.me))+'</div>','resultP '+(outcome==='win'?'':outcome==='draw'?'drawUX':'other'))+
   paper(head('Diễn biến',r.log.length+' lượt')+'<div class="winnerP">'+r.names.map((n,i)=>'<div>'+seal(i?mark(n):0)+attr(n)+'<b>'+end[i][0]+' quân</b></div>').join('')+'</div>'+label('Tổng máu còn lại')+graph+'<div class="summaryP">'+strip(r.own||board.mine)+'<div><b>'+attr(r.names[0])+'</b><br>'+fmt(end[0][1])+' máu còn lại</div></div>','chartP'),
   btn('Nhật ký trận','log()'),'<span>Còn '+board.remaining+' / 5 lượt</span>'+btn('Về PvP','open()','red'))
 }
 function log(){
  const r=reportData
  pop('Nhật ký trận','<div class="gsRankLog"><span>Lượt</span><b>'+attr(r.names[0])+'</b><b>'+attr(r.names[1])+'</b>'+r.log.map((pair,i)=>'<span>'+(i+1)+'</span>'+pair.map(a=>'<b>'+a[0]+' · '+fmt(a[1])+'</b>').join('')).join('')+'</div>'+note('Quân sống · Tổng máu còn lại'),closeButton(),'rankBox')
 }
 function tiers(){
  const pos=board.prizePos||board.me?.games&&board.me.pos
  const t=Q.rankTiers.find(t=>pos&&pos<=t.top)
  const count=(v,i)=>v.count+Q.rankBonus(i).length
  const table=Q.rankTiers.map((v,i)=>'<div class="prP '+(v===t?'chosen':'')+'"><div>'+['1','2','3','4 – 10','11 – 50','51 trở đi'][i]+'</div><b>'+fmt(v.silver)+'</b><span>'+count(v,[1,2,3,4,11,51][i])+' món</span><strong>'+(v.grade||'—')+'</strong></div>').join('')
  screen(7,paper(head('Thưởng tuần','Chốt 0h thứ Hai')+'<div class="tableP"><div class="prP columns"><span>Hạng</span><span>Bạc</span><span>Vật phẩm</span><span>Tướng</span></div>'+table+'</div><div class="hintP">Máy giữ hạng nhưng không nhận thưởng. Sang tuần giữ 50% điểm vượt 1.000. Top 10 có thêm 3 vật phẩm, Top 3 thêm Bùa Hộ Mệnh.</div>')+hero('<div class="treasureP">'+label(board.due!=null?'CHỜ NHẬN':'DỰ KIẾN TUẦN NÀY')+'<div class="bigName">'+(pos?'Rương hạng '+pos:'Chưa xếp hạng')+'</div>'+chest(false)+'</div><div class="slateP">'+(t?stats([['Bạc',fmt(t.silver)],['Vật phẩm',count(t,pos)+' món'],['Tướng',t.grade||'—']]):'Thi đấu để nhận thưởng tuần.')+'</div>','rewardP'),
   back(),board.due!=null?btn('Mở rương','claim()','red'):findBtn())
 }
 function claim(){perform(async current=>{
  if(board.due==null)return
  const w=board.due,rev=game.revision,slot=run
  const {reward:r}=await post('claim',{w,rev})
  if(!GSCloud.active){
   if(slot!==run||game.revision!==rev)throw Error('Phủ đã đổi. Hãy mở lại rương.')
   if(!game.receipts[r.id]){
    saveGame(Q.rankGift(game,r));project();clearEdit()
   }
   await post('ack',{w})
  }
  if(!current()){if(GSCloud.active)location.reload();return}
  if(GSCloud.active){
   try{
    const v=await GSCloud.rank({op:'load'})
    if(!current()||!v.game?.receipts?.[r.id])return location.reload()
    restore({game:v.game,rev:v.rev,run:v.uid,settings:{motion:true,crest:v.game.crest||BQCrest.APPROVED[0].id}})
   }catch{return location.reload()}
  }
  board.due=null
  await new Promise(resolve=>openReward(r,()=>{gifts(r);resolve()}))
 })}
 function gifts(r){
  const items=[...new Set(r.items)].map(k=>{
   const count=r.items.filter(i=>i===k).length
   return '<div>'+GSKho.hinh(k,false)+attr(GSKho.ten(k))+(count>1?' ×'+count:'')+'</div>'
  }).join('')
  const recruit=r.grade?head('Gia nhập '+attr(game.name),'Cấp 1')+'<div class="recruitP">'+face(r.key)+'<div>'+label('Đấu sĩ mới')+'<div class="bigName">'+attr(Q.D.units[r.key].displayName)+'</div>'+stats(['Thể','Lực','Thủ','Tốc'].map((n,i)=>[n,r.grade[i]]))+'</div></div>':''
  screen(8,hero('<div class="treasureP">'+label('RƯƠNG HẠNG '+r.pos)+'<div class="bigName">Đã nhận thưởng</div>'+chest(true)+'<div class="valueP">+'+fmt(r.silver)+' <span>bạc</span></div></div>','rewardP')+paper(recruit+head('Đã vào kho',r.items.length+' món')+'<div class="itemsP">'+items+'</div>'),b('Nhà kho','GSKho.mo()'),btn('Xong','open()','red'))
 }


const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
let activeFx=false,volumeOn=true,ctx
function sound(type){
 if(levels.muted||!levels.master||!levels.ui||!volumeOn||!window.AudioContext)return
 try{
 ctx??=new AudioContext()
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 const t=ctx.currentTime
 const hit=(a,b,d,v,noise=false)=>{
 const g=ctx.createGain(),s=noise?ctx.createBufferSource():ctx.createOscillator()
 if(noise){
 const buf=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*d),ctx.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 s.buffer=buf
 const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+d)
 s.connect(f).connect(g)
 }else{s.frequency.setValueAtTime(a,t);s.frequency.exponentialRampToValueAtTime(b,t+d);s.connect(g)}
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*levels.master*levels.ui/10000,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 g.connect(ctx.destination);s.start(t);s.stop(t+d)
 }
 if(type==='crash'){hit(165,36,.65,.38);hit(6200,240,.49,.29,true);hit(1739,1650,.65,.047)}
 else if(type==='air')hit(450,6300,.35,.18,true)
 else if(type==='gold'){hit(2400,2390,.58,.04);hit(3570,3490,.52,.025)}
 else hit(650,225,.075,.065)
 }catch{}
}
document.addEventListener('click',e=>{if(root.classList.contains('pvpV2')&&e.target.closest('button,.cellP,.lrP,.holeP'))sound('tap')},true)
function enterMotion(m){
 if(reduced())return
 const rise=(selector,delay=0,step=36,dir=0)=>all(selector).forEach((el,i)=>{
 el.animate([{opacity:0,translate:dir?dir*22+'px 0':'0 12px'},{opacity:1,translate:'0 0'}],{duration:295,delay:delay+i*step,fill:'backwards',easing:'cubic-bezier(.17,.82,.26,1)'})
 })
 rise('.paperP',0,15,1);rise('.stageP',0,15,-1)
 rise('.cellP,.oneP,.lrP:not(.columns),.prP:not(.columns)',60,24)
 rise('.caption,.heroCopy,.bottomP,.squadP,.claimP',80,58)
 if(m===3||m===4){
 rise('.wing0 .champ,.wing0 .introP',110,50,-1);rise('.wing1 .champ,.wing1 .introP',110,50,1)
 rise('.vsP,.pointP span',220,42)
 }
 if(m===5){
 const amount=$('.winP .valueP'),v=reportData.points
 rise('.winP .huge,.winP .valueP,.resultP .lineP',50,80)
 const start=performance.now()
 requestAnimationFrame(function tick(t){
 if(!amount.isConnected)return
 const a=Math.max(0,Math.min(1,(t-start-130)/490))
 amount.textContent=(v>0?'+':'')+Math.round(v*(1-(1-a)**3))+' điểm'
 if(a<1)requestAnimationFrame(tick)
 })
 all('.graphP>path').forEach(el=>{const l=el.getTotalLength();el.animate([{strokeDasharray:l+' '+l,strokeDashoffset:l},{strokeDasharray:l+' '+l,strokeDashoffset:0}],{duration:800,delay:120,fill:'backwards'})})
 rise('.graphP>circle',820)
 }
}
function clashUX(doneFX){
 if(activeFx)return doneFX()
 if(reduced()){doneFX();return}
 activeFx=true
 const el=document.createElement('section')
 el.className='clashUX';el.setAttribute('aria-label','Giao đấu')
 el.innerHTML='<div class="duelWorld"><div class="duelDisc"></div>'+all('.wing').map((wing,i)=>'<div class="bannerFX side'+i+'">'+wing.querySelector('.champ').outerHTML+'<b>'+attr(wing.querySelector('.bigName').textContent)+'</b></div><div class="crestFX side'+i+'">'+wing.querySelector('.sealP').outerHTML+'</div>').join('')+'<div class="shockFX"></div><div class="cutFX"></div><div class="coreFX"></div></div>'
 el.style.setProperty('--arenaArt','url(arena-ui/flags.png)');el.style.setProperty('--discArt',getComputedStyle(document.querySelector('.vsP')).backgroundImage);document.body.append(el);$('#game').inert=true
 const timers=[],later=(fn,t)=>timers.push(setTimeout(fn,t))
 const world=el.querySelector('.duelWorld')
 for(let i=0;i<65;i++){
 const spark=document.createElement('i'),angle=137.51*i,dist=12+(i*17)%46
 spark.style.cssText='--angle:'+angle+'deg;--dist:'+dist+'vmin;--length:'+(1+i%7)+'vmin;--lag:'+(540+i%6*14)+'ms'
 world.append(spark)
 }
 let done=false
 function end(){
 if(done)return
 done=true;timers.forEach(clearTimeout);document.removeEventListener('keydown',key,true)
 el.remove();doneFX();activeFx=false
 }
 function key(e){if(['Enter','Escape',' '].includes(e.key)){e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)end()}}
 document.addEventListener('keydown',key,true);el.onclick=end
 sound('air');later(()=>sound('crash'),548);later(end,1450)
}



function openReward(reward,done){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
 const closed=document.querySelector('.treasureP .boxP,.claimP .boxP'),start=closed.getBoundingClientRect()
 const fx=document.createElement('dialog')
 fx.className='revealUX'
 fx.innerHTML='<div class="haloUX"></div><div class="boxUX"><img src="'+closed.src+'"><img src="'+'arena-ui/open.png'+'"><div class="goldUX"></div></div><strong>Rương hạng '+reward.pos+'</strong><button>Bỏ qua　↵</button>'
 document.body.append(fx);fx.showModal()
 const box=fx.querySelector('.boxUX'),end=box.getBoundingClientRect()
 closed.style.visibility='hidden'
 const dx=start.left+start.width/2-end.left-end.width/2,dy=start.top+start.height/2-end.top-end.height/2
 box.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+start.width/end.width+')'},{transform:'none'}],{duration:400,easing:'cubic-bezier(.2,.7,.2,1)'})
 for(let i=0;i<38;i++){
 const spark=document.createElement('i'),theta=i*2.4,r=25+i%7*4
 spark.style.cssText='--x:'+Math.cos(theta)*r+'vmin;--y:'+(Math.sin(theta)*r*.78-8)+'vmin;animation-delay:'+(620+i%6*38)+'ms'
 box.append(spark)
 }
 const chime=setTimeout(()=>sound("gold"),685);const timer=setTimeout(()=>finish(false),1650)
 function finish(skip){
 if(!fx.open)return
 clearTimeout(timer);clearTimeout(chime);fx.close();fx.remove();done()
 if(skip)return
 const chest=$('.treasureP .boxP'),target=chest.getBoundingClientRect()
 chest.animate([{transform:'translate('+(end.left+end.width/2-target.left-target.width/2)+'px,'+(end.top+end.height/2-target.top-target.height/2)+'px) scale('+end.width/target.width+')'},{transform:'none'}],{duration:420,easing:'ease-out'})
 all('.rewardP .valueP,.recruitP,.itemsP>div').forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(14px) scale(.92)'},{opacity:1,transform:'none'}],{duration:320,delay:140+i*65,fill:'backwards',easing:'ease-out'}))
 }
 fx.onclick=()=>finish(true)
 fx.oncancel=e=>{e.preventDefault();finish(true)}
}




 return {nav,open,entry,login,publish,ladder,find,fight,claim,tiers,logout,log,recent:()=>result(board.last)}
})()
