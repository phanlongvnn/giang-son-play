// Gợi ý chiến thuật theo binh chủng. Kỹ năng lấy từ dữ liệu gốc của game.
;(()=>{
const plans={
 khienmay:[2,'Che chắn đội hình','Đứng trước chủ lực để chặn đạn thường. Tránh dồn cả đội sau khiên vì tuyệt chiêu vẫn có thể xuyên qua.','cungthu','Đặt phía sau khiên để có thời gian đánh dấu mục tiêu.'],
 cungthu:[0,'Truy kích mục tiêu yếu','Đứng sau tuyến đỡ đòn. Dồn sát thương vào địch đã bị đánh dấu để hạ nhanh từng mục tiêu.','khienmay','Chặn đạn thường từ phía trước, bảo vệ cung thủ.'],
 nongbinh:[2,'Bám trụ khi ít máu','Chia tuyến trước với một người đỡ đòn. Khi máu thấp, tốc đánh tăng giúp hút máu nhanh hơn.','thaythuoc','Hồi máu trong lúc Quyết Tử còn hiệu lực.'],
 phuthuyen:[2,'Đẩy lùi đối thủ','Xếp sát đồng đội để tăng khả năng chống chịu. Đứng cùng hàng với chủ lực để đẩy địch áp sát ra xa.','lienchau','Tận dụng khoảng cách để bắn liên tiếp và làm chậm.'],
 giaodai:[1,'Chặn địch lao vào','Đứng giữa chủ lực và hướng địch lao tới. Canh hàng có nhiều địch để mũi giáo xuyên qua và phá giáp.','lienchau','Bắn dồn vào tuyến địch vừa bị giảm giáp.'],
 lienchau:[0,'Ghim chân bằng loạt tên','Chọn hàng có đồng đội chắn phía trước. Càng được bắn lâu vào một mục tiêu, nỏ càng dễ tích đủ Ghim để gây choáng.','giaodai','Cản các pha lao vào và phá giáp mục tiêu.'],
 nguoinhai:[1,'Phục kích sau giao tranh','Để một đồng đội khác đón đòn đầu vì Người Nhái lặn khi vào trận. Thủy Lao tách một đối thủ khỏi đội hình địch.','tangnhan','Giữ tuyến trước trong khi Người Nhái chờ phục kích.'],
 songkiem:[1,'Hạ gục liên hoàn','Xếp lệch cánh sau người đỡ đòn. Ưu tiên hàng có địch mỏng để sớm hạ mục tiêu và dùng lại Toàn Phong Kiếm.','cungthu','Rỉa máu mục tiêu yếu để kiếm sĩ dễ kết liễu.'],
 trongtran:[1,'Tiếp nộ cho đồng đội','Đứng giữa cụm đồng đội để nhiều người nhận hiệu ứng trống. Giữ một người đỡ đòn phía trước.','phuthuyen','Đứng gần trống để vừa nhận hỗ trợ vừa tăng sức chống chịu.'],
 thaythuoc:[0,'Giữ đội sống lâu','Nấp sau người đỡ đòn, tránh cánh dễ bị áp sát. Kim Sang Dược giải hiệu ứng, còn Hồi Xuân cứu cả đội khi nhiều người mất máu.','nongbinh','Quyết Tử giúp kéo dài thời gian chờ lượt hồi máu.'],
 codong:[0,'Kiềm chế chủ lực địch','Đặt ở cánh an toàn để làm yếu địch có Công cao nhất. Giữ Cô Đồng sống đến cuối trận để tận dụng hồn đồng đội đã ngã xuống.','khienmay','Đỡ đạn thường để Cô Đồng duy trì hiệu ứng lâu hơn.'],
 tangnhan:[2,'Phản công cận chiến','Đối diện hàng có nhiều địch đánh gần để tận dụng phản đòn. Hất tung giúp đồng đội phía sau có thêm thời gian gây sát thương.','hoaho','Phun lửa vào cụm địch đang bị giữ ở tuyến trước.'],
 hoaho:[1,'Thiêu đốt theo vùng','Đặt ngay sau tuyến trước để địch lọt vào hình nón phun lửa. Giữ chúng trong vùng dầu càng lâu càng tốt.','lienchau','Làm chậm và gây choáng để địch khó rời vùng lửa.'],
 dovat:[2,'Phá hàng phòng thủ','Đứng đối diện kẻ hay đẩy lùi hoặc gây choáng. Chừa khoảng an toàn cho chủ lực vì Đô Vật có thể ném địch ra phía sau mình.','giaodai','Đứng ở giữa để đón kẻ vừa bị ném qua tuyến đầu.'],
 thanco:[0,'Phá giáp diện rộng','Nhắm hàng có nhiều địch đứng gần nhau. Cần giữ chân mục tiêu trong lúc ngắm để đạn nổ trúng cả cụm.','khienmay','Khiêu khích và làm choáng để giữ địch tại chỗ.'],
 thanhdong:[0,'Dồn sức cho chủ lực','Kiểm tra ai có Công cao nhất đội. Đó là người nhận thêm sát thương và nộ, nên hãy bảo vệ cả hai.','cungthu','Nếu có Công cao nhất, Cung Thủ sẽ được tiếp nộ để sớm tung Vạn Tiễn Tề Phát.'],
 'bui-khe':[1,'Xuyên trận phá giáp','Bắt đầu sau người đỡ đòn để có thời gian tích phá giáp bằng kiếm đôi. Hồng Ảnh Xuyên Trận giúp đánh sâu vào hàng sau.','trongtran','Đứng gần Bùi Khê để tiếp nộ cho màn lướt xuyên trận.']
}
const host=window.GSAdvisorHost, original=host.layoutBook
const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
host.layoutBook=d=>{
 if(d.ownerDocument!==document)return original(d)
 const el=s=>d.querySelector(s), guide=el('.qs-layout')
 const manual=el('.qs-list button')?.textContent.trim()==='Việc tiếp theo'
 const slots=['PASSIVE','ACTIVE','ULTIMATE'], labels=['Nội tại','Chủ động','Tuyệt chiêu']
 const units=Object.entries(plans).map(([key,[lane,title,tip,mate,why]])=>{
  const hero=key==='bui-khe',source=hero?{key:'songkiem',heroId:key}:{key}
  const name=hero?'Bùi Khê':Q.D.units[key].displayName,role=Q.roles[Q.role(source)]
  const cards=Q.unitCards(source).filter(c=>!c.retired)
  const base=hero?GSSkillTooltip.kheKit:kitText(Q.D.catalog.find(x=>x.unitTypeId===key))
  const skills=base.map((line,i)=>{
   const [label,...body]=line.split(':')
   const icon=skillImage({key,extra:!dossierSamples[key],source},i)
   return {label:label.split('·').pop().trim(),text:body.join(':').trim().replace(/^./,ch=>ch.toUpperCase()),icon,cards:cards.filter(c=>c.slot===slots[i])}
  })
  return {key,name,role,lane,title,tip,mate,why,skills,source}
 })
 d.classList.add('bqManual')
 el('header strong').insertAdjacentHTML('afterend','<button data-fighters>Kỹ năng & nâng cấp</button><button data-guide>Cẩm nang</button>')
 guide.insertAdjacentHTML('afterend','<div class="bk"><div class="bkNav"><input type="search" placeholder="Tìm binh chủng, chiêu, thẻ…" aria-label="Tìm binh chủng, kỹ năng hoặc thẻ nâng cấp"><select aria-label="Lọc vai trò"><option value="">Tất cả vai trò</option></select><div class="bkList"></div></div><div class="bkArt"></div><div class="bkInfo"></div></div>')
 const matches=(s,q)=>fold(s).includes(q)||fold(gsLocale.text(s)).includes(q)
 const field=el('.bkNav input'),select=el('.bkNav select'),list=el('.bkList'),info=el('.bkInfo'),art=el('.bkArt')
 for(const role of new Set(units.map(u=>u.role)))select.add(new Option(role,role))
 const portrait=u=>'<img alt="" src="portraits/128/'+u.key+'.webp">'
 const rich=s=>GSSkillTooltip.highlight(attr(s))
 const fits=(card,branch)=>!card.fits||card.fits.includes(branch.th)
 let current=units[0]
 function show(u){
  current=u
  for(const b of list.children)b.setAttribute('aria-pressed',String(b.dataset.bkUnit===u.key))
  const query=fold(field.value.trim())
  const match=s=>query&&matches(s,query)
  art.innerHTML='<div><span>'+u.role+'</span><h3>'+u.name+'</h3></div><img alt="" src="'+(u.key==='bui-khe'?'portraits/512/':'cho-tinh/')+u.key+'.webp"><div class="bkSkills">'+u.skills.map((s,i)=>'<button>'+s.icon+'<div>'+labels[i]+'<b>'+attr(s.label.replace(/\s*\([^)]*\)$/,''))+'</b></div></button>').join('')+'<button class="bkTips">Gợi ý xếp đội</button></div>'
  const buttons=art.querySelectorAll('button')
  function activate(i){
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
   info.scrollTop=0
  }
  buttons[3].onclick=()=>{
   activate(3)
   const mate=units.find(x=>x.key===u.mate)
   const lanes=['Tuyến sau','Tuyến giữa','Tuyến trước']
   info.innerHTML='<span>Cách chơi · '+lanes[u.lane]+'</span><h3>'+u.title+'</h3><p>'+u.tip+'</p><div class="bkBoard">Vị trí gợi ý &nbsp; → &nbsp; Phía địch<div>'+lanes.map((lane,i)=>'<div class="'+(i===u.lane?'chosen':'')+'"><i></i><i></i><i></i>'+lane+'</div>').join('')+'</div></div><span>Phối hợp tốt với</span><button class="bkMate">'+portrait(mate)+'<div><b>'+mate.name+' ›</b>'+u.why+'</div></button>'
   el('.bkMate').onclick=()=>{field.value=select.value='';current=mate;filter();el('.bkList [aria-pressed=true]').scrollIntoView({block:'nearest'})}
  }
  function read(i,hit){
   activate(i)
   const s=u.skills[i], branches=s.cards.filter(c=>c.th)
   info.innerHTML='<span>'+labels[i]+' · Kỹ năng gốc</span><h3>'+attr(s.label)+'</h3><p>'+rich(s.text)+'</p><span>Tuyệt học · Chọn một nhánh để xem</span><div class="bkBranches">'+branches.map(c=>'<button><b>'+c.th.toUpperCase()+' · '+attr(c.name)+'</b>'+attr(c.gain)+'</button>').join('')+'</div><div class="bkPath"></div>'
   const tabs=info.querySelectorAll('button')
   function preview(branch,focus){
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(branches[j]===branch)))
    const source={...u.source,upgrades:{[branch.id]:1}}
    const cards=s.cards.filter(c=>!c.th&&fits(c,branch))
    const loss=u.key==='bui-khe'?'Bỏ qua':'Đánh đổi'
    el('.bkPath').innerHTML='<div class="bkEffect">'+rich(branch.behavior)+' '+rich(branch.rankEffects[0])+'<div>'+loss+' · '+attr(branch.loss)+'</div></div><span>Thẻ nâng cấp · '+cards.length+'</span>'+cards.map(c=>{
     const khe=u.key==='bui-khe'
     const text=Q.cardText(source,c)
     const sign=khe&&/^[+−]/.test(text)?text[0]:''
     const ranks=c.rankEffects.map((value,j)=>{
      const x=sign&&j?sign+value:value
      return '<div><strong class="bkRank">Bậc '+(j+1)+'</strong> '+rich(x)+'</div>'}).join('')
     return '<details'+(focus===c?' open':'')+'><summary>'+attr(c.name)+'<small>'+c.maxRank+' bậc</small></summary><div>'+rich(khe?text.split(' · ').slice(1).join(' · '):text)+ranks+(c.conditionAndLimit?'<div class="bkLimit">'+attr(c.conditionAndLimit)+'</div>':'')+'</div></details>'
    }).join('')
    if(focus&&!focus.th)el('.bkPath details[open]')?.scrollIntoView({block:'nearest'})
   }
   tabs.forEach((b,j)=>b.onclick=()=>preview(branches[j]))
   preview(branches.find(c=>hit&&(c===hit||!hit.th&&fits(hit,c)))||branches[0],hit)
  }
  u.skills.forEach((s,i)=>buttons[i].onclick=()=>read(i))
  const slot=u.skills.findIndex(s=>match(s.label)||s.cards.some(c=>match(c.name)))
  read(Math.max(0,slot),u.skills[slot]?.cards.find(c=>match(c.name)))
 }
 function filter(){
  const q=fold(field.value.trim())
  const visible=units.filter(u=>(!select.value||u.role===select.value)&&
   (matches(u.name,q)||u.skills.some(s=>matches(s.label,q)||s.cards.some(c=>matches(c.name,q)))))
  list.innerHTML=visible.map(u=>'<button data-bk-unit="'+u.key+'">'+portrait(u)+'<div><b>'+u.name+'</b>'+u.role+'</div></button>').join('')
  list.scrollTop=0
  if(!visible.length){list.textContent='Không tìm thấy kết quả.';art.replaceChildren();info.replaceChildren();return}
  visible.forEach((u,i)=>list.children[i].onclick=()=>show(u))
  show(visible.includes(current)?current:visible[0])
  el('.bkList [aria-pressed=true]').scrollIntoView({block:'nearest'})
 }
 field.oninput=select.onchange=filter
 function switchPage(fighters){
  guide.hidden=fighters;el('.bk').hidden=!fighters
  el('[data-fighters]').setAttribute('aria-pressed',String(fighters))
  el('[data-guide]').setAttribute('aria-pressed',String(!fighters))
  if(fighters&&!art.children.length)filter()
 }
 el('[data-fighters]').onclick=()=>switchPage(true)
 el('[data-guide]').onclick=()=>switchPage(false)
 original(d)
 switchPage(manual)
}
})()
