'use strict'
// Phím tắt của phủ: một bảng duy nhất cho xử lý phím, nhãn trên nút và mục đổi phím trong Cài đặt.
// Phím trong trận do sân đấu giữ, không nằm ở đây.
window.GSPhim=(()=>{
 const KHOA='gs.main2.keys.v1'
 const VIEC=[
  ['home','Phủ','1'],['squad','Đội hình','2'],['market','Chợ','3'],['league','Giải đấu','4'],
  ['facility','Cơ sở','5'],['scouts','Thám Báo','6'],['travel','Vân Du','7'],['pvp','PvP','8'],
  ['go','Xuất trận','Enter'],['quick','Đánh nhanh','n'],['kho','Nhà kho','i'],['book','Bách khoa','b'],['options','Cài đặt','m']
 ]
 const macDinh=Object.fromEntries(VIEC.map(([k,,p])=>[k,p]))
 const chuan=p=>p.length===1?p.toLowerCase():p
 const hopLe=p=>typeof p==='string'&&(p==='Enter'||p.length===1)
 let phim={...macDinh},cho=null
 try{
  const luu=JSON.parse(localStorage.getItem(KHOA)),moi={...macDinh}
  for(const k in moi)if(hopLe(luu?.[k]))moi[k]=chuan(luu[k])
  if(!luu?.pvp&&Object.values(moi).filter(p=>p==='8').length>1)moi.pvp=[...'1234567890abcdefghijklmnopqrstuvwxyz'].find(p=>!Object.values(moi).includes(p))
  if(new Set(Object.values(moi)).size===VIEC.length)phim=moi
 }catch{}
 const ten=p=>p===' '?'Space':p.length===1?p.toUpperCase():p
 const nhan=k=>ten(phim[k])
 const kbd=k=>'<kbd data-phim="'+k+'">'+attr(nhan(k))+'</kbd>'
 // Space vẫn bấm nút đỏ như cũ khi nút đỏ còn dùng Enter và Space chưa giao việc khác.
 function viec(e){
  if(e.ctrlKey||e.altKey||e.metaKey)return
  const p=chuan(e.key)
  if((p==='Enter'||p===' ')&&e.target!==document.body)return // để nút đang chọn tự nhận
  return VIEC.find(([k])=>phim[k]===p)?.[0]||(p===' '&&phim.go==='Enter'?'go':undefined)
 }
 function veNhan(){
  for(const k of ['go','quick'])document.documentElement.style.setProperty('--phim-'+k,JSON.stringify(nhan(k)))
  for(const el of document.querySelectorAll('[data-phim]')){
   const cu=el.textContent.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),moi=nhan(el.dataset.phim),nut=el.closest('button')
   el.textContent=moi
   for(const a of ['data-tip','aria-label'])if(nut?.hasAttribute(a))
    nut.setAttribute(a,nut.getAttribute(a).replace(RegExp('(· |phím )'+cu+'(?=$|,)'),(_,dau)=>dau+moi))
  }
 }
 function dat(moi){
  phim=moi;veNhan()
  try{localStorage.setItem(KHOA,JSON.stringify(phim));return ''}catch{return ' Chỉ áp dụng trong phiên này.'}
 }
 const bao=t=>{const el=$('#phimBao');if(el)el.textContent=t}
 function veBang(){
  for(const o of modal.querySelectorAll('[data-doi]')){
   const k=o.dataset.doi,dang=cho===k
   o.textContent=dang?'Bấm phím…':nhan(k)
   o.classList.toggle('dang',dang)
   o.setAttribute('aria-label',VIEC.find(v=>v[0]===k)[1]+(dang?': đang chờ phím mới':', phím '+nhan(k)))
  }
 }
 function thoi(){cho=null;removeEventListener('keydown',nghe,true);removeEventListener('pointerdown',bo,true);veBang()}
 function bo(e){if(!e.target.closest?.('[data-doi]')){thoi();bao('Chưa đổi phím.')}}
 function nghe(e){
  if(e.key==='Tab'){thoi();bao('Chưa đổi phím.');return}
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat||['Shift','Control','Alt','Meta','CapsLock'].includes(e.key))return
  if(e.key==='Escape'){thoi();return bao('Chưa đổi phím.')}
  const p=chuan(e.key),k=cho
  if(e.ctrlKey||e.altKey||e.metaKey||!hopLe(p))return bao('Chỉ nhận chữ, số, dấu, Space hoặc Enter. Bấm phím khác, Esc để thôi.')
  const trung=VIEC.find(([v])=>v!==k&&phim[v]===p)
  if(trung)return bao('Phím '+ten(p)+' đang dùng cho '+trung[1]+'. Bấm phím khác, Esc để thôi.')
  const loi=dat({...phim,[k]:p})
  thoi();bao(VIEC.find(v=>v[0]===k)[1]+' giờ dùng phím '+ten(p)+'.'+loi)
 }
 function doi(k){
  if(cho)thoi()
  cho=k;veBang();bao('Bấm phím mới cho '+VIEC.find(v=>v[0]===k)[1]+'. Esc để thôi.')
  addEventListener('keydown',nghe,true);addEventListener('pointerdown',bo,true)
 }
 function veMacDinh(){if(cho)thoi();const loi=dat({...macDinh});veBang();bao('Đã trả mọi phím về mặc định.'+loi)}
 function mo(){
  const tran=[
   ['Tuyệt chiêu (Thủ công)','1 – 5'],
   ['Tự động / Thủ công','A'],
   ['Đổi tốc độ ×1 / ×2','X / Tab'],
   ['Tạm dừng / Tiếp tục','Space / P'],
   ['Đóng tạm dừng / Rời ván','Esc']
  ]
  pop('Phím tắt','<div class="phimBang">'+VIEC.map(([k,n])=>'<div class="pair"><span>'+n+'</span>'+b('',"GSPhim.doi('"+k+"')",'phimO','','data-doi="'+k+'"')+'</div>').join('')+'</div>'+
   '<small id="phimBao" role="status">Chọn một ô rồi bấm phím mới.</small>'+
   '<div class="phimTranHead">Phím trong trận (cố định)</div>'+
   '<div class="phimTran">'+tran.map(([n,p])=>'<div class="pair"><span>'+n+'</span><kbd>'+p+'</kbd></div>').join('')+'</div>',
   act('Trả về mặc định','GSPhim.veMacDinh()')+primary('Xong','dismiss()'),'preferences phimTat',gameOptions)
  veBang()
 }
 document.addEventListener('DOMContentLoaded',()=>modal.addEventListener('close',()=>{if(cho)thoi()}))
 veNhan()
 return {viec,nhan,kbd,mo,doi,veMacDinh}
})()
