'use strict'
// Management is authoritative. Numeric indexes exist only inside the current V6B view.
const starters=Q.D.config.proposed.management60Runtime.founding.starters
const labels={team:'Theo đội',hold:'Giữ tuyến',guard:'Hộ vệ',pursue:'Truy kích',kite:'Giữ khoảng cách',flank:'Vòng sườn',custom:'Tùy chỉnh'}
const leagueWeeks=Array.from({length:17},(_,i)=>i+1).filter(i=>![4,9,14].includes(i))
const fid=id=>me(id)?.source.id
const indexOfF=id=>game.roster.findIndex(f=>f.id===id)
function office(){return game}
function asFighter(p){return p.source}
const stage=()=>Q.event(game).kind
const sideWeek=()=>['duel','trio'].includes(stage())
const agenda=()=>game.objectives?.items||[]
const earned=()=>game.ledger.entries
const target=()=>Q.teamSize(game)
const numClub=id=>game.competition.clubs.findIndex(c=>c.id===id)
const shortName=name=>name?.replace(/^Phủ /,'')
const previewHud=new URLSearchParams(location.search).get('demo')==='combat'
let previewSave=null
const prefSlot='gs.main2.display.v1'
let savedRaw=null
function readSave(){
 if(previewHud)return previewSave
 const loaded=Q.load(localStorage)
 if(loaded.error)throw Error(loaded.error)
 const g=loaded.state
 if(!g)return null
 return campaignDisplay(g)
}
function campaignDisplay(g){
 let prefs={}
 try{prefs=JSON.parse(localStorage.getItem(prefSlot))||{}}catch{}
 return {game:g,settings:{motion:prefs.motion!==false,crest:prefs.crest||g.crest||BQCrest.APPROVED[0].id},run:prefs.run||String(g.seed??g.rngState),rev:g.revision}
}
const cardQueue=()=>game.roster.flatMap((f,id)=>Object.entries(f.choices).filter(([,c])=>c.selected===null).map(([l,c])=>({...c,id,level:+l})))
function project(){
 document.documentElement.classList.toggle('vd-open',vanDuOpen(game))
 const g=game,z=g.series,own=Q.lineup(g),team=Array(9).fill(null),orders={}
 const roster=g.roster.map((f,id)=>{
  const p=adapt(f,id)
  p.inj=f.injury;p.wage=Q.wage(g,f);p.legacy=f.inherited&&Q.cardName(f.inherited)
  p.retiring=f.retirement?.finalSeason===g.season
  p.card=Object.values(f.choices).filter(c=>c.selected!=null).map(c=>cardText(c.options[c.selected])).join(' · ')
  const tactic=g.tactics?.personal?.[f.id]
  if(tactic)orders[id]=labels[tactic.behavior]
  return p
 })
 Q.lineCells(g,own).forEach(([r,c],i)=>team[c*3+2-r]=indexOfF(own[i].id))
 const rookie=!!g.onboarding.rookies.length&&!g.onboarding.rookieBought&&!g.progress.firstMatch
 stockList=(rookie?g.onboarding.rookies:g.market).map((o,i)=>{
  const quote=rookie?Q.rookieQuote(g,o.id):Q.quote(g,o)
  return {...adapt(o.f,100+i),quote,fee:rookie?Q.value(g,o.f):quote.purchaseCost}
 })
 clubs.splice(0,clubs.length,...g.competition.clubs.map(c=>shortName(c.name)))
 let upcoming=z
 if(!z&&['league','cup'].includes(stage())&&!rookie&&!inTraining()){
  // Preview the engine's seeded opponent without advancing the saved RNG.
  try{
   const preview=own.length<target()&&!Q.canForfeit(g)?Q.command(g,{type:'auto'}):g
   upcoming=Q.command(preview,{type:Q.canForfeit(g)?'forfeit':'series',confirmed:true}).series}catch{}
 }
 const pair=g.competition.rounds[leagueWeeks.indexOf(g.week)]?.find(pair=>pair.includes('player'))
 const opp=numClub(upcoming?.opponentClubId||pair?.find(i=>i!=='player'))
 enemy.splice(0,enemy.length,...(upcoming?.opponent||(opp>0?Q.aiLine(g.competition.clubs[opp],target(),g):[])||[]).map((f,i)=>adapt(f,200+i)))
 for(const group of [roster,stockList,enemy])for(const p of group)p.power=measuredPower([p]).value
 const current=measuredPower(own.map(f=>roster[indexOfF(f.id)]))
 for(const item of current.members)roster[indexOfF(item.id)].power=item.value
 const rounds=(z?.results||[]).map((r,i)=>{
  const stats=r.units.filter(u=>u.side===0).map(u=>({...u,id:indexOfF(u.fighterId)}))
  return {n:i+1,stats,team:stats.map(u=>u.id),win:r.outcome==='win'}
 })
 const choice=cardQueue()[0]
 const news=earned().slice().reverse().map(t=>t.label+(t.value?' · '+signed(t.value)+' bạc':''))
 if(Q.scoutAlerts(g).length)news.unshift('Thám Báo · '+Q.scoutAlerts(g).length+' nhân tài trong Chợ')
 if(g.aiMarket.offers.length)news.unshift(g.aiMarket.offers.length+' đề nghị hỏi mua tại Chợ')
 if(g.phase==='season')news.unshift(...(g.aiMarket.news||[]))
 if(g.week===10&&g.phase==='season')news.unshift(GSChoGo.BAO)
 if(choice)news.unshift(roster[choice.id].name+' có thẻ mới · Cấp '+choice.level)
 s={...settings,arenaPreview:upcoming?.pending,arenaOpponent:opp,season:g.season,week:g.week,run,rev,team,orders,leader:team.find(i=>i!=null),roster,
  tactic:Math.max(0,Q.TACTIC_PLANS.indexOf(g.tactics?.plan)),scout:g.facilities.tb,rookie,choice,rounds,opp,cup:stage()==='cup',
  phase:z?.settled||g.side?.receipt?'after':'prep',news:news.length?news:['Tuần '+g.week+' · '+competition()],
  receipt:z?.receipt?{...z.receipt,mvp:z.results.map(r=>indexOfF(r.mvpFighterId)),gains:Object.fromEntries(z.receipt.xp.map(t=>[indexOfF(t.id),t.value]))}:null}
}
function restore(v){
 if(!previewHud&&!GSCloud.active)savedRaw=localStorage.getItem(slot)
 game=Q.validate(Q.ensure(v.game));run=v.run;rev=v.rev;settings=v.settings
 grantStarters(true) // công nhận mốc có bằng chứng trong save hợp lệ vừa nạp
 project();clearEdit()
 if(!previewHud)resumeCandidate=true
}
// The opening menu also previews a save. Only render of the restored campaign counts.
let resumeCandidate=false
function saveGame(next,prefs=settings,newRun=false,journal=false){
 const id=newRun?crypto.randomUUID():run
 Q.validate(next)
 if(GSCloud.active)GSCloud.save(next,newRun,journal)
 else if(previewHud)previewSave={game:next,settings:prefs,run:id,rev:next.revision}
 else{
  if(localStorage.getItem(slot)!==savedRaw)throw Error('Bản lưu đã đổi ở tab khác. Tải lại để tiếp tục.')
  if(newRun)next=Q.replaceSave(localStorage,savedRaw,next,'bq_save_60_before_founding')
  else if(next!==game){
   // Compare with the actual last read. Display projections can initialize optional fields.
   const baseline=JSON.parse(savedRaw)
   if(!baseline||baseline.revision!==game.revision)throw Error('Bản lưu đã đổi. Tải lại trước khi tiếp tục.')
   next=Q.persist(localStorage,baseline,next)
  }
  savedRaw=localStorage.getItem(slot)
  try{localStorage.setItem(prefSlot,JSON.stringify({...prefs,run:id}))}catch{toast('Không lưu được tùy chọn hiển thị.')}
 }
 game=next;settings=prefs;run=id;rev=next.revision
 if(newRun){resumeCandidate=false;window.GSInsights?.found(next)}
}
function reduce(g,a){
 return GSCloud.trace(g,Q.command(g,{...a,expectedRevision:g.revision,id:a.type==='result'?'result:'+a.result.gameId:'campaign:'+g.revision}),a)
}
function dispatch(actions,to=view,msg='',allowDraft=false){
 const beforeAction=game
 if(dirty()&&!allowDraft){toastInBook('Áp dụng hoặc hủy nháp đội hình trước.');return false}
 try{
  const audit=[]
  const step=(g,a)=>{const n=reduce(g,a);audit.push([g,n,a]);return n}
  let next=[].concat(actions).reduce(step,game)
  const o=next.onboarding
  if(o.enabled&&o.stage==='season'){
   if(o.step==='roster5'&&next.roster.length>=Q.teamSize(next))next=step(next,{type:'tutorial-step',step:'firstMatch'})
   if(o.step==='firstMatch'&&next.progress.firstMatch&&(!next.series||next.series.settled))next=step(next,{type:'tutorial-step',step:'levelUp'}) // hai bước sau do người chơi tự bấm qua trong bảng Hướng dẫn
  }
  const previous=game
  next=GSApprovedHome.record(game,next,[].concat(actions)[0],Q)
  saveGame(next,settings,false,true)
  if(!previewHud)for(const args of audit)window.GSInsights?.commit(...args)
  // Count only committed results. Exclude practice, demo and duplicate commands.
  if(!previewHud && next.revision>previous.revision && !['preseason','chest'].includes(previous.onboarding?.stage)){
   for(const a of [].concat(actions)){
    if(a.result?.gameId && (a.type==='result'||(a.type==='van-du'&&a.op==='tran-result')||(a.type==='chieu-hien'&&a.op==='result'))){
     window.gsProgress?.(5,JSON.stringify([run,a.type,a.result.gameId,a.result.token]))
    }
   }
  }
  if(previous.phase==='off'&&next.phase==='season'&&!vanDuOpen(previous)&&vanDuOpen(next))announceVanDu=true
  const gain=next.quest?.chest&&!previous.quest?.chest?0:Q.questGain(previous,next)
  if(gain)msg='Xong nhiệm vụ · +'+money(gain)+(Q.questStep(previous)==='plan'?' · Có thể đổi lại chiến thuật bất cứ lúc nào':'')
  rememberRecovery(previous,next)
  grantStarters() // chỉ sau khi lưu thành công
 }catch(e){window.GSInsights?.blocked(game,[].concat(actions)[0],e.message);toastInBook(e.message);return false}
 project();clearEdit();view=to;render()
 GSFeedback.settled([].concat(actions)[0],beforeAction)
 if(msg)toast(msg)
 return true
}
function order(a,label){return dispatch(a,view,label)}
function updatePrefs(changes){saveGame(game,{...settings,...changes});project();closeModal();render()}
function crests(){
 pop('Huy hiệu '+attr(game.name),'<div class="crests">'+BQCrest.APPROVED.map(c=>b(BQCrest.svg(c.id,'seal')+'<span>'+c.name+'</span>',"chooseCrest('"+c.id+"')",settings.crest===c.id?'picked':'')).join('')+'</div>',closeButton(),'wide')
}
function chooseCrest(crest){try{updatePrefs({crest})}catch(e){toastInBook(e.message)}}

