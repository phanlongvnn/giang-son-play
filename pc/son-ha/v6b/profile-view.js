/* Read-only profile: real fields, no ability duplication or fabricated unknowns. */
window.SquadPotential={
 labels:{S:'Xuất sắc',A:'Tốt',B:'Khá',C:'Trung bình',D:'Thấp'},
 badge(rank){const label=this.labels[rank];return label?`<strong class="potential-grade grade-${rank.toLowerCase()}" data-potential-rank="${rank}" title="${rank} · ${label}" aria-label="Tiềm năng ${rank} · ${label}">${rank}</strong>`:'<span class="profile-unknown">Chưa rõ</span>';},
 legend(){return `<div class="potential-legend" aria-label="Thứ tự tiềm năng từ cao đến thấp"><span>Cao → thấp</span>${Object.entries(this.labels).map(([rank,label])=>`<span>${this.badge(rank)}<span>${label}</span></span>`).join('')}</div>`;}
};
window.SquadProfileView={render(f,{esc,num,onField,growth:growthSection='',secondary='',compareAttr=()=>'',stats='',career:careerActions=''}={}){
 const e=esc,unknown='<span class="profile-unknown">Chưa rõ</span>';
 const value=v=>v===null||v===undefined||v===''?unknown:e(v);
 const finite=v=>Number.isFinite(v);
 const growth=f.growthRanks||{};
 const level=finite(f.level)?f.level:null,cap=finite(f.levelCap)?f.levelCap:null;
 const xp=finite(f.xp)?num(f.xp):null,next=finite(f.xpToNextLevel)?num(f.xpToNextLevel):null;
 const hasLevelXp=finite(f.xp)&&finite(f.xpLevelStart)&&finite(f.xpNextLevelTotal)&&f.xp>=f.xpLevelStart&&f.xp<f.xpNextLevelTotal;
 const xpLabel=hasLevelXp?'XP cấp này':'XP',xpValue=hasLevelXp?num(f.xp-f.xpLevelStart)+' / '+num(f.xpNextLevelTotal-f.xpLevelStart):(xp?(next?xp+' / '+next:xp):xp==='0'?'0':null);
 const st=f.stats||{},injured=finite(f.injuryWeeks)&&f.injuryWeeks>0;
 const heritage=f.heritage?.name||f.heritageName||null,inheritance=f.inheritance?.name||f.inheritanceName||null;
 const career=f.career?.statusLabel||f.careerStatusLabel||(f.finalSeason===true?'Đang ở mùa cuối':f.finalSeason===false?'Chưa vào mùa cuối':null);
 const stat=(label,v,key,unit='')=>`<div class="profile-stat gs-metric" ${compareAttr(f,key==="speed"?"attackRate":key)}><dt>${e(label)}</dt><dd>${finite(v)?(unit==='/s'?v.toLocaleString('vi-VN',{minimumFractionDigits:1,maximumFractionDigits:1}):num(v))+e(unit):unknown}</dd><div class="profile-stat-potential"><span>Tiềm năng</span>${window.SquadPotential.badge(growth[key])}</div></div>`;
 return `<div class="profile-sheet" data-profile-fighter="${e(f.fighterId)}">
  <aside class="profile-identity"><div class="profile-portrait"><img src="${e(f.full)}" alt=""><span class="profile-status ${injured?'is-injured':''}">${injured?'Dưỡng thương · '+e(f.injuryWeeks)+' tuần':e(f.away?'Đang đi Vân Du':onField?'Đang ra sân':'Đang dự bị')}</span></div><dl class="profile-vitals"><div><dt>Tuổi</dt><dd>${finite(f.age)?e(f.age)+' tuổi':unknown}</dd></div><div><dt>Lương</dt><dd>${finite(f.wagePerWeek)?num(f.wagePerWeek)+' <small>bạc/tuần</small>':unknown}</dd></div><div><dt>Tình trạng</dt><dd>${injured?'Đang chấn thương':'Khỏe mạnh'}</dd></div></dl></aside>
  <div class="profile-information"><div class="profile-classline"><span>${e(f.unitName)}</span><span>${e(f.roleLabel)}</span></div>
   <section class="profile-section profile-development" aria-label="Phát triển"><h3>Phát triển</h3><div class="profile-level"><span aria-label="Cấp ${level??'chưa rõ'}, trần cấp ${cap??'chưa rõ'}">Cấp <strong>${level??'—'}<small> / ${cap??'—'}</small></strong></span><span class="profile-xp" title="${finite(f.xp)?'Tổng XP '+num(f.xp)+(finite(f.xpNextLevelTotal)?'; cấp '+(f.level+1)+' tại '+num(f.xpNextLevelTotal)+' XP':''):''}">${xpLabel} <strong>${xpValue?e(xpValue):unknown}</strong></span></div>${growthSection}</section>
   <section class="profile-section" aria-label="Chỉ số và tiềm năng"><h3>Chỉ số & tiềm năng</h3><p class="base-key">Chỉ số gốc so với cùng loại quân · <b class="gain">Trên trung bình</b> / <b class="loss">Dưới trung bình</b></p>${window.SquadPotential.legend()}<dl class="profile-stats">${stat('Máu',st.hp,'hp')}${stat('Công',st.attack,'attack')}${stat('Giáp',st.armor,'armor')}${stat('Tốc đánh',st.attackRate,'speed','/s')}</dl>${stats}</section>
   <section class="profile-section profile-talent" aria-label="Thiên phú">${(f.travelItems||[]).map(x=>'<p>'+e(x)+'</p>').join('')}<h3>Thiên phú bẩm sinh</h3><strong class="${talentTone(f.innateTalent)}">${value(f.innateTalent?.name)}</strong>${f.innateTalent?.description?`<p>${e(f.innateTalent.description)}</p>`:''}${f.secondTalent?.name?`<strong class="${talentTone(f.secondTalent)}">${e(f.secondTalent.name)}</strong><p>${e(f.secondTalent.description)}</p>`:''}</section>
   <section class="profile-section profile-combat" aria-label="Chỉ số phụ"><h3>Chỉ số phụ</h3><dl class="bonus-grid">${secondary}</dl></section>
   <section class="profile-section profile-legacy" aria-label="Di sản và sự nghiệp"><h3>Di sản & sự nghiệp</h3><dl><div><dt>Di sản</dt><dd>${heritage?e(heritage):'Chưa có'}</dd></div><div><dt>Thừa kế</dt><dd>${value(inheritance)}</dd></div><div><dt>Mùa cuối</dt><dd>${value(career)}</dd></div></dl>${careerActions}</section>
  </div></div>`;
}};
