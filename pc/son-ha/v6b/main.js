'use strict'
const buildings=['Doanh Trại','Thám Báo','Lò Đào Tạo','Kho Phủ','Tĩnh Thất','Chợ','Võ Đường','Y Quán']
const usage=['12 chỗ trong phủ, dự bị nhận một phần XP.','Từ cấp 4 được xem từng người của đội đối phương.','Đào tạo người trẻ cho mùa tới.','Cất giữ bạc của phủ.','Ba ô tập cho dự bị.','Sáu suất cho kỳ chợ mới.','Tăng kinh nghiệm thi đấu.','Hỗ trợ người dưỡng thương.']
let pick=0
function building(i){pick=i;go('facility')}

function calendar(){
 const weeks=Array.from({length:20},(_,i)=>b(`${i+1}<small>${({4:'Đấu đơn',9:'Đấu ba',14:'Trấn Thủ',18:'Tứ kết',19:'Bán kết',20:'Chung kết'})[i+1]||'Vòng tròn'}</small>`,`weekInfo(${i+1})`,i+1===s.week?'picked':'')).join('')
 pop('Mùa 1 · Lịch thi đấu',`<div class="calendar">${weeks}</div>`,closeButton(),'wide')
}
function weekInfo(w){
 const event=({4:'Lôi Đài Đơn · 1v1',9:'Lôi Đài Ba · 3v3',14:'Trấn Thủ · 5 đợt'})[w]||(w>=18?'Cúp Quốc gia · Thắng hai ván đi tiếp':'Giải Làng · Hai ván tính điểm')
 pop('Tuần '+w,h(event)+note(w===s.firstWeek?'Tuần chơi thử · Phủ '+(s.closing?.opponent||rival()):'Ngoài tuần chơi thử.'),b('Lịch mùa','calendar()'),'',calendar)
}

function clubInfo(i){pop('Phủ '+clubs[i],`<div class="line">${crest(i)} Đây là phủ khác trong giải. Chỉ do thám đối thủ của tuần chơi thử.</div>`)}

