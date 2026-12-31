'use strict'
const $=id=>document.getElementById(id), day=86400000, date=t=>Math.floor((t+7*3600000)/day)
const fmt=x=>Number.isFinite(x)?x.toLocaleString('vi-VN',{maximumFractionDigits:1}):'—'
const esc=x=>String(x??'—').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const sum=(a,f=x=>x)=>a.reduce((n,x)=>n+(Number(f(x))||0),0),avg=(a,f=x=>x)=>{const v=a.map(f).filter(Number.isFinite);return sum(v)/v.length}
const pct=(x,n)=>n?fmt(x*100/n)+'%':'—',ratio=(a,f)=>pct(a.filter(f).length,a.length)
const unique=(a,f=e=>e.person)=>new Set(a.map(f)).size
const group=(a,f)=>{const m=new Map();for(const x of a){const k=f(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x)}return [...m].sort((a,b)=>b[1].length-a[1].length)}
const q=(a,p)=>{const v=a.filter(Number.isFinite).sort((x,y)=>x-y);return v[Math.ceil(v.length*p)-1]}
const names={...window.GSNames,pc:'PC',mobile:'Điện thoại',vi:'Tiếng Việt',en:'Tiếng Anh',league:'Giải',cup:'Cúp',practice:'Trận tập',duel:'Lôi Đài 1v1',trio:'Lôi Đài 3v3','van-du':'Vân Du','chieu-hien':'Chiêu Hiền',match:'Thưởng trận',wage:'Lương',ticket:'Vé',broadcast:'Phát sóng',quest:'Nhiệm vụ',season:'Cuối mùa',refund:'Hoàn bạc',buy:'Chiêu mộ',sell:'Bán quân',result:'Kết quả ván',week:'Qua tuần',upgrade:'Nâng công trình',reroll:'Đổi thẻ','rookie-buy':'Tân binh',lineup:'Đội hình','team-plan':'Chiến thuật',balanced:'Cân bằng',open:'Vào game',ready:'Tải xong',play:'Tương tác',found:'Lập Phủ',battle:'Kết thúc ván',series:'Quyết toán',offer:'Mời thẻ',choice:'Chọn thẻ',market:'Chợ',error:'Lỗi',asset:'Tài nguyên',script:'JavaScript',promise:'Tác vụ bất đồng bộ',combat:'Sân đấu',save:'Lưu game',recruit:'Tuyển quân',leave:'Rời Phủ',guide:'Hướng dẫn',five:'Đủ đội',blocked:'Bị chặn',battle_start:'Vào sân'}
const name=k=>Object.hasOwn(names,k)?names[k]:k
const tier=k=>({4:'Làng',3:'Huyện',2:'Trấn',1:'Quốc tuyển'})[k]||k
const box=(title,html,hint='')=>'<section class="box"><h2>'+esc(title)+'</h2>'+(hint?'<p>'+esc(hint)+'</p>':'')+html+'</section>'
const kpis=(...a)=>'<div class="kpis">'+a.map(([k,v,h])=>'<article>'+esc(k)+'<b>'+esc(v)+'</b><small>'+esc(h||'')+'</small></article>').join('')+'</div>'
const empty='<div class="empty">Chưa có dữ liệu trong phạm vi này.</div>'
const table=(title,cols,rows,hint)=>box(title,rows.length?'<div class="scroll"><table><thead><tr>'+cols.split('|').map(c=>'<th tabindex="0">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(typeof v==='number'?fmt(v):v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':empty,hint)
const bars=(title,rows,n,hint)=>box(title,n?rows.map(([k,v])=>'<div class="bar">'+esc(k)+'<div><i style="width:'+Math.min(100,100*v/n)+'%"></i></div><b>'+fmt(v)+'</b><span>'+pct(v,n)+'</span></div>').join(''):empty,hint)
const split=(a,b)=>'<div class="split">'+a+b+'</div>'
const tabs=['Tổng quan','Hành trình','Độ khó','Đấu sĩ','Thẻ & thiên phú','Kinh tế','Phát triển','Hiệu năng']
let key='',events=[],now=Date.now(),tab=0,epoch=0
const filters={days:'7',build:'',balance:'',platform:'',lang:'',season:'',tier:'',mode:'',week:'',level:'',gap:'',grade:''}
const fields={days:'Thời gian',build:'Bản game',balance:'Bản cân bằng',platform:'Thiết bị',lang:'Ngôn ngữ',season:'Mùa',tier:'Hạng',week:'Tuần',mode:'Chế độ',level:'Cấp quân',gap:'Lệch lực chiến',grade:'Phẩm'}
const lists={days:[1,7,14,30,60,90],level:['1–10','11–20','21–40','41–60'],gap:['Yếu hơn','Ngang sức','Mạnh hơn'],grade:[1,2,3,4,5]}
function renderFilters(){
 const active=['days','build','balance','platform','lang',...(tab>=2&&tab<=6?['season','tier','week']:[]),...(tab>=2&&tab<=4?['mode','gap']:[]),...([3,4].includes(tab)?['level','grade']:[])]
 $('filters').innerHTML=active.map(k=>{
  const values=lists[k]||[...new Set(events.map(e=>k==='mode'?e.data.mode:e[k]).filter(Boolean))].sort((x,y)=>String(x).localeCompare(String(y),'vi',{numeric:true}))
  if(!values.map(String).includes(filters[k]))filters[k]=''
  return '<label>'+fields[k]+'<select id="filter-'+k+'" data-k="'+k+'">'+(k==='days'?'':'<option value="">Tất cả</option>')+values.map(v=>'<option value="'+esc(v)+'" '+(String(v)===filters[k]?'selected':'')+'>'+esc(k==='days'?v+' ngày':k==='tier'?tier(v):name(v))+'</option>').join('')+'</select></label>'
 }).join('')
}
const diff=d=>d.power?.[1]?100*(d.power[0]/d.power[1]-1):NaN
const gap=d=>!Number.isFinite(diff(d))?'':diff(d)<-10?'Yếu hơn':diff(d)>10?'Mạnh hơn':'Ngang sức'
const win=e=>e.data.outcome==='win',lose=e=>e.data.outcome==='lose'
function render(){
 $('title').textContent=tabs[tab]
 $('nav').innerHTML=tabs.map((t,i)=>'<button data-i="'+i+'" class="'+(i===tab?'on':'')+'">'+t+'</button>').join('')
 renderFilters()
 const today=date(now),from=today-Number(filters.days)+1,match=(k,v)=>!$('filter-'+k)||!filters[k]||String(v)===filters[k]
 const all=events.filter(e=>['platform','build','balance','lang','tier','season','week'].every(k=>match(k,e[k])))
 const rows=all.filter(e=>date(e.at)>=from&&date(e.at)<=today),get=k=>rows.filter(e=>e.name===k)
 const plays=get('play'),opens=get('open'),weeks=get('week'),sessions=unique(plays,e=>e.session),cash=get('cash')
 const battles=get('battle').filter(e=>match('mode',e.data.mode)&&match('gap',gap(e.data))),series=get('series').filter(e=>match('mode',e.data.mode))
 const lv=n=>n<=10?'1–10':n<=20?'11–20':n<=40?'21–40':'41–60'
 const own=battles.flatMap(e=>e.data.units.filter(u=>!u.side&&match('level',lv(u.lv))&&match('grade',u.grade)).map(u=>({...u,e})))
 const minutes=sum(get('active'),e=>e.data.ms)/60000
 const byWeek=a=>group(a,e=>[e.season,e.week].join('.')).sort(([a],[b])=>a.localeCompare(b,'vi',{numeric:true}))
 const dayList=Array.from({length:Number(filters.days)},(_,i)=>from+i)
 const label=d=>new Date(d*day).toISOString().slice(5,10).split('-').reverse().join('/')
 const counts=new Map(group(plays,e=>date(e.at)).map(([d,a])=>[d,unique(a)])),peak=Math.max(1,...counts.values())
 let html=''
 if(tab===0){
  const plot='<div class="plot">'+dayList.map((d,i)=>{
   const n=counts.get(d)||0,show=i%Math.ceil(dayList.length/7)===0||i===dayList.length-1&&dayList.length<15
   return '<div title="'+label(d)+' · '+n+'" style="height:'+Math.max(0.3,100*n/peak)+'%">'+(show?'<span>'+n+'</span><small>'+label(d)+'</small>':'')+'</div>'
  }).join('')+'</div>'
  const people=group(all.filter(e=>e.name==='play'),e=>e.person).map(([,a])=>[date(a[0].at),new Set(a.map(e=>date(e.at)))]).filter(([d])=>d>=from)
  const retention=[1,3,7,14,30].map(n=>{const a=people.filter(([d])=>d+n<today),back=a.filter(([d,days])=>days.has(d+n)).length;return ['D'+n,back,a.length,pct(back,a.length)]})
  html=kpis(['Người chơi hôm nay',fmt(counts.get(today)||0),'Đã có tương tác'],['Người trong kỳ',fmt(unique(plays)),fmt(sessions)+' phiên chơi'],['Phút / phiên',fmt(minutes/sessions),'Hoạt động ước tính'],['Ván đã lưu',fmt(battles.length),fmt(series.length)+' cuộc đấu'],['Lập Phủ',fmt(unique(get('found'))),'Trình duyệt riêng biệt'])
  html+=split(box('Người chơi theo ngày',plot,'Mỗi trình duyệt được tính một lần trong ngày.'),table('Quay lại đúng ngày','Mốc|Trở lại|Đủ thời gian|Tỷ lệ',retention,'Từ lần tương tác đầu quan sát được trong 90 ngày. Chỉ tính ngày đã trọn vẹn.'))
  html+=table('Hoạt động theo phiên bản','Bản game|Cân bằng|Người chơi|Phiên|Ván|Thắng ván|Lỗi',group(rows,e=>e.build+' / '+e.balance).map(([k,a])=>{const p=a.filter(e=>e.name==='play'),b=a.filter(e=>e.name==='battle');return [...k.split(' / '),unique(p),unique(p,e=>e.session),b.length,ratio(b,win),a.filter(e=>e.name==='error').length]}))
 }
 if(tab===1){
  const fresh=opens.filter(e=>!e.data.existing),ids=new Set(fresh.map(e=>e.person)),cohort=rows.filter(e=>ids.has(e.person))
  const milestones=[['Mở game',e=>e.name==='open'],['Tải xong',e=>e.name==='ready'],['Lập Phủ',e=>e.name==='found'],['Hoàn tất tập',e=>e.name==='guide'&&e.data.stage==='chest'],['Đủ 5 quân',e=>e.name==='five'||e.name==='found'&&e.data.size>=5],['Đấu giải',e=>e.name==='series'&&e.data.mode==='league'],['Xong tuần 3',e=>e.name==='week'&&e.week===3],['Xong mùa 1',e=>e.name==='week'&&e.season===1&&e.data.seasonEnd],['Lên Huyện',e=>e.tier===3],['Lên Trấn',e=>e.tier===2],['Quốc tuyển',e=>e.tier===1||e.data.nextTier===1]]
  const last=group(rows.filter(e=>!['active','xp','cash'].includes(e.name)),e=>e.session).map(([,a])=>a.at(-1)).filter(e=>now-e.at>1800000)
  html=split(bars('Mốc của người mới',milestones.map(([k,f])=>[k,unique(cohort.filter(f))]),ids.size,'Mở khi chưa có save. Có thể bỏ qua tập. Các mốc tính độc lập.'),table('Hành động cuối phiên','Thao tác|Phiên|Tỷ lệ',group(last,e=>e.data.type||e.name).map(([k,a])=>[name(k),a.length,pct(a.length,last.length)]),'Phiên không còn sự kiện trong 30 phút. Không suy diễn người chơi đã bỏ game.'))
  html+=split(table('Nhiệm vụ chính','Bước|Người xong|Lượt',group(get('quest'),e=>e.data.step).map(([s,a])=>[s,unique(a),a.length])),table('Hướng dẫn','Bước|Người|Lượt',group(get('guide'),e=>e.data.enabled?e.data.step||e.data.stage:'Bỏ qua').map(([s,a])=>[s,unique(a),a.length])))
  html+=table('Tiến trình cuối cùng ghi nhận','Mùa.tuần|Lượt chơi riêng biệt',byWeek(group(rows.filter(e=>e.save),e=>e.save).map(([,a])=>a.at(-1))).map(([k,a])=>[k,a.length]))
 }
 if(tab===2){
  const summarize=([k,a])=>[name(k),a.length,unique(a),ratio(a,win),ratio(a,e=>!win(e)&&!lose(e)),ratio(a,lose),avg(a,e=>e.data.elapsed),avg(a,e=>diff(e.data)),avg(a,e=>e.data.units.filter(u=>!u.side&&!u.dead).length)]
  const cols='|Ván|Người|Thắng|Hòa|Thua|Giây TB|Lệch lực %|Quân còn'
  const ended=new Set(get('battle').map(e=>e.data.match))
  html=kpis(['Đã chốt ván',battles.length],['Thắng ván',ratio(battles,win)],['Giây mô phỏng',fmt(avg(battles,e=>e.data.elapsed))],['Tua / bỏ qua',ratio(battles,e=>e.data.fast||e.data.skipped)])
  html+=table('Độ khó từng tuần','Mùa.tuần'+cols,byWeek(battles).map(summarize),'Ngang sức khi chênh lực chiến trong ±10%. Mỗi ván tính một lần.')
  html+=table('Đối thủ và chiến thuật','Đối thủ · Ta / AI'+cols,group(battles,e=>[e.data.enemy||name(e.data.mode),name(e.data.plan),name(e.data.ai)].join(' · ')).map(summarize))
  if(!filters.gap)html+=table('Cuộc đấu đã quyết toán','Mùa.tuần · Chế độ|Trận|Thắng|Hòa|Thua|Bỏ cuộc',group(series,e=>e.season+'.'+e.week+' · '+name(e.data.mode)).map(([k,a])=>[k,a.length,ratio(a,win),ratio(a,e=>!win(e)&&!lose(e)),ratio(a,lose),a.filter(e=>e.data.forfeit).length]),'Mỗi cuộc đấu có thể gồm nhiều ván. '+get('battle_start').filter(e=>match('mode',e.data.mode)&&!ended.has(e.data.match)).length+' ván bắt đầu chưa có kết quả trong kỳ.')
 }
 if(tab===3){
  html=table('Hiệu quả từng loại quân','Đấu sĩ|Có mặt / ván|Lượt ra sân|Người|Thắng|MVP|Gục đầu đội|Chết trước chiêu|Chiêu TB|Sống (s)|DPS|Sát thương|Chịu đòn|Hồi máu|Hạ|Hỗ trợ',group(own,u=>u.key).map(([k,a])=>{
   const b=[...new Set(a.map(u=>u.e))]
   return [name(k),pct(b.length,battles.length),a.length,unique(b),ratio(b,win),ratio(a,u=>u.mvp),ratio(a,u=>u.dead&&u.life===Math.min(...u.e.data.units.filter(t=>!t.side&&t.dead).map(t=>t.life))),ratio(a.filter(u=>u.casts!=null),u=>u.dead&&!u.casts),avg(a,u=>u.casts),avg(a,u=>u.life),sum(a,u=>u.dmg)/sum(a,u=>u.life),...['dmg','taken','heal','kills','assists'].map(n=>avg(a,u=>u[n]))]
  }),'Chỉ đội người chơi. Cùng loại xuất hiện nhiều lần vẫn tính một kết quả ván. Lọc cấp, phẩm và lực trước khi so sánh.')
  html+=table('Tuyển và rời Phủ','Đấu sĩ|Lượt có ở Chợ|Tuyển từ Chợ|Mọi nguồn vào|Bán|Rời Phủ',group([...get('market').flatMap(e=>e.data.keys.map(key=>({key,mark:true}))),...get('recruit').map(e=>({...e.data,in:true})),...get('leave').map(e=>e.data)],x=>x.key).map(([k,a])=>[name(k),a.filter(x=>x.mark).length,a.filter(x=>x.in&&['buy','rookie-buy'].includes(x.source)).length,a.filter(x=>x.in).length,a.filter(x=>x.source==='sell').length,a.filter(x=>!x.mark&&!x.in).length]),'Cùng kỳ và hạng, không lọc theo thông số trận.')
 }
 if(tab===4){
  const picks=get('choice'),selected=new Map(picks.map(e=>[e.data.offer,e.data.pick])),redraw=new Set(get('reroll').map(e=>e.data.offer))
  const offered=get('offer').filter(e=>match('level',lv(e.data.lv))).flatMap(e=>e.data.options.map(k=>({k,id:e.data.offer})))
  html=kpis(['Lượt mời',get('offer').length],['Đã chọn',picks.length],['Đổi bộ',redraw.size],['Giây chọn trung vị',fmt(q(picks.map(e=>e.data.ms/1000),.5))])
  html+=table('Chọn thẻ nâng cấp','Thẻ|Được mời|Được chọn|Tỷ lệ chọn|Bỏ qua có chọn khác|Đổi bộ',group(offered,x=>x.k).map(([k,a])=>{const count=a.filter(x=>selected.get(x.id)===k).length;return [name(k),a.length,count,pct(count,a.length),a.filter(x=>selected.has(x.id)).length-count,a.filter(x=>redraw.has(x.id)).length]}),'Lượt mời tính theo mốc cấp. Các bộ chưa chọn vẫn nằm trong mẫu số. Bộ lọc trận chỉ áp dụng bên dưới.')
  const skills=own.flatMap(u=>[...new Set([...u.cards,...u.stats])].map(k=>({k,u,p:u.proc?.[k]})))
  html+=table('Thẻ trong trận','Thẻ|Lượt mang|Thắng|Có hiệu ứng|Hiệu ứng TB|Bị chặn|Sát thương thẻ|Hồi máu thẻ|Khiên hấp thụ|Khống chế (s)',group(skills,x=>x.k).map(([k,a])=>[name(k),a.length,ratio([...new Set(a.map(x=>x.u.e))],win),a.filter(x=>x.p?.effects).length,...['effects','blocked','damage','heal','shield','cc'].map(n=>a.some(x=>x.p)?avg(a,x=>(x.p?.[n]||0)/(n==='cc'?1000:1)):null)]),'Chỉ các hiệu ứng engine có ghi. Một chiêu có thể tạo nhiều hiệu ứng. Khống chế là tổng thời lượng áp dụng, có thể chồng nhau. Dấu — là chưa đo được.')
  html+=table('Thiên phú đang dùng','Thiên phú|Lượt mang|Người|Thắng ván|Sát thương TB|Hồi máu TB|Sống (s)',group(own.flatMap(u=>u.talents.map(k=>({u,k}))),x=>x.k).map(([k,a])=>{const b=[...new Set(a.map(x=>x.u.e))];return [name(k),a.length,unique(b),ratio(b,win),avg(a,x=>x.u.dmg),avg(a,x=>x.u.heal),avg(a,x=>x.u.life)]}),'Số liệu của quân mang thiên phú. Chưa tách riêng tác động nhân quả.')
 }
 if(tab===5){
  const income=a=>sum(a,e=>Math.max(0,e.data.change)),expense=a=>sum(a,e=>Math.max(0,-e.data.change)),blocked=get('blocked').filter(e=>e.data.reason==='silver')
  html=kpis(['Thu bạc',fmt(income(cash))],['Chi bạc',fmt(expense(cash))],['Chênh lệch',fmt(income(cash)-expense(cash))],['Thiếu bạc',unique(blocked),'Người bị từ chối lệnh'])
  html+=table('Ngân khố từng tuần','Mùa.tuần|Người|Thu|Chi|Ròng|Bạc cuối trung vị|Âm bạc|Thiếu bạc',byWeek([...cash,...weeks,...blocked]).map(([k,a])=>{const w=a.filter(e=>e.name==='week');return [k,unique(a),income(a),expense(a),income(a)-expense(a),q(w.map(e=>e.data.silver),.5),ratio(w,e=>e.data.silver<0),unique(a.filter(e=>e.name==='blocked'))]}))
  html+=split(table('Nguồn thu và khoản chi','Nguồn|Lượt|Thu|Chi',group(cash,e=>e.data.reason).map(([k,a])=>[name(k),a.length,income(a),expense(a)])),table('Không đủ bạc','Thao tác|Người|Lượt',group(blocked,e=>e.data.type).map(([k,a])=>[name(k),unique(a),a.length]),'Chỉ tính thao tác đã được gửi đến bộ kiểm tra của game.'))
 }
 if(tab===6){
  html=table('Phát triển cuối tuần','Mùa.tuần|Mẫu|Lực trước đổi tuần|Cấp chính|Cấp dự bị|Cấp cao|Cấp thấp|Thẻ / quân|Quân / Phủ|Chấn thương|Phong độ',byWeek(weeks).map(([k,a])=>{const p=a.flatMap(e=>e.data.people);return [k,a.length,avg(a,e=>e.data.power),avg(p.filter(x=>x.main),x=>x.lv),avg(p.filter(x=>!x.main),x=>x.lv),q(p.map(x=>x.lv),1),q(p.map(x=>x.lv),.001),avg(p,x=>x.cards),p.length/a.length,ratio(p,x=>x.injured),avg(p,x=>x.form)]}))
  html+=split(table('XP theo nguồn','Nguồn|XP|Người',group(get('xp'),e=>e.data.source).map(([k,a])=>[name(k),sum(a,e=>e.data.value),unique(a)])),table('Thăng hạng','Chuyển hạng|Lượt|Mùa trung vị',group(get('season'),e=>tier(e.data.from)+' → '+tier(e.data.to)).map(([k,a])=>[k,a.length,q(a.map(e=>e.season-1),.5)])))
  html+=table('Cấp công trình trung bình','Mùa.tuần|Doanh Trại|Thám Báo|Lò Đào Tạo|Kho Phủ|Tĩnh Thất|Chợ|Võ Đường|Y Quán',byWeek(weeks).map(([k,a])=>[k,...['dt','tb','ldt','kb','tt','cho','vd','yt'].map(b=>avg(a,e=>e.data.buildings[b]))]))
  html+=table('Chạm mốc cấp lần đầu trong kỳ','Mốc|Lượt chơi|Mùa trung vị|Tuần trung vị',[20,40,60].map(n=>{const a=group(weeks.filter(e=>e.data.people.some(p=>p.lv>=n)),e=>e.save).map(([,v])=>v[0]);return [n,a.length,q(a.map(e=>e.season),.5),q(a.map(e=>e.week),.5)]}))
 }
 if(tab===7){
  const ready=get('ready'),ms=ready.map(e=>e.data.ms/1000),errors=get('error'),watch=battles.filter(e=>e.data.fps>0)
  html=kpis(['Phiên mở',opens.length],['Sẵn sàng',pct(ready.length,opens.length)],['Tải P50 (s)',fmt(q(ms,.5))],['Tải P90 (s)',fmt(q(ms,.9))],['Phiên gặp lỗi',unique(errors,e=>e.session)])
  html+=table('Trải nghiệm theo thiết bị','Thiết bị · Trình duyệt|Mở|Tải xong|Tải TB (s)|FPS TB|Thời gian dưới ~30 FPS|Lỗi',group(rows,e=>name(e.platform)+' · '+e.browser).map(([k,a])=>[k,a.filter(e=>e.name==='open').length,a.filter(e=>e.name==='ready').length,avg(a.filter(e=>e.name==='ready'),e=>e.data.ms/1000),avg(a,e=>e.data.fps),avg(a,e=>e.data.slow),a.filter(e=>e.name==='error').length]),'FPS ước tính từ nhịp vẽ khi xem trận. Cột thời gian là phần trăm. '+watch.length+' ván đo được.')
  html+=split(table('Loại lỗi','Nhóm|Phiên|Người',group(errors,e=>e.data.kind).map(([k,a])=>[name(k),a.length,unique(a)])),table('Tốc độ trận','Chế độ|Ván|Tỷ lệ',group(battles,e=>e.data.fast||e.data.skipped?'Bỏ qua':e.data.speed?'×'+e.data.speed:'Xem').map(([k,a])=>[k,a.length,pct(a.length,battles.length)])))
 }
 $('report').innerHTML=rows.length?html:box('Chưa có sự kiện',empty,'Dữ liệu sẽ xuất hiện sau khi V6B gửi các lượt chơi mới. Có thể đổi khoảng thời gian hoặc bộ lọc.')
}
$('filters').onchange=e=>{filters[e.target.dataset.k]=e.target.value;render()}
$('nav').onclick=e=>{if(e.target.dataset.i!=null){tab=+e.target.dataset.i;render()}}
$('report').onclick=e=>{
 const h=e.target.closest('th');if(!h)return
 const body=h.closest('table').tBodies[0],asc=h.dataset.sort!=='asc'
 const value=r=>r.cells[h.cellIndex].textContent
 const numeric=v=>Number(v.replaceAll('.','').replace(',','.').replace('%',''))
 const sorted=[...body.rows].sort((a,b)=>{const x=value(a),y=value(b);return (asc?1:-1)*(Number.isFinite(numeric(x)-numeric(y))?numeric(x)-numeric(y):x.localeCompare(y,'vi',{numeric:true}))})
 sorted.forEach(r=>body.append(r));h.dataset.sort=asc?'asc':'desc'
}
$('report').onkeydown=e=>{if(e.target.tagName==='TH'&&e.key==='Enter')e.target.click()}
function logout(){epoch++;key='';events=[];$('key').value='';$('panel').hidden=$('lock').hidden=true;$('login').hidden=false;for(const id of ['report','filters','time','status','note'])$(id).textContent=''}
async function load(){
 const job=++epoch,buf=[],msg=$('login').hidden?$('note'):$('status')
 $('reload').disabled=$('login').querySelector('button').disabled=true
 try{
  let cursor=''
  do{
   msg.textContent='Đang đọc thống kê… '+fmt(buf.length)
   const r=await fetch('/api/gs-insights'+cursor,{headers:{Authorization:'Bearer '+key},cache:'no-store',credentials:'omit',redirect:'error'})
   if(job!==epoch)return
   if(r.status===401){logout();$('status').textContent='Khóa quản trị không đúng.';return}
   if(!r.ok)throw Error()
   const data=await r.json();if(job!==epoch)return
   now=data.now;buf.push(...data.events)
   const end=buf.at(-1);cursor=data.more?'?at='+end.at+'&id='+end.id:''
  }while(cursor)
  events=buf.sort((a,b)=>a.at-b.at||a.seq-b.seq);msg.textContent='';$('key').value=''
  $('panel').hidden=$('lock').hidden=false;$('login').hidden=true
  $('time').textContent='Đã cập nhật '+new Date(now).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})
  render()
 }catch{if(job===epoch)msg.textContent='Không đọc được dữ liệu. Vui lòng thử lại.'}
 finally{$('reload').disabled=$('login').querySelector('button').disabled=false}
}
$('lock').onclick=logout;$('reload').onclick=load
$('login').onsubmit=e=>{e.preventDefault();key=$('key').value.trim();load()}
addEventListener('pagehide',logout)
