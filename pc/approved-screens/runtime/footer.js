/* Shared footer presentation; screen bridges retain all actions and state. */
(()=>{'use strict';const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));function render(d,{home=false,count}={}){const icon=k=>GSSharedIcons.icon(k),size=count??BQGame60.lineup(d.state).length;document.querySelector('.shell').classList.add('gs-footer-shell');document.querySelector('.footer').innerHTML='<div class="footer-info"><span class="footer-part">'+icon('league-badge')+'<strong>'+esc(d.footerLabel)+' · '+esc(d.tierName)+'</strong></span><span class="footer-part footer-team">'+icon('team')+'<span>'+size+'/5</span></span></div><div class="footer-actions">'+(home?'<button class="button" data-runtime-tasks>Mục tiêu mùa · '+(d.taskProgress||0)+'/3</button>':'<button class="button" data-runtime-nav="phu">Về phủ</button>')+'<button class="button red launch" data-runtime-primary '+(d.primary.disabled?'disabled':'')+' title="'+esc(d.primary.why||d.primary.text)+'">'+esc(d.primary.text)+' ▸</button></div>';
if(home&&size===5)document.querySelector('.footer-team').hidden=true;
if(home&&d.primary.quick&&size===5&&!d.primary.disabled){
 const fast=document.createElement('button');fast.type='button';fast.className='button';
 fast.dataset.homeFast='';fast.textContent='Đấu nhanh';fast.title='Tính kết quả một ván · vẫn được đổi chiến thuật giữa các ván';
 document.querySelector('.footer .launch').before(fast);
}
const team = document.querySelector('.footer .footer-team');
if (size < 5 && (home || d.state.phase === 'season') && !d.locked.includes('doi') && d.screen !== 'doi' && !d.sideInfo) {
 const fix = document.createElement('button');
 fix.type = 'button';
 fix.className = 'fill-team';
 fix.dataset.runtimeNav = 'doi';
 fix.setAttribute('aria-label','Đội ra sân có '+size+' trên 5 người. Mở Đội hình');
 fix.append(...team.childNodes);
 team.append(fix);
}
if(d.guide){
 const info=document.querySelector('.footer-info'),guide=document.createElement('button');
 guide.className='button guide-step';guide.dataset.guide=d.guide;
 guide.textContent='Hướng dẫn · '+d.guideLabel;info.prepend(guide);
 if(d.guide==='firstMatch')document.querySelector('.footer .launch').classList.add('guide-launch')
 }}window.GSSharedFooter={render};})();


