// Giang Sơn • đếm phiên đang hiển thị, không đọc dữ liệu nhân vật.
;(() => {
  const original = location.origin === 'https://phanlongvnn.github.io' && location.pathname.startsWith('/giang-son-play/')
  const pages = location.origin === 'https://giangson.pages.dev' && location.pathname.startsWith('/pc/son-ha/v6b/')
  if ((!original && !pages) || window.__gsVisit) return
  const disabled=()=>{try{return !!localStorage.getItem('gs.insights.off')}catch{return true}}
  const report = (name, data) => disabled()?Promise.resolve(false):import('./gs-link.js?v=2').then(m => m.metrics(name, data))
  window.__gsVisit = true
  const random = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('')
  const session = random()
  let id = random(), prior = false
  try {
    const saved = localStorage.getItem('gs-visitor-v1')
    if (/^[a-f0-9]{32}$/.test(saved)) id = saved
    else {
      localStorage.setItem('gs-d1-new-v1', id)
      localStorage.setItem('gs-visitor-v1', id)
    }
    prior = localStorage.getItem('gs-d1-new-v1') !== id
  } catch {}
  // Only publish a digest. The saved game, name and team never leave the device.
  const prefix='gs-pending-v2:'+id+':'
  const pending=new Map()
  async function send(key,body){
    if(pending.has(key))return
    pending.set(key,true)
    try {
      if(await report('progress',JSON.parse(body))===true)localStorage.removeItem(key)
    } catch {} finally {pending.delete(key)}
  }
  async function notify(kind,token){
    if(disabled())return
    try{
      let event='found'
      if(kind===5){
        const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
        event=Array.from(new Uint8Array(raw),x=>x.toString(16).padStart(2,'0')).join('')
      }
      const key=prefix+event,body=JSON.stringify({id,kind,event})
      try{localStorage.setItem(key,body)}catch{}
      send(key,body)
    }catch{}
  }
  window.gsProgress=notify
  function retry(){
    if(disabled())return
    try{for(const k of Object.keys(localStorage).filter(k=>k.startsWith(prefix)).slice(0,10)){
      const event=k.slice(prefix.length)
      if(event==='found'||/^[0-9a-f]{64}$/.test(event))send(k,JSON.stringify({id,kind:event==='found'?4:5,event}))
    }}catch{}
  }
  retry()
  addEventListener('online',retry)
  setInterval(()=>{if(!document.hidden)retry()},60000)
  let elapsed = 0, last = performance.now(), sent = 0, visible = !document.hidden
  function tick(next = !document.hidden, force = false) {
    if(disabled()){last=performance.now();return}
    const now = performance.now()
    if (visible) elapsed += Math.min(now - last, 2000)
    last = now
    visible = next
    if (elapsed < 15000 || (!force && sent && elapsed - sent < 60000)) return
    sent = elapsed
    const attempt = sent
    report('play',{session,id,prior,seconds:Math.floor(elapsed/1000),end:!visible}).catch(()=>{
      // Retry a failed first heartbeat while the session can still be started.
      if(visible && sent===attempt && attempt<55000) sent=attempt-55000
    })
  }
  setInterval(()=>{ if(visible) tick() },500)
  document.addEventListener('visibilitychange',()=>tick(!document.hidden,true))
  addEventListener('pagehide',()=>tick(false,true))
  addEventListener('pageshow',()=>tick(!document.hidden,true))
})()

