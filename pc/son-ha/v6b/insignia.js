'use strict'
// Solid 32-unit signs with engraved cutouts. Warm ivory cuts read on the dark nav, ink on paper.
const carvings={
 heart:'M16 29Q2 19 2.500 11C3 3 13 2 16 8.500C19 2 29 3 29.500 11Q30 19 16 29Z',
 aura:'M16 8a8 8 0 1 0 .1 0ZM16 12a4 4 0 1 1-.1 0ZM14.500 1h3v4.500h-3ZM14.500 26.500h3V31h-3ZM1 14.500h4.500v3H1ZM26.500 14.500H31v3h-4.500ZM5 7l2-2 3.500 3.500-2 2ZM21.500 23.500l2-2L27 25l-2 2ZM25 5l2 2-3.500 3.500-2-2ZM8.500 21.500l2 2L7 27l-2-2Z',
 merit:'M3 6l8 6 5-10 5 10 8-6-4 16H7ZM16 12l-3 5 3 3 3-3ZM7 25h18v3H7Z',
 purse:'M8 3l6 2 2-3 3 3 5-2-3 6H11ZM11 11h10Q36 29 16 29T11 11ZM16 14l-6 6 6 6 6-6ZM14 18h4v4h-4Z',
 rank:'M3 15h7v13H3ZM12 5h8v23h-8ZM22 11h7v17h-7Z',
 talent:'M16 1l2 4-2 3-2-3ZM16 9q-9 9 0 16 9-7 0-16ZM3 12q8 2 9 13-9-1-9-13ZM29 12q-8 2-9 13 9-1 9-13ZM6 27h20l-3 3H9Z',
 edict:'M5 3h3v26H5ZM24 3h3v26h-3ZM8 5h16v3H8ZM8 24h16v3H8ZM10 11h11v3H10ZM10 18l3-2 3 3 5-5 2 2-7 7Z',
 squad:'M2 13L16 3l14 10ZM9 15h14q-1 8-7 8t-7-8ZM3 29q1-5 8-6l5 4 5-4q7 1 8 6Z',
 scheme:'M2 4l10 3 8-3 10 3v22l-10-3-8 3-10-3ZM5 8v16l7 2 8-3 7 2V9l-7-2-8 3ZM7 20l5-7 4 3 4-4h-2v-2h7v7h-2v-4l-7 7-4-3-3 5Z',
 bell:'M3 24q4-4 4-10 0-7 7-8V3h4v3q7 1 7 8 0 6 4 10ZM9 18v3h14v-3ZM12 26h8q-4 7-8 0Z',
 pulse:'M3 26Q12 17 5 9Q20 16 3 26ZM10 29Q23 15 13 2Q33 14 10 29ZM20 27Q28 20 25 11Q35 20 20 27Z',
 scroll:'M4 8q0-5 5-5h15q6 0 6 8h-6v13q0 5-5 5H6q-5 0-5-9h5V8ZM9 6v14h10v4q2 4 2 0V6ZM5 23q0 3 3 3h8v-3ZM11 10h8v3h-8ZM11 15h6v2h-6Z',
 podium:'M7 4h18q0 15-7 17v4h6l2 4H6l2-4h6v-4Q7 19 7 4ZM16 7l2 3 4 1-3 2v4l-3-2-3 2v-4l-3-2 4-1ZM6 6H1q0 11 9 12l-2-3q-4-2-4-6h2ZM26 6h5q0 11-9 12l2-3q4-2 4-6h-2Z',
 flag:'M4 2h3v28H4ZM9 6Q14 2 21 6l9-2-5 8 5 7q-6 3-11 1t-10 1ZM16 8l-4 5 4 4 4-4Z',
 heal:'M13 2h6v6h6v6h-6v6h-6v-6H7V8h6ZM2 18q11 1 13 11Q4 28 2 18ZM30 18q-11 1-13 11 11-1 13-11Z',
 medal:'M16 2a10 10 0 1 0 .1 0ZM16 6l2 4 5 1-4 3 1 4-4-2-4 2 1-4-4-3 5-1ZM9 21l5 3-3 6-2-3-5 1ZM23 21l-5 3 3 6 2-3 5 1Z',
 scales:'M14 3h4v4h11v3H18v16h6v3H8v-3h6V10H3V7h11ZM7 10l6 10q-6 9-12 0ZM7 14l-3 5h6ZM25 10l6 10q-6 9-12 0ZM25 14l-3 5h6Z',
 fan:'M1 11Q16-4 31 11L16 29ZM14 6l2 16 2-16ZM6 11l8 11L9 9ZM26 11l-8 11 5-13Z',
 manual:'M2 5Q9 3 16 7q7-4 14-2v22q-7-2-14 2-7-4-14-2ZM5 8v15l9 2V10ZM27 8v15l-9 2V10ZM7 12l5 1v3l-5-1ZM25 12l-5 1v3l5-1Z',
 sand:'M5 3h22v3h-2q0 6-6 10 6 4 6 10h2v3H5v-3h2q0-6 6-10-6-4-6-10H5ZM10 6l2 5h8l2-5ZM16 18l-6 8h12Z',
 shield:'M16 2l13 5q0 17-13 23Q3 24 3 7ZM16 6l-9 4q1 11 9 16 8-5 9-16ZM16 9l5 6-5 7-5-7Z',
 chart:'M3 7h7v20H3ZM13 3h6v26h-6ZM22 7h7v20h-7ZM5 11h3v9H5ZM15 8h2v12h-2ZM24 11h3v9h-3Z',
 gear:'M13 2h6l1 4 3 1 4-1 3 6-3 3v3l3 3-4 5-4-1-2 1-1 4h-6l-1-4-3-1-4 1-3-6 3-3v-3l-3-3 4-5 4 1 2-1ZM16 9a7 7 0 1 0 .1 0ZM16 13a3 3 0 1 0 .1 0Z',
 seal:'M3 23h26v6H3ZM6 21v-5q8 0 5-6a6 6 0 1 1 10 0q-3 6 5 6v5ZM16 5l-3 3 3 3 3-3Z'
}
function stamp(key,title=''){
 const path=carvings[key]
 return '<svg class="mark mark-'+key+'" viewBox="0 0 32 32" aria-hidden="true" focusable="false"'+(title?' data-tip="'+attr(title)+'"':'')+'><path stroke="none" fill="currentColor" fill-rule="evenodd" d="'+path+'"/></svg>'
}
const toolIcon=(key,label,click,extra='')=>b(stamp(key),click,'iconOnly '+extra,label,'aria-label="'+attr(label)+'"')
const badge=(key,label,tip)=>'<span class="cue"'+(tip&&tip!==label?' tabindex="0" data-tip="'+attr(tip)+'"':'')+'>'+stamp(key)+label+'</span>'
const amount=(n,unit='')=>'<strong class="'+(n<0?'loss':n>0?'gain':'')+'">'+signed(n)+unit+'</strong>'
function tinyFace(f){
 const key=f.unitTypeId||f.key
 return portrait({key,heroId:f.heroId,face:f.face},'thumb')
}

