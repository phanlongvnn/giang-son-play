'use strict'
const Q=BQGame60
const facilityKeys=['dt','tb','ldt','kb','tt','cho','vd','yt']
// Two village paintings, each with four equal scenes in reading order.
function estateScene(i){
 if(!s.season)return ink(['doanhtrai','thambao','lodaotao','khophu','tt','cho','vd','yt'][i])
 const cap=office().facilities[facilityKeys[i]]
 return '<span aria-hidden="true" class="estateScene" style="background:url(co-so/'+facilityKeys[i]+'-'+Math.min(5,cap)+'.webp) center/100% 100%"></span>'
}
const ink=k=>'<img class="miniArt" src="gs-'+k.replaceAll('.','-')+'.webp" alt="">'
const act=(label,fn,tip='')=>b(label,fn,'pale',tip)
const tabs=(list,index,command)=>'<div class="line choicesNav">'+list.map((n,i)=>b(n,command+'('+i+')',i===index?'picked':'')).join('')+'</div>'
const mod=(name,body)=>pop(name,body,closeButton(),'wide')
function metricStyle(n=0){
 const color=!n?'var(--muc)':n>0?'var(--tot)':'var(--xau)'
 return 'style="--delta:'+color+'"'
}
// Use the same rounding, star, Aura and form multipliers as the combat payload.
function statGroup(f){
 if(!game||!s)return [f]
 const own=present(draft?.team||s.team).map(me).filter(Boolean).map(p=>p.source)
 if(own.some(member=>member===f))return own
 if(enemy.some(p=>p.source===f))return enemy.map(p=>p.source)
 return [f]
}
function statsHint(f,key,people=statGroup(f),base=true){
 const after=travelStats(f,people)[key]
 const name=({hp:'Máu',attack:'Công',armor:'Giáp',attackRate:'Tốc đánh',moveSpeed:'Tốc chạy',rageRate:'Hồi nộ'})[key]||key
 const pct=Math.round(100*(1+(f.form||0)/Q.D.config.proposed.management60Runtime.seasonManagement.expansion.formLimit))
 return [
  name+' · '+fmt(after)+(key==='attackRate'?'/s':''),
  'Phong độ '+pct+'% · Điều chỉnh '+signed(f.form||0)+'%',
  base?'Chỉ số gốc so với cùng binh chủng · '+signed(f.baseDelta?.[key]||0)+'%':''].filter(Boolean).join('\n')
}
function liveAttr(f,key,people,base=true){
 return (base?metricStyle(f.baseDelta?.[key]):'')+' tabindex="0" data-tip="'+attr(statsHint(f,key,people,base))+'"'
}
function metricAttr(n=0,title=''){
 return metricStyle(n)+' tabindex="0" data-tip="'+title+' · Chỉ số gốc so với cùng binh chủng · '+(n>0?'+':'')+n+'%"'
}
function metrics(p,known=true){
 const d=p.sheet||dossiers[p.key]
 const people=p.source?statGroup(p.source):[],current=p.source&&!p.practiceStats?travelStats(p.source,people):null
 return '<div class="coreStats">'+[['heart','Máu','Máu',p.hp,'hp'],['attack','Công','Công',p.atk,'attack'],['armor','Giáp','Giáp',p.armor,'armor'],['speed','Tốc đánh','Tốc',d.attackRate,'attackRate']].map(([k,title,shortLabel,v,key])=>'<div '+(s.season&&stock().includes(p)?marketStatAttr(p,key):current?liveAttr(p.source,key,people,known):known?metricAttr(d.baseDelta[key],title):'tabindex="0" data-tip="'+title+'"')+'><span class="statHead"><img class="miniArt" src="gs-'+k+'.webp" alt="'+title+'"><span class="statName">'+shortLabel+'</span></span><strong>'+fmt(current?.[key]??v)+'</strong></div>').join('')+'</div>'
}
function asFighter(p){
 const f=copy(p.source||samples[p.key])
 Object.assign(f,{id:'v'+p.id,name:p.name,injury:p.inj,xp:Q.xpAt(p.level)+p.xp,apps:s.rounds.filter(r=>r.team.includes(p.id)).length})
 if(p.lineage)f.inherited=p.lineage
 if(p.paid)f.acquisition={paid:p.paid,baseline:Q.value(s.management,f)}
 return f
}
function office(){
 if(!s.management){
  const g=Q.newGame('Long Vân',307+s.scenario)
  g.aiMarket.offers=[]
  g.competition.clubs.forEach((club,i)=>{club.name=i?'Phủ '+clubs[i]:'Long Vân'})
  s.management=g
 }
 const g=s.management
 g.silver=silver();g.week=s.week;g.facilities.tb=s.scout
 g.progress.firstMatch=!!s.receipt||s.firstWeek>1
 g.roster=s.roster.map(asFighter);g.lineup=lineup().map(id=>'v'+id)
 return g
}
function capacity(){return Q.capacity(office())}
function order(action,label,then){
 if(s.phase==='complete')return toast('Tuần thử đã kết thúc.')
 if(dirty())return toast('Hãy áp dụng hoặc hủy nháp trước.')
 if(s.rookie&&silver()-(action.cost||0)<Math.min(...stock().map(cost)))return toast('Cần giữ bạc để tuyển người thứ năm.')
 let next
 try{next=Q.command(office(),action)}catch(e){return toastInBook(e.message)}
 commit(()=>{
  const delta=next.silver-silver()
  const cost=action.cost||0
  if(cost)record('paid-'+next.revision,label,-cost)
  if(delta+cost)record('order-'+next.revision,cost?'Thưởng nhiệm vụ':label,delta+cost)
  s.management=next;s.scout=next.facilities.tb
  if(then)then(next)
  s.news.unshift(label)
 },view,label)
}
function toastInBook(t){
 if(!modal.open)return toast(t)
 const old=modal.querySelector('.feedback')
 if(old)old.remove()
 const msg=document.createElement('p');msg.className='feedback';msg.textContent=t
 modal.querySelector('.body').append(msg)
}
function awardBench(players){
 if(!players.length)return
 const g=office(),benefits=Q.facilityEffects(g)
 for(const p of s.roster.filter(p=>!players.includes(p.id)&&!p.source?.travelId&&!p.inj)){
  p.xp+=Math.round(40*(g.academy.includes('v'+p.id)?benefits.meditationShare:benefits.reserveShare))
  while(p.xp>=2*(p.level+1)+33){p.xp-=2*(p.level+1)+33;p.level++}
 }
}
function fitness(p){
 if(s.season)return Math.max(0,Math.min(100,Math.round(100*(1+(p.source.form||0)/Q.D.config.proposed.management60Runtime.seasonManagement.expansion.formLimit))))
 return Math.max(0,100+Math.round((p.source||samples[p.key]).form||0))}
