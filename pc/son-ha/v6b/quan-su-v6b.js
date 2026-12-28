'use strict'
// Quân sư trên V6B: dùng chung ../../quan-su.js (main f8f3aed). Chỉ đọc save đang mở để gợi ý, không đổi dữ liệu.
window.GSAdvisorHost={
 get state(){return game},
 busy:()=>!$('#combat').hidden,
 guideTopics:()=>({topics:advisorTopics()}),
 layoutBook:pageAdvisorTopics,
 labs:()=>labMenu()
}
// Chia trang theo chiều cao còn lại sau ô tìm kiếm. Giữ chủ đề đang đọc khi đổi cỡ.
function pageAdvisorTopics(dialog){
 const list=dialog.querySelector('.qs-list'),search=dialog.querySelector('aside input')
 const pager=document.createElement('div')
 pager.className='topicPages'
 pager.innerHTML='<button aria-label="Trang trước">‹</button><span aria-live="polite"></span><button aria-label="Trang sau">›</button>'
 list.after(pager)
 const [prev,label,next]=pager.children
 let pages=[],index=0
 function show(i,select){
  index=i
  pages.forEach((group,j)=>group.forEach(button=>button.hidden=i!==j))
  prev.disabled=i===0
  next.disabled=i===pages.length-1
  label.textContent=(i+1)+' / '+pages.length
  if(select){
   pages[i][0].click()
   if(document.activeElement===document.body||pager.querySelector(':disabled:focus'))(next.disabled?prev:next).focus()
  }
 }
 function measure(){
  const items=Array.from(list.children)
  pager.hidden=!items.length
  if(!items.length)return
  for(const button of items)button.hidden=false
  pages=[[]]
  let used=0,current=0
  const room=list.clientHeight
  for(const button of items){
   const h=button.offsetHeight+parseFloat(getComputedStyle(button).marginBottom)
   if(used&&used+h>room){pages.push([]);used=0}
   pages.at(-1).push(button)
   used+=h
   if(button.getAttribute('aria-pressed')==='true')current=pages.length-1
  }
  show(current,false)
 }
 prev.onclick=()=>show(index-1,true)
 next.onclick=()=>show(index+1,true)
 search.addEventListener('input',measure)
 const observer=new ResizeObserver(measure)
 observer.observe(list)
 dialog.addEventListener('close',()=>observer.disconnect(),{once:true})
 measure()
}
// Cứu trợ phá sản: một lần mỗi ván chơi, chỉ khi bạc xuống âm.
function rescueDialog(){
 pop('Tiền tích góp của quân sư',row('Ngân khố',money(silver()))+row('Sau khi nhận',money(silver()+Q.RESCUE))+note('Quân sư chỉ giúp được một lần.'),act('Để sau','dismiss()')+primary('Nhận '+money(Q.RESCUE),'takeRescue()'))
}
function takeRescue(){if(dispatch({type:'rescue'},'home'))closeModal()}
// Gợi ý mẫu đội hai mùa đầu (chốt 20/12/2026). Chỉ đọc đội mình: đội địch bị che tới khi Thám Báo cấp 4.
// Luật lấy từ 4.800 trận 5v5 cấp 10 và 22: Bảo vệ chủ lực và Đánh hàng sau đều hơn Cân bằng.
function planAdvice(fighters){
 // Phủ lập từ FTUE v3 (coach.active) không nhận gợi ý mẫu đội. Lời này chỉ còn cho save trước đó.
 if(game.coach?.active||game.season>2||!window.GSAdvisor?.enabled||fighters.length!==5||Q.teamSize(game)!==5)return null
 if(game.onboarding?.stage==='preseason'||!['league','cup'].includes(Q.event(game).kind)||game.series?.pending||game.series?.settled)return null
 const count=(...roles)=>fighters.filter(f=>roles.includes(Q.role(f))).length
 const advice=count('tank')>=2?{plan:'protect',why:'Đủ người che cho chủ lực'}
  :count('ranged','mage','siege')>=2?{plan:'backline',why:'Nhiều quân bắn xa, với tới tuyến sau'}
  :{plan:'protect',why:'Ít quân bắn xa, giữ chặt chủ lực'}
 return Q.planOpen(game,advice.plan)?advice:null
}
function advisorTopics(){
 const card=game.roster.map(f=>Q.nextCard(f)).filter(Boolean).sort((a,b)=>a.xp-b.xp)[0]
 return [
  ['Đích đến của mùa','Top 2 giải vòng tròn được thăng hạng. Khung Nhiệm vụ mùa ở Phủ có ba mốc, mỗi mốc hoàn thành tự trả bạc.'],
  ['Tuyển đủ năm người','Bạn có thể bấm Áp dụng để lưu đội hình khi còn thiếu người. Cần đủ 5 đấu sĩ trên sân mới hiện nút Xuất trận. Tuyển tân binh ở Chợ hoặc xếp người dự bị vào ô trống.'],
  ['Đọc chỉ số gốc','Ở Chợ, bấm So sánh để đặt ứng viên cạnh người trong phủ. Tiềm năng quyết định tăng trưởng về sau.'],
  ['Xếp đội','Đặt người chịu đòn phía trước, để chủ lực sau lưng. Chọn người rồi chọn ô hoặc kéo thả. Nhấn Áp dụng để lưu.'],
  ['Gỡ hòa khi thua ván đầu','Giải vòng tròn đánh hai ván. Thắng ván hai lấy lại 1 điểm. Lúc nghỉ, đổi chiến thuật đội rồi Áp dụng. Cúp cần thắng hai ván.'],
  ['Gặp đội hồi máu','Người hồi máu thường đứng tuyến sau. Dùng Đánh hàng sau; nếu đường bị chặn, cho Song Kiếm Vòng sườn.'],
  ['Giữ chủ lực','Nếu chủ lực bị hạ sớm, dùng Bảo vệ chủ lực. Giao Hộ vệ cho quân cận chiến để bớt người truy kích.'],
  ['Chọn đích tấn công','Nỏ hoặc pháp sư phía sau gây sát thương cao thì thử Đánh hàng sau.'],
  ['Mạnh lên giữa các mốc thẻ',card?'Đấu sĩ vẫn tự tăng chỉ số khi lên cấp. Mốc gần nhất còn '+fmt(card.xp)+' XP tới thẻ cấp '+card.level+'. Có thể cải thiện ngay bằng đổi vị trí và hộ vệ.':'Đã hết mốc thẻ. Hãy xem đội hình và vai còn thiếu.'],
  ['Chọn thẻ','Chấm đỏ ở Đội hình báo có thẻ chờ chọn. So ba lựa chọn; thẻ kỹ năng cho biết bậc và hiệu ứng. Đổi cả bộ tốn '+money(gameCost())+', một lần mỗi mốc.'],
  ['Doanh Trại','Tăng sức chứa và XP dự bị từ 15% tới 35%. Tĩnh Thất có 3 ô cho dự bị nhận 80–160% XP. Võ Đường tăng XP trận, Y Quán rút ngắn dưỡng thương.'],
  ['Tìm người theo vai','Thám Báo đưa thêm 5 ứng viên theo vai vào Chợ tuần sau. Làm mới Chợ ngay sẽ thay toàn bộ danh sách.'],
  ['Báo nhân tài','Thám Báo cấp 4 cho chọn ngưỡng tiềm năng và vai. Xem danh sách khớp tại Chợ trước khi sang tuần.'],
  ['Lò Đào Tạo','Mỗi cấp trên 1 cho thêm một người trẻ khi tổng kết mùa. Kiểm chỗ và dự toán lương trước khi nhận.'],
  ['Kho Phủ','Mỗi cấp trên 1 tăng 10% vé sân nhà. Cân nhắc giữa đầu tư công trình và tuyển người.'],
  ['Đề nghị chuyển nhượng','Đề nghị hỏi mua nằm ở Chợ. Đề nghị có hạn, bán xong phải còn đủ người ra sân.'],
  ['Đọc kết tuần','So bạc đầu và cuối tuần ở Ngân khố. Kiểm từng khoản thu chi và người gia nhập, rời phủ.'],
  ['Chợ Gò','Mỗi mùa họp một phiên, tuần 14. Sáu món, mỗi món một cái, giá cao. Để dành bạc từ đầu mùa.'],
  ['Phím tắt',menus.map(([k])=>GSPhim.nhan(k)).join(' ')+' đổi mục. '+GSPhim.nhan('kho')+' mở Nhà kho, '+GSPhim.nhan('book')+' mở Bách khoa, '+GSPhim.nhan('options')+' mở Cài đặt. '+GSPhim.nhan('go')+' bấm nút đỏ ở góc phải, '+GSPhim.nhan('quick')+' đánh nhanh một ván. Esc đóng lớp trên. Đổi phím trong Cài đặt.']
 ]
}
const advisorBook='<svg class="icon" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M2 5Q9 3 16 7q7-4 14-2v22q-7-2-14 2-7-4-14-2ZM5 8v15l9 2V10ZM27 8v15l-9 2V10ZM7 12l5 1v3l-5-1ZM25 12l-5 1v3l5-1Z"/></svg>'
window.GSV6Advisor={
 nav:()=>window.GSAdvisor?b(advisorBook+'Bách khoa '+GSPhim.kbd('book'),'GSAdvisor.book(document)','qsBook','Quân sư · Bách khoa'):'',
 home(){const at=root.querySelector('.village');if(!at||game.season>2)return
  window.GSAdvisor?.home(document,at)
  const tip=at.querySelector('.qs-home span')
  if(!tip)return
  if(Q.canRescue(game)){
   const ribbon=at.querySelector('.qs-home')
   ribbon.hidden=false;ribbon.onclick=e=>{e.stopPropagation();rescueDialog()}
   ribbon.setAttribute('aria-label','Quân sư có tiền giúp phủ')
   ribbon.insertAdjacentHTML('beforeend','<i class="rescueDot"></i>')
   tip.innerHTML='<strong>Phủ đang âm bạc</strong>Bấm để nhận '+money(Q.RESCUE)+' tiền tích góp của quân sư.'
   return
  }
  const hints=game.aiMarket.offers.map(o=>o.fighterName+' · '+priceAdvice(game.roster.find(f=>f.id===o.fighterId),Q.aiOfferPrice(game,o)))
  if(game.academy.includes(null)&&game.roster.some(f=>!f.injury&&!game.lineup.includes(f.id)&&!game.academy.includes(f.id)))hints.push('Tĩnh Thất còn chỗ. Chọn dự bị ở Cơ sở để nhận thêm XP.')
  const i=facilityKeys.findIndex(k=>game.facilities[k]<Q.facilityCap(game,k)&&Q.D.config.inherited.facilities.upgradeCosts[k][game.facilities[k]-1]<=silver()-wage())
  if(i>=0)hints.push('Sau khi giữ lương, còn đủ bạc nâng '+buildings[i]+' lên cấp '+(game.facilities[facilityKeys[i]]+1)+'.')
  for(const hint of hints){const line=document.createElement('small');line.textContent=hint;tip.append(line)}
 },
 practice(){
  const at=root.querySelector('.qsPractice');if(!at||!window.GSAdvisor)return
  GSAdvisor.practice(document,at,drill?drillLine().text:'')
 },
 result(r){const at=modal.querySelector('.actions');if(at&&r?.units?.length)window.GSAdvisor?.result(document,r,at)},
 battle(){
  const training=game.onboarding?.stage==='preseason'
  arenaFrame.v6Lesson=training&&!fastMode&&window.GSAdvisor?.enabled
   ?{token:game.series.pending.token,motion:GSAdvisor.motion,basics:game.onboarding.preseason.index===0}:null
  // Trong ván: T1 dùng chỉ dẫn HUD sẵn có, T2 một dòng quan sát, từ T3 im lặng.
  if(!fastMode&&training&&game.onboarding.preseason.index===1)window.GSAdvisor?.battle(game,$('#combat'))
 }
}
// refresh() của quan-su.js chỉ quét iframe của giao diện chính: đóng Bách khoa thì áp lại mức Quân sư cho dải trên V6B.
document.addEventListener('close',e=>{if(e.target.matches?.('dialog.qs-book')){GSV6Advisor.home();GSV6Advisor.practice()}},true)
