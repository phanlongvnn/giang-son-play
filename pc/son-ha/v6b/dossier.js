'use strict'
// Snapshot fields from the approved roster generator are illustrative. Live week
// fields take priority for attributes, lineup, cards, XP and match history.
let bookFaces=[]
function dossier(id,tab=0,focus=''){
 const p=me(id)
 if(!p)return
 const d=p.sheet||dossiers[p.key],team=draft?.team||s.team
 const isOn=team.includes(id)
 const field=person=>person.source?.travelId?'Đang đi Vân Du':person.inj?'Nghỉ '+person.inj+' tuần':team.includes(person.id)?'Ra sân':'Dự bị'
 const people=s.roster.map(q=>b(portrait(q)+'<span>'+q.name+'<small>'+q.type+' · '+field(q)+'</small></span>',
 'dossier('+q.id+','+tab+',"person")',q.id===id?'picked':'','', 'data-person="'+q.id+'" aria-pressed="'+(q.id===id)+'"')).join('')
 const tabs=['Hồ sơ','Kỹ năng','Chỉ số phụ','Di sản & sự nghiệp'].map((name,i)=>b(name,'dossier('+id+','+i+',"tab")',tab===i?'picked':'','','data-book="'+i+'" aria-pressed="'+(tab===i)+'"')).join('')
 const start=s.season?Q.xpAt(p.level):(p.level-1)*(p.level+35),need=s.season?Math.max(1,Q.xpAt(p.level+1)-start):2*(p.level+1)+33
 const f={...d,name:p.name,full:portraitURL(p,512),fighterId:id,unitName:p.type,roleLabel:p.role,level:p.level,levelCap:60,
  xp:Math.floor(start+p.xp),xpLevelStart:start,xpNextLevelTotal:start+need,injuryWeeks:p.inj,away:!!p.source?.travelId,
  travelItems:s.season?[...(p.source.marks||[]).map(m=>'Dấu ấn · '+(GSVanDuData.TRUYEN[m.story]||GSVanDuData.NOI[m.story]||GSVanDuData.DAI[m.story]).ten),...Object.entries(game.vd.treasures).filter(([,id])=>id===p.source.id).map(([k])=>'Bảo vật · '+GSVanDuData.P.baoVat[k].ten)]:[],wagePerWeek:p.wage,
  stats:travelStats(p.source,statGroup(p.source)),finalSeason:!!p.retiring,heritageName:p.legacy,inheritanceName:p.teacher||p.legacy||'Chưa nhận'}
 const rounds=s.rounds.filter(r=>r.team.includes(id))
 const compareAttr=(_,k)=>liveAttr(p.source,k,statGroup(p.source))+' data-delta="'+Math.sign(d.baseDelta[k])+'"'
 const next=s.season?cardQueue().some(c=>c.id===id):pending()&&s.choice.id===id
 const milestone=s.season?Q.nextCard(p.source)?.level:5
 const training=s.season&&p.source.reserveTraining
 const growth=(s.season?conditionHint(p):tag('Phong độ '+fitness(p)+'%'))+bar(Math.min(100,100*p.xp/need))+'<p>'+(training?'Luyện +'+xpText(training.xp)+' XP ≤ tuần '+training.due:rounds.length+' ván tuần này · '+p.power+' lực')+(milestone&&p.level<milestone?' · Mốc thẻ cấp '+milestone:'')+'</p>'+(s.season?GSPhuChu.loiHua(p.source.id):'')
 const cv=s.season&&Q.careerOf?Q.careerOf(p.source):null
 const history=cv&&cv.years.length?row('Giải và cúp',cv.matches+' trận · '+cv.games+' ván · '+cv.mvp+' Công đầu')+row('Thành tích',[cv.years.length+' mùa',cv.promotions+' lần lên hạng',cv.cups+' cúp',...cv.titles].join(' · ')):s.season?row('Giải và cúp','Chưa có trận được ghi nhận'):''
 const career=history+row('Ván trong tuần',rounds.length)+row('MVP từng ván',s.receipt?.mvp.filter(n=>n===id).length||0)+row('XP thi đấu',xpText(s.receipt?.gains[id]||0))+row('Thẻ đã chọn',p.card||(next?'Chờ chọn':'Chưa nhận'))+careerButtons(p)
 const sheet=SquadProfileView.render(f,{esc:attr,num:fmt,onField:isOn,growth,compareAttr,secondary:extraData(p.source,statGroup(p.source)).secondary.replaceAll('data-metric-tip','data-tip'),career})
 const skills='<section class="bookSkills">'+h(p.source?.heroId==='bui-khe'?'Mỗi lượt thường chém hai nhát, 50% và 60% Công':d.role)+d.skills.map((line,index)=>{
  const str=ownKit(p,index,line),i=str.indexOf(':')
  return '<div class="skillEntry">'+skillImage(p,index)+'<section><h3>'+GSSkillTooltip.heading(str.slice(0,i))+'</h3><p>'+GSSkillTooltip.highlight(str.slice(i+1))+'</p>'+(s.season?skillUpgrades(p,index):'')+'</section></div>'
 }).join('')+tag('Hướng phát triển')+'<p>'+(p.source?.heroId==='bui-khe'?['Phá tuyến','Đánh cụm','Săn chủ lực']:d.directions).map(attr).join(' · ')+'</p></section>'
 const controls=(next&&!dirty()?green('Chọn thẻ','cards('+id+')'):next?note('Áp dụng hoặc hủy nháp trước khi chọn thẻ.'):'')+
 (view==='squad'?green('Xem trên sa bàn','locateFighter('+id+')'):'')+closeButton()
 // Bảng dựng lại cả khối mỗi lần bấm: giữ chỗ cuộn để người vừa bấm không chạy khỏi con trỏ.
 const oldList=modal.open&&modal.querySelector('.bookGrid>.people'),scroll=oldList?oldList.scrollTop:0
 // Kéo sẵn ảnh lớn của cả phủ khi mở bảng và giữ lại, để bấm qua lại không có khung trống ảnh.
 if(!oldList)bookFaces=[...new Set(s.roster.map(q=>portraitURL(q,512)))].map(url=>Object.assign(new Image(),{src:url}))
 pop('Đấu sĩ · '+p.name,'<div class="bookGrid"><div class="people">'+people+'</div><div class="bookContent"><div class="line bookTabs">'+tabs+'</div>'+sheet+'</div></div>',controls,'book tab'+tab)
 if(tab===2)modal.querySelector('.profile-combat').insertAdjacentHTML('beforeend',row('Thể chất',d.physique)+row('Tinh thần',d.mental)+note('Rê chuột lên chỉ số để xem thêm.'))
 if(tab===1)modal.querySelector('.profile-information').innerHTML=skills
 modal.querySelector('.bookGrid>.people').scrollTop=scroll
 const target=modal.querySelector('[data-person="'+id+'"]')
 // Chỉ kéo tới người được chọn lúc mới mở. Bấm vào hàng đang khuất một phần thì danh sách đứng yên.
 if(!oldList)target.scrollIntoView({block:'nearest'})
 if(focus==='tab')modal.querySelector('[data-book="'+tab+'"]').focus()
 else target.focus({preventScroll:true})
}
function locateFighter(id){
 closeModal()
 const bench=s.roster.filter(p=>!p.source.travelId&&!draft.team.includes(p.id))
 reservePage=Math.max(0,Math.floor(bench.findIndex(q=>q.id===id)/3))
 pin(id)
}
modal.addEventListener('keydown',e=>{
 const el=e.target.closest('[data-person]')
 if(!el||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return
 e.preventDefault()
 const i=s.roster.findIndex(q=>q.id===+el.dataset.person)
 const n=e.key==='Home'?0:e.key==='End'?s.roster.length-1:i+(e.key==='ArrowDown'?1:-1)
 if(!s.roster[n])return
 modal.querySelector('[data-person="'+s.roster[n].id+'"]').click()
 modal.querySelector('.people .picked').scrollIntoView({block:'nearest'})
})

function skillImage(p,i){
 const slot=['passive','active','ultimate'][i]
 if(p.source?.heroId==='bui-khe'||p.source?.talent==='voikhonglui')
  return '<img alt="" draggable="false" src="skill-bui-khe-'+slot+'.webp">'
 return '<img alt="" draggable="false" src="'+(p.extra?'gs-':'')+'skill-'+p.key+'-'+slot+'.webp">'
}
// Nhánh Tuyệt Học thay hẳn chủ động và tuyệt chiêu gốc. Nội tại chồng thêm nên giữ dòng gốc.
function ownKit(p,i,desc){
 if(p.source?.heroId==='bui-khe'){
  const skill=Q.branchOf(p.source,['PASSIVE','ACTIVE','ULTIMATE'][i])
  const base=GSSkillTooltip.kheKit
  return skill?skill.name+['',' (6 giây)',' (80 nộ)'][i]+': '+skill.behavior:base[i]
 }
 const c=i&&p.source?.upgrades&&Q.branchOf(p.source,['PASSIVE','ACTIVE','ULTIMATE'][i])
 if(!c)return desc
 const head=desc.slice(0,desc.indexOf(':')),cost=/\s*\([^)]*\)\s*$/.exec(head)?.[0]||''
 return head.split(' · ')[0]+' · '+c.name+cost+': '+c.behavior+' '+c.rankEffects[0]
}
function skillStrip(p,named=false){
 return '<div class="skillStrip">'+(p.sheet||dossiers[p.key]).skills.map((desc,i)=>{
 desc=ownKit(p,i,desc)
 if(p.source?.upgrades){
  const list=Q.unitCards(p.source||p)||[]
  for(const c of list)if(c.slot===['PASSIVE','ACTIVE','ULTIMATE'][i]&&p.source.upgrades[c.id])
   if(!c.th||(!i&&p.source.heroId!=='bui-khe'))desc+='\n'+c.name+(c.maxRank>1?' · '+p.source.upgrades[c.id]+'/'+c.maxRank:'')+' '+Q.cardText(p.source,c)+(c.th?' '+c.rankEffects[0]:'')
 }
 const rage=/\s*\((\d+) nộ\)/i.exec(desc.split(':')[0])
 const title=desc.split(':')[0].replace(rage?.[0]||'','')
 // Bùi Khê có tên chiêu riêng, không có tiền tố loại kỹ năng như lính thường.
 const split=title.indexOf('·')
 const label=split<0?['Nội tại','Chủ động','Tuyệt chiêu'][i]:title.slice(0,split).trim()
 const name=split<0?title:title.slice(split+1).trim()
 const cost=rage?'<em class="rageCost">'+rage[1]+' nộ</em>':''
 return '<span class="skillTile" tabindex="0" data-tip="'+attr(desc)+'" aria-label="'+attr(desc)+'"><i class="skillIcon">'+skillImage(p,i)+cost+'</i><span>'+attr(label)+'</span>'+(named&&name!==label?'<b>'+attr(name)+'</b>':'')+'</span>'
 }).join('')+'</div>'
}
