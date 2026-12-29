/* Pure approved-home presentation adapter and weekly journal. No storage or RNG. */
(()=>{'use strict';
const journalView=(s)=>{const out=(s.uiWeekNews||[]).map(e=>({...e})),seen=new Set(out.map(e=>e.id)),add=e=>{if(!seen.has(e.id)){seen.add(e.id);out.push(e)}};const c=s.onboarding?.chestReceipt,f=c&&s.roster.find(f=>f.id===c.fighterId);if(c){add({id:'chest:income',season:1,week:1,order:1,kind:'income',text:'Nhận '+c.silver+' bạc',detail:'Rương lập phủ',preview:'Nhận '+c.silver+' bạc từ rương'});if(f)add({id:'chest:join',season:1,week:1,order:2,kind:'join',text:f.name+' gia nhập phủ',detail:'Rương lập phủ',preview:f.name+' gia nhập'})}return out};
function record(before,next,action,Q){if(next.revision===before.revision)return next;if(action.type==='open-chest'){next.uiWeekNews=journalView(next);return next}let order=next.revision*100;const events=journalView(before),base={season:before.season,week:before.week},add=(suffix,kind,text,detail='')=>events.push({...base,id:'ui:'+next.revision+':'+suffix,order:order++,kind,text,preview:text,detail});const gain=Q.questGain(before,next),delta=next.silver-before.silver-gain;if(gain)add('quest','income','Nhận '+gain+' bạc',action.type==='quest-chest'?'Rương nhập môn':'Nhiệm vụ chính');if(action.type==='week'){
 const latest=before.series?.kind==='league'?leagueNews(before,Q,null)[0]:null;
 if(latest&&before.series?.settled&&next.phase==='season'&&next.season===before.season)
  events.push({...latest,id:'wrap:'+latest.id,week:next.week,order:-2});
 const wage=Q.totalWage(before),income=delta+wage;if(income)add('income','income','Nhận '+income+' bạc','Thu nhập tuần');if(wage)add('wage','expense','Trả '+wage+' bạc lương','Toàn đội')}else if(delta)add('silver',delta>0?'income':'expense',(delta>0?'Nhận ':'Chi ')+Math.abs(delta)+' bạc',({'gift-code':'Nhận giftcode','rookie-buy':'Tuyển tân binh',result:'Kết quả cuộc đấu',buy:'Chiêu mộ',sell:'Chuyển nhượng',upgrade:'Nâng công trình'})[action.type]||'Thay đổi ngân khố');for(const f of next.roster){const old=before.roster.find(x=>x.id===f.id);if(!old)add('join:'+f.id,'join',f.name+' gia nhập phủ');else if(!old.injury&&f.injury)add('injury:'+f.id,'injury',f.name+' bị thương','Dưỡng thương '+f.injury+' tuần');else if(old.injury&&!f.injury)add('heal:'+f.id,'recovery',f.name+' đã hồi phục')}if(action.type==='choice'){const f=next.roster.find(f=>f.id===action.fid);if(f)add('choice','upgrade',f.name+' nhận thẻ mới')}next.uiWeekNews=events.slice(-400);return next}
function battlePower(Q,teams){
 const bases=Object.fromEntries(Object.entries(Q.D.units).map(([key,u])=>[key,u.baseStats]));
 const model=GSCombatPower.create(GSHomePowerConfig,bases);
 return teams.map(team=>model.team(team.map(f=>({
  id:f.fighterId,key:f.unitTypeId,stats:f.resolvedStats,
  upgradeRanks:ranks(Q,f.unitTypeId,f.skillUpgrades)
 }))).value);
}
function ranks(Q,key,upgrades){
 const cards=Q.D.catalog.find(u=>u.unitTypeId===key)?.cards||[];
 return Object.entries(upgrades||{}).reduce((sum,[id,n])=>{
  const card=cards.find(c=>c.id===id);
  return sum+(card?Math.max(0,Math.min(card.maxRank,n)):0);
 },0);
}
function leagueNews(s,Q,opponent){
 if(s.phase!=='season')return [];
 const table=Q.standings(s),me=table.find(t=>t.id==='player');
 if(!me)return [];
 const entry=(preview,detail)=>[{season:s.season,week:s.week,id:'league-news:'+s.season+':'+s.week,
  order:-1,kind:'league',text:preview,preview,detail}];
 const event=Q.event(s),rest=t=>Math.max(0,14-t.played);
 if(event.kind==='cup'&&opponent&&!s.series?.settled)
  return entry(['Tứ kết cúp','Bán kết cúp','Chung kết cúp'][s.week-18],'Gặp '+opponent.name+' · Thắng hai ván để '+(s.week===20?'vô địch.':'đi tiếp.'));
 const rivals=table.filter(t=>t!==me),last=Object.values(s.competition.results).filter(r=>r.kind==='league'&&r.teams.includes('player'));
 if(!last.length)return [];
 const games=last.map(r=>r.wins[r.teams.indexOf('player')]);
 // Only announce a mathematically secured result on the week the threshold is crossed.
 if(s.tier>1&&last.length&&s.series?.settled&&s.series.kind==='league'){
  const pts=games.at(-1)===2?3:games.at(-1);
  const secured=n=>rivals.filter(t=>t.points+rest(t)*3>=n).length<2;
  if(secured(me.points)&&!secured(me.points-pts))return entry('Đã chắc suất lên hạng',me.points+' điểm · Chắc chắn kết thúc trong hai vị trí đầu.');
  if(rivals.filter(t=>t.points>me.points+rest(me)*3).length>=2&&rivals.filter(t=>t.points>me.points-pts+(rest(me)+1)*3).length<2)
   return entry('Đã hết cơ hội lên hạng','Ngay cả khi thắng hết các vòng còn lại, ta vẫn ngoài hai vị trí đầu.');
 }
 if(event.kind==='league'&&opponent&&!s.series?.settled){
  const rival=table.find(t=>t.id===opponent.id),pos=[table.indexOf(me)+1,table.indexOf(rival)+1].sort((a,b)=>a-b);
  if(rival&&Math.abs(rival.points-me.points)<=3&&((pos[0]===2&&pos[1]===3)||(s.tier<4&&pos[0]===6&&pos[1]===7))){
   const gap=me.points-rival.points;
   return entry(pos[0]===2?'Tranh suất lên hạng':'Cuộc đua trụ hạng','Còn '+rest(me)+' vòng. Ta '+(gap===0?'bằng điểm':(gap>0?'hơn ':'kém ')+Math.abs(gap)+' điểm so với')+' '+opponent.name+'.');
  }
  const prior=last.find(r=>r.teams.includes(opponent.id));
  if(prior&&prior.wins[prior.teams.indexOf('player')]===0)return entry('Cơ hội phục thù','Ta thua '+opponent.name+' 0–2 ở lượt đi.');
 }
 if(s.series?.settled&&event.kind==='league'){
  let won=0,unbeaten=0;
  for(const n of games.slice().reverse()){if(!n)break;if(n===2&&won===unbeaten)won++;unbeaten++}
  if(unbeaten>=3)return entry(won>=3?'Thắng '+won+' vòng liên tiếp':unbeaten+' vòng bất bại','Hạng '+(table.indexOf(me)+1)+' · '+me.points+' điểm sau '+me.played+' vòng.');
 }
 return [];
}
function weekFeed(s,Q,opponent){
 const news=leagueNews(s,Q,opponent),journal=journalView(s);
 return news.length?[...journal.filter(e=>e.kind!=='league'||e.week!==s.week),...news]:journal;
}
function matchReport(s,Q,id){
 if(!id||s.series?.settled||!['league','cup'].includes(Q.event(s).kind))return null;
 const table=Q.standings(s),rank=table.findIndex(c=>c.id===id);
 if(rank<0)return null;
 const games=Object.entries(s.competition.results).filter(([,r])=>r.kind==='league'&&r.teams.includes(id))
   .sort(([a],[b])=>Number(a.split(':')[2])-Number(b.split(':')[2])).map(([,r])=>r);
 const recent=games.slice(-5),level=s.facilities.tb;
 const points='Hạng '+(rank+1)+' · '+table[rank].points+' điểm';
 const lines=[games.length?points:'Chưa đấu vòng nào'];
 let headline=games.length?points:'Chưa có lịch sử đối đầu';
 let form='',detail='Có thể đổi người giữa hai ván';
 if(recent.length){
  const wins=recent.map(r=>r.wins[r.teams.indexOf(id)]);
  form=detail=wins.map(n=>['Thua','Hòa','Thắng'][n]).join(' · ');
  lines.push('Gần nhất: '+detail);
  if(level>=2&&wins.length>=3){
   const n=[0,1,2].find(k=>wins.filter(v=>v===k).length>wins.length/2);
   if(n!==undefined)detail=['Thua 0–2','Hòa 1–1','Thắng 2–0'][n]+' ở '+wins.filter(v=>v===n).length+'/'+wins.length+' vòng';
  }
 }
 const last=games.filter(r=>r.teams.includes('player')).at(-1);
 if(last){
  const i=last.teams.indexOf('player');
  headline='Lần gặp trước · Ta '+last.wins[i]+'–'+last.wins[1-i];
  if(level>=3&&Number.isFinite(last.enemyRearPct))detail='Tuyến sau địch gây '+last.enemyRearPct+'% sát thương';
  else detail=points;
  lines.push(headline+(level>=3&&Number.isFinite(last.enemyRearPct)?' · '+detail:''));
 }else if(recent.length)lines.push(detail===form?'Chưa gặp nhau mùa này':detail);
 else lines.push(detail);
 const style=Q.styleOf({id});
 if(style){
  lines[0]+=' · '+style.name;
  if(!recent.length)headline='Sở trường · '+style.name;
 }
 return {headline,detail,tip:lines.join('\n')};
}
function data(s,Q,crests,opponent,primary,locked,config){
 function homeStats(f,people){
  const stats=Q.resolved(f,people)
  if(!Q.VD?.aiBonus)return stats
  const own=s.roster.includes(f)
  const sent=s.series?.pending?.teams[own?0:1].find(u=>u.fighterId===f.id)
  if(sent)return sent.resolvedStats
  if(own)return Q.VD.apply(s,f,stats)
  if(['league','cup','duel','trio'].includes(s.series?.kind||Q.event(s).kind))return Q.VD.apply(s,f,stats,null,Q.VD.aiBonus(s))
  return stats
 }
 const U=Q.D.units,bases=Object.fromEntries(Object.entries(U).map(([key,u])=>[key,u.baseStats])),line=Q.lineup(s),describe=f=>({id:f.id,name:f.name,key:f.key,unitLabel:U[f.key]?.displayName||f.key,level:Q.level(f),wage:Q.wage(s,f),stats:Q.personal(f),portrait:'assets/characters/'+f.key+'/01/portrait-512.png'}),fact=(f,people)=>({id:f.id,key:f.key,injury:f.injury,stats:people?homeStats(f,people):Q.personal(f),upgradeRanks:ranks(Q,f.key,f.upgrades)}),own=line.map(f=>fact(f,line)),enemy=s.series?.opponent||(opponent?Q.aiLine(opponent,Q.teamSize(s),s):[]),model=GSCombatPower.create(config,bases),event=Q.event(s),showRookies=!s.progress.firstMatch&&!s.onboarding.rookieBought;const rookies=showRookies?(s.onboarding.rookies||[]).map(o=>{const q=Q.rookieQuote(s,o.id);const role=Q.role(o.f);
 const skills=Q.D.catalog.find(u=>u.unitTypeId===o.f.key)?.baseKitSnapshot||[];
 return{id:o.id,fighter:describe(o.f),role:Q.roles[role],missingRole:!line.some(f=>Q.role(f)===role),
 skills:skills.slice(0,3).map(line=>line.replace(/\*VFX:\*[\s\S]*/,'').replaceAll('**','').trim()).join('\n'),unitLabel:U[o.f.key].displayName,stats:Q.personal(o.f),full:Q.value(s,o.f),quote:{purchaseCost:q.purchaseCost}}}):[];
return{state:{name:s.name,season:s.season,week:s.week,tier:s.tier,silver:s.silver,crest:s.crest,facilities:s.facilities},sideInfo:['duel','trio'].includes(event.kind)?{size:Q.sideInfo(s).size,fee:Q.sideInfo(s).fee,reward:Q.sideInfo(s).reward,chosen:(s.series?.ownIds||[]).map(id=>describe(s.roster.find(f=>f.id===id)))}:null,report:matchReport(s,Q,opponent?.id),enemySeen:s.facilities.tb>=4?enemy.map(describe):null,revision:s.revision,tierName:Q.D.config.approved.competitionTierNames[String(s.tier)],linePower:model.team(own).members.map(({id,value})=>({id,value})),roster:line.map(describe),rosterCount:s.roster.length,capacity:Q.capacity(s),hired:s.onboarding.rookieBought||null,rookies,power:{config,bases,own,candidates:Object.fromEntries((s.onboarding.rookies||[]).map(o=>[o.f.id,fact(o.f)])),enemyTotal:model.team(enemy.map(f=>fact(f,enemy))).value,enemyCount:enemy.length},crestSvg:crests('player'),opponent:{id:opponent?.id||'event',name:opponent?.name||event.name,svg:opponent?crests(opponent.id):''},footerLabel:(s.series?.settled?'Kết quả: '+s.series.receipt.result+' · ':['league','cup'].includes(event.kind)?'Sắp đấu: ':'Tuần này: ')+(opponent?.name||event.name),format:s.series?.settled?s.series.receipt.result+' '+s.series.receipt.wins.join('–')+' · '+s.series.results.length+' ván':event.kind==='cup'?'Thắng 2 ván · 5v5':'2 ván · 5v5',matchTitle:s.series?.settled?'Kết quả cuộc đấu':event.kind==='league'?(s.season===1&&s.week===1?'Trận đầu mùa':'Trận tới'):event.name,event,primary:{...primary,disabled:!!primary.disabled||primary.action==='play'&&line.length!==Q.teamSize(s)},locked,weekEvents:Array.from({length:20},(_,i)=>({week:i+1,...Q.event({...s,phase:'season',week:i+1})})),weeklyEvents:weekFeed(s,Q,opponent),showWelcome:!!(s.onboarding.enabled&&s.onboarding.step==='roster5'&&line.length<5)}}
globalThis.GSApprovedHome={leagueNews,matchReport,record,journalView,data,battlePower};
})();
