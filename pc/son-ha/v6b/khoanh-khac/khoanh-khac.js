'use strict'
// Hai khoảnh khắc: hết mùa, lên hạng. Chỉ là hình, không đọc ghi save.
// Chỉ gọi ngay sau lệnh vừa chạy xong (sang tuần) nên tải lại trang không diễn lại.
window.GSKhoanhKhac=(()=>{
 const LEN_HANG=5000,HET_MUA=6500,TAN=160,MAY_VAO=280,MAY_RA=400
 const HANG=['','Quốc tuyển','Giải Trấn','Giải Huyện','Giải Làng']
 const CONG=['','nen-cong-quoc-tuyen','nen-cong-tran','nen-cong'] // cổng của bậc vừa lên tới
 const anh=n=>'khoanh-khac/'+n+'.webp'
 const calm=()=>settings?.motion===false||matchMedia('(prefers-reduced-motion:reduce)').matches
 const kho=new Map()
 function nap(...ds){
  for(const src of ds)if(!kho.has(src)){
   const img=new Image();kho.set(src,img);img.src=src
   img.decode().catch(()=>kho.delete(src))
  }
 }
 const chuanBiMua=()=>{coMay();nap(anh('nen-phu'),anh('hien'),...(game.tier>1?[anh(CONG[game.tier-1]),anh('co')]:[]),...game.roster.map(f=>portraitURL(f,512)))}

 // Mây cuốn: một dải mây lướt từ trái sang phải. Phủ kín màn thì cảnh phía dưới mới đổi, rồi mây cuốn đi.
 // Vị trí tính theo vw; dải rộng 210vw, từ -85 đến -34 là kín hết màn. Lúc kín mây vẫn trôi chậm tới lúc đổi xong.
 const TROI=600,x=n=>'translateX('+n+'vw)'
 let may=null,phu=0 // phu khác 0: cảnh kế tiếp mở ra dưới mây; giá trị là giờ mây bắt đầu vào
 const coMay=()=>{
  if(!may){may=new Image();may.className='kkMay';may.alt='';may.src=anh('may');may.decode().then(()=>may.san=true,()=>may=null)}
  return !calm()&&may?.san
 }
 const dungMay=()=>may.getAnimations().forEach(a=>a.cancel())
 function mayVao(d){
  dungMay();d.append(may)
  may.animate([{transform:x(-212),easing:'cubic-bezier(.3,.3,.5,1)'},{transform:x(-74),offset:MAY_VAO/(MAY_VAO+TROI)},{transform:x(-54)}],{duration:MAY_VAO+TROI,fill:'both'})
 }
 function mayRa(d){
  const t=Math.min(1,Math.max(0,(performance.now()-phu-MAY_VAO)/TROI)),m=may
  dungMay();d.append(m)
  m.animate([{transform:x(-74+20*t)},{transform:x(102)}],{duration:MAY_RA,easing:'cubic-bezier(.45,0,.75,.7)',fill:'both'}).finished.then(()=>m.remove(),()=>{})
 }
 // Phủ mây lên màn đang có rồi mới làm việc (sang mùa). Bấm lúc mây đang vào thì làm luôn.
 const cuon=viec=>coMay()?dien('kkCuon','Tổng kết mùa','',MAY_VAO,0,true).then(()=>{try{viec()}finally{phu=0}}):viec()

 let dangMo=null
 // Mở một cảnh phủ kín màn. Bấm chuột hay phím bất kỳ là qua ngay. Hết giờ thì tự qua, tính cả lúc tan.
 // mayCuoi: mây vào lúc cảnh sắp hết và để lại cho cảnh kế tiếp.
 function dien(ten,loi,html,gio,tan=TAN,mayCuoi=false){
  dangMo?.()
  return new Promise(xong=>{
   const d=document.createElement('dialog')
   d.className='khoanhKhac '+ten+(calm()?' tinh':'')
   d.tabIndex=-1;d.autofocus=true
   d.setAttribute('aria-label',loi)
   d.innerHTML='<div class="kkCanh">'+html+'</div>'
   let hen,henTan,henMay,het=false
   const dong=()=>{
    if(het)return
    het=true;dangMo=null
    clearTimeout(hen);clearTimeout(henTan);clearTimeout(henMay)
    if(mayCuoi&&coMay())phu=performance.now()-MAY_VAO // cảnh kế tiếp mở ra khi mây đang kín, kể cả khi bấm bỏ qua
    if(d.open)d.close()
    d.remove()
    hideHint()
    // Trả focus về nút × của bảng số, giữ nguyên cách ẩn khung focus của pop().
    const x=modal.open&&modal.querySelector('.cross')
    if(x&&document.activeElement===x){x.classList.add('focusSan');x.addEventListener('blur',()=>x.classList.remove('focusSan'),{once:true})}
    xong()
   }
   const phim=e=>{
    if(het){ // phím vừa dùng để bỏ qua còn đang giữ: không cho nó bấm luôn nút của bảng phía dưới
     if(e.type==='keydown'&&e.repeat){e.preventDefault();e.stopImmediatePropagation();return}
     removeEventListener('keydown',phim,true);removeEventListener('keyup',phim,true)
     return
    }
    if(e.type==='keyup')return
    e.stopImmediatePropagation()
    if(['Shift','Control','Alt','Meta','CapsLock','PrintScreen'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return
    e.preventDefault()
    if(!e.repeat)dong()
   }
   addEventListener('keydown',phim,true);addEventListener('keyup',phim,true)
   d.addEventListener('click',dong)
   d.addEventListener('cancel',e=>{e.preventDefault();dong()})
   dangMo=dong
   document.body.append(d)
   d.showModal()
   if(phu&&coMay())mayRa(d)
   phu=0
   if(mayCuoi&&coMay()){if(gio>MAY_VAO)henMay=setTimeout(()=>mayVao(d),gio-MAY_VAO);else mayVao(d)}
   hen=setTimeout(dong,gio)
   if(tan&&!calm())henTan=setTimeout(()=>d.classList.add('tan'),gio-tan)
  })
 }
 const nen=n=>'<img class="kkNen" src="'+anh(n)+'" alt="">'

 // Xếp như chụp ảnh chung: đội ra sân hàng trước, còn lại đứng sau, hàng sau so le với hàng trước.
 function xepHang(){
  const truoc=Q.lineup(game),ds=[...truoc,...game.roster.filter(f=>!truoc.includes(f)).sort((a,b)=>b.xp-a.xp)]
  const soHang=ds.length<=6?1:ds.length<=14?2:3,moi=Math.ceil(ds.length/soHang)
  const hang=[];for(let i=0;i<ds.length;i+=moi)hang.push(ds.slice(i,i+moi))
  const co=Math.min(24,90/(1+.9*(moi-1)))
  return hang.map((h,i)=>{
   const w=co*(1-.07*i),buoc=co*.9,le=h.length===moi&&soHang>1?(i%2?.25:-.25):0 // hai hàng bằng nhau thì xếp so le
   return h.map((f,j)=>{
    const x=50+(j-(h.length-1)/2+le)*buoc
    const src=portraitURL(f,512)
    return '<div class="kkMat" style="--x:'+x.toFixed(2)+'%;--w:'+w.toFixed(2)+'%;--y:'+(13+i*co*.95).toFixed(2)+'%;--i:'+(i*moi+j)+';z-index:'+(9-i*3)+'"><img src="'+src+'" alt="'+attr(f.name)+'">'+(i?'<img class="vat" src="'+src+'" alt="">':'')+'</div>'
   }).join('')
  }).join('')
 }
 async function mua(){
  const t=game.summary
  if(!t||game.phase!=='off')return
  const hang=Q.standings(game).findIndex(c=>c.id==='player')+1,len=t.nextTier<game.tier,xuong=t.nextTier>game.tier
  await dien('kkMua'+(xuong?' thua':''),'Hết mùa '+game.season,
   nen('nen-phu')+xepHang()+'<img class="kkHien" src="'+anh('hien')+'" alt="">'+
   '<div class="kkTua"><h2>Hết mùa '+game.season+'</h2><p>Phủ '+attr(game.name)+' · Hạng '+hang+' '+HANG[game.tier]+(xuong?' · Mùa tới '+HANG[t.nextTier]:'')+'</p></div>',HET_MUA,len?0:TAN,len)
  if(len)await dien('kkHang bac'+t.nextTier,'Phủ '+game.name+' lên '+HANG[t.nextTier],
   nen(CONG[t.nextTier])+'<div class="kkBien">'+HANG[t.nextTier]+'</div>'+
   '<div class="kkCo"><div><img src="'+anh('co')+'" alt="">'+crest(0,'kkHuy')+'</div></div>'+
   '<div class="kkTua"><h2>Lên hạng</h2><p>Phủ '+attr(game.name)+' vào '+HANG[t.nextTier]+'</p></div>',LEN_HANG)
 }
 // Hỏng cảnh thì bỏ qua cảnh, không được chặn bảng số.
 const an=f=>(...a)=>{try{return Promise.resolve(f(...a)).catch(e=>console.warn('Bỏ qua khoảnh khắc',e))}catch(e){console.warn('Bỏ qua khoảnh khắc',e);return Promise.resolve()}}
 return {cuon,mua:an(mua),chuanBiMua:an(chuanBiMua)}
})()
