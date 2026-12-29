'use strict'
// Hướng dẫn đầu game: luật giải lần đầu, ba trận tập, mở bộ khởi đầu, Luyện tập quân mượn.
// 22 bài xếp đội theo mốc mùa 1 đã bỏ 22/12/2026. Lõi game60.js vẫn giữ trường coach để đọc save cũ.
const CD=window.GSCoachData,WING=['trên','giữa','dưới']
const coachMode=()=>window.GSAdvisor?.mode||'off'
const cellAt=(row,col)=>col*3+2-row
const sec=t=>String(Math.round(t*10)/10).replace('.',',')
function coachSave(action){
 try{const next=reduce(game,{type:'coach',...action});saveGame(next);project();return true}catch(e){console.warn('Quân Sư chưa ghi được',e.message);return false}
}
// Một lời quản lý cho mỗi việc lần đầu phát sinh, đặt ngay tại nơi ra quyết định.
function coachOnce(key,text){
 if(!game.coach?.active||game.coach.once?.[key]||coachMode()!=='all')return ''
 queueMicrotask(()=>{if(game?.coach&&!game.coach.once[key]&&!dirty()&&!waiting)coachSave({op:'once',key})})
 return text
}
// ---- Ba trận tập: một gợi ý đúng bước ----
function drillLine(){
 const {ids,n,fm,moving}=drill,i=game.onboarding.preseason.index,name=id=>me(indexOfF(id)).type
 if(drill.pending)return{text:'Đội hình đã chốt. Tiếp tục để đánh lại ván đang dở.'}
 if(i===0)return ids.length===1?{text:'Một người đấu trước. Bấm Vào tập để xem.',ready:true}:{text:'Chọn một người đấu trước.'}
 if(!fm){
  if(ids.length<n)return{text:'Còn thiếu '+(n-ids.length)+' người. Chọn đủ ba người.'}
  const far=ids.find(id=>['ranged','mage','siege'].includes(Q.role(game.roster.find(f=>f.id===id))))
  return{text:'Nhìn xem ai đánh được từ xa.',own:far,ready:true}
 }
 const wrong=drillErrors()
 if(!wrong.length)return{text:'Đã sẵn sàng. Vào tập thôi.',ready:true}
 const id=moving&&wrong.includes(moving)?moving:wrong[0],cells=drill.cells
 // Đích: đổi chỗ với người đang đứng nhầm ở hàng sau (một nước sửa hai chỗ), không có thì ô trống hàng sau gần giữa nhất.
 const back=[1,0,2].map(c=>[fm.backRow,c]),at=c=>ids.find(k=>cells[k].join()===c.join())
 const goal=back.find(c=>at(c)&&!fm.backRoles.includes(Q.role(game.roster.find(f=>f.id===at(c)))))||back.find(c=>!at(c))
 const swap=goal&&at(goal),who=swap&&name(swap),second=wrong.length<ids.filter(k=>fm.backRoles.includes(Q.role(game.roster.find(f=>f.id===k)))).length
 const text=second?name(id)+' cũng cần đứng sau. Chọn một ô '+(swap?'':'trống ')+'ở hàng sau.':swap?'Đổi '+name(id)+' với '+who+'.':'Đưa '+name(id)+' về hàng sau.'
 return{text:text+(swap&&moving===id?' Hai người sẽ đổi chỗ.':''),unit:id,goal:goal||null}
}
// Bàn tay chỉ đúng một việc của bước hiện tại: lướt từ quân tới ô đích, hoặc gõ vào chỗ cần bấm.
const HAND='<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M18 3c-2.6 0-4.5 2-4.5 4.500V29l-2.700-2.900c-1.700-1.800-4.400-1.900-6.100-.2-1.500 1.500-1.600 3.900-.3 5.600l9.800 13.300C16.800 49 21 52 27 52h5c7.200 0 12.500-5.300 12.500-12.500V28.500c0-2.300-1.700-4.100-3.900-4.100-1 0-2 .4-2.700 1.100-.5-1.900-2.100-3.200-4-3.200-1.100 0-2.200.5-2.900 1.200-.6-1.700-2.100-2.900-3.900-2.900-1.700 0-3.100.4-4.600 1.100V7.500C22.500 5 20.600 3 18 3z"/><path fill="#e7c284" d="M16 49H41L39 57H18Z"/><path fill="#573918" stroke="none" d="M28 50l4 3-4 3-4-3Z"/></svg>'
function drillHand(step){
 root.querySelectorAll('.coachHand').forEach(el=>el.remove())
 if(drill.pending)return
 const {ids,cells,moving,eligible}=drill,cell=c=>c&&$('[data-drill="'+cellAt(c[0],c[1])+'"]')
 let from=null,to=null
 if(step.ready)from=root.querySelector('.practice .commands .red')
 else if(step.unit){
  const a=cell(cells[step.unit]),g=cell(step.goal),partner=step.goal&&ids.find(k=>cells[k].join()===step.goal.join())
  if(!moving){from=a;to=g}
  else if(moving===step.unit)from=g
  else if(moving===partner)from=a
 }else from=[...root.querySelectorAll('.practiceCard')].find(el=>{const id=fid(+el.dataset.own);return eligible.includes(id)&&!ids.includes(id)})
 if(!from)return
 from.insertAdjacentHTML('beforeend','<i class="coachHand'+(to?' glide':step.ready?' down':'')+'">'+HAND+'</i>')
 if(!to)return
 const h=from.lastElementChild
 h.style.setProperty('--x',50+(to.offsetLeft+to.offsetWidth/2-from.offsetLeft-from.offsetWidth/2)/from.offsetWidth*100+'%')
 h.style.setProperty('--y',50+(to.offsetTop+to.offsetHeight/2-from.offsetTop-from.offsetHeight/2)/from.offsetHeight*100+'%')
}
function drillAfter(r){
 const i=r.index,o=id=>r.obs?.units?.[id],own=r.units.filter(u=>u.side===0)
 if(r.outcome!=='win')return ''
 if(i===0)return 'Quân tự đánh. Chủ công chọn người trước trận.'
 const far=own.find(u=>['ranged','mage','siege'].includes(Q.D.units[u.key]?.roleId))
 if(i===1)return far?Q.D.units[far.key].displayName+(o(far.id)?.hit?' đánh được từ xa. Ván sau thử đặt phía sau.':' là người đánh xa. Ván sau thử đặt phía sau.'):''
 const n=far&&o(far.id)?.n
 return far&&n>0&&o(far.id).hurt?Q.D.units[far.key].displayName+' đã đánh được '+n+' đòn trước lần đầu bị đánh.':'Cách xếp này đã được giữ cho đội của ta.'
}
// ---- Quyền bộ khởi đầu: hồ sơ cục bộ, ngoài save từng phủ ----
const sessionStarters=new Set()
const openStarters=()=>Q.starterUnlocks(GSCloud.active?{getItem:()=>null}:localStorage,[...sessionStarters])
function grantStarters(quiet=false){
 if(GSCloud.active||previewHud||!game)return
 let add=[]
 try{add=Q.grantStarters(localStorage,game)}
 catch{
  add=Q.starterProof(game).filter(id=>!openStarters().includes(id))
  if(add.length&&!quiet)toast('Không lưu được quyền mở bộ. Quyền được giữ tới khi đóng trang.')
 }
 add.forEach(id=>sessionStarters.add(id))
}
const starterName=id=>starters.find(x=>x.id===id)?.name||''
function starterLine(rule){
 const id=Object.entries(foundingRules.starterAccess.unlockOnce).find(([,r])=>r===rule)?.[0]
 return id&&openStarters().includes(id)&&game.onboarding.starter!==id?'Đã mở '+starterName(id)+' cho lần lập phủ sau.':''
}
// ---- Luyện tập tùy chọn: quân mượn, đối thủ cố định, tách khỏi save ----
let lab=null
const labName=key=>Q.D.units[key].displayName
function labMenu(){
 if(plan||waiting||inTraining()||game.series?.pending||(game.series&&!game.series.settled))return toast('Hoàn tất cuộc đấu đang dở trước khi luyện tập.')
 document.querySelector('dialog.qs-book[open]')?.close()
 lab=null
 pop('Luyện tập',tag('Quân mượn · Không tính vào giải')+'<div class="three labList">'+CD.labs.map((l,i)=>b('<b>'+attr(l.name)+'</b><small>'+attr(l.goal)+'</small>','labOpen('+i+')','labCard')).join('')+'</div>',closeButton(),'wide')
}
function labOpen(i){
 const def=CD.labs[i]
 lab={def,cells:Object.fromEntries(def.teams[0].map(u=>[u.id,[u.row,u.col]])),moving:null,hint:false,runs:lab?.def===def?lab.runs:[],input:null}
 labScreen()
}
function labScreen(){
 const {def,cells,moving,hint}=lab,goal=hint?def.move.find(m=>cells[m[0]].join()!==m[1]+','+m[2]):null
 const grid=(side)=>'<div class="labGrid'+(side?' foe':'')+'">'+(side?['Trước','Giữa','Sau']:['Sau','Giữa','Trước']).map(x=>'<strong>'+x+'</strong>').join('')+Array.from({length:9},(_,k)=>{
  const col=Math.floor(k/3),row=side?k%3:2-k%3,u=def.teams[side].find(u=>(side?[u.row,u.col]:cells[u.id]).join()===row+','+col)
  const cls=[u&&moving===u.id?'picked':'',goal&&u?.id===goal[0]?'coachPick':'',goal&&!side&&row===goal[1]&&col===goal[2]?'coachGoal':''].join(' ')
  const body=u?portrait({key:u.key,extra:!dossiers[u.key]})+'<span>'+labName(u.key)+'</span>':'＋'
  return side?'<div class="labCell">'+body+'</div>':b(body,'labCell('+row+','+col+')',cls,'','aria-label="'+attr((u?labName(u.key):'Ô trống')+' · '+['Trước','Giữa','Sau'][row]+' · Cánh '+WING[col])+'"')
 }).join('')+'</div>'
 const who=labName(def.teams[def.metric.fighterId[0]==='A'?0:1].find(u=>u.id===def.metric.fighterId).key)
 const line=r=>{
  const o=r.obs?.units?.[def.metric.fighterId],foe=id=>labName(def.teams.flat().find(u=>u.id===id).key)
  const fact=!o?'':def.metric.kind==='fall'?(o.fell==null?who+' còn trên sân':who+' ngã ở giây '+sec(o.fell)):o.hit?'Đòn đầu của '+who+' trúng '+foe(o.hit[1])+' ở giây '+sec(o.hit[0]):''
  return row((r.outcome==='win'?'Thắng':'Thua')+' · '+sec(r.elapsed)+' giây',attr(fact))
 }
 pop('Luyện tập · '+def.name,tag('Quân mượn · Không tính vào giải')+'<p class="labGoal">'+attr(hint?def.hint:def.goal)+'</p><div class="labField"><div>'+tag('Quân ta · '+tactics[Q.TACTIC_PLANS.indexOf(def.plan)][0])+grid(0)+'</div><div>'+tag('Đối thủ')+grid(1)+'</div></div>'+
  (lab.runs.length?'<div class="labRuns">'+lab.runs.slice(-2).map(line).join('')+'</div>':''),
  act('Rời','labMenu()')+(hint?'':act('Gợi ý','lab.hint=true;labScreen()'))+act('Xếp lại','labOpen('+CD.labs.indexOf(def)+')')+act('Đấu nhanh','labStart(true)')+primary('Vào tập','labStart(false)'),'wide labRoom',labMenu)
}
function labCell(row,col){
 const {def,cells}=lab,at=def.teams[0].find(u=>cells[u.id].join()===row+','+col)
 if(lab.moving&&lab.moving!==at?.id){
  if(at)cells[at.id]=cells[lab.moving].slice() // đổi chỗ đồng thời
  cells[lab.moving]=[row,col];lab.moving=null
 }else lab.moving=lab.moving?null:at?.id||null
 labScreen()
}
function labInput(){
 const {def,cells}=lab,token=crypto.randomUUID(),rank={THE:'B',LUC:'B',THU:'B',TOC:'B'}
 return {id:'lab:'+def.id+':'+token.slice(0,8),token:'lab:'+token,seed:def.seed,mode:'5v5',size:5,practice:true,edict:null,edictDefinition:{},
  teamNames:['Quân mượn','Đối thủ tập'],aiSmart:[1,1],aiCoord:[false,false],
  teamTactics:[{preset:def.plan,...(def.primary?{primaryId:def.primary}:{})},{preset:def.foePlan}],
  teams:def.teams.map((t,side)=>t.map(u=>({fighterId:u.id,side,unitTypeId:u.key,name:labName(u.key),row:side?u.row:cells[u.id][0],col:side?u.col:cells[u.id][1],captain:u.captain,level:def.level,growthRanks:{...rank},resolvedStats:{...u.stats},skillUpgrades:{},fx:{crit:.1},tactics:{behavior:'team'}})))}
}
function labStart(fast){
 if(waiting||!lab||dirty())return
 lab.input=labInput()
 closeModal();waiting=true;fastMode=fast
 const box=$('#combat')
 root.inert=true;box.hidden=false
 box.classList.add('arriving');box.querySelector('.combatHelp').hidden=true
 const banner=name=>'<div><div class="pennant"></div><h3>'+attr(name)+'</h3></div>',round='Luyện tập · '+lab.def.name
 box.querySelector('aside').innerHTML='<h2>'+attr(round)+'</h2><div class="v6Pair">'+banner('Quân mượn')+'<b>VS</b>'+banner('Đối thủ tập')+'</div><p>'+(fast?'Đang tính kết quả…':'Đang vào sân…')+'</p><i></i>'
 box.querySelector('#combat>div>span').textContent=round
 guardArena()
 if(!arenaFrame)makeArena([...new Set(lab.input.teams.flat().map(f=>f.unitTypeId))].join(','))
 else sendGame()
}
function labResult(result){
 lab.input=null
 lab.runs.push({outcome:result.outcome,elapsed:result.elapsed,obs:result.obs})
 labScreen()
}
function labAbort(msg){
 if(!lab)return
 lab.input=null;labScreen()
 if(msg)toast(msg)
}
