'use strict'
let arenaFrame,waiting=false,fastMode=false,returnFocus
function matchup(compact=false){
 const z=game.series,e=Q.event(game),side=Q.sideInfo(game),receipt=side?game.side?.receipt:z?.receipt
 if(side&&view==='league'&&leagueTab===2&&!game.side?.skipped)return arenaMatch()
 if(view==='home'&&!z&&GSChoGo.hop())return GSChoGo.bang()
 const title=receipt?'Kết quả · '+(z?.kind==='cup'?['Tứ kết','Bán kết','Chung kết'][s.week-18]:e.name):z?.pending?'Ván đang đấu':z?'Nghỉ giữa hai ván':e.name
 const ranks=view==='home'&&e.kind==='league'&&game.week>1?Q.standings(game):[]
 const rankLine=id=>{
  const i=ranks.findIndex(t=>t.id===id)
  return i<0?'':'<small>Hạng '+(i+1)+' · '+ranks[i].points+' điểm</small>'
 }
 const summary=side&&!z&&receipt?note(receipt.reason):side&&!z?row('Số người',side.size)+row('Phí dự giải',money(side.fee))+row(arenaPrize(side),money(side.reward))+note('Có thể bỏ qua, không mất phí.'):e.kind==='rest'&&!z?row('Lương tuần',money(wage()))+note(e.note||'Không có trận tuần này. Có thể chỉnh đội và mua bán.'):
 '<div class="duel"><div>'+crest(0)+'<h3>'+attr(game.name)+'</h3>'+rankLine('player')+'</div><strong>'+(z?.results.length||receipt?tally():'VS')+'</strong><div>'+(s.opp>0?crest(s.opp):'')+'<h3>'+rival()+'</h3>'+rankLine(game.competition.clubs[s.opp]?.id)+'</div></div>'+
 (receipt?note('Lực tham khảo · '+teamPower(z?.ownIds?.map(indexOfF)||s.team)+' / '+foePower()):'<div class="strength">'+powerLabel(z?.ownIds?.map(indexOfF)||s.team)+'</div>')+
 (receipt?green(receipt.result+' · Xem thống kê','report()'):z?(z.results.length?act('Thống kê ván trước','report()'):note('Bấm Tiếp tục để vào lại ván.')):view==='home'&&!s.cup?'':note(s.cup?'Thắng hai ván để đi tiếp.':'Vòng tròn · Đánh đủ 2 ván'))
 if(compact)return panel(tag(title)+summary+b(stamp('squad')+(enemy.length?' Xem hai đội　›':' Xem đội ra sân　›'),'manorLineups()','bare inspectTeams'),'matchup miniMatch')
 const oppId=s.opp>0?game.competition.clubs[s.opp]?.id:null,scout=!receipt&&oppId&&window.GSApprovedHome?.matchReport?GSApprovedHome.matchReport(game,Q,oppId):null
 return panel(tag(title)+summary+(scout&&view!=='home'?'<div class="scoutNote" tabindex="0" data-tip="'+attr(scout.tip)+'">'+row('Đối thủ',attr(scout.headline))+note(attr(scout.detail))+'</div>':'')+'<div class="stack smallgap">'+row('Đội ra sân',lineup().length+'/'+target())+portraits()+'</div>'+(enemy.length?'<div class="stack smallgap">'+row('Đối thủ',canScout()?'Đã do thám':'Cần Thám Báo cấp 4')+portraits(false)+'</div>':''),'matchup')
}
function tally(){
 const z=game.series
 return (z?.receipt?.wins||[0,1].map(j=>z?.results.filter(r=>r.outcome===(j?'lose':'win')).length||0)).join(' – ')
}
function manorLineups(){
 pop('Đội ra sân',portraits()+(enemy.length?row('Đối thủ',canScout()?'Đã do thám':'Cần Thám Báo cấp 4')+portraits(false):''),act('Xếp đội',"go('squad')")+closeButton())
}
function progress(onManor=false){
 if(game.phase==='off')return primary('Tổng kết mùa','seasonEnd()')
 const z=game.series
 if(Q.sideOpen(game))return arenaHurt().length?primary('Thay người','sideMenu()'):primary(game.side.cup.winners.length?'Đánh trận '+(game.side.cup.winners.length+1):'Vào đài','startRound()')
 if(game.chieuHien&&game.chieuHien.stage!=='done')return primary('Tiếp tục đại hội','GSChieuHien.open()')
 if(z?.settled||game.side?.receipt||stage()==='rest')return (!onManor&&pending()?green(stamp('manual')+' Thẻ · '+cardQueue().length,'cards()'):'')+primary(s.week===20?'Tổng kết mùa':'Sang tuần','ledger(true)')
 if(s.rookie)return (onManor?teamNeed(lineup().length):'')+primary('Tuyển tân binh','rookies()')
 if(!z&&sideWeek())return act('Bỏ qua','skipSide()')+primary('Chọn '+Q.sideInfo(game).size+' người','sideMenu()')
 if(!ready()&&!z?.pending)return (onManor?teamNeed(lineup().length):'')+(Q.canForfeit(game)?act('Nhận thua','yieldDialog()'):'')+primary(nextAction(),'work()')
 return b(stamp('flag')+' Nhanh · Ván '+(s.rounds.length+1),'startRound(true)','quick')+primary(z?.pending?'Tiếp tục':z?'Ván kế tiếp':'Xuất trận','startRound()')
}
function yieldDialog(){ask('Nhận thua?',note('Ghi kết quả 0 – 2 cho tuần này.'),'Nhận thua',"dispatch({type:'forfeit',confirmed:true},'home')")}
function skipSide(){ask('Bỏ qua '+competition()+'?',note('Không nộp phí và không nhận XP trận.'),'Bỏ qua',"dispatch({type:'side-skip'},'home')")}
let picks=[]
// Đang dự giải thì người còn khỏe giữ nguyên, chỉ chọn người thay cho người bị thương.
const arenaKept=()=>Q.sideOpen(game)?game.side.ids.map(indexOfF).filter(id=>!me(id).inj):[]
function sideMenu(ids){
 const q=Q.sideInfo(game),swap=Q.sideOpen(game),kept=arenaKept(),fit=healthy()
 // Gợi ý theo lực chiến. Đấu đơn không gợi ý Thầy Thuốc, trừ khi chỉ còn Thầy Thuốc.
 picks=ids||[...kept,...fit.filter(p=>!kept.includes(p.id)&&(q.size>1||p.key!=='thaythuoc'||fit.every(o=>o.key==='thaythuoc'))).sort((a,b)=>b.power-a.power).slice(0,q.size-kept.length).map(p=>p.id)]
 const can=picks.length===q.size&&(swap||q.canEnter)
 pop(q.name+' · '+(swap?'Thay '+arenaHurt().map(id=>attr(me(id).name)).join(', '):'Chọn '+q.size+' người'),'<div class="chonDai">'+fit.map(p=>b(portrait(p)+'<span>'+attr(p.name)+'<small>'+p.type+' · Cấp '+p.level+'</small></span><b>'+fmt(p.power)+'</b>',kept.includes(p.id)?'':'pickSide('+p.id+')',picks.includes(p.id)?'picked':'','','aria-pressed="'+picks.includes(p.id)+'"')).join('')+'</div>',
  cancel()+primary(swap?'Vào thay':fit.length<q.size?'Thiếu người khỏe':q.fee>silver()?'Thiếu bạc':q.fee?'Dự giải · '+money(q.fee):'Dự giải',can?'enterSide()':''),'wide')
}
function pickSide(id){
 const q=Q.sideInfo(game),kept=arenaKept(),rest=picks.filter(n=>!kept.includes(n))
 sideMenu([...kept,...(rest.includes(id)?rest.filter(n=>n!==id):[...rest,id].slice(kept.length-q.size))])
}
function enterSide(){leagueTab=2;dispatch({type:Q.sideOpen(game)?'side-swap':'side-enter',ids:picks.map(fid)},'league')}
const arenaInput=()=>Q.VD.pending(game)?.battle||game.chieuHien?.pending||game.series?.pending
// Trước chung kết mới chắc chắn đây là trận cuối. Xét cả dự bị khi đội hình còn sửa được.
let lastCupNotice=''
function showLastCupNotice(fast){
 if(game.week!==20||game.series||arenaInput()||inTraining()||stage()!=='cup')return false
 const people=s.roster.filter(p=>p.retiring)
 if(!people.length)return false
 const key=JSON.stringify([run,game.season,people.map(p=>p.source.id)])
 if(lastCupNotice===key)return false
 const bench=people.find(p=>!p.inj&&!p.source.travelId&&!s.team.includes(p.id))
 const rows=people.map(p=>{
  const f=p.source,years=f.service?.joined?game.season-f.service.joined+1:0
  const status=f.travelId?'Đang Vân Du':p.inj?'Dưỡng thương':s.team.includes(p.id)?'Ra sân':'Dự bị'
  return '<div class="pair rule"><div class="line">'+tinyFace(f)+'<span><b>'+attr(p.name)+'</b>'+(years?note(years+' mùa gắn bó'):'')+'</span></div><b>'+status+'</b></div>'
 }).join('')
 pop('Trận cuối trước khi giải nghệ',rows,'<button type="button" class="pale">Xếp đội</button><button type="button" class="red">'+(fast?'Đánh nhanh':'Xuất trận')+'</button>')
 // Ghi nhớ khi chọn hành động. Đóng bằng Esc vẫn có thể xem lại.
 const [edit,play]=modal.querySelectorAll('.actions button')
 edit.onclick=()=>{
  lastCupNotice=key
  go('squad')
  if(bench&&draft)locateFighter(bench.id)
 }
 play.onclick=()=>{lastCupNotice=key;startRound(fast)}
 return true
}
function startRound(fast=false){
 if(waiting||dirty())return
 if(showLastCupNotice(fast))return
 if(!arenaInput()&&!dispatch({type:Q.sideOpen(game)?'side-next':game.series?'next-game':'series'},'home'))return
 closeModal();waiting=true;fastMode=fast
 window.GSInsights?.practice(fast?'quick':'deploy',game,true)
 const input=arenaInput()
 const can=[...new Set(input.teams.flat().map(f=>f.unitTypeId))].join(',')
 const box=$('#combat')
 root.inert=true;box.hidden=false
 box.classList.add('arriving');box.querySelector('.combatHelp').hidden=true
 const opponent=input.boss?-1:(game.chieuHien?.pending?Q.chFoe(game.chieuHien):numClub(game.series.opponentClubId||game.side?.opponentClubId))
 const round=input.boss?'Vân Du · '+Q.VD.bosses[input.boss].goal:game.chieuHien?.pending?'Đại Hội Chiêu Hiền · Ván '+(input.gameIndex+1):inTraining()?'Trận tập '+(game.onboarding.preseason.index+1):competition()+' · '+(Q.sideOpen(game)?cupLabels[game.side.cup.winners.length]:'Ván '+(s.rounds.length+1))
 const banner=(id,name)=>'<div><div class="pennant">'+(id>=0?crest(id):'')+'</div><h3>'+attr(name)+'</h3></div>'
 box.querySelector('aside').innerHTML='<h2>'+attr(round)+'</h2><div class="v6Pair">'+
  banner(0,input.teamNames?.[0]||game.name)+'<b>VS</b>'+banner(opponent,input.teamNames?.[1]||game.series?.opponentName)+
  '</div><p>'+(fastMode?'Đang tính kết quả…':'Đang vào sân…')+'</p><i></i>'
 box.querySelector('#combat>div>span').textContent=round
 guardArena()
 if(!arenaFrame)makeArena(can)
 else sendGame()
}
// Build the arena hidden while the player is on the manor, so the first round does not wait ~12 s.
// Chuẩn bị hai đội dự kiến, bridge bổ sung phần thay đổi lúc chốt trận.
let arenaTimer=0
// Không dựng sân khi chưa có ván hoặc đội hình chưa đủ.
function arenaKeys(){
 if(waiting||game.phase==='off'||game.series?.settled)return []
 const types=fighters=>[...new Set(fighters.map(f=>f.unitTypeId||f.key).filter(Boolean))]
 if(game.series?.pending?.teams)return types(game.series.pending.teams.flat())
 if(game.onboarding.stage==='preseason'){
  const match=foundingRules.preseason.matches[game.onboarding.preseason.index]
  const team=game.roster.filter(f=>Q.supported(f)&&!f.injury&&(match.enemies.length!==1||f.key!=='thaythuoc'))
  const selected=drill?.ids?team.filter(f=>drill.ids.includes(f.id)):team.slice(0,match.enemies.length)
  return types([...selected,...match.enemies.map(key=>({key}))])
 }
 if(Q.event(game).kind==='rest')return []
 const own=Q.lineup(game)
 if(!own.length||own.length!==target())return []
 return types(s?.arenaPreview?.teams?.flat()||[...own,...enemy])
}
function arenaBadges(opponent){
 return [0,opponent].map(id=>{
  if(id<0||lab?.input)return null
  const tpl=document.createElement('template')
  tpl.innerHTML=crest(id)
  const image=tpl.content.querySelector('img,image')
  if(!image)return {src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(tpl.innerHTML.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="128" height="144" '))}
  // Artifact đổi src/href trong template thành data-bqa-*.
  const ref=n=>new URL(image.getAttribute(n)||image.getAttribute('data-bqa-'+n),location.href).href
  if(image.tagName==='IMG')return {src:ref('src')}
  return {src:ref('href'),pair:image.getAttribute('width')==='200',right:image.parentElement.getAttribute('viewBox')?.startsWith('100 ')}
 })
}
function arenaPreview(){
 const match=game.series?.pending||s?.arenaPreview
 if(!match)return null
 return {tier:game.tier,mode:match.mode,seed:match.seed,teams:match.teams,badges:arenaBadges(s.arenaOpponent)}
}
function prepareWebArena(box){
 if(!game||previewHud||arenaFrame||navigator.connection?.saveData)return
 let keys
 try{keys=arenaKeys()}catch{return}
 if(!keys.length)return
 const preview=arenaPreview()
 makeArena(keys.join(','))
 const frame=arenaFrame
 frame.warmingForBoot=true
 return new Promise(resolve=>{
  let raf,finished=false
  function end(ok=false){
   if(finished)return
   finished=true
   clearTimeout(timer);cancelAnimationFrame(raf)
   frame.warmingForBoot=false
   resolve(ok)
  }
  // Không chặn menu mãi vì mạng chậm. Iframe tiếp tục nạp và được dùng lại khi bấm đấu.
  const timer=setTimeout(end,22000)
  function poll(){
   if(frame!==arenaFrame||!frame.isConnected)return end()
   const win=frame.contentWindow,bridge=win?.BQ60Bridge
   const done=readyArenaArt(win,keys)
   box.arenaProgress((done+Number(!!bridge?.ready))/(keys.length+2))
   if(!bridge?.ready){raf=requestAnimationFrame(poll);return}
   if(window.arenaGpuLow)return end()
   bridge.prepareArena(keys,preview,true).then(()=>end(true),e=>{console.warn('Để sân nạp khi vào trận',e);end()})
  }
  raf=requestAnimationFrame(poll)
 })
}
function preloadArenaSoon(){
 clearTimeout(arenaTimer)
 if(arenaFrame?.warmingForBoot||(!arenaFrame&&navigator.connection?.saveData&&!inTraining()&&view!=='league'&&!game?.series?.pending))return
 arenaTimer=setTimeout(()=>{try{
  if(!game)return
  const keys=arenaKeys()
  if(!keys.length){
   if(!waiting)arenaFrame?.contentWindow?.postMessage({type:'BQ60_WARM',keys},location.origin)
   return
  }
  // Dùng thời gian rảnh để nạp ảnh hai đội lên GPU nếu sân chưa mất WebGL.
  if(arenaFrame){if(!window.arenaGpuLow)arenaFrame.contentWindow?.postMessage({type:'BQ60_WARM',keys,preview:arenaPreview()},location.origin);return}
  makeArena(keys.join(','))
 }catch(e){console.warn('Không nạp sẵn được sân đấu',e)}},document.getElementById('campaign-opening')||inTraining()&&!arenaFrame?0:1500)
}
// Màn tải (boot.js) chờ sân dựng xong với đội hiện tại. Không có ván để chuẩn bị thì xong ngay.
// Hình hai đội lên GPU tiếp sau đó, không bắt màn tải chờ.
let arenaFail=null
function arenaReady(){
 let keys=[]
 // Chưa có phủ: dựng sẵn sân cho trận tập đầu phía sau màn mở đầu, không bắt màn tải chờ.
 if(!game){
  if(!arenaFrame)makeArena([...new Set([...starters.find(x=>x.id===foundingRules.starterAccess.initial).keys,...foundingRules.preseason.matches[0].enemies])].join(','))
  return Promise.resolve()
 }
 try{if(game)keys=arenaKeys()}catch(e){console.warn('Không nạp sẵn được sân đấu',e)}
 if(!keys.length)return Promise.resolve()
 return new Promise((resolve,reject)=>{
  exitArena(true)
  makeArena(keys.join(','))
  const frame=arenaFrame
  const end=(settle,value)=>{
   stop();removeEventListener('message',hear);arenaFail=null
   if(settle===reject&&arenaFrame===frame)exitArena(true)
   settle(value)
  }
  const hear=e=>{
   if(e.source!==frame.contentWindow||e.origin!==location.origin)return
   if(e.data?.type==='BQ60_READY'){
    if(!window.arenaGpuLow)frame.contentWindow.BQ60Bridge?.prepareArena?.(keys,arenaPreview()).catch(error=>console.warn('Nạp sẵn đội bỏ qua',error))
    end(resolve)
   }
   if(e.data?.type==='BQ60_ERROR')end(reject,Error(e.data.message||'Sân đấu báo lỗi.'))
  }
  const stop=visibleLimit(90000,()=>end(reject,Error('Sân đấu dựng quá lâu.')))
  arenaFail=error=>end(reject,error)
  addEventListener('message',hear)
 })
}
function makeArena(can){
 arenaFrame=document.createElement('iframe')
 arenaFrame.title='Trận đấu'+(game?' · '+game.name:'')
 arenaFrame.src='../../../combat60/index.html?v=66415c0a-phu1&intro=0&manager=1&mix=B&can='+can
 // Render only in the V6B arena. The shared engine and bridge stay untouched.
 arenaFrame.v6Art=Object.fromEntries(Q.D.catalog.map(({unitTypeId:key})=>{
  const prefix=(dossiers[key]?'':'gs-')+'skill-'+key+'-'
  return [key,{active:new URL(prefix+'active.webp',location.href).href,ultimate:new URL(prefix+'ultimate.webp',location.href).href}]
 }))
 arenaFrame.addEventListener('load',()=>{
  const doc=arenaFrame?.contentDocument
  if(!doc||doc.URL==='about:blank')return
  mixArena(doc.defaultView)
  for(const file of ['arena-gpu.js?v=w5','combat-hud.js?v=a1e7d250','combat-cut.js?v=66415c0a-phu1']){
   const skin=doc.createElement('script')
   skin.src=new URL(file,location.href).href
   skin.async=false
   doc.body.append(skin)
  }
 },{once:true})
 $('#combat').prepend(arenaFrame)
 watchArena(arenaFrame)
}
// Nạp hình hỏng thì engine đứng im, không báo gì. Gắn tai nghe ngay khi khung có trang, trước cả lúc nạp xong.
// Chờ thêm 8 giây vì có thể chỉ là ảnh phụ: sân vẫn sẵn sàng thì bỏ qua, không thì cho thử lại.
function watchArena(frame){
 const seek=setInterval(()=>{
  if(!frame.isConnected)return clearInterval(seek)
  const win=frame.contentWindow
  if(win.location.href==='about:blank')return
  clearInterval(seek)
  win.addEventListener('unhandledrejection',e=>{
   const why=e.reason,file=why?.target?.src?.split('/').pop()
   setTimeout(()=>{
    if(arenaFrame!==frame||win.BQ60Bridge?.ready)return
    const message='Không dựng được sân đấu. '+(why?.message||(file?'Không tải được '+file+'.':'Lỗi nạp hình.'))
    if(arenaFail)arenaFail(Error(message))
    else if(waiting)arenaError(message)
    else exitArena(true)
   },8000)
  })
 },20)
}
function sendGame(){
 const input=lab?.input||arenaInput()
 if(!waiting||!input)return
 // Sân có thể vẫn đang tải ngầm. BQ60_READY sẽ gửi lại đúng ván.
 if(!arenaFrame?.contentWindow?.BQ60Bridge?.ready)return
 if(modal.open){arenaFrame.dataset.delayed='1';return}
 delete arenaFrame.dataset.delayed
 arenaFrame.v6Fast=!!fastMode
 if(!fastMode){
  const frame=arenaFrame,token=input.token,same=()=>(lab?.input||arenaInput())?.token===token
  const reveal=()=>{
   if(!waiting||arenaFrame!==frame||!same())return
   const bridge=frame.contentWindow.BQ60Bridge
   if(bridge?.startedToken!==token||bridge.preparingToken===token)return requestAnimationFrame(reveal)
   finishArenaLoad()
   requestAnimationFrame(()=>{if(waiting&&arenaFrame===frame&&same())$('#combat').classList.remove('arriving')})
  }
  requestAnimationFrame(reveal)
 }
 $('#combat .combatHelp').hidden=fastMode
 if(lab?.input||input.boss)arenaFrame.v6Lesson=null
 else if(!game.chieuHien?.pending)window.GSV6Advisor?.battle()
 // Share only display assets with the arena. The first two crests use a paired atlas.
 const opponent=lab?.input||input.boss?-1:(game.chieuHien?.pending?Q.chFoe(game.chieuHien):numClub(game.series.opponentClubId||game.side?.opponentClubId))
 arenaFrame.v6Badges=arenaBadges(opponent)
 const win=arenaFrame.contentWindow
 win.postMessage({type:'BQ60_RESUME'},location.origin)
 win.postMessage({type:'BQ60_START',input:{...input,tier:game.tier,displayPower:GSApprovedHome.battlePower(Q,input.teams)},fast:fastMode},location.origin)
 arenaFrame.focus()
}
// Màn "Đang vào sân…" phải có lối ra: quá 90 giây chưa thấy sân thì bỏ khung, giữ ván đang chờ và cho Thử lại.
let stopGuard=()=>{}
// Một bước cho tài liệu sân, cầu nối, mỗi loại quân, khởi tạo ván và khung hình đầu.
let finishArenaLoad=()=>{}
function readyArenaArt(win,keys){
 // BQArt.has cũng trả true khi loader chưa được đăng ký.
 if(!win||win.document.readyState==='loading')return 0
 const art=win.BQArt
 return art?keys.filter(k=>typeof art.loaders?.[k]==='function'&&art.has([k])).length:0
}
function trackArenaLoad(input){
 const bar=$('#combat>aside>i')
 if(!bar||!input)return
 const keys=[...new Set(input.teams.flat().map(f=>f.unitTypeId))]
 const total=keys.length+4
 bar.setAttribute('role','progressbar')
 bar.setAttribute('aria-label','Tải trận đấu')
 const paint=n=>{
  const value=String(Math.floor(100*n/total))
  if(bar.hasAttribute('aria-valuenow')&&Number(bar.getAttribute('aria-valuenow'))>=Number(value))return
  bar.setAttribute('aria-valuenow',value)
  bar.style.setProperty('--loaded',value+'%')
 }
 const finish=()=>{paint(total);finishArenaLoad=()=>{}}
 finishArenaLoad=finish
 paint(0)
 function check(){
  if(!waiting||finishArenaLoad!==finish||!bar.isConnected)return
  const win=arenaFrame?.contentWindow,bridge=win?.BQ60Bridge
  const started=bridge?.startedToken===input.token
  const parsed=win&&win.location.href!=='about:blank'&&win.document.readyState!=='loading'
  const loaded=started?keys.length:readyArenaArt(win,keys)
  paint(Number(!!parsed)+Number(!!bridge?.ready)+loaded+Number(started))
  if(started&&fastMode)return finish()
  requestAnimationFrame(check)
 }
 requestAnimationFrame(check)
}
function guardArena(){
 trackArenaLoad(lab?.input||arenaInput())
 stopGuard()
 const token=(lab?.input||arenaInput())?.token
 const entered=()=>{
  const bridge=arenaFrame?.contentWindow?.BQ60Bridge
  return bridge?.startedToken===token&&(fastMode||!$('#combat').classList.contains('arriving'))
 }
 stopGuard=visibleLimit(90000,()=>{if(waiting&&!entered())arenaError('Sân đấu dựng quá lâu. Ván đấu đã được lưu.')},()=>modal.open)
}
function arenaError(message){
 window.GSInsights?.practice('error',game,true)
 closeModal();exitArena(true)
 if(lab?.input)return labAbort(message)
 pop('Không vào được trận',note(attr(message)),act('Đóng','dismiss()')+primary('Thử lại','startRound(fastMode)'))
}
function exitArena(reset=false){
 finishArenaLoad=()=>{}
 stopGuard()
 waiting=false;root.inert=false
 arenaFrame?.contentWindow.postMessage({type:'BQ60_PAUSE'},location.origin)
 $('#combat').hidden=true
 if(reset){arenaFrame?.remove();arenaFrame=null}
}
// The arena lost WebGL for good (black field): rebuild it once and replay the saved round,
// then offer a manual retry. Either way the pending round and its token are kept.
let rebuiltToken=null
// Vừa mất WebGL: che khung đen bằng màn chờ trong lúc đợi trình duyệt phục hồi hoặc dựng lại sân.
function arenaDark(win,dark){
 if(waiting&&!fastMode&&arenaFrame?.contentWindow===win)$('#combat').classList.toggle('arriving',dark)
}
function arenaLost(win){
 if(arenaFrame?.contentWindow!==win)return
 window.arenaGpuLow=true // sân dựng lại nạp ảnh lớn ở nửa cỡ, xem arena-gpu.js
 if(arenaFail)return arenaFail(Error('Card đồ họa bị ngắt khi dựng sân. Thử lại để dựng bản nhẹ hơn.'))
 if(lab?.input){exitArena(true);return labAbort('Không vào được trận luyện tập. Thử lại sau.')}
 const token=waiting&&arenaInput()?.token,again=token&&rebuiltToken!==token&&document.createElement('canvas').getContext('webgl2')
 if(again)rebuiltToken=token
 if(waiting&&modal.open)closeModal()
 exitArena(true)
 if(again)startRound(fastMode)
 else if(token)pop('Không vào được trận',note('Card đồ họa đang thiếu bộ nhớ. Đóng bớt ứng dụng khác rồi thử lại. Ván đấu đã được lưu.'),act('Đóng','dismiss()')+primary('Thử lại','startRound(fastMode)'))
}
function confirmSuspend(){
 if(!waiting||modal.open)return
 arenaFrame?.contentWindow.postMessage({type:'BQ60_PAUSE'},location.origin)
 ask('Rời ván đang đấu?',note('Đội hình và đối thủ đã được lưu. Khi trở lại, bạn sẽ đánh lại từ đầu ván này.'),'Rời ván','suspend()',()=>{
  closeModal()
  if(waiting&&arenaFrame?.dataset.delayed)return sendGame()
  if(waiting){arenaFrame?.contentWindow.postMessage({type:'BQ60_RESUME'},location.origin);arenaFrame?.focus()}
 })
}
function suspend(){window.GSInsights?.practice('leave',game,true);closeModal();exitArena(true);if(lab?.input)return labAbort();toast(Q.sideOpen(game)?'Đã lưu trận Lôi Đài. Vào đánh lại khi sẵn sàng.':'Đã lưu đội hình. Chọn Tiếp tục để đánh lại ván này.')}
window.addEventListener('message',e=>{
 if(e.source!==arenaFrame?.contentWindow||e.origin!==location.origin)return
 if(!waiting){if(e.data?.type==='BQ60_READY')preloadArenaSoon();return}
 const m=e.data
 if(m?.type==='BQ60_READY')sendGame()
 if(lab?.input){
  // Luyện tập quân mượn: gameId và token riêng, không đi qua lệnh result, không chạm save.
  if(m?.type==='BQ60_ERROR')arenaError(m.message)
  if(m?.type==='BQ60_RESULT'&&m.result?.token===lab.input.token&&m.result.gameId===lab.input.id){exitArena();labResult(m.result)}
  return
 }
 if(m?.type==='BQ60_ERROR')arenaError(m.message)
 if(m?.type!=='BQ60_RESULT')return
 const p=arenaInput()
 if(!p||m.result?.token!==p.token||m.result.gameId!==p.id)return
 exitArena()
 if(p.boss){
  const trip=Q.VD.pending(game).id
  if(!dispatch({type:'van-du',op:'tran-result',trip,result:m.result},'travel'))exitArena(true)
  return
 }
 if(game.chieuHien?.pending)return GSChieuHien.result(m.result)
 const training=inTraining()
 if(dispatch({type:'result',result:m.result},sideWeek()?'league':'home')){if(training)practiceResult();else report()}
 else exitArena(true) // Lưu hỏng: bỏ sân đã xong để Tiếp tục đánh lại được ván đang chờ.
})
function inTraining(){return ['preseason','chest'].includes(game?.onboarding.stage)}
function train(fast){
 if(waiting||drill.pending||drill.ids.length!==drill.n||drillErrors().length)return
 const {key,ids,fm,cells}=drill
 if(dispatch({type:'preseason-start',ids:ids.slice(),...(fm?{cells:copy(cells)}:{})},'home')){
  try{sessionStorage.removeItem(key)}catch{}
  startRound(fast)
 }
}
function seasonEnd(){
 const t=game.summary,next=Q.projection(game),rank=Q.standings(game).findIndex(c=>c.id==='player')+1
 const final=Object.values(game.competition.cup?.results||{}).find(r=>r.teams.join()===game.competition.cup.rounds[2]?.[0]?.join())
 const champion=final&&numClub(final.teams[final.winner])
 const left=panel(tag('Tổng kết mùa '+s.season)+'<div class="laurels">'+crest(0)+h('Phủ '+attr(game.name)+' · Hạng '+rank)+'</div>'+row('Suất mùa tới',['','Quốc tuyển','Giải Trấn','Giải Huyện','Giải Làng'][t.nextTier])+(champion>=0?row(stamp('podium')+' Vô địch Cúp Quốc gia',clubs[champion]):'')+row('Điểm vòng tròn',game.league.points)+(s.season===1&&starterLine('firstVillageSeasonSettled')?note(starterLine('firstVillageSeasonSettled')):'')+row('Thưởng cuối mùa',money(t.award))+row(stamp('purse')+' Ngân khố',money(silver()))+row('Lương tuần',next.wageBefore+' → '+money(next.wageAfter))+row('Đội mùa tới',next.roster.length+' / '+Q.capacity(game)+' người')+h(stamp('seal')+' Di sản')+(t.legacies.map((l,i)=>act((game.roster.find(f=>f.id===l.teacherId)?.name||'Đấu sĩ')+' · '+(l.plan?'Đã chọn':l.discarded?'Đã bỏ':'Vinh danh & di sản'),'legacyMenu('+i+')')).join('')||note('Mùa này chưa có di sản cần trao.'))+(next.pendingLegacy.length?act('Bỏ di sản còn lại','discardLegacy()'):''))
 const right=panel(h('Lứa đấu sĩ mới')+'<div class="stack listArea">'+t.candidates.map(({f,source,decision},i)=>{
  const p=adapt(f,i)
  return '<div class="newcomer">'+tag(source)+portrait(p,'newFace')+'</div>'+row(p.name,p.type+' · '+f.age+' tuổi')+metrics(p)+row(stamp('talent')+' Thiên phú',talentPair(p))+row('Lương tuần',money(Q.wage(game,f)))+'<div class="line">'+b('Từ chối','decide('+i+',false)',decision==='decline'?'picked':'')+b('Nhận người','decide('+i+',true)',decision==='accept'?'picked':'')+'</div>'
 }).join('')+'</div>')
 layout(split(left,right),act('Sổ tuần cuối','ledger(false,true)')+act('Xếp hạng','finalRanks()')+act('Lịch sử','historyBook()'),t.demoEnd?green('Hết bản chơi thử','gameOptions()'):primary(next.pendingCandidates.length?'Còn '+next.pendingCandidates.length+' quyết định':next.pendingLegacy.length?'Còn di sản':'Bắt đầu mùa '+(s.season+1),'beginNext()'),'offseason')
 root.querySelector('nav').innerHTML=act('Bảng xếp hạng','finalRanks()')+act('Thành tích cá nhân','leaders()')+act('Lịch mùa','calendar()')+act('Di sản và nhân sự','seasonEnd()')
 GSRetirement.openSeason()
}
function finalRanks(){pop('Bảng cuối mùa',Q.standings(game).map((r,i)=>row(i+1+' · '+r.name,r.points+' điểm')).join(''))}
function decide(i,accept){dispatch({type:'candidate',candidateId:game.summary.candidates[i].id,accept},'home')}
function legacyMenu(i){GSRetirement.honor(i)}
function discardLegacy(){ask('Bỏ di sản chưa trao?',note('Các thẻ chưa trao sẽ mất đi.'),'Bỏ di sản',"dispatch({type:'discard-legacy',confirmed:true},'home')")}
function beginNext(){
 const p=Q.projection(game)
 if(p.pendingCandidates.length)return toast('Chọn nhận hoặc từ chối từng đấu sĩ trước.')
 if(p.pendingLegacy.length)return toast('Trao hoặc bỏ các di sản còn lại trước.')
 ask('Sang mùa '+(s.season+1)+'?',row('Đội mùa tới',p.roster.length+' / '+Q.capacity(game))+row('Lương mỗi tuần',money(p.wageAfter))+row('Di sản đã chọn',game.summary.legacies.filter(l=>l.plan).length+' / '+game.summary.legacies.length)+note('Sau khi sang mùa, bạn không thể đổi lại quyết định nhân sự.'),'Sang mùa','confirmNextSeason()')
}
function confirmNextSeason(){
 if(game.phase!=='off')return
 closeModal()
 // Người giải nghệ để lại thư, đọc xong mới sang mùa.
 GSPhuChu.tuBiet(game.summary.retireIds.map(id=>game.roster.find(f=>f.id===id)).filter(Boolean),letters=>{
  if(game.phase==='off'&&dispatch({type:'start-season',letters},'home'))clearFilters()
 })
}
// Giữ nguyên trang mùa giải và iframe sân qua menu để không khởi tạo GPU lần hai.
function prepareMenu(enter){
 let frame
 const create=()=>new Promise((resolve,reject)=>{
  frame?.remove()
  frame=document.createElement('iframe')
  frame.id='campaign-opening'
  frame.title='Giang Sơn'
  frame.inert=true
  frame.validator=Q
  frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:98;opacity:0;pointer-events:none'
  const stop=visibleLimit(90000,()=>frame.failed(Error('Mở menu quá thời gian.')))
  frame.failed=error=>{stop();reject(error)}
  frame.ready=()=>{stop();resolve()}
  frame.enter=founding=>{
   if(!frame.isConnected)return
   if(founding)window.GSInsights?.checkpoint('to_form')
   history.replaceState(null,'',location.pathname+'?fromOpening=1')
   frame.remove()
   window.focus()
   enter(founding)
  }
  frame.src='../../../intro/'
  document.body.append(frame)
 })
 let pending=create()
 pending.catch(()=>{})
 return {
  wait:()=>{const first=pending;pending=null;return first||create()},
  show:()=>{window.GSInsights?.menu(frame);frame.inert=false;frame.style.opacity='1';frame.style.pointerEvents='auto';frame.contentWindow.focus()}
 }
}
function initCampaign(){
 document.body.insertAdjacentHTML('beforeend','<section id="combat" hidden><aside role="status"></aside><div><span></span>'+'<small class="combatHelp">Ⅱ Tạm dừng　 ·　 ×2 Tăng tốc　 ·　 » Tới kết quả</small>'+b('Rời ván','confirmSuspend()','pale','Chơi lại từ đầu ván khi trở lại')+'</div></section>')
 try{
  if(GSCloud.active){bootLoad(()=>GSCloud.start());return}
  if(previewHud){
   // Volatile exhibition, standard roster, purchases, lineup and real match.
   const team=Q.newGame('Long Vân',307,{starter:starters[0].id,tutorial:false})
   rev=0
   saveGame(reduce(team,{type:'rookie-buy',offerId:team.onboarding.rookies[0].id}),{motion:true,crest:BQCrest.APPROVED[0].id},true)
   project();clearEdit()
   bootLoad(render).then(()=>{
    pop('Trận thử · 5 đấu 5',note('Xem khung chân dung, thanh nộ và dấu hiệu tung chiêu của hai đội. Tiến độ trận thử được giữ riêng đến khi tải lại trang.'),act('Xem đội hình',"go('squad')")+primary('Vào trận','startRound(false)'))
   })
   return
  }
  const query=new URLSearchParams(location.search)
  const opening=query.get('opening')==='1'&&!window.BQArtifactAssets
  let previewRaw
  if(opening){
   // Chỉ đọc bản sao để dự đoán đội. Không chuyển save hay cấp thưởng trước khi người chơi chọn.
   try{
    previewRaw=localStorage.getItem(slot)
    if(previewRaw){game=Q.validate(JSON.parse(previewRaw));settings=campaignDisplay(game).settings;project()}
   }catch{game=null}
  }
  const showCampaign=(v,founding)=>{
   try{
    if(founding||!v){
     if(founding)history.replaceState(null,'',location.pathname)
     if(!v)rev=0
     restartMenu()
    }else render()
   }catch(e){console.error(e);saveTrouble(e)}
  }
  if(opening){
   const menu=prepareMenu(founding=>{
    try{
     if(previewRaw!==localStorage.getItem(slot)){exitArena(true);enemy.length=0}
     game=null
     const v=readSave()
     if(v)restore(v)
     showCampaign(v,founding)
    }catch(e){console.error(e);saveTrouble(e)}
   })
   bootLoad(menu.show,menu.wait)
  }else{
   const v=readSave()
   if(v)restore(v)
   bootLoad(()=>showCampaign(v,query.get('entry')==='founding'))
  }
 }catch(e){console.error(e);bootDone();saveTrouble(e)}
 window.addEventListener('storage',e=>{
  if(GSCloud.active||e.key!==slot||previewHud||document.getElementById('campaign-opening'))return
  if(!e.newValue){location.replace('/');return}
  plan=null;guideSeen='';exitArena(true);restore(readSave());view='home';render();toast('Đã tải tiến độ mới từ tab khác.')
 })
}
// Cảnh đầu mùa chỉ dành cho lượt vừa chuyển từ mùa 2.
let tieuAnDialog
function tieuAnDue(){
 const r=game.receipts
 if(game.phase!=='season'||game.season!==3||!r?.['tieu-an:open'])return
 if(game.week===1&&!r['tieu-an:gift'])return 'gift'
 if(game.week===2&&view==='home'&&!Q.VD.pending(game)&&r['tieu-an:gift']&&!r['tieu-an:week2'])return 'week2'
}
function playTieuAn(op){
 if(tieuAnDialog)return
 const dlg=tieuAnDialog=document.createElement('dialog')
 dlg.style.cssText='position:fixed;inset:0;margin:0;padding:0;width:100vw;height:100dvh;max-width:none;max-height:none;border:0;background:#081c1c'
 dlg.oncancel=e=>e.preventDefault()
 const frame=document.createElement('iframe')
 frame.title='Tiều Ẩn cáo lão hồi hương'
 frame.style.cssText='display:block;width:100%;height:100%;border:0'
 frame.onload=()=>frame.contentWindow?.focus()
 dlg.story={
  first:op==='week2'?23:0,
  last:op==='week2'||(op==='replay'&&game.receipts['tieu-an:week2'])?24:22,
  music:overall()*levels.music/100,effects:overall()*levels.effects/100,
  finish(){
   if(dlg!==tieuAnDialog)return
   if(op==='replay')return closeTieuAn()
   if(!dispatch({type:'tieu-an',op},'home','',true))
    frame.contentWindow.alert(window.gsLocale.text('Chưa lưu được tiến độ. Hãy kiểm tra dung lượng lưu rồi bấm Tiếp.'))
  }
 }
 frame.src='tieu-an/index.html'
 dlg.append(frame)
 document.body.append(dlg)
 dlg.showModal()
}
function closeTieuAn(){
 tieuAnDialog?.close()
 tieuAnDialog?.remove()
 tieuAnDialog=null
}
function tieuAnBook(){
 pop('Sổ truyện',row('Lời dặn của thầy Tiều Ẩn','+2% sức chiêu cho cả đội ra sân')+
  act('Xem lại · Tiều Ẩn cáo lão hồi hương',"playTieuAn('replay')")+
  note('Ripples — Kevin MacLeod (incompetech.com) · <a style="color:inherit" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · Trích đoạn, chỉnh âm lượng và phối hiệu ứng.'))
}


// Chỉ xem trước DLC. Không thay đổi đội hình hay chỉ số khi chọn lớp.
let phuChuDialog,phuChuPreview=0
function closePhuChu(){
 phuChuDialog?.close()
 phuChuDialog?.remove()
 phuChuDialog=null
}
function openPhuChu(intro=false){
 if(phuChuDialog||game.season<4)return
 const dialog=phuChuDialog=document.createElement('dialog')
 dialog.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;border:0;padding:0;margin:0;background:transparent'
 dialog.setAttribute('aria-label','Phủ chủ xuất trận')
 const frame=document.createElement('iframe')
 frame.title='Phủ chủ xuất trận'
 frame.style.cssText='display:block;width:100%;height:100%;border:0;background:transparent!important;color-scheme:light'
 frame.onload=()=>frame.contentWindow?.focus()
 dialog.story={
  intro,selected:intro?0:phuChuPreview,
  finish(selected){
   if(dialog!==phuChuDialog)return
   phuChuPreview=selected
   if(!intro)return closePhuChu()
   if(!dispatch({type:'phu-chu-skip'},'home','',true))
    frame.contentWindow.alert(window.gsLocale.text('Chưa lưu được tiến độ. Hãy kiểm tra dung lượng lưu rồi thử lại.'))
  }
 }
 dialog.oncancel=e=>{e.preventDefault();if(!intro)closePhuChu()}
 frame.src='phu-chu/index.html'
 dialog.append(frame)
 document.body.append(dialog)
 dialog.showModal()
}
function mountPhuChu(){
 if(game.season<4||game.phase!=='season')return
 const yard=root.querySelector('.village')
 if(!yard)return
 const button=document.createElement('button')
 button.type='button'
 button.id='phu-chu-badge'
 button.title='Phủ chủ xuất trận'
 button.setAttribute('aria-label',button.title)
 button.style.cssText='position:absolute;right:2.4%;top:3.5%;width:7.3%;height:auto;min-height:0;min-width:0;aspect-ratio:1;border-radius:50%;padding:0;overflow:hidden;border:3px double #eccb87;box-shadow:0 0 0 3px #192c2b,0 3px 8px #0009;z-index:5;cursor:pointer'
 const image=new Image()
 image.alt=''
 image.src='phu-chu/badge.webp'
 image.style.cssText='display:block;width:100%;height:100%;object-fit:cover'
 button.append(image)
 button.onclick=()=>openPhuChu()
 yard.append(button)
 if(game.season===4&&game.week===1&&game.receipts['phu-chu:open']&&!game.receipts['phu-chu:seen'])openPhuChu(true)
}


initCampaign()