function formInfo(p){
 const d=p.sheet||dossiers[p.key]
 pop(p.name,tag('Phong độ '+fitness(p)+'%')+bar(fitness(p))+row('Thể chất',d.physique+'/5')+row('Tinh thần',d.mental+'/5')+row('Nghỉ trọn tuần','+'+Math.round(Q.formRecovery(asFighter(p),office().facilities.yt))+'%')+row('Thiên phú',talentTag(d.innateTalent))+note(d.innateTalent.description),green('Hồ sơ đấu sĩ','dossier('+p.id+')'))
}
function auraInfo(){
 const a=Q.auraFor(present(draft.team).map(id=>asFighter(me(id))))
 pop('Aura đội ra sân',a.map(r=>row(r.fighterName+' · '+r.sourceName,'+'+Math.round(r.value*100)+'% '+({dmg:'công',hp:'máu',spd:'tốc đánh',pow:'sức chiêu',armorPct:'giáp'}[r.stat]||r.stat))).join('')||note('Đội hình đang chọn chưa có hiệu ứng cộng cho cả đội.'))
}
function estateDetails(g){
 const k=facilityKeys[pick],lv=g.facilities[k],next=Math.min(5,lv+1)
 const fee=Q.D.config.inherited.facilities.upgradeCosts[k][lv-1]
 const costText=s.season&&g.series&&!g.series.settled?'Hoàn tất trận trước':lv===5?'Đã tối đa':lv>=Q.facilityCap(g,k)?'Chưa mở cấp '+next:silver()<fee?'Thiếu '+money(fee-silver()):''
 // Nút nên bấm (ngọc) khi nâng được ngay; còn lại nhạt hoặc khóa kèm lý do.
 const upgrade=(costText?act:green)((costText&&!costText.startsWith('Thiếu '))?costText:'Nâng cấp · '+money(fee),costText?'':'upgradeOffice('+pick+','+fee+')')
 if(k==='ldt'){
  const {elapsed,offer}=g.youth,total=Q.YOUTH.weeks[lv-1]
  const status=`Đã tập ${elapsed}/${total} tuần`
  const details=benefits(g,k,lv,next).map(([label,value])=>row(label,String(value).replace(/→ (.+)$/,'→ <strong class="gain">$1</strong>'))).join('')
  const review=offer?act(`Xem đấu sĩ · Còn ${offer.left} tuần để nhận`,'youthReview()'):''
  return h(buildings[pick])+'<div class="facilityArt grow">'+estateScene(pick)+'</div>'+
   '<div class="youthProgress"><b>'+status+'</b><progress aria-label="Đã tập" max="'+total+'" value="'+elapsed+'"></progress></div>'+details+review+upgrade
 }
 if(k==='tt')return meditate()+'<div class="upgradeAction">'+upgrade+'</div>'
 const extra=k==='tb'?act('Mở Thám Báo',"go('scouts')"):k==='cho'?act('Tới Chợ',"go('market')"):''
 return h(buildings[pick])+'<div class="facilityArt grow">'+estateScene(pick)+'</div>'+benefits(g,k,lv,next).map(t=>'<p>'+t.replace(/→ (.+)$/,'→ <strong class="gain">$1</strong>')+'</p>').join('')+extra+upgrade
}
function youthReview(){
 const offer=game.youth.offer
 if(!offer)return
 const {f,left}=offer,p=adapt(f,-1),blocked=Q.youthBlock(game)
 const stats=transferCard(f)+bidDetails(f)+row('Tiềm năng','★'.repeat(Q.potential(f)))+row('Thiên phú',talentPair(p))
 const terms=row('Không mất phí ký',`Còn ${left} tuần để nhận`)+row('Lương toàn đội',money(wage())+' → '+money(wage()+Q.wage(game,f)))+note(`Sau ${Q.YOUTH.saleHoldWeeks} tuần mới được bán`)
 const accept=primary('Nhận người',blocked?'':'youthDecision('+JSON.stringify(f.id)+',true)')
 pop('Đấu sĩ vừa xuất lò',stats+terms+(blocked?note(blocked):''),act('Từ chối','youthDecline()')+accept,'wide')
}
function youthDecline(){
 const f=game.youth.offer.f
 ask('Từ chối đấu sĩ này?',transferCard(f),'Từ chối','youthDecision('+JSON.stringify(f.id)+',false)',youthReview)
}
function youthDecision(fid,accept){
 dispatch({type:'youth',fid,accept},'facility',accept?'Đã nhận đấu sĩ':'Đã từ chối đấu sĩ')
}
function chooseEstate(i){
 if(pick===i)return
 pick=i
 const details=root.querySelector('.estateDetails')
 root.querySelectorAll('.workshop button').forEach((el,n)=>el.classList.toggle('picked',i===n))
 details.innerHTML=estateDetails(office())
 GSFeedback.light(root.querySelector('.workshop .picked'))
}

function buildingBrief(g,i,n){
 return '<div class="buildingBrief"><b>'+n+'</b><small>Cấp '+g.facilities[facilityKeys[i]]+'</small></div>'
}
function facility(){
 const g=office()
 const grid=buildings.map((n,i)=>b(estateScene(i)+buildingBrief(g,i,n),'chooseEstate('+i+')',pick===i?'picked':'')).join('')
 const left=panel(h('Cơ sở trong phủ')+'<div class="two grow workshop">'+grid+'</div>')
 const right=panel(estateDetails(g),'estateDetails')
 layout(split(left,right),b('Về Phủ',"go('home')"),progress(),'facility')
}
function upgradeOffice(i,fee){
 ask('Nâng '+buildings[i]+'?', '', 'Nâng cấp · '+money(fee),"order({type:'upgrade',key:'"+facilityKeys[i]+"',cost:"+fee+"},'Đã nâng "+buildings[i]+"')")
}
function meditate(){
 const g=office(),bench=s.roster.filter(p=>!p.source?.travelId&&!p.inj&&!s.team.includes(p.id))
 pop('Tĩnh Thất',note('Chọn tối đa ba người dự bị. Bấm lại để cho rời.')+bench.map(p=>{
  const slot=g.academy.indexOf('v'+p.id)
  return b(p.name+' · '+(slot<0?'Đưa vào':'Rời ô '+(slot+1)),"order({type:'tinh-that',fid:"+(slot<0?"'v"+p.id+"'":"null,slot:"+slot)+"},'Đã cập nhật Tĩnh Thất')",slot<0?'':'picked')
 }).join('')+(!bench.length?note('Chưa có dự bị khỏe.'):''))
}