function travelStats(f,people){
 const stats=Q.resolved(f,people)
 if(game?.roster.includes(f))return Q.VD.apply(game,f,stats)
 if(game&&enemy.some(p=>p.source===f)&&['league','cup','duel','trio'].includes(game.series?.kind||stage())){
  const sent=game.series?.pending?.teams[1].find(u=>u.fighterId===f.id)
  if(sent)return {...sent.resolvedStats}
  return Q.VD.apply(game,f,stats,null,Q.VD.aiBonus(game))
 }
 return stats
}
const vanDuOpen=g=>Math.min(g.tier,g.progress?.bestTier??g.tier)<=3
let announceVanDu=false
function vanDuWelcome(){
 announceVanDu=false
 pop('Đã mở khóa Vân Du','<div class="vd-welcome"><img src="van-du/a/lua.webp" alt=""><svg viewBox="0 0 1536 1024" aria-hidden="true"><path d="M631 605 C739 564 800 420 987 379" fill="none" stroke="#a23122" stroke-width="10" stroke-dasharray="2 22" stroke-linecap="round"/><circle cx="987" cy="379" r="17" fill="#a23122" stroke="#ffedaf" stroke-width="6"/></svg></div>'+note('Phủ đã lên Giải Huyện. Chọn một đấu sĩ dự bị để lên đường tìm kỳ nhân và bảo vật.'),act('Để sau','dismiss()')+primary('Vào Vân Du',"go('travel')"))
}
window.GSVanDu={
 get canDepart(){return vanDuOpen(game)},
 fight(){if(Q.VD.pending(game)?.battle&&!waiting)startRound(false)},
 get state(){return game},error:'',
 send(action){
  if(!this.canDepart&&['send','followKhe'].includes(action.op)){this.error='Vân Du mở khóa ở Giải Huyện';return false}
  if(action.expectedRevision!==game.revision||!document.getElementById('vd-screen'))return false
  try{
   const before=game,next=GSApprovedHome.record(before,reduce(before,action),action,Q)
   saveGame(next,settings,false,true);window.GSInsights?.commit(before,next,action);rememberRecovery(before,next);project();
   const coins=root.querySelector(".coins b");if(coins)coins.textContent=money(silver())
   return true
  }catch(e){this.error=e.message;return false}
 },
 go(route){
  if(Q.VD.pending(game))return
  go(({phu:'home',doi:'squad',cho:'market',giai:'league',co:'facility',tham:'scouts'})[route]||'home')
 },
 cards(id){this.go('doi');cards(indexOfF(id))},
 settings(){gameOptions()}
}
function travelLocked(){
 // Chưa lên Giải Huyện, chỉ giới thiệu Bùi Khê. Chuyến đang dở trong save cũ vẫn mở màn thật.
 layout(`<section class="vd-lock">
  <figure class="vd-lock-art"><div class="vd-lock-heroes"><small>Kỳ nhân Vân Du · 1/4</small><ul class="vd-lock-faces"><li class="on"><img src="portraits/128/bui-khe.webp" alt="Bùi Khê"></li><li class="unknown" data-tip="Chưa gặp"><span>?</span></li><li class="unknown" data-tip="Chưa gặp"><span>?</span></li><li class="unknown" data-tip="Chưa gặp"><span>?</span></li></ul></div><img src="portraits/512/bui-khe.webp" alt="Bùi Khê"></figure>
  <div class="vd-lock-text">
   <header class="vd-lock-head">
    <span class="vd-lock-badge"><img src="gs-lock.webp" alt="">Vân Du</span>
    <h2>Bùi Khê</h2>
    <p class="vd-lock-sub"><img src="gs-class-songkiem.webp" alt="">Song Kiếm · hậu duệ nữ tướng Bùi Thị Xuân</p>

   </header>
   <div class="vd-lock-body">
    <div class="vd-lock-show"></div>
    <div class="vd-lock-lore">
     <h3>Bối cảnh</h3>
     <p>Cô mặc áo con trai đến trường làng, học chữ để đọc bài vị nhà mình. Đêm lên Núi Tản tập kiếm, chân buộc túi cát.</p>
     <p>Trên đường Vân Du, cô chắn hổ giữa đèo, khiến đàn voi quỳ, mở kho thóc năm đói và giành dùi trống trên lũy.</p>
     <dl><div><dt>Thiên phú</dt><dd>Voi Không Lùi</dd></div><div><dt>Bảo vật</dt><dd>Khăn Đỏ</dd></div><div><dt>Truyện</dt><dd>7 hồi · mời về phủ</dd></div></dl>
    </div>
   </div>
   <div class="vd-lock-note">Vân Du mở khóa ở Giải Huyện ${game.receipts['tieu-an:gift']?b('Sổ truyện','tieuAnBook()','red'):''}</div>
  </div>
 </section>`,'','','travel-locked')
 root.insertAdjacentHTML('beforeend',GSKho.nut())
 const show=root.querySelector('.vd-lock-show')
 show.innerHTML=GSKheShow.html();GSKheShow.mount(show)
}
function travelScreen(){
 if(!GSVanDu.canDepart&&!Q.VD.pending(game)&&!game.vd.guests.length)return travelLocked()
 // Dùng đúng hàng và lề của Phủ làm mốc cho bản đồ trong iframe.
 layout('', '', '<button class="red" disabled>Lên đường</button>', 'travel')
 const frame=document.createElement('iframe')
 frame.id='vd-screen'
 frame.title='Vân Du'
 frame.src='van-du/index.html'
 frame.onload=()=>{if(frame.isConnected)frame.contentWindow.focus()}
 root.append(frame)
}
let quocTuyenNoticeRun
function render(){
 if(resumeCandidate&&game&&!previewHud&&window.GSInsights){
  resumeCandidate=false;window.GSInsights.resume(game,GSCloud.active,run)
 }
 GSChieuHien.hide()
 closeModal();hideHint()
 closeTieuAn()
 closePhuChu()
 const story=tieuAnDue()
 if(story)return playTieuAn(story)
 if(typeof preloadArenaSoon==='function')preloadArenaSoon()
 if(game.phase==='off'){
  if(chestLive||game.summary.chest===false)return seasonChestScreen()
  if(game.tier===2&&game.summary.nextTier===1&&game.progress.bestTier!==1&&quocTuyenNoticeRun!==run){
   quocTuyenNoticeRun=run
   const letter=`<article>
    <div class="qt-kicker">Giang Sơn · Early Access</div>
    <h2 aria-hidden="true">Đã đạt Quốc tuyển</h2>
    <p>Từ sân đình làng đến ngày khoác áo Đại Việt, cảm ơn anh em đã đưa Võ Phủ đi xa đến thế!</p>
    <p><strong>Nội dung Early Access dừng ở Quốc tuyển.</strong> Bản đầy đủ sẽ mở toàn bộ nội dung, gồm cả hành trình sang Đại Minh dự giải Bát Quốc.</p>
    <p>Mình sẽ bán bản đầy đủ của Giang Sơn. Tiền bán game sẽ giúp mình mua token AI để tiếp tục phát triển và hoàn thiện game.</p>
    <p>Trong lúc chờ, mời anh em chơi tiếp các mùa <strong>5v5 ở Quốc tuyển</strong> với đội hình hiện tại.</p>
    ${primary('Chơi tiếp 5v5','dismiss()')}
   </article>`
   return pop('Đã đạt Quốc tuyển',letter,'','qt-letter',()=>{closeModal();seasonEnd()})
  }
  return seasonEnd()
 }
 if(inTraining())return trainingHome()
 if(chestLive)return chestScreen() // cảnh mở rương lập phủ còn đang diễn (founding.js)
 if(Q.VD.pending(game))view='travel'
 if(view==='travel')return travelScreen()
 if(Q.sideOpen(game)){view='league';leagueTab=2}
 ;({home,squad,market,league,facility,scouts})[view]()
 attachGuide()
 if(view==='home')mountPhuChu()
 if(announceVanDu&&view==='home'&&vanDuOpen(game))vanDuWelcome()
}
// Nhiều tin quá thì chỉ báo số lượng, chi tiết nằm ở Thám Báo.
function marketToast(answers,news){
 if(answers.length+news.length<3)return [...answers,...news].join(' · ')||'Đã sang tuần '+s.week
 return 'Thám Báo · '+[answers.length&&answers.length+' trả lời mua bán',news.length&&news.length+' tin chợ'].filter(Boolean).join(', ')
}
function saves(){if(GSCloud.active)return GSCloud.manage();if(previewHud)return pop('Trận thử V6B',note('Tiến độ chỉ giữ đến khi tải lại trang. Bản lưu mùa giải của bạn được giữ riêng.'),act('Chơi lại','location.reload()')+primary('Về mùa giải',"location.href='/'"));pop('Bản lưu mùa giải',row('Phủ '+attr(game.name),'Mùa '+s.season+' · Tuần '+s.week)+row('Lần lưu',rev)+note('Tự lưu trên máy sau mỗi giao dịch và từng ván.')+act('Xuất bản lưu','exportCampaign()')+act('Nhập bản lưu','chooseCampaign()')+act('Lập phủ mới','restartMenu()'),act('Quay lại cài đặt','gameOptions()'),'',gameOptions)}
function review(){gameOptions()}
function recruit(id){
 const p=stock().find(p=>p.id===id)
 if(p)dispatch({type:s.rookie?'rookie-buy':'buy',offerId:p.quote.offerId},'squad','Đã ký với '+p.name)
}
function runRefresh(ticket){clearFilters();order({type:'market-refresh',ticket,expectedPrice:ticket?undefined:refreshFee()},ticket?'Đã dùng '+GSKho.ten(ticket):'Chợ đã làm mới')}
function removable(p){return !!p&&!p.source.travelId&&!dirty()&&!game.series?.pending&&(!game.series||game.series.settled)&&game.roster.length>target()}
function sellOwn(id,expectedPrice){dispatch({type:'sell',fid:fid(id),expectedPrice},'squad','Đã nhượng đấu sĩ')}
function saleBoard(){
 const items=game.roster.map((f,i)=>{
  const {listing,reason}=Q.listingInfo(game,f)
  const status=listing?'<b>Đang đăng bán</b><br>'+money(listing.price):reason?attr(reason):money(Q.value(game,f))
  return {listed:!!listing,html:b(transferCard(f)+'<div>'+status+'</div>',listing||!reason?'editListing('+i+')':'','tradeRow')}
 })
 const body=note('Chọn đấu sĩ để đặt giá tối thiểu. Tối đa 3 phủ cùng hỏi mua. Bạn quyết định có bán hay không.')+
  items.sort((a,b)=>b.listed-a.listed).map(item=>item.html).join('')
 pop('Đăng bán đấu sĩ',body,act('Đề nghị hỏi mua','offers()')+closeButton(),'wide',offers)
}
function editListing(i){
 const f=game.roster[i],{min,max,start,until,reason,listing}=Q.listingInfo(game,f)
 const initial=Math.min(max,Math.max(min,listing?.price??Q.value(game,f)))
 const period=(a,b)=>'<span>Tuần</span> '+a+(a===b?'':' – '+b)
 const form=reason?note(attr(reason)):
  row('Nhận giá từ các phủ',period(start,until))+
  '<label class="priceControl"><b>Giá tối thiểu trước phí</b>'+
  '<input id="saleAmount" type="number" inputmode="numeric" required min="'+min+'" max="'+max+'" value="'+initial+'" style="text-align:center;font:inherit;width:12em;padding:.3em">'+
  '<input id="saleRange" type="range" min="'+min+'" max="'+max+'" value="'+initial+'" aria-label="Giá tối thiểu trước phí">'+
  '<span><span>'+money(min)+'</span> – <span>'+money(max)+'</span></span></label>'+
  '<div id="listPreview"></div>'+note('Tính theo tuần nhận giá đầu tiên. Giá mới chỉ áp dụng cho lời mời mới.')
 pop('Đăng bán đấu sĩ',transferCard(f)+row('Thị giá',money(Q.value(game,f)))+
  (listing?row('Đang đăng bán','<span>'+money(listing.price)+'</span> · '+period(listing.start,listing.until)):'')+form,
  act('Quay lại','saleBoard()')+(listing?act('Gỡ tin','saveListing('+i+',true)'):'')+
  (reason?'':primary(listing?'Cập nhật giá':'Đăng bán','saveListing('+i+',false)')),'',saleBoard)
 if(reason)return
 const amount=$('#saleAmount'),range=$('#saleRange')
 const preview=()=>{
  if(!amount.validity.valid){$('#listPreview').innerHTML='';return}
  range.value=amount.value
  const balance=Q.listingBalance(game,f,amount.valueAsNumber,start)
  $('#listPreview').innerHTML=row('Thực nhận dự kiến',money(balance.net))+transferSummary(balance)
 }
 amount.oninput=preview
 range.oninput=()=>{amount.value=range.value;preview()}
 preview()
}
function saveListing(i,remove){
 const f=game.roster[i],amount=$('#saleAmount')
 if(!remove&&!amount.reportValidity())return
 const a=remove?{type:'sale-unlist',fid:f.id}:{type:'sale-list',fid:f.id,price:amount.valueAsNumber}
 if(dispatch(a,'market',remove?'Đã gỡ tin':'Đã đăng bán'))saleBoard()
}
function offerHouse(o){
 const tier=['','Quốc tuyển','Trấn','Huyện'][o.upperTier]
 return attr(o.clubName)+(tier?' · <span>'+tier+'</span>':'')
}
function offers(){
 const groups=new Map()
 game.aiMarket.offers.forEach((o,i)=>{
  if(!groups.has(o.fighterId))groups.set(o.fighterId,[])
  groups.get(o.fighterId).push({o,i,gross:Q.aiGross(game,o),net:Q.aiOfferPrice(game,o)})
 })
 const cards=[...groups].sort((a,b)=>b[1].length-a[1].length).map(([id,bids])=>{
  const f=game.roster.find(g=>g.id===id)
  const rows=bids.sort((a,b)=>b.gross-a.gross).map(({o,i,gross,net})=>
   '<div class="line rule" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto"><div><b>'+offerHouse(o)+(o.raisedBy?' ↑':'')+'</b>'+
   '<div>'+money(gross)+'</div></div>'+act('Từ chối','deal('+i+',false)')+
   green(gross===net?'Xem giao dịch':'Thực nhận '+money(net),'deal('+i+',true)')+'</div>').join('')
  return panel(transferCard(f)+row('Thị giá '+money(Q.value(game,f)),'Hạn trả lời · Tuần '+bids[0].o.expiresWeek)+rows,'buyerOffers')
 })
 const sale=game.phase==='season'?green('<span>Đăng bán đấu sĩ</span>'+(game.aiMarket.listings?.length?' ('+game.aiMarket.listings.length+')':''),'saleBoard()'):''
 const history=game.transferReceipts.some(r=>r.direction==='out'&&r.balance)?act('Đã bán','soldHistory()'):''
 pop('Đề nghị hỏi mua',cards.join('')||note('Chưa có phủ hỏi mua.'),history+sale+closeButton())
}
function soldHistory(){
 const sales=game.transferReceipts.filter(r=>r.direction==='out'&&r.balance).reverse()
 pop('Đã bán',sales.map(r=>panel(
  row(attr(r.fighterName),'<span>Mùa '+r.season+'</span> · <span>Tuần '+r.week+'</span>')+
  row('Giá bán',money(r.gross))+(r.fee?row('Phí bán sớm',money(r.fee)):'')+
  row('Thực nhận',money(r.price))+transferSummary(r.balance)
 )).join(''),act('Quay lại','offers()')+closeButton())
}
function deal(i,accept){
 const o=game.aiMarket.offers[i],f=game.roster.find(g=>g.id===o.fighterId)
 const gross=Q.aiGross(game,o),net=Q.aiOfferPrice(game,o)
 const action={type:'ai-offer',offerId:o.id,expectedPrice:net,accept}
 ask((accept?'Nhượng ':'Từ chối đề nghị mua ')+attr(f.name)+'?',transferCard(f)+
  row(offerHouse(o),money(gross))+note(priceAdvice(f,gross))+
  (gross>net?row('Phí bán sớm',money(gross-net))+row('Thực nhận',money(net)):'')+
  (accept?transferSummary(Q.transferBalance(game,f,net))+row('Bạc sau bán',money(silver()+net))+row('Lương sau bán',money(wage()-Q.wage(game,f))):''),
  accept?'Nhận bạc':'Từ chối',"dispatch("+JSON.stringify(action)+",'market')",offers)
}
function lesson(id){
 try{
  const g=game.teaching[fid(id)]?.season===s.season?game:reduce(game,{type:'teach-preview',teacherId:fid(id)})
  if(g!==game){saveGame(g);project()}
  const options=g.teaching[fid(id)].options
  pop('Truyền nghề · '+me(id).name,note('Truyền '+Math.round(Q.transferRate(me(id).source)*100)+'% XP tích lũy. Người thầy sẽ rời phủ.')+'<select id="student">'+s.roster.filter(p=>!p.source.travelId&&p.id!==id).map(p=>'<option value="'+p.id+'">'+p.name+(p.legacy?' · Thay di sản':'')+'</option>').join('')+'</select>'+options.map((c,i)=>act(Q.cardName(c),'confirmLesson('+id+','+i+')')).join(''),cancel())
 }catch(e){toastInBook(e.message)}
}
function teachNow(id,index,who){
 const teacherId=fid(id)
 dispatch([{type:'teach-preview',teacherId},{type:'teach',teacherId,recipientId:fid(who),index,confirmed:true,replaceConfirmed:true}],'squad','Đã truyền nghề')
}
function meditate(){
 const bench=s.roster.filter(p=>!p.source.travelId&&!s.team.includes(p.id))
 const locked=game.series&&!game.series.settled
 const slots=game.academy.map((id,i)=>'<div class="pair seatLine">'+(id?portrait(me(indexOfF(id))):'<span class="emptySeat">+</span>')+' Ô '+(i+1)+'<select aria-label="Ô '+(i+1)+'" '+(locked?'disabled':'')+' onchange="assignSeat('+i+',this.value)"><option value="">Để trống</option>'+bench.map(p=>{
  const key=fid(p.id)
  return '<option value="'+key+'" '+(key===id?'selected':game.academy.includes(key)||p.inj?'disabled':'')+'>'+attr(p.name)+' · '+(p.inj?'Dưỡng thương':p.type)+'</option>'
 }).join('')+'</select>'+b('Tự động',locked?'':'autoSeat('+i+','+!game.academyAuto[i]+')','seatAuto'+(game.academyAuto[i]?' picked':''),'Tự động xếp người dự bị vào chỗ trống','aria-pressed="'+game.academyAuto[i]+'"')+'</div>').join('')
 return '<div class="pair seatHeading">'+h('Tĩnh Thất')+'<strong>'+fmt(Q.facilityEffects(game).meditationShare*100)+'% XP</strong></div>'+slots+(locked?note('Hoàn tất trận để thay người.'):bench.length?'':note('Chưa có dự bị.'))
}
function chooseSeatAgain(){root.querySelector('.estateDetails').innerHTML=estateDetails(game)}
function assignSeat(slot,key){
 if(!dispatch({type:'tinh-that',slot,fid:key||null},view))chooseSeatAgain()
}
function autoSeat(slot,on){dispatch({type:'tinh-that-auto',slot,on},view)}

