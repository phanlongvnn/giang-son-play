'use strict'
// Cửa sổ riêng giữ phím và focus. Mọi thay đổi đội, phí, thưởng và snapshot qua dispatch.
const GSChieuHien=(()=>{
 const R=Q.CH_RULE,rounds=['Tứ kết','Bán kết','Chung kết'],titles=['Dừng ở tứ kết','Dừng ở bán kết','Á quân','Vô địch']
 const roles=['Tất cả','Đỡ đòn','Sát thương','Hỗ trợ','Pháp thuật']
 const roleOf=f=>({TANK:1,DAMAGE:2,SUPPORT:3,MAGIC:4})[Q.D.units[f.key].balanceRole]
 const unit=f=>Q.D.units[f.key].displayName,cat=f=>Q.D.catalog.find(x=>x.unitTypeId===f.key)
 const d=()=>game.chieuHien,team=k=>d().teams[k].map(i=>d().pool[i]),club=k=>attr(k?shortName(game.competition.clubs[k].name):game.name)
 const face=f=>portrait(f,'chFace'),coin=n=>'<span class="coin"><img alt="" src="gs-silver.webp">'+n+' bạc</span>'
 const price=()=>d().award.rank===2?R.price:0
 let host,shadow,app,dlg,selected,filter,page,focus,moving,drag,actions
 function entry(){
  if(!Q.chAvailable(game))return ''
  const info=d()
  return '<div class="stack smallgap bangDoi">'+row('Đại Hội Chiêu Hiền',info?info.award?titles[info.award.rank]:'Đang dự hội':'5 đấu 5')+
    (info&&info.stage!=='done'?note(info.pending?'Đã lưu ván '+(info.games.length+1):info.stage==='draft'?'Đã chọn '+info.teams[0].length+'/5 người':rounds[info.round]):green(info?'Xem kết quả':'Dự đại hội','GSChieuHien.open()'))+'</div>'
 }
 function hide(){
  if(host?.open){if(dlg.open)dlg.close();host.close()}
 }
 function mount(){
  host=document.createElement('dialog')
  host.id='chieuHost';host.setAttribute('aria-label','Đại Hội Chiêu Hiền')
  host.style.cssText='animation:none;position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:none;overflow:hidden;background:var(--nen)'
  const wrap=document.createElement('div');host.append(wrap);document.body.append(host)
  shadow=wrap.attachShadow({mode:'open'})
  shadow.innerHTML='<link rel="stylesheet" href="chieu-hien.css"><main id="chGame"></main><dialog id="chPopup" aria-labelledby="chtitle"></dialog>'
  app=shadow.querySelector('main');dlg=shadow.querySelector('dialog')
  shadow.addEventListener('click',e=>{
   const b=e.target.closest('button[data-ch]')
   if(b&&!b.disabled&&b.isConnected)actions[+b.dataset.ch]?.()
  })
  shadow.addEventListener('change',e=>{
   if(e.target.id==='order')commit('order',{i:focus,behavior:e.target.value},'order')
  })
  shadow.addEventListener('dragstart',e=>{
   const b=e.target.closest('[draggable=true]')
   if(!b)return
   drag=+b.dataset.player;e.dataTransfer.setData('text/plain',String(drag))
  })
  shadow.addEventListener('dragover',e=>{if(drag!=null&&e.target.closest('[data-cell]'))e.preventDefault()})
  shadow.addEventListener('dragend',()=>drag=null)
  shadow.addEventListener('drop',e=>{
   const b=e.target.closest('[data-cell]')
   if(!b||drag==null)return
   e.preventDefault();focus=drag;drag=null;moving=true;cell(+b.dataset.cell)
  })
  host.addEventListener('cancel',e=>{e.preventDefault();if(moving){moving=false;draw()}else hide()})
  host.addEventListener('keydown',e=>{if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault();e.stopPropagation()})
 }
 function open(){
  if(waiting||dirty()||!Q.chAvailable(game))return
  if(!host)mount()
  closeModal();hideHint()
  filter=page=focus=0;selected=drag=null;moving=false
  draw();if(!host.open)host.showModal()
 }
 function commit(op,fields={},focusId){
  const old=app.querySelector('section')?.scrollTop||0
  const ok=dispatch({type:'chieu-hien',op,...fields},'home')
  if(!ok){hide();return}
  if(op==='play')return startRound()
  if(op==='pick'){page=filter=0;selected=null}
  if(op==='enter'||op==='next'){selected=null;focus=0}
  moving=false;draw()
  host.showModal()
  if(focusId){app.querySelector('section').scrollTop=old;shadow.getElementById(focusId)?.focus({preventScroll:true})}
 }
 function result(result){
  if(!dispatch({type:'chieu-hien',op:'result',result,id:'ch-result:'+result.gameId},'home')){exitArena(true);return}
  open()
 }
 const btn=(label,fn,cls='',attrs='')=>'<button class="'+cls+'" data-ch="'+(actions.push(fn)-1)+'" '+attrs+'>'+label+'</button>'
 const main=(t,fn,disabled=false)=>btn(t,fn,'red',disabled?'disabled':'')
 function body(content,left,right,cls){return '<section class="'+cls+'">'+content+'</section><footer>'+left+'<div class="end">'+right+'</div></footer>'}
 function draw(){
  actions=[]
  const stage=d()?.stage||'invite'
  const which={invite:0,draft:1,bracket:2,line:2,result:2,reward:3,done:3}[stage]
  const steps=['Ghi danh','Chọn quân','Thi đấu','Nhận thưởng'].map((t,i)=>'<span class="'+(i===which?'lit':'')+'">'+t+'</span>').join('<i>◆</i>')
  app.innerHTML='<header class="top"><div class="brandX"><img alt="" src="gs-league-badge.webp"><h3>Đại Hội Chiêu Hiền</h3></div><div class="steps">'+steps+'</div>'+btn('Về phủ',hide,'jade')+'</header>'+({invite,draft,bracket,line:formation,result:report,reward,done})[stage]()
 }
 function pop(title,content,label,fn){
  if(dlg.open)dlg.close()
  dlg.innerHTML='<h2 id="chtitle">'+title+'</h2><div class="copy">'+content+'</div><div class="end">'+btn(fn?'Quay lại':'Đóng',()=>dlg.close(),'jade','autofocus')+(fn?main(label,()=>{dlg.close();fn()}):'')+'</div>'
  dlg.showModal()
 }
 // Cùng một cách trình bày trước khi ghi danh và khi đã có kết quả.
 function prizeRow(rank,receipt){
  const amount=R.prizes[rank],net=amount-R.fee
  const award=receipt||{},xp=receipt?Math.round(award.xp):R.xp
  const art=rank===3?'<img alt="" src="gs-league-badge.webp">':'<img alt="" src="gs-chest-'+['dong','bac','vang'][rank]+'-open.webp">'
  const extra=[
   '<span class="sub">Thưởng bạc</span>',
   '<b class="chXP"><img alt="" src="gs-xp.webp"> '+xp+' XP</b><span class="sub">Chia cho quân dưới cấp 60</span>',
   '<b>Mua 1 người</b><span class="sub">Tùy chọn · '+R.price+' bạc</span>',
   '<b>Nhận 1 người miễn phí</b><span class="sub">Chọn trong 5 quân vừa thi đấu</span>'
  ][rank]
  const gain=amount?coin(amount):'<span class="sub">Không thưởng bạc</span>'
  return '<div class="prizeLine tier'+rank+'"><div class="rankArt">'+art+'<strong>'+['Tứ kết','Bán kết','Á quân','Vô địch'][rank]+'</strong></div>'+
    '<div class="cash">'+gain+'<small>'+(net>0?'+':'−')+Math.abs(net)+' bạc sau phí</small></div><div class="perk">'+
    (rank>1?face(receipt?team(0)[0]:{key:rank===3?'songkiem':'khienmay',face:2}):'')+'<div>'+extra+'</div></div></div>'
 }
 function prizes(){
  pop('Phần thưởng đại hội','<div class="prizes">'+[3,2,1,0].map(n=>prizeRow(n)).join('')+'</div><p class="feeNote">Phí ghi danh '+R.fee+' bạc · Chưa tính tiền mua quân và lương.</p>')
 }

 function invite(){
  const range=Q.chRange(game).join('–')
  const heroes=['khienmay','cungthu','songkiem'].map(key=>face({key,face:2})).join('')
  const rules=prizes
  const join=()=>pop('Ghi danh đại hội','<p>Phí '+R.fee+' bạc. Ngân khố còn '+(game.silver-R.fee)+' bạc.</p><p>Cấp '+range+' theo 5 người cấp cao nhất trong phủ. Hoàn tất giải trước khi sang tuần.</p>','Trả '+R.fee+' bạc',()=>commit('enter'))
  return body('<div class="hero">'+heroes+'</div><article class="paper letter"><div class="eyebrow">TUẦN 14　◆　CHỢ GÒ</div><h1>Đại Hội<br>Chiêu Hiền</h1><h3>8 phủ · 5 đấu 5 · Cấp '+range+'</h3><hr><p>Mỗi phủ chọn 5 trong 48 nhân tài. Thứ tự đảo chiều sau mỗi lượt.</p><p>Thắng 2 ván để đi tiếp. Thua một trận là dừng.</p><div class="prize"><img src="gs-chest-open.webp" alt=""><strong>Vô địch được đón một người trong đội về phủ.</strong></div></article>',
   '<b>Ngân khố　'+coin(game.silver)+'</b>',btn('Phần thưởng',rules,'jade')+main(game.silver<R.fee?'Thiếu '+(R.fee-game.silver)+' bạc':'Ghi danh · '+R.fee+' bạc',join,game.silver<R.fee),'gate')
 }
 function talents(f){return [f.talent,f.talent2].map(k=>Q.D.talents[k]?.name).filter(Boolean).join(' · ')}
 const cards=f=>Q.unitCards(f).filter(c=>f.upgrades[c.id])
 function details(f){
  const list=cards(f).map(c=>'<p><strong>'+attr(c.name)+' · Bậc '+f.upgrades[c.id]+'</strong><br>'+attr(c.behavior||'')+'</p>').join('')
  const growth=['Thể','Lực','Thủ','Tốc'].map((t,i)=>t+' '+f.growth[['THE','LUC','THU','TOC'][i]]).join('　')
  pop(attr(f.name)+' · '+f.age+' tuổi','<div class="details"><p>'+unit(f)+' · Cấp '+Q.level(f)+'</p><p>'+talents(f)+'</p><p>'+growth+'</p>'+list+(list?'':'<p>Chưa có thẻ kỹ năng.</p>')+'</div>')
 }
 function profile(f){
  const x=cat(f),st=Q.personal(f),skills=x.baseSkillNames
  const stats=['Máu','Công','Giáp'].map((k,i)=>'<div>'+k+'<b>'+Math.round([st.hp,st.attack,st.armor][i])+'</b></div>').join('')
  const rows=[['Thiên phú',talents(f)],['Chiêu',skills.ACTIVE[0]],['Tuyệt học',skills.ULTIMATE[0]],['Thẻ kỹ năng',cards(f).length+' thẻ']]
  return '<div class="profile paper">'+face(f)+'<h2>'+attr(f.name)+'</h2><b>'+unit(f)+' · Cấp '+Q.level(f)+'</b><p>'+x.role+'</p><div class="stats">'+stats+'</div>'+rows.map(([k,v])=>'<div class="kv"><span>'+k+'</span><b>'+v+'</b></div>').join('')+btn('Thẻ và tăng trưởng',()=>details(f),'jade')+'</div>'
 }
 function choose(f){
  const top=app.querySelector('section').scrollTop
  selected=f.id;draw();app.querySelector('section').scrollTop=top
  shadow.getElementById('p'+f.id)?.focus({preventScroll:true})
 }
 function card(f){
  return btn(face(f)+'<strong>'+attr(f.name)+'</strong><span>'+unit(f)+'</span><em>'+Q.level(f)+'</em>',()=>choose(f),'card '+(selected===f.id?'chosen':''),'id="p'+attr(f.id)+'" aria-pressed="'+(selected===f.id)+'"')
 }
 function inspect(k){
  pop(club(k),team(k).map(f=>'<div class="person">'+face(f)+'<strong>'+attr(f.name)+'</strong><b>'+unit(f)+' · Cấp '+Q.level(f)+'</b></div>').join('')||'Chưa chọn quân')
 }
 function draft(){
  const a=d(),mine=team(0),used=new Set(a.teams.flat()),free=a.pool.filter((f,i)=>!used.has(i))
  const list=free.filter(f=>!filter||roleOf(f)===filter),pages=Math.ceil(list.length/12),visible=list.slice(page*12,page*12+12)
  const f=visible.find(x=>x.id===selected)||visible[0]
  selected=f.id
  const side='<aside><h3>Bạn chọn · '+(mine.length+1)+' / 5</h3>'+Q.chOrder(a).map((k,i)=>btn('<span>'+(i+1)+'</span><b>'+club(k)+'</b><small>'+a.teams[k].length+'/5</small>',()=>inspect(k),k?'':'now')).join('')+'<small>'+(mine.length===4?'Lượt cuối':'Lượt sau đảo chiều')+'</small></aside>'
  const filters=roles.map((t,i)=>btn(t,()=>{filter=i;page=0;draw()},i===filter?'now':'',i&&!free.some(x=>roleOf(x)===i)?'disabled':'')).join('')
  const nav=btn('‹',()=>{page--;draw()},'','aria-label="Trang trước" '+(!page?'disabled':''))+' '+(page+1)+' / '+pages+btn('›',()=>{page++;draw()},'','aria-label="Trang sau" '+(page+1>=pages?'disabled':''))+'<small>'+list.length+' người</small>'
  const center='<div class="pool"><div class="filters">'+filters+'</div><div class="cards">'+visible.map(card).join('')+'</div><div class="pages">'+nav+'</div></div>'
  const slots=Array.from({length:5},(_,i)=>mine[i]?btn(face(mine[i]),()=>details(mine[i]),'','aria-label="'+attr(mine[i].name)+'"'):'<i>'+(i+1)+'</i>').join('')
  return body(side+center+profile(f),'<div class="slots"><b>Đã chọn '+mine.length+'/5</b>'+slots+'</div>',main('Chọn '+attr(f.name),()=>commit('pick',{i:a.pool.indexOf(f),cursor:a.cursor})),'draft')
 }
 function bracket(){
  const a=d(),cols=rounds.map((name,r)=>{
   const pairs=a.rounds[r]||Array(4>>r).fill([null,null])
   return '<div class="brcol"><h3>'+name+'</h3><div>'+pairs.map((pair,i)=>'<div class="match '+(r===a.round&&!i?'live':'')+'">'+pair.map((k,j)=>{
    const score=a.scores[r]?.[i]?.[j]
    return k==null?'<div class="future">Chờ kết quả</div>':btn('<b>'+club(k)+'</b><span>'+(score??'')+'</span>',()=>inspect(k),!k?'now':score<2?'lost':'')
   }).join('')+'</div>').join('')+'</div></div>'
  }).join('')
  const k=Q.chFoe(a)
  return body(cols,'<h3>'+rounds[a.round]+'　·　'+club(0)+' gặp '+club(k)+'</h3>',btn('Xem đối thủ',()=>inspect(k),'jade')+main('Bày trận',()=>commit('line')),'bracket')
 }
 function cell(i){
  if(moving){commit('move',{i:focus,to:i},'cell'+i);return}
  if(d().grid[i]==null)return
  focus=d().grid[i]
  const top=app.querySelector('section').scrollTop
  draw();app.querySelector('section').scrollTop=top;shadow.getElementById('cell'+i).focus({preventScroll:true})
 }
 function formation(){
  const a=d(),f=team(0)[focus],k=Q.chFoe(a),lock=!!a.pending
  const board=ai=>{
   const group=team(ai?k:0)
   const grid=ai?[0,null,2,null,4,null,1,null,3]:a.grid
   return '<div class="board"><h3>'+club(ai?k:0)+'</h3><div>'+grid.map((x,i)=>{
    const p=group[x],txt=p?face(p)+'<b>'+attr(p.name)+'</b>':''
    if(ai)return p?btn(txt,()=>details(p),'cell'):'<div class="cell"></div>'
    return btn(txt,()=>cell(i),'cell '+(focus===x?'chosen':''),'id="cell'+i+'" data-cell="'+i+'" aria-label="'+(p?attr(p.name):'Ô '+(i+1))+'" '+(p&&!lock?'draggable="true" data-player="'+x+'"':''))
   }).join('')+'</div></div>'
  }
  const opts=Q.allowedBehaviors(f.key).filter(t=>!['custom','guard'].includes(t)&&Q.behaviorOpen(f,t)).map(t=>'<option value="'+t+'" '+(a.tactics[focus]===t?'selected':'')+'>'+labels[t]+'</option>').join('')
  const plan='<div class="paper plan">'+face(f)+'<h2>'+attr(f.name)+'</h2><b>'+unit(f)+' · Cấp '+Q.level(f)+'</b><p>'+cat(f).role+'</p><label>Chiến thuật<select id="order" '+(lock?'disabled':'')+'>'+opts+'</select></label>'+btn('Thẻ và tăng trưởng',()=>details(f),'jade')+btn(moving?'Hủy chuyển':'Chuyển ô',()=>{moving=!moving;draw()},'jade',lock?'disabled':'')+'</div>'
  const won=a.games.filter(x=>x.win).length
  const play=()=>{if(lock){hide();startRound()}else commit('play')}
  return body(board(false)+board(true)+plan,(lock?'':btn('Nhánh đấu',()=>commit('bracket'),'jade'))+'<b>'+rounds[a.round]+'　·　'+won+' – '+(a.games.length-won)+'</b>',main((lock?'Tiếp tục':'Vào trận')+' · Ván '+(a.games.length+1),play),'formation')
 }
 function report(){
  const a=d(),r=a.award,score=a.scores[a.round][0],k=Q.chFoe(a)
  const msg=r?prizeRow(r.rank,r):'<h3>Tiếp theo · '+rounds[a.round+1]+' gặp '+club(a.rounds[a.round+1][0][1])+'</h3>'
  return body('<div class="result"><div class="eyebrow">'+rounds[a.round].toUpperCase()+'</div><h1>'+(r?titles[r.rank]:'Thắng trận')+'</h1><div class="score"><h2>'+club(0)+'</h2><strong>'+score.join('　–　')+'</strong><h2>'+club(k)+'</h2></div><div class="teamRow">'+team(0).map(f=>'<div>'+face(f)+'<b>'+attr(f.name)+'</b></div>').join('')+'</div>'+msg+'</div>','<b>'+a.games.map((x,i)=>'Ván '+(i+1)+' · '+(x.win?'Thắng':'Thua')).join('　')+'</b>',main(!r?'Vòng tiếp':r.rank>=2?'Chọn người':'Hoàn tất',()=>commit('next')),'finish')
 }
 function reward(){
  const a=d(),own=team(0),f=own.find(x=>x.id===selected)||own[0]
  selected=f.id
  const pay=price(),wage=Q.wage(game,f),full=game.roster.length>=Q.capacity(game),poor=game.silver<pay
  const skip=()=>pop('Bỏ qua chiêu mộ?','Bạn sẽ mất quyền chọn người của đại hội này.','Bỏ qua',()=>commit('skip'))
  const sign=()=>pop('Đón '+attr(f.name)+' về phủ?','<p>'+unit(f)+' · Cấp '+Q.level(f)+'</p><p>'+(pay?'Trả '+pay+' bạc. Còn '+(game.silver-pay)+' bạc.':'Miễn phí chiêu mộ.')+' Lương tăng '+wage+' bạc mỗi tuần.</p><p>Giữ nguyên thiên phú, chiêu thức và thẻ phối hợp.</p>','Xác nhận',()=>commit('sign',{i:a.pool.indexOf(f)}))
  const msg=full?'Phủ đã đầy. Về phủ để dành chỗ rồi quay lại.':poor?'Thiếu '+(pay-game.silver)+' bạc. Có thể về phủ rồi quay lại.':'Lương '+wage+' bạc mỗi tuần　·　'+(pay?'Giá '+pay+' bạc':'Miễn phí chiêu mộ')
  return body('<div class="offer"><div class="eyebrow">'+titles[a.award.rank].toUpperCase()+'</div><h1>Chọn một người về phủ</h1><div class="five">'+own.map(card).join('')+'</div><p>'+msg+'</p></div>'+profile(f),'<b>Ngân khố　'+coin(game.silver)+'</b>',btn('Bỏ qua',skip,'jade')+main('Đón '+attr(f.name),sign,full||poor),'reward')
 }
 function done(){
  const a=d(),r=a.award,f=a.pool[r.recruit]
  return body('<article class="letter paper">'+(f?face(f):'<img alt="" src="gs-chest-'+['dong','bac','vang','vang'][r.rank]+'-open.webp">')+'<div class="eyebrow">'+titles[r.rank].toUpperCase()+'</div><h2>'+(f?attr(f.name)+' đã gia nhập '+club(0):'Đại hội kết thúc')+'</h2><p>'+(f?unit(f)+' · Cấp '+Q.level(f)+' · Lương '+Q.wage(game,f)+' bạc/tuần':r.rank<2?'Đã nhận thưởng':'Đã bỏ qua chiêu mộ')+'</p>'+(!f&&r.rank<2?prizeRow(r.rank,r):'')+'</article>','<b>Ngân khố　'+coin(game.silver)+'</b>',main('Về Chợ Gò',hide),'gate final')
 }
 return {open,hide,entry,result}
})()
