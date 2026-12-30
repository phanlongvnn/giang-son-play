'use strict'
// Nhiệm vụ chính ở góc trên bên phải tranh phủ (docs/THIET_KE_NHIEM_VU_CHINH.md). Luật và tiền nằm ở game60.js.
const questRules=Q.D.config.proposed.management60Runtime.mainQuest
let questGuide=null,questShown=null
const freshBench=()=>s.roster.some(p=>!p.inj&&!p.source.travelId&&!s.team.includes(p.id))
const toMarket=['Cần một dự bị khỏe',()=>go('market')]
const questJobs={
 recruit:()=>['Tuyển người thứ năm',()=>rookies()],
 move:()=>['Đổi vị trí đấu sĩ',()=>go('squad')],
 match:()=>['Đánh trận giải đầu tiên',()=>go('squad')],
 card:()=>pending()?['Chọn một thẻ',()=>cards()]:['Đánh thêm để lên cấp',()=>go('squad')],
 bench:()=>['Mua một người dự bị',()=>go('market')],
 swap:()=>freshBench()?['Cho dự bị vào sân',()=>go('squad')]:toMarket,
 plan:()=>['Đổi chiến thuật đội',()=>{go('squad');strategy()}],
 upgrade:()=>['Nâng một cơ sở',()=>{pick=0;go('facility')}],
 retreat:()=>freshBench()?['Đưa dự bị vào Tĩnh Thất',()=>{pick=facilityKeys.indexOf('tt');go('facility')}]:toMarket,
 week:()=>['Sang tuần mới',()=>{}],
 chest:()=>['Mở rương',()=>s.roster.length>=capacity()?toast('Đội đã đầy. Cần một chỗ trống để nhận người.'):questChestOpen()]
}
const questTips={
 injury:()=>lineup().length<target()?['Tìm người thay người bị thương',()=>go('market')]:['Xem người thay người bị thương',()=>go('squad')],
 arena:()=>['Chọn một người đấu Lôi Đài',()=>sideMenu()],
 personal:()=>['Thử lệnh riêng cho đấu sĩ',tryTeamOrders],
 offer:()=>['Xem lời hỏi mua',()=>offers()]
}
const questLive=()=>!!(Q.questTip(game)||Q.questStep(game))
function questBox(){
 const tip=Q.questTip(game),step=Q.questPrompt(game),n=game.quest?.step??0
 let done=''
 if(questShown?.run===run&&n>questShown.step)done='<i class="questDone">Xong · +'+money(questRules.steps.slice(questShown.step,n).reduce((a,x)=>a+x.silver,0))+'</i>'
 questShown={run,step:n}
 if(!tip&&!step)return ''
 const [text]=(tip?questTips[tip]:questJobs[step])(),chest=!tip&&step==='chest'
 const head=tip?'Lưu ý':chest?'Nhiệm vụ hoàn tất':'Nhiệm vụ '+(n+1)+'/'+questRules.steps.length
 return b((chest?'<img src="gs-chest-closed.webp" alt="">':'')+'<span><small>'+head+'</small><b>'+text+'</b></span>'+(tip||chest?'':'<strong>+'+money(questRules.steps[n].silver)+'</strong>')+done,'questGo()','mainQuest'+(chest?' questChest':''))
}
function questGo(){
 const tip=Q.questTip(game),step=Q.questPrompt(game)
 if(tip){
  const act=questTips[tip]()[1]
  if(dispatch({type:'quest-tip',key:tip}))act()
  return
 }
 if(!step)return
 questGuide=step
 questJobs[step]()[1]()
 questLight()
}
function questChestOpen(){chestKind='quest';chestScreen()}
// Bạc bay từ khung về ngân khố khi vừa xong việc.
function questCoin(){
 const from=root.querySelector('.questDone'),to=root.querySelector('.coins')
 if(!from||!to||chestCalm())return
 const a=from.getBoundingClientRect(),z=to.getBoundingClientRect(),coin=Object.assign(new Image(),{src:'gs-silver.webp',className:'questCoin',alt:''})
 coin.style.left=a.left+a.width/2+'px';coin.style.top=a.top+a.height/2+'px'
 document.body.append(coin)
 coin.animate([{transform:'translate(-50%,-50%)',opacity:1},{transform:'translate('+(z.left+z.width/2-a.left-a.width/2)+'px,'+(z.top+z.height/2-a.top-a.height/2)+'px) scale(.5)',opacity:.3}],{duration:800,delay:250,easing:'cubic-bezier(.4,0,.3,1)',fill:'both'}).onfinish=()=>{coin.remove();if(to.isConnected)GSFeedback.light(to)}
}
// Ánh sáng dẫn: tìm đúng một chỗ cần bấm ở bước hiện tại. to là ô đích khi cần kéo.
function questSpot(){
 const at=q=>root.querySelector(q),red=modal.open&&modal.querySelector('.actions .red:enabled')
 const apply=()=>[at('button[onclick="applyTeam()"]')]
 if(questGuide==='week')return modal.open?[modal.matches('.weekPreview')&&red]:[view==='home'&&at('footer .commands .red')]
 if(questGuide==='recruit')return [modal.open?modal.querySelector('.three'):at('footer .commands .red')]
 if(questGuide==='match')return [!modal.open&&['home','squad'].includes(view)&&at('footer .commands .red')]
 if(questGuide==='bench')return [view==='market'&&(modal.open?red:at('.detail .red:enabled'))]
 if(questGuide==='upgrade')return [view==='facility'&&(modal.open?red:at('.estateDetails .jade:enabled')||at('.workshop'))]
 if(questGuide==='retreat')return [view==='facility'&&!modal.open&&([...root.querySelectorAll('.seatLine select')].find(e=>!e.value&&!e.disabled)||at('.workshop button:nth-child('+(facilityKeys.indexOf('tt')+1)+')'))]
 if(view!=='squad'||!draft)return []
 if(questGuide==='plan'){
  const old=Q.TACTIC_PLANS.indexOf(game.tactics.plan)
  if(modal.open)return [modal.matches('.commandRoom')&&(planDraft.tactic===old?modal.querySelector('.planList'):red)]
  return draft.tactic===old?[at('.teamStrategy')]:apply()
 }
 if(modal.open)return []
 const before=changes().team,filled=[...root.querySelectorAll('.cell:not(.vacant)')]
 if(questGuide==='move'){
  if(draft.team.some((id,i)=>id!=null&&before.includes(id)&&before[i]!==id))return apply()
  // Dắt sang ô trống cùng tuyến để không phá thế đội.
  for(const a of filled){const to=[...root.querySelectorAll('.cell.vacant')].find(e=>e.dataset.cell%3===a.dataset.cell%3);if(to)return [a,to]}
  return []
 }
 if(questGuide==='swap'){
  if(draft.team.some(id=>id!=null&&!before.includes(id)))return apply()
  const from=moving!=null?null:at('.reserve[draggable="true"]'),sub=me(moving??+from?.dataset.id)
  const to=filled.find(e=>sub&&roleOf(me(draft.team[e.dataset.cell]))===roleOf(sub))||filled.at(-1)
  return from?[from,to]:moving!=null?[to]:[]
 }
 return []
}
let questHand
function questLight(){
 document.querySelectorAll('.questGlow,.questAim').forEach(e=>e.classList.remove('questGlow','questAim'))
 questHand?.remove();questHand=null
 if(!questGuide||!game||!s)return
 if(questGuide!==Q.questPrompt(game)||chestLive||waiting)return void(questGuide=questGuide===Q.questPrompt(game)?questGuide:null)
 const [el,to]=questSpot()
 if(!el)return
 el.classList.add('questGlow')
 if(!to)return
 to.classList.add('questAim')
 if(chestCalm())return
 const a=el.getBoundingClientRect(),z=to.getBoundingClientRect()
 questHand=Object.assign(document.createElement('i'),{className:'questHand'})
 questHand.style.left=a.left+a.width/2+'px';questHand.style.top=a.top+a.height*.6+'px'
 document.body.append(questHand)
 questHand.animate([{transform:'none',opacity:0},{transform:'none',opacity:1,offset:.15},{transform:'translate('+(z.left+z.width/2-a.left-a.width/2)+'px,'+(z.top+z.height*.6-a.top-a.height*.6)+'px)',opacity:1,offset:.75},{transform:'translate('+(z.left+z.width/2-a.left-a.width/2)+'px,'+(z.top+z.height*.6-a.top-a.height*.6)+'px)',opacity:0}],{duration:1900,iterations:Infinity,easing:'ease-in-out'})
}
// Mọi màn đều vẽ lại bằng innerHTML, nên chỉ cần tìm lại chỗ sáng sau mỗi lần vẽ.
let questTick=0
const questWatch=new MutationObserver(()=>{if(questGuide){cancelAnimationFrame(questTick);questTick=requestAnimationFrame(questLight)}})
for(const el of [root,modal])questWatch.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
addEventListener('resize',questLight)
