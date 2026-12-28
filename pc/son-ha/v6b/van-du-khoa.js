'use strict'
// Trang giới thiệu Bùi Khê khi Vân Du khóa (Early Access).
window.GSKheShow=(()=>{
 // Chỉ số chiêu đọc thẳng từ thẻ Tuyệt Học trong game60 (khe_th_*), không chép tay để khỏi lệch khi cân lại.
 const skills=[
  {slot:'PASSIVE',kind:'Nội tại',icon:'skill-bui-khe-passive.webp'},
  {slot:'ACTIVE',kind:'Chủ động',icon:'skill-bui-khe-active.webp'},
  {slot:'ULTIMATE',kind:'Tuyệt chiêu',icon:'skill-bui-khe-ultimate.webp'}
 ]
 const branches=slot=>{
  const f={...Q.clone(game.roster[0]),key:'songkiem',heroId:'bui-khe',talent:'voikhonglui',upgrades:{}}
  return (Q.unitCards(f)||[]).filter(c=>c.th&&c.slot===slot).sort((x,y)=>x.th.localeCompare(y.th))
 }
 let root,video,muted=false,request=0
 function mix(){
  if(!video?.isConnected)return
  video.volume=overall()*levels.effects/100
  const button=root.querySelector('.kv-audio')
  button.disabled=!video.volume
  button.classList.toggle('off',video.muted||!video.volume)
  button.title=button.ariaLabel=!video.volume?'Âm thanh đã tắt trong cài đặt':video.muted?'Bật tiếng':'Tắt tiếng'
 }
 async function replay(){
  const clip=video,id=++request
  clip.muted=muted
  mix()
  clip.currentTime=0
  try{await clip.play()}catch(err){
   if(id!==request||err.name!=='NotAllowedError'||!clip.isConnected)return
   clip.muted=true
   mix()
   clip.play().catch(()=>{})
  }
 }
 function pick(n){
  if(!root?.isConnected)return
  root.querySelectorAll('.kv-skill').forEach((b,i)=>{b.classList.toggle('on',i===n);b.setAttribute('aria-pressed',i===n)})
  const s=skills[n],e=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
  root.querySelector('.kv-skill-desc').innerHTML=branches(s.slot).map(c=>'<p><b>'+e(c.name)+'</b> '+e(c.headline)+'. '+e(c.summary)+'</p>').join('')
  const slug=s.slot.toLowerCase(),src='khe-'+slug+'.mp4',poster='khe-'+slug+'-poster.webp'
  if(video.getAttribute('poster')!==poster)video.poster=poster
  if(video.getAttribute('src')!==src)video.src=src
  replay()
 }
 function mount(el){
  video?.pause()
  root=el
  video=root.querySelector('video')
  root.querySelector('.kv-replay').onclick=replay
  root.querySelector('.kv-audio').onclick=()=>{
   muted=!video.muted
   video.muted=muted
   mix()
   if(!muted&&(video.paused||video.ended))replay()
  }
  pick(0)
 }
 function html(){
  return `<div class="kv-stage">
   <button type="button" class="kv-replay" aria-label="Xem lại chiêu"><video playsinline disablepictureinpicture preload="metadata" poster="khe-passive-poster.webp"></video></button>
   <button type="button" class="kv-audio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M2 9h4v6H2ZM9 9l4-4v14l-4-4Z" fill="currentColor"/><path class="wave" d="M16 9q3 3 0 6m3-10q7 7 0 14"/><path class="silent" d="m16 9 6 6m0-6-6 6"/></svg></button>
  </div>
  <div class="kv-skills" role="group" aria-label="Chiêu thức">${skills.map((s,i)=>`<button type="button" class="kv-skill" onclick="GSKheShow.play(${i})"><img src="${s.icon}" alt="">${s.kind}</button>`).join('')}</div>
  <div class="kv-skill-desc" aria-live="polite"></div>`
 }
 return {html,play:pick,mount,mix}
})()
