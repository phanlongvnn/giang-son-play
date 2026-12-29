// Read-only advice. The host supplies the current save and owns all gameplay actions.
(()=>{
'use strict';
const rigSrc=new URL('quan-su-rig.js',document.currentScript?.src||location.href).href;
// Host: BQ60App (giao diện chính) hoặc GSAdvisorHost (V6B), cùng cấp state và guideTopics.
const Q=BQGame60, app=()=>window.BQ60App||window.GSAdvisorHost, state=()=>app()?.state;
const media=matchMedia('(prefers-reduced-motion: reduce)');
let mode='all', motion=!media.matches;
try{mode=localStorage.getItem('gs.advice')||mode;motion=(localStorage.getItem('gs.motion')??String(motion))==='true'}catch{}
const esc=v=>String(v??'').replace(/[&<>"]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[k]));
const roles={
 tank:['Tiền tuyến','Đứng chắn hướng địch tiến vào để đồng đội có thời gian ra đòn.','Máu và Giáp giúp trụ lâu hơn.'],
 melee:['Tiền tuyến hoặc trung tuyến','Áp sát đối phương. Đặt gần cánh cần tiếp viện.','Công giúp đánh mạnh hơn. Nếu thường bị hạ sớm, cân nhắc Máu.'],
 ranged:['Hậu tuyến','Bắn từ xa. Đặt sau người chịu đòn cùng làn để tránh bị áp sát.','Ưu tiên Công hoặc Tốc đánh.'],
 support:['Hậu tuyến','Hỗ trợ đồng đội. Hãy giữ khoảng cách với tuyến đầu.','Cân nhắc Máu để có thêm thời gian hỗ trợ.'],
 mage:['Hậu tuyến','Gây sát thương phép. Cần người che chắn khi tích Nộ.','Xem hệ số chiêu trước khi chọn thẻ tăng sát thương.'],
 siege:['Hậu tuyến','Tấn công từ xa, cần bảo vệ hai bên sườn.','Cân nhắc Công hoặc Tốc đánh.']
};
const role=f=>Q.role(f), unit=f=>Q.D.units[f.key]?.displayName||f.key;
function explain(f){
 const r=role(f),[place,why,tip]=roles[r]||roles.melee;
 return [unit(f)+' · '+Q.roles[r],place,why,tip]
}
function goal(s){
 if(s.onboarding?.stage==='preseason')return [...(lessons[s.onboarding.preseason.index]||lessons[0]),3];
 if(s.onboarding?.stage==='chest')return ['Rương lập phủ','Mở rương để đón người thứ tư rồi tuyển tân binh ở Chợ.',1];
 const size=Q.teamSize(s),healthy=s.roster.filter(f=>Q.supported(f)&&!f.injury);
 const waiting=s.roster.filter(f=>Object.values(f.choices||{}).some(c=>c.selected===null));
 if(s.phase==='off')return ['Tổng kết mùa','Xem các quyết định còn chờ trước khi sang mùa.',2];
 if(s.series?.pending)return ['Tiếp tục ván','Đội đã chốt. Tiếp tục ván đang chơi dở.',3];
 if(s.series&&!s.series.settled)return ['Chuẩn bị ván kế','Xem thống kê ván trước rồi điều chỉnh đội hình.',2];
 if(s.onboarding?.rookies?.length&&!s.progress.firstMatch&&s.roster.length<size)return ['Tuyển đủ '+size+' người','Mở Chợ tân binh. So vai còn thiếu, phí ký và lương tuần.',3];
 if(waiting.length)return ['Chọn thẻ · '+waiting.length+' người','Bấm nút Chọn thẻ ở thanh đáy Phủ (hoặc chấm đỏ ở Đội hình) để chọn cho '+waiting[0].name+'.',1];
 const e=Q.event(s);
 if(s.series?.settled||s.side?.receipt||e.kind==='rest')return ['Sang tuần',s.silver<Q.totalWage(s)?'Xem Ngân khố trước khi sang tuần. Bạc hiện có thấp hơn lương một tuần.':'Xem thay đổi trong phủ rồi bấm Sang tuần.',s.silver<Q.totalWage(s)?4:1];
 if(['duel','trio'].includes(e.kind))return ['Lôi Đài','Chọn người dự hoặc bỏ qua tuần đấu phụ.',3];
 if(healthy.length<size)return ['Thiếu quân · '+healthy.length+'/'+size,'Kiểm tra chấn thương và cơ hội tuyển người ở Chợ.',4];
 if(Q.lineup(s).length<size)return ['Bổ sung đội ra sân','Mở Đội hình, đưa người dự bị vào ô trống rồi áp dụng.',4];
 if(s.silver<Q.totalWage(s))return ['Kiểm tra Ngân khố','Bạc hiện có thấp hơn lương một tuần. Xem thu chi trước khi tuyển.',4];
 return ['Xuất trận · '+size+' người','Đội đã sẵn sàng. Kiểm tra vị trí rồi bấm Xuất trận. Đấu sĩ sẽ tự chiến đấu.',0]
}
function report(game){
 const own=game.units.filter(u=>u.side===0),foes=game.units.filter(u=>u.side===1);
 const sum=list=>list.reduce((n,u)=>n+(Number(u.damage)||0),0);
 const lost=own.filter(u=>u.fell),top=own.slice().sort((a,b)=>b.damage-a.damage)[0];
 const member=u=>state().roster.find(f=>f.id===(u.id??u.fighterId));
 const best=top&&member(top);
 const fragile=lost.map(member).find(f=>f&&['support','ranged','mage'].includes(role(f)));
 const lines=['Sát thương ván này · Ta '+sum(own).toLocaleString('vi-VN')+' · Địch '+sum(foes).toLocaleString('vi-VN')];
 if(best&&sum(own)>0)lines.push(best.name+' gây '+Math.round(top.damage*100/sum(own))+'% sát thương của đội.');
 if(own.some(u=>typeof u.fell==='boolean'))lines.push(lost.length+'/'+own.length+' người bên ta bị hạ.');
 lines.push(fragile?fragile.name+' đã bị hạ. Thử bố trí người che chắn cùng làn.':game.outcome==='win'?'Giữ cách bố trí này làm mốc khi gặp đội tương tự.':'So sát thương từng người ở hai bên rồi thử đổi hướng tấn công.');
 return lines
}
const lessons=[
 ['Tự động chiến đấu','Chọn một người rồi vào tập. Đấu sĩ tự đánh. Hết máu sẽ bị hạ, đủ Nộ sẽ tự tung tuyệt kỹ.'],
 ['Phối hợp ba người','Chọn đủ ba người. Quan sát ai đỡ đòn, ai tấn công và ai cần được bảo vệ.'],
 ['Bảo vệ hàng sau','Đưa người đánh xa, hỗ trợ và pháp sư về Hậu tuyến. Thử đặt người đỡ đòn cùng làn phía trước.']
];
const css=new URL('quan-su.css',document.currentScript.src).href;
function style(d){if(!d.querySelector('#qs-css')){const link=d.createElement('link');link.id='qs-css';link.rel='stylesheet';link.href=css;d.head.append(link)}}
const portraits=new Map();
function portrait(canvas,pose){
 portraits.set(canvas,{pose,start:performance.now()});
 startRig()
}
function book(d,entry,pose=3){
 if(d.querySelector('.qs-book[open]'))return;
 style(d);
 const s=state(), dialog=d.createElement('dialog'),old=d.activeElement;
 dialog.className='qs-book';dialog.setAttribute('aria-label','Bách khoa');
 const [title,tip,mood]=goal(s);
 const hostGuide=app()?.guideTopics?.();
 const toEntry=row=>Array.isArray(row)?{title:row[0],group:'QUÂN SƯ ĐẠI VIỆT',lines:row.slice(1)}:{group:'CẨM NANG',lines:[],...row};
 const topics=hostGuide?.replace
  ?[{title:'Việc tiếp theo',group:'QUÂN SƯ ĐẠI VIỆT',lead:title,lines:[tip],mood},...hostGuide.topics.map(toEntry)]
  :[['Việc tiếp theo',title,tip],...lessons,...Object.entries(roles).map(([key,lines])=>[Q.roles[key],...lines]),
   ['Đọc chỉ số','Máu là sức chịu đựng. Công tăng sát thương. Giáp giảm sát thương nhận vào. Tốc đánh là số đòn mỗi giây.','Nộ dùng để tung tuyệt chiêu. XP giúp lên cấp. Chấm đỏ báo có thẻ đang chờ.'],
   ...(hostGuide?.topics||[]).map(([name,text])=>[name,text])].map(toEntry);
 if(entry){
  const item=toEntry(entry);
  const same=topics.findIndex(row=>row.title===item.title);
  if(same>=0)topics.splice(same,1);
  topics.unshift(item)
 }
 const groups=[...new Set(topics.map(t=>t.group).filter(g=>g&&g!=='QUÂN SƯ ĐẠI VIỆT'))];
 dialog.innerHTML='<header><strong>Bách khoa</strong>'+(app()?.labs?'<button data-labs>Luyện tập</button>':'')+'<button data-close aria-label="Đóng Bách khoa">Đóng ×</button></header><div class="qs-layout"><aside><input type="search" aria-label="Tìm chủ đề" placeholder="Tìm chủ đề, cơ chế, phím…">'+(groups.length>1?'<select class="qs-cat" aria-label="Lọc nhóm chủ đề"><option value="">Tất cả mục</option>'+groups.map(g=>'<option value="'+esc(g)+'">'+esc(g)+'</option>').join('')+'</select>':'')+'<div class="qs-list"></div></aside><article><canvas width="320" height="320" aria-hidden="true"></canvas><small>QUÂN SƯ ĐẠI VIỆT</small><h2></h2><div class="qs-copy"></div></article></div><footer><label>Quân sư <select><option value="all">Đồng hành</option><option value="warn">Gợi ý</option><option value="off">Tự do</option></select></label><label><input type="checkbox"> Chuyển động</label></footer>';
 const find=q=>dialog.querySelector(q),list=find('.qs-list'),search=find('aside input'),cat=find('.qs-cat'),canvas=find('canvas');
 function renderCopy(t){
  let html='';
  if(t.lead)html+='<p class="qs-lead">'+esc(t.lead)+'</p>';
  if(t.lines?.length)html+=t.lines.filter(Boolean).map(x=>'<p>'+esc(x)+'</p>').join('');
  if(t.points?.length)html+='<ul class="qs-points">'+t.points.map(p=>Array.isArray(p)?'<li><b>'+esc(p[0])+'</b><span>'+esc(p[1])+'</span></li>':'<li><span>'+esc(p)+'</span></li>').join('')+'</ul>';
  if(t.keys?.length)html+=t.keys.map(sec=>'<h3>'+esc(sec.head)+'</h3><div class="qs-kgrid">'+sec.items.map(([k,v])=>'<div><kbd>'+esc(k)+'</kbd><span>'+esc(v)+'</span></div>').join('')+'</div>').join('');
  return html;
 }
 function pick(i){
  const t=topics[i];
  find('article small').textContent=t.group||'QUÂN SƯ ĐẠI VIỆT';
  find('h2').textContent=t.title;
  find('.qs-copy').innerHTML=renderCopy(t);
  find('article').scrollTop=0;
  for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.id===i));
  portrait(canvas,i===0?(entry?pose:mood):3)
 }
 const normalize=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
 const searchable=t=>[t.title,t.group,t.lead,...(t.lines||[]),...(t.points||[]).flat(),...(t.keys||[]).flatMap(s=>[s.head,...s.items.flat()])].filter(Boolean).join(' ');
 function filter(){
  list.replaceChildren();
  const q=normalize(search.value.trim()),g=cat?.value||'';
  let lastGroup='';
  topics.forEach((row,i)=>{
   if(g&&row.group!==g)return;
   if(q&&!normalize(searchable(row)).includes(q))return;
   if(!g&&groups.length>1&&row.group&&row.group!=='QUÂN SƯ ĐẠI VIỆT'&&row.group!==lastGroup){
    lastGroup=row.group;
    const h=d.createElement('div');h.className='qs-group';h.textContent=row.group;list.append(h);
   }
   const b=d.createElement('button');b.textContent=row.title;b.dataset.id=i;b.onclick=()=>pick(i);list.append(b)
  });
  const first=list.querySelector('button');
  if(first)pick(+first.dataset.id);else {
   list.textContent='Không tìm thấy chủ đề.';find('article small').textContent='QUÂN SƯ ĐẠI VIỆT';find('h2').textContent='Thử từ khóa khác';find('.qs-copy').innerHTML='<p>Ví dụ: phong độ, tuyệt học, vân du, phím tắt hoặc cơ sở.</p>'
  }
 }
 d.body.append(dialog);
 dialog.addEventListener('keydown',e=>e.stopPropagation(),true);
 find('[data-close]').onclick=()=>dialog.close();
 if(find('[data-labs]'))find('[data-labs]').onclick=()=>app().labs();
 search.oninput=filter;
 if(cat)cat.onchange=filter;
 const setting=find('footer select'),anim=find('footer input');setting.value=mode;anim.checked=motion;
 setting.onchange=anim.onchange=()=>{
  mode=setting.value;motion=anim.checked;
  try{localStorage.setItem('gs.advice',mode);localStorage.setItem('gs.motion',motion)}catch{}
  for(const item of portraits.values())item.last=null;
  refresh();startRig()
 };
 const tab=!entry&&d.querySelector('.qs-nav');
 const clean=[];
 dialog.onclose=()=>{
  clean.forEach(fn=>fn());dialog.remove();portraits.delete(canvas);
  if(old?.isConnected)old.focus({preventScroll:true});
  startRig()
 };
 if(tab){
  const nav=tab.closest('.main-nav'),active=nav.querySelector('.active');
  const resize=()=>dialog.style.top=nav.getBoundingClientRect().bottom+6+'px';
  const leave=e=>{
   if(e.type==='keydown'&&e.key!=='Escape')return;
   if(e.type==='keydown'){e.preventDefault();e.stopImmediatePropagation()}
   if(e.target.closest?.('.qs-nav'))return;
   dialog.close()
  };
  const blocked=[...nav.parentElement.children].filter(el=>el!==nav&&!el.inert&&!el.contains(dialog));
  blocked.forEach(el=>el.inert=true);
  active?.classList.remove('active');tab.classList.add('active');tab.setAttribute('aria-current','page');
  active?.removeAttribute('aria-current');
  dialog.classList.add('qs-page');dialog.show();resize();
  const win=d.defaultView;
  win.addEventListener('keydown',leave,true);nav.addEventListener('click',leave,true);win.addEventListener('resize',resize);
  clean.push(()=>{
   blocked.forEach(el=>el.inert=false);
   tab.classList.remove('active');tab.removeAttribute('aria-current');active?.classList.add('active');active?.setAttribute('aria-current','page');
   win.removeEventListener('keydown',leave,true);nav.removeEventListener('click',leave,true);win.removeEventListener('resize',resize)
  })
 }else dialog.showModal();
 filter();app()?.layoutBook?.(dialog);search.focus()
}
function ribbon(d,host,kind,title,line,mood,entry){
 style(d);
 let b=host.querySelector('.qs-ribbon');
 if(!b){b=d.createElement('button');b.type='button';b.className='qs-ribbon qs-'+kind;host.append(b)}
 b.hidden=mode==='off'||(mode==='warn'&&![2,4].includes(mood)&&kind!=='practice');
 b.innerHTML='<canvas width="232" height="232"></canvas><span><strong>'+esc(title)+'</strong>'+esc(line)+'</span>';
 b.onclick=e=>{e.stopPropagation();book(d,entry||[title,line],mood)};
 if(!b.hidden)portrait(b.firstChild,mood)
}
function home(d,at){
 const host=at||d.querySelector('.phu-scene'),s=state();if(!host||!s)return;
 const [title,line,mood]=goal(s);
 ribbon(d,host,'home',title,line,mood)
}
function practice(d,at,step){
 const s=state(),i=s?.onboarding?.preseason?.index,host=at||d.querySelector('.art-practice-footer');
 if(!host||!lessons[i])return;
 const [title,line]=lessons[i];
 // step: một gợi ý đúng bước do host đưa vào (V6B). Không có thì dùng lời chung của bài.
 ribbon(d,host,'practice',title,step||['Đấu sĩ tự đánh và tự tung chiêu khi đủ Nộ.','Xem vai trò của ba người trong đội.','Giữ người đánh xa ở Hậu tuyến.'][i],i===2?2:3,
 [title,line,...s.roster.map(f=>explain(f).slice(0,3).join(' · ')),host.querySelector('span')?.textContent]);
 host.classList.toggle('qs-guided',mode!=='off')
}
function result(d,game,at){
 const host=at||d.querySelector('#tabs');
 if(!host||!game?.units?.length)return;
 const b=d.createElement('button');b.type='button';b.className='qs-result';style(d);
 b.innerHTML='<canvas width="160" height="160"></canvas>Phân tích ván';
 const mood=game.outcome==='win'?5:game.outcome==='lose'?4:2;
 b.firstChild.hidden=mode==='off'||(mode==='warn'&&mood===5);
 b.onclick=()=>book(d,['Nhìn lại ván đấu',...report(game)],mood);
 host.querySelector('.qs-result')?.remove();host.append(b);portrait(b.firstChild,mood)
}
function refresh(){
 for(const frame of document.querySelectorAll('iframe[id^="approved-"]')){
  const d=frame.contentDocument;if(!d)continue;
  if(d.querySelector('.phu-scene'))home(d);
  if(d.querySelector('.art-practice-footer'))practice(d);
  const btn=d.querySelector('.qs-result');if(btn)btn.firstChild.hidden=mode==='off'||(mode==='warn'&&portraits.get(btn.firstChild)?.pose===5)
 }
}
document.addEventListener('load',e=>{if(e.target.id==='approved-preseason')practice(e.target.contentDocument)},true);
function battle(s,host){
 const o=s.onboarding;
 if(o?.stage!=='preseason'||mode!=='all')return;
 const tips=['Thanh máu giảm khi trúng đòn. Đủ Nộ, đấu sĩ tự tung tuyệt kỹ.',
 'Quan sát người chắn phía trước và người gây sát thương phía sau.',
 'Hãy xem Đô Vật tiếp cận ai trước khi đổi cách xếp đội.'];
 const line=tips[o.preseason.index];if(!line)return;
 host.querySelector('.qs-battle')?.remove();
 const note=document.createElement('div');note.className='qs-battle';
 note.style.cssText='position:absolute;z-index:1;top:9%;left:50%;transform:translateX(-50%);max-width:70%;padding:5px 14px;color:#fff3cd;background:#103c31e8;border:1px solid #d6b571;border-radius:6px;font:clamp(15px,1.4vw,23px)/1.3 GS,serif;pointer-events:none;text-align:center';
 note.textContent=line;host.append(note);
 setTimeout(()=>note.remove(),5500)
}
window.GSAdvisor={book,home,practice,result,battle,explain,portrait,get mode(){return mode},get motion(){return motion},get enabled(){return mode==='all'}};


let renderer,inflight,frame,rigWatch;
function loadRigScript(){
 if(typeof window.GSAdvisorRig==='function')return Promise.resolve(window.GSAdvisorRig);
 return new Promise((ok,no)=>{
  const s=document.createElement('script');s.src=rigSrc;s.async=true;
  s.onload=()=>typeof window.GSAdvisorRig==='function'?ok(window.GSAdvisorRig):no(Error('GSAdvisorRig missing'));
  s.onerror=no;document.head.append(s);
 });
}
function ensureRigWatch(){
 if(rigWatch)return;
 const cb=document.getElementById('combat');
 if(!cb)return;
 rigWatch=new MutationObserver(()=>{if(cb.hidden&&portraits.size)startRig()});
 rigWatch.observe(cb,{attributes:true,attributeFilter:['hidden']});
}
function startRig(){
 ensureRigWatch();
 if(renderer){if(!frame)frame=requestAnimationFrame(tick);return}
 inflight??=loadRigScript().then(fn=>fn()).then(fn=>{renderer=fn;startRig()}).catch(()=>{inflight=null;console.warn('Không tải được chân dung Quân sư')})
}
function tick(now){
 frame=0;let active=false;
 if(document.hidden||document.querySelector('#combat:not([hidden]),#combat-layer:not([hidden])')){return}
 for(const [canvas,item] of portraits){
  const win=canvas.ownerDocument.defaultView,fe=win?.frameElement;
  if(!canvas.isConnected||!win||(fe&&!fe.isConnected)||win.document!==canvas.ownerDocument){portraits.delete(canvas);continue}
  if(!canvas.getClientRects().length||(fe&&(!fe.getClientRects().length||fe.id.startsWith('approved-cached-'))))continue;
  if(!canvas.closest('dialog')&&canvas.ownerDocument.querySelector('dialog[open]')){active||=motion;continue}
  if(fe?.id!=='approved-result'&&app()?.busy?.()){active||=motion;continue}
  if(item.last!=null&&(!motion||now-item.last<48)){active||=motion;continue}
  const t=(now-item.start)/1000;
  renderer(canvas,item.pose,motion,t%6);item.last=now;active||=motion
 }
 if(active)startRig()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&portraits.size)startRig()});
})();
