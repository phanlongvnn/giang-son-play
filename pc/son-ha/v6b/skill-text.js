;/* Presentation only: preserve the supplied skill values and wording. */
(()=>{'use strict';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Shared by season and Võ Đường. Keep labels and numbers exactly as supplied.
const amount=String.raw`[+−-]?\d+(?:[.,]\d+)?(?:\s*[–/-]\s*\d+(?:[.,]\d+)?)*`;
const pct=amount+'%';
const hp='(?:máu|HP)(?: tối đa)?';
const effects=[
 ['rule','(?:dưới|trên|còn dưới|ít hơn|từ|đủ) (?:nửa máu|'+pct+'(?: '+hp+')?)|ít máu nhất|thấp máu nhất|nhiều máu nhất|'+pct+' (?:máu|HP) mất'],
 ['good','(?:giảm |[-−])'+pct+' hồi chiêu|giảm sát thương nhận|tăng tốc độ|(?:hút|hồi|hồi ngay|hồi thêm|hồi lại|hồi phục|hút máu) '+pct+'(?: thành máu| '+hp+'| sát thương thành máu)?|hồi máu|hút máu|hồi xong ngay|hồi chiêu nhanh hơn|hồi nhanh hơn|hồi phục|lá chắn|khiên(?: hấp thụ)?|miễn (?:nhiễm|thương|choáng|khống chế)|bất tử|không thể (?:ngã|gục|bị hạ)|thanh tẩy|gỡ (?:mọi trạng thái xấu|khống chế|trạng thái xấu)|hăng|đánh nhanh (?:gấp đôi|thêm '+pct+')|tăng (?:tốc đánh|tốc chạy|tốc độ đánh|giáp)(?: '+pct+')?|giảm '+pct+' (?:sát thương|damage) (?:nhận|phải nhận)|giảm sát thương (?:nhận|phải nhận)|nhận ít hơn '+pct+' sát thương'],
 ['bad','phá '+amount+' giáp|giảm hồi máu|giảm tốc đánh|giảm tốc chạy|phá giáp|giảm giáp|choáng|khựng|thiêu đốt|chảy máu|khiêu khích|hất tung|đẩy lùi|làm chậm(?: di chuyển)?|giữ chân|trói chân|câm lặng|đánh dấu|cháy|ghim|chậm|yếu|kết liễu|mất nộ|phá khiên|trúng độc|suy yếu|khống chế'],
 ['time',amount+String.raw`\s*(?:giây|phút|giờ|px|bước|tầm|s)|nửa giây`],
 ['rule',amount+String.raw`\s*nộ|(?:đầy|hết) nộ`],
 ['hit','(?:mỗi nhát|một đòn|mỗi mũi|gây|phản|đâm|chém|lan|nổ|kết vùng) '+pct+'(?: (?:đòn|công|sát thương|damage))?|'+pct+' (?:đòn|công|sát thương|damage|sức chiêu)(?: gốc)?|sát thương (?:vật lý|phép|chuẩn)|chí mạng'],
 ['value',amount+String.raw`(?:%|(?:\s*(?:tầng|lần|nhát|mũi|mục tiêu|địch|người|đòn|giáp)))?`]
];
const tokens=new RegExp('(?<![\\p{L}\\p{N}_])(?:'+effects.map(([,rule])=>'('+rule+')').join('|')+')(?![\\p{L}\\p{N}_])','giu');
function numberRole(text,at,value){
 const left=text.slice(Math.max(0,at-60),at).split(/[;:!?·\n]|[.,] /).pop();
 if(value.includes('%')&&/(?:chưa có dấu: |mỗi nhát |gây thêm |đòn thường thêm )$/iu.test(text.slice(0,at)))return 'hit';
 if(/(?:giảm hồi máu|giảm tốc)/iu.test(left))return 'bad';
 if(/(?:hồi|hút|khiên|tăng tốc|hồi phục|giảm sát thương|giảm đòn|tăng giáp|che chắn)/iu.test(left))return 'good';
 if(/(?:chậm|yếu|phá \d|giảm tốc|giảm giáp|phá giáp|giảm hồi máu)/iu.test(left))return 'bad';
 if(value.includes('%')&&/(?:công|nhát|đòn|đánh|đâm|chém|gây|sát thương|mũi|phản|địch quanh|quật|bổ|nổ|lan|nhảy|kết)/iu.test(left))return 'hit';
 return 'rule'
}
function highlight(value){
 const text=window.gsLocale?.text(String(value??''))??String(value??''),parts=[];let end=0;
 for(const match of text.matchAll(tokens)){
  const word=match[0],i=match.index;
  let role=effects[match.slice(1).findIndex(x=>x!==undefined)][0];
  if(role==='value')role=numberRole(text,i,word);
  if(role==='hit'&&/(?:giảm|chặn|đỡ|hồi|hút|hấp thụ|nhận ít hơn) $/iu.test(text.slice(0,i)))role='good';
  const tight=word.length<=13||/^\d+(?:[.,]\d+)? ?(?:s|px|giây|nộ)$/iu.test(word);
  parts.push(escape(text.slice(end,i)),'<strong class="sk-mark sk-'+role+(tight?' sk-tight':'')+'">'+escape(word)+'</strong>');
  end=i+word.length
 }
 parts.push(escape(text.slice(end)));return parts.join('')
}

function render(tip,skill){
 const name=String(skill.name??''),body=String(skill.description??'').replace(/\*/g,''),cost=/\((\d+(?:[.,]\d+)?\s*(?:s|giây|nộ))\)\s*$/i.exec(name);
 const heading=cost?name.slice(0,cost.index).trim():name;
 const lines=(window.gsLocale?.text(body)||body).split(/\n+/).flatMap(line=>line.length>240?line.split(/(?<=[.;])\s+(?=[^\d])/u):[line]);
 tip.classList.add('gs-skill-tooltip');
 tip.innerHTML='<div class="gs-skill-heading">'+escape(heading)+'</div>'+(cost?'<div class="gs-skill-meta"><span>'+(/nộ/i.test(cost[1])?'Nộ cần':'Hồi chiêu')+'</span>'+highlight(cost[1])+'</div>':'')+'<div class="gs-skill-label">Hiệu ứng</div><div class="gs-skill-body">'+lines.map(line=>'<p>'+highlight(line)+'</p>').join('\n')+'</div>';
 tip.scrollTop=0;
}
const kheKit=['Bảo Kiếm: Đánh thường hai nhát 50% và 60% Công. Mỗi nhát phá 2,5 giáp trong 4 giây, tối đa 30.','Liên Kiếm (6 giây): Ba nhát 65%, 80% và 115% Công.','Hồng Ảnh Xuyên Trận (80 nộ): Lướt qua từng địch, gây 90% Công, lan 40% và kết vùng 120%.'];
const heading=s=>escape(s).replace(/\([\d.,]+\s*(?:s|giây|nộ)\)$/iu,m=>highlight(m));
window.GSSkillTooltip={render,highlight,heading,kheKit};
})();

function kitText(c){
 // 18/12: đọc đúng baseKitSnapshot của game60-data cho mọi class (bỏ mô tả Cung Thủ viết cứng đã cũ), bỏ câu ghi chú thiết kế như kitLines của giao diện main
 return c.baseKitSnapshot.slice(0,3).map(line=>{
  const clean=line.split('*VFX')[0].replaceAll('*','').replace(/^- /,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').trim().replaceAll('damage','sát thương')
  return clean.split(/(?<=[.;])\s+/).filter(x=>!/approved\.|Đã chốt|file chủ|Bộ số|áp thử|đo nâng|tham số|modifier/i.test(x)).join(' ')
 })
}
