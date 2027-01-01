// Màn tải của V6B: lớp chờ .v6Boot che game tới khi font, ảnh giao diện và sân đấu sẵn sàng, màn đầu vẽ xong mới gỡ.
// Luật ở docs/tinh-nang/dieu-huong.md, mục "Loading và cache runtime": tiến độ đếm theo việc thật,
// lỗi thì dừng lại cho Thử lại hoặc Thoát, không tự bỏ qua để vào game.
function bootDone(){document.querySelector('.v6Boot')?.remove()}
// Hạn chờ chỉ trừ lúc trang đang hiện: trang bị che thì trình duyệt ngừng giải mã và vẽ, đó không phải lỗi.
// Mỗi nhịp trừ tối đa 1 giây nên máy khựng lâu không bị tính là hỏng. hold() trả true thì tạm ngừng đếm.
function visibleLimit(ms,expire,hold){
 let left=ms,last=performance.now()
 const timer=setInterval(()=>{
  const now=performance.now()
  if(!document.hidden&&!hold?.())left-=Math.min(now-last,1000)
  last=now
  if(left<=0){clearInterval(timer);expire()}
 },250)
 return ()=>clearInterval(timer)
}
function within(promise,ms,message){
 return new Promise((ok,fail)=>{
  const stop=visibleLimit(ms,()=>fail(Error(message)))
  promise.then(ok,fail).finally(stop)
 })
}
// Tải xong tệp mới là điều kiện bắt buộc. decode() chỉ để ảnh hiện liền tay: có máy không bao giờ trả lời khi trang bị che,
// nên trang đang che thì bỏ qua, đang hiện thì chờ tối đa 3 giây.
async function pictureReady(img){
 const name=decodeURIComponent(img.src.split('/').pop()),broken='Không tải được ảnh '+name+'.'
 if(!img.complete)await within(new Promise((ok,fail)=>{img.addEventListener('load',ok,{once:true});img.addEventListener('error',()=>fail(Error(broken)),{once:true})}),30000,'Tải ảnh '+name+' quá lâu.')
 if(!img.naturalWidth&&!/\.svg$/i.test(name))throw Error(broken)
 if(document.hidden)return
 await new Promise(done=>{
  const seen=()=>{if(document.hidden)end()}
  const stop=visibleLimit(3000,()=>end())
  const end=()=>{stop();document.removeEventListener('visibilitychange',seen);done()}
  document.addEventListener('visibilitychange',seen)
  img.decode().then(end,end)
 })
}
async function bootLoad(open,menu=null){
 const box=document.querySelector('.v6Boot')
 if(!box)return open()
 const label=box.querySelector('p'),bar=box.querySelector('i')
 // Phím tắt của game (1–7, M, B…) vẽ lại màn hình; chặn tới khi tải xong.
 const warm=prepareWebArena(box)
 if(!warm)box.arenaProgress(null)
 const hush=e=>{if(!box.contains(e.target))e.stopImmediatePropagation()}
 addEventListener('keydown',hush,true)
 // Các tệp CSS và script đứng sau season-play.js chưa nạp xong ở thời điểm này.
 if(document.readyState==='loading')await new Promise(done=>addEventListener('DOMContentLoaded',done,{once:true}))

 // Web dùng luồng tải theo màn như khi F5. Bản thử combat vẫn chuẩn bị sân trước.
 const resume=!!menu||!previewHud
 const urls=new Set(),picture=/\.(png|jpe?g|webp|svg|gif)$/i
 const add=(ref,base)=>{
  if(ref.startsWith('data:'))return
  const url=new URL(ref,base)
  if(picture.test(url.pathname))urls.add(url.href)
 }
 const scan=sheet=>{
  let rules
  try{rules=sheet.cssRules}catch{return} // CSS khác nguồn không đọc được luật
  for(const rule of rules){
   if(rule.styleSheet)scan(rule.styleSheet)
   else if(rule.cssRules?.length)scan(rule)
   else for(const m of rule.cssText.matchAll(/url\(\s*["']?([^"')]+)/g))add(m[1],rule.parentStyleSheet?.href||location.href)
  }
 }
 if(!resume)for(const sheet of document.styleSheets)scan(sheet)
 // Ảnh do script gắn: chân dung đội mình, huy hiệu các phủ và gia huy lập phủ.
 if(!resume)for(const ref of [
  ...units.flatMap(p=>[art(p),portraitURL(p,512)]),
  'portraits/128/bui-khe.webp','portraits/512/bui-khe.webp',
  'phan-xu/an.webp','phan-xu/dau-'+(settings?.crest||'art-dragon').replace('art-','')+'.webp','tieu-an/phu-chu.webp',
  ...['active','passive','ultimate'].map(kind=>'skill-bui-khe-'+kind+'.webp'),
  ...new Set([...Object.keys(idle),...Object.keys(marketIdle)].map(key=>'../concept-v5/'+key+'.webp')),
  ...Q.D.catalog.flatMap(({unitTypeId:key})=>[
   'gs-class-'+key+'.webp',
   '../../../combat60/img/sprite/'+key+'_idle.webp',
   ...['active','passive','ultimate'].map(kind=>(dossiers[key]?'':'gs-')+'skill-'+key+'-'+kind+'.webp')
  ]),
  ...['mau','cong','giap','toc','trong'].map(name=>'the/'+name+'.webp'),
  ...facilityKeys.flatMap(k=>[1,2,3,4,5].map(n=>'co-so/'+k+'-'+n+'.webp')),
  'gs-cho.webp','gs-offer.webp','gs-refresh.webp','gs-chest-closed.webp','gs-chest-open.webp','gs-chest-silver.webp',
  'gs-heart.webp','gs-attack.webp','gs-armor.webp','gs-speed.webp',
  ...Object.values(GSHomeTeamLogos).map(x=>'../../../pc/approved-home/'+x),
  ...['bamboo','carp','crane','phoenix','tiger','tortoise'].map(x=>'../../../pc/approved-ui/lap-phu-20261211/crest-art/'+x+'.webp')
 ])add(ref,location.href)

 const image=url=>async()=>{
  let src=url
  for(let attempt=0;attempt<3;attempt++){
   const img=new Image()
   img.src=attempt?src+(src.includes('?')?'&':'?')+'r='+attempt:src
   try{return await pictureReady(img)}catch(error){
    if(attempt===0&&/\.png(?:[?#]|$)/i.test(src)&&!/\/approved-home\//i.test(src)){
     src=src.replace(/\.png(?=[?#]|$)/i,'.webp')
     continue
    }
    if(attempt===2)throw error
    await new Promise(next=>setTimeout(next,450*(attempt+1)))
   }
  }
 }
 // Cảnh sân Phủ do yard/long-van.js tự giải mã lên WebGL: ở đây chỉ kéo tệp về, không giải mã thêm lần nữa.
 // Atlas màu vượt giới hạn cache HTTP trên một số máy nên đi qua kho riêng của yard/atlas.js, lỗi kho thì tự rơi về tải ảnh thường.
 const yard=name=>async()=>{
  if(name==='colors'&&!window.BQArtifactAssets&&window.isSecureContext){
   try{
    const {yardAtlas}=await import('./yard/atlas.js?v=w4')
    return await yardAtlas(true,AbortSignal.timeout(60000))
   }catch{}
  }
  for(let attempt=0;attempt<3;attempt++){
   try{
    const img=new Image()
    const src='yard/'+name+'.webp'+(attempt?'?r='+attempt:'')
    return await within(new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;img.src=src}),60000,'')
   }catch{
    if(attempt===2)throw Error('Không tải được cảnh sân Phủ.')
    await new Promise(next=>setTimeout(next,500*(attempt+1)))
   }
  }
 }
 const font=face=>()=>within(face.load(),30000,'').catch(()=>{throw Error('Không tải được phông chữ '+face.family+'.')})
 const looks=resume?[]:[...[...document.fonts].map(font),...[...urls].map(image),...['colors','normals','midday','moon','target','cap'].map(yard)]
 let done=0
 let total=resume?(menu?3:2):looks.length+3+(menu?1:0)
 const paint=()=>{
  box.screenProgress(done/total)
 }
 bar.setAttribute('role','progressbar')
 bar.setAttribute('aria-label','Tiến trình tải tài nguyên')
 const ask=error=>new Promise(resume=>{
  console.error(error)
  label.textContent=error.message
  const row=document.createElement('div')
  row.className='line'
  row.innerHTML='<button class="pale">Thoát</button><button class="red">Thử lại</button>'
  row.firstChild.onclick=()=>location.replace(new URL('../../../index.html',location.href))
  row.lastChild.onclick=()=>{row.remove();resume()}
  box.append(row)
  row.lastChild.focus()
 })
 // Chạy hết nhóm việc; việc nào lỗi thì hỏi rồi chỉ chạy lại việc đó.
 const finish=async(text,jobs)=>{
  while(jobs.length){
   label.textContent=text
   const failed=[]
   let next=0
   async function worker(){
    while(next<jobs.length){
     const job=jobs[next++]
     try{await job();done++;paint()}catch(error){failed.push([job,error])}
    }
   }
   await Promise.all(Array.from({length:8},worker))
   if(failed.length)await ask(failed[0][1])
   jobs=failed.map(([job])=>job)
  }
 }
 paint()
 // Dựng sân song song với tải tệp. Giữ lỗi để xử lý ở bước chờ cầu nối.
 let arena=resume?Promise.resolve():arenaReady()
 arena.catch(()=>{})
 // Bản chạy từ máy (local và exe) không kéo trước ảnh trận: sân tự nạp đúng loại quân cần. Trình duyệt không giữ cache cho
 // trang của exe, nên đọc trước cả bộ (~335 MB) chỉ tốn 18–25 s lần mở đầu. Ảnh của các màn khác nạp ngầm sau khi vào Phủ (warmRest).
 const local=['127.0.0.1','localhost','[::1]','game.batquoc'].includes(location.hostname)&&!window.BQArtifactAssets
 if(!resume)done++
 await finish(resume?'Đang mở võ phủ…':'Đang tải hình giao diện…',looks)
 if(!resume)await finish('Đang dựng sân đấu…',[()=>{const current=arena;arena=null;return current||arenaReady()}])
 if(menu){await finish('Đang mở menu…',[menu]);box.menuProgress(1)}
 if(menu&&warm){label.textContent='Đang chuẩn bị sân đấu…';box.arenaProgress(await warm?1:null)}

 try{
  open()
  if(!menu&&warm){label.textContent='Đang chuẩn bị sân đấu…';box.arenaProgress(await warm?1:null)}
  if(resume)await finish(menu?'Đang mở menu…':'Đang mở võ phủ…',[()=>document.fonts.ready])
  // Màn đầu đã vẽ bên dưới lớp chờ: đợi ảnh của nó và cảnh sân Phủ hiện xong rồi mới gỡ lớp chờ.
  if(!menu)label.textContent='Đang mở võ phủ…'
  const visible=[...document.querySelectorAll('#game img[src]')].filter(img=>img.getClientRects().length)
  const decoded=new Set()
  let retry=false
  while(true){
   try{
    await Promise.all(visible.filter(img=>img.isConnected).map(async img=>{
     if(retry&&!img.naturalWidth)img.src=img.src
     try{await pictureReady(img);decoded.add(img);if(resume)box.screenProgress((done+decoded.size/(visible.length+1))/total)}catch(error){if(img.isConnected&&!img.naturalWidth)throw error}
    }))
    break
   }catch(error){await ask(error);retry=true;label.textContent='Đang mở võ phủ…'}
  }
  // Máy không có WebGL thì Phủ dùng tranh tĩnh, không có cảnh sân để chờ.
  for(let wait=0;!resume&&wait<50&&document.querySelector('.manor .village')&&!document.querySelector('.yard-scene');wait++)await new Promise(next=>setTimeout(next,100))
  await new Promise(next=>requestAnimationFrame(()=>requestAnimationFrame(next)))
  done++;paint()
  await new Promise(next=>requestAnimationFrame(()=>requestAnimationFrame(next)))
  if(local)warmRest(new URL('../../../__v6b/resources.json',location.href),urls).catch(error=>console.warn('Nạp ngầm ảnh giao diện dừng',error))
 }finally{
  removeEventListener('keydown',hush,true)
  try{localStorage.setItem("gs.firstLoadComplete.v1","1")}catch{}
  bootDone()
 }
}

// Nạp ngầm ảnh các màn chưa mở vào cache HTTP, từng ảnh một và nhường khi đang đấu hoặc trang bị che.
// Lỗi thì bỏ qua: màn cần ảnh đó sẽ tự tải lại lúc mở.
async function warmRest(index,loaded){
 const response=await fetch(index,{cache:'no-store',signal:AbortSignal.timeout(30000)})
 if(!response.ok)return
 const root=new URL('../../../',location.href)
 const files=await response.json()
 const isPicture=path=>/^(pc\/son-ha\/(v6b\/(?!yard\/)|i-)|pc\/approved-screens\/doi-hinh\/branches\/).*\.(png|jpe?g|webp|svg|gif)$/i.test(path)
 // Resource Timing có thể đầy ngay khi khởi động. Giữ cả URL đã tải thành công ở bootLoad.
 const have=new Set(loaded)
 for(const entry of performance.getEntriesByType('resource'))have.add(entry.name)
 // Chỉ ghi nhớ phiên bản ảnh để bỏ qua tải ngầm trong cùng tab. Khi hiển thị vẫn dùng HTTP bình thường.
 const key='v6b.warmRest.v1'
 let previous={}
 try{previous=JSON.parse(sessionStorage.getItem(key))||{}}catch{}
 const warmed=Object.create(null)
 for(const [path,tag] of Object.entries(files)){
  if(!isPicture(path))continue
  if(tag&&previous[path]===tag){warmed[path]=tag;continue}
  const url=new URL(path.split('/').map(encodeURIComponent).join('/'),root).href
  if(!have.has(url)){
   while(waiting||document.hidden)await new Promise(next=>setTimeout(next,1000))
   try{
    const result=await fetch(url,{priority:'low',signal:AbortSignal.timeout(30000)})
    if(!result.ok)continue
    await result.blob()
   }catch{continue}
  }
  if(tag)warmed[path]=tag
 }
 try{sessionStorage.setItem(key,JSON.stringify(warmed))}catch{}
}
