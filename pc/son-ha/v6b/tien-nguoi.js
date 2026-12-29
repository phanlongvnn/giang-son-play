'use strict'
// Cảnh chia tay chỉ đọc đội mùa tới. Thư và quyết định được lưu cùng giao dịch sang mùa.
window.GSTienNguoi=(()=>{
 async function frameData(url){
  for(let attempt=0;attempt<2;attempt++){
   try{
    const r=await fetch(attempt?retryArtURL(url)||url:url)
    if(!r.ok)throw Error(String(r.status))
    return await r.json()
   }catch(e){if(attempt)throw e}
  }
 }
 async function loadSheet(key,mode){
  if(!Q.D.units[key]||!/^[a-z]+$/.test(key))return null
  const url='../../../combat60/img/sprite/'+key+'_'+mode
  const img=new Image()
  img.src=url+'.webp'
  try{
   const [data]=await Promise.all([frameData(url+'.json'),decodeGameArt(img)])
   const frames=Object.values(data.frames)
   if(!frames.length||!data.meta?.pivot||!data.meta.fps)return null
   return {img,frames,...data.meta}
  }catch{return null}
 }
 // A farewell owns its decoded images. Duplicate actors share the same promise.
 function prepare(f){
  const sheets=new Map()
  function sheet(key,mode){
   const id=key+'_'+mode
   if(!sheets.has(id))sheets.set(id,loadSheet(key,mode))
   return sheets.get(id)
  }
  const plan=game.summary.legacies.find(x=>x.teacherId===f.id)?.plan
  const team=Q.projection(game).roster
  const heir=team.find(g=>g.id===plan?.recipientId)
  const others=team.filter(g=>g!==heir&&!g.travelId).slice(0,heir?2:3)
  const group=heir?[heir,...others]:others
  return Promise.all([sheet(f.key,'idle'),sheet(f.key,'move'),heir?sheet(heir.key,'move'):null,...group.map(g=>sheet(g.key,'idle'))])
 }
 function play(h,f,ready){
  return new Promise(resolve=>{
   const name=attr(f.name),years=Q.serviceYears(game,f)
   const paper=h.querySelector('.nh-letter')
   paper.hidden=true
   h.setAttribute('aria-label','Tiễn '+f.name)
   h.insertAdjacentHTML('beforeend','<section class="nh-send"><canvas width="1672" height="941" aria-hidden="true"></canvas><div><h2>'+name+'</h2><p>'+[years?years+' mùa đồng hành':'',f.apps?fmt(f.apps)+' ván ra sân':''].filter(Boolean).join(' · ')+'</p></div><button type="button">Bỏ qua</button></section>')
   const pane=h.querySelector('.nh-send'),button=pane.querySelector('button'),ctx=pane.querySelector('canvas').getContext('2d')
   let frame,timer,done=false
   function finish(){
    if(done)return
    done=true;clearTimeout(timer);cancelAnimationFrame(frame)
    h.oncancel=e=>e.preventDefault()
    button.disabled=true;resolve()
   }
   button.onclick=finish;h.oncancel=e=>{e.preventDefault();finish()}
   button.focus({preventScroll:true})
   timer=setTimeout(finish,7000)
   if(!ctx)return finish()
   function draw(s,t,x,y,size,dir,alpha=1){
    if(!s)return
    const c=s.frames[Math.floor(t*s.fps)%s.frames.length]
    ctx.save();ctx.translate(x,y);ctx.scale(dir,1)
    ctx.globalAlpha=alpha*.42;ctx.fillStyle='#39210e'
    ctx.beginPath();ctx.ellipse(0,0,size*.25,size*.046,0,0,Math.PI*2);ctx.fill()
    ctx.globalAlpha=alpha
    ctx.drawImage(s.img,c.x,c.y,c.w,c.h,-size*s.pivot.x,-size*s.pivot.y,size,size)
    ctx.restore()
   }
   const clamp=x=>Math.min(1,Math.max(0,x))
   ready.then(([idle,walk,advance,...group])=>{
    if(done)return
    if(!idle||!walk)return finish()
    let start
    const render=now=>{
     if(done||!h.open)return finish()
     start??=now
     const t=(now-start)/1000,step=clamp((t-1.05)/2.8),light=clamp(t*3)
     ctx.clearRect(0,0,1672,941)
     draw(group[2],t,1305,762,197,-1,light)
     draw(group[1],t+.55,1165,783,216,-1,light)
     const forward=advance?clamp((t-.7)/.62):0
     if(forward>0&&forward<1)draw(advance,t-.7,1040-forward*68,818,236,-1,light)
     else draw(group[0],t+.18,1040-forward*68,818,236,-1,light)
     if(t<1.05)draw(idle,t,736,822,242,1,light)
     else if(walk)draw(walk,t-1.05,736-429*step,822-144*step,242-127*step,-1,clamp((1-step)*5))
     pane.classList.toggle('nh-end',t>=3.25)
     if(t>=5.4)return finish()
     frame=requestAnimationFrame(render)
    }
    frame=requestAnimationFrame(render)
   }).catch(finish)
  })
 }
 return {prepare,play}
})()
