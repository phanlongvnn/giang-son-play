'use strict'
// Quân sư trên V6B: dùng chung ../../quan-su.js (main f8f3aed). Chỉ đọc save đang mở để gợi ý, không đổi dữ liệu.
 window.GSAdvisorHost={
 get state(){return game},
 busy:()=>!$('#combat').hidden,
 guideTopics:()=>({replace:true,topics:advisorTopics()}),
 layoutBook:pageAdvisorTopics,
 labs:()=>labMenu()
}
// Chia trang cho bản cũ không có lọc nhóm; bản phân nhóm cuộn mượt như tab Kỹ năng.
function pageAdvisorTopics(dialog){
 if(dialog.querySelector('.qs-cat'))return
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
  {group:'Trận đấu & Điều khiển',title:'Cách đánh & Chế độ Thủ công',
   lead:'Đấu sĩ tự di chuyển, ra đòn và tung Tuyệt chiêu khi đủ Nộ. Bạn có thể chuyển sang Thủ công bất cứ lúc nào để tự canh thời điểm ra chiêu.',
   points:[
    ['Tự động / Thủ công (phím A)','Ở chế độ Thủ công, Nộ có thể tích vượt mức (vạch sáng); thẻ tướng đầy nộ sáng vàng và nhô lên để bạn bấm chân dung hoặc phím 1–5 tung chiêu đúng lúc.'],
    ['Tốc độ & Tạm dừng','Dùng nút ×1 / ×2 (phím X hoặc Tab) để tăng tốc, phím Space / P để tạm dừng, hoặc nút » để tới thẳng kết quả ván.'],
    ['Đổi ô thay đổi cục diện','Tuyến trước chặn đòn, tuyến giữa bám sườn, tuyến sau giữ khoảng cách. Đổi vị trí trước ván giúp đổi hoàn toàn mục tiêu giao tranh.'],
    ['Mục tiêu tối thiểu','Cần đủ 5 đấu sĩ khỏe trên sân mới hiện nút Xuất trận. Sau khi chỉnh vị trí hoặc chiến thuật ở Đội hình, bấm Áp dụng để lưu.']
   ]},
  {group:'Trận đấu & Điều khiển',title:'6 vai trò binh chủng',
   lead:'Mỗi đấu sĩ thuộc một trong 6 vai trò; xếp đúng tuyến đứng giúp phát huy kỹ năng và bảo vệ chủ lực.',
   points:[
    ['Đỡ đòn · Tuyến trước','Chắn hướng địch lao vào, chặn đạn thường hoặc đẩy lùi (Khiên Mây, Phu Chèo Thuyền, Đô Vật, Tăng Nhân). Ưu tiên Máu và Giáp.'],
    ['Cận chiến · Tuyến trước / giữa','Áp sát, phá giáp hoặc đánh cánh hở (Nông Binh, Giáo Dài, Song Kiếm, Người Nhái, Hỏa Hổ). Ưu tiên Công và Máu.'],
    ['Tầm xa · Tuyến sau','Gây sát thương ổn định từ xa (Cung Thủ, Nỏ Liên Châu). Cần người che cùng làn; ưu tiên Công và Tốc đánh.'],
    ['Hỗ trợ · Tuyến sau / giữa','Hồi máu, giải hiệu ứng, tiếp nộ hoặc tăng sát thương đồng đội (Thầy Thuốc Nam, Trống Trận, Thầy Địa Lý). Ưu tiên Máu để trụ lâu.'],
    ['Pháp sư · Tuyến sau','Kiềm chế chủ lực địch và tận dụng hồn đồng đội (Cô Đồng). Cần người chắn phía trước trong lúc tích Nộ.'],
    ['Công thành · Tuyến sau','Phá giáp diện rộng tầm xa (Thần Cơ). Cần đồng đội giữ chân cụm địch và bảo vệ hai bên sườn.']
   ]},
  {group:'Trận đấu & Điều khiển',title:'Chiến thuật đội & Lệnh riêng',
   lead:'Mở Chiến thuật đội ở màn Đội hình để chọn lối đánh chung và lệnh riêng từng đấu sĩ, rồi bấm Áp dụng để lưu.',
   points:[
    ['Cân bằng (mở sẵn)','Đỡ đòn giữ tuyến, quân tầm xa giữ khoảng cách an toàn.'],
    ['Bảo vệ chủ lực (mở sẵn)','Chọn 1 chủ lực; đỡ đòn và cận chiến ưu tiên lùi về che chắn cho người đó.'],
    ['Ép giao tranh (mở sẵn)','Cận chiến chủ động dồn áp sát sớm, hỗ trợ bám sát đội hình.'],
    ['Đánh hàng sau (Mùa 2 / Giải Huyện)','Ưu tiên vòng qua tuyến đầu để tiếp cận xạ thủ, pháp sư và hỗ trợ địch.'],
    ['6 lệnh riêng theo cấp','Cấp 1: Theo đội · Cấp 3: Giữ tuyến · Cấp 5: Hộ vệ, Truy kích · Cấp 8: Giữ khoảng cách, Vòng sườn.']
   ]},
  {group:'Chỉ số & Phát triển',title:'Chỉ số, Tiềm năng & Thiên phú',
   lead:'Chỉ số tăng dần mỗi lần lên cấp; Tiềm năng và Thiên phú quyết định sức mạnh lâu dài của đấu sĩ.',
   points:[
    ['Chỉ số chiến đấu','Máu là sức chịu đựng; Công tăng sát thương đòn và chiêu; Giáp giảm sát thương nhận vào; Tốc đánh là số đòn mỗi giây; Nộ tích để tung Tuyệt chiêu.'],
    ['Lực chiến','Điểm tham khảo sức mạnh tổng hợp của từng người hoặc cả đội 5 người (tính cả Aura đội hình và phong độ hiện tại).'],
    ['Tiềm năng (D → S)','Gồm 4 cột Thể (Máu), Lực (Công), Thủ (Giáp), Tốc. Bậc càng cao thì mỗi lần lên cấp tăng chỉ số càng mạnh.'],
    ['Thiên phú & Aura đội','Thiên phú đi theo đấu sĩ từ đầu. Thiên phú có Aura cộng % chỉ số cho toàn đội khi ra sân (hiện vòng sáng dưới chân ở màn Đội hình).']
   ]},
  {group:'Chỉ số & Phát triển',title:'Phong độ, Thể trạng & Tâm lý',
   lead:'Phong độ xuống thấp sẽ trừ thẳng phần trăm toàn bộ chỉ số trong trận — hãy xoay tua dự bị để giữ sức cho chủ lực.',
   points:[
    ['Vì sao Phong độ giảm','Mỗi ván ra sân làm giảm nhẹ phong độ; thua trận giảm nhiều hơn. Đấu sĩ mệt hiện cảnh báo màu đỏ ở Phủ và Đội hình.'],
    ['Cách hồi Phong độ','Cho ngồi dự bị nghỉ 1 tuần (tự hồi theo Tâm lý), uống Trà Sen trong Nhà kho ['+GSPhim.nhan('kho')+'], hoặc chọn phương án hồi phong độ khi Phán xử.'],
    ['Thể trạng (1–5)','Ảnh hưởng khả năng chịu tải và chấn thương. Đấu sĩ dưới 30 tuổi tự được cộng +1 bậc Thể trạng.'],
    ['Tâm lý (1–5)','Ảnh hưởng mức tụt phong độ khi thua và tốc độ hồi khi nghỉ. Đấu sĩ từ 30 tuổi trở lên tự được cộng +1 bậc Tâm lý.'],
    ['Tác dụng của Y Quán','Y Quán cấp 5 giảm 35% mức mất phong độ. Đấu sĩ có Tâm lý 3 nghỉ trọn tuần hồi 10 điểm thay vì 6.']
   ]},
  {group:'Chỉ số & Phát triển',title:'Thẻ nâng cấp & Tuyệt học',
   lead:'Chấm đỏ ở tab Đội hình và nút Chọn thẻ ở thanh đáy Phủ báo có thẻ chờ chọn.',
   points:[
    ['19 mốc thẻ (Cấp 5 → 60)',card?'Đấu sĩ tự tăng chỉ số mỗi lần lên cấp; mốc gần nhất còn '+fmt(card.xp)+' XP tới thẻ cấp '+card.level+'. Xen kẽ thẻ Kỹ năng và thẻ Chỉ số (cấp 8, 14, 23, 33, 44, 53, 58).':'Đã đạt hết các mốc thẻ. Hãy kiểm tra đội hình và vai còn thiếu.'],
    ['Chọn nhánh Tuyệt học (A / B)','Lần đầu mở thẻ ở cấp 5 (Chủ động), cấp 11 (Nội tại) và cấp 17 (Tuyệt chiêu) sẽ chọn 1 trong 2 nhánh Tuyệt học cố định kèm điểm đánh đổi.'],
    ['Đổi cả bộ & Tẩy điểm','Mỗi mốc thẻ thường được đổi cả bộ 1 lần với '+money(gameCost())+' (lượt chọn nhánh đã đủ cả 2 nhánh nên không cần đổi). Muốn chọn lại nhánh cần dùng Thuốc Lú từ Chợ Gò.'],
    ['Xem trước toàn bộ nhánh','Chuyển sang tab Kỹ năng & nâng cấp ngay trên thanh đầu Bách khoa để tra trước mọi nhánh Tuyệt học và thẻ của từng binh chủng.']
   ]},
  {group:'Chỉ số & Phát triển',title:'Di sản, Truyền nghề & Giải nghệ',
   lead:'Đấu sĩ gắn bó lâu năm có thể để lại kinh nghiệm và thẻ Di sản cho lớp trẻ trước khi rời phủ.',
   points:[
    ['Truyền nghề (đủ 2 mùa)','Phục vụ đủ 2 mùa trọn tại phủ mới mở nút Truyền nghề trong Hồ sơ đấu sĩ (mục Sự nghiệp). Người thầy sẽ rời phủ, truyền 1 thẻ Di sản và 50% XP tích lũy (Danh Sư tăng lên 65%, 80% hoặc 100%) cho người nhận.'],
    ['Giải nghệ & Gia hạn','Đến mùa cuối sự nghiệp, bạn có thể Gia hạn 1 lần (tốn 4 tuần lương) hoặc dùng Thuốc Trường Sinh (+10 năm tuổi nghề).'],
    ['Trao Di sản cuối mùa','Người giải nghệ để lại lựa chọn Di sản ở màn Tổng kết mùa. Đủ 2 mùa được truyền thêm 50% XP tích lũy; chưa đủ 2 mùa chỉ truyền thẻ Di sản.']
   ]},
  {group:'Cơ sở & Kinh tế',title:'8 Cơ sở trong Phủ',
   lead:'Cả 8 công trình nâng tối đa cấp 5. Nên ưu tiên theo giai đoạn mùa giải thay vì nâng dàn trải.',
   points:[
    ['Doanh Trại','Tăng sức chứa đấu sĩ của phủ và tỷ lệ XP nhận cho dự bị thường (15% → 50%).'],
    ['Tĩnh Thất','Có 3 ô tu luyện cho dự bị nhận 80% → 160% XP trận (bật tự điền để không bỏ trống ô).'],
    ['Võ Đường','Cấp 2–5 tăng 8%, 16%, 24%, 32% XP trận cho đội hình ra sân.'],
    ['Y Quán','Có thể rút ngắn chấn thương một tuần, tối thiểu còn 2 tuần. Giảm mất phong độ tới 35% và tăng hồi phục khi nghỉ.'],
    ['Chợ','Mỗi cấp Chợ tăng số người từ 6 lên tối đa 10 và tăng cơ hội gặp đấu sĩ có tiềm năng 4–5 sao.'],
    ['Thám Báo','Cấp 2 xem Thể trạng và Tâm lý, cấp 3 xem Thiên phú, cấp 4 xem đội địch và nhận báo nhân tài. Cấp 5 tìm được 8 người theo vai.'],
    ['Lò Đào Tạo','Đấu sĩ từ Lò và rương cuối mùa cần ở phủ đủ 20 tuần mới được bán.'],
    ['Kho Phủ',(window.gsLocale?.text('Vé sân nhà') || 'Vé sân nhà')+' · '+Q.D.config.proposed.management60Runtime.income.homeTicketMultipliers.map(n=>'×'+n).join(' → ')]
   ]},
  {group:'Cơ sở & Kinh tế',title:'Chợ, Thám Báo & Chuyển nhượng',
   lead:'So sánh kỹ chỉ số, tiềm năng và lương tuần trước khi ký; đừng quên kiểm tra lời hỏi mua từ phủ khác.',
   points:[
    ['So sánh ở Chợ','Bấm So sánh để đặt ứng viên cạnh người trong phủ. Nút Làm mới thay toàn bộ danh sách ứng viên ngay lập tức.'],
    ['Tìm theo vai & Báo nhân tài','Tuần sau Chợ có thêm 5 người theo vai đã chọn, hoặc 8 người nếu Thám Báo đạt cấp 5. Tỷ lệ tiềm năng giống Chợ. Cấp 4 mở báo nhân tài.'],
    ['Hỏi mua & Bán nhanh','Lời hỏi mua nằm tại Chợ và có thời hạn. Bán nhanh hoặc đồng ý nhượng vẫn phải giữ lại tối thiểu 5 đấu sĩ trong phủ.'],
    ['Cứu trợ phá sản','Nếu ngân khố xuống âm bạc, bấm chân dung Quân sư góc dưới trái Phủ để nhận '+money(Q.RESCUE)+' tiền tích góp (dùng 1 lần mỗi ván chơi).']
   ]},
  {group:'Cơ sở & Kinh tế',title:'Sổ thu chi & Kết tuần',
   lead:'Lương toàn đội (gồm cả dự bị và người dưỡng thương) được trừ mỗi khi sang tuần mới.',
   points:[
    ['Dự toán trước khi sang tuần','Đối chiếu cột Thu / Chi và bạc cuối tuần ở bảng Dự toán để tránh hụt lương ở tuần tới.'],
    ['Kiểm tra Sổ tuần','Bấm số bạc trên thanh đầu để mở Ngân khố và Sổ tuần, ghi đủ mọi khoản vé, thưởng, mua bán và lương.']
   ]},
  {group:'Giải đấu & Sự kiện',title:'Lịch 20 tuần, 4 Hạng giải & Cúp',
   lead:'Mỗi mùa kéo dài 20 tuần: 14 vòng giải chính, xen kẽ Lôi Đài, tuần Chợ Gò và 3 tuần Cúp Quốc gia.',
   points:[
    ['4 Hạng giải','Lộ trình: Giải Làng → Giải Huyện → Giải Trấn → Quốc tuyển. Top 2 thăng hạng đến Quốc tuyển, hạng 7–8 xuống hạng.'],
    ['Giải vòng tròn (2 ván/tuần)','Mỗi cuộc đấu đánh đủ 2 ván: thắng 2–0 được 3 điểm, hòa 1–1 mỗi bên 1 điểm. Giữa 2 ván được đổi đội hình và chiến thuật để gỡ hòa.'],
    ['Cúp Quốc gia (Tuần 18–20)','Tứ kết, Bán kết, Chung kết đánh loại trực tiếp thể thức thắng 2 ván (BO3) mới đi tiếp.'],
    ['Nhiệm vụ mùa','Sau chuỗi 10 Nhiệm vụ nhập môn, mỗi mùa có 3 mốc Nhiệm vụ mùa tự động trả bạc khi đạt.']
   ]},
  {group:'Giải đấu & Sự kiện',title:'Lôi Đài & Đại Hội Chiêu Hiền',
   lead:'Các giải phụ xen kẽ trong mùa giúp kiếm thêm bạc, XP và cơ hội đón nhân tài mạnh.',
   points:[
    ['Lôi Đài Đơn (Tuần 4) & Ba (Tuần 9)','Đóng phí dự giải để thi đấu 1v1 hoặc 3v3 lấy thưởng bạc và XP. Có thể bỏ qua không mất phí; nếu bị thương giữa giải được chọn dự bị khỏe vào thay.'],
    ['Đại Hội Chiêu Hiền (Tuần 14, từ Mùa 2)','8 phủ lần lượt chọn 5 trong 48 nhân tài (thứ tự đảo chiều mỗi lượt), rồi đấu loại trực tiếp thắng 2 ván để đi tiếp.'],
    ['Thưởng Đại Hội','Vô địch được đón miễn phí 1 người trong 5 đấu sĩ vừa thi đấu về phủ; Á quân có quyền mua 1 người với '+money(Q.CH_RULE.price)+'.']
   ]},
  {group:'Giải đấu & Sự kiện',title:'Chợ Gò & Phán xử Phủ chủ',
   lead:'Đừng bỏ qua phiên chợ hiếm mỗi mùa một lần và các vị khách xin gặp ở thanh đáy Phủ.',
   points:[
    ['Chợ Gò (Tuần 14)','Mỗi mùa chỉ họp một phiên duy nhất gồm 6 món quý (4 bình chỉ số + 2 thuốc hiếm), mỗi món chỉ mua 1 cái. Nên tích sẵn bạc từ đầu mùa.'],
    ['Có người xin gặp (Phán xử)','Khi thanh đáy Phủ hiện nút "Có người xin gặp", bấm tiếp khách và đóng triện lựa chọn — quyết định tác động trực tiếp tới bạc, XP, phong độ hoặc chấn thương.']
   ]},
  {group:'Vân Du & Nhà kho',title:'Vân Du & Danh tướng Bùi Khê',
   lead:'Mở khóa khi phủ lên Giải Huyện. Cử dự bị chu du các vùng đất Đại Việt để gặp truyện, gom Kỷ vật và Bảo vật.',
   points:[
    ['Cử người đi Vân Du','Chỉ cử được đấu sĩ dự bị (không trong đội ra sân, không chấn thương). Mỗi chuyến đi mất 1–4 tuần; thiên phú nhẹ gót giúp về sớm hơn.'],
    ['3 kiểu lựa chọn sự kiện','Mỗi truyện có phương án Chắc ăn, Liều (thưởng cao nhưng có rủi ro thương tích hoặc gặp trùm) và Sở trường nếu cử đúng binh chủng phù hợp.'],
    ['Kỷ vật & Bảo vật','Gom đủ 3 món và 6 món Kỷ vật của từng vùng sẽ kích thêm buff toàn đội vĩnh viễn. Hoàn tất truyện dài nhận Bảo vật để trang bị.'],
    ['Chuỗi 7 hồi Bùi Khê','Hoàn thành chuỗi truyện riêng của Bùi Khê để mời danh tướng (thiên phú Voi Không Lùi, bảo vật Khăn Đỏ) gia nhập phủ.']
   ]},
  {group:'Vân Du & Nhà kho',title:'Nhà kho ['+GSPhim.nhan('kho')+'] · Thuốc, Kỷ vật & Bảo vật',
   lead:'Bấm biểu tượng Nhà kho ở góc dưới trái (phím '+GSPhim.nhan('kho')+') để kéo thả vật phẩm trực tiếp lên chân dung đấu sĩ.',
   points:[
    ['Bình chỉ số thường','Bình Thể, Lực, Thủ, Tốc, Hiểm cộng chỉ số vĩnh viễn. Mỗi đấu sĩ uống tối đa 4 bình thường trong cả sự nghiệp.'],
    ['Thuốc hồi phục','Trà Sen hồi +10 phong độ; Thuốc Nam rút ngắn 1 tuần dưỡng thương (khi còn trên 1 tuần).'],
    ['Thuốc quý Chợ Gò','Bình Thiên Cơ thêm 1 lượt thẻ chỉ số (tối đa 2 lần/người); Thuốc Lú chọn lại toàn bộ thẻ & nhánh Tuyệt học; Thuốc Trường Sinh kéo dài tuổi giải nghệ thêm 10 năm.'],
    ['Kỷ vật & Bảo vật','Kỷ vật chỉ cần có trong kho là tự cộng cho cả đội. Bảo vật kéo thả vào người muốn trang bị và có thể đổi người miễn phí giữa các cuộc đấu.']
   ]},
  {group:'Phím tắt',title:'Phím tắt Phủ & Trong trận',
   lead:'Phím ở Phủ đổi được trong Cài đặt → Phím tắt; phím trong trận dùng cố định để điều khiển nhanh khi đánh.',
   keys:[
    {head:'Phím trong trận đấu (cố định)',items:[
     ['1 – 5','Tung Tuyệt chiêu đấu sĩ (khi ở chế độ Thủ công)'],
     ['A','Chuyển chế độ Tự động / Thủ công'],
     ['X / Tab','Đổi tốc độ trận đấu ×1 / ×2'],
     ['Space / P','Tạm dừng / Tiếp tục trận đấu'],
     ['Esc','Đóng tạm dừng hoặc mở xác nhận rời ván']
    ]},
    {head:'Phím ở Phủ (đổi được trong Cài đặt)',items:[
     [menus.map(([k])=>GSPhim.nhan(k)).join(' · '),'Chuyển nhanh 7 mục chính trên thanh điều hướng'],
     [GSPhim.nhan('go'),'Bấm nút đỏ hành động chính (Xuất trận / Sang tuần…)'],
     [GSPhim.nhan('quick'),'Đánh nhanh một ván'],
     [GSPhim.nhan('kho'),'Mở Nhà kho (Thuốc, Kỷ vật, Bảo vật)'],
     [GSPhim.nhan('book'),'Mở Bách khoa'],
     [GSPhim.nhan('options')+' / Esc','Mở Cài đặt / Đóng cửa sổ đang mở']
    ]}
   ]}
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