// V6B / số liệu cân bằng. Tách hẳn phiên demo, không gửi tên, seed, token hay nội dung save.
;(() => {
 const prod=location.origin==='https://giangson.pages.dev'
 if ((!prod && location.origin!=='http://127.0.0.1:5492') || new URLSearchParams(location.search).has('demo') || window.GSInsights) return
 const pref='gs.insights.off', prefix='gs.insights.q.', uid=()=>crypto.randomUUID(), session=uid()
 const safe=fn=>(...a)=>{try{return fn(...a)}catch{}}
 const enabled=()=>!localStorage.getItem(pref)
 const keys=()=>Object.keys(localStorage).filter(k=>k.startsWith(prefix)).sort()
 const setting=()=>{
   const en=localStorage.getItem('gs.v6b.lang')==='en'
   return '<div class="pair">'+tag(en?'Anonymous gameplay stats':'Thống kê chơi ẩn danh')+b(enabled()?(en?'On':'Bật'):(en?'Off':'Tắt'),'GSInsights.toggle(this)','','','id="insights-toggle" aria-pressed="'+enabled()+'"')+'</div>'
 }
 function toggle(el){
   if(enabled()){localStorage.setItem(pref,'1');for(const k of Object.keys(localStorage).filter(k=>k.startsWith('gs.insights.q.')||k.startsWith('gs.insights.save.')||k.startsWith('gs-pending-v2:')))localStorage.removeItem(k);localStorage.removeItem('gs.insights.id');person=null;active=0;started=false;fight=null;offered=null}
   else {localStorage.removeItem(pref);init()}
   el.setAttribute('aria-pressed',enabled())
   el.textContent=localStorage.getItem('gs.v6b.lang')==='en'?(enabled()?'On':'Off'):(enabled()?'Bật':'Tắt')
 }
 let person,seq=0,busy=false,delay=2500,after=0,active=0,last=performance.now(),touch=last,started=false,ready=false
 const browser=/Edg\//.test(navigator.userAgent)?'Edge':/Firefox/.test(navigator.userAgent)?'Firefox':/Chrome|CriOS/.test(navigator.userAgent)?'Chrome':/Safari/.test(navigator.userAgent)?'Safari':'other'
 function context(g){
   if(!g)return {}
   const key='gs.insights.save.'+run
   const save=localStorage.getItem(key)||uid()
   if(!localStorage.getItem(key))localStorage.setItem(key,save)
   return {save,season:g.season,week:g.week,tier:g.tier,rev:g.revision}
 }
 const emit=safe((name,data={},g,key)=>{
   if(!person||!enabled())return
   const at=Date.now(),id=key||uid()
   const e={v:1,id,at,name,person,session,seq:++seq,build:'gs-03',balance:'b01',platform:matchMedia('(pointer:coarse)').matches?'mobile':'pc',lang:document.documentElement.lang==='en'||localStorage.getItem('gs.v6b.lang')==='en'?'en':'vi',browser,...context(g),data}
   if(JSON.stringify(e).length>39000)return
   const queue=keys()
   if(queue.length>=180)localStorage.removeItem(queue[0])
   localStorage.setItem(prefix+at+'.'+id,JSON.stringify(e))
 })
 async function flush(force=false){
   if(!prod||busy||!enabled()||!navigator.onLine||(!force&&Date.now()<after))return
   const batch=[],sent=[]
   for(const k of keys().slice(0,18)){
     let e
     try{e=JSON.parse(localStorage.getItem(k))}catch{localStorage.removeItem(k);continue}
     if(!e||Date.now()-e.at>604800000){localStorage.removeItem(k);continue}
     if(JSON.stringify([...batch,e]).length>40000)break
     batch.push(e);sent.push(k)
   }
   if(!sent.length)return
   busy=true
   try{
     const r=await fetch('/api/gs-insights',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify(batch),signal:AbortSignal.timeout(14000)})
     if(!r.ok)throw Error()
     const ack=await r.json()
     if(!Array.isArray(ack.ids))throw Error()
     batch.forEach((e,i)=>{
       if(ack.ids.includes(e.id)&&e.name==='resume'&&enabled())localStorage.setItem('gs.insights.resumed.'+e.id,'1')
       if(ack.ids.includes(e.id)||ack.rejected?.includes(e.id))localStorage.removeItem(sent[i])
     })
     delay=2500;after=0
   }catch{after=Date.now()+delay;delay=Math.min(120000,delay*2)}
   finally{busy=false}
 }
 const send=force=>flush(force).catch(()=>{})
 function notice(){
   if(localStorage.getItem('gs.insights.notice')||!document.body||!enabled())return
   const en=localStorage.getItem('gs.v6b.lang')==='en'
   const boot=document.querySelector('.v6Boot')
   if(!boot)return
   const note=document.createElement('small')
   note.id='gs-insights-notice'
   note.setAttribute('translate','no')
   note.style.cssText='display:block;margin-top:.65em;max-width:min(86vw,56em);font:500 clamp(12px,2.1vh,16px)/1.45 var(--sans);color:#ead5aa;text-align:center;text-wrap:balance;pointer-events:none'
   note.append(en?'Giang Sơn automatically sends pseudonymous gameplay and performance stats to improve balance.':'Giang Sơn tự động gửi thống kê chơi và hiệu năng theo mã ẩn danh để cân bằng game.',
     document.createElement('br'),
     en?'Data is kept for up to 90 days. Turn this off in Manor → Settings.':'Dữ liệu được lưu tối đa 90 ngày. Bạn có thể tắt trong Phủ → Cài đặt.')
   boot.append(note)
   localStorage.setItem('gs.insights.notice','1')
 }
 function init(){
   if(!enabled())return
   if(!document.hidden)notice()
   else document.addEventListener('visibilitychange',safe(notice),{once:true})
   person=localStorage.getItem('gs.insights.id')||uid()
   localStorage.setItem('gs.insights.id',person)
   seenSteps.clear()
   emit('open',{entry:location.search.includes('opening=1')?'menu':'direct',existing:!!localStorage.getItem('bq_save_60_v1')})
   send(true)
 }
 // Intro v1. Only fixed codes and round numbers, never form values or replay data.
 const seenSteps=new Set(),menus=new WeakSet()
 let introSeq=0
 const checkpoint=safe((step,g,repeat=false)=>{
   if(!person||!enabled()||previewHud)return
   const key=step+':'+introSeq
   if(!repeat&&seenSteps.has(key))return
   seenSteps.add(key)
   emit('onboard',{step},g)
 })
 const practice=safe((step,g=game,repeat=false)=>{
   if(g?.onboarding?.stage!=='preseason'||lab?.input)return
   checkpoint('p'+(g.onboarding.preseason.index+1)+'_'+step,g,repeat)
 })
 const menu=safe(frame=>{
   const doc=frame.contentDocument,video=doc.getElementById('intro-film')
   if(!video||menus.has(doc))return
   menus.add(doc)
   for(const event of ['pointerdown','keydown'])doc.addEventListener(event,start,true)
   let journey=false
   doc.addEventListener('click',safe(e=>{
     const id=e.target.closest('button')?.id
     if(id==='replay'){journey=false;return}
     if(id==='begin'||id==='new-journey'){
       start()
       journey=id==='new-journey'||frame.contentWindow.GSOpening?.getState().saveKind!=='valid'
       checkpoint(journey?'begin':'continue')
     }
     if(journey&&['skip','confirm-skip'].includes(id))checkpoint('film_skip')
   }),true)
   for(const [event,code] of [['playing','film_play'],['ended','film_end'],['error','film_error']]){
     video.addEventListener(event,()=>{if(journey)checkpoint(code)})
   }
   video.addEventListener('timeupdate',safe(()=>{
     if(journey&&video.duration>0)for(const n of [25,50,75])if(video.currentTime/video.duration>=n/100)checkpoint('film_'+n)
   }))
 })
 const screen=safe(()=>{
   if(document.querySelector('.v6Boot')||!person||!enabled())return
   if(!ready){ready=true;emit('ready',{ms:Math.round(performance.now())})}
   const frame=document.getElementById('campaign-opening')
   if(frame){menu(frame);if(!frame.inert)checkpoint('menu');return}
   if(document.getElementById('clubName')){checkpoint('form');return}
   if(!game||modal.open||waiting)return
   if(game.onboarding?.stage==='preseason'&&document.querySelector('.practice')){
     practice('setup')
     if(drill&&!drill.pending&&drill.ids.length===drill.n&&!drillErrors().length)practice('valid')
   }else if(chestKind==='found'&&document.querySelector('.chestStage'))checkpoint('chest',game)
 })
 const introCommit=safe((prev,next,a)=>{
   if(prev.onboarding?.stage==='preseason'){
     if(a.type==='preseason-skip')practice('skip',prev)
     if(a.type==='result'){
       const result=next.onboarding.preseason.results.at(-1)
       if(result?.gameId===a.result?.gameId){
         practice(result.outcome,prev,true)
         introSeq++
       }
     }
   }
   if(a.type==='open-chest')checkpoint('claimed',next)
 })
 const watchIntro=safe(()=>{
   const boot=document.querySelector('.v6Boot')
   if(boot){
     const observer=new MutationObserver(()=>{
       if(!boot.isConnected){observer.disconnect();loadFailure.disconnect();screen()}
     })
     observer.observe(boot.parentNode,{childList:true})
     const loadFailure=new MutationObserver(safe(()=>{
       const retry=boot.querySelector('.line button.red')
       if(retry){
         checkpoint('load_error')
         retry.addEventListener('click',()=>checkpoint('load_retry'),{once:true})
       }
     }))
     loadFailure.observe(boot,{childList:true})
   }else screen()
   document.getElementById('popup')?.addEventListener('close',screen)
   document.addEventListener('input',e=>{if(e.target.id==='clubName')checkpoint('rename')},true)
   document.addEventListener('click',safe(e=>{
     const button=e.target.closest('button')
     if(!button||!document.getElementById('clubName'))return
     if(button.closest('.foundMarks'))checkpoint('crest')
     if(button.closest('.foundSets'))checkpoint(button.getAttribute('aria-disabled')==='true'?'locked':'starter')
     if(button.getAttribute('onclick')==='randomClub()')checkpoint('rename')
   }),true)
 })
 const errors=new Set()
 function problem(kind){
   if(!errors.has(kind)){errors.add(kind);emit('error',{kind})}
 }
 const tick=safe(()=>{
   const now=performance.now()
   if(!document.hidden&&ready&&(now-touch<60000||fight)&&started&&enabled())active+=Math.min(now-last,2000)
   last=now
   if(!ready&&document.readyState!=='loading'&&enabled())screen()
 })
 function pulse(){
   tick()
   if(active>=1000){emit('active',{ms:Math.floor(active)});active=0}
   send(true)
 }
 const start=safe(()=>{
   touch=performance.now()
   if(!started&&enabled()){started=true;emit('play',{},window.GSVanDu?.state)}
 })
 let fight=null,endStats=null
 function mode(g,p){return p.boss?'van-du':g.chieuHien?.pending?'chieu-hien':g.onboarding?.stage==='preseason'?'practice':g.series?.kind||'other'}
 const frame=safe(e=>{
   if(e.origin!==location.origin||!arenaFrame||e.source!==arenaFrame.contentWindow||!waiting||lab?.input)return
   const m=e.data,p=arenaInput()
   if(m?.type==='BQ60_ERROR'){problem('combat');fight=null;return}
   if(!p)return
   if(m?.type==='BQ60_STARTED'&&m.token===p.token&&m.gameId===p.id){
     start()
     practice('started',game,true)
     fight={id:uid(),mode:mode(game,p),start:performance.now(),fast:fastMode,frames:0,slow:0,sum:0}
     endStats=null
     emit('battle_start',{match:fight.id,mode:fight.mode,fast:fastMode},game)
     let lastTime
     const sample=t=>{
       if(!fight)return
       if(lastTime&&!document.hidden&&t-lastTime<1500){
         const dt=t-lastTime;fight.frames++;fight.sum+=dt;if(dt>34)fight.slow+=dt
       }
       lastTime=t
       if(waiting)requestAnimationFrame(sample)
     }
     if(!fastMode)requestAnimationFrame(sample)
   }
   if(m?.type==='BQ60_RESULT'&&m.result?.token===p.token&&m.result.gameId===p.id){
     const units=e.source.BQ60Bridge.initial
     endStats=units.map(({id,side,u})=>({id,side,casts:u.tp?.casts,hits:u.tp?.hits,proc:u.insightCounts}))
     if(fight){fight.fast=fastMode||fight.fast;fight.speed=e.source.BQ60Bridge.view.speed;fight.skipped=e.source.BQ60Bridge.skipped}
   }
 })
 const card=o=>o.id||('stat_'+o.stat+'_'+(o.tier??o.rarity??1))
 const chosen=f=>Object.values(f?.choices||{}).filter(c=>c.selected!=null&&c.options[c.selected]).map(c=>card(c.options[c.selected]))
 function battle(g,r){
   const p=Q.VD.pending(g)?.battle||g.chieuHien?.pending||g.series?.pending
   if(!p||p.id!==r.gameId||p.token!==r.token)return
   const m=fight;fight=null
   safe(()=>{
     const bridge=arenaFrame.contentWindow.BQ60Bridge
     if(bridge.startedToken!==p.token)return
     endStats=bridge.initial.map(({id,side,u})=>({id,side,casts:u.tp?.casts,hits:u.tp?.hits,proc:u.insightCounts}))
     if(m){m.speed=bridge.view.speed;m.skipped=bridge.skipped}
   })()
   const units=r.units.map(u=>{
     const f=p.teams[u.side].find(x=>x.fighterId===u.fighterId)
     const a=(u.side?g.series?.opponent:g.roster)?.find(x=>x.id===u.fighterId)
     const extra=endStats?.find(x=>x.id===u.fighterId&&x.side===u.side)
     const obs=r.obs?.units?.[u.fighterId]
     return {side:u.side,key:f.unitTypeId,lv:f.level,row:f.row,col:f.col,form:a?.form,grade:a&&Q.potential(a),role:f.tactics?.behavior,
       cards:Object.keys(f.skillUpgrades||{}).filter(k=>f.skillUpgrades[k]>0),ranks:Object.values(f.skillUpgrades||{}).filter(x=>x>0),
       stats:chosen(a).filter(k=>k.startsWith('stat_')),talents:[a?.talent,a?.talent2].filter(x=>typeof x==='string'),
       hp:Math.round(u.hp),max:Math.round(u.maxHp),dead:!!u.fell,life:obs?.fell??r.elapsed,dmg:Math.round(u.damage),taken:Math.round(u.taken),heal:Math.round(u.healing),kills:u.kills,assists:u.assists,mvp:r.mvpFighterId===u.fighterId,casts:extra?.casts,hits:extra?.hits,proc:extra?.proc}
   })
   const power=safe(()=>GSApprovedHome.battlePower(Q,p.teams))()
   emit('battle',{match:m?.id||uid(),mode:mode(g,p),index:p.gameIndex||0,outcome:r.outcome,elapsed:r.elapsed,units,power,plan:p.teamTactics?.[0]?.preset,ai:p.teamTactics?.[1]?.preset,enemy:p.boss||g.series?.opponentClubId,fast:m?.fast,
     speed:m?.speed,skipped:m?.skipped,...(m?.sum>0&&!m.fast?{fps:Math.round(1000*m.frames/m.sum),slow:Math.round(100*m.slow/m.sum)}:{})},g)
   endStats=null
 }
 let offered
 const offer=safe((g,f,c)=>{
   const options=c.options.map(card),signature=[run,f.id,c.level,!!c.rerolled,...options].join('|')
   if(offered?.signature===signature)return
   const id=uid()
   offered={signature,id,time:performance.now()}
   emit('offer',{offer:id,key:f.key,lv:c.level,kind:c.kind,options,reroll:!!c.rerolled,prior:chosen(f)},g)
 })
 function money(prev,next,a){
   const line=next.lastWeek?.week===prev.week&&next.lastWeek?.season===prev.season&&a.type==='week'?next.lastWeek:next.ledger
   const entries=(line?.entries||[]).slice(prev.ledger?.entries?.length||0)
   let balance=prev.silver
   for(const e of entries){
     if(!e.value)continue
     const reason=/thưởng cuộc đấu/i.test(e.label)?'match':/^Vé sân/.test(e.label)?'ticket':/^Nhiệm vụ/.test(e.label)?'quest':/^Phát sóng/.test(e.label)?'broadcast':/^Lương/.test(e.label)?'wage':/^Thưởng cuối mùa/.test(e.label)?'season':/^Hoàn bạc/.test(e.label)?'refund':a.type
     balance+=e.value
     emit('cash',{reason,change:e.value,after:balance},prev)
   }
   if(balance!==next.silver)emit('cash',{reason:a.type,change:next.silver-balance,after:next.silver},prev)
 }
 function snapshot(g,next){
   const roster=next.roster,line=Q.lineup(g).map(f=>f.id)
   const people=roster.map(f=>({key:f.key,lv:Q.level(f),main:line.includes(f.id),form:f.form,injured:f.injury>0,cards:chosen(f).length}))
   emit('week',{silver:next.silver,people,buildings:next.facilities,seasonEnd:next.phase!=='season',nextTier:next.summary?.nextTier,power:safe(()=>measuredPower(line.map(id=>me(indexOfF(id)))).value)()},g)
 }
 const commit=safe((prev,next,a)=>{
   if(next.revision<=prev.revision)return
   start()
   introCommit(prev,next,a)
   if(a.result?.gameId)safe(battle)(prev,a.result)
   if(next.series?.settled&&(!prev.series?.settled||next.series.id!==prev.series.id)){
     const z=next.series
     emit('series',{mode:prev.onboarding?.stage==='preseason'?'practice':z.kind,score:z.decision?.wins,outcome:z.decision?.winner===0?'win':z.decision?.winner===1?'lose':'draw',forfeit:a.type==='forfeit'},prev)
   }
   safe(money)(prev,next,a)
   if(a.type==='week')safe(snapshot)(prev,next)
   if(a.type==='start-season')emit('season',{from:prev.tier,to:next.tier},next)
   if(a.type==='choice'||a.type==='reroll'){
     const f=prev.roster.find(f=>f.id===a.fid),c=f.choices[a.level]
     offer(prev,f,c)
     emit(a.type,{offer:offered?.id,key:f.key,lv:c.level,pick:a.type==='choice'?card(c.options[a.index]):undefined,ms:offered?Math.round(performance.now()-offered.time):undefined},prev)
     offered=null
   }
   const before=prev.onboarding,now=next.onboarding
   if(before?.stage!==now?.stage||before?.step!==now?.step||before?.enabled!==now?.enabled)emit('guide',{stage:now?.stage,step:now?.step,enabled:!!now?.enabled},next)
   for(let i=prev.quest?.step||0;i<next.quest?.step;i++)emit('quest',{step:i+1},next)
   if(prev.roster.length<5&&next.roster.length>=5)emit('five',{},next)
   let xp=0
   for(const f of next.roster){
     const old=prev.roster.find(x=>x.id===f.id)
     if(!old)emit('recruit',{key:f.key,source:a.type},next)
     else if(f.xp>old.xp)xp+=f.xp-old.xp
   }
   if(xp>0)emit('xp',{source:a.type,value:Math.round(xp)},prev)
   for(const f of prev.roster)if(!next.roster.some(x=>x.id===f.id))emit('leave',{key:f.key,source:a.type},prev)
   if(!a.result&&!['quest-check','place','next-game','week','series','choice','reroll'].includes(a.type))emit('action',{type:a.type,op:a.op},next)
 })
 // One baseline per restored campaign. Never replay an action or copy the save.
 const pendingResumes=new Set()
 async function resume(g,online,runKey){
   if(!enabled()||!person||!g||!runKey||runKey!==run||g!==game||previewHud)return
   const owner=person,meta=context(g),source=online?'online':'local'
   // Online runKey is the existing random account handle. Only a domain-specific digest leaves the browser.
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('gs-resume-v1/'+source+'/'+(online?runKey:meta.save)))
   const hex=Array.from(new Uint8Array(bytes).slice(0,16),x=>x.toString(16).padStart(2,'0')).join('')
   const id=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
   const mark='gs.insights.resumed.'+id
   if(!enabled()||owner!==person||localStorage.getItem(mark)||pendingResumes.has(id)||game!==g||runKey!==run)return
   if(keys().some(k=>k.endsWith('.'+id)))return
   pendingResumes.add(id)
   try{
     const own=Q.lineup(g),cells=Q.lineCells(g,own)
     const people=g.roster.map(f=>{
       const pos=own.findIndex(t=>t.id===f.id)
       const skills=Object.entries(f.upgrades||{}).filter(([k,n])=>n>0&&/^[a-z0-9_-]+$/i.test(k))
       const talents=[f.talent,f.talent2].filter(t=>typeof t==='string'&&Object.hasOwn(Q.D.talents,t))
       return {key:f.key,lv:Q.level(f),cell:pos<0?-1:cells[pos][0]*3+cells[pos][1],
         talents,cards:skills.map(x=>x[0]),ranks:skills.map(x=>x[1]),
         stats:(f.statCards||[]).map(card)}
     })
     const buildings=Object.fromEntries(['dt','tb','ldt','kb','tt','cho','vd','yt'].map(k=>[k,g.facilities?.[k]]).filter(([,v])=>Number.isInteger(v)))
     const power=own.length?safe(()=>measuredPower(own.map(f=>me(indexOfF(f.id)))).value)():undefined
     const {wins,draws,losses,points}=g.league||{}
     const data={source,people,buildings,power,silver:g.silver,wins,draws,losses,points,
       plan:g.tactics?.plan,quest:g.quest?.step,chest:!!g.quest?.chest,phase:g.phase}
     emit('resume',data,g,id)
     send(true)
   }finally{pendingResumes.delete(id)}
 }
 let marketId
 window.GSInsights={checkpoint,practice,menu,screen,resume:(...args)=>{resume(...args).catch(()=>{})},collect:safe(enabled),setting:safe(setting),toggle:safe(toggle),offer,commit,problem,
   market:safe((g,list)=>{const id=[run,g.season,g.week,...list.map(p=>p.quote?.offerId||p.key)].join('|');if(id!==marketId){marketId=id;emit('market',{keys:list.map(p=>p.key)},g)}}),
   found:safe(g=>{start();introSeq++;checkpoint('created',g);if(!g.onboarding?.enabled)checkpoint('disabled',g);emit('found',{tutorial:!!g.onboarding?.enabled,size:g.roster.length},g)}),
   blocked:safe((g,a,msg)=>{if(/lưu|quota|storage/i.test(msg))problem('save');emit('blocked',{type:a.type,reason:/bạc|ngân khố|lương/i.test(msg)?'silver':'rule'},g)})}
 safe(init)()
 watchIntro()
 // Direct entry may have restored a save before this deferred script ran.
 safe(()=>{if(resumeCandidate&&game&&!plan&&!document.getElementById('campaign-opening')){
   resumeCandidate=false;window.GSInsights.resume(game,GSCloud.active,run)
 }})()
 addEventListener('message',frame,true)
 addEventListener('error',e=>problem(e.target===window?'script':'asset'),true)
 addEventListener('unhandledrejection',()=>problem('promise'))
 for(const k of ['pointerdown','keydown'])addEventListener(k,start,true)
 addEventListener('online',()=>send(true))
 addEventListener('storage',safe(e=>{if(e.key===pref){person=null;started=false;active=0;fight=null;offered=null;if(enabled())init()}}))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pulse()})
 addEventListener('pagehide',pulse)
 setInterval(tick,500);setInterval(()=>send(false),3000);setInterval(pulse,60000)
})()