function autoDraft(){
 if(!draft)return
 try{
  const preview=reduce(game,{type:'auto'}),own=Q.lineup(preview)
  draft.team=Array(9).fill(null)
  Q.lineCells(preview,own).forEach(([r,c],i)=>draft.team[c*3+2-r]=indexOfF(own[i].id))
  selected=present(draft.team)[0];draft.leader=selected;moving=null
  squad();toast('Đã xếp vào nháp · Áp dụng để chốt')
 }catch(e){toast(e.message)}
}
function applyTeam(to='home'){
 if(!canApplyTeam())return toast('Chưa thể áp dụng đội hình này.')
 const ids=present(draft.team).map(fid)
 const cmds=[{type:'lineup',ids,allowPartial:true}]
 draft.team.forEach((id,i)=>{if(id!=null)cmds.push({type:'place',fid:fid(id),row:2-i%3,col:Math.floor(i/3)})})
 cmds.push({type:'team-plan',plan:Q.TACTIC_PLANS[draft.tactic]})
 for(const [id,value] of Object.entries(draft.personal||{}))cmds.push({type:'personal-tactic',fid:fid(+id),value})
 if(game.quest)cmds.push({type:'quest-check',before:Q.questLine(game)})
 const message=ids.length<target()?'Đã lưu đội hình '+ids.length+'/'+target()+' · Cần đủ người để xuất trận':'Đã chốt đội hình'
 const recruitNext=to==='market'&&s.rookie
 if(!dispatch(cmds,recruitNext?'squad':to,message,true))return
 if(orderStep===3)finishOrderLesson()
 if(recruitNext)rookies()
}
function strategy(open=true,teach=false){
 if(open){beginOrderLesson(teach);planDraft=copy(draft||changes())}
 const a=planDraft,ids=present(a.team)
 if(!ids.length)return toast('Chọn người vào đội trước.')
 const id=ids.includes(selected)?selected:ids[0],f=asFighter(me(id))
 a.personal??={}
 const t=a.personal[id]||game.tactics?.personal?.[f.id]||{behavior:'team'}
 const opts=(list,key,names)=>list.map(n=>'<option value="'+n+'" '+(key===n?'selected':'')+'>'+names[n]+'</option>').join('')
 const personal=Q.allowedBehaviors(f.key).map(n=>{
  const ok=Q.behaviorOpen(f,n)
  return b(stamp(({team:'squad',hold:'shield',guard:'heal',pursue:'flag',kite:'scheme',flank:'merit',custom:'manual'})[n])+labels[n]+(ok?'':' · Cấp '+Q.behaviorLevel(n)),ok?"changeOrder("+id+",'"+n+"')":'',t.behavior===n?'picked':'',orderIntent[n])
 }).join('')
 const custom=t.behavior==='custom'?'<div class="line">Đánh <select onchange="planDraft.personal['+id+'].attack=this.value;strategy(false)">'+opts(['role','nearest','finish','backline','guard'],t.attack,{role:'Theo vai',nearest:'Gần nhất',finish:'Kết liễu',backline:'Tuyến sau',guard:'Hộ vệ'})+'</select> Di chuyển <select onchange="planDraft.personal['+id+'].move=this.value;strategy(false)">'+opts(['role',...Q.allowedBehaviors(f.key).filter(v=>!['team','custom'].includes(v))],t.move,{...labels,role:'Theo vai'})+'</select></div>':''
 const guard=t.behavior==='guard'?'<label>Hộ vệ <select onchange="planDraft.personal['+id+'].guardId=this.value;strategy(false)"><option value="">Tự chọn</option>'+ids.filter(n=>n!==id).map(n=>'<option value="'+fid(n)+'" '+(t.guardId===fid(n)?'selected':'')+'>'+me(n).name+'</option>').join('')+'</select></label>':''
 showPlan(a,id,t,personal,guard,custom)
 if(t.behavior==='custom'||t.behavior==='guard')a.personal[id]??=copy(t)
}
function changeOrder(id,behavior){
 if(orderStep)orderStep=3
 planDraft.personal[id]=behavior==='custom'?{behavior,attack:'role',move:'role'}:{behavior}
 planDraft.orders[id]=labels[behavior];strategy(false)
}
function gameCost(){return Q.D.config.approved.choiceReroll.silverCost}
function pickCard(index,id){
 const c=cardQueue().find(x=>id==null||x.id===id)
 if(!c)return
 if(dispatch({type:index<0?'reroll':'choice',index,level:c.level,fid:fid(c.id)},view,index<0?'':'Đã nhận thẻ')&&pending())cards(c.id)
}
function extendCareer(id){
 ask('Giữ thêm một mùa?',row(me(id).name,money(4*me(id).wage)),'Gia hạn',"dispatch({type:'extend',fid:fid("+id+")},view,'Đã gia hạn')")
}
function careerButtons(p){
 const can=removable(p),f=asFighter(p),wait=Q.saleWait(game,f),hold=f.retirement&&!f.retirement.extended
 const heir=game.roster.find(x=>x.id===f.retirement?.successorId)
 const nominate=p.retiring&&game.phase==='season'?act(heir?'Kế tục · '+attr(heir.name):'Chọn người kế tục',dirty()||game.series&&!game.series.settled?'':'GSRetirement.nominate('+p.id+')'):''
 return '<div class="line nh-tools">'+nominate+(game.retired.length?act('Sổ danh dự','GSRetirement.album()'):'')+'</div>'+(f.foundingVeteran?note('Công thần đời Phủ chủ trước'+(f.retirement?' · Giải nghệ cuối mùa '+f.retirement.finalSeason:'')):'')+honors(f)+row('Sự nghiệp · Hạ đối thủ',f.careerKills||0)+row('Số ván trong mùa / cả sự nghiệp',(f.seasonApps||0)+' / '+f.apps)+
 (hold?act('Gia hạn · '+money(4*p.wage),'extendCareer('+p.id+')'):'')+
 '<div class="line careerOps">'+act(ink('transfer')+(wait?' '+Q.saleWaitText(game,f):' Bán nhanh'),can&&!wait&&game.progress.firstMatch?'sale('+p.id+')':'')+act(ink('inheritance')+(Q.canTeach(game,f)?' Truyền nghề':' Truyền nghề · '+Q.serviceYears(game,f)+ '/' +Q.marketRules.serviceSeasons+' mùa'),can&&Q.canTeach(game,f)?'lesson('+p.id+')':'')+'</div>'+
 note(!can?(dirty()?'Cần xử lý nháp đội hình.':game.roster.length<=target()?'Cần giữ ít nhất '+target()+' đấu sĩ.':'Hoàn tất trận trước khi chuyển người.'):Q.canTeach(game,f)?'Truyền nghề sẽ khiến người thầy rời phủ.':'Cần đủ '+Q.marketRules.serviceSeasons+' mùa trọn tại phủ để truyền nghề và để lại XP.')
}
function missionCount(){return agenda().filter(i=>i.paid).length}
function missions(){pop('Nhiệm vụ mùa '+s.season,agenda().map(o=>row(stamp(o.paid?'medal':'edict')+' '+o.title+' · '+o.progress+'/'+o.target+(o.paid?'':'<br><small>'+Q.VD.missionGifts(game,o).map(GSKho.ten).join(' + ')+'</small>'),(o.paid?'Đã nhận ':'+')+money(o.reward))).join('')||note('Chưa có nhiệm vụ.'))}
function news(){pop('Tin trong phủ',s.news.map(note).join('')+act('Lịch sử thi đấu','historyBook()'))}
function tasks(){pop('Việc cần làm',(!ready()?green(nextAction(),'work()'):'')+(pending()?green('Chọn thẻ · '+cardQueue().length,'cards()'):'')+(game.aiMarket.offers.length?act('Đề nghị hỏi mua','offers()'):'')+act('Nhiệm vụ','missions()')+progress())}
function historyBook(){pop('Lịch sử',game.history.slice(0,40).map(x=>row(x.result==='Truyền nghề'?x.reason:x.kind==='chieu-hien'?'Đại Hội Chiêu Hiền':x.kind==='league'?'Vòng tròn':x.kind==='cup'?'Cúp Quốc gia':x.id.startsWith('side:')?'Giải Lôi Đài':'Lôi Đài',x.result+' '+(x.wins||[]).join(' – '))).join('')||note('Chưa có trận.'),act('Sổ danh dự','GSRetirement.album()')+closeButton())}
function budget(){
 const host=root.querySelector('.manorSide')
 if(!host){go('home');if(!root.querySelector('.manorSide'))return}
 const side=root.querySelector('.manorSide')
 side.innerHTML=panel(h('Ngân khố · Tuần '+s.week)+row('Đầu tuần',money(game.ledger.opening))+'<div class="listArea">'+game.ledger.entries.map(e=>row(attr(e.label),amount(e.value))).join('')+'</div>'+row('Hiện có',money(silver()))+row('Lương tuần',money(wage()))+act('Trở lại','render()'))
}
function weekSummary(l){
 const groups=[new Map(),new Map()]
 let income=0,expense=0
 for(const e of l.entries){
  if(!e.value)continue
  const idx=e.value>0?0:1,items=groups[idx]
  items.set(e.label,(items.get(e.label)||0)+e.value)
  if(idx)expense+=e.value
  else income+=e.value
 }
 const column=(i,title,sum)=>{
  const entries=[...groups[i]]
  const lines=entries.length<=5?entries:[...entries.slice(0,4),['Khác · '+(entries.length-4)+' mục',entries.slice(4).reduce((n,x)=>n+x[1],0)]]
  return '<section><div class="pair">'+h(title)+amount(sum)+'</div>'+ (lines.map(([name,value])=>row(attr(name),amount(value))).join('')||note('Không phát sinh'))+'</section>'
 }
 const value=(label,n)=>'<div>'+tag(label)+h((label==='Thay đổi'&&n>0?'+':'')+money(n))+'</div>'
 const balance='<div class="weekBalance">'+value('Đầu tuần',l.opening)+value('Thay đổi',l.closing-l.opening)+value('Cuối tuần',l.closing)+'</div>'
 return balance+'<div class="weekColumns">'+column(0,'Thu',income)+column(1,'Chi',expense)+'</div>'
}
function ledger(end=false,previous=false,details=false){
 if(end&&game.chieuHien&&game.chieuHien.stage!=='done')return GSChieuHien.open()
 let l=previous?game.lastWeek:game.ledger
 if(end){
  try{l=reduce(game,{type:'week'}).lastWeek}catch(e){return toastInBook(e.message)}
  if(s.week===20)GSKhoanhKhac.chuanBiMua()
 }
 if(end&&!details){
  const cards=pending()?note('Còn '+cardQueue().length+' thẻ. Có thể chọn ở tuần tiếp theo.'):''
  return pop('Dự toán tuần '+l.week,weekSummary(l)+cards,act('Chi tiết · '+l.entries.length+' mục','ledger(true,false,true)')+cancel()+primary(s.week===20?'Tổng kết mùa':'Sang tuần '+(s.week+1),'closeWeek()'),'wide weekPreview')
 }
 const lines=l.entries.map(e=>row(attr(e.label),e.value?amount(e.value):'·')).join('')
 pop('Sổ tuần '+l.week+(end?' · Dự toán':''),row('Đầu tuần',money(l.opening))+'<div class="stack listArea">'+lines+'</div>'+row(end||previous?'Cuối tuần':'Hiện có',money(l.closing??silver()))+(end||previous?'':row('Lương toàn đội',money(wage())))+(end&&pending()?note('Còn '+cardQueue().length+' thẻ. Có thể chọn ở tuần tiếp theo.'):''),
 details?act('Về dự toán','ledger(true)'):(game.lastWeek&&!previous&&!end?act('Tuần trước','ledger(false,true)'):'')+cancel(),'wide',details?()=>ledger(true):null)
}
function closeWeek(){return game.week===20&&game.phase==='season'?GSKhoanhKhac.cuon(endWeek):endWeek()} // hết mùa: mây phủ kín rồi mới đổi màn
function endWeek(){
 if(dispatch({type:'week'},'home')){
  if(game.phase==='off')GSKhoanhKhac.mua()
  clearFilters()
  if(game.phase==='season'){
   const update=marketToast(game.aiMarket.answers||[],game.aiMarket.news||[])
   toast(game.youth.offer?update+' · Đấu sĩ đang chờ nhận tại Lò Đào Tạo.':update)
  }
  if(game.week===10&&game.phase==='season'&&!document.querySelector('dialog[open]'))pop('Tin trong phủ',note(GSChoGo.BAO))
 }
}
function calendar(){
 if(game.phase==='off')return pop('Lịch mùa '+s.season,'<div class="stack listArea">'+Array.from({length:20},(_,i)=>{
  const [week,name,...info]=fixtureData(i+1).tip.split(' · ')
  return row(week+' · '+attr(name),attr(info.join(' · ')))
 }).join('')+'</div>',closeButton(),'wide')
 leagueTab=0;go("league")
}
function clubInfo(i){
 const c=game.competition.clubs[i],rank=Q.standings(game).find(x=>x.id===c.id)
 const style=c.id!=='player'&&Q.styleOf?Q.styleOf(c):null
 pop(c.name,(style?row('Sở trường',attr(style.name)):'')+row('Thắng · Hòa · Thua',[rank.won,rank.drawn,rank.lost].join(' · '))+row('Hạng',Q.standings(game).findIndex(v=>v.id===c.id)+1)+row('Điểm',rank.points)+row('Hiệu số / ván thắng',signed(rank.gamesWon-rank.gamesLost)+' / '+rank.gamesWon)+(i===0||canScout()?(i===0?game.roster:c.roster).map(f=>row(tinyFace(f)+f.name,Q.D.units[f.key].displayName+' · Cấp '+Q.level(f))).join(''):note('Cần Thám Báo cấp 4 để xem đấu sĩ.')))
}
function cardText(c){
 if(c.type!=='stat')return c.name+' · Bậc '+c.rank
 return ({hp:'Máu',luc:'Công',armor:'Giáp',attackRate:'Tốc đánh'})[c.stat]+' +'+(c.flat?c.value:fmt(c.value*100)+'%')+' · '+['Thường','Hiếm','Sử thi','Huyền thoại'][c.rarity]
}
function leaders(){rankings()}