// Keep design notes and implementation references out of the playable kit.
function adapt(f,id){
 const key=f.key,u=Q.D.units[key],q=Q.quote(office(),{id:f.id,f}),v=Q.resolved(f,[f]),c=Q.D.catalog.find(x=>x.unitTypeId===key)
 const {THE:hp,LUC:attack,THU:armor,TOC:speed}=f.growth
 const sheet={age:f.age,baseDelta:f.baseDelta,attackRate:v.attackRate,growthRanks:{hp,attack,armor,speed},mental:f.mental,physique:f.physique,role:c.role,skills:kitText(c),directions:c.directions,...extraData(f)}
 return {id,key,name:f.name,type:u.displayName,role:Q.roles[Q.role(f)],hp:v.hp,atk:v.attack,armor:v.armor,power:Math.round(v.hp/200+v.attack/17+v.armor/10),wage:q.wage,fee:q.purchaseCost,inj:0,level:Q.level(f),xp:f.xp-Q.xpAt(Q.level(f)),extra:!dossiers[key],sheet,source:f}
}
let filterText='',filterRole='',sortBy='',scoutTab=2,leagueTab=0
function clearFilters(){filterText=filterRole=sortBy='';scoutTab=2;leagueTab=0}
function marketPool(){return s.marketPool||units.slice(4)}
const roleOf=p=>Q.D.units[p.key].roleId
const roleOptions=()=>'<option value="">Tất cả vai</option>'+Object.entries(Q.roles).filter(([k])=>k!=='siege').map(([k,v])=>'<option value="'+k+'" '+(filterRole===k?'selected':'')+'>'+v+'</option>').join('')
// 18/12: phí đọc từ game60-data (cùng nguồn với lõi game), không ghi cứng trong giao diện
function refreshFee(){return Q.refreshFee(game)}
function depositDate(until){
 const season=Math.ceil(until/20),week=until-(season-1)*20
 return (season===game.season?'':'<span>Mùa</span> '+season+' · ')+'<span>Tuần</span> '+week
}
function depositControl(p){
 if(!s.season||s.rookie||!p.quote||!game.progress.firstMatch||game.phase!=='season')return ''
 const q=p.quote,{used,slots}=Q.holdTerms(game)
 if(q.holdUntil)return '<div class="heldInfo">'+row('Đã cọc',money(q.deposit))+row('Giữ đến hết',depositDate(q.holdUntil))+'</div>'
 if(!slots)return ''
 if(used>=slots)return note('Đã hết chỗ giữ ứng viên')
 return act('<span>Đặt cọc</span> · '+money(q.deposit),'askDeposit('+p.id+')')
}
function askDeposit(id){
 const p=stock().find(x=>x.id===id)
 if(!p||p.quote.holdUntil)return
 const q=p.quote,{weeks,used,slots}=Q.holdTerms(game)
 if(silver()<q.deposit)return toast('Không đủ bạc đặt cọc')
 ask('Đặt cọc',h(attr(p.name))+row('Phí ký',money(q.price))+row('Trả ngay',money(q.deposit))+
  row('Còn trả khi ký',money(q.price-q.deposit))+row('Giữ đến hết',depositDate(Q.marketWeek(game)+weeks))+
  row('Chỗ giữ ứng viên',(used+1)+' / '+slots)+note('Làm mới vẫn giữ người. Quá hạn mất cọc. Khi ký cần chỗ trống trong phủ.'),
  'Đặt cọc · '+money(q.deposit),'confirmDeposit('+id+','+q.revision+')')
}
function confirmDeposit(id,revision){
 const q=stock().find(p=>p.id===id)?.quote
 if(!q||game.revision!==revision)return toast('Báo giá đã thay đổi')
 dispatch({type:'market-hold',offerId:q.offerId,expectedPrice:q.deposit},'market','Đã đặt cọc')
}
function transferSummary(b){
 const cell=(title,v)=>'<div><small>'+title+'</small><b>'+money(v)+'</b></div>'
 const sign=v=>v>0?'+':''
 const roi=b.roi==null?'':' · '+sign(b.roi)+b.roi.toLocaleString(gsLocale.language==='en'?'en-US':'vi-VN')+'%'
 const label=b.pending?'Lãi lỗ dự kiến':'Lãi lỗ ròng'
 const tail=b.partial?note('Chỉ có lương từ lúc cập nhật, chưa đủ dữ liệu tính lãi lỗ.'):
  '<div class="tradeResult '+(b.profit>0?'earned':b.profit<0?'lost':'')+'"><span>'+label+'</span><strong>'+sign(b.profit)+money(b.profit)+roi+'</strong></div>'
 return '<section class="tradeBalance"><div class="tradeCosts">'+cell('Giá mua'+(b.weeks==null?'':' · '+b.weeks+' tuần'),b.paid)+
  cell(b.partial?'Lương từ cập nhật':'Lương đã trả',b.wages)+cell(b.partial?'Chi đã ghi nhận':b.pending?'Vốn dự kiến':'Tổng vốn',b.outlay)+'</div>'+
  (b.pending?'<small><span>Lương chờ bán dự kiến</span> · '+money(b.pending)+'</small>':'')+tail+'</section>'
}
function scoutFee(){return Q.D.config.approved.recruitmentNeeds.paidScout.silverCost}
function refreshMarket(){
 const fee=refreshFee()
 const summary=row('Lượt trả bạc trong tuần',game.paidRefreshes+1)+row('Phí lần này',money(fee))+
  row('Lượt trả bạc tiếp theo',money(Q.refreshFee({...game,paidRefreshes:game.paidRefreshes+1})))+
  note('Chỉ thay người chưa đặt cọc. Phí tính lại khi sang tuần.')
 const tickets=['thambao','chieuhien'].filter(k=>game?.vd?.items[k]>0)
 if(tickets.length){
  const choices=tickets.map(k=>act(GSKho.ten(k)+' × '+game.vd.items[k],"runRefresh('"+k+"')")+note(GSKho.congDung(k))).join('')
  return pop('Làm mới Chợ?',summary+note('Dùng lệnh không tăng phí.')+choices,cancel()+(silver()>=fee?primary('Dùng '+money(fee),'runRefresh()'):''))
 }
 if(silver()<fee)return toast('Thiếu '+money(fee-silver()))
 ask('Làm mới Chợ?',summary,'Làm mới · '+money(fee),'runRefresh()')
}
function runRefresh(){
 order({type:'market-refresh',cost:refreshFee()},'Làm mới Chợ',replaceStock)
}
function replaceStock(g){
  s.marketPool=g.market.map((o,i)=>adapt(o.f,100+g.revision*50+i+s.week*100000));clearFilters()
}


