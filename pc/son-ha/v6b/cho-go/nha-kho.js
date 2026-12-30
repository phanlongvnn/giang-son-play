'use strict'
// Nhà kho: ô góc trái mọi tab, phím I, lưới ô, kéo thả vào người (docs/KICH_BAN_CHO_GO.md).
window.GSKho=(()=>{
 const {P,TRUYEN,VUNG}=GSVanDuData,V=Q.VD
 // Món: [tên, tác dụng, bậc]
 const binh=k=>KV.chu(KV.binh[k])+', vĩnh viễn'
 const THUOC={
  the:['Bình Thể',binh('the'),'thuong'],luc:['Bình Lực',binh('luc'),'thuong'],thu:['Bình Thủ',binh('thu'),'thuong'],
  toc:['Bình Tốc',binh('toc'),'thuong'],hiem:['Bình Hiểm',binh('hiem'),'thuong'],
  trasen:['Trà Sen','Hồi 10 phong độ','thuong'],thuocnam:['Thuốc Nam','Bớt 1 tuần chấn thương','thuong'],
  thienco:['Bình Thiên Cơ','Thêm một lượt chọn thẻ chỉ số','quy'],lu:['Thuốc Lú','Chọn lại toàn bộ thẻ, giữ nguyên cấp','quy'],
  truongsinh:['Thuốc Trường Sinh','Giải nghệ muộn thêm 10 năm','quy']
 }
 for(const [key,m] of Object.entries(V.supplies)){
  THUOC[key]=[m.name,m.desc||(m.roll?m.roll.map((r,i)=>r+' '+m.rates[i]+'%').join(' · ')+'<br>Rút lại một chỉ số, có thể giảm hạng.':m.xp?'Tăng '+m.xp+' XP cho một đấu sĩ, tối đa cấp 60':m.silver?'Thêm '+m.silver+' bạc vào quỹ phủ':key==='doimenh'?'Ô 1 · 90% tím, 10% cam. Ô 2 · 100% tím. Giữ nguyên ô còn lại.':'Đổi ngẫu nhiên một thiên phú cùng bậc, giữ nguyên ô còn lại'),m.desc?m.rare?'quy':'thuong':m.roll&&m.grade==='II'||!m.grade||m.grade==='III'?'quy':'thuong']
 }
 const BAU={
  matna:'Né +12%, xung phong +50%',longga:'Khiên +14%, chí mạng +5%',mucovuot:'Giáp +8, giáp cả đội +7%',mukhongvuot:'Giáp +8, công +15% khi dưới nửa máu',
  nieucom:'XP dự bị +10%',caydan:'Máu đội ra sân +5%',codo:'Xung phong +50%, máu +6%',duisat:'Chí mạng +8%',khando:'Máu +12%, hút máu 12%'
 }
 const BAC={thuong:'Thường',quy:'Quý',co:'Cổ vật'}
 const vung=Object.entries(VUNG).map(([key,v])=>({key,ten:v.ten,khoa:v.khoa,mua:P.vung[key]?.mua,mon:Object.keys(TRUYEN).filter(k=>TRUYEN[k].vung===key)}))
 const bac=k=>THUOC[k]?.[2]||P.baoVat[k]?.bac||(k==='loidan'?'co':'thuong')
 const ten=k=>THUOC[k]?.[0]||P.baoVat[k]?.ten||(k==='loidan'?'Lời dặn của thầy Tiều Ẩn':TRUYEN[k].vat)
 const congDung=k=>THUOC[k]?.[1]||BAU[k]||(k==='loidan'?'+2% sức chiêu cả đội':KV.chu(KV.mon[k])+' cả đội')
 // Thứ tự hàng/cột trong vật-phẩm 4 × 4, ô trống dành cho hình phụ.
 const atlas=['thambao','chieuhien','homenh','doivan','doimenh','tiemnang','tiemnang2',null,
  'sach1','sach2','sach3',null,'tui1','tui2','tui3',null]
 const itemArt=k=>{
  const i=atlas.indexOf(k)
  return '<i class="hinh khoArt" style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i>'
 }
 const hinh=(k,grade=true)=>{
  const m=V.supplies[k]
  if(m)return itemArt(k)+(grade&&m.grade?'<b class="khoGrade">'+m.grade+'</b>':'')
  const i=GSMon.indexOf(k);return '<i class="hinh" style="background-position:'+i%10*100/9+'% '+Math.floor(i/10)*100/6+'%"></i>'}
 const loiDan=()=>!!game.receipts['tieu-an:gift'],dangDau=()=>game.series&&!game.series.settled
 const u={tab:'thuoc',mon:null,ai:null,slot:null,hoi:false,tin:''}
 let dlg,doi=false,keo=null,vuaKeo=false

 // Lưu một lệnh mà không vẽ lại cả màn. Trả lời báo lỗi, rỗng là xong.
 function gui(a){
  if(dirty())return 'Áp dụng hoặc hủy nháp đội hình trước.'
  try{
   const truoc=game,sau=GSApprovedHome.record(truoc,reduce(truoc,a),a,Q)
   saveGame(sau,settings,false,true);rememberRecovery(truoc,sau);project();doi=true
   return ''
  }catch(e){return e.message}
 }

 // Chấm số món chưa xem, chỉ lưu trên máy này.
 const SO='gs.nha-kho.v1'
 const dangCo=()=>({...game.vd.items,...Object.fromEntries([...game.vd.relics,...Object.keys(game.vd.treasures),...(loiDan()?['loidan']:[])].map(k=>['v:'+k,1]))})
 function moi(){
  let x;try{x=JSON.parse(localStorage.getItem(SO))}catch{}
  if(x?.run!==run)return daXem(),0 // save lần đầu gặp: đồ có sẵn không tính là mới
  const cu=x.co
  return Object.entries(dangCo()).reduce((n,[k,c])=>n+Math.max(0,c-(cu[k]||0)),0)
 }
 function daXem(){try{localStorage.setItem(SO,JSON.stringify({run,co:dangCo()}))}catch{}}

 const hien=()=>s.season&&game.phase==='season'&&!inTraining()&&!chestLive
 function nut(lop=''){
  if(!hien())return ''
  const n=moi()
  return '<button type="button" class="tuido '+lop+'" onclick="GSKho.mo()" data-tip="Nhà kho" aria-label="Nhà kho, phím '+attr(GSPhim.nhan('kho'))+(n?', '+n+' món mới':'')+'">'+icon('kho')+GSPhim.kbd('kho')+(n?'<b>'+n+'</b>':'')+'</button>'
 }

 const o=(k,them='',lop='')=>k?'<button type="button" class="o '+bac(k)+' '+lop+(u.mon===k?' chon':'')+'" data-mon="'+k+'" title="'+attr(ten(k))+'" aria-label="'+attr(ten(k))+'">'+hinh(k)+them+'</button>':'<span class="o trong '+lop+'"></span>'
 const du=(a,n)=>a.concat(Array(Math.max(0,n-a.length)).fill(null))
 const dau=(k,phu)=>'<div class="xem"><span class="o '+bac(k)+'">'+hinh(k)+'</span><div><div class="bac3 '+bac(k)+'">'+(phu||BAC[bac(k)])+'</div><h3>'+attr(ten(k))+'</h3><p>'+congDung(k)+'</p></div></div>'
 const vang=(a,b)=>'<div class="vang"><h3>'+a+'</h3>'+b+'</div>'
 function nguoi(xet){
  const n=game.roster.length
  return '<div class="nguoi '+(n>12?'dong5':n>8?'vua':'')+'">'+game.roster.map((f,i)=>{
   const [chu,ok]=f.travelId?['Đang đi xa']:xet(f,i)
   return '<button type="button" class="ng" data-ai="'+f.id+'" aria-pressed="'+(u.ai===f.id)+'" '+(ok&&!dangDau()?'':'disabled')+'>'+portrait(me(i))+'<span>'+attr(f.name.split(' ').slice(-2).join(' '))+'</span><small>'+chu+'</small></button>'
  }).join('')+'</div>'
 }
 // [trạng thái của người này, có dùng được không]. Khớp điều kiện trong VD.use của game60.js.
 const xet=k=>(f,i)=>{
  if(V.supplies[k]?.roll)return ['Tiềm năng '+Q.potential(f)+'/5',true]
  if(V.supplies[k]?.xp)return ['Cấp '+Q.level(f),Q.level(f)<60]
  if((k==='doivan'||k==='doimenh')){
   const ok=[1,2].some(i=>V.alternatives(f,i,k).length)
   return [ok?'Cấp '+Q.level(f):'Đã khóa',ok]
  }
  if(k==='trasen')return ['Phong độ '+fitness(me(i))+'%',f.form<0]
  if(k==='thuocnam')return [f.injury?'Nghỉ '+f.injury+' tuần':'Khỏe',f.injury>1]
  if(k==='lu')return ['Lại '+(Object.keys(Q.D.config.proposed.cards.milestones).filter(l=>+l<=Q.level(f)).length+(f.extraPicks||0))+' lượt',!f.relearn&&Object.keys(f.choices).length]
  if(k==='thienco')return ['Đã dùng '+(f.extraPicks||0)+'/2',!f.relearn&&!(f.extraPicks>=2)]
  if(k==='truongsinh')return [f.retireBonus?'Đã uống':f.retirement?'Mùa cuối':f.age+' tuổi',!f.retireBonus]
  return ['Đã uống '+(f.tonics?.length||0)+'/4',!(f.tonics?.length>=4)]
 }
 const growthLabels={THE:'Thể',LUC:'Lực',THU:'Thủ',TOC:'Tốc'}
 function detail(k){
  const m=V.supplies[k],f=game.roster.find(x=>x.id===u.ai)
  const status=text=>'<p class="tin" role="status">'+attr(u.tin||text||'')+'</p>'
  const button=(label,ok)=>'<button type="button" class="do" data-dung '+(ok?'':'disabled')+'>'+label+'</button>'
  const wait=dangDau()?'Xong cuộc đấu mới dùng được.':''
  if(m?.ticket)return dau(k)+status(wait)+button('Đến Chợ',!wait)
  if(m?.ward){
   const bottle=['tiemnang','tiemnang2'].find(x=>game.vd.items[x]>0)
   return dau(k)+status(bottle?'':'Chưa có Bình Tiềm Năng')+(bottle?'<button type="button" class="do" data-bottle="'+bottle+'">Chọn bình</button>':'')
  }
  if(m?.silver)return dau(k)+status(wait||'Quỹ phủ · '+game.silver+' → '+(game.silver+m.silver)+' bạc')+button('Mở túi',!wait)
  if(m?.roll&&f){
   const ward=game.vd.items.homenh?'<label class="khoWard"><input type="checkbox" data-ward> Dùng 1 Bùa Hộ Mệnh · Giữ hạng nếu rút thấp hơn</label>':''
   const rows=Object.entries(growthLabels).map(([stat,label])=>{
    const rank=f.growth[stat],possible=m.roll
    return '<button type="button" class="doiO" data-stat="'+stat+'" aria-pressed="'+(u.slot===stat)+'"><b>'+label+' · '+rank+'</b>'+'→ '+possible.join(' / ')+'</button>'
   }).join('')
   return dau(k)+'<div class="doiChon"><button type="button" data-back>‹ '+attr(f.name)+'</button>'+rows+'</div>'+ward+status()+button(u.slot?'Rút lại '+growthLabels[u.slot]:'Chọn chỉ số',u.slot)
  }
  if((k==='doivan'||k==='doimenh')&&f){
   const rows=[f.talent,Q.secondTalent(f)].map((id,i)=>{
    const t=Q.D.talents[id],ok=V.alternatives(f,i+1,k).length
    return '<button type="button" class="doiO" data-slot="'+(i+1)+'" aria-pressed="'+(u.slot===i+1)+'" '+(ok?'':'disabled')+'><span>Ô '+(i+1)+'</span><b>'+attr(t?.name||'Trống')+'</b>'+(ok?'':'Khóa')+'</button>'
   }).join('')
   return dau(k)+'<div class="doiChon"><button type="button" data-back>‹ '+attr(f.name)+'</button>'+rows+'</div>'+status()+button(u.slot?'Đổi ô '+u.slot:'Chọn một ô',u.slot)
  }
  const xp=m?.xp&&f?'Nhận +'+Math.min(m.xp,Math.ceil(Q.xpAt(60)-f.xp))+' XP':''
  return dau(k)+nguoi(xet(k))+status(wait||xp)+button(!f?'Chọn người':u.hoi?'Bấm lần nữa để dùng':'Dùng',f&&!wait)
 }
 const KHO={
  thuoc(){
   const co=Object.keys(THUOC).filter(k=>game.vd.items[k]>0),k=u.mon=co.includes(u.mon)?u.mon:co[0]||null
   return ['<div class="luoi l-thuoc">'+du(co,30).map(k=>o(k,k?'<em>'+game.vd.items[k]+'</em>':'')).join('')+'</div>',
    k?detail(k)
    :vang('Chưa có vật phẩm','Làm nhiệm vụ mùa hoặc ghé Chợ Gò tuần '+P.choGo.tuan)+'<p class="tin" role="status">'+attr(u.tin)+'</p>']
  },
  vat(){
   const co=game.vd.relics,dem=v=>v.mon.filter(k=>co.includes(k)).length
   if(!co.includes(u.mon)&&!(u.mon==='loidan'&&loiDan()))u.mon=co[0]||(loiDan()?'loidan':null)
   const tong=loiDan()?{pow:.02}:{}
   for(const v of vung)for(const x of [...v.mon.filter(k=>co.includes(k)).map(k=>KV.mon[k]),dem(v)>2&&KV.bo[v.key][3],dem(v)>5&&KV.bo[v.key][6]])for(const [k,n] of Object.entries(x||{}))tong[k]=(tong[k]||0)+n
   const v=u.mon&&vung.find(v=>v.mon.includes(u.mon)),n=v?dem(v):0
   return ['<div class="tren">'+o(loiDan()?'loidan':null)+'<div class="tong'+(Object.keys(tong).length>8?' nhieu':'')+'">'+Object.entries(tong).map(([k,x])=>'<span><b>'+KV.so(k,x)+'</b>'+KV.ten[k]+'</span>').join('')+'</div></div><div class="vungs">'+vung.map(v=>{
     const khoa=v.khoa||(game.season<v.mua?'Mùa '+v.mua:''),n=dem(v)
     return '<section class="vg'+(khoa?' kin':'')+'"><h3>'+v.ten+'<span>'+(khoa||n+'/6')+'</span></h3><div class="day">'+v.mon.map(k=>o(co.includes(k)?k:null)).join('')+'</div><div class="moc"><u style="width:'+n/6*100+'%"></u><em class="ba'+(n>2?' dat':'')+'">'+KV.chu(KV.bo[v.key][3])+'</em><em class="'+(n>5?'dat':'')+'">'+KV.chu(KV.bo[v.key][6])+'</em></div></section>'
    }).join('')+'</div>',
    v?dau(u.mon,'Kỷ vật · '+v.ten)+'<div class="ds6">'+v.mon.map(k=>co.includes(k)?'<div class="dat"><span>'+attr(TRUYEN[k].vat)+'</span><span>'+KV.chu(KV.mon[k])+'</span></div>':'<div class="chua"><span>Chưa tìm thấy</span></div>').join('')+'</div><div class="ds6">'+[3,6].map(m=>'<div class="'+(n>=m?'dat':'chua')+'"><span>Đủ '+m+' món</span><span>'+KV.chu(KV.bo[v.key][m])+'</span></div>').join('')+'</div>'
    :u.mon?dau('loidan'):vang('Chưa có kỷ vật','Người đi Vân Du mang về')]
  },
  bau(){
   const t=game.vd.treasures,co=Object.keys(t),k=u.mon=co.includes(u.mon)?u.mon:co[0]||null
   return ['<div class="luoi l-bau">'+du(co,12).map(k=>{const i=k?indexOfF(t[k]):-1;return o(k,i<0?'':portrait(me(i),'face mang'))}).join('')+'</div>',
    !k?vang('Chưa có bảo vật','Phần thưởng cuối truyện dài'):dau(k)+(P.baoVat[k].fx?nguoi(f=>{const m=co.find(m=>t[m]===f.id);return [m===k?'Đang mang':m?'Đổi '+ten(m):'Trống tay',m!==k]})+'<p class="nhackeo" role="status">'+attr(u.tin||(dangDau()?'Xong cuộc đấu mới đổi được.':'Kéo thả vào nhân vật để trang bị'))+'</p>'
     :'<div class="ds6"><div class="dat"><span>Để trong kho là có tác dụng</span></div></div>')]
  }
 }
 function ve(){
  const same=dlg.querySelector('[aria-selected=true]')?.dataset.tab===u.tab
  const top=same?dlg.querySelector('.khay')?.scrollTop:0
  const [trai,phai]=KHO[u.tab]()
  if(same){
   const khay=dlg.querySelector('.khay')
   const tpl=document.createElement('template')
   tpl.innerHTML=trai
   if(khay.innerHTML!==tpl.innerHTML)khay.replaceChildren(tpl.content)
   khay.scrollTop=top
   dlg.querySelector('.phai').innerHTML=phai
   return
  }
  dlg.innerHTML='<div class="san"><div class="cua"><div class="dau"><h2>Nhà kho</h2><span role="tablist">'+[['thuoc','Vật phẩm'],['vat','Kỷ vật'],['bau','Bảo vật']].map(([k,t])=>'<button type="button" class="tab" role="tab" data-tab="'+k+'" aria-selected="'+(u.tab===k)+'">'+t+'</button>').join(' ')+'</span><button type="button" class="dong" data-dong aria-label="Đóng">×</button></div><div class="than"><div class="khay">'+trai+'</div><div class="phai">'+phai+'</div></div></div></div>'
  vua()
  if(top)dlg.querySelector(".khay").scrollTop=top
 }
 const ty=()=>Math.max(Math.min(innerWidth/1600,innerHeight/900),Math.min(1,innerWidth/1470,innerHeight/832))
 function vua(){dlg?.firstChild?.style.setProperty('transform','translate(-50%,-50%) scale('+ty()+')')}
 function mo(){
  if(dlg||!hien())return
  daXem()
  Object.assign(u,{mon:null,ai:null,slot:null,hoi:false,tin:''});doi=false
  dlg=document.createElement('dialog');dlg.id='nha-kho';dlg.setAttribute('aria-label','Nhà kho')
  dlg.oncancel=e=>{e.preventDefault();thoat()}
  dlg.onclick=bam;dlg.onpointerdown=nhac;dlg.onpointermove=re;dlg.onpointerup=tha;dlg.onpointercancel=()=>{if(keo){thoiKeo();ve()}}
  dlg.ondragstart=e=>e.preventDefault()
  hideHint();document.body.append(dlg);ve();dlg.showModal();dlg.querySelector('[aria-selected=true]').focus()
 }
 function dong(){
  if(!dlg)return
  thoiKeo();daXem();dlg.close();dlg.remove();dlg=null
  if(GSChoGo.dang())return GSChoGo.ve()
  if(doi)render();else root.querySelector('.tuido>b')?.remove()
  root.querySelector('.tuido')?.focus({preventScroll:true})
 }
 const thoat=()=>{if(!keo?.bong)return dong();thoiKeo();ve()}
 const sang=id=>dlg?.querySelector('[data-ai="'+id+'"]')?.classList.add('xong')

 // Thuốc Lú xóa hết thẻ nên phải xác nhận lần hai, kể cả khi kéo thả.
 // Vòng quay chỉ trình bày kết quả lệnh đã lưu, không rút thêm số ngẫu nhiên.
 function wheel(item,f,slot,before,protect){
  const m=V.supplies[item],talent=Q.D.talents[slot===1?f.talent:f.talent2]
  const label=m.roll?growthLabels[slot]:'Ô '+slot
  // Đọc lại số vừa rút để hiện cả kết quả bị Hộ Mệnh chặn.
  const result=m.roll?V.growthDraw(m,game.vd.rngState/4294967296):talent.name
  const saved=protect&&result!==f.growth[slot]
  const marks=m.roll||Array.from({length:10},(_,i)=>item==='doimenh'&&slot===1?(i===0?'IV':'III'):['','I','II','III','IV'][talent.rank])
  const target=m.roll?result:['','I','II','III','IV'][talent.rank]
  const index=marks.indexOf(target)
  const colors=m.roll?{D:'#50504b',C:'#205344',B:'#234975',A:'#633e79',S:'#a3471f'}:{I:'#205344',II:'#234975',III:'#633e79',IV:'#a3471f'}
  // Các ô xoay cùng mặt trống, kim son đứng yên ở vị trí 12 giờ.
  const rates=item==='tiemnang'?m.rates:Array(10).fill(10)
  const centers=[]
  let start=-rates[0]*1.8
  const disc=rates.map((rate,i)=>{
   const mark=marks[i%marks.length],half=rate*1.8,center=start+half
   centers.push(center)
   start+=half*2
   const point=(r,sign)=>[sign*r*Math.sin(half*Math.PI/180),-r*Math.cos(half*Math.PI/180)].join(' ')
   const arc='M'+point(126,-1)+' A126 126 0 0 1 '+point(126,1)+' L'+point(90,1)+' A90 90 0 0 0 '+point(90,-1)+' Z'
   return '<g transform="rotate('+center+')">'+
    '<path d="'+arc+'" fill="'+colors[mark]+'" fill-opacity=".84" stroke="#dbb16b" stroke-width="1.2"/>'+
    '<text y="-108" dominant-baseline="central" fill="#fff1c9" stroke="#27150a" stroke-width="2" paint-order="stroke" text-anchor="middle" font-size="'+(rate<4?15:23)+'" font-weight="bold">'+mark+'</text></g>'
  }).join('')
  const art='<div class="wheelFrame" aria-hidden="true"><div class="wheelRotor"><svg viewBox="-160 -160 320 320">'+disc+'</svg></div>'+
   '<svg class="wheelPin" viewBox="0 0 54 66"><path fill="#69230e" stroke="#ffdf95" stroke-width="2" d="M27 2L51 21 40 31 27 63 14 31 3 21Z"/>'+
   '<path fill="#e4aa47" d="M27 7L46 21 36 29 27 56 18 29 8 21Z"/><path fill="#992718" d="M27 12L40 22 27 47 14 22Z"/>'+
   '<path fill="#fba65a" d="M27 13L15 22 27 26Z"/><path fill="#d14720" d="M27 13L39 22 27 26Z"/></svg></div>'
  ve()
  const panel=dlg.querySelector('.phai')
  panel.innerHTML='<section class="khoWheel"><h3>'+attr(f.name)+' · '+label+'</h3>'+art+'<div role="status"></div></section><button class="do" type="button" data-wheel>Bỏ qua</button>'
  const button=panel.querySelector('button'),rotor=panel.querySelector('.wheelRotor')
  const angle=1440-centers[index]
  rotor.style.transform='rotate('+angle+'deg)'
  const finish=()=>{
   if(!panel.isConnected)return
   panel.querySelector('[role=status]').innerHTML=attr(before)+' → <b style="color:'+colors[target]+'">'+attr(result)+'</b>'+(saved?' · Hộ Mệnh giữ '+before:'')
   button.textContent='Xong'
   button.onclick=()=>{u.tin='';ve()}
  }
  button.focus()
  if(s.motion===false||matchMedia('(prefers-reduced-motion: reduce)').matches)return finish()
  const spin=rotor.animate([{transform:'rotate(0deg)'},{transform:rotor.style.transform}],{duration:2050,easing:'cubic-bezier(.18,.65,.15,1)'})
  spin.onfinish=finish
  button.onclick=()=>spin.finish()
 }
 function dung(){
  if(u.mon==='lu'&&!u.hoi){u.hoi=true;return ve()}
  const item=u.mon,id=u.ai,slot=u.slot
  if((V.supplies[item]?.roll||item==='doivan'||item==='doimenh')&&!slot)return ve()
  if(V.supplies[item]?.ticket){
   if(dirty()){u.tin='Áp dụng hoặc hủy nháp đội hình trước.';return ve()}
   GSChoGo.dong();dong();go('market')
   if(view==='market'&&game.progress.firstMatch)refreshMarket()
   return
  }
  const protect=!!dlg.querySelector('[data-ward]:checked')
  const prior=game.roster.find(x=>x.id===id)
  const old=prior?.growth?.[slot]
  const loi=gui({type:'van-du',op:'use',fid:id,item,slot,protect})
  const f=game.roster.find(x=>x.id===id)
  u.slot=null
  u.ai=null;u.hoi=false
  u.tin=loi||(V.supplies[item]?.roll?f.name+' · '+growthLabels[slot]+' '+old+' → '+f.growth[slot]:V.supplies[item]?.silver?'Đã nhận '+V.supplies[item].silver+' bạc':(item==='doivan'||item==='doimenh')?f.name+' · Ô '+slot+' → '+Q.D.talents[slot===1?f.talent:f.talent2].name:f.name+' đã dùng '+ten(item))
  if(!loi&&slot)return wheel(item,f,slot,old||Q.D.talents[slot===1?prior.talent:Q.secondTalent(prior)].name,protect)
  if(!loi&&['lu','thienco'].includes(item)){
   GSChoGo.dong();dong()
   return cards(indexOfF(id))
  }
  ve();if(!loi)sang(id)
 }
 // Đổi thẳng: món người đó đang mang tự về kho.
 function trao(){
  const id=u.ai,loi=gui({type:'van-du',op:'equip',fid:id,item:u.mon})
  u.ai=null;u.tin=loi;ve();if(!loi)sang(id)
 }
 const chonMon=k=>{Object.assign(u,{mon:k,ai:null,slot:null,hoi:false,tin:''});ve();if(k)GSFeedback.light(dlg.querySelector('.khay .chon'))}

 // Kéo món thả lên chân dung. Chỉ sáng người nhận được; thả ra ngoài hoặc Esc thì món về ô cũ.
 const dich=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('#nha-kho .ng:not(:disabled)')
 function thoiKeo(){keo?.bong?.remove();dlg?.classList.remove('keo');keo=null}
 function nhac(e){
  vuaKeo=false
  const b=e.target.closest('.khay [data-mon]')
  if(b&&!V.supplies[b.dataset.mon]?.desc&&!V.supplies[b.dataset.mon]?.silver&&!e.button&&(u.tab==='thuoc'||u.tab==='bau'&&P.baoVat[b.dataset.mon].fx))keo={k:b.dataset.mon,x:e.clientX,y:e.clientY}
 }
 function re(e){
  if(!keo)return
  if(!keo.bong){
   if(Math.hypot(e.clientX-keo.x,e.clientY-keo.y)<6)return
   chonMon(keo.k);dlg.classList.add('keo');dlg.querySelector('.khay [data-mon="'+keo.k+'"]').classList.add('nhac')
   dlg.insertAdjacentHTML('beforeend','<div class="keobong" style="--k:'+ty()+'">'+hinh(keo.k)+'</div>');keo.bong=dlg.lastChild
   dlg.setPointerCapture(e.pointerId)
  }
  keo.bong.style.translate=e.clientX+'px '+e.clientY+'px'
  dlg.querySelector('.ng.nham')?.classList.remove('nham');dich(e)?.classList.add('nham')
 }
 function tha(e){
  if(!keo)return
  const co=keo.bong,t=co&&dich(e);thoiKeo()
  if(!co)return
  vuaKeo=true
  if(!t)return ve()
  u.ai=t.dataset.ai;u.tab==='bau'?trao():dung()
 }
 function bam(e){
  if(vuaKeo){vuaKeo=false;return}
  const d=e.target.closest('button')?.dataset
  if(!d)return
  if('dong' in d)return dong()
  if(d.tab){u.tab=d.tab;chonMon(null);return dlg.querySelector('[aria-selected=true]').focus()}
  if(d.mon){chonMon(d.mon);return dlg.querySelector('.khay [data-mon="'+d.mon+'"]').focus()}
  if('back' in d)return chonMon(u.mon)
  if(d.bottle)return chonMon(d.bottle)
  if(d.stat){
   const ward=dlg.querySelector('[data-ward]')?.checked
   u.slot=d.stat;ve()
   if(ward)dlg.querySelector('[data-ward]').checked=true
   return dlg.querySelector('[data-dung]').focus()
  }
  if(d.slot){u.slot=Number(d.slot);ve();return dlg.querySelector('[data-dung]').focus()}
  if(d.ai){Object.assign(u,{ai:d.ai,hoi:false,tin:''});if(u.tab==='bau')return trao();ve();return dlg.querySelector('[data-ai="'+d.ai+'"], [data-back]')?.focus()}
  if('dung' in d)dung()
 }
 function mui(phim){
  const a=[...dlg.querySelectorAll('.khay button.o')],i=a.indexOf(document.activeElement)
  if(i<0)return a[0]?.focus()
  const r=a[i].getBoundingClientRect(),[dx,dy]={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[phim]
  const toi=a.map(b=>{const t=b.getBoundingClientRect(),x=t.x-r.x,y=t.y-r.y;return [x*dx+y*dy,Math.abs(x*dy)+Math.abs(y*dx),b]}).filter(x=>x[0]>4).sort((m,n)=>m[0]+3*m[1]-n[0]-3*n[1])[0]
  if(toi){const k=toi[2].dataset.mon;chonMon(k);dlg.querySelector('.khay [data-mon="'+k+'"]').focus()}
 }
 // Chạy trước phím tắt của game (main.js, founding.js) để kho đang mở giữ hết phím.
 addEventListener('keydown',e=>{
  const i=GSPhim.viec(e)==='kho'
  if(!dlg){
   if(!i||e.repeat||e.target.matches('input,textarea,select')||!$('#combat')?.hidden&&$('#combat'))return
   if([...document.querySelectorAll('dialog[open]')].some(d=>d.id!=='cho-go')||!document.querySelector(GSChoGo.dang()?'#cho-go .tuido':'#game .tuido:not([hidden])'))return
   e.preventDefault();e.stopImmediatePropagation();tapSound();return mo()
  }
  e.stopImmediatePropagation()
  if(e.repeat&&!e.key.startsWith('Arrow'))return e.key==='Tab'||e.preventDefault()
  if(i){tapSound(null,'dong');return dong()}
  if(e.key==='Escape'){e.preventDefault();tapSound(null,'dong');return thoat()}
  if(e.key.startsWith('Arrow')&&!keo){e.preventDefault();mui(e.key)}
 },true)
 addEventListener('resize',vua)
 return {nut,mo,dong,gui,hinh,ten,congDung,bac}
})()