function exportCampaign(){downloadSave(JSON.stringify(game,null,2))}
function downloadSave(text){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([text],{type:'application/json'}))
 link.download='bat-quoc60-save.json'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1500)
}
let importPending=null
// Bản lưu không đọc được: giữ nguyên dữ liệu gốc và cho người chơi ba lối ra.
function saveTrouble(e){
 if(GSCloud.active)return GSCloud.start()
 game=undefined;rev=0
 try{savedRaw=localStorage.getItem(slot)}catch{}
 root.className='saveTrouble'
 root.innerHTML=panel(h('Không mở được bản lưu')+note(attr(e.message))+act('Tải bản lưu gốc','exportRaw()')+act('Nhập bản lưu khác','chooseCampaign()')+primary('Lập phủ mới','foundOver()'))
}
function exportRaw(){
 const raw=savedRaw??localStorage.getItem('bq_save_v1')
 if(raw!==null)downloadSave(raw)
}
function foundOver(){ask('Lập phủ mới?',note('Bản lưu cũ được sao lưu trên máy này. Nên tải bản lưu gốc trước.'),'Lập phủ mới','restartMenu()')}
function chooseCampaign(){
 if(GSCloud.active)return
 const expected=savedRaw
 const input=document.createElement('input')
 input.type='file';input.accept='.json,application/json'
 input.onchange=async()=>{
  const file=input.files[0]
  if(!file)return
  try{
   const next=Q.importSave(JSON.parse(await file.text()))
   if(expected!==savedRaw||waiting)throw Error('Tiến độ đã đổi. Hãy chọn lại bản lưu.')
   importPending={expected,next}
   ask('Nhập bản lưu?',(game?row('Phủ hiện tại',attr(game.name)):'')+row('Phủ sẽ nhập',attr(next.name))+row('Mùa '+next.season+' · Tuần '+next.week,money(next.silver))+note('Tiến độ hiện tại sẽ được sao lưu trước khi thay thế.'),'Nhập bản lưu','acceptCampaign()',game?saves:null)
  }catch(e){importFailed(e)}
 }
 input.click()
}
function acceptCampaign(){
 if(GSCloud.active)return
 if(!importPending||waiting)return
 const {expected,next}=importPending
 importPending=null
 try{
  Q.replaceSave(localStorage,expected,next,'bq_save_60_before_import')
  localStorage.removeItem(prefSlot)
  location.replace(location.pathname)
 }catch(e){importFailed(e)}
}
function importFailed(e){pop('Không nhập được bản lưu',note(attr(e.message)),act('Quay lại',game?'saves()':'dismiss()'))}

 // Khi con trỏ vừa rời iframe, chuyển Tab vào cùng bộ xử lý của trận.
 window.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&waiting&&!fastMode&&!modal.open)arenaFrame?.contentWindow?.v6SpeedTab?.(e)
 },true)