function talentTone(t){
 return 'tp-color tp-r'+(t?.special||t?.id==='voikhonglui'?5:t?.rank||0)
}
function talentTag(t){
 return '<b class="talentTag '+talentTone(t)+'" tabindex="0" data-tip="'+attr(t.description)+'">'+attr(t.name)+'</b>'
}
function talentPair(p){return '<span>'+talentTag(p.sheet.innateTalent)+' · '+talentTag(p.sheet.secondTalent)+'</span>'}
function marketTalent(p){
 const known=s.scout>=3
 return '<div class="marketTalent"'+(known?'':' tabindex="0" data-tip="Nâng Thám Báo lên cấp 3 để xem thiên phú."')+'>'+stamp('talent')+' Thiên phú '+(known?talentPair(p):'<b>'+ink('lock')+' Thám Báo cấp 3</b>')+'</div>'
}
// Thể trạng và Tâm lý của ứng viên mở ở Thám Báo cấp 2.
function scoutedTrait(f,key){
 return s.scout>=2?traitText(key,Q.traitTier(f,key)):'?'
}
function mobileRecruitTraits(p){
 if(!s.season||!document.documentElement.classList.contains('phone'))return ''
 if(s.scout<2)return '<div class="marketTraits">Thể trạng và Tâm lý · Mở ở Thám Báo cấp 2</div>'
 return '<div class="marketTraits">'+row('Thể trạng',scoutedTrait(p.source,'physique'))+row('Tâm lý',scoutedTrait(p.source,'mental'))+'</div>'
}
function recruitRows(list,p){
 const locked=s.season&&s.scout<2
 const header='<div class="recruitHead"><b>Đấu sĩ</b><b tabindex="0" data-tip="Lực cá nhân ước tính, chưa cộng Aura đội. Biểu tượng song kiếm chỉ lực chiến.">Lực</b><b tabindex="0" data-tip="'+(locked?'Nâng Thám Báo lên cấp 2 để soi Thể trạng.':'Thể trạng cao giúp giảm nguy cơ chấn thương.')+'">Thể trạng'+(locked?' <i class="scoutLock" aria-hidden="true"></i>':'')+'</b><b tabindex="0" data-tip="'+(locked?'Nâng Thám Báo lên cấp 2 để soi Tâm lý.':'Tâm lý ảnh hưởng mức mất và hồi phong độ.')+'">Tâm lý'+(locked?' <i class="scoutLock" aria-hidden="true"></i>':'')+'</b><b>Lương/tuần</b><b>Phí ký</b></div>'
 return header+list.map(q=>{
  const score=key=>{
   if(locked)return '<em class="tier tierLocked" data-tip="Nâng Thám Báo lên cấp 2 để xem.">–</em>'
   const n=s.season?Q.traitTier(q.source,key):q.sheet?.[key]||3
   return '<em class="tier tier'+n+'">' +traitText(key,n)+'</em>'
  }
  const line='<div class="who"><span class="marketAvatar">'+portrait(q)+'<span class="marketLevel">Lv'+q.level+'</span></span><div><b>'+attr(q.name)+'</b><small>'+(q.quote?.holdUntil?'<strong class="holdTag">Đã cọc</strong> · ':'')+q.type+' · '+(q.sheet?.age??'–')+' tuổi</small></div></div>'+
   '<em class="might">'+q.power+'</em>'+score('physique')+score('mental')+'<div class="marketPrice">'+fmt(q.wage)+'</div><strong class="marketPrice">'+fmt(q.fee)+'</strong>'
  return b(line,'selectRecruit('+q.id+')','recruit'+(q===p?' picked':''),q.type+' · '+q.power+' lực · Phí ký '+money(q.fee), 'data-recruit="'+q.id+'" aria-pressed="'+(q===p)+'"')
 }).join('')
}
function selectRecruit(id){
 const top=root.querySelector('.marketList').scrollTop
 shopId=id;market(true)
 root.querySelector('.marketList').scrollTop=top
 root.querySelector('.recruit.picked')?.focus({preventScroll:true})
}
function compareRecruit(id,peer){
 const p=stock().find(x=>x.id===id)
 if(!p)return
 const team=s.roster.slice().sort((a,b)=>Number(b.key===p.key)-Number(a.key===p.key)||Number(roleOf(b)===roleOf(p))-Number(roleOf(a)===roleOf(p)))
 const q=team.find(x=>x.id===peer)||team[0]
 if(!q)return
 const line=(label,get,low=false)=>{
  const x=get(p),y=get(q),diff=+(x-y).toFixed(3)
  return '<div class="compareRow"><span>'+label+'</span><b>'+fmt(x)+'</b><b>'+fmt(y)+'</b><strong class="'+(diff?(low?-diff:diff)>0?'gain':'minus':'')+'">'+(diff?signed(diff):'＝')+'</strong></div>'
 }
 const body=note('Ứng viên · '+attr(p.name)+' · '+p.type)+'<label>So với <select onchange="compareRecruit('+id+',Number(this.value))">'+team.map(f=>'<option value="'+f.id+'" '+(f===q?'selected':'')+'>'+attr(f.name)+' · '+f.type+'</option>').join('')+'</select></label>'+
 '<div class="compareRow"><b>Chỉ số</b><b>Ứng viên</b><b>Trong phủ</b><b>Chênh lệch</b></div>'+
 line('Lực riêng',f=>measuredPower([f]).value)+line('Phong độ (%)',fitness)+(s.scout>=2?line('Thể trạng /5',f=>Q.traitTier(f.source,'physique'))+line('Tâm lý /5',f=>Q.traitTier(f.source,'mental')):'')+line('Máu',f=>restStats(f).hp)+line('Công',f=>restStats(f).attack)+line('Giáp',f=>restStats(f).armor)+line('Tốc đánh',f=>restStats(f).attackRate)+line('Lương/tuần',f=>f.wage,true)+note('Chênh lệch = ứng viên trừ người trong phủ. Chỉ số không tính phong độ và Aura. Lực riêng có tính phong độ.'+(q.inj?' Người trong phủ đang dưỡng thương.':''))
 pop('So sánh đấu sĩ',body,closeButton(),'wide')
}
function marketFigure(p){
 return '<div class="marketScene"><img src="cho-tinh/'+p.key+'.webp" alt="'+attr(p.type)+'"></div>'
}
function market(selectOnly=false){
 if(!selectOnly)window.GSInsights?.market(game,stock())
 const list=stock().filter(p=>(!filterRole||roleOf(p)===filterRole)&&(p.name+' '+p.type+' '+p.role).toLowerCase().includes(filterText.toLowerCase().trim()))
 if(sortBy)list.sort((a,b)=>sortBy==='power'?b.power-a.power||a.fee-b.fee:sortBy==='level'?b.level-a.level:a[sortBy]-b[sortBy])
 const p=list.find(q=>q.id===shopId)||list[0]
 const tools='<div class="line marketTools"><input type="search" placeholder="Tìm người hoặc binh chủng" aria-label="Tìm đấu sĩ" value="'+attr(filterText)+'" oninput="event.isComposing||searchBoard(this)"><select aria-label="Vai trò" onchange="filterRole=this.value;market()">'+roleOptions()+'</select><select aria-label="Sắp xếp" onchange="sortBy=this.value;market()">'+[['','Sắp xếp'],['fee','Phí thấp'],['wage','Lương thấp'],['level','Cấp cao'],['power','Lực cao']].map(([k,n])=>'<option value="'+k+'" '+(sortBy===k?'selected':'')+'>'+n+'</option>').join('')+'</select></div>'
 const left=panel('<div class="pair">'+h('Chợ chiêu mộ')+'<div class="line">'+(s.season?toolIcon('bell','Báo nhân tài · '+Q.scoutAlerts(game).length,'talentList()'):'')+act(ink('offer')+(s.season?' Hỏi mua · '+game.aiMarket.offers.length:' Đề nghị hỏi mua'),'offers()')+'</div>'+'</div>'+tools+
 '<div class="marketList">'+recruitRows(list,p)+(!list.length?note('Không có người phù hợp.')+act('Xóa bộ lọc','clearFilters();market()'):'')+'</div>'+
 '<div class="pair">'+note(list.length+' ứng viên · '+s.roster.length+'/'+capacity()+' người trong phủ · Đơn vị bạc')+act(ink('refresh')+' Làm mới · '+(game?.vd?.items.thambao||game?.vd?.items.chieuhien?'Có lệnh':money(refreshFee())),'refreshMarket()')+'</div>','stock')
 const reason=!p?'':s.season&&office().series&&!office().series.settled?'Hoàn tất trận trước':s.phase==='complete'?'Đã kết tuần':silver()<p.fee?'Thiếu '+money(p.fee-silver()):s.roster.length>=capacity()?'Đã đầy chỗ':''
 const right=panel(!p?h('Chưa chọn đấu sĩ'):marketFigure(p)+'<section class="marketBio">'+tag(p.type+(s.season?' · '+p.sheet.age+'&nbsp;tuổi':''))+'<div class="pair">'+h(p.name)+'</div>'+marketTalent(p)+metrics(p,s.scout>=3)+(s.season&&s.scout>=2?row('Tiềm năng',candidateGrowth(p,false)):'')+row(s.season?stamp('purse')+' Lương đội':'Lương đội',wage()+' → '+money(wage()+p.wage))+row('Bạc sau ký',money(silver()-p.fee))+row(s.season?stamp('squad')+' Chỗ trống':'Chỗ còn lại',Math.max(0,capacity()-1-s.roster.length))+
 mobileRecruitTraits(p)+depositControl(p)+'</section><div class="pair">'+act('Hồ sơ','candidate('+p.id+')')+(s.season?act('So sánh','compareRecruit('+p.id+')'):'')+primary(reason||'Ký · '+money(p.fee),reason?'':'askBuy('+p.id+')')+'</div>','detail')
 if(selectOnly&&p&&GSFeedback.market(right,p.id))return
 layout(split(left,right),act('Về Phủ',"go('home')")+act('Thám Báo',"go('scouts')"),(ready()?act:green)('Xếp đội',"go('squad')"),'market')
}
// Đang gõ dấu bằng IME thì chờ ghép xong chữ mới vẽ lại Chợ.
root.addEventListener('compositionend',e=>{if(e.target.matches('.marketTools input'))searchBoard(e.target)})
function searchBoard(el){
 const n=el.selectionStart;filterText=el.value;market()
 const input=$('.marketTools input');input.focus();input.setSelectionRange(n,n)
}
function candidate(id){
 const p=stock().find(q=>q.id===id),d=p.sheet||dossiers[p.key]
 if(s.season)return applicant(p)
 const g=Object.values(d.growthRanks)
 pop(p.name,'<div class="line">'+portrait(p,'bust')+'<div class="stack grow">'+tag(p.type+' · '+d.age+' tuổi')+h(d.role)+row('Tiềm năng',s.scout<2?'Chưa rõ':s.scout===2?Q.potential(asFighter(p))+'/5':g.map(r=>SquadPotential.badge(r)).join(' '))+row('Thiên phú',s.scout>=3?talentTag(d.innateTalent):'Mở ở Thám Báo cấp 3')+note(s.scout>=3?d.innateTalent.description:'')+row('Phí ký / Lương tuần',p.fee+' / '+money(p.wage))+'</div></div>')
}
function askBuy(id){
 const p=stock().find(q=>q.id===id)
 const q=p.quote
 const body=q?.holdUntil?row('Phí ký',money(q.price))+row('Đã cọc',money(q.deposit))+row('Còn trả khi ký',money(q.purchaseCost)):''
 ask('Ký với '+p.name+'?',body,'Ký · '+money(p.fee),'recruit('+id+')')
}
function removeOwn(id){
 s.departed={...s.departed,[id]:me(id)}
 s.roster=s.roster.filter(p=>p.id!==id);s.team=s.team.map(i=>i===id?null:i)
 if(s.leader===id)s.leader=lineup()[0]
 delete s.orders[id]
}
function removable(p){return !dirty()&&s.phase!=='complete'&&s.roster.length>5&&!(pending()&&s.choice.id===p.id)}
function sellValue(p){const g=office();return Q.sellPrice(g,asFighter(p))}
function careerButtons(p){
 const reason=dirty()?'Áp dụng hoặc hủy nháp trước.':s.roster.length<=5?'Cần giữ ít nhất 5 người trong phủ.':pending()&&s.choice.id===p.id?'Chọn thẻ trước khi rời phủ.':s.phase==='complete'?'Tuần thử đã kết thúc.':''
 return '<div class="line careerOps">'+act(ink('transfer')+' Bán',removable(p)&&office().progress.firstMatch?'sale('+p.id+')':'')+act(ink('inheritance')+' Truyền nghề',removable(p)?'lesson('+p.id+')':'')+'</div>'+note(reason||(!office().progress.firstMatch?'Mua bán mở sau trận đầu.':'Truyền nghề sẽ khiến người thầy rời phủ.'))
}
function sale(id,offer){
 const p=me(id),n=offer??sellValue(p)
 if(!removable(p))return
 ask('Bán nhanh '+p.name+'?',transferCard(p.source)+note(priceAdvice(p.source,n))+row('Thực nhận',money(n))+(n<Math.round(Q.value(game,p.source)*Q.marketRules.quick)?note('Đã trừ phí bán sớm.'):'')+transferSummary(Q.transferBalance(game,p.source,n))+row('Lương còn lại',money(wage()-p.wage)),'Bán','sellOwn('+id+','+n+','+(offer!=null)+')',()=>dossier(id,3))
}
function sellOwn(id,n,offered){
 const p=me(id);if(!p||!removable(p)||!office().progress.firstMatch)return
 if(offered)commit(()=>{record('offer-'+id,'Nhượng '+p.name,n);removeOwn(id);s.declined=true},'market','Đã nhận '+money(n))
 else order({type:'sell',fid:'v'+id},'Bán '+p.name,()=>removeOwn(id))
}
function offers(){
 const p=s.roster.find(v=>!s.team.includes(v.id)&&!v.inj&&removable(v))
 if(!p||s.declined||!office().progress.firstMatch)return pop('Đề nghị hỏi mua',note('Hiện chưa có đề nghị.'))
 const offer=Math.max(sellValue(p),Math.round(Q.value(office(),asFighter(p))*.7))
 pop('Đề nghị hỏi mua',tag('Đề nghị thử · Hết hạn cuối tuần')+h('Phủ '+clubs[s.opp%7+1])+row('Đấu sĩ',p.name)+row('Giá đề nghị',money(offer)),act('Từ chối',"commit(()=>s.declined=true,'market','Đã từ chối')")+green('Xem giao dịch','sale('+p.id+','+offer+')'))
}
function lesson(id){
 if(!removable(me(id)))return
 const g=Q.command(office(),{type:'teach-preview',teacherId:'v'+id})
 const options=g.teaching['v'+id].options
 const select='<select id="student" aria-label="Người nhận">'+s.roster.filter(p=>p.id!==id&&!p.legacy).map(p=>'<option value="'+p.id+'">'+p.name+'</option>').join('')+'</select>'
 pop('Truyền nghề · '+me(id).name,note('Chọn người nhận và một di sản. Người thầy sẽ rời phủ.')+select+options.map((card,i)=>act(Q.cardName(card),'confirmLesson('+id+','+i+')')).join(''),cancel())
}
function confirmLesson(id,i){
 const value=$('#student').value;if(!value)return
 const who=+value
 ask('Xác nhận truyền nghề?',note(me(id).name+' sẽ rời phủ. '+me(who).name+' nhận di sản và một nửa XP của thầy.'),'Truyền nghề','teachNow('+id+','+i+','+who+')',()=>lesson(id))
}
function teachNow(id,i,who){
 if(!removable(me(id)))return
 const a='v'+id,r='v'+who
 const g=Q.command(office(),{type:'teach-preview',teacherId:a})
 let next
 try{next=Q.command(g,{type:'teach',teacherId:a,recipientId:r,index:i,confirmed:true})}catch(e){return toastInBook(e.message)}
 const f=next.roster.find(x=>x.id===r)
 commit(()=>{
  s.management=next
  Object.assign(me(who),{lineage:f.inherited,legacy:Q.cardName(f.inherited),teacher:me(id).name,level:Q.level(f),xp:f.xp-Q.xpAt(Q.level(f))})
  removeOwn(id)
 },'squad','Đã truyền nghề')
}


