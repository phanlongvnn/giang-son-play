function extraData(f,people=[f]){const Q=BQGame60,compareAttr=(_,k)=>liveAttr(f,k,people);
function talentInfo(f,id){
 const t=Q.D.talents[id];
 if(!t)return {name:'Chưa có',description:''};
 const labels={hp:'Máu',xp:'XP',inj:'Nguy cơ chấn thương',tk:'Vé sân nhà',val:'Giá trị','pow':'Sức chiêu',dmg:'Công',wage:'Lương',armor:'Giáp',thorn:'Phản đòn',ls:'Hút máu',crit:'Chí mạng',charge:'Đòn mở màn',spd:'Tốc đánh',burn:'Đốt mỗi đòn',mana:'Nộ đầu trận',shieldP:'Khiên theo máu',tp:'Đặc tính',hk:'Nổ và đốt',rage:'Công theo máu mất',lowDmg:'Công khi dưới nửa máu',rampU:'Trần tăng tốc',rng:'Tầm'};
 const describe=fx=>Object.entries(fx||{}).map(([key,val])=>{
  if(key==='team')return 'Cả đội · '+describe(val);
  if(!labels[key])return '';
  const flat=['armor','burn','rng'].includes(key);
  const amount=flat?val:Math.round((val-(['inj','val','wage'].includes(key)?1:0))*100);
  return labels[key]+' '+(amount>0?'+':'')+amount+(flat?'':'%');
 }).filter(Boolean).join(' · ');
 const when=t.ages?(t.ages[0]?'Từ '+t.ages[0]+' tuổi':'Tới '+t.ages[1]+' tuổi')+' · ':'';
 return {...t,description:t.description||t.desc||(t.fx.travel?['','50% cơ hội về sớm 1 tuần.','Về sớm 1 tuần.','Về sớm 1 tuần, giảm 50% nguy cơ bị thương.'][t.rank]:when+describe(t.fx))};
}
function secondaryStats(f){
 const policy=Q.D.config.proposed.management60Runtime.seasonManagement.profileCombat;
 const st=Q.resolved(f,people),fx=Q.effects(f);
 const sum=k=>fx.reduce((n,v)=>n+(Number(v[k])||0),0);
 const pct=n=>(n*100).toLocaleString('vi-VN',{maximumFractionDigits:2})+'%';
 const rows=[
  ['Hồi nộ',st.rageRate.toLocaleString('vi-VN',{maximumFractionDigits:1})+'/s','rageRate'],
  ['Tốc chạy',fmt(st.moveSpeed)+'/s','moveSpeed'],
  ['Tầm đánh',fmt(policy.attackRange[f.key]+200*sum("rng"))],
  ['Tỉ lệ chí mạng',pct(Math.min(1,(Q.CRIT_BASE||0)+sum('crit')))],
  ['Sát thương chí mạng',pct(policy.critMultiplier+[0,.25,.45,.7][sum("tp93")])],
  ['Né tránh',pct(Math.min(.6,sum('dodge')))]
 ];
 const tipOf=label=>label==='Tầm đánh'?'Tầm đánh thường':label==='Tỉ lệ chí mạng'?'Nền '+pct(Q.CRIT_BASE||0)+' + thiên phú, thẻ. Không áp dụng cho tuyệt chiêu':'Không áp dụng cho tuyệt chiêu';
 return rows.map(([label,value,k])=>'<div class="gs-metric" '+(k?compareAttr(f,k):'data-metric-tip="'+tipOf(label)+'" tabindex="0"')+'><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('');
}
return {innateTalent:talentInfo(f,f.talent),secondTalent:talentInfo(f,Q.secondTalent(f)),secondary:secondaryStats(f)}}
