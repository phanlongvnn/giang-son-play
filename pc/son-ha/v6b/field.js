'use strict'
// Engraved emblems drawn on the same 32-unit grid as the campaign seals.
const scoutPaths={
 agents:'M3 15a5 5 0 1 0 10 0 5 5 0 1 0-10 0ZM1 28q1-12 15-6v6ZM19 3h3v26h-3ZM23 4h9l-4 5 4 5h-9Z',
 search:'M14 2a12 12 0 1 0 .1 0ZM14 5a9 9 0 1 0 .1 0ZM14 7a4 4 0 1 0 .1 0ZM7 20q7-8 14 0l-2 2H9ZM21 24l3-3 7 7-3 3Z',
 watch:'M1 18Q16 1 31 18Q16 35 1 18ZM6 18q10 10 20 0-10-10-20 0ZM16 13a5 5 0 1 0 .1 0ZM16 1l3 6h-6ZM4 5l6 3-3 2ZM28 5l-6 3 3 2Z',
 honor:carvings.podium,
 demand:carvings.flag,
 intel:carvings.scroll,
 tank:carvings.shield,
 filter:'M2 5h17v3H2ZM27 5h3v3h-3ZM2 15h4v3H2ZM14 15h16v3H14ZM2 25h14v3H2ZM24 25h6v3h-6ZM21 2h4v9h-4ZM8 12h4v9H8ZM18 22h4v9h-4Z',
 tower:'M1 9q9 1 15-7 6 8 15 7l-4 5H5ZM8 16h16l4 13H4ZM12 19l-1 5h10l-1-5Z',
 melee:'M2 2l7 2 13 14-4 4L4 9ZM16 25l9-9 2 2-9 9ZM23 26l3-3 5 5-3 3ZM30 2l-7 2-5 6 4 4 6-5ZM6 16l9 9-2 2-9-9ZM1 28l5-5 3 3-5 5Z',
 ranged:'M5 2q11 5 13 11h-4l-4-5 2 5H9ZM5 30q11-5 13-11h-4l-4 5 2-5H9ZM2 14.5h22V11l7 5-7 5v-3.5H2Z',
 mage:'M15 1q6 4 5 12l5-5q10 16-8 22 6-6-2-12 1 6-4 10Q0 23 6 11l3 6Q8 11 15 1Z',
 support:'M16 2q-10 12 0 20 10-8 0-20ZM2 10q9 2 11 14Q3 23 2 10ZM30 10q-9 2-11 14 10-1 11-14ZM5 26h22l-4 4H9Z',
 siege:'M3 13L24 3l4 9-21 9ZM14 17a7 7 0 1 0 .1 0ZM14 21a3 3 0 1 0 .1 0ZM21 21l9 5-2 3-7-4Z',
 closed:'M5 13h22v16H5ZM14 18h4v6h-4ZM8 13V9a8 8 0 0 1 16 0v4h-4V9a4 4 0 0 0-8 0v4Z',
 open:'M5 15l3-3 5 5L27 3l3 3-17 17ZM27 15A11 11 0 1 1 19 5l2-3a14 14 0 1 0 9 12Z'
}
function scoutIcon(key){
 return '<svg class="scoutSeal" aria-hidden="true" viewBox="0 0 40 40"><path fill="var(--ngoc)" stroke="var(--dong)" d="M7 1H33L39 7V33L33 39H7L1 33V7Z"/><path transform="translate(4 4)" d="'+scoutPaths[key]+'" fill="var(--vang)" fill-rule="evenodd"/></svg>'
}
function scoutNav(){
 return '<div class="scoutNav">'+['Tìm người','Tìm trong giải','Đối thủ','Danh dự','Nhu cầu','Tình báo'].map((name,i)=>b(scoutIcon(['search','agents','watch','honor','demand','intel'][i])+name,'switchScout('+i+')',i===scoutTab?'picked':'',['Đặt tìm theo vai trò cho tuần tới','Tìm và hỏi mua đấu sĩ trong giải','Xem thông tin đối thủ đã mở','Xem thành tích và danh hiệu','Theo dõi nhu cầu chiêu mộ của các phủ','Xem bảng thống kê đấu sĩ'][i])).join('')+'</div>'
}
// Chỉ số của riêng đấu sĩ khi phong độ 100%, chưa cộng Aura.
function restStats(p){return Q.resolved({...p.source,form:0},[p.source])}
function compareMarket(p,key){
 const get=f=>restStats(f)[key]
 const v=get(p),unit=key==='attackRate'?'/s':''
 const peers=lineup().map(me).sort((a,b)=>Number(b.key===p.key)-Number(a.key===p.key)||Number(roleOf(b)===roleOf(p))-Number(roleOf(a)===roleOf(p)))
 const rows=peers.map(f=>{
  const delta=+(v-get(f)).toFixed(3)
  return f.name+'　'+fmt(get(f))+unit+'　'+(delta>0?'▲ +':delta<0?'▼ ':'＝ ')+fmt(delta)
 })
 const delta=p.sheet.baseDelta[key]||0
 return [cardStats[key][0]+' · '+p.name+'　'+fmt(v)+unit,
  'Đội ra sân, không tính phong độ　 /　 Chênh lệch',...rows,
  s.scout>=3?'Chỉ số gốc so với cùng binh chủng · '+signed(delta)+'%':'Thám Báo cấp 3 mở chênh lệch chỉ số gốc'].join('\n')
}
function marketStatAttr(p,key){
 const d=p.sheet.baseDelta[key]
 const style=s.scout>=3?metricStyle(d):''
 return style+' tabindex="0" class="compareStat" data-tip="'+attr(compareMarket(p,key))+'"'
}
const orderIntent={
 team:'Theo nhiệm vụ của vai trò trong đội.',hold:'Giữ vị trí và chặn đối thủ áp sát.',guard:'Bám theo và che cho đồng đội.',pursue:'Đuổi theo đối thủ để áp sát.',flank:'Vòng sang sườn để tiếp cận hàng sau.',kite:'Giữ khoảng cách khi bị áp sát.',custom:'Chọn riêng cách đánh và di chuyển.'
}
function fieldOrder(a,id){
 return a.personal[id]||game.tactics?.personal?.[fid(id)]||{behavior:'team'}
}
const planCopy=[
 ['Giữ đội hình','Đỡ đòn giữ tuyến. Quân tầm xa đứng sau và bắn địch trong tầm.','Khi chưa rõ địch sẽ đánh cánh nào.'],
 ['Chặn địch áp sát','Khi chủ lực bị nhắm tới, đồng đội trong tầm cùng đánh kẻ áp sát.','Khi chủ lực thường bị áp sát.'],
 ['Dồn đòn vào một mục tiêu','Cùng đánh một địch ở tuyến trước mà nhiều người có thể đánh tới.','Khi cần phá tuyến trước của địch.'],
 ['Nhắm vào tuyến sau','Ưu tiên địch hàng sau khi có thể tiếp cận. Quân tầm xa vẫn giữ khoảng cách.','Khi chủ lực của địch đứng phía sau.']
]
// Dùng luật của sân đã nạp. Khi đang tải sân vẫn có thể xếp đội.
function planPreview(a){
 const ids=present(a.team),engine=arenaFrame?.contentWindow?.BQTactics
 const team=ids.map(id=>({fighterId:fid(id),unitTypeId:me(id).key}))
 const score=id=>{
  const u=Q.D.units[me(id).key],s=u.baseStats
  return s.attack*s.attackRate*(['tank','support'].includes(u.roleId)?Q.D.config.proposed.battleTacticsTuning.primarySupportPowerWeight:1)
 }
 const lead=engine?ids[team.indexOf(engine.primary(team))]:[...ids].sort((i,j)=>score(j)-score(i)||String(fid(i)).localeCompare(String(fid(j))))[0]
 const point=id=>{const i=a.team.indexOf(id);return [109+i%3*141,73+Math.floor(i/3)*87]}
 const names=ids.map(id=>me(id).name.split(' '))
 const name=id=>{
  const parts=names[ids.indexOf(id)]
  return parts.slice(names.filter(p=>p.at(-1)===parts.at(-1)).length>1?-2:-1).join(' ')
 }
 const five=ids.length===5,plan=Q.TACTIC_PLANS[a.tactic]
 function instruction(id){
  const key=me(id).key,t=fieldOrder(a,id),options=Q.allowedBehaviors(key)
  const tank=roleOf(me(id))==='tank',support=roleOf(me(id))==='support',far=options.includes('kite')&&!support
  const ward=ids.find(n=>n!==id&&fid(n)===t.guardId)??lead
  let move=t.behavior==='custom'?t.move:t.behavior
  if(engine)move=engine.resolve(key,t,plan,{five,isPrimary:id===lead}).move
  else if(move==='team'||move==='role'){
   move=tank?'hold':options.includes('flank')?(key==='nongbinh'||key==='giaodai'?'pursue':'flank'):'kite'
   if(plan==='protect'&&id!==lead&&(tank||move==='pursue'))move='guard'
   if(plan==='pressure'||plan==='backline'&&five)move=far&&five?'kite':'pursue'
  }
  if(move==='guard'&&ward===id)move=far||support?'kite':'hold'
  const rear=move==='flank'||plan==='backline',attack=t.behavior==='custom'?t.attack:t.behavior==='pursue'?'nearest':'role'
  const text=move==='guard'?'đứng gần '+name(ward)+' và chặn kẻ áp sát.':
   move==='hold'?'giữ tuyến và đánh kẻ tiến vào khu vực của mình.':
   move==='flank'?'vòng sườn để đánh hàng sau, giao chiến nếu bị chặn.':
   support?(move==='pursue'?'bám đội để hỗ trợ đồng đội.':'giữ khoảng cách và hỗ trợ đồng đội.'):
   plan==='pressure'?(far?'bắn mục tiêu chung khi vào tầm.':'áp sát mục tiêu chung ở tuyến trước.'):
   rear?(far?'ưu tiên bắn hàng sau khi đủ tầm.':'tiến vào tầm để đánh địch hàng sau.'):
   plan==='protect'&&id!==lead?'hỗ trợ đánh kẻ áp sát '+name(lead)+' khi vào tầm.':
   far?'giữ khoảng cách và bắn địch trong tầm.':'tiến vào tầm và bám mục tiêu.'
  return {move,ward,far,support,rear:attack==='backline'||attack==='role'&&rear,text}
 }
 return {ids,lead,point,name,instruction}
}
function previewRoutes(a,selectedId,model){
 const {ids,lead,point,name,instruction}=model
 const [lx,ly]=point(lead),protect=a.tactic===1
 // Điểm địch minh họa, không dùng thông tin đội bạn chưa mở.
 const gap=ids.filter(n=>point(n)[1]===ly).map(n=>point(n)[0])
 const tx=[lx+132,lx-132,533].find(x=>x>45&&gap.every(v=>Math.abs(v-x)>78))||533
 const front=protect?[tx,ly]:[606,158]
 const foes=[[...front,protect?'Áp sát':'Đỡ đòn',protect?'flag':'shield'],[741,78,'Hỗ trợ','heal'],[741,244,'Tầm xa','scheme']]
 const paths=[],tokens=[],colors=['#85d7bd','#ffd16d']
 const defs=colors.map((color,i)=>'<marker id="route'+i+'" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path fill="'+color+'" d="M0 0L5 2.5L0 5Z"/></marker>').join('')
 let shots=false
 for(const id of ids){
  const p=me(id),[x,y]=point(id),t=fieldOrder(a,id),active=id===selectedId
  const {move,ward,far,support,rear}=instruction(id)
  const side=y<=130?1:2
  let [ex,ey]=rear?foes[side]:front,shot=false,bend=0,pad=43
  if(move==='guard'){
   const [gx,gy]=point(ward)
   ex=gx+60;ey=gy;pad=0
   if(protect&&ward===lead&&Math.abs(x-tx)>70&&Math.sign(x-lx)===Math.sign(tx-lx)){ex=tx;ey=ly;pad=44}
   if(ex===x&&ey===y)ex+=58
  }else if(move==='hold'||support||(move==='kite'&&(t.behavior==='kite'||id===lead&&protect))){
   ex=x+(move==='kite'&&!support?-66:94);ey=y;pad=0
  }else if(move==='flank'){
   bend=side===1?-64:64
  }else if(far&&move==='kite'){
   if(a.tactic===0&&t.attack!=='backline'){ex=x+98;ey=y;pad=0}
   else shot=shots=true
  }
  const dx=ex-x,dy=ey-y,len=Math.hypot(dx,dy)||1
  if(!bend&&Math.abs(dx)>192&&Math.abs(dy)<92)bend=y<150?-54:54
  const closeShot=shot&&Math.abs(dx)<50&&Math.abs(dy)<130
  const endX=closeShot?ex-35:ex-dx*pad/len,endY=closeShot?ey:ey-dy*pad/len
  const midY=Math.max(14,Math.min(314,(y+endY)/2+bend))
  const midX=(x+endX)/2+(closeShot?-56:0)
  const route='<path d="M'+x+' '+y+' Q'+midX+' '+midY+' '+endX+' '+endY+'" stroke="'+colors[+active]+'" '+(shot?'stroke-dasharray="6 6"':'')+' marker-end="url(#route'+Number(active)+')"/>'
  if(active)paths.push(route);else paths.unshift(route)
  const title=attr(name(id))+(protect&&id===lead?' · Chủ lực':'')
  tokens.push(b(portrait(p)+'<small>'+title+'</small>','choosePlanner('+id+')','tactMan '+(active?'marked':'')+(protect&&id===lead?' ward':''),p.name+' · '+p.type+' · '+labels[t.behavior],'style="left:'+x/8.5+'%;top:'+y/3.3+'%" aria-label="'+attr(p.name)+'" aria-pressed="'+active+'"'))
 }
 const enemies=foes.map(([x,y,n,k],i)=>'<i class="targetMan '+(a.tactic&&(a.tactic===3?i>0:i===0)?'aim':'')+'" style="top:'+y/3.3+'%;left:'+x/8.5+'%">'+stamp(k)+'<small>'+n+'</small></i>').join('')
 return '<div class="planMap"><svg viewBox="0 0 850 330" preserveAspectRatio="none" aria-hidden="true"><defs>'+defs+'</defs><path d="M490 10V320M14 123H836M14 210H836" stroke="#ffe5b4" opacity=".22" stroke-dasharray="5 6"/><g fill="none" stroke-width="3.2">'+paths.join('')+'</g></svg><div class="planLegend"><b>Quân ta</b><span>Di chuyển'+(shots?'<i></i>Bắn':'')+'</span><b>Quân địch</b></div>'+tokens.join('')+enemies+'</div>'
}
let orderStep=0
function beginOrderLesson(force){
 let done=false
 try{done=localStorage.getItem('gs.v6.orders')===run}catch{}
 orderStep=force?1:0 // FTUE v3: không tự bật bài lệnh riêng khi mở bảng; Quân Sư mỗi lúc chỉ nói một việc
}
function finishOrderLesson(){
 orderStep=0
 try{localStorage.setItem('gs.v6.orders',run)}catch{}
}
function skipOrderLesson(){finishOrderLesson();strategy(false)}
function choosePlanner(id){
 selected=id
 if(orderStep)orderStep=2
 strategy(false)
}
function showPlan(a,id,t,personal,guard,custom){
 const model=planPreview(a),p=me(id),[_,desc,when]=planCopy[a.tactic]
 const advice=planAdvice(model.ids.map(n=>asFighter(me(n))))
 const options=tactics.map(([name],i)=>{
  const plan=Q.TACTIC_PLANS[i],ok=Q.planOpen(game,plan),need=Q.D.config.approved.battleTactics.unlock.plans[plan]
  const recommended=advice?.plan===plan
  const subtitle=ok?planCopy[i][0]:'Mùa '+need.season+' hoặc hạng '+(need.tier===3?'Huyện':'Trấn')
  return b((ok?stamp(['scales','shield','flag','scheme'][i]):scoutIcon('closed'))+'<span>'+name+(recommended?' <i class="advised" aria-label="Quân sư đề xuất">◆</i>':'')+'<small>'+subtitle+'</small></span>',ok?'planDraft.tactic='+i+';strategy(false)':'',a.tactic===i?'picked':'',recommended?'Quân sư · '+advice.why:planCopy[i][2],'aria-pressed="'+(a.tactic===i)+'"')
 }).join('')
 const count=model.ids.filter(n=>fieldOrder(a,n).behavior!=='team').length
 const adviceText=advice?.plan===Q.TACTIC_PLANS[a.tactic]?'Quân sư · '+advice.why:when
 const right='<div class="planHeading">'+h(tactics[a.tactic][0])+'<small>'+attr(adviceText)+'</small></div><p>'+desc+'</p>'+previewRoutes(a,id,model)
 const intent=t.behavior==='team'?model.instruction(id).text:orderIntent[t.behavior]
 const detail=guard?guard+'<span>Chặn kẻ áp sát đồng đội.</span>':custom||'<span><b>'+attr(model.name(id))+'</b> '+attr(intent.charAt(0).toLowerCase()+intent.slice(1))+'</span>'
 const orders='<div class="planOrders">'+portrait(p)+'<div><b>'+attr(p.name)+'</b>'+note(p.type+' · Cấp '+p.level)+'</div><div class="planControls"><div class="behaviorBar">'+personal+'</div><div class="planExtra">'+detail+'</div>'+(t.behavior==='team'?'':'<small>Lệnh riêng của '+attr(model.name(id))+' được ưu tiên khi khác chiến thuật đội.</small>')+'</div></div>'
 const prompt=orderStep===2?'Chọn hành vi cho '+attr(p.name)+'.':orderStep===3?'Bấm Lưu vào nháp để giữ lệnh vừa chọn.':count?count+' đấu sĩ có lệnh riêng':'Chọn chân dung để chỉnh lệnh riêng.'
 const guide='<span class="orderInstruction" aria-live="polite">'+prompt+'</span>'
 const content='<div class="tacticGrid"><div class="planList">'+options+'</div><div class="stack">'+right+'</div></div>'+orders
 const actions=guide+(orderStep?b('Bỏ qua hướng dẫn','skipOrderLesson()','bare'):'')+cancel()+primary('Lưu vào nháp','setPlan()')
 if(!GSFeedback.plan(content,actions))pop('Chiến thuật đội',content,actions,'wide commandRoom')
 modal.dataset.orderStep=String(orderStep)
 if(orderStep===3)modal.querySelector('.actions .red')?.classList.add('beacon')
}

function marketTip(text){
 const [title,heading,...rows]=text.split('\n'),foot=rows.pop()
 return '<strong>'+attr(title)+'</strong><small>'+attr(heading)+'</small>'+rows.map(line=>{
  const [name,value,diff]=line.split('　')
  return '<div><span>'+attr(name)+'</span>'+attr(value)+'<b class="'+(diff.startsWith('▲')?'better':diff.startsWith('▼')?'worse':'')+'">'+attr(diff)+'</b></div>'
 }).join('')+'<small>'+attr(foot)+'</small>'
}
