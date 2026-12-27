'use strict'
// Công tắc hình ảnh trận đấu trong Cài đặt: cảnh nền động (canh), mức hiệu ứng chiêu (gon = giảm) và Hình nhẹ (nhe) cho máy yếu.
// Bật Hình nhẹ thì kéo theo hai mục kia, sau đó vẫn chỉnh riêng được. Chỉ đổi hình, không đổi kết quả trận.
// Tấm hoạt ảnh quân nửa cỡ (manager-bridge60.js) đổi từ ván sau.
// Lưu chung khóa bq_vfx_opt với engine (combat60 vfx.js đọc lúc dựng sân); sân đang mở nhận ngay, kể cả giữa trận.
const vfxKey='bq_vfx_opt'
const vfxSaved=()=>{try{return JSON.parse(localStorage.getItem(vfxKey))||{}}catch{return {}}}
const vfxNow={nhe:!!vfxSaved().nhe,canh:vfxSaved().canh!==false,gon:!!vfxSaved().gon}
const vfxName={nhe:()=>'Hình nhẹ · '+(vfxNow.nhe?'Bật':'Tắt'),canh:()=>'Cảnh nền · '+(vfxNow.canh?'Bật':'Tắt'),gon:()=>'Chiêu · '+(vfxNow.gon?'Giảm':'Đủ')}
function changeVfx(key,el){
 vfxNow[key]=!vfxNow[key]
 if(key==='nhe')Object.assign(vfxNow,{canh:!vfxNow.nhe,gon:vfxNow.nhe})
 ;[...el.parentElement.children].forEach((button,i)=>button.textContent=vfxName[['nhe','canh','gon'][i]]())
 try{localStorage.setItem(vfxKey,JSON.stringify({...vfxSaved(),...vfxNow}))}catch{$('#mixNote').textContent='Chỉ áp dụng trong phiên này.'}
 const w=arenaFrame?.contentWindow
 Object.assign(w?.BQVfxOpt||{},vfxNow)
 if(key==='nhe')try{w.eval('app').renderer.resize(w.innerWidth,w.innerHeight,w.BQVfxOpt.net())}catch{} // sân chưa dựng
}
const optionsBase=gameOptions
gameOptions=function(){
 optionsBase()
 $('#mixNote').insertAdjacentHTML('afterend','<div class="pair" id="vfxRow">'+tag('Hình trận')+'<div class="line">'+
  act(vfxName.nhe(),'changeVfx("nhe",this)','Cho máy yếu: bớt hiệu ứng và độ nét để trận nhẹ hơn')+
  act(vfxName.canh(),'changeVfx("canh",this)','Sương, mặt nước và bóng cây chuyển động')+
  act(vfxName.gon(),'changeVfx("gon",this)','Giảm: bớt hạt và chớp sáng, vẫn đủ báo vùng và đòn trúng')+'</div></div>')
}
