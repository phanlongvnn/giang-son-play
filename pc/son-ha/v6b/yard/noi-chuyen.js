'use strict'
// Quân trong sân Phủ thỉnh thoảng nói một câu. Chỉ đọc trạng thái, không ghi save, không dùng bộ sinh số của game.
window.GSNoiChuyen=(()=>{
 const loi=window.GSLoiQuan
 // Biên nhận trận không ghi ai ra sân: dự bị chỉ nhận một phần nhỏ XP, người ở Tĩnh Thất có cờ riêng.
 function raSan(xp,id){
  const x=xp?.find(x=>x.id===id),nhieu=Math.max(0,...(xp||[]).filter(x=>!x.tinhThat).map(x=>x.value))
  return !!x&&!x.tinhThat&&x.value>nhieu*.4
 }
 // Tình hình riêng của người nói đứng trước tình hình chung của phủ.
 function tinhHinh(g,f,phongDo,dem){
  const ra=[],tran=g.history.map(r=>[/^(?:series|side):(\d+):(\d+)/.exec(r.id),r.result,r.xp]).find(r=>r[0])
  if(f.injury)ra.push('thuong')
  else if(phongDo<40)ra.push('met')
  if(f.retirement)ra.push('gia')
  if(tran&&+tran[0][1]===g.season&&+tran[0][2]>=g.week-1&&raSan(tran[2],f.id)){
   if(tran[1]==='Thắng')ra.push('thang')
   if(tran[1]==='Thua')ra.push('thua')
  }
  const kind=Q.event(g).kind
  if(g.phase==='season'&&g.silver<Q.totalWage(g))ra.push('ngheo')
  if(kind==='cup'&&!g.series?.settled)ra.push('cup')
  if(kind==='rest'||kind==='summary')ra.push('nghi')
  if(dem)ra.push('dem')
  return ra
 }
 // Rút như xấp thẻ: mỗi xấp nói hết lượt mới xào lại. Xấp tình hình vừa cạn thì lượt đó nói chuyện phiếm.
 const daNoi=new Set();let cuoi=''
 // vang: tên các loại quân không có mặt trên sân, tránh trêu người vắng.
 function rut(ds,r,vang){
  const con=ds.filter(c=>c!==cuoi&&!daNoi.has(c)&&!vang.some(v=>c.includes(v)))
  if(!con.length){for(const c of ds)daNoi.delete(c);return ''}
  return con[Math.floor(r()*con.length)]
 }
 // Bị thương, mệt thì hiếm khi đùa; còn lại nửa số câu là chuyện phiếm.
 function chonCau(key,hinh,vang=[],r=Math.random){
  const rieng=hinh.some(k=>k==='thuong'||k==='met'),{ranh}=loi[key]
  const k=hinh.length&&r()<(rieng?.8:.5)?hinh[r()<.6?0:Math.floor(r()*hinh.length)]:'ranh'
  const cau=rut(loi[key][k],r,vang)||rut(ranh,r,vang)||rut(ranh,r,vang)
  daNoi.add(cuoi=cau)
  return cau
 }
 // Kỷ niệm với Phủ chủ: mỗi lần mở game nói tối đa một lần, và cách nhau ít nhất hai câu khác.
 const daKe=new Set();let cach=2
 const KHONG={suat:[1],me:[1],mua:[1],cai:[0],di:[1]}
 const loaiLoi=x=>x.k==='hua'?x.giu?'duoc':'that':x.k==='phanxu'?KHONG[x.viec]?.includes(x.cach)?'khong':x.viec==='me'?'me':'duoc':x.k
 function kyNiem(g,f,hinh,r=Math.random){
  if(cach<2||hinh.includes('thuong')||hinh.includes('met')){cach++;return ''}
  const ma=x=>[g.seed,f.id,x.k,x.mua,x.tuan].join(),x=Q.PX.gan(g,f).find(x=>!daKe.has(ma(x)))
  if(!x){cach++;return ''}
  daKe.add(ma(x));cach=0
  const ds=window.GSLoiPhuChu.quan[f.key][loaiLoi(x)]
  return ds[Math.floor(r()*ds.length)]
 }
 let truoc='',hen=0
 function noi(btn,cau){
  cau=gsLocale.text(cau)
  document.querySelector('.yard-say')?.remove()
  const san=btn.closest('.village'),o=document.createElement('span')
  o.className='yard-say'+(cau.includes('\n')?' tho':'');o.textContent=khongCham(cau);o.setAttribute('aria-hidden','true')
  btn.append(o)
  // Đứng sát mép thì đẩy bong bóng vào trong sân, đuôi vẫn chỉ đúng người.
  const a=san.getBoundingClientRect(),b=o.getBoundingClientRect(),le=a.width*.01
  const dx=Math.max(a.left+le-b.left,0)||Math.min(a.right-le-b.right,0)
  o.style.setProperty('--dx',dx.toFixed(1)+'px')
  const giay=2.6+cau.length*.055
  setTimeout(()=>{o.classList.add('tan');setTimeout(()=>o.remove(),300)},giay*1000)
  return giay
 }
 function nhip(){
  let cho=2
  const san=document.querySelector('#game.manor .village.live-yard')
  if(san&&!document.hidden&&!document.getElementById('game').inert&&!document.querySelector('dialog[open],#combat:not([hidden])')){
   const nguoi=[...san.querySelectorAll('.yard-unit')].filter(b=>loi[b.dataset.unit]),khac=nguoi.filter(b=>b.dataset.unit!==truoc)
   const btn=(khac.length?khac:nguoi)[Math.floor(Math.random()*(khac.length||nguoi.length))],p=btn&&me(+btn.dataset.id)
   if(p){
    truoc=btn.dataset.unit
    const vang=Object.keys(loi).filter(k=>!nguoi.some(b=>b.dataset.unit===k)).map(k=>loi[k].ten)
    const dem=window.GSLongVan.snapshot().period==='Đêm trăng'
    const hinh=tinhHinh(game,p.source,fitness(p),dem)
    cho=noi(btn,kyNiem(game,p.source,hinh)||chonCau(truoc,hinh,vang))+6+Math.random()*6
   }
  }
  hen=setTimeout(nhip,cho*1000)
 }
 if(typeof document!=='undefined')hen=setTimeout(nhip,3000)
 return {tinhHinh,chonCau,noi,kyNiem}
})()
