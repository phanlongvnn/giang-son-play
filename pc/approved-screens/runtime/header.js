/* One header/nav renderer for all management screens. State remains owned by each bridge. */
(()=>{'use strict';const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));function render(d){const s=d.state,ico=window.GSSharedIcons,icon=k=>ico?.icon(k)||'',nav=[['phu','Phủ','nav.phu'],['doi','Đội hình','nav.doiHinh'],['cho','Chợ','nav.cho'],['giai','Giải đấu','nav.giaiDau'],['co','Cơ sở','nav.coSo'],['tham','Thám Báo','nav.thamBao']];$('.shell').classList.add('gs-header-shell');$('.topbar').innerHTML='<div class="brand">'+d.crestSvg+'<strong>'+esc(s.name.toLocaleUpperCase('vi-VN'))+'</strong></div><div class="runtime-season"><div class="top-season">Mùa '+s.season+' · Tuần '+s.week+'/20</div><ol class="runtime-weeks" aria-label="Lịch 20 tuần">'+d.weekEvents.map(e=>'<li><button class="gs-metric '+(e.week===s.week?'now':'')+' event-'+e.kind+'" data-tip-click data-metric-tip="Tuần '+e.week+' · '+esc(e.name)+'" aria-label="Tuần '+e.week+' · '+esc(e.name)+'">'+e.week+'</button></li>').join('')+'</ol></div><div class="resources"><button type="button" class="resource runtime-finance" data-runtime-finance aria-label="Ngân khố">'+icon('silver')+Number(s.silver).toLocaleString('vi-VN')+' bạc</button><span class="resource">'+icon('league-badge')+esc(d.tierName)+'</span><button class="button gs-metric" data-runtime-export data-metric-tip="Xuất bản lưu" aria-label="Xuất bản lưu">'+icon('save')+'</button><button class="settings gs-metric" data-runtime-settings data-metric-tip="Cài đặt" aria-label="Cài đặt">'+icon('settings')+'</button></div>';
$('.main-nav').innerHTML=nav.map(([id,name,key])=>'<button class="nav-item '+(id===d.screen?'active':'')+'" data-runtime-nav="'+id+'" aria-current="'+(id===d.screen?'page':'false')+'" aria-disabled="'+d.locked.includes(id)+'">'+(ico?.icon(key,id===d.screen?'ink':'ivory')||'')+'<span>'+name+'</span></button>').join('');
const weeks = [...document.querySelectorAll('.runtime-weeks button')];
const current = weeks.find(b => b.classList.contains('now')) || weeks[0];
const event = d.weekEvents.find(e => e.week === s.week);
if (event && s.phase !== 'off') {
 const badge = document.createElement('span');
 badge.className = 'week-name';
 badge.textContent = event.name;
 $('.top-season').append(badge);
}
weeks.forEach((b,i) => {
 b.tabIndex = b === current ? 0 : -1;
 if (b === current) b.setAttribute('aria-current','date');
 if (d.weekEvents[i].week < s.week) b.classList.add('past');
});
const buttons = [...document.querySelectorAll('.main-nav [data-runtime-nav]')];
buttons.forEach((b,i) => {
 const hint = document.createElement('kbd');
 hint.setAttribute('aria-hidden','true');
 const locked = b.getAttribute('aria-disabled') === 'true';
 hint.textContent = locked ? '×' : String(i+1);
 if (!locked) b.setAttribute('aria-keyshortcuts',hint.textContent);
 b.append(hint);
});
const waiting=d.pendingCount??s.roster?.filter(f=>Object.values(f.choices||{}).some(c=>c.selected===null)).length;
function alertBadge(id,label,count,color){
 const b=document.querySelector('[data-runtime-nav="'+id+'"]');if(!b||!count)return;
 const badge=document.createElement('span');badge.title=count+' '+label;
 badge.setAttribute('aria-label',count+' '+label);b.style.position='relative';
 badge.style.cssText='position:absolute;z-index:2;top:4px;right:6px;width:12px;height:12px;background:#ed3034;border:1px solid #ffdd92;border-radius:50%;box-shadow:0 1px 3px #360b05;pointer-events:none';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)badge.animate([{transform:'translateY(0)'},{transform:'translateY(-4px)'}],{duration:540,direction:'alternate',iterations:Infinity,easing:'ease-in-out'});
 b.append(badge);
}
alertBadge('doi','đấu sĩ chờ chọn thẻ',waiting,'#a72220');
alertBadge('cho','nhân tài ở Chợ',d.scoutCount,'#986411');
alertBadge('tham','nhân tài ở Chợ',d.scoutCount,'#986411');
const calendar = $('.runtime-weeks');
calendar.addEventListener('focusin', e => weeks.forEach(b => b.tabIndex = b === e.target ? 0 : -1));
calendar.addEventListener('focusout', e => {
 if (!calendar.contains(e.relatedTarget)) weeks.forEach(b => b.tabIndex = b === current ? 0 : -1);
});
enableArrows(calendar, weeks);
enableArrows($('.main-nav'), buttons);
}
function enableArrows(group,items) {
 group.onkeydown = e => {
  if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
  const i = items.indexOf(e.target);
  if (i < 0) return;
  const index = {ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:items.length-1}[e.key];
  if (!Number.isInteger(index)) return;
  e.preventDefault();
  items[(index+items.length)%items.length].focus({preventScroll:true});
 };
}
function onShortcuts(navigate,primary) {
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||
   e.target.closest('input,select,textarea,[contenteditable]:not([contenteditable=false]),[role=textbox]'))return;
  const nav=/^[1-6]$/.test(e.key),activate=e.key==='Enter'||e.key===' ';
  if(e.repeat&&(activate||e.key==='Escape')){e.preventDefault();return}
  if(!nav&&!activate||document.querySelector('dialog[open]')||!parent.GSManagementShortcuts?.(window))return;
  if(nav){e.preventDefault();if(!e.repeat)navigate(['phu','doi','cho','giai','co','tham'][Number(e.key)-1]);return}
  if(!e.target.closest('button,a[href],summary,[tabindex],[role=button]')&&primary())e.preventDefault();
 });
}
window.GSSharedHeader={render,onShortcuts};})();




