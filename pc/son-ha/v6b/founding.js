'use strict'
const foundingRules=Q.D.config.proposed.management60Runtime.founding
let plan,guideSeen='',chestLive=false,chestRun=0,chestKind='found' // 'quest': rương cuối nhiệm vụ chính, 'season': rương cuối mùa
function restartMenu(){
 if(GSCloud.active&&game)return GSCloud.manage()
 closeModal()
 plan={name:'Long Vân',crest:BQCrest.APPROVED[0].id,i:Math.max(0,starters.findIndex(x=>x.id===foundingRules.starterAccess.initial)),tutorial:true,seed:crypto.getRandomValues(new Uint32Array(1))[0]||307}
 paintFounding()
}
function paintFounding(){
 const open=openStarters()
 if(!open.includes(starters[plan.i].id))plan.i=starters.findIndex(x=>x.id===open[0])
 const st=starters[plan.i],preview=Q.newGame(plan.name,plan.seed,{starter:st.id,tutorial:true})
 root.className='foundation'
 root.innerHTML='<div class="top">'+tag('Đại Việt　 /　 Giải Làng')+h(GSCloud.active?'Lập phủ online':'Lập phủ')+'<div class="line">'+(game?act('Tiếp tục phủ','returnToSave()'):'')+act(stamp('gear')+' Cài đặt','gameOptions()')+'</div>'+'</div><article>'+
 '<section class="foundArt">'+BQCrest.svg(plan.crest,'foundSeal')+'<h1 id="banner"></h1><div class="foundParty">'+preview.roster.map(f=>'<div>'+portrait({key:f.key,face:f.face,extra:!dossiers[f.key]},'foundFace')+'<strong>'+f.name+'</strong><small>'+Q.D.units[f.key].displayName+'</small></div>').join('')+'</div></section>'+
 panel(tag('Danh xưng')+'<div class="line"><input id="clubName" aria-label="Tên phủ" maxlength="22" placeholder="Tên phủ">'+act('Tên ngẫu nhiên','randomClub()')+'</div>'+tag('Huy hiệu')+'<div class="foundMarks">'+BQCrest.APPROVED.map((c,i)=>b(BQCrest.svg(c.id,'seal'),'setFoundMark('+i+')',plan.crest===c.id?'picked':'',c.name,'aria-label="'+attr(c.name)+'" aria-pressed="'+(c.id===plan.crest)+'"')).join('')+'</div>'+tag('Bộ khởi đầu')+'<div class="foundSets">'+starters.map((v,i)=>{
  // Bộ còn khóa: hiện ổ khóa và tên; bấm hoặc đưa tiêu điểm vào mới hiện điều kiện. Không đổi lựa chọn, không đổi xem trước.
  const ok=open.includes(v.id)
  return b((ok?'':'<img class="setLock" src="gs-lock.webp" alt="Còn khóa">')+v.name,ok?'setParty('+i+')':'lockedParty('+i+')',(plan.i===i?'picked':'')+(ok?'':' locked'),ok?v.desc:CD.starters[v.id].lock,ok?'aria-pressed="'+(i===plan.i)+'"':'aria-disabled="true"')
 }).join('')+'</div><p>'+attr(CD.starters[st.id].line)+'</p><p id="foundLock" role="status"></p><p id="foundError" role="alert"></p>','foundPanel')+'</article><footer><label><input id="trainingOn" type="checkbox" '+(plan.tutorial?'checked':'')+'> Hướng dẫn · 3 trận tập</label>'+primary('Lập phủ','submitFounding()')+'</footer>'
 const input=$('#clubName')
 input.value=plan.name
 input.oninput=()=>{$('#banner').textContent=plan.name=input.value}
 input.oninput()
 $('#trainingOn').onchange=e=>{plan.tutorial=e.target.checked;window.GSInsights?.checkpoint(plan.tutorial?'guide_on':'guide_off',null,true)}
 window.GSInsights?.screen()
}
function randomClub(){
 const list=foundingRules.clubNames.map(shortName).filter(n=>n!==plan.name)
 $('#clubName').value=list[Math.floor(Math.random()*list.length)]
 $('#clubName').oninput()
}
function setParty(i){if(!openStarters().includes(starters[i].id))return lockedParty(i);plan.i=i;paintFounding();all('.foundSets button')[i].focus()}
function lockedParty(i){$('#foundLock').textContent=starters[i].name+' · '+CD.starters[starters[i].id].lock}
function setFoundMark(i){plan.crest=BQCrest.APPROVED[i].id;paintFounding();all('.foundMarks button')[i].focus()}
function returnToSave(){plan=null;render()}
function submitFounding(){
 window.GSInsights?.checkpoint('submit',null,true)
 const name=plan.name.trim().replace(/\s+/g,' ')
 if(!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} .’-]{0,21}$/u.test(name)){
  window.GSInsights?.checkpoint('invalid',null,true)
  $('#foundError').textContent='Nhập tên phủ từ 1 đến 22 ký tự, bắt đầu bằng chữ hoặc số.'
  $('#clubName').focus();return
 }
 plan.name=shortName(name)||name
 if(game)return ask('Thay bản lưu mùa giải?',note('Tiến độ của '+attr(game.name)+' sẽ được thay bằng phủ '+attr(name)+'.'),'Lập phủ','commitFounding()')
 commitFounding()
}
function commitFounding(){
 if(!plan)return
 let next
 try{
  // Lệnh tạo thật kiểm cùng quy tắc với giao diện: bộ chưa mở thì không lập được.
  next=Q.foundClub(plan.name,plan.seed,{starter:starters[plan.i].id,tutorial:plan.tutorial},openStarters())
  next.crest=plan.crest
  saveGame(next,{motion:settings?.motion??true,crest:plan.crest},true)
 }
 catch(e){window.GSInsights?.checkpoint('save_error',null,true);closeModal();$('#foundError').textContent=e.message;return}
 plan=null;guideSeen=''
 if(!previewHud)window.gsProgress?.(4)
 exitArena(!!arenaFrame?.contentWindow?.BQ60Bridge?.input) // sân dựng sẵn chưa đánh ván nào thì giữ lại cho trận tập
 chestLive=!game.onboarding.enabled // bỏ hướng dẫn: rương đã nhận lúc lập phủ, vẫn diễn cảnh mở rương rồi mới vào Phủ
 clearFilters();view='home';pick=0;project();clearEdit();render()
}
const guideSteps={
 roster5:['Chào mừng về phủ','Bạn có 4/5 đấu sĩ. Trong Đội hình, chọn đấu sĩ rồi chạm ô trống và bấm Áp dụng để lưu vị trí. Tuyển thêm 1 tân binh giảm 50% để đủ 5 người. Khi đó nút Xuất trận sẽ hiện.','Mở Chợ','rookies()'],
 firstMatch:['Trước trận đầu','Đã đủ 5 người. Mở Đội hình, bấm Áp dụng nếu đổi vị trí rồi chọn Xuất trận.','Xem đội hình',"dismiss();go('squad')"],
 levelUp:['Lên cấp','Sau trận, đấu sĩ nhận XP. Mở hồ sơ trong Đội hình để xem cấp và chọn thẻ khi đủ điều kiện.','Mở Đội hình',"advanceGuide('tabs','squad')"],
 tabs:['Mở thêm mục','Xem lịch và bảng xếp hạng ở Giải đấu. Nâng công trình trong Cơ sở để phát triển phủ.','Hoàn tất hướng dẫn',"advanceGuide('done','home')"]
}
function activeGuide(){
 const o=game?.onboarding
 return o?.enabled&&o.stage==='season'&&game.phase==='season'&&guideSteps[o.step]?o.step:null
}
function tryTeamOrders(){
 go('squad')
 if(view==='squad'&&!modal.open)strategy(true,true)
}
function advanceGuide(step,to){
 if(!dispatch({type:'tutorial-step',step},to)||step!=='tabs'||view!=='squad')return
 const profile=root.querySelector('.detail button[onclick^="showUnit("]')
 if(!profile||modal.open)return
 profile.classList.add('guideTarget')
 profile.focus({preventScroll:true})
 profile.addEventListener('click',()=>profile.classList.remove('guideTarget'),{once:true})
}
const guideKeys=Object.keys(guideSteps)
function guideDialog(){
 const key=activeGuide()
 if(!key)return
 guideSeen=key
 root.querySelector('.guideEntry')?.classList.remove('unread')
 const [title,desc,label,action]=guideSteps[key],index=guideKeys.indexOf(key)
 pop(title,tag('Hướng dẫn · '+(index+1)+' / '+guideKeys.length)+
 '<div class="guideLine">'+guideKeys.map((k,i)=>'<i class="'+(i<=index?'past':'')+'"></i>').join('')+'</div>'+
 (key==='roster5'?'<div class="line">'+s.roster.map(p=>portrait(p)).join('')+' ＋</div>':'')+'<p>'+desc+'</p>',b('Tắt hướng dẫn',"dispatch({type:'tutorial-off'})",'guideOff')+act('Để sau','dismiss()')+primary(label,action),'guide')
}
// Người chơi chủ động mở từng bước, không chặn thao tác khi về Phủ.
function attachGuide(){
 const step=activeGuide(),brand=root.querySelector('.top .brand')
 if(!step||!brand)return
 const title=guideSteps[step][0],n=guideKeys.indexOf(step)+1
 const entry=document.createElement('button')
 entry.type='button'
 entry.className='guideEntry'+(guideSeen!==step?' unread':'')
 entry.setAttribute('aria-haspopup','dialog')
 entry.innerHTML=stamp('flag')+'<span><b>Hướng dẫn</b> <strong>'+n+'/'+guideKeys.length+'</strong><small>'+title+'</small></span>'
 entry.onclick=guideDialog
 brand.after(entry)
 if(view==='home'&&!Q.questStep(game)&&['roster5','firstMatch'].includes(step)&&!game.series)root.querySelector('footer .red')?.classList.add('beacon')
}
// Rương lập phủ: cảnh toàn màn. Lệnh open-chest lưu trước, hoạt ảnh chạy sau; chestLive giữ cảnh này qua render() cho tới khi bấm Vào phủ.
const chestCalm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||s?.motion===false
const chestSeats=n=>chestKind!=='found'?'Người trong phủ '+n+'/'+capacity():'Đội hình '+n+'/'+Q.teamSize(game)
// Rương cuối mùa theo hạng giải vừa đá xong. Bạc đã cộng lúc tổng kết, mở rương là nhận đấu sĩ.
const seasonChests={4:['Rương gỗ','','Giải Làng'],3:['Rương đồng','dong-','Giải Huyện'],2:['Rương bạc','bac-','Giải Trấn'],1:['Rương vàng','vang-','Quốc tuyển']}
function seasonChestScreen(){chestKind='season';chestScreen()}
function chestScreen(){
 const quest=chestKind==='quest',season=chestKind==='season'&&seasonChests[game.tier],prize=season&&Q.chestFighter(game)
 const name=season?season[0]+' · Mùa '+s.season:quest?'Rương nhập môn':'Rương lập phủ',got=season?game.summary.chest:quest?game.quest.chest:game.onboarding.chestReceipt
 const gain=season?game.summary.award:got?got.silver:(quest?questRules:foundingRules).chest.silver,p=got&&(season?adapt(prize.f,0):me(indexOfF(got.fighterId)))
 const purse=silver()-(got||season?gain:0),art=side=>season&&season[1]?'gs-chest-'+season[1]+side+'.webp':'gs-chest-'+side+'.webp'
 chestLive=true;chestRun++
 root.className='foundation chestScene'
 root.innerHTML='<div class="top">'+tag(season?season[2]+' · Hạng '+(Q.standings(game).findIndex(c=>c.id==='player')+1):'Đại Việt · '+attr(game.name))+h(name)+'<span class="chestPurse">'+icon('silver')+'<b id="chestSilver" data-from="'+purse+'">'+fmt(purse)+'</b> bạc</span></div>'+
 '<article><div class="chestStage" data-phase="closed"><div class="chestLoot">'+
 '<section class="paper lootCard"><img class="lootCoin" src="gs-chest-silver.webp" alt=""><b>+'+money(gain)+'</b></section>'+
 '<section class="paper lootCard">'+(p?portrait(p,'lootFace')+'<div>'+h(p.name)+tag(p.type+' · Cấp '+p.level)+(quest||season?'<div class="lootGrowth">'+Object.values(p.source.growth).map(r=>SquadPotential.badge(r)).join('')+'</div>':'')+(season?'<div class="lootTalents">'+talentPair(p)+'</div>':'')+'</div>':'')+'</section></div>'+
 '<div class="chestSpot"><div class="chestRig" onclick="claimChest()"><div class="chestFx" aria-hidden="true"><i class="chestHalo"></i><i class="chestRays"></i><i class="chestBeam"></i><i class="chestFlare"></i><span class="chestSparks">'+'<i></i>'.repeat(14)+'</span></div>'+
 '<img class="chestShut" src="'+art('closed')+'" alt="'+name+'" draggable="false"><img class="chestBase" src="'+art('open')+'" alt="" draggable="false"><img class="chestLid" src="'+art('open')+'" alt="" draggable="false"></div>'+
 '<p class="chestPromise">'+money(gain)+' · 1 đấu sĩ</p></div></div></article>'+
 '<footer>'+tag(season?chestSeats(Q.projection(game).roster.length-(got?1:0)):chestSeats(game.roster.length-(got?1:0)))+primary('Mở rương','claimChest()')+'</footer>'
 if(!season)for(const side of ['left','right'])new Image().src='gs-gate-'+side+'.webp' // nạp trước ảnh cổng để lúc khép không hiện màu trơn
 $('.chestScene footer .red').focus({preventScroll:true})
}
function claimChest(){
 if($('.chestStage')?.dataset.phase!=='closed')return
 // dispatch lưu rồi gọi render(); chestLive làm render() vẽ lại cảnh rương (đã có biên nhận) thay vì vào Phủ.
 if(chestKind==='season'){if(!game.summary.chest&&!dispatch({type:'season-chest'},'home'))return}
 else if(chestKind==='quest'){if(!game.quest.chest&&!dispatch({type:'quest-chest'},'home')){chestLive=false;chestKind='found';render();return}}
 else if(game.onboarding.stage==='chest'&&!dispatch({type:'open-chest',id:'founding-chest'},'home'))return
 openChest()
}
async function openChest(){
 const st=$('.chestStage'),rig=$('.chestRig'),btn=$('.chestScene footer .red'),run=chestRun,count=$('#chestSilver'),from=+count.dataset.from,to=silver()
 const live=()=>run===chestRun&&st.isConnected,wait=ms=>new Promise(r=>setTimeout(()=>r(live()),ms))
 const play=(q,frames,o)=>(q.animate?q:$(q)).animate(frames,{easing:'ease-out',fill:'both',...o})
 const reward=calm=>{
  st.dataset.phase='reward'
  $('.chestScene footer .caption').textContent=chestSeats(chestKind==='season'?Q.projection(game).roster.length:game.roster.length)
  btn.textContent=({quest:'Về phủ',season:'Xem tổng kết'})[chestKind]||'Vào phủ';btn.setAttribute('onclick','enterManor()');btn.disabled=false;btn.focus({preventScroll:true})
  if(calm)return count.textContent=fmt(to)
  const t0=performance.now()+420
  const tick=now=>{if(!live())return;const t=Math.min(1,Math.max(0,(now-t0)/700));count.textContent=fmt(Math.round(from+(to-from)*t));if(t<1)requestAnimationFrame(tick);else count.parentNode.classList.add('gained')}
  requestAnimationFrame(tick)
 }
 btn.disabled=true
 if(chestCalm())return reward(true)
 st.dataset.phase='opening'
 play(rig,[{transform:'none'},{transform:'translateY(-4px) rotate(-2deg)',offset:.2},{transform:'translateX(4px) rotate(2deg)',offset:.45},{transform:'translateX(-3px) rotate(-1.5deg)',offset:.7},{transform:'translateY(2px) scale(1.04,.96)',offset:.9},{transform:'none'}],{duration:420,fill:'none'})
 if(!await wait(420))return
 st.dataset.phase='burst'
 play('.chestShut',[{opacity:1},{opacity:0}],{duration:160})
 play('.chestBase',[{opacity:0,transform:'translateY(4px) scale(.98)'},{opacity:1,transform:'none'}],{duration:220})
 play('.chestLid',[{opacity:0,transform:'perspective(650px) rotateX(-78deg)'},{opacity:1,transform:'perspective(650px) rotateX(6deg)',offset:.75},{opacity:1,transform:'none'}],{duration:420})
 play('.chestHalo',[{opacity:0,transform:'scale(.25)'},{opacity:.9,transform:'scale(1.05)',offset:.3},{opacity:.38,transform:'scale(1)'}],{duration:900})
 play('.chestRays',[{opacity:0,transform:'scale(.3) rotate(-12deg)'},{opacity:.65,offset:.25},{opacity:0,transform:'scale(1.3) rotate(13deg)'}],{duration:1000})
 play('.chestBeam',[{opacity:0,transform:'scaleY(.15)'},{opacity:.9,transform:'scaleY(1)',offset:.28},{opacity:0,transform:'scaleY(1.08)'}],{duration:900})
 play('.chestFlare',[{opacity:0,transform:'scale(.1)'},{opacity:.85,transform:'scale(1.05)',offset:.25},{opacity:0,transform:'scale(1.8)'}],{duration:480})
 all('.chestSparks i').forEach((el,i)=>{const a=i/14*Math.PI*2,r=rig.clientWidth*(.5+i%4*.22);play(el,[{opacity:0,transform:'translate(0,0) scale(.3) rotate(45deg)'},{opacity:1,offset:.15},{opacity:0,transform:'translate('+Math.cos(a)*r+'px,'+(-Math.abs(Math.sin(a))*r-rig.clientHeight*.3)+'px) scale(.2) rotate(160deg)'}],{duration:700+i%4*70,delay:i%3*30})})
 if(!await wait(460))return // rương đã về chỗ nghỉ (transition .4s), đo vị trí miệng rương để vật phẩm bay ra từ đó
 const mouth=rig.getBoundingClientRect()
 all('.lootCard').forEach((el,i)=>{
  const r=el.getBoundingClientRect(),dx=mouth.left+mouth.width/2-r.left-r.width/2,dy=mouth.top+mouth.height*.42-r.top-r.height/2
  play(el,[{opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.08) rotate('+(i?9:-9)+'deg)'},{opacity:1,offset:.18},{opacity:1,transform:'translate('+dx*.08+'px,-16px) scale(1.06)',offset:.72},{opacity:1,transform:'none'}],{duration:680,delay:i*190,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'})
 })
 reward()
}
// Chuyển cảnh vào Phủ: hai cánh cổng khép che cảnh rương, Phủ được vẽ phía sau rồi cổng mở.
function enterManor(){
 if(!chestLive||$('.manorGate'))return
 if(chestKind!=='found'){chestLive=false;chestKind='found';chestRun++;return render()}
 const calm=chestCalm(),gate=Object.assign(document.createElement('div'),{className:'manorGate'+(calm?' calm':''),innerHTML:'<i></i><i></i><div>'+BQCrest.svg(s.crest,'foundSeal')+'<strong>Phủ '+attr(game.name)+'</strong></div>'})
 document.body.append(gate)
 setTimeout(()=>{
  chestLive=false;chestRun++;render()
  window.GSInsights?.checkpoint('manor',game)
  gate.classList.add('open')
  if(!calm)root.animate([{transform:'scale(1.06)'},{transform:'none'}],{duration:1100,delay:120,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'})
  setTimeout(()=>gate.remove(),calm?240:1150)
 },calm?200:900)
}
document.addEventListener('keydown',e=>{
 if(document.querySelector('.qs-book[open]'))return // Bách khoa tự xử lý phím, kể cả Esc.
 if(plan||!game||waiting||inTraining()||chestLive||$('.manorGate')){
  if(!modal.open&&!waiting&&e.target.closest?.('[data-drill]')&&(e.key.startsWith('Arrow')||e.key==='Escape')){
   drillKey(e)
  }
  e.stopImmediatePropagation()
  if(e.key==='Escape'){e.preventDefault();if(modal.open)dismiss();else if(waiting)confirmSuspend();else if(plan&&game)returnToSave()}
  if(e.key==='Enter'&&e.target.id==='clubName'&&!modal.open)submitFounding()
 }
},true)
