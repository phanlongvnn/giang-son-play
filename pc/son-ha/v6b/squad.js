'use strict'
const dirty=()=>draft&&JSON.stringify(draft)!==JSON.stringify(changes())
const count=()=>present(draft.team).length
function teamNeed(n){
 return '<span class="teamNeed" role="status">'+n+'/'+target()+' · Cần đủ '+target()+' người để xuất trận</span>'
}
function canApplyTeam(){
 if(!draft||!count()||count()>target())return false
 if(s.season?office().series?.pending:count()!==target())return false
 return present(draft.team).every(id=>{const p=me(id);return p&&!p.inj&&!p.source?.travelId})
}
function validMove(id,i){
 const p=me(id)
 if(!p||p.source?.travelId||p.inj||i<0||i>8||draft.team[i]===id)return false
 return draft.team.includes(id)||draft.team[i]!=null||count()<target()
}
function moveTo(id,i){
 if(!validMove(id,i)){stopDrag();moving=null;squad();return toast('Chọn vị trí khác hợp lệ. Đội được ra sân tối đa '+target()+' người.')}
 const j=draft.team.indexOf(id)
 if(j>=0)draft.team[j]=draft.team[i]
 draft.team[i]=selected=id
 if(!draft.team.includes(draft.leader))draft.leader=id
 moving=dragged=null;squad(true)
 const cell=root.querySelector('[data-cell="'+i+'"]')
 cell.focus({preventScroll:true})
 GSFeedback.light(cell)
 if(j>=0&&j!==i)GSFeedback.light(root.querySelector('[data-cell="'+j+'"]'))
}
function pin(id,transfer=false){
 selected=id
 moving=transfer&&!me(id).inj?id:null
 squad(true);$(`[data-id="${id}"]`)?.focus({preventScroll:true})
}
function cell(i){
 const id=draft.team[i]
 if(moving!=null&&moving!==id)return moveTo(moving,i)
 if(id!=null)return pin(id)
 if(draft.team.includes(selected))return moveTo(selected,i)
 toast('Chọn một người khỏe để đặt vào ô này.')
}
function stopDrag(){
 dragged=null
 all('[data-cell]').forEach(e=>{e.classList.remove('yes','no','over');delete e.dataset.drop})
}
function markCells(id){
 all('[data-cell]').forEach(e=>{
 const i=Number(e.dataset.cell),other=draft.team[i]
 e.classList.add(validMove(id,i)?'yes':'no')
 e.dataset.drop=validMove(id,i)?(other==null?'Đặt quân':draft.team.includes(id)?'Đổi chỗ':'Thay người'):(other===id?'Đang chọn':'Đã đủ '+target())
 })
}
root.addEventListener('dragstart',e=>{
 const a=e.target.closest('[data-id]')
 if(!draft||!a||me(+a.dataset.id).inj)return e.preventDefault()
 hideHint();stopDrag();dragged=+a.dataset.id;moving=null
 e.dataTransfer.setData('text/plain',String(dragged));e.dataTransfer.effectAllowed='move';markCells(dragged)
})
root.addEventListener('dragover',e=>{
 if(dragged==null)return
 const box=e.target.closest('[data-cell]')
 $('.over')?.classList.remove('over')
 if(!box||!validMove(dragged,+box.dataset.cell))return
 e.preventDefault();e.dataTransfer.dropEffect='move';box.classList.add('over')
})
document.addEventListener('drop',e=>{
 const box=e.target.closest('[data-cell]')
 if(dragged!=null){e.preventDefault();const id=dragged;stopDrag();if(box)moveTo(id,+box.dataset.cell)}
})
document.addEventListener('dragend',stopDrag)
window.addEventListener('blur',()=>{if(dragged!=null)stopDrag()})
const squadMark=(key,name)=>'<i class="squadMark" title="'+name+'">'+stamp(key)+'</i>'
// Một nguồn Aura một dòng: cùng tên và cùng mức thì gộp các chỉ số lại.
function auraLines(list){
 const stat={dmg:'công',hp:'máu',pow:'sức chiêu',armorPct:'giáp',spd:'tốc đánh'},order=Object.keys(stat),groups=new Map()
 for(const r of [...list].sort((a,b)=>order.indexOf(a.stat)-order.indexOf(b.stat))){
  const pct=Math.round(r.value*100),key=r.sourceName+'|'+pct
  if(!groups.has(key))groups.set(key,{name:r.sourceName,pct,stats:[]})
  groups.get(key).stats.push(stat[r.stat]||r.stat)
 }
 return [...groups.values()].map(g=>g.name+' · +'+g.pct+'% '+g.stats.join(', '))
}
const squadForm=pct=>`<i class="cellForm ${formLevel(pct)}" aria-hidden="true">${stamp('pulse')}${pct}%</i>`
function squad(partial=false){
 draft??=changes()
 const p=me(selected)||me(lineup()[0])||s.roster[0],bench=s.roster.filter(q=>!q.source?.travelId&&!draft.team.includes(q.id))
 const members=present(draft.team).map(me).filter(Boolean)
 const totals=s.season?measuredPower(members).members:[]
 const live=p=>totals.find(m=>m.id===p.source?.id)?.value??p.power
 const aura=s.season?Q.auraFor(members.map(x=>x.source)):[]
 const lines=auraLines(aura)
 const grid=draft.team.map((id,i)=>{
 const a=me(id),pct=a?fitness(a):null
 // Dấu của người: dưới chân là vòng sáng Aura, cạnh tên là biểu tượng nhỏ. Không treo nhãn lơ lửng cạnh người.
 const buff=a&&aura.some(e=>e.fighterId===a.source?.id),marks=!a?'':(a.source?.captain?squadMark('medal','Đội trưởng'):draft.tactic===1&&draft.leader===id?squadMark('flag','Chủ lực'):'')+(buff?squadMark('aura','Aura cho cả đội'):'')
 return b(a?actor(a)+squadForm(pct)+(a.retiring?'<i class="nh-mark">Mùa cuối</i>':'')+`<span>${s.season?scoutIcon(roleOf(a)):''}<b class="tenNguoi">${a.name.split(' ').slice(-2).join(' ')} ·</b>${live(a)}${marks}</span>`:'+',`cell(${i})`,'cell '+(a?(selected===id?'picked':'')+(buff?' aura':''):'vacant'),a?`${a.name} · ${a.retiring?'Giải nghệ cuối mùa · ':''}${a.type} · ${a.role} · ${live(a)} lực · Phong độ ${pct}%`:'Ô trống',`data-cell="${i}" aria-label="${a?.name||'Ô trống '+(i+1)}" ${a?`draggable="true" data-id="${id}" aria-description="Phong độ ${pct}%"`:''}`)
 }).join('')
 const pages=Math.max(1,Math.ceil(bench.length/3))
 reservePage=Math.min(pages-1,reservePage)
 const pager=pages>1?b('‹',reservePage?'reservePage--;squad()':'','page','Dự bị trước')+(reservePage+1)+'/'+pages+b('›',reservePage+1<pages?'reservePage++;squad()':'','page','Dự bị tiếp'):''
 const reserve=bench.slice(reservePage*3,reservePage*3+3).map(q=>{
 const pct=fitness(q)
 return b(portrait(q)+`<span>${q.name}<small>${q.retiring?"Mùa cuối · ":""}${q.inj?(s.season?ink('injury')+' ':'Dưỡng thương · ')+q.inj+' tuần':q.type+' · '+q.power+' lực'}</small></span>`+squadForm(pct),`pin(${q.id},true)`,'reserve '+(selected===q.id?'picked ':'')+(q.inj?'injured':''),q.inj?'Chỉ xem hồ sơ':q.role+' · Máu '+q.hp+' · Công '+q.atk+' · Giáp '+q.armor+' · Chọn rồi bấm ô đích hoặc kéo vào sân',`draggable="${!q.inj}" data-id="${q.id}" aria-description="Phong độ ${pct}%"`)
 }).join('')
 const left=`<div class="stack"><div class="pair"><div class="line bookSwitch">${s.season?"":b("Đấu sĩ","dossier(selected)","bookOpen")}<h2>Xếp đội <small>${count()}/${target()}　·　${power(draft.team)} lực</small></h2></div>${lines.length?`<div class="teamBuff" tabindex="0" data-tip="${attr(lines.join('\n'))}">${stamp('aura')}<span>${lines.map(attr).join('<br>')}</span></div>`:''}${b((s.season?stamp('scheme')+' Chiến thuật đội · ':'Chiến thuật · ')+tactics[draft.tactic][0]+'　›','strategy()','teamStrategy')}</div><div class="board">${['Tuyến sau','Tuyến giữa','Tuyến trước　→'].map(x=>`<b>${x}</b>`).join('')}${grid}</div><div class="line bench">${pager||tag('Dự bị')}${reserve||note('Chưa có dự bị')}</div></div>`
 const right=panel(`<div class="pair">${tag(p.inj?'Dưỡng thương':draft.team.includes(p.id)?'Đang ra sân':'Dự bị')}${b('Hồ sơ đấu sĩ',`showUnit(${p.id})`)}</div><div class="line squadIdentity">${portrait(p)}<div class="xpName">${h(attr(p.name)+(s.season?distinction(p.source):''))}${s.season?teamXP(p):''}</div></div><div class="pair"><b>${p.type} · Cấp ${p.level}</b>${s.season?conditionHint(p):b('Phong độ · '+fitness(p)+'%','formInfo('+p.id+')','fitness')}</div>`+skillStrip(p,true)+(s.season?'<div class="squadTraits">'+row('Thể trạng',traitText('physique',Q.traitTier(p.source,'physique')))+row('Tâm lý',traitText('mental',Q.traitTier(p.source,'mental')))+'<div class="talentNote">Thiên phú '+talentPair(p)+'</div></div>':'')+`<div>${metrics(p)+row('Hành vi',draft.orders[p.id]||'Theo đội')+(dirty()?row('Lực đội trước → sau',power(s.team)+' → '+power(draft.team)):row(p.role,(draft.team.includes(p.id)?'Lực trên sân · ':'Lực dự bị · ')+live(p)))}</div>`+(p.inj?note(`Chưa thể ra sân · Nghỉ ${p.inj} tuần`):b(moving!=null?'Hủy chuyển':draft.team.includes(p.id)?'Chuyển ô':'Đặt quân',`pin(${p.id},${moving==null})`)),'detail')
 // Một nút đỏ duy nhất theo việc cần làm; các nút khác giữ chỗ, chỉ đổi màu để chân màn không nhảy.
 const quick=s.season&&!office().series?.pending&&count()<target()&&healthy().length>=target(),need=s.phase==='prep'&&shortage()
 const lead=dirty()&&canApplyTeam()?'apply':need?'next':!dirty()&&ready()?'go':quick?'quick':''
 const status=moving!=null?'Chọn ô đích · Esc hủy':s.season&&count()<target()?teamNeed(count()):dirty()?'Bản nháp chưa áp dụng':''
 const draw=partial&&root.matches('.squad')&&root.querySelector('.board')?GSFeedback.squad:layout
 draw(split(left,right),b('Về Phủ',`go('home')`)+(s.season?toolIcon('squad','Tổng quan đội','rosterBook()'):b('Aura','auraInfo()'))+(quick&&lead!=='quick'?b('Xếp nhanh','autoDraft()'):'')+(s.season?toolIcon('manual','Di sản trong phủ','legacyList()'):b('Di sản','dossier('+p.id+',3)'))+`${moving==null&&s.season&&count()<target()?status:'<span>'+status+'</span>'}`,(need?(lead==='next'?primary:b)(nextAction(),`go('market')`):'')+b('Hủy nháp',dirty()?'clearEdit();squad()':'')+(lead==='apply'?primary:b)('Áp dụng',lead==='apply'?'applyTeam()':'')+(lead==='go'?progress():'')+(lead==='quick'?primary('Xếp nhanh','autoDraft()'):''),'squad')
 if(s.season&&draw===layout)doanGan(root.querySelector('.board'))
 if(moving!=null)markCells(moving)
}
function leave(to){
 // Bỏ nháp: vẽ lại đội đã chốt trước khi đi; go() có đường dừng sớm (Chợ chưa mở, có tân binh) không vẽ lại, để lại màn Xếp đội với draft=null.
 pop('Đội hình chưa áp dụng',note(count()<target()?'Áp dụng để lưu vị trí và chiến thuật. Cần đủ '+target()+' người mới có thể xuất trận.':'Áp dụng để giữ vị trí và chiến thuật. Bỏ nháp sẽ khôi phục đội đã chốt.'),b('Ở lại','dismiss()')+b('Bỏ nháp',`clearEdit();render();go('${to}')`)+green('Áp dụng',canApplyTeam()?`applyTeam('${to}')`:''))
}
function applyTeam(to='home'){
 if(!draft||count()!==target()||present(draft.team).some(id=>me(id).inj))return
 commit(()=>Object.assign(s,copy(draft)),'home','Đã áp dụng đội hình')
 if(to!=='home')go(to)
}
let planDraft
function strategy(open=true){
 if(open)planDraft=copy(draft||changes())
 const a=planDraft,ids=present(a.team),p=me(selected)
 const player=ids.includes(selected)?p:me(ids[0])
 const opts=ids.map(id=>`<option value="${id}" ${id===a.leader?'selected':''}>${me(id).name}</option>`).join('')
 const personal=['Theo đội','Giữ tuyến','Hộ vệ','Truy kích','Giữ khoảng cách','Vòng sườn'].map((n,i)=>{
 const l=[1,3,5,5,8,8][i]
 return `<option ${player.level<l?'disabled':''} ${n===a.orders[player.id]?'selected':''} value="${n}">${n}${player.level<l?' · Cấp '+l:''}</option>`
 }).join('')
 pop('Chiến thuật · '+(s.phase==='break'?'Ván '+(s.rounds.length+1):'Đội hình'),`<div class="choices">${tactics.map(([n,t,l],i)=>b(`${n}<small>${l>1?'Mở mùa '+l+' hoặc lên '+(l===2?'Huyện':'Trấn'):t}</small>`,l>1?'':`planDraft.tactic=${i};strategy(false)`,i===a.tactic?'picked':'')).join('')}</div>`+
 `<div class="line">${a.tactic===1?`<label>Chủ lực <select onchange="planDraft.leader=+this.value">${opts}</select></label>`:''}<label>Hành vi <select onchange="selected=+this.value;strategy(false)">${ids.map(id=>`<option value="${id}" ${player.id===id?'selected':''}>${me(id).name}</option>`).join('')}</select></label><select aria-label="Hành vi riêng" onchange="planDraft.orders[${player.id}]=this.value">${personal}</select></div>`+note('Ván đã đánh giữ nguyên chiến thuật. Kết quả mẫu được cố định để duyệt UX.'),cancel()+green(draft?'Lưu vào nháp':'Áp dụng cho ván tới','setPlan()'),'wide')
}
function setPlan(){
 if(draft){
  const guided=orderStep===3
  draft=copy(planDraft);closeModal();squad()
  if(guided){
   const apply=root.querySelector('button[onclick="applyTeam()"]')
   apply?.classList.add('beacon')
   toast(apply?'Bấm Áp dụng để chốt lệnh.':'Xếp đủ đội rồi bấm Áp dụng.')
  }else toast('Đã lưu vào nháp')
 }
 else if(s.phase==='break')commit(()=>Object.assign(s,copy(planDraft)),'home','Đã chốt chiến thuật cho ván tới')
}
function rookies(){
 if(!s.rookie)return
 const summaries={4:'Chịu đòn ở tuyến trước.',5:'Áp sát và đánh mạnh.',6:'Đứng sau, gây sát thương từ xa.'}
 const list=stock().map(p=>panel(
   '<div class="rookieArt">'+portrait(p,'bust')+'</div>'+tag(p.type)+h(p.name)+
   '<p>'+(s.season?p.role:summaries[p.id])+'</p>'+
   '<div class="pair"><s>'+money(p.fee)+'</s><strong>'+money(cost(p))+'</strong></div>'+
   green('Tuyển ngay','recruit('+p.id+')'),'rookie')).join('')
 pop('Chọn người thứ năm','<div class="pair">'+tag('Giảm 50%')+'<b>Ngân khố: '+money(silver())+'</b></div>'+(s.season&&coachMode()!=='off'?note('Cần đủ 5 người để xuất trận. Tuyển 1 tân binh để lấp ô trống.'):'')+'<div class="three">'+list+'</div>',b('So chỉ số','compareRookies()')+b('Để sau','dismiss()'),'wide enlist')
}
function compareRookies(){
 const grid=stock().map(p=>panel(tag(p.type)+h(p.name)+row('Máu',fmt(p.hp))+row('Công',p.atk)+row('Giáp',p.armor)+row('Lực đội',power(s.team)+' → '+(power(s.team)+p.power))+row('Còn sau khi ký',money(silver()-cost(p)))+green('Tuyển · '+money(cost(p)),'recruit('+p.id+')'),'rookie')).join('')
 pop('So chỉ số','<div class="three">'+grid+'</div>',b('Quay lại','rookies()'),'wide',rookies)
}


function teamXP(p){
 const max=p.level>=60,need=max?1:Q.xpAt(p.level+1)-Q.xpAt(p.level)
 return '<div class="teamXP"><progress aria-label="Kinh nghiệm" value="'+(max?1:p.xp)+'" max="'+need+'"></progress>'+(max?'Tối đa':fmt(p.xp)+' / '+fmt(need)+' XP')+'</div>'
}
