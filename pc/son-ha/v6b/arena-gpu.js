'use strict';
/* Giảm bộ nhớ GPU chỉ sau khi sân đã mất WebGL (parent.arenaGpuLow): tấm ảnh ≥ 2000 px nạp ở nửa cỡ, ảnh quân mềm hơn.
   Bình thường giữ nguyên cỡ để quân nét. UV của PIXI chuẩn hóa theo tấm gốc nên hình và khung cắt không đổi. */
(()=>{
 const P=WebGL2RenderingContext.prototype,full=P.texImage2D,sub=P.texSubImage2D,halved=new WeakSet()
 const big=(gl,i)=>parent.arenaGpuLow&&i&&(i instanceof HTMLImageElement||i instanceof HTMLCanvasElement)&&gl.canvas.width<=2200&&Math.min(i.naturalWidth||i.width,i.naturalHeight||i.height)>=2000
 const half=i=>{const c=document.createElement('canvas');c.width=(i.naturalWidth||i.width)>>1;c.height=(i.naturalHeight||i.height)>>1;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);return c}
 P.texImage2D=function(...a){
  const i=a.at(-1),t=a[0]===this.TEXTURE_2D&&a[1]===0&&this.getParameter(this.TEXTURE_BINDING_2D)
  if(!t)return full.apply(this,a)
  if(this.bqFullUpload||!big(this,i)){halved.delete(t);return full.apply(this,a)}
  const c=half(i);halved.add(t)
  return full.call(this,a[0],0,a[2],c.width,c.height,0,a.at(-3),a.at(-2),c)
 }
 P.texSubImage2D=function(...a){
  const i=a.at(-1)
  if(i instanceof HTMLElement&&halved.has(this.getParameter(this.TEXTURE_BINDING_2D))){const c=half(i);return sub.call(this,a[0],0,0,0,c.width,c.height,a.at(-3),a.at(-2),c)}
  return sub.apply(this,a)
 }
 // Mất ngữ cảnh WebGL thì sân thành màn đen. Trình duyệt thường tự phục hồi; quá 5 giây thì báo trang mùa giải dựng lại sân.
 let wait=0
 addEventListener('webglcontextlost',()=>{parent.arenaDark?.(window,true);clearTimeout(wait);wait=setTimeout(()=>parent.arenaLost?.(window),5000)},true)
 addEventListener('webglcontextrestored',()=>{clearTimeout(wait);parent.arenaDark?.(window,false)},true)

 // Một lỗi giữa lúc vẽ để bộ đếm bộ lọc của Pixi lệch mãi: sân tối, chân dung trắng, HUD vẫn chạy, kéo sang cả ván sau.
 // Pixi vẽ đồng bộ nên giữa hai khung bộ đếm luôn là 0. Lệch thì ghi lỗi gần nhất rồi dựng lại sân như khi mất WebGL.
 // Hẹn giờ riêng vì lỗi vẽ làm vòng vẽ đứng. Khung bị gỡ thì parent thành null nên giữ sẵn.
 const home=parent
 let fault=null
 addEventListener('error',e=>{if(e.message)fault={message:e.message,stack:String(e.error?.stack||'').slice(0,2000)}})
 const watch=setInterval(()=>{
  const depth=typeof app==='undefined'?0:app?.renderer?.filter?._filterStackIndex
  if(!depth)return
  clearInterval(watch)
  const input=window.BQ60Bridge?.input,low=home.arenaGpuLow
  const log={at:new Date().toISOString(),depth,clock:G?.clock,game:input?.id,token:input?.token,
   teams:input?.teams?.map(t=>t.map(f=>f.unitTypeId)),error:fault}
  console.error('[san-lech-bo-loc]',JSON.stringify(log))
  try{home.localStorage.setItem('gs.main2.arena-fault',JSON.stringify(log))}catch{}
  home.arenaLost?.(window)
  home.arenaGpuLow=low // không phải thiếu bộ nhớ GPU, giữ ảnh nét
 },200)
})()