function publicRival(){
 if(!s.season)return ''
 const list=Q.standings(game),i=list.findIndex(x=>numClub(x.id)===s.opp),r=list[i]
 if(!r)return ''
 return h('Thành tích giải trong nước')+row('Xếp hạng',(i+1)+' / '+list.length+' · '+r.points+' điểm')+row('Thắng · Hòa · Thua',[r.won,r.drawn,r.lost].join(' · '))+row('Ván thắng · Ván thua',r.gamesWon+' · '+r.gamesLost)+act('Bảng xếp hạng',"go('league');switchLeague(0)")
}
function scoutingPanel(){
 return panel((s.season?'<div class="scoutTitle">'+scoutIcon('tower')+h('Thám Báo · Cấp '+s.scout)+'</div><div class="scoutPainting">'+estateScene(1)+'</div>':h('Thám Báo · Cấp '+s.scout))+[2,3,4].map((i,j)=>row(['Ước lượng tiềm năng','Thiên phú ứng viên','Đội hình đối thủ'][j],s.scout>=i?(s.season?scoutIcon('open'):ink('check'))+' Đã mở':(s.season?scoutIcon('closed'):ink('lock'))+' Cấp '+i)).join('')+note(office().scoutOrder?'Đang tìm · '+Q.roles[office().scoutOrder.role]:'Chưa giao việc')+(s.scout<5&&silver()>=Q.D.config.inherited.facilities.upgradeCosts.tb[s.scout-1]?green:act)('Xem công trình'+(s.scout<5?' · Nâng '+money(Q.D.config.inherited.facilities.upgradeCosts.tb[s.scout-1]):''),'building(1)'))
}
function scouts(tabOnly=false){
 const g=office()
 const head=s.season?scoutNav():tabs(s.season?['Tìm người','Tiêu chí','Đối thủ','Danh dự','Nhu cầu','Tình báo']:['Tìm người','Tình báo','Đối thủ','Danh dự','Nhu cầu'],scoutTab,'switchScout')
 let body=''
 if(scoutTab===0){
  const fee=scoutFee()   // 18/12: đọc approved.recruitmentNeeds.paidScout.silverCost thay vì ghi cứng 200
  body=note(`Tuần sau có ${Q.facilityEffects(g).scoutExtras} người theo vai đã chọn.`)+'<div class="two grow roleGrid">'+Object.entries(Q.roles).filter(([k])=>k!=='siege').map(([k,v])=>b((s.season?scoutIcon(k):'')+'<b>'+v+'<small>'+money(fee)+'</small></b><span>'+Object.keys(Q.D.units).filter(key=>Q.D.units[key].roleId===k).map(key=>s.season?portrait({key,extra:!dossiers[key]},'scoutFace'):ink('class.'+key)).join('')+'</span>',g.scoutOrder||silver()<fee?'':"scoutAsk('"+k+"')",'',Object.values(Q.D.units).filter(u=>u.roleId===k).map(u=>u.displayName).join(' · '))).join('')+'</div>'+(silver()<fee?note('Thiếu '+money(fee-silver())):'')
 }else if(scoutTab===1&&s.season){
  body=leagueSearch()
 }else if(scoutTab===1){
  const q=g.scout,found=s.season?Q.scoutResults(g).map(o=>stock().find(p=>p.quote.offerId===o.id)).filter(Boolean):q?stock().filter(p=>(!q.role||q.role===roleOf(p))&&(q.maxPrice==null||p.fee<=q.maxPrice)&&(q.maxWage==null||p.wage<=q.maxWage)):[]
  if(s.season)filterRole=g.scout?.role||''
  body=h('Tiêu chí tìm người')+'<div class="line marketTools"><select id="filterClass" aria-label="Vai trò">'+roleOptions()+'</select><input id="feeMax" aria-label="Phí tối đa" type="number" min="0" value="'+(g.scout?.maxPrice??'')+'" placeholder="Phí tối đa"><input id="wageMax" aria-label="Lương tối đa" type="number" min="0" value="'+(g.scout?.maxWage??'')+'" placeholder="Lương tối đa"></div>'+green('Lưu tiêu chí','saveSearch()')+
   '<div class="stack listArea">'+(found.map(p=>act(p.name+' · '+p.type+' · '+money(p.fee),'candidate('+p.id+')')).join('')||note(g.scout?'Chưa có người phù hợp.':'Lưu để dò người trong Chợ.'))+'</div>'+
   (s.scout>=4?s.season?act(stamp('bell')+' Báo nhân tài · '+Q.scoutAlerts(g).length,'talentList()'):act(g.scoutAlert?.enabled?'Tắt báo nhân tài':'Báo nhân tài từ bậc 4',"order({type:'alert-config',min:4,enabled:"+(!g.scoutAlert?.enabled)+"},'Cập nhật báo nhân tài')"):note('Cấp 4 mở báo nhân tài.'))
 }else if(scoutTab===2){
  body=s.season&&!enemy.length?note('Tuần này chưa có đối thủ.'):h('Do thám · Phủ '+rival())+row('Tổng lực đối thủ',foePower())+(canScout()?enemy.map((p,i)=>b(portrait(p)+'<b>'+p.name+'</b><span>'+p.type+'</span>','showUnit('+i+',true)','club')).join(''):portraits(false)+note('Chưa rõ danh tính và binh chủng. Cần Thám Báo cấp 4.')+publicRival())
 }else if(scoutTab===3){
  body=s.season?honorRoll():h('Sổ danh dự')+note('Đấu sĩ nổi bật của tuần')+s.rounds.map(r=>{const best=r.stats.reduce((a,b)=>a.damage>b.damage?a:b);return row('Ván '+r.n+' · '+(me(best.id)?.name||'Đã rời phủ'),fmt(Math.round(best.damage))+' sát thương')}).join('')+(!s.rounds.length?note('Chưa có kết quả.'):'')
 }else{
  body=scoutTab===5?rankings(intelMetric,intelAvg,true):demandBoard()
 }
 if(!tabOnly||!s.season||!GSFeedback.scout(body))layout(split(panel(head+body),scoutingPanel()),act('Về Phủ',"go('home')"),progress(),'scouts')
 if(s.season&&scoutTab===1&&!g.aiMarket.bids?.length&&!g.aiMarket.answers?.length)findRivals()
}
function saveSearch(){
 filterRole=$('#filterClass').value
 order({type:'scout',request:{role:filterRole,maxPrice:$('#feeMax').value,maxWage:$('#wageMax').value}},'Đã lưu tiêu chí')
}
function switchScout(i){if(i===scoutTab)return;scoutTab=i;scouts(true)}
function scoutAsk(k){
 ask('Tìm '+Q.roles[k].toLowerCase()+'?','','Giao việc · '+money(scoutFee()),"order({type:'scout-order',role:'"+k+"',cost:"+scoutFee()+"},'Đã giao Thám Báo')")
}
function league(){
 const heads=tabs(['Trong nước','Cúp Quốc gia','Lôi Đài','Lịch mùa'],leagueTab,'switchLeague')
 const g=office()
 const orderByPoint=clubs.map((name,i)=>({name,i,points:i===0?s.points:Math.max(0,Math.round((s.firstWeek-1)*(1.95-i*.18)))})).sort((a,b)=>b.points-a.points)
 let body
 if(leagueTab===0)body=h('Giải Làng')+'<div class="two grow rankList">'+orderByPoint.map(({name,i,points},j)=>b('<small>'+(j+1)+'</small>'+crest(i)+'<b>'+name+'</b><span>'+points+' đ</span>',i===0?"go('squad')":i===s.opp?"scoutTab=2;go('scouts')":'clubInfo('+i+')','club '+(i===s.opp?'picked':''))).join('')+'</div>'+note('Điểm minh họa trong tuần thử · Chọn phủ để xem thêm.')
 else if(leagueTab===1)body=h('Cúp Quốc gia')+row('Tứ kết','Tuần 18')+row('Bán kết','Tuần 19')+row('Chung kết','Tuần 20')+note('Thắng hai ván để đi tiếp. Hòa 1–1 sẽ mở ván thứ ba.')+(s.cup?row((s.season?attr(game.name):'Long Vân')+' · '+rival(),s.receipt?score():'Sắp đấu'):note('Chưa xác định cặp đấu.'))+act('Xem lịch mùa','calendar()')
 else if(leagueTab===2)body=h('Lôi Đài')+[4,9,14].map((w,i)=>act(ink(['arena-solo','arena-trio','guard'][i])+' Tuần '+w+' · '+['Đấu đơn','Đấu ba','Trấn Thủ'][i],'weekInfo('+w+')')).join('')
 else body=h('Lịch 20 tuần')+'<div class="calendar grow">'+Array.from({length:20},(_,i)=>b('Tuần '+(i+1),'weekInfo('+(i+1)+')',i+1===s.week?'picked':'')).join('')+'</div>'
 layout(split(panel(heads+body),matchup()),act('Về Phủ',"go('home')")+act(ink('calendar')+' Lịch mùa','calendar()'),progress(),'league')
}
function switchLeague(i){if(leagueTab===i)return;leagueTab=i;league(true)}


