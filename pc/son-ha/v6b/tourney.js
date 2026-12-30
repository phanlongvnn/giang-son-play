'use strict'
const cupLabels=['Tứ kết','Bán kết','Chung kết']
function fixtureData(w){
 const cal=Q.D.config.proposed.calendar,round=cal.leagueWeeks.indexOf(w),cup=cal.cupWeeks.indexOf(w)
 const preview={...game,week:w,phase:'season'},event=Q.event(preview)
 const kind=round>=0?'league':cup>=0?'cup':event.kind
 const index=round>=0?round:cup,source=cup>=0?game.competition.cup:game.competition
 const pairs=source?.rounds[index]||[],slot=pairs.findIndex(p=>p.includes('player'))
 const result=i=>source?.results[kind+':'+s.season+':'+index+':'+i]
 const receipt=game.history.find(r=>['series','side'].some(k=>r.id===k+':'+s.season+':'+w))
 const name=cup>=0?cupLabels[cup]:round>=0?'Vòng '+(round+1):event.name
 const side=Q.sideInfo(preview)
 const pair=pairs[slot],score=result(slot)
 const info=pair?pair.map(id=>clubs[numClub(id)]).join(score?'  '+score.wins.join('–')+'  ':' gặp '):side?(side.size+' đấu '+side.size+' · '+money(side.fee)+' phí · '+(receipt?.result||arenaPrize(side)+' '+money(side.reward))):cup>=0?(game.cupEliminated?'Phủ đã dừng bước':'Chờ chốt cặp'):event.note
 return {w,kind,name,pairs,result,receipt,side,tip:['Tuần '+w,name,info].filter(Boolean).join(' · ')}
}
function fixtureTip({w,name,pairs,result,side,receipt,tip}){
 const title='Tuần '+w+' · '+name
 if(side)return [title,side.size+' đấu '+side.size+' · Phí '+money(side.fee),arenaPrize(side)+' '+money(side.reward)+' · XP thắng / thua '+side.xp.win+' / '+side.xp.loss,receipt?.result].filter(Boolean).join('\n')
 if(!pairs.length)return tip
 return [title+' · Chủ nhà – Khách',...pairs.map(([a,b],i)=>{
  const score=result(i)?.wins?.join(' – ')||'vs'
  return (a==='player'||b==='player'?'◆ ':'')+(clubs[numClub(a)]||'Chờ chốt')+'  '+score+'  '+(clubs[numClub(b)]||'Chờ chốt')
 })].join('\n')
}
function weekHint(data,full=false){
 const {w,kind,name}=data,tip=attr(fixtureTip(data))
 return '<span tabindex="0" class="weekCell date-'+kind+(w===s.week?' now':'')+'" data-tip="'+tip+'" aria-label="'+tip+'"'+(w===s.week?' aria-current="step"':'')+'>'+w+(full?'<small>'+attr(name)+'</small>':'')+'</span>'
}
function toggleLeaguePane(button){
 const preview=root.classList.toggle('showMatch')
 button.textContent=preview?'Giải đấu':'Trận tới'
 button.setAttribute('aria-pressed',String(preview))
 hideHint()
}
function seasonStrip(){
 const weeks=Array.from({length:20},(_,i)=>weekHint(fixtureData(i+1))).join('')
 return '<div class="weekStrip"><strong class="openDates">'+stamp('scroll')+' Lịch mùa</strong>'+weeks+'</div><div class="weekLegend"><small class="dateKey"><i></i>Lôi Đài / Chợ Gò <i></i>Cúp Quốc gia <i></i>Tuần này</small></div>'
}
// Read fixture order, not insertion order. Cup and arena results have their own records.
function lastFive(id){
 const matches=[]
 for(const [round,pairs] of game.competition.rounds.entries()){
  const slot=pairs.findIndex(pair=>pair.includes(id))
  const result=game.competition.results['league:'+s.season+':'+round+':'+slot]
  if(!result||result.kind!=='league')continue
  const side=result.teams.indexOf(id)
  const mark=result.winner===null?'D':result.winner===side?'W':'L'
  const score=result.wins[side]+'–'+result.wins[1-side]
  const tip='Vòng '+(round+1)+' · '+clubs[numClub(id)]+' '+score+' '+clubs[numClub(result.teams[1-side])]+' · '+({W:'Thắng',D:'Hòa',L:'Thua'})[mark]
  matches.push('<i class="form'+mark+'" data-tip="'+attr(tip)+'" aria-label="'+attr(tip)+'">'+({W:'T',D:'H',L:'B'})[mark]+'</i>')
 }
 return '<span class="recentForm">'+'<i aria-hidden="true">–</i>'.repeat(Math.max(0,5-matches.length))+matches.slice(-5).join('')+'</span>'
}
function domesticTable(){
 const rows=Q.standings(game)
 const first=rows[0].id==='player'
 const gap=rows[0].points-rows.find(r=>r.id==='player').points
 const names=['','Quốc tuyển','Giải Trấn','Giải Huyện','Giải Làng']
 const labels=['#','Võ phủ','Phong độ','Trận','Thắng','Hòa','Thua','Ván','HS','Điểm']
 const head=labels.map((x,i)=>'<span '+(x==='Phong độ'?'data-tip="5 trận giải gần nhất · Mới nhất bên phải · T thắng, H hòa, B bại"':x==='Ván'?'data-tip="Ván thắng – ván thua"':x==='HS'?'data-tip="Hiệu số ván"':'')+'>'+x+'</span>').join('')
 const content=rows.map((r,j)=>{
  const i=numClub(r.id),self=r.id==='player'
  const cols=[j+1,crest(i)+'<b>'+attr(clubs[i])+'</b>',lastFive(r.id),r.played,r.won,r.drawn,r.lost,r.gamesWon+'–'+r.gamesLost,signed(r.gamesWon-r.gamesLost),r.points]
  return b(cols.map((x,k)=>k===2?x:'<span>'+x+'</span>').join(''),'clubInfo('+i+')','tableLine'+(self?' myClub':i===s.opp?' nextClub':''),r.name+' · Xem chi tiết')
 }).join('')
 return '<div class="pair">'+h(names[game.tier])+note('Hạng '+(rows.findIndex(r=>r.id==='player')+1)+' / '+rows.length+' · '+leagueWeeks.length+' vòng'+GSFeedback.rankChange()+(gap?' · Kém đầu bảng '+gap+' điểm':first?' · Dẫn đầu':' · Bằng điểm đầu bảng'))+'</div><div class="leagueTable grow"><div class="tableLine columnNames">'+head+'</div>'+content+'</div><div class="line">'+act(stamp('chart')+' Cá nhân','leaders()')+act(stamp('medal')+' Vinh danh','seasonAwards()')+act(stamp('scales')+' Luật hạng','rankRules()')+'</div>'
}
function cupTree(){
 const cup=game.competition.cup,ids=Q.standings(game).map(r=>r.id)
 const forecast=[[0,7],[3,4],[1,6],[2,5]].map(p=>p.map(i=>ids[i]))
 const stages=Q.D.config.proposed.calendar.cupWeeks.map(fixtureData)
 const final=stages[2].result(0)
 const winner=r=>r?.teams[r.winner]
 const status=final?'Vô địch · '+clubs[numClub(winner(final))]:!cup?'Dự kiến theo hạng · Chốt tuần 18':game.cupEliminated?'Phủ đã dừng bước':'Thắng 2 ván để đi tiếp'
 const tree=stages.map(({w,name,pairs,result},r)=>{
  const matches=Array.from({length:4>>r},(_,i)=>{
   const score=result(i)
   const pair=pairs[i]||(!r?forecast[i]:[0,1].map(n=>winner(stages[r-1].result(i*2+n))))
   const teams=pair.map((id,n)=>{
    const k=i*2+n,idx=numClub(id)
    const label=id?crest(idx)+attr(clubs[idx]):'Thắng '+(r===1?'TK':'BK')+' '+(k+1)
    return '<span class="bracketTeam '+(score?.winner===n?'victor':'')+'">'+label+'<b>'+(score?.wins[n]??'–')+'</b></span>'
   }).join('')
   const tip=cup?fixtureTip(stages[r]):name+' '+(i+1)+' · Dự kiến theo hạng hiện tại'
   return '<div class="treeSlot"><div tabindex="0" class="cupPair'+(pair.includes('player')?' ours':'')+'" data-tip="'+attr(tip)+'">'+teams+'</div></div>'
  }).join('')
  return '<div class="treeStage"><b>'+name+' · T'+w+'</b>'+matches+'</div>'
 }).join('')
 return '<div class="pair">'+h(stamp('podium')+' Cúp Quốc gia')+'<b>'+attr(status)+'</b></div><div class="cupTree grow">'+tree+'</div>'+note('8 phủ · Loại trực tiếp · Thắng 2 ván đi tiếp · Tối đa 3 ván mỗi cặp')
}
// Lôi Đài đang mở: bảng 8 phủ, ba trận trong tuần. Chưa dự giải thì dựng nhánh theo bảng điểm hiện tại.
const arenaPrize=side=>side.eachMatch?'Thưởng mỗi trận thắng':'Thưởng vô địch'
const arenaHurt=()=>game.side.ids.map(indexOfF).filter(id=>me(id).inj)
const arenaCup=()=>game.side?.cup||{rounds:[Q.seedPairs(game)],winners:[]}
const clubLabel=id=>crest(numClub(id))+attr(clubs[numClub(id)])
function arenaTree(){
 const {rounds,winners}=arenaCup(),open=Q.sideOpen(game),done=game.side?.receipt
 const tree=cupLabels.map((name,r)=>'<div class="treeStage'+(!done&&r===winners.length?' dangDau':'')+'"><b>Trận '+(r+1)+' · '+name+'</b>'+Array.from({length:4>>r},(_,i)=>{
  const pair=rounds[r]?.[i]||[],won=winners[r]?.[i],ours=pair.includes('player')
  return '<div class="treeSlot"><div class="cupPair'+(ours?' ours':'')+(open&&ours&&!won?' live':'')+'">'+[0,1].map(n=>'<span class="bracketTeam '+(won?won===pair[n]?'victor':'loai':'')+'">'+(pair[n]?clubLabel(pair[n]):'<i class="cho">Chờ '+cupLabels[r-1].toLowerCase()+'</i>')+'</span>').join('')+'</div></div>'
 }).join('')+'</div>').join('')
 return '<div class="pair">'+h(Q.event(game).name)+'<b>'+attr(done?.result||'Thua là dừng')+'</b></div><div class="cupTree grow loiDai">'+tree+'</div>'
}
function arenaMatch(){
 const side=Q.sideInfo(game),a=game.side,n=side.size,own=(a?.ids||[]).map(id=>me(indexOfF(id))).filter(Boolean)
 const fit=own.filter(p=>!p.inj).length,x=a?.receipt
 const faces=list=>'<div class="line portraits ba">'+list.join('')+'</div>'
 const ours=()=>faces(own.map(p=>'<span class="'+(p.inj?'dau':'')+'" data-tip="'+attr(p.name+' · '+p.type+' · Cấp '+p.level+(p.inj?' · Dưỡng thương '+p.inj+' tuần':''))+'">'+portrait(p)+(p.inj?'<em>Bị thương</em>':'')+'</span>'))
 if(x)return panel(tag('Kết quả')+'<div class="ketLoiDai">'+crest(0)+h(attr(x.result))+(x.reason==='Không đủ người thay'?note(x.reason):'')+'</div><div class="stack smallgap">'+row(n===1?'Đấu sĩ':'Đội ra đài',n===1&&own[0]?attr(own[0].name):fit+'/'+n)+ours()+'</div>'+
  (x.fee?row('Phí dự giải','−'+money(x.fee)):'')+row('Thưởng',(x.reward?'+':'')+money(x.reward)),'matchup'+(x.result==='Vô địch'?' nhatDai':''))
 const cup=arenaCup(),r=cup.winners.length,foe=cup.rounds[r].find(p=>p.includes('player')).find(id=>id!=='player')
 const seen=canScout(),foes=Q.sideFoes(game,foe).map((f,i)=>adapt(f,400+i)),masked='<span class="maskedRival" tabindex="0" data-tip="Thám Báo cấp '+s.scout+' · Cần cấp 4 để xem đấu sĩ đối phương.">'+empty+'</span>'
 const face=(p,none,why)=>'<div class="'+(p?.inj?'dau':'')+'">'+(p?portrait(p):'<span class="face empty">'+(why?'?':'+')+'</span>')+'<b>'+(p?attr(p.name):none)+'</b><small>'+(p?p.inj?'Bị thương · '+p.inj+' tuần':p.type+' · Cấp '+p.level:why)+'</small></div>'
 const teams=n===1?'<div class="solo">'+face(own[0],'Chưa chọn','')+face(seen?foes[0]:null,'Chưa rõ','Cần Thám Báo cấp 4')+'</div>':
  '<div class="stack smallgap">'+row('Đội ra đài',fit+'/'+n)+(own.length?ours():faces(Array(n).fill('<span>'+empty+'</span>')))+'</div><div class="stack smallgap">'+row('Đối thủ',seen?'Đã do thám':'Cần Thám Báo cấp 4')+faces(foes.map(p=>seen?'<span data-tip="'+attr(p.name+' · '+p.type+' · Cấp '+p.level)+'">'+portrait(p)+'</span>':masked))+'</div>'
 return panel(tag('Trận '+(r+1)+' / 3 · '+cupLabels[r])+'<div class="duel"><div>'+crest(0)+'<h3>'+attr(game.name)+'</h3></div><strong>VS</strong><div>'+crest(numClub(foe))+'<h3>'+attr(clubs[numClub(foe)])+'</h3></div></div>'+teams+
  (side.fee&&!a?row('Phí dự giải',money(side.fee)):'')+row(arenaPrize(side),money(side.reward)),'matchup')
}
function arenaGuide(){
 if(sideWeek()&&!game.side?.skipped)return arenaTree()
 const cal=Q.D.config.proposed.calendar
 const events=[cal.duelWeek,cal.trioWeek].map(fixtureData).map(({w,name,side,receipt})=>{
  const current=s.week===w,opponent=current&&game.side?.opponentClubId
  const count=side.size
  // Illustrative teams only. Actual entrants are chosen in sideMenu.
  const team=keys=>'<span aria-hidden="true">'+keys.slice(0,count).map(key=>actor({key})).join('')+'</span>'
  const faceoff='<div class="arenaVs size'+count+'">'+team(['dovat','cungthu','nongbinh'])+'<b>'+count+' VS '+count+'</b>'+team(['songkiem','khienmay','lienchau'])+'</div>'
  const state=receipt?receipt.result+(receipt.wins?' · '+receipt.wins.join(' – '):''):current?game.series?'Đang đấu':side.healthy<count?'Thiếu người khỏe':side.fee>silver()?'Thiếu bạc':'Đang mở':w<s.week?'Đã kết thúc':'Sắp tới'
  return '<section class="arenaCard'+(current?' current':'')+'"><div class="pair">'+h(name)+'<b>Tuần '+w+'</b></div>'+faceoff+
   row('Phí tham dự',side.fee?money(side.fee):'Miễn phí')+row(arenaPrize(side),money(side.reward))+
   row('XP thắng / thua',side.xp.win+' / '+side.xp.loss)+
   '<strong>'+attr(state)+(opponent?' · '+attr(clubs[numClub(opponent)]):'')+'</strong></section>'
 }).join('')
 return '<div class="arenaPair grow">'+events+'</div>'+note('Đội hình minh họa · Ba trận trong một tuần · Mỗi trận một ván · Thua là dừng.')+note('Bỏ qua không mất phí và không nhận XP. Tuần '+cal.guardWeek+' họp Chợ Gò.')
}
function league(tabOnly=false){
 const heads=tabs(['Trong nước','Cúp Quốc gia','Lôi Đài'],leagueTab,'switchLeague')
 const body=[domesticTable,cupTree,arenaGuide][leagueTab]()
 const swap=b('Trận tới','toggleLeaguePane(this)','leagueSwap','','aria-pressed="false"')
 if(tabOnly&&!Q.sideOpen(game)&&GSFeedback.league(heads,body,matchup()))return
 layout(split(panel(seasonStrip()+heads+body,'tournament'),matchup()),(Q.sideOpen(game)?'':act('Về Phủ',"go('home')"))+swap,progress(),'league')
 if(Q.sideOpen(game))for(const e of root.querySelectorAll('nav button,.choicesNav button,.brand,.date,.coins'))e.disabled=true
}