function crests(){
 pop('Huy hiệu Long Vân',`<div class="crests">${BQCrest.APPROVED.map(c=>b(BQCrest.svg(c.id,'seal')+`<span>${c.name}</span>`,`chooseCrest('${c.id}')`,s.crest===c.id?'picked':'')).join('')}</div>`+note('Huy hiệu dùng trong tuần thử, giữ khi đổi kịch bản.'),closeButton(),'wide')
}
function chooseCrest(id){s.crest=id;s.rev++;save();render()}
function saves(){
 pop('Bản lưu riêng · V6B',row('Tuần',s.week)+row('Bạc',money(silver()))+row('Tự lưu',memoryOnly?'Chỉ trong phiên':'Trên trình duyệt này')+note('V6B tự lưu sau mỗi bước đã chốt. Tải lại để tiếp tục. Bản nháp xếp quân chưa áp dụng sẽ mất. Dữ liệu game chính được giữ riêng.'),b(s.motion?'Tắt chuyển động':'Bật chuyển động','s.motion=!s.motion;save();saves()')+green('Đã hiểu','dismiss()'))
}
// Local review notes stay in this tab and are scoped to the current run.
const testKey=slot+'.review'
const flags=['Đi sai màn','Bấm nhầm','Phải hỏi']
let logbook
function book(){
 if(logbook?.run===s.run)return logbook
 try{logbook=JSON.parse(sessionStorage.getItem(testKey))}catch{}
 if(logbook?.run!==s.run)logbook={run:s.run,clicks:0,flags:[]}
 return logbook
}
function keepBook(){
 try{sessionStorage.setItem(testKey,JSON.stringify(logbook))}catch{}
}
function trackReview(i){
 const data=book()
 if(i<0)data.flags.pop()
 else data.flags.push({i,at:data.clicks,view,phase:s.phase})
 keepBook()
 showReview()
}
function screenLabel({phase,view}){
 return ({battle:'Trong ván',break:'Nghỉ giữa ván',result:'Kết quả'})[phase]||
 menus.find(m=>m[0]===view)?.[1]||'Phủ'
}
function showReview(){
 const data=book()
 const buttons=flags.map((name,i)=>b(name+' · '+data.flags.filter(f=>f.i===i).length,'trackReview('+i+')')).join('')
 const lines=data.flags.slice(-5).reverse().map(f=>row(screenLabel(f)+' · Sau '+Number(f.at)+' lần bấm',flags[f.i])).join('')
 pop('Ghi nhận khi thử',row(scenarios[s.scenario][0],data.clicks+' lần bấm')+
 note('Đánh dấu vấn đề ở '+screenLabel({phase:s.phase,view})+'. Chỉ tính lần bấm nút trong game, bỏ qua bảng thử, phím tắt và kéo thả.')+
 '<div class="three">'+buttons+'</div>'+tag('Năm dấu gần nhất')+(lines||note('Chưa có đánh dấu.'))+
 note('Chỉ lưu trong tab này. Chơi lại hoặc đổi kịch bản sẽ bắt đầu lượt ghi mới.'),
 b('Hoàn tác dấu cuối',data.flags.length?'trackReview(-1)':'')+green('Về kịch bản','review()'),'wide review',review)
}
document.addEventListener('click',e=>{
 if(typeof isCampaign!=='undefined'||e.detail!==1||!e.target.closest('button:enabled')||e.target.closest('.test,dialog.review'))return
 book().clicks++
 keepBook()
},true)
function review(){
 const cases=scenarios.map(([n,desc],i)=>b(`${n}<small>${desc}</small>`,`resetPrompt(${i})`,i===s.scenario?'picked':'')).join('')
 pop('V6B · Một tuần ở Long Vân',`<div class="two">${cases}${b('Chơi lại tuần này<small>Đặt lại tình huống đang chọn</small>',`resetPrompt(${s.scenario})`,'jade')}</div>`+
 `<div class="pair"><span>Thử quyền xem · Thám Báo cấp ${s.scout}</span><div class="line">${[1,2,3,4,5].map(i=>b('Cấp '+i,`setScout(${i})`,s.scout===i?'picked':'')).join('')}</div></div>`+
 note('Mở bằng M · Phím 1–6 chuyển mục · Space tạm dừng · Esc quay lại. Trận và tài chính dùng dữ liệu thử. Chọn tình huống mới sẽ thay tuần hiện tại.'),b('Ghi nhận khi thử','showReview()')+green('Tiếp tục tuần này','dismiss()'),'wide review')
}
function resetPrompt(i){ask('Bắt đầu lại?',h(scenarios[i][0])+note('Sẽ thay bản lưu V6B, bỏ bản nháp và ghi nhận lượt này. Không ảnh hưởng game chính.'),'Bắt đầu',`resetRun(${i})`,review);modal.classList.add('review')}
function resetRun(i){
 clearFilters();const motion=s.motion
 s=seed(i,s.crest);s.motion=motion
 save();view='home';clearEdit();render()
}
function setScout(l){s.scout=l;s.rev++;save();render();toast('Thám Báo cấp '+l)}
function render(){
 cancelAnimationFrame(raf);closeModal();$('#toast').hidden=true
 if(s.phase==='battle')return arena()
 if(['break','result'].includes(s.phase))return fightReport()
 ;({home,squad,market,league,facility,scouts})[view]()
}
document.addEventListener('focusin',hint)
document.addEventListener('mouseover',hint)
document.addEventListener('mouseout',e=>{if(tipSource&&!tipSource.contains(e.relatedTarget))hideHint()})
document.addEventListener('focusout',hideHint)
document.addEventListener('pointerdown',hideHint)
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
document.addEventListener('keydown',e=>{
 if(e.repeat&&['Enter',' ','Escape'].includes(e.key)){e.preventDefault();return}
 if(!modal.open&&document.querySelector('dialog[open]:not(#popup)'))return // Phân xử, khế ước, thư… tự giữ phím của mình.
 const cellNode=e.target.closest('[data-cell]')
 if(cellNode&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!modal.open&&e.key.startsWith('Arrow')){
  e.preventDefault()
  const i=Number(cellNode.dataset.cell)
  const delta={ArrowUp:-3,ArrowDown:3,ArrowLeft:i%3?-1:0,ArrowRight:i%3===2?0:1}[e.key]
  $('[data-cell="'+(i+delta)+'"]')?.focus()
  return
 }
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.matches('input,textarea,select'))return
 if(e.key==='Escape'){
  e.preventDefault()
  if(!modal.open&&(dragged!=null||moving!=null)){stopDrag();moving=null;squad();return}
  if(!$('#hint').hidden){hideHint();return}
  if(modal.open){tapSound(null,'dong');return dismiss()}
  if(s.phase==='battle')return pauseRound()
  if(view!=='home'){tapSound(null,'dong');return go('home')}
  return
 }
 if(modal.open||dragged!=null||e.target.matches('select,input,textarea'))return
 const viec=GSPhim.viec(e)
 if(viec==='pvp'&&$('nav .rankNav')){e.preventDefault();pressShortcut($('nav .rankNav'));return}
 if(viec==='options'){e.preventDefault();tapSound();return review()}
 if(viec==='book'&&window.GSAdvisor&&!['battle','break','result'].includes(s.phase)){e.preventDefault();tapSound();return GSAdvisor.book(document)}
 if(viec==='quick'){const quick=$('footer .quick:enabled');if(quick){e.preventDefault();pressShortcut(quick)}return}
 if(menus.some(([k])=>k===viec)&&!['battle','break','result'].includes(s.phase)){e.preventDefault();tapSound(null,'tab');return go(viec)}
 if(e.key===' '&&s.phase==='battle'&&!e.target.closest('button')){e.preventDefault();return pauseRound()}
 if(viec==='go'){e.preventDefault();pressShortcut($('footer .red:enabled'))}
})
setInterval(()=>{
 if(document.hidden)return
 all('.actor:not([hidden])').forEach((el,j)=>{
 const key=el.dataset.unit,[,,d,n]=idle[key]||marketIdle[key]||[384,384,2,32]
 const t=s.phase==='battle'?elapsed:performance.now()
 const frame=s.motion?Math.floor((t+j*231)*n/d/1000)%n:0
 if(el.classList.contains('combatIdle')){el.style.backgroundPosition=(frame%6*20)+'% '+(Math.floor(frame/6)*20)+'%';return}
 el.style.backgroundPosition=`${frame%8*100/7}% ${Math.floor(frame/8)*100/3}%`
 })
},66)
if(typeof isCampaign==='undefined'){
window.addEventListener('storage',e=>{
 if(e.key!==slot)return
 const updated=readSave()
 if(updated&&(updated.run!==s.run||updated.rev!==s.rev)){
 s=updated;view='home';clearEdit();render();toast('Đã đồng bộ từ tab khác')
 }
})
if(!readSave()){s.motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;save()}
clearEdit();render()
}

document.addEventListener('click',e=>{
 if(e.detail>1&&e.target.closest('button')&&!e.target.closest('[onclick="speedUp()"]')){
  e.stopImmediatePropagation();e.preventDefault()
 }
},true)
// Warm the existing art after the first screen. Do not block play on optional images.
window.addEventListener('load',()=>{
 const urls=[...units.map(art),...Object.values(GSHomeTeamLogos).map(x=>'../../../pc/approved-home/'+x),
 ...['bamboo','carp','crane','phoenix','tiger','tortoise'].map(x=>'../../../pc/approved-ui/lap-phu-20261211/crest-art/'+x+'.webp')]
 urls.forEach(url=>{const img=new Image();img.fetchPriority='low';img.src=url})
})
