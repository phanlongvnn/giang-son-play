'use strict'
const GSRank=(()=>{
 let board,busy=false
 const plans={balanced:'Cân bằng',pressure:'Áp sát',backline:'Đánh hàng sau',protect:'Bảo vệ'}
 const post=(action,params={})=>GSCloud.rank({op:'rank',action,season:game.season,size:Q.teamSize(game),online:GSCloud.active,slot:String(run),w:board?.w,...params})
 const button=(text,code)=>act(text,'GSRank.'+code)
 const back=()=>open(board?.page||0)
 function dialog(title,html,actions,goBack=back){
  pop(title,html,actions,'rankBox',goBack)
 }
 async function perform(fn){
  if(busy)return
  busy=true
  const token=run
  try{
   await fn(token)
  }catch(e){
   if(e.status===401&&!GSCloud.active){GSCloud.rankLogin();return}
   dialog('Đấu PvP',note(attr(e.message)),button('Tải lại','open()')+closeButton(),null)
  }finally{busy=false}
 }
 async function list(page){
  const data=await post('board',{page})
  board=data
  const {me,players,n,locked,pid,today,user,due}=data
  const rows=players.map((x,i)=>'<div class="gsRankRow"><b>'+(x.games?'#'+x.pos:'—')+'</b><span>'+attr(x.name)+(pid===x.pid?' · Bạn':'')+'</span><strong>'+x.score+'</strong>'+button(pid===x.pid||today.includes(x.pid)?'Xem':'So tài','preview('+i+')')+'</div>').join('')
  const pager=(page?button('‹','open('+(page-1)+')'):'')+(data.more?button('›','open('+(page+1)+')'):'')
  dialog('BXH tuần · '+n+'v'+n,
   '<div class="pair"><b>'+attr(user)+'　'+(me?.games?'#'+me.pos+' · '+me.score+' điểm':'Chưa xếp hạng')+'</b>'+(!GSCloud.active?button('Đăng xuất','logout()'):'')+'</div>'+
   (data.refresh&&!locked?note('Cập nhật đội để dùng chỉ số đã nuôi. Điểm tuần được giữ nguyên.'):locked?note('Tuần này bạn đã đăng đội từ phủ khác.'):row('Lượt hôm nay',5-today.length+' / 5'))+
   '<div>'+(rows||note('Chưa có đội nào. Đăng đội đầu tiên để người chơi khác thách đấu.'))+'</div>'+
   '<div class="pair"><div>'+pager+'</div>'+(data.last?button('Trận gần nhất','last()'):'')+'</div>',
   button('Thưởng tuần','tiers()')+(due!=null?primary('Mở rương','GSRank.claim()'):'')+
   (!locked?primary(pid?'Cập nhật đội':'Đăng đội','GSRank.preview(-1)'):'')+closeButton(),null)
 }
 function nav(){
  const locked=game.season<4
  return b('<span class="rankIcon" aria-hidden="true">⚔</span>PvP'+(locked?'<img src="gs-lock.webp" alt="Đã khóa" width="15">':GSPhim.kbd('pvp')),'GSRank.open()','rankNav',locked?'Mở từ mùa 4':'Đấu xếp hạng')
 }
 function open(page=0){
  if(game.season<4)return toast('PvP mở từ mùa 4.')
  if(game.phase!=='season'||inTraining())return toast('Vào mùa thi đấu để mở PvP.')
  if(dirty())return toastInBook('Áp dụng hoặc hủy nháp đội hình trước.')
  perform(()=>list(page))
 }
 function team(){return GSRankTeam(game)}
 function preview(i){
  const x=board.players[i],t=x?x.team:team()
  const warning=x&&(board.refresh||x.team.version!==2)?(board.refresh?'Hãy cập nhật đội hình đã nuôi trước khi đấu.':'Đối thủ cần đăng lại đội hình.') :!x?(t.units.length!==board.n?'Cần đủ '+board.n+' quân ra sân.':''):board.locked?'Đội thuộc phủ khác.':!board.pid?'Hãy đăng đội trước.':board.pid===x.pid?'Đội đã đăng của bạn.':board.today.includes(x.pid)?'Đã đấu đội này hôm nay.':board.today.length>=5?'Đã hết lượt hôm nay.':''
  const grid=Array.from({length:9},(_,k)=>{
   const f=t.units.find(u=>u.row*3+u.col===k)
   return '<span>'+(f?(f.captain?'★ ':'')+attr(Q.D.units[f.key].displayName)+(t.version===2?'<small>Cấp '+(f.level??Q.level(f))+'</small>':''):'·')+'</span>'
  }).join('')
  dialog(x?attr(x.name):'Đăng đội · '+attr(game.name),
   row(t.version===2?'Đội hình đã nuôi':'Đội hình cũ',plans[t.plan])+'<div class="gsRankGrid">'+grid+'</div>'+
   note(warning||(x?'Đấu bằng đội đã đăng. Mỗi cặp được thách đấu một lần mỗi chiều trong ngày.':'Công khai tên phủ, loại quân, cấp, vị trí, đội trưởng và chiến thuật. Máy chủ tính lại chỉ số từ dữ liệu nuôi quân.')),
   button('Trở lại','back()')+(!warning?primary(x?'Thách đấu':'Xác nhận',x?'GSRank.fight('+i+')':'GSRank.publish()'):''))
 }
 function tiers(){
  dialog('Rương xếp hạng',Q.rankTiers.map(t=>row(t.grade?'Top '+t.top:'Còn lại',t.silver+' bạc · '+t.count+' món'+(t.grade?' · Tướng '+t.grade:''))).join('')+
   note('Chốt 0h thứ Hai giờ Việt Nam. Đấu ít nhất 1 trận. Thắng +20, hòa +5, thua −10. Bằng điểm xét số trận thắng rồi thời gian đạt điểm sớm hơn.'),
   button('Trở lại','back()'))
 }
 function report(r){
  const lines=r.log.map((pair,i)=>'<span>'+(i+1)+'</span><b>'+pair[0].join(' · ')+'</b><b>'+pair[1].join(' · ')+'</b>').join('')
  dialog((r.points===20?'Thắng':r.points===5?'Hòa':'Thua')+' · '+(r.points>0?'+':'')+r.points+' điểm',
   '<div class="gsRankLog"><span>Lượt</span><b>'+attr(r.names[0])+'</b><b>'+attr(r.names[1])+'</b>'+lines+'</div>'+
   note('Quân sống · Tổng máu. Sau 15 lượt, ưu tiên số quân sống rồi tỷ lệ máu còn lại.'),
   primary('Về BXH','GSRank.open()'))
 }
 function claim(){perform(async token=>{
  const w=board.due,rev=game.revision
  const {reward:r}=await post('claim',{w,rev})
  if(!GSCloud.active){
   if(run!==token||game.revision!==rev)throw Error('Phủ đã đổi. Hãy mở lại rương.')
   if(!game.receipts[r.id]){
    saveGame(Q.rankGift(game,r));project();clearEdit();render()
   }
   await post('ack',{w})
  }
  const items=[...new Set(r.items)].map(k=>attr(GSKho.ten(k))+' × '+r.items.filter(i=>k===i).length)
  const exit=GSCloud.active?()=>location.reload():back
  dialog('Rương hạng '+r.pos,row('Bạc','+'+r.silver)+note(items.join(' · '))+(r.grade?row(attr(Q.D.units[r.key].displayName),r.grade):''),primary('Xong','dismiss()'),exit)
 })}
 return {nav,open,tiers,preview,back,claim,last:()=>report(board.last),
  logout:()=>perform(async()=>{await GSCloud.rank({op:'logout'});board=null;closeModal()}),
  publish:()=>perform(async()=>{await post('publish',{club:game.name,rev:game.revision,team:GSCloud.active?undefined:team()});await list(0)}),
  fight:i=>perform(async()=>{const v=await post('fight',{pid:board.players[i].pid});report(v.report)})}
})()