function traitText(k,n){
 return (k==='physique'?['Yếu','Hơi yếu','Bình thường','Khỏe','Dẻo dai']:['Bất ổn','Dễ dao động','Ổn định','Vững','Kiên định'])[n-1]
}
function priceAdvice(f,price){
 const market=Q.value(game,f),pct=Math.round(100*(price/market-1))
 return 'Giá thị trường '+money(market)+' · '+(pct?(pct>0?'Cao hơn ':'Thấp hơn ')+Math.abs(pct)+'%':'Ngang giá')
}
function tradeRoleIcon(role){
 return '<svg class="mark" aria-hidden="true" viewBox="0 0 32 32"><path fill-rule="evenodd" d="'+scoutPaths[role]+'"/></svg>'
}
function bidDetails(f){
 const base=Q.personalBase(f)
 const fields={hp:'Máu',attack:'Công',armor:'Giáp',attackRate:'Tốc đánh',moveSpeed:'Tốc chạy',rageRate:'Hồi nộ'}
 const stats=Object.entries(fields).map(([k,label])=>{
  const d=f.baseDelta?.[k]||0
  return '<div><small>'+label+'</small><b>'+fmt(base[k])+'</b> <span '+metricStyle(d)+'>'+signed(d)+'%</span></div>'
 }).join('')
 const ranks=Object.entries({THE:'Thể',LUC:'Lực',THU:'Thủ',TOC:'Tốc'}).map(([k,label])=>'<span>'+label+' '+SquadPotential.badge(f.growth[k])+'</span>').join('')
 return '<section class="bidDetails"><div class="bidHead"><b>Chỉ số gốc</b><small>So với chuẩn binh chủng</small></div><div class="bidBase">'+stats+'</div><div class="bidGrowth"><b>Tư chất</b>'+ranks+'</div></section>'
}
function transferCard(f){
 const p=adapt(f,-1),role=Q.role(f),pos=['tank','melee'].includes(role)?'Tuyến trước':'Tuyến sau'
 const stats=[['heart','Máu',p.hp],['attack','Công',p.atk],['armor','Giáp',p.armor],['speed','Tốc đánh',p.sheet.attackRate],['silver','Lương tuần',Q.wage(game,f)]]
 const metrics=stats.map(([key,label,value])=>'<span data-tip="'+label+'" aria-label="'+label+' '+fmt(value)+'">'+(key==='silver'?stamp('purse'):ink(key))+fmt(value)+'</span>').join('')
 return '<div class="tradePerson">'+portrait(p)+'<div class="tradeInfo"><b><i class="tenNguoi">'+attr(f.name)+'</i> · Cấp '+p.level+' · '+f.age+' tuổi'+(f.retirement?' · Mùa cuối '+f.retirement.finalSeason:'')+'</b><small>'+p.type+' · '+pos+'</small><div class="tradeStats">'+metrics+'</div></div><span class="tradeRole" tabindex="0" aria-label="'+p.role+'" data-tip="'+p.role+'">'+tradeRoleIcon(role)+'</span></div>'
}
function counterDialog(i){
 const {a,club,f,reason}=Q.counterQuote(game,game.aiMarket.counters[i].id)
 const action=()=>dispatch({type:'league-counter',counterId:a.id,expectedPrice:a.price},'scouts','Đã mua · '+f.name)
 pop('Giá chốt · '+attr(club.name),(f?transferCard(f)+bidDetails(f):'')+(a.refund?row('Đã hoàn',money(a.refund)):'')+note(reason||'Chốt trước khi hết tuần '+a.week+' để nhận quân ngay.'),cancel()+primary('Chốt ngay · '+money(a.price),reason?'':'acceptLeaguePrice()'),'bidDialog')
 window.acceptLeaguePrice=()=>modal.open&&action()
}
function leagueSearch(){
 const counters=game.aiMarket.counters||[]
 const replies=counters.map((a,i)=>{
  const {club,f}=Q.counterQuote(game,a.id)
  return row(attr(f?.name||club?.name)+' · Hết tuần '+a.week,green('Giá chốt · '+money(a.price),'counterDialog('+i+')'))
 }).join('')
 return '<div class="line marketTools"><select id="findClub" aria-label="Phủ"><option value="">Tất cả phủ</option>'+game.competition.clubs.slice(1).map((c,i)=>'<option value="'+(i+1)+'">'+attr(c.name)+'</option>').join('')+'</select><select aria-label="Vai trò" id="findRole">'+roleOptions()+'</select><input id="findName" onkeydown="if(event.key===&quot;Enter&quot;)findRivals()" type="search" placeholder="Tên hoặc binh chủng">'+green(ink('search')+' Tìm','findRivals()')+'</div><div class="listArea tradeList" id="rivalRows">'+replies+(game.aiMarket.bids||[]).map(a=>row(attr(a.name),(a.type==='league-sale'?'Chờ bán · ':a.held?'Đã giữ 1 chỗ · ':'Đã hỏi mua · ')+money(a.price))).join('')+(game.aiMarket.answers||[]).filter(t=>!counters.some(a=>a.message===t)).map(t=>note(attr(t))).join('')+'</div>'
}
function findRivals(){
 const ci=+$('#findClub').value,k=$('#findRole').value,q=$('#findName').value.trim().toLowerCase()
 $('#rivalRows').innerHTML=game.competition.clubs.map((c,i)=>{
  if(!i||ci&&ci!==i)return ''
  return c.roster.map((f,j)=>{
   if(!Q.supported(f)||k&&Q.role(f)!==k||!(f.name+' '+Q.D.units[f.key].displayName).toLowerCase().includes(q))return ''
   const sent=game.aiMarket.bids?.some(a=>a.fid===f.id),counter=(game.aiMarket.counters||[]).findIndex(a=>a.fid===f.id)
   return '<div class="tradeRow rivalDeal">'+transferCard(f)+'<div class="tradeClub">'+crest(i)+'<b>'+attr(shortName(c.name))+'</b></div><b class="tradePrice">'+ink('silver')+fmt(Q.value(game,f))+'</b>'+(counter>=0?green('Giá chốt','counterDialog('+counter+')'):green(sent?'Đã gửi':game.week===20?'Hết hạn':'Hỏi mua',sent||game.week===20?'':'priceDialog('+i+','+j+',true)'))+'</div>'
  }).join('')
 }).join('')||note('Không tìm thấy đấu sĩ phù hợp.')
 GSFeedback.paint($('#rivalRows'))
}
function demandBoard(){
 return h('Nhu cầu các phủ')+(game.aiMarket.news||[]).map(t=>note(attr(t))).join('')+'<div class="listArea tradeList">'+(Q.aiBoard(game).map(o=>{
  const i=numClub(o.clubId)
  return b(crest(i)+'<div><b>'+attr(o.name)+'</b><span class="demandIcons">'+o.needs.map(k=>'<span class="neededRole" data-tip="'+Q.roles[k]+'">'+tradeRoleIcon(k)+'</span>').join('')+'</span></div><div>Quỹ '+money(o.fund.free)+note('Trần lương '+money(o.wageCap))+'</div>Chào bán ›','saleList('+i+')','tradeRow demandDeal')
 }).join('')||note('Chưa có phủ cần bổ sung quân.'))+'</div>'
}
function saleList(i){
 const c=game.competition.clubs[i],o=Q.aiBoard(game).find(x=>x.clubId===c.id)
 if(!o)return
 const list=game.roster.map((f,j)=>o.needs.includes(Q.role(f))?b(transferCard(f)+money(Q.value(game,f)),Q.wage(game,f)<=o.wageCap?'priceDialog('+i+','+j+',false)':'','tradeRow'):'').join('')
 pop(c.name,crest(i)+note('Cần '+o.needs.map(k=>Q.roles[k]).join(' · ')+' · Trần lương '+money(o.wageCap))+(list||note('Đội chưa có ai đúng vai trò.')),closeButton(),'wide')
}
function priceDialog(i,j,buy){
 const c=game.competition.clubs[i],f=(buy?c.roster:game.roster)[j],base=Q.value(game,f)
 const payload=percent=>({type:buy?'league-bid':'league-sale',clubId:c.id,fid:f.id,percent})
 const ceiling=buy?300:Q.dealQuote(game,payload(100)).multiplier>=1.3?200:150
 const update=()=>{
  const a=payload(Number($('#dealRate').value)),q=Q.dealQuote(game,a)
  const reason=game.week>=20?'Đã hết hạn mùa này':game.aiMarket.bids?.some(t=>t.fid===f.id||!buy&&t.type==='league-sale'&&t.clubId===c.id)?'Đang chờ phản hồi':Q.dealBlock(game,a,q)
  const submit=modal.querySelector('.actions .red')
  submit.disabled=!!reason
  submit.textContent=(buy?'Hỏi mua':'Chào bán')+' · '+money(q.price)
  $('#dealText').textContent=a.percent+'% · '+(reason||q.chance.toLocaleString('vi-VN',{maximumFractionDigits:1})+'% đồng ý')
  $('#dealNet').innerHTML=reason?'':buy?'Giữ ngay '+money(q.price)+' và 1 chỗ. '+(q.chance===100?'Tuần sau nhận quân.':'Nếu bị từ chối, hoàn đủ bạc.'):'<span>Tuần sau nếu bán được, nhận '+money(q.net)+'</span>'+(q.price>q.net?' · <span>Phí bán sớm</span> '+money(q.price-q.net):'')
  if(!buy)$('#saleNetPreview').innerHTML=transferSummary(Q.transferBalance(game,f,q.net,1))
  return {...a,expectedPrice:q.net}
 }
 pop((buy?'Hỏi mua · ':'Chào bán · ')+c.name,transferCard(f)+(buy?bidDetails(f):'')+'<label class="priceControl">Giá thị trường '+money(base)+'<input type="range" id="dealRate" min="'+(buy?100:70)+'" max="'+ceiling+'" value="'+(buy?100:90)+'"><b id="dealText"></b></label>'+note('<span id="dealNet"></span>')+(buy?'':'<div id="saleNetPreview"></div>'+row('Quỹ còn',money(Q.aiBoard(game).find(o=>o.clubId===c.id)?.fund.free||0))),cancel()+primary('Gửi đề nghị','submitDeal()'),buy?'bidDialog':'')
 $('#dealRate').oninput=update
 update()
 window.submitDeal=()=>modal.open&&$('#dealRate')&&!modal.querySelector('.actions .red').disabled&&dispatch(update(),'scouts',buy?'Đã giữ bạc và 1 chỗ':'Đã chào bán · Chờ tuần sau')
}
