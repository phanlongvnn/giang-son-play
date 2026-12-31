'use strict'
let drill
const drillPos=i=>[2-i%3,Math.floor(i/3)]
const atDrill=i=>drill.ids.find(id=>drill.cells[id].join()===drillPos(i).join())
function trainingHome(){
 if(game.onboarding.stage==='chest'){drill=null;return chestScreen()}
 const p=game.onboarding.preseason,m=foundingRules.preseason.matches[p.index],fm=m.formation,n=m.enemies.length
 const pending=game.series?.pending,team=game.roster.filter(f=>Q.supported(f)&&!f.injury)
 const eligible=team.filter(f=>n!==1||f.key!=='thaythuoc').map(f=>f.id)
 const key='v6b:practice:'+run+':'+p.index+':'+p.tries
 // Lần đầu vào (chưa lưu lựa chọn trong phiên) thì chọn sẵn người đủ điều kiện để Vào tập mở ngay.
 let saved=eligible.slice(0,n)
 try{const raw=sessionStorage.getItem(key);if(raw!==null)saved=JSON.parse(raw)}catch{}
 const ids=pending?game.series.ownIds.slice():fm?eligible.slice():[...new Set(Array.isArray(saved)?saved:[])].filter(id=>eligible.includes(id)).slice(0,n)
 const cells={}
 if(fm){
  const back=f=>fm.backRoles.includes(Q.role(f))
  const retry=p.results.some(r=>r.index===p.index)&&eligible.every(id=>game.formation?.[id])
  const order=[...team.filter(back),...team.filter(f=>!back(f))]
  order.forEach(({id},i)=>{
   const unit=pending?.teams[0].find(u=>u.fighterId===id)
   cells[id]=unit?[unit.row,unit.col]:retry?game.formation[id].slice():[i,1]
  })
 }
 // Preview on a copy, so inspecting a rival never consumes a seed or an attempt.
 const previewIds=eligible.slice(0,n)
 const preview=game.series||Q.command(Q.clone(game),{type:'preseason-start',ids:previewIds,...(fm?{cells:Q.preseasonCells(game,previewIds)}:{})}).series
 const rivals=preview.opponent.map((f,i)=>adapt(f,200+i))
 drill={ids,cells,eligible,key,n,fm,pending,rivals,preview,moving:null}
 const cards=team.map(f=>{
  const unit=me(indexOfF(f.id)),ok=eligible.includes(f.id)
  return b('<span class="practiceArt">'+actor(unit)+'</span><b>'+attr(f.name)+'</b><span>'+unit.type+'</span><small>'+(ok?Q.roles[Q.role(f)]:'Hỗ trợ · Không đấu đơn')+'</small><i>✓</i>',ok&&!pending?'selectPractice('+unit.id+')':'','practiceCard','','data-own="'+unit.id+'" aria-pressed="false"')
 }).join('')
 const foes=rivals.map((f,i)=>{
  const u=preview.pending.teams[1].find(t=>t.fighterId===f.source.id)
  const lane=fm&&u?'<small>'+['Tiền tuyến','Giữa','Hậu tuyến'][u.row]+' · Làn '+(u.col+1)+'</small>':''
  return b(portrait(f)+attr(f.type)+lane,'inspectDrill('+i+',true)','drillFoe','','data-foe="'+i+'"')
 }).join('')
 const left=panel('<div class="pair">'+h(fm?'Xếp đội':n===1?'Chọn một đấu sĩ':'Chọn ba đấu sĩ')+
  (n>1&&!fm&&!pending&&eligible.length===n?act('Chọn cả đội','selectPractice()'):tag(m.mode))+'</div>'+
  (fm?'<div class="practiceBoard grow"></div>':'<div class="three grow">'+cards+'</div>')+
  '<div class="practiceCoach" aria-live="polite"></div>','practiceTeam')
 const right=panel(tag('Đối thủ · '+m.enemyName)+'<div class="drillFoes">'+foes+'</div><div class="practiceDetail stack"></div><div class="qsPractice"></div>'+note('Trận tập không tính điểm giải, thua không mất bạc.'),'practiceInfo')
 const play=pending?primary('Tiếp tục','startRound()'):act('Đấu nhanh','train(true)')+primary('Vào tập','train(false)')
 layout(split(left,right),pending?note('Đội hình đã chốt'):act('Bỏ qua tiền mùa','skipPractice()'),play,'practice')
 window.GSV6Advisor?.practice()
 root.firstElementChild.innerHTML='<div class="top">'+tag('Võ đường · '+attr(game.name))+h('Trận tập '+(p.index+1)+'/3')+act(stamp('gear')+' Cài đặt','gameOptions()')+'</div>'
 refreshDrill()
 inspectDrill(indexOfF(drillErrors()[0]||ids[0]||eligible[0]))
}
function inspectDrill(i,foe=false){
 const f=foe?drill.rivals[i]:me(i)
 const u=drill.preview.pending.teams[Number(foe)].find(t=>t.fighterId===f.source.id)
 const stats=u?.resolvedStats||Q.resolved(f.source,[f.source])
 const info={...f,practiceStats:true,hp:stats.hp,atk:stats.attack,armor:stats.armor,sheet:{...f.sheet,attackRate:stats.attackRate}}
 $('.practiceDetail').innerHTML='<div class="line">'+portrait(f)+'<div>'+tag(foe?'Đối thủ':'Đội nhà')+h(attr(f.name))+'</div>'+(foe?'':act('Hồ sơ đấu sĩ','dossier('+f.id+')'))+'</div>'+note(f.type+' · '+f.role+' · Cấp '+f.level)+metrics(info,false)+skillStrip(f)
 all('.drillFoe').forEach((el,j)=>el.classList.toggle('picked',foe&&i===j))
}
function drillErrors(){
 const {fm,cells,ids}=drill
 return fm?ids.filter(id=>fm.backRoles.includes(Q.role(me(indexOfF(id)).source))&&cells[id][0]!==fm.backRow):[]
}
function refreshDrill(){
 const {ids,n,fm,pending,moving}=drill,wrong=drillErrors()
 const valid=ids.length===n&&!wrong.length
 if(!pending)all('.practice .commands button').forEach(el=>el.disabled=!valid)
 all('.practiceCard').forEach(el=>{
  const active=ids.includes(fid(+el.dataset.own))
  el.classList.toggle('picked',active)
  el.setAttribute('aria-pressed',String(active))
 })
 // Một gợi ý đúng bước (coach.js). Quân Sư đang bật thì lời nằm ở dải chân dung; tắt thì dòng trạng thái giữ lời tối thiểu.
 const step=drillLine()
 if(fm)drawDrill(wrong,step)
 all('.practiceCard').forEach(el=>el.classList.toggle('coachPick',step.own!=null&&fid(+el.dataset.own)===step.own))
 window.GSV6Advisor?.practice()
 const spoken=!!root.querySelector('.qsPractice .qs-ribbon:not([hidden])')
 const brief=fm?(wrong.length?' · Chạm hoặc kéo đấu sĩ để đổi ô':' · Đã sẵn sàng vào tập'):(n===1?' · Bấm thẻ khác để đổi người':' · Đủ ba đấu sĩ để vào tập')
 $('.practiceCoach').innerHTML=(fm?'Đội hình ':'Đã chọn ')+'<strong>'+ids.length+' / '+n+'</strong>'+(spoken?brief:'　'+attr(step.text))
 if(valid&&!pending)root.querySelector('.practice .commands .red')?.classList.add('beacon')
 drillHand(step)
 queueMicrotask(()=>window.GSInsights?.screen())
}
function selectPractice(i){
 if(drill.pending||drill.fm)return
 const {eligible,ids,n}=drill,id=i==null?null:fid(i)
 if(i==null&&eligible.length===n)drill.ids=eligible.slice()
 else if(!eligible.includes(id))return
 else if(ids.includes(id))drill.ids=ids.filter(x=>x!==id)
 else if(n===1)drill.ids=[id]
 else if(ids.length<n)drill.ids=[...ids,id]
 else return
 window.GSInsights?.practice('select')
 try{sessionStorage.setItem(drill.key,JSON.stringify(drill.ids))}catch{}
 refreshDrill()
 inspectDrill(i??indexOfF(drill.ids[0]))
}
function drawDrill(wrong,step={}){
 const slots=Array.from({length:9},(_,i)=>{
  const id=atDrill(i),f=id&&me(indexOfF(id))
  const cls=[i%3===0?'rear':'',wrong.includes(id)?'wrong':'',id&&id===drill.moving?'picked':'',id&&id===step.unit&&!drill.moving?'coachPick':'',step.goal&&drillPos(i).join()===step.goal.join()?'coachGoal':''].join(' ')
  return b(f?portrait(f)+'<span>'+f.type+'</span>':'＋',drill.pending?'':'trainCell('+i+')',cls,'','data-drill="'+i+'" draggable="'+!!id+'" aria-label="'+attr((f?.name||'Ô trống')+' · '+['Hậu tuyến','Giữa','Tiền tuyến'][i%3]+' · Làn '+(1+Math.floor(i/3)))+'"')
 }).join('')
 $('.practiceBoard').innerHTML='<div class="drillGrid"><strong>Hàng sau</strong><strong>Giữa</strong><strong>Hàng trước</strong>'+slots+'</div>'
 if(drill.pending)return
 all('[data-drill]').forEach((el,i)=>{
  el.ondragstart=e=>{e.stopPropagation();e.dataTransfer.effectAllowed='move';drill.drag=atDrill(i);e.dataTransfer.setData('text/plain',String(i))}
  el.ondragover=e=>e.preventDefault()
  el.ondrop=e=>{e.preventDefault();if(drill.drag){drill.moving=drill.drag;drill.drag=null;trainCell(i)}}
  el.ondragend=()=>{drill.drag=null}
 })
}
function drillKey(e){
 const i=Number(e.target.closest('[data-drill]').dataset.drill)
 const step={ArrowUp:-3,ArrowDown:3,ArrowLeft:-1,ArrowRight:1}[e.key]
 if(step){
  e.preventDefault()
  if(Math.abs(step)===3||Math.floor(i/3)===Math.floor((i+step)/3))all('[data-drill]')[i+step]?.focus()
 }
 if(e.key==='Escape'&&drill.moving){drill.moving=null;refreshDrill();all('[data-drill]')[i].focus()}
}
function trainCell(i){
 if(drill.pending)return
 const {moving,cells}=drill,id=atDrill(i)
 if(!moving&&!id)return
 if(moving&&moving!==id){
  if(id)cells[id]=cells[moving].slice()
  cells[moving]=drillPos(i)
  window.GSInsights?.practice('move')
 }
 drill.moving=moving?null:id
 refreshDrill();inspectDrill(indexOfF(moving||id));all('[data-drill]')[i].focus()
}
function skipPractice(){window.GSInsights?.practice('skip_prompt');ask('Kết thúc tập luyện?',note('Bạn vẫn nhận rương lập phủ và tiếp tục hướng dẫn mùa đầu.'),'Bỏ qua',"dispatch({type:'preseason-skip'},'home')")}
function practiceResult(){
 const r=game.onboarding.preseason.results.at(-1),win=r.outcome==='win'
 const team=j=>panel(tag(j?r.opponentName:attr(game.name))+r.units.filter(u=>u.side===j).map(u=>row(Q.D.units[u.key].displayName,fmt(u.damage))).join(''))
 pop(win?'Thắng trận tập':'Thử lại trận tập',tag('Trận '+(r.index+1)+' · '+r.elapsed+' giây · Sát thương')+'<div class="two">'+team(0)+team(1)+'</div>'+note(win?(coachMode()!=='off'&&drillAfter(r))||'Hoàn thành bài tập. Kết quả không tính vào giải.':'Thua trận tập không mất bạc. Thử đổi vị trí hoặc chọn lại người.'),primary(game.onboarding.stage==='chest'?'Đến rương lập phủ':win?'Bài tiếp theo':'Thử lại','dismiss()'),'wide')
 window.GSInsights?.checkpoint('p'+(r.index+1)+'_result',game,true)
 window.GSV6Advisor?.result(r)
}
function weekNotice(){
 const l=game.lastWeek,n=game.lineupNotice
 const fresh=n?.id?.startsWith('thay:'+s.season+':'+l.week+':')||n?.id?.startsWith('thay:'+s.season+':'+s.week+':')
 const events=[...(fresh?n.items:[]).map(x=>x.outName+' bị thương · '+(x.inName?x.inName+' vào thay':'Thiếu người thay')), ...s.roster.filter(f=>f.inj).map(f=>f.name+' · Nghỉ '+f.inj+' tuần')]
 if(game.aiMarket.offers.length)events.push(game.aiMarket.offers.length+' đề nghị hỏi mua')
 events.push(...(game.aiMarket.news||[]))
 if(Q.scoutAlerts(game).length)events.push('Có nhân tài mới trong Chợ')
 if(cardQueue().length)events.push(cardQueue().length+' thẻ chờ chọn')
 pop('Tuần '+s.week+' · '+competition(),row('Ngân khố',money(l.opening)+' → '+money(silver()))+row('Lương đã trả',money(l.wage||0))+
 (events.length?'<div class="stack listArea">'+[...new Set(events)].map(note).join('')+'</div>':note(ready()?'Đội đã sẵn sàng cho tuần mới.':'Kiểm tra đội hình trước khi ra sân.')),act('Sổ tuần trước','ledger(false,true)')+(events.length?act('Đội hình',"go('squad')"):'')+primary('Tiếp tục','dismiss()'))
}