function skillUpgrades(p,i){
 const list=Q.unitCards(p.source||p)||[]
 return list.filter(c=>c.slot===['PASSIVE','ACTIVE','ULTIMATE'][i]&&p.source.upgrades[c.id]&&(!c.th||(!i&&p.source.heroId!=='bui-khe')))
 .map(c=>'<p class="upgrade">'+stamp('manual')+'<b>'+attr(c.name)+(c.maxRank>1?' · '+p.source.upgrades[c.id]+'/'+c.maxRank:'')+'</b> '+GSSkillTooltip.highlight(Q.cardText(p.source,c)+(c.th?' '+c.rankEffects[0]:''))+'</p>').join('')
}
function formLevel(pct){return pct>=92?'high':pct>=68?'good':pct>=40?'low':'spent'}
function condition(p){
 const pct=fitness(p)
 return '<span class="condition '+formLevel(pct)+'">'+stamp('pulse')+'Phong độ '+pct+'%'+(p.source?.form?' · '+signed(p.source.form)+'% chỉ số':'')+'</span>'
}
function conditionHint(p){
 const f=p.source,v=Q.D.config.proposed.management60Runtime.seasonManagement.expansion,T=v.traits
 const m=Q.traitTier(f,'mental'),phys=Q.traitTier(f,'physique')
 const change=x=>signed(Math.round(100*(x-1)))+'%'
 const text=[
  'Phong độ · '+fitness(p)+'% · Chỉ số '+signed(f.form||0)+'%',
  ...(fitness(p)<70?['Cách hồi nhanh: Cho dự bị nghỉ 1 tuần hoặc nâng Y Quán.']:[]),
  'Thanh 0% tương ứng giảm '+v.formLimit+'% chỉ số.',
  'Mỗi ván −'+fmt(v.playCost)+'%, thua thêm −'+fmt(v.defeatCost)+'% trước Tâm lý và Y Quán.',
  'Nghỉ trọn tuần · Hồi '+fmt(Q.formRecovery(f,office().facilities.yt))+' điểm % chỉ số, tối đa về mức gốc',
  'Tâm lý '+m+'/5 · '+(m===3?'Mức chuẩn':'Mất '+change(T.mental.formLoss[m-1])+' · Hồi '+change(T.mental.formGain[m-1])),
  'Thể trạng '+phys+'/5 · '+(phys===3?'Nguy cơ chuẩn':'Nguy cơ chấn thương '+change(T.physique.injuryChance[phys-1])),
  p.sheet.innateTalent.name+' · '+p.sheet.innateTalent.description,
  p.sheet.secondTalent.name+' · '+p.sheet.secondTalent.description
 ].join('\n')
 return '<span class="fitness" tabindex="0" data-tip="'+attr(text)+'" aria-label="'+attr(text)+'">'+condition(p)+'</span>'
}
function legacyList(){
 pop('Di sản trong phủ','<div class="shortList">'+s.roster.map(p=>b(tinyFace(p.source)+'<b>'+p.name+'</b><span>'+attr(p.legacy||'Chưa nhận')+'</span>','dossier('+p.id+',3)','personLine')).join('')+'</div>',act('Sổ danh dự','GSRetirement.album()')+closeButton(),'wide')
}
function talentFilter(){
 const a=game.scoutAlert
 pop('Báo nhân tài','<label><input id="alertOn" type="checkbox" '+(a.enabled?'checked':'')+'> Bật thông báo</label>'+
 '<label>Tiềm năng <select id="alertMin"><option value="4">Từ 4/5</option><option value="5" '+(a.min===5?'selected':'')+'>5/5 · Xuất chúng</option></select></label>'+
 '<label>Vai <select id="alertRole"><option value="">Tất cả vai</option>'+Object.entries(Q.roles).filter(([k])=>k!=='siege').map(([k,n])=>'<option value="'+k+'" '+(k===a.role?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+note('Tự dò ứng viên trong Chợ, miễn phí.'),cancel()+green('Lưu','applyAlert()'))
}
function applyAlert(){
 if(dispatch({type:'alert-config',enabled:$('#alertOn').checked,min:+$('#alertMin').value,role:$('#alertRole').value},view))talentList()
}
function talentList(){
 if(s.scout<4)return pop('Báo nhân tài',note('Cần Thám Báo cấp 4.'),act('Xem công trình','building(1)')+closeButton())
 const matches=Q.scoutAlerts(game)
 const people=stock().filter(p=>matches.some(o=>o.id===p.quote.offerId))
 pop('Nhân tài trong Chợ',people.map(p=>act(tinyFace(p.source)+p.name+' · '+p.type+' · '+money(p.fee),'candidate('+p.id+')')).join('')||note(game.scoutAlert.enabled?'Chưa có ứng viên phù hợp.':'Chưa bật thông báo.'),act(stamp('bell')+' Cài báo','talentFilter()')+closeButton())
}
function candidateGrowth(p,full=true){
 const f=p.source,d=p.sheet,ranks=Q.D.rankNames,index=Math.round(Object.values(f.growth).reduce((sum,v)=>sum+ranks.indexOf(v),0)/4)
 return s.scout<2?'Chưa rõ':s.scout===2?'Khoảng '+ranks[Math.max(0,index-1)]+' – '+ranks[Math.min(4,index+1)]:!full?Q.potential(f)+'/5':Q.potential(f)+'/5 · '+Object.values(d.growthRanks).map((r,i)=>['Thể','Lực','Thủ','Tốc'][i]+' '+SquadPotential.badge(r)).join(' ')
}
function applicant(p){
 const f=p.source,d=p.sheet,growth=candidateGrowth(p)
 const ready=game.progress.firstMatch&&silver()>=p.fee&&capacity()>s.roster.length&&(!game.series||game.series.settled)
 pop(p.name,'<div class="line">'+portrait(p,'bust')+'<div class="stack grow">'+tag(p.type+' · '+f.age+' tuổi · Cấp '+p.level)+h(d.role)+row('Thể trạng · Tâm lý',scoutedTrait(f,'physique')+' · '+scoutedTrait(f,'mental'))+row('Tiềm năng',growth)+row(stamp('talent')+' Thiên phú',s.scout>=3?talentTag(d.innateTalent)+' · '+talentTag(d.secondTalent):'Thám Báo cấp 3')+(s.scout>=3?note(d.innateTalent.description)+note(d.secondTalent.description):'')+row('Phí ký / tuần',money(p.fee)+' / '+money(p.wage))+'</div></div>'+
 '<div class="kitNotes">'+d.skills.map((line,i)=>'<div>'+skillImage(p,i)+'<span>'+GSSkillTooltip.highlight(line)+'</span></div>').join('')+'</div>',cancel()+primary('Ký · '+money(p.fee),ready?'askBuy('+p.id+')':''),'wide prospect')
}
function honorRoll(){
 const former=game.retired.slice().reverse()
 return h('Sổ danh dự')+'<div class="stack listArea">'+(former.map((f,i)=>{
  const heir=[...game.roster,...former].find(r=>r.id===f.inheritedTo?.recipientId)
  return b(tinyFace(f)+attr(f.name)+' · Mùa '+f.retiredSeason+(f.leftBy==='teach'?' · Truyền nghề':'')+(heir?' → '+attr(heir.name):''),'GSRetirement.album('+(former.length-1-i)+')','personLine')
 }).join('')||note('Chưa có đấu sĩ rời phủ.'))+'</div>'
}
let intelMetric='kills',intelAvg=false
function rankings(by='points',avg=false,inline=false){
 if(!inline&&view==='scouts'&&scoutTab===5){intelMetric=by;intelAvg=avg;return scouts(true)}
 const stats=new Map(Q.individualTable(game).map(t=>[t.id,t]))
 const rows=game.competition.clubs.flatMap(c=>(c.id==='player'?game.roster:c.roster).map(f=>({c,f,r:stats.get(f.id)||{}})))
 const value=r=>(r[by]||0)/(avg?(r.games||1):1)
 const opts={points:'Điểm',kills:'Hạ gục',damage:'Sát thương',taken:'Gánh chịu',healing:'Hồi máu',assists:'Hỗ trợ'}
 const filter='<div class="line"><select aria-label="Chỉ số" onchange="rankings(this.value,'+avg+')">'+Object.entries(opts).map(([k,v])=>'<option value="'+k+'" '+(by===k?'selected':'')+'>'+v+'</option>').join('')+'</select>'+
 [false,true].map(a=>b(a?'Mỗi ván':'Tổng',"rankings('"+by+"',"+a+")",a===avg?'picked':'')).join('')+'</div>'
 const list=rows.sort((a,b)=>value(b.r)-value(a.r)||(by==='points'?(b.r.wins||0)-(a.r.wins||0):0)||a.f.name.localeCompare(b.f.name,'vi'))
 const content=filter+'<div class="shortList"><table class="rankTable"><thead><tr><th>Hạng</th><th>Đấu sĩ</th><th>Phủ</th><th>Ván</th><th>Thắng</th><th>'+opts[by]+'</th></tr></thead><tbody>'+list.map(({f,c,r},i)=>'<tr class="'+(c.id==='player'?'ownRow':'')+'"><td>'+(i+1)+'</td><td>'+tinyFace(f)+f.name+(distinction(f))+'</td><td>'+shortName(c.name)+'</td><td>'+(r.games||0)+'</td><td>'+(r.wins||0)+'</td><td><b>'+fmt(Math.round(value(r)*100)/100)+'</b></td></tr>').join('')+'</tbody></table></div>'
 if(inline)return content
 pop('Thành tích cá nhân',content,closeButton(),'wide')
}
function rankRules(){
 pop('Quy tắc xếp hạng',row('Thắng / hòa / thua','3 / 1 / 0 điểm')+note('Khi bằng điểm, xét hiệu số ván rồi số ván thắng.')+row('Lên hạng',game.tier>1?'Hai phủ dẫn đầu':'Bậc cao nhất')+row('Xuống hạng',game.tier===4?'Làng là bậc thấp nhất':s.season===1?'Ân hạn mùa đầu':'Hai phủ cuối bảng'))
}

function measuredPower(people){
 const units=people.map(p=>p.source)
 return strengthModel.team(units.map(f=>({
  id:f.id,key:f.key,injury:f.injury,stats:travelStats(f,units),
  upgradeRanks:Object.entries(f.upgrades||{}).reduce((sum,[id,n])=>{
   const c=Q.unitCards(f).find(c=>c.id===id)
   return sum+(c?Math.max(0,Math.min(c.maxRank,n)):0)
  },0)
 })))
}
function teamPower(ids){return measuredPower(present(ids).map(me).filter(Boolean)).value}
function powerLabel(ids){
 const own=teamPower(ids),other=foePower(),gap=Math.abs(own-other)/Math.max(1,own,other)
 const status=!other?'Lực chiến':gap<=GSHomePowerConfig.comparisonRelativeGap?'Ngang sức':own>other?'Mạnh hơn':'Yếu hơn'
 return row(badge('scales',status,'Lực chiến tham khảo gồm chỉ số, aura và nâng chiêu. Không phải xác suất thắng.'),own+' / '+other)+bar(100*strengthModel.compare(own,other).share)
}
const strengthModel=GSCombatPower.create(GSHomePowerConfig,Object.fromEntries(Object.entries(Q.D.units).map(([k,v])=>[k,v.baseStats])))
function awardTag(){return '<b class="awardTag">'+stamp('merit')+' MVP</b>'}
function profileOf(r,id){
 return r?.participantSnapshot?.find(f=>f.fighterId===id)||game.series.opponent?.find(f=>f.id===id)||game.roster.find(f=>f.id===id)||game.retired.find(f=>f.id===id)
}
function fighterName(r,id){
 const f=profileOf(r,id)
 return (f?tinyFace(f)+attr(f.name):'Đã rời phủ')+(r?.mvpFighterId===id?awardTag():'')
}
function scoreBand(z,x){
 const opponent=numClub(z.opponentClubId)
 const name=opponent>0?clubs[opponent]:z.opponentName||rival()
 const state=x?x.result:'Giữa trận'
 const tone=state==='Thắng'?'won':state==='Thua'?'lost':'open'
 return '<div class="seriesBand '+tone+'"><div>'+crest(0)+attr(game.name)+'</div><strong>'+tally()+'</strong><div>'+attr(name)+(opponent>0?crest(opponent):'')+'</div></div>'
}
// Dự bị thường nhận ngay 10%, 90% vào buổi luyện (kinh-nghiem-chien-dau-mvp.md). Biên nhận chỉ ghi phần đã cộng,
// nên suy phần luyện của trận này từ đó. Đã trả buổi luyện thì thôi hiện.
function trainingXp(z,t){
 if(t.tinhThat||z.results.some(r=>r.units.some(u=>!u.side&&u.fighterId===t.id)))return 0
 const part=Q.D.config.approved.xp.reserveTraining.fraction,xp=t.value*part/(1-part)
 return (game.roster.find(f=>f.id===t.id)?.reserveTraining?.xp||0)>=xp-1e-6?xp:0
}
function showMissionRewards(tasks){
 if(!tasks?.length)return
 const el=modal.querySelector('.settlement')
 if(!el)return
 const gifts=tasks.flatMap(t=>t.gifts)
 const coins=tasks.reduce((a,b)=>a+b.reward,0)
 const names=[...new Set(gifts)].map(k=>{
  const n=gifts.filter(x=>x===k).length,name=GSKho.ten(k)
  return '<span class="treasure" tabindex="0" aria-label="'+attr(name)+' × '+n+'"><span class="token">'+GSKho.hinh(k,false)+'<b>×'+n+'</b></span><span class="itemName">'+attr(name)+'</span><span role="tooltip" class="rewardTip"><strong>'+attr(name)+' · <span>Đã vào kho</span></strong>'+GSKho.congDung(k)+'</span></span>'
 }).join('')
 const check='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="8.6"/><path d="m5.4 10 3.2 3.2 6-6.2"/></svg>'
 const title=tasks.length===1?tasks[0].title:tasks.length+' nhiệm vụ'
 el.classList.add('withLoot')
 const match=document.createElement('div')
 match.className='matchSum'
 match.append(...el.childNodes)
 el.append(match)
 el.insertAdjacentHTML('beforeend','<div class="taskSum"><div class="taskText"><span>'+check+'Thưởng nhiệm vụ</span>'+attr(title)+'</div><div class="paid">'+stamp('purse')+'+'+money(coins)+'</div>'+names+'</div>')
 if(names&&el.querySelectorAll('.treasure').length>2)el.classList.add('manyGifts')
 for(const item of el.querySelectorAll('.treasure')){
  for(const ev of ['pointerenter','focus'])item.addEventListener(ev,()=>item.classList.remove('dismissed'))
  item.addEventListener('keydown',e=>{if(e.key==='Escape'&&!item.classList.contains('dismissed')){e.preventDefault();e.stopPropagation();item.classList.add('dismissed')}})
 }
}
function report(i=game.series.results.length-1,tab=0){
 const z=game.series,r=z.results[i],x=z.receipt
 const m=r?.units.find(u=>u.fighterId===r.mvpFighterId),p=m&&profileOf(r,m.fighterId)
 const controls=z.results.map((v,j)=>b('Ván '+(j+1)+' <span class="roundMark '+v.outcome+'">'+({win:'Thắng',lose:'Thua',draw:'Hòa'}[v.outcome]||'')+'</span>','report('+j+','+(tab===2?0:tab)+')',i===j&&tab!==2?'picked':'','','aria-pressed="'+(i===j&&tab!==2)+'"')).join('')
 const time=r?Math.floor(r.elapsed):0
 const best=Math.max(1,...(r?.units||[]).map(u=>u.damage))
 const barDamage=u=>'<td class="damageCell"><span style="--pct:'+Math.round(100*u.damage/best)+'%">'+fmt(Math.round(u.damage))+'</span></td>'
 const star=tab===2&&x?'<div class="commend xpSummary">'+tag('XP nhận')+'<b>'+x.xp.length+' đấu sĩ</b>'+badge('manual',x.levelUps.length+' lên cấp','Số đấu sĩ lên cấp')+'</div>':p?'<div class="commend">'+tinyFace(p)+'<div>'+tag('Công đầu · Ván '+(i+1))+h(attr(p.name))+'</div><span>'+attr(m.side?(clubs[numClub(z.opponentClubId)]||z.opponentName||rival()):game.name)+'</span>'+badge('flag',fmt(Math.round(m.damage)),'Sát thương')+badge('merit',m.kills,'Hạ gục')+'</div>':''
 const head=r?'<div class="pair scoreTabs">'+(tab===2?'<div class="line">'+controls+'</div>'+tag('Toàn trận'):'<div class="line">'+controls+'</div>'+badge('sand',Math.floor(time/60)+':'+String(time%60).padStart(2,'0'),'Thời gian ván'))+'<div class="line">'+['Quân ta','Đối thủ',...(x?['XP nhận']:[])].map((n,j)=>b(n,'report('+i+','+j+')',tab===j?'picked':'','','aria-pressed="'+(tab===j)+'"')).join('')+'</div></div>':''
 const stats=tab===2&&x?'<table class="xpRows"><tr><th>Đấu sĩ</th><th>XP cả trận</th><th>Cấp</th><th>Thể trạng</th></tr>'+x.xp.map(t=>{
  const f=game.roster.find(f=>f.id===t.id),up=x.levelUps.find(v=>v.id===t.id)
  const later=trainingXp(z,t)
  return '<tr><td>'+fighterName(r,t.id)+'</td><td>'+(later?'<span class="xpLater" tabindex="0" data-tip="Dự bị nhận ngay một phần. Phần đang luyện cộng muộn nhất tuần '+f.reserveTraining.due+'.">Luyện +'+xpText(later)+'</span> ':'')+'<strong class="'+(t.value>0?'gain':'')+'">'+(t.value>0?'+':'')+xpText(t.value)+'</strong></td><td>'+(up?up.from+' → '+up.to:f?Q.level(f):'—')+'</td><td>'+(f?.injury?ink('injury')+' '+f.injury+' tuần':'—')+'</td></tr>'
 }).join('')+'</table>':r?'<table><thead><tr><th>Đấu sĩ</th><th>'+stamp('heart')+' Máu</th><th>Sát thương</th><th>'+stamp('shield')+' Gánh</th><th>'+stamp('heal')+' Hồi</th><th>Hạ / Hỗ trợ</th></tr></thead>'+
 r.units.filter(u=>u.side===tab).map(u=>'<tr class="'+(u.side?'foe':'ally')+'"><td>'+fighterName(r,u.fighterId)+'</td><td>'+fmt(Math.round(u.hp))+' / '+fmt(Math.round(u.maxHp))+'</td>'+barDamage(u)+'<td>'+fmt(Math.round(u.taken))+'</td><td>'+fmt(Math.round(u.healing))+'</td><td>'+u.kills+' / '+u.assists+'</td></tr>').join('')+'</table>':note(x?.reason||'Chưa có kết quả.')
 const total=x?'<div class="pair settlement">'+badge('purse',money((x.tickets||0)+(x.reward||0)),'Thưởng '+money(x.reward||0)+' · Vé '+money(x.tickets||0))+(x.fee?badge('seal','Phí '+money(x.fee),'Đã trả khi vào đài'):'')+badge('manual','+'+xpText(x.xp.reduce((a,t)=>a+t.value,0))+' XP','XP toàn đội đã cộng')+'</div>':''
 // Thua cúp xong thì competition() đã là tuần nghỉ, nên trận cúp tự lấy tên vòng.
 const round=z.kind==='cup'?['Tứ kết','Bán kết','Chung kết'][s.week-18]:competition()
 pop((x?x.result:'Giữa trận')+' · '+round,scoreBand(z,x)+head+star+'<div class="resultRows">'+stats+'</div>'+total,act(Q.sideOpen(game)?'Nhánh đấu':'Về Phủ','dismiss()')+(!x?act('Đội hình',"go('squad')"):'')+progress(),'wide report')
 showMissionRewards(x?.missionRewards)
 // Sau ván chỉ báo luật giải và mốc mở bộ; Quân Sư phân tích khi được gọi.
 const lines=[]
 if(x&&z.kind==='league'&&s.season===1&&Q.leagueRound(game)===1){
  const opened=starterLine('firstLeagueSeriesSettled'),rule=coachOnce('league2','Giải đánh đủ hai ván. Mỗi bên thắng một ván thì hòa.')
  if(rule)lines.push('Quân sư · '+rule)
  if(opened)lines.push(opened)
 }
 if(lines.length){
  const line=document.createElement('div')
  line.className='matchAdvice'
  line.textContent=lines.join(' ')
  modal.querySelector('.resultRows')?.before(line)
 }
 // Vừa thua và còn ván sau: quân sư đoán ván sau thay cho nút phân tích.
 if(!x&&doanGan(modal.querySelector('.resultRows')))return
 if(r&&!lines.length)window.GSAdvisor?.result(document,r,modal.querySelector('.actions'))
 if(false){ // lời khuyên chiến thuật tự bật của bản cũ, đã thay bằng phần trên
  const units=r.units.filter(u=>u.side===tab)
  if(!units.length)return
  const high=[...units].sort((a,b)=>b.damage-a.damage)[0]
  const low=[...units].sort((a,b)=>a.maxHp-b.maxHp)[0]
  const pct=Math.round(100*high.damage/Math.max(1,units.reduce((n,u)=>n+u.damage,0)))
  const line=document.createElement('div')
  line.className='matchAdvice'
  const leader=profileOf(r,high.fighterId)?.name||'Chủ lực'
  const weak=profileOf(r,low.fighterId)?.name||'Người yếu nhất'
  const hint=tab?leader+' gây '+pct+'% sát thương. '+(low===high?'Chủ lực ít máu nhất, ưu tiên hạ trước.':weak+' có ít máu nhất ('+fmt(Math.round(low.maxHp))+').'):((i===z.results.length-1&&coachHint())||leader+' gây '+pct+'% sát thương. '+(high.hp?'Giữ tuyến chắn cho chủ lực.':'Cần bảo vệ chủ lực tốt hơn.'))
  line.textContent='Quân sư · '+hint
  modal.querySelector('.resultRows')?.before(line)
 }
}
function rewards(){report(undefined,2)}
// Gợi ý giữa hai ván, cùng luật bản PC main (ket-qua/screen.js coach): chỉ đọc ván đã xong, không tự đổi lệnh.
function coachHint(){
 const z=game.series,g=z?.results.at(-1)
 if(!g||z.settled||!['league','cup'].includes(z.kind))return ''
 const us=g.units.filter(u=>u.side===0),them=g.units.filter(u=>u.side===1),team=Q.lineup(game)
 const foe=u=>z.opponent?.find(f=>f.id===u.fighterId),total=l=>l.reduce((v,u)=>v+(u.damage||0),0)
 const dealt=total(us),received=total(them),standing=l=>l.filter(u=>!u.fell).length
 const best=(l,k='damage')=>l.slice().sort((a,b)=>b[k]-a[k])[0],orders=game.tactics.personal||{}
 const free=f=>!orders[f.id]||orders[f.id].behavior==='team'
 const open=plan=>game.tactics.plan!==plan&&Q.TACTIC_PLANS.includes(plan)&&Q.planOpen(game,plan)
 if(g.outcome==='win'&&standing(us)>=3)return 'Ta còn '+standing(us)+' người đứng vững, có thể giữ chiến thuật. '
 const lead=best(us),star=team.find(f=>f.id===lead?.fighterId)
 if(dealt>0&&lead?.fell&&lead.damage>=.3*dealt&&star&&open('protect')&&team.some(f=>f!==star&&free(f)&&['tank','melee'].includes(Q.role(f))))
  return star.name+' gây '+Math.round(100*lead.damage/dealt)+'% sát thương đội rồi ngã. Thử Bảo vệ chủ lực. '
 const threat=best(them.filter(u=>foe(u)&&['ranged','mage','siege'].includes(Q.role(foe(u)))))
 if(received>0&&threat?.damage>=.35*received&&open('backline')&&team.some(f=>free(f)&&Q.allowedBehaviors(f.key).includes('flank')))
  return foe(threat).name+' gây '+Math.round(100*threat.damage/received)+'% sát thương địch. Thử Đánh hàng sau. '
 return 'Cuối ván còn '+standing(us)+' người bên ta và '+standing(them)+' người bên địch. '
}
function confirmLesson(id,index){
 if(!$('#student').value)return
 const who=+$('#student').value,teacherId=fid(id),recipientId=fid(who)
 try{
  const preview=reduce(reduce(game,{type:'teach-preview',teacherId}),{type:'teach',teacherId,recipientId,index,confirmed:true,replaceConfirmed:true})
  const after=preview.roster.find(f=>f.id===recipientId),before=me(who).source
  ask('Truyền nghề · '+me(id).name,row('Người nhận',before.name)+row('Di sản',Q.cardName(after.inherited))+row('Kinh nghiệm',amount(after.xp-before.xp,' XP'))+row('Cấp',Q.level(before)+' → '+Q.level(after))+note((before.inherited?'Thay '+Q.cardName(before.inherited)+'. ':'')+'Người thầy sẽ rời phủ.'),'Truyền nghề','teachNow('+id+','+index+','+who+')',()=>lesson(id))
 }catch(e){toastInBook(e.message)}
}

function distinction(f){
 const a=game.awards?.leaders?.find(v=>v.id===f.id),star=Q.starRate(f)
 return (star?badge('merit','',f.careerKills+' mạng · +'+fmt(star*100)+'% tổng chỉ số'):'')+(a?badge('medal',a.title==='MVP'?'MVP':'',a.title+' · '+a.points+' điểm · '+money(a.silver)+' · Tuần '+game.awards.week):'')
}
function rosterBook(){
 const members=s.roster.slice().sort((a,b)=>Number(s.team.includes(b.id))-Number(s.team.includes(a.id)))
 pop('Đấu sĩ trong phủ','<div class="shortList">'+members.map(p=>b(tinyFace(p.source)+'<b>'+p.name+'</b><span>'+p.type+' · Cấp '+p.level+'</span>'+condition(p)+'<span>'+(p.inj?ink('injury')+p.inj+' tuần':s.team.includes(p.id)?'Ra sân':'Dự bị')+'</span>','dossier('+p.id+')','personLine rosterItem')).join('')+'</div>',closeButton(),'wide')
}
function honors(f){
 const a=game.awards?.leaders?.find(v=>v.id===f.id)
 return (Q.starRate(f)?row(stamp('merit')+' Sao sự nghiệp',amount(Q.starRate(f)*100,'%')):'')+(a?row(stamp('medal')+' '+a.title,a.points+' điểm · '+money(a.silver)):'')
}
function seasonAwards(){
 const list=game.awards?.leaders||[]
 pop('Vinh danh · Tuần '+(game.awards?.week||s.week),list.map(v=>row(stamp('medal')+' '+v.title+' · '+v.name,v.points+' điểm · '+money(v.silver))).join('')||note('Chưa có danh hiệu.'),act('Bảng cá nhân','leaders()')+closeButton(),'wide')
}
