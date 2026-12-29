'use strict'
// Chợ Gò: mỗi mùa một phiên ở tuần 14 (docs/KICH_BAN_CHO_GO.md).
window.GSChoGo=(()=>{
 const G=GSVanDuData.P.choGo,V=Q.VD
 const LOI={
  sach1:'Cuốn mỏng này, nghỉ tay giữa buổi cũng đọc xong.',
  sach2:'Thầy võ để lại đấy. Mấy trang quăn góc là chỗ đáng đọc nhất.',
  thambao:'Đưa lệnh này cho người ở Chợ, họ tìm ngay một toán khác.',
  tiemnang:'Bình này đổi căn cốt. Tốt lên hay kém đi, tui đâu dám chắc.',
  doivan:'Muốn đổi vận thì chọn cho kỹ cái mình chịu bỏ.',
  the:'Uống vô, đòn trúng bụng mà tưởng ai vỗ vai.',luc:'Thằng cháu tui uống lộn một hớp, gãy luôn cái đòn gánh.',thu:'Da dày thêm chút. Mặt thì tui không dám hứa.',
  toc:'Uống xong đừng đứng gần bờ ao. Trớn là xuống luôn.',hiem:'Cái này cho người biết chờ. Đánh một cái, trúng đúng chỗ.',
  thienco:'Thầy coi số bán lại cho tui. Ổng nói ổng khỏi cần nữa.',lu:'Quên hết, học lại từ đầu. Nhớ dặn nó đừng quên đường về.',truongsinh:'Thêm mười năm trên sân. Vợ con nó có trách thì đừng chỉ tui.'
 }
 // [nền, người nói, lời]
 const CONG=[
  ['cong','','Tuần này không có trận. Vậy mà trời chưa sáng, ngoài cổng đã đông người gánh gồng.'],
  ['cong','Chủ phủ','Họ đi đâu mà đông thế?'],['cong','Tiều Ẩn','Lên gò. Cả năm, chợ chỉ họp một phiên.'],
  ['cong','Chủ phủ','Một phiên thì bán được gì?'],['cong','Tiều Ẩn','Bán thứ mà chợ ngày thường không ai dám bày.'],
  ['cong','Tiều Ẩn','Mang theo bạc. Đừng mang theo lòng tham.']
 ]
 const GO=()=>[
  ['go','','Lều dựng từ nửa đêm. Không ai rao, vì ai lên tới đây cũng biết mình tìm gì.'],
  ['sap','Bà Tư Trầu','Chủ phủ nào mà chân còn dính bụi sân tập vậy?'],['sap','Chủ phủ','Phủ '+game.name+'. Nghe nói chỗ bà có thuốc quý.'],
  ['sap','Bà Tư Trầu','Thuốc thì có. Quý hay không, còn coi ai uống.'],['sap','Chủ phủ','Giá này… bà có nhầm không?'],
  ['sap','Bà Tư Trầu','Cả năm tui ngồi đây có một bữa. Nhầm sao được.']
 ]
 const BAO='Mấy bà bán trầu rủ nhau phát cỏ trên gò. Bốn tuần nữa là phiên chợ.'
 let dlg,chon=null,loi='',truyen=null,buoc=0
 const hop=()=>V.choMo(game),dang=()=>!!dlg

 function bang(){
  return panel(tag('Chợ Gò')+'<div class="tranhCho" onclick="GSChoGo.vao()"><div class="moiCho"><span>Chỉ họp tuần này</span>'+green('Vào chợ','GSChoGo.vao()')+'</div></div>'+GSChieuHien.entry(),'matchup choGoBang')
 }
 function vao(){
  if(dlg||!hop())return
  hideHint()
  dlg=document.createElement('dialog');dlg.id='cho-go';dlg.setAttribute('aria-label','Chợ Gò')
  dlg.oncancel=e=>{e.preventDefault();if(!truyen)dong()};dlg.onclick=bam
  document.body.append(dlg);chon=null
  const c=game.vd.cho
  // Từ mùa 3 thầy Tiều Ẩn đã về quê nên bỏ cảnh cổng phủ.
  if(!c.ghe){truyen=[...(game.season<3?CONG:[]),...GO()];buoc=0;veTruyen()}
  else if(c.mua===game.season){loi='Quên gì hả?';ve()}
  else ghe(c.ghe===1?'Lại là phủ '+game.name+'. Năm ngoái uống hết chưa?':'Tóc tui bạc thêm. Giá thì vậy thôi.')
  dlg.showModal()
 }
 function ghe(cau){const e=GSKho.gui({type:'van-du',op:'vaoCho'});loi=e||cau;ve()}
 function dong(){
  if(!dlg)return
  dlg.close();dlg.remove();dlg=null;truyen=null;render()
 }
 function veTruyen(){
  const t=truyen[buoc]
  if(!t){truyen=null;return ghe('Mỗi thứ một món. Không bớt, không để dành. Tàn chợ là tui dọn.')}
  dlg.className='truyen '+t[0]
  dlg.innerHTML='<div class="san"><div class="thoai'+(t[1]?'':' dan')+'" role="status">'+(t[1]?'<b>'+t[1]+'</b>':'')+attr(t[2])+'<small>Space ›</small></div></div>'
  vua()
 }
 function ve(){
  if(!dlg)return
  const sap=V.sap(game),x=sap.find(x=>x.key===chon&&!x.sold),bac=silver()
  if(!x)chon=null
  dlg.className=''
  dlg.innerHTML='<div class="san"><div class="tranh"><div class="loi" role="status"><b>Bà Tư Trầu</b>'+attr(loi)+'</div>'+sap.map((m,i)=>
   '<button type="button" class="mon '+GSKho.bac(m.key)+(m.sold?' het':bac<m.price?' thieu':'')+(m.key===chon?' chon':'')+'" style="left:'+(486+146*i)+'px" data-hang="'+m.key+'" '+(m.sold?'disabled':'')+' aria-label="'+GSKho.ten(m.key)+', '+fmt(m.price)+' bạc">'+(m.sold?'':GSKho.hinh(m.key,false))+'<span class="gia"><small>'+GSKho.ten(m.key).replace('Thuốc Trường','Trường')+'</small>'+(m.sold?'Đã mua':'<span class="bac">'+fmt(m.price)+'</span>')+'</span></button>').join('')+
   '</div><div class="thanh"><button type="button" class="ngoc" data-ve>Về phủ</button><h2>Chợ Gò</h2><span class="tien bac">'+fmt(bac)+'</span></div>'+GSKho.nut()+
   (x?'<div class="quay"><h3>'+GSKho.ten(chon)+'</h3><p>'+GSKho.congDung(chon)+'</p><span class="sau">'+(bac<x.price?'Thiếu '+money(x.price-bac):'Còn lại '+money(bac-x.price))+'</span><button type="button" class="do" data-mua '+(bac<x.price?'disabled':'')+'>Mua · '+money(x.price)+'</button></div>':'')+'</div>'
  vua()
 }
 // Tranh giãn theo bề ngang cửa sổ; cửa sổ thấp thì cắt bớt trời và chân sạp, không cắt hàng.
 function vua(){
  if(!dlg?.firstChild)return
  const k=truyen?Math.min(innerWidth/1600,innerHeight/900):Math.min(innerWidth/1600,innerHeight/780),h=innerHeight/k,z=dlg.firstChild.style
  z.transform='translateX(-50%) scale('+k+')';z.height=h+'px'
  z.setProperty('--t',(h>=900?(h-900)/2:(h-900)*.6)+'px')
 }
 function mua(){
  const o=dlg.querySelector('.mon.chon .hinh'),r=o.getBoundingClientRect(),k=chon
  const e=GSKho.gui({type:'van-du',op:'muaCho',item:k})
  if(e){loi=e;return ve()}
  const con=V.sap(game).filter(x=>!x.sold).length
  loi=!con?'Dọn được rồi. Lần đầu tui về trước khi đứng bóng.':game.vd.cho.da.length===1?'Cầm chắc. Rớt là tui không thường.':'Phủ này chịu chơi.'
  ve()
  // Món bay vào tay nải.
  const tui=dlg.querySelector('.tuido'),d=tui.getBoundingClientRect(),bay=document.createElement('div')
  if(!s.motion||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  bay.className='bay';bay.innerHTML=GSKho.hinh(k,false);bay.style.cssText='left:'+r.x+'px;top:'+r.y+'px;width:'+r.width+'px;height:'+r.height+'px';dlg.append(bay)
  bay.animate([{},{transform:'translate('+(d.x+d.width/2-r.x-r.width/2)+'px,'+(d.y+d.height/2-r.y-r.height/2)+'px) scale(.3)',opacity:.6}],{duration:520,easing:'cubic-bezier(.5,0,.8,.6)'}).onfinish=()=>bay.remove()
 }
 function tiep(){buoc++;veTruyen()}
 function bam(e){
  if(truyen)return tiep()
  const d=e.target.closest('button')?.dataset
  if(!d)return
  if('ve' in d)return dong()
  if('mua' in d){mua();return dlg.querySelector('[data-hang]:enabled')?.focus({preventScroll:true})}
  if(d.hang){
   chon=d.hang
   const x=V.sap(game).find(x=>x.key===chon)
   loi=silver()<x.price?'Thiếu '+money(x.price-silver())+'. Tui không bán chịu.':LOI[chon]
   ve();dlg.querySelector('[data-hang="'+chon+'"]').focus({preventScroll:true})
  }
 }
 addEventListener('keydown',e=>{
  if(!dlg||document.getElementById('nha-kho')||!truyen&&GSPhim.viec(e)==='kho')return // Kho tự xử lý phím của nó.
  e.stopImmediatePropagation()
  if(truyen){if(e.key!=='Tab')e.preventDefault();if([' ','Enter'].includes(e.key)&&!e.repeat)tiep();return}
  if(e.key==='Escape'){e.preventDefault();dong()}
 },true)
 addEventListener('resize',vua)
 return {hop,bang,vao,ve,dong,dang,BAO}
})()
