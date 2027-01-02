'use strict';
// The same compiled60 combat, embedded in management. Only individual snapshots/temporary effects are applied.
(()=>{
 let input=null,ready=false,startedToken=null,reported=false,loading=false,paused=false,fast=false,acc=0,simulationState=1,initial=[];const engineTick=dt=>{if(window.BQKhe?.active())BQKhe.step(tickBase,dt);else tickBase(dt);if(input)rescue();checkWild()},tickBase=tick,engineBuild=build,nativeRandom=Math.random;
 const random=()=>{let x=simulationState>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;simulationState=x>>>0||1;return simulationState/4294967296},send=m=>parent.postMessage(m,(location.origin==='null'?'*':location.origin));
 const style=document.createElement('style');style.textContent='#bq-edit-formation,#bq-preview-settings,#bq-stat-controls,dialog{display:none!important}';document.head.append(style);
 const runSeeded=fn=>{const old=Math.random;Math.random=random;try{return fn()}finally{Math.random=old}};
 function damageFactor(src,t){let v=1;const e=src?.managerEdict,def=input?.edictDefinition||{};if(e==='danh-nhanh-thang-gon')v*=G.clock<def.switchSeconds?1+def.earlyDamageRate:1-def.lateDamagePenalty;if(e==='dut-diem-ke-yeu')v*=t.hp/t.max<def.targetHpThreshold?1+def.lowHpDamageRate:1-def.highHpDamagePenalty;if(t?.managerEdict==='giu-tran-chac-quan')v*=1-def.damageReduction;return v}
 // Thiên phú 120. State belongs to one combat unit and resets with each payload.
 const tile=200, live=u=>u?.tp&&u.st!=='dead'&&u.hp>0
 function bonus(u,k,a,b,c){
  switch(u?.managerFx?.['tp'+k]){case 1:return a;case 2:return b;case 3:return c;default:return 0}
 }
 const friends=(u,range=Infinity)=>G.units.filter(v=>v!==u&&live(v)&&v.side===u.side&&dist(u,v)<=range*tile)
 // Keep G.units order for ties. Only select an ally when the transfer is due.
 function transferRage(u,share){
  let target=null
  for(const v of G.units)if(v!==u&&live(v)&&v.side===u.side&&(!target||v.rage<target.rage))target=v
  if(!target)return
  const n=share?Math.min(u.rage,100-target.rage,bonus(u,99,6,10,16)):bonus(u,60,6,10,16)
  ragePlus(target,n)
  if(share)ragePlus(u,-n)
 }
 function nearbyEnemies(u,limit){
  let count=0
  for(const v of G.units)if(v.side!==u.side&&live(v)&&dist(u,v)<=tile&&++count===limit)break
  return count
 }
 function teamSpeed(u){
  let count=0,global=0,near=0
  for(const v of G.units){
   if(v===u||v.side!==u.side||!live(v))continue
   count++
   if(v.managerFx.tp100)global=Math.max(global,bonus(v,100,.05,.09,.14))
   if(v.managerFx.tp62&&dist(u,v)<=tile*2)near=Math.max(near,bonus(v,62,.06,.1,.15))
  }
  return count>=2?Math.max(global,near):global
 }
 let dangerPending=false
 const dangerQueue=[]
 const byHealth=(a,b)=>a.hp/a.max-b.hp/b.max
 const ragePlus=(u,n)=>{u.rage=Math.min(100,Math.max(0,u.rage+n))}
 const clearCC=u=>{u.stun=0;if(u.sx){delete u.sx.stun;delete u.sx.silence}}
 function talentHeal(src,u,n,label){
  if(!live(u))return
  const amount=Math.min(n,u.max-u.hp)
  if(amount<=0)return
  u.hp+=amount;src.managerHealing+=amount
  if(!fast&&!skipping){const c=chest(u);num(c.x,c.y-75,label+' +'+Math.round(amount),{owner:u,col:0x82efab,size:24})}
 }
 function shieldFor(u,rate,seconds){
  u.tp.shields.push({hp:u.max*rate,end:G.clock+seconds})
 }
 function setupTalents(){
  // Aggregate existing traces in memory without changing simulation, results or replay.
  try{
   if(parent.GSInsights?.collect()&&!G.upgradeEvents){
    const owners=new Map(initial.map(({u,id})=>[id,u]))
    G.upgradeEvents={length:0,push(e){
     try{
      this.length++
      const u=owners.get(e.owner)
      if(!u||!e.card)return
      const all=u.insightCounts??=Object.create(null)
      const c=all[e.card]??={effects:0,blocked:0,damage:0,heal:0,shield:0,cc:0}
      if(e.type==='blockedHit'||e.type==='immune'){c.blocked++;return}
      if(e.type==='absorb'){c.shield+=Math.round(e.amount);return}
      if(e.type!=='projectile')c.effects++
      if(e.type==='hit')c.damage+=Math.round(e.hpDamage||0)
      if(e.type==='heal')c.heal+=Math.round(e.amount||0)
      if(e.type==='root'||e.type==='slow')c.cc+=Math.round(1000*(e.seconds||0))
     }catch{}
    }}
   }
  }catch{}

  dangerPending=false;dangerQueue.length=0
  // Thiên phú cố định trong một ván. Số đồng minh sống và khoảng cách vẫn xét mỗi nhịp.
  const speedAura=[false,false]
  for(const {u} of initial)if(u.managerFx.tp62||u.managerFx.tp100)speedAura[u.side]=true
  for(const {u} of initial){
   u.tp={hits:0,casts:0,chain:0,fallen:0,still:0,x:u.x,y:u.y,shields:[],regen:20,supply:8,share:6,ready:0,basePower:u.d.skillBonus}
   u.tp.speedAura=speedAura[u.side]
   u.d.range+=(u.managerFx.rng||0)*tile
   if(u.managerFx.tp88)ragePlus(u,-bonus(u,88,10,15,20))
  }
  for(const {u} of initial){
   if([u,...friends(u)].some(v=>v.managerFx.tp111))ragePlus(u,15)
   if(u.managerFx.tp46){const t=friends(u).sort((a,b)=>a.max-b.max)[0];if(t)t.managerShield+=u.max*bonus(u,46,.06,.1,.15)}
  }
 }
 const rawAdd=addSt
 addSt=function(u,k,d,data){
  if(input&&u?.tp&&(k==='stun'||k==='silence'))d*=1-bonus(u,35,.12,.22,.35)
  return rawAdd(u,k,d,data)
 }
 const rawUlt=tryUlt
 tryUlt=function(u){
  if(!input||!u.tp)return rawUlt(u)
  if(G.clock<bonus(u,98,3,5,7))return false
  const ok=rawUlt(u)
  if(ok){
   const m=u.tp,f=u.managerFx;m.casts++
   if(m.casts<=3)ragePlus(u,bonus(u,55,8,14,20))
   if(f.tp97)u.hp=Math.max(1,u.hp*(1-bonus(u,97,.04,.07,.1)))
   if(f.tp111&&m.casts===1)for(const v of friends(u))ragePlus(v,20)
   if(f.tp61)friends(u).filter(v=>v.stun>0).sort((a,b)=>a.hp/a.max-b.hp/b.max).slice(0,f.tp61).forEach(clearCC)
   u.d.skillBonus=m.basePower+Math.min(3,m.casts-1)*bonus(u,58,.05,.09,.14)
  }
  return ok
 }
 function talentStep(u,dt){
  if(!live(u))return
  const m=u.tp,f=u.managerFx,t=G.clock
  if(m.shields.length){
   let keep=0
   for(const shield of m.shields)if(shield.hp>0&&shield.end>t)m.shields[keep++]=shield
   m.shields.length=keep
  }
  if(f.tp65){
   if(Math.hypot(u.x-m.x,u.y-m.y)>1){m.still=0;m.x=u.x;m.y=u.y}else m.still+=dt
  }
  if(f.tp37&&t>=m.regen+1&&m.regen<28){m.regen++;talentHeal(u,u,u.max*bonus(u,37,.01,.016,.024),'Bền Chí')}
  if(f.tp88&&t>5)ragePlus(u,dt*bonus(u,88,1,1.6,2.4))
  if(f.tp60&&t>=m.supply){m.supply+=8;transferRage(u,false)}
  if(f.tp99&&t>=m.share){m.share+=6;transferRage(u,true)}
  if(f.tp50&&!m.charged&&nearbyEnemies(u,1)){m.charged=true;shieldFor(u,bonus(u,50,.08,.14,.2),5)}
  let as=1
  if(f.tp33&&u.hp<u.max*.35)as+=bonus(u,33,.15,.25,.4)
  if(f.tp52)as+=m.chain*bonus(u,52,.03,.05,.08)
  if(f.tp86)as+=t<8?-bonus(u,86,.1,.16,.24):bonus(u,86,.09,.15,.22)
  if(m.speedAura)as+=teamSpeed(u)
  if(m.chillEnd>t)as-=m.chill
  if(f.tp110)as+=Math.min(5,Math.floor(t/5))*.05
  if(as!==1){as=Math.max(.2,as);u.d.cd/=as;u.d.as*=as}
  if(f.tp91||f.tp102||m.slowEnd>t)u.d.spd*=1-bonus(u,91,.1,.18,.25)-bonus(u,102,.15,.3,.45)-(m.slowEnd>t?m.slow:0)
  if(f.tp48&&u.tgt?.hp<u.tgt?.max*.4)u.d.spd*=1+bonus(u,48,.2,.35,.5)
  if(m.lock>t)u.cd=Math.max(u.cd,m.lock-t)
 }
 function talentFactor(u,v,o){
  if(!v?.tp)return 1
  const t=G.clock,h=v.hp/v.max,normal=!o.ult&&!o.dot
  let x=1+(v.managerFx.tp87&&h<.3?bonus(v,87,.05,.08,.12):0)+bonus(v,92,.05,.09,.14)
  if(t<6)x*=1-bonus(v,36,.1,.18,.28)
  if(normal){
   x*=1-bonus(v,91,.07,.12,.18)
   if(v.managerShield>0||v.shield>0||v.tp.shields.some(s=>s.hp>0))x*=1-bonus(v,43,.12,.2,.3)
  }
  let protection=0
  for(const a of G.units)if(a!==v&&a.side===v.side&&a.managerFx?.tp92&&live(a)&&dist(v,a)<=tile)protection=Math.max(protection,bonus(a,92,.06,.1,.15))
  x*=1-protection
  if(!u?.tp)return x
  const f=u.managerFx,m=u.tp
  if(f.tp31){
   let alone=true
   for(const a of G.units)if(a!==u&&a.side===u.side&&live(a)&&dist(u,a)<=2*tile){alone=false;break}
   if(alone)x*=1+bonus(u,31,.08,.14,.22)
  }
  if(v.max>=u.max*1.25)x*=1+bonus(u,34,.12,.2,.32)
  if(h<.4)x*=1+bonus(u,48,.06,.1,.16)
  if(u.hp>u.max*.7)x*=1+bonus(u,87,.12,.2,.3)
  x*=1+(h<.35?bonus(u,94,.18,.3,.45):-bonus(u,94,.06,.1,.15))
  x*=1+Math.min(m.fallen,3)*bonus(u,32,.04,.07,.1)+(t<8?bonus(u,85,.15,.25,.4):-bonus(u,85,.05,.08,.12))+(m.still>=3?bonus(u,65,.1,.18,.28):0)+(f.tp110?Math.min(5,Math.floor(t/5))*.05:0)
  if(o.ult){
   x*=1+bonus(u,97,.18,.3,.45)+(m.casts===1?bonus(u,56,.12,.22,.35)+bonus(u,98,.25,.45,.7):0)
   if(f.tp57){v.tp.chillEnd=t+3;v.tp.chill=bonus(u,57,.1,.18,.26)}
  }
  if(normal){
   m.hits++;m.chain=m.target===v?Math.min(4,m.chain+1):1;m.target=v
   if(dist(u,v)>=tile*4)x*=1+bonus(u,51,.1,.18,.28)
   if(BQStats.data.units[v.key]?.roleId==='tank')x*=1+bonus(u,63,.14,.24,.36)
   if(f.tp101&&m.hits%3===0){x*=1+bonus(u,101,.6,1.05,1.65);m.lock=t+bonus(u,101,.5,.8,1.1)}
  }
  return x
 }
 function afterBasic(u,v,amount){
  if(!u?.tp||!v?.tp)return
  const f=u.managerFx,m=u.tp,t=G.clock
  if(live(v)){
   if(f.tp44){v.tp.slowEnd=t+2;v.tp.slow=bonus(u,44,.15,.25,.35)}
   if(f.tp47){v.tp.breakEnd=t+4;v.tp.breakArmor=bonus(u,47,3,6,10)}
   if(f.tp64&&m.hits%4===0)addSt(v,'stun',bonus(u,64,.4,.7,1),{src:u})
  }
  if(!(amount>0))return
  function extra(target,k){
   if(!live(target))return
   const before=target.hp;oldDot(target,amount*k,u)
   const n=Math.max(0,before-Math.max(0,target.hp))
   contribution(u,target,n);u.managerDamage+=n;afterDamage(target,before)
  }
  if(f.tp49&&m.hits%4===0)extra(v,bonus(u,49,.3,.5,.8))
  if(m.hits%3===0&&(f.tp54||f.tp66)){
   const others=friends(v,f.tp54?2:1).sort((a,b)=>dist(a,v)-dist(b,v))
   for(const a of others.slice(0,f.tp54?1:3))extra(a,bonus(u,54,.25,.4,.65)||bonus(u,66,.15,.25,.4))
  }
 }
 function afterDamage(u,before){
  if(!live(u)||u.tp.immune>G.clock)return
  if(u.managerFx.tp112&&!u.tp.saved&&u.hp<u.max*.4){
   u.tp.saved=true;for(const a of [u,...friends(u)]){clearCC(a);shieldFor(a,.18,6)}
  }
  if(before>=u.max*.3&&u.hp<u.max*.3){u.tp.danger=true;dangerPending=true}
 }
 function rescue(){
  if(!dangerPending)return
  dangerPending=false
  for(const u of G.units)if(u.tp?.danger)dangerQueue.push(u)
  if(dangerQueue.length>1)dangerQueue.sort(byHealth)
  for(const u of dangerQueue){
   u.tp.danger=false
   if(!live(u)||u.hp>=u.max*.3)continue
   for(const a of G.units)if(a!==u&&a.side===u.side&&live(a)&&a.managerFx.tp59&&!a.tp.rescued){
    a.tp.rescued=true;talentHeal(a,u,u.max*bonus(a,59,.1,.17,.25),'Cứu Nguy');break
   }
  }
  dangerQueue.length=0
 }
 const oldAbsorb=BQArcher.absorb;BQArcher.absorb=function(t,a){a=oldAbsorb(t,a);
 if(input&&t.tp){
  if(t.tp.immune>G.clock)return 0
  for(const s of t.tp.shields)if(s.end>G.clock){const n=Math.min(a,s.hp);a-=n;s.hp-=n}
  const k=t.tp.pierce||0
  if(k&&t.managerShield>0){const spent=Math.min(a*(1+k),t.managerShield);t.managerShield-=spent;a=Math.max(0,a-spent/(1+k))}
 }
 const take=Math.min(a,t.managerShield||0);t.managerShield=(t.managerShield||0)-take;return a-take};
 // Record only a completed death of a fighter in the official snapshot.
 // Quan sát cho Quân Sư (FTUE v3): chỉ ghi thời điểm mô phỏng. Không gọi random, không đổi trạng thái trận; kết quả cũ thiếu obs vẫn hợp lệ.
 let obs=null;const obsT=()=>Math.round(G.clock*100)/100;
 function obsHit(src,t,n){const a=src?.managerObs,b=t?.managerObs;if(!obs||!a||!b||!(n>0)||src.side===t.side)return;const now=obsT();if(!a.hit)a.hit=[now,b.id];if(!a.hurt)a.n++;if(!b.hurt)b.hurt=[now,a.id,a.near?1:0];if(!obs.joint[src.side])for(const [other,at] of b.by)if(other!==a.id&&now-at<=3){obs.joint[src.side]=[now,b.id,other,a.id];break}b.by.set(a.id,now)}
 function obsOut(){if(!obs)return undefined;const units={};for(const {u} of initial){const m=u.managerObs;if(m)units[m.id]={fell:m.fell,hit:m.hit,hurt:m.hurt,n:m.n}}return{v:1,units,joint:obs.joint,heal:obs.heal}}
 const originalKill=kill;
 kill=function(t,src,dir){
  const eligible=input&&t&&t.st!=='dead'&&!t.ghost&&!t.summon&&initial.some(x=>x.u===t);
  if(eligible&&t.managerFx?.tp109&&t.tp&&!t.tp.reborn){
   t.tp.reborn=true;t.tp.immune=G.clock+1.5;t.hp=1
   talentHeal(t,t,t.max*.35,'Phượng Hoàng');return
  }
  const result=originalKill(t,src,dir);
  if(eligible&&t.st==='dead'&&!t.managerFell){
   for(const v of friends(t))v.tp.fallen++
   if(live(src)&&src.side!==t.side&&src.managerFx.tp38&&G.clock>=src.tp.ready){
    ragePlus(src,bonus(src,38,8,14,22));src.tp.ready=G.clock+5
   }
  }if(eligible&&t.st==='dead'&&t.managerObs&&t.managerObs.fell==null)t.managerObs.fell=obsT();
  if(eligible&&t.st==='dead'&&!t.managerFell&&src&&src.side!==t.side&&initial.some(x=>x.u===src)){
   t.managerFell=true;src.managerKills++;
   for(const a of t.managerHits)if(a!==src&&a.side!==t.side)a.managerAssists++;
  }
  return result;
 };
 const originalHeal=heal;
 heal=function(t,amount){
  const before=t.hp,src=window.BQUpgrades?.context?.owner;
  const result=originalHeal(t,amount);
  if(input&&src&&src.side===t.side&&src!==t&&initial.some(x=>x.u===src)){src.managerHealing+=Math.max(0,t.hp-before);if(obs&&t.hp>before&&!obs.heal[src.side]&&src.managerObs&&t.managerObs)obs.heal[src.side]=[obsT(),src.managerObs.id,t.managerObs.id]}
  return result;
 };
 function contribution(src,t,n){
  if(!t?.managerHits||!src||src.side===t.side||n<=0)return;
  t.managerTaken+=n;t.managerHits.add(src);
 }
 // Chí mạng: số sát thương to hơn ×1,5 và màu cam đỏ. Không gọi random nên không lệch seed.
 let critHit=false;if(typeof num==='function'){const baseNum=num;num=function(x,y,txt,o={}){const out=baseNum(x,y,txt,o);if(critHit&&typeof txt==='number'){critHit=false;try{const tg=window.NUMC?.t,kids=L.txt.children;for(let i=kids.length-1;i>=0;i--){const k=kids[i];if(k.style&&(tg?k.numberOwner===tg:i===kids.length-1)){if(!k.managerCrit){k.managerCrit=true;k.style.fontSize=Math.round(k.style.fontSize*1.5)}k.style.fill=0xff5a1f;break}}}catch(e){}}return out}}
 const oldHurt=hurt;hurt=function(src,t,a,o={}){if(!input)return oldHurt(src,t,a,o);if(t?.st==='dead')return;const fx=src?.managerFx||{},tx=t?.managerFx||{};if(!o.ult&&tx.dodge&&random()<Math.min(.6,tx.dodge))return;let amount=a*damageFactor(src,t)*talentFactor(src,t,o),crit=false;if(src&&!o.ult){if(fx.crit&&random()<fx.crit){amount*=1.6+(fx.critDmg||0)+bonus(src,93,.25,.45,.7);crit=true}if(src.managerCharge){amount*=1+src.managerCharge;src.managerCharge=0}if(fx.lowDmg&&src.hp<src.max*.5)amount*=1+fx.lowDmg;if(fx.rage)amount*=1+fx.rage*(1-src.hp/src.max)}const before=t.hp;critHit=crit;
 const armor=t.d.armorPoints
 if(t.tp){
  t.tp.pierce=o.ult?0:bonus(src,53,.3,.55,.9)
  t.d.armorPoints=Math.max(0,armor+(tx.tp45?nearbyEnemies(t,3)*bonus(t,45,2,4,6):0)-bonus(t,93,3,6,9)-(t.tp.breakEnd>G.clock?t.tp.breakArmor:0)-(o.ult?0:bonus(src,96,5,10,16)))
 }
 try{oldHurt(src,t,amount,o)}finally{critHit=false;if(t.tp){t.d.armorPoints=armor;t.tp.pierce=0}}
 afterDamage(t,before);const actual=Math.max(0,before-Math.max(0,t.hp));contribution(src,t,actual);obsHit(src,t,actual);if(src){src.managerDamage=(src.managerDamage||0)+actual;if(fx.ls&&src.st!=='dead')talentHeal(src,src,actual*fx.ls,fx.ls&&src.managerFx.tp77?"Khát Huyết":"Hút máu");if(!o.ult&&fx.burn&&t.st!=='dead')addSt(t,'burn',2.5,{dps:fx.burn,src})}if(!o.ult)afterBasic(src,t,actual);if(tx.thorn&&src&&src.st!=='dead'&&!o.managerReflected){const reflected=actual*tx.thorn;const pre=src.hp;oldHurt(t,src,reflected,{managerReflected:true,noParry:true});afterDamage(src,pre)}};
 const oldDot=dot;dot=function(t,a,src){if(!input)return oldDot(t,a,src);const before=t.hp;oldDot(t,a*damageFactor(src,t)*talentFactor(src,t,{dot:true}),src);afterDamage(t,before);contribution(src,t,Math.max(0,before-Math.max(0,t.hp)));if(src)src.managerDamage=(src.managerDamage||0)+Math.max(0,before-Math.max(0,t.hp))};
 const oldUnitTick=unitTick;unitTick=function(u,dt){if(input&&u.managerBase){let speed=1;if(u.managerEdict==='lay-ben-thang-gap')speed=G.clock<input.edictDefinition.switchSeconds?1-input.edictDefinition.earlyAttackPenalty:1+input.edictDefinition.lateAttackRate;u.d.cd=u.managerBase.cd/speed;u.d.as=u.managerBase.as*speed;u.d.spd=u.managerBase.spd*(u.managerEdict==='giu-tran-chac-quan'?1-input.edictDefinition.movePenalty:1);talentStep(u,dt)}return oldUnitTick(u,dt)};
 build=function(){if(input&&!loading)return;return engineBuild()};
 function compactMenu(){for(const label of HUD.topbar?.children||[])if(label.text&&PHU.includes(label.text)&&label.width>240)label.scale.set(240/label.width);for(const b of UI.btns.filter(b=>b.grp==='menu'&&b.t?.text!=='TIẾP TỤC')){for(const k of ['g','t','s0','s1'])if(b[k])b[k].destroy();UI.btns=UI.btns.filter(x=>x!==b)}if(HUD.menu?.children[1])HUD.menu.children[1].height=400;const skip=UI.btns.find(b=>b.grp==='hud'&&b.t?.text==='»');if(skip)skip.fn=()=>{if(!G.over){G.paused=false;G.intro=0;skipping=true}}/* »: tính ngay tới kết quả (xem tick bên dưới), kể cả lúc vào sân */;}
 // Trang quản lý mở combat với ?can=<loại quân> (BQArt trong tran.js): trận mặc định lúc nạp chỉ dùng các loại đã nạp,
 // và mỗi ván nạp nốt loại còn thiếu trước khi dựng. Iframe được giữ qua các ván; token mới thì dựng lại trận từ đầu.
 // 1v1 và 3v3 dùng ảnh sân đá của vo-dai.js. Ở manager=1 ảnh này chỉ nạp khi cần.
 let stoneReady=null;
 function loadStoneCourt(match){
  if(!match||match.boss||(match.mode!=='1v1'&&match.mode!=='3v3'))return null;
  if(stoneReady)return stoneReady;
  if(sanDa.complete&&sanDa.naturalWidth)return null;
  if(!sanDa.src||sanDa.complete)sanDa.src='san-thi/san-da.webp';
  stoneReady=sanDa.decode().catch(error=>{
   // Mất ảnh thì vẫn cho đấu trên nền dự phòng. Lần nạp sau có thể thử lại.
   console.warn('Không tải được sân đá',error);
  }).finally(()=>{stoneReady=null});
  return stoneReady;
 }
 let startToken=null;
 // Bỏ tạm dừng ngay khi nhận ván, không phải lúc dựng xong: lệnh dừng tới trong lúc nạp hình phải còn hiệu lực.
 function start(payload,skip){stopWarm(!skip);paused=false;const keys=payload.teams.flat().map(f=>f.unitTypeId);startToken=payload.token;
  // 15/12/2026: sân thi theo hạng giải, nạp ảnh sân trước khi dựng (lỗi ảnh thì giữ nền mặc định).
  const same=input?.token===payload.token,san=same?null:window.BQSanThi?.cua(payload);if(!same)window.BQSanThi?.dat(san);
  const sanCho=san&&!BQSanThi.anh()?BQSanThi.nap(san):loadStoneCourt(payload),artOk=same||!window.BQArt||BQArt.has(keys);
  const python=payload.boss==='chantinh'?loadPython():payload.boss?loadWild(payload):null;const kheCho=window.BQKhe?.load(payload);if(!python&&artOk&&!sanCho&&!kheCho)return startNow(payload,skip);   // đủ hình thì dựng ngay như trước (đồng bộ)
  return Promise.all([python,kheCho,sanCho,artOk?null:BQArt.ensure(keys)]).then(()=>{if(startToken===payload.token)startNow(payload,skip)}).catch(error=>send({type:'BQ60_ERROR',message:error.message}))}
 if(window.BQArt?.need){try{const ks=[...BQArt.need].filter(k=>BQStats.data.units[k]),size=BQ_MODE_DATA['5v5'].teamSize,g=BQStats.formationGrid;
  if(ks.length)BQStats.setBattleSetup({mode:'5v5',teams:[0,1].map(side=>Array.from({length:size},(_,i)=>({fighterId:'nap:'+side+':'+i,unitTypeId:ks[(i+side*size)%ks.length],row:Math.floor(i/g.columns),col:i%g.columns,skillUpgrades:{}})))})}catch(e){}}
 // Lôi Đài 1v1/3v3: thêm chế độ cùng sân 5v5 với cỡ đội nhỏ; engine gốc không đổi.
 function ensureMode(mode){const m=/^([13])v([13])$/.exec(mode||'');if(!m||m[1]!==m[2]||BQ_MODE_DATA[mode])return;BQ_MODE_DATA[mode]={...JSON.parse(JSON.stringify(BQ_MODE_DATA['5v5'])),teamSize:+m[1],label:m[1]+' đấu '+m[1]}}
// Keep the simulation and its seeded random stream fixed at 30 Hz.
const smooth=QS.get('perf')!=='base'&&QS.get('smooth')!=='0';
const poseHistory=new WeakMap();
let phase=1;
function rememberPose(){
 for(const u of G.units){
  let p=poseHistory.get(u);
  if(!p){p={};poseHistory.set(u,p)}
  p.x=u.x;p.y=u.y;p.jump=u.jump||0;p.st=u.st;
 }
}
BQMotion.between=(u,set)=>{
 if(phase>=1||G.paused||G.over||u.ghost||u.apart||u.lao||u.dm?.vat||u.dm?.sink)return;
 const p=poseHistory.get(u);
 if(!p||p.st==='dead')return;
 const dx=(p.x-u.x)*(1-phase),dy=(p.y-u.y)*(1-phase),dz=(p.jump-(u.jump||0))*(1-phase);
 if(!(dx||dy||dz)||Math.abs(p.x-u.x)+Math.abs(p.y-u.y)>100||Math.abs(dz)>80)return;
 for(const o of [u.c,u.sh,u.rg,u.mark,u.bar,u.stunC]){
  if(!o||o.destroyed)continue;
  set(o,'x',o.x+dx);set(o,'y',o.y+dy-((o===u.c||o===u.bar||o===u.stunC)?dz:0));
 }
};
// Hình nhẹ: tấm hoạt ảnh quân lên GPU còn nửa cỡ mỗi chiều (một phần tư bộ nhớ). Ảnh gốc trong RAM giữ nguyên
// vì tư thế cung, giáo còn cắt từ đó; toạ độ khung tính theo tỉ lệ nên không đổi. Đổi nút giữa trận thì ván sau mới thay tấm.
const halfSheets={on:false,installed:false,units:new WeakSet(),other:new WeakSet()};
// Tấm có ô khung toạ độ lẻ thì giữ cỡ gốc: thu đôi sẽ trộn điểm ảnh của hai ô kề nhau thành vệt ở mép người.
function unitSheets(){
 const found=new Set(),odd=new Set(),done=new WeakSet(),q=[SPR,window.BQClips,window.BQMotion];
 while(q.length){
  const x=q.pop();
  if(!x||typeof x!=='object'||done.has(x))continue;
  done.add(x);
  if(x instanceof PIXI.Texture){const s=x.source,f=x.frame;if(s&&!s.destroyed&&s.resource&&s.width>=1000)(f.x%2||f.y%2||f.width%2||f.height%2?odd:found).add(s);continue}
  if(x instanceof PIXI.Container||ArrayBuffer.isView(x)||x instanceof AudioBuffer||x.fighterId!==undefined||x.spr)continue;
  q.push(...Object.values(x));
 }
 for(const s of odd)found.delete(s);
 return found;
}
function isHalf(s){
 if(!halfSheets.on||!s?.resource||s.width<1000)return false;
 if(!halfSheets.units.has(s)&&!halfSheets.other.has(s)){
  for(const x of unitSheets())halfSheets.units.add(x);
  if(!halfSheets.units.has(s))halfSheets.other.add(s);
 }
 return halfSheets.units.has(s);
}
const sheetBytes=s=>s.width*s.height*(isHalf(s)?1:4);
// Card đồ họa tự thu: nạp tấm gốc vào texture tạm, chép sang tấm nửa cỡ rồi bỏ tấm tạm. Thu bằng CPU khựng ~140 ms mỗi tấm.
function uploadHalf(base,s,gpu,gl,rest){
 const w=s.pixelWidth>>1,h=s.pixelHeight>>1,full=gl.createTexture(),from=gl.createFramebuffer(),to=gl.createFramebuffer();
 const read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),draw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),clip=gl.isEnabled(gl.SCISSOR_TEST);
 gl.bindTexture(gl.TEXTURE_2D,full);
 // Texture nguồn của blit phải còn nguyên kích thước khi sân đang giảm tải.
 gl.bqFullUpload=true;
 try{base.upload(s,{target:gpu.target,internalFormat:gpu.internalFormat,format:gpu.format,type:gpu.type,width:-1,height:-1},gl,...rest);}
 finally{delete gl.bqFullUpload}
 gl.bindTexture(gl.TEXTURE_2D,gpu.texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gpu.internalFormat,w,h,0,gpu.format,gpu.type,null);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,from);
 gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,full,0);
 gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,to);
 gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,gpu.texture,0);
 if(clip)gl.disable(gl.SCISSOR_TEST);
 gl.blitFramebuffer(0,0,w*2,h*2,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.LINEAR);
 if(clip)gl.enable(gl.SCISSOR_TEST);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);
 gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,draw);
 gl.deleteFramebuffer(from);gl.deleteFramebuffer(to);gl.deleteTexture(full);
 gpu.width=w;gpu.height=h;
}
function syncSheetSize(){
 const textures=app.renderer.texture,on=!!VFXOPT.nhe;
 if(!halfSheets.installed){
  halfSheets.installed=true;
  const base=textures._uploads.image;
  textures._uploads.image={...base,upload(s,gpu,gl,...rest){
   if(isHalf(s)&&gl.blitFramebuffer)uploadHalf(base,s,gpu,gl,rest);
   else base.upload(s,gpu,gl,...rest);
  }};
 }
 if(halfSheets.on===on)return;
 halfSheets.on=on;
 for(const s of unitSheets())if(s._gpuData?.[app.renderer.uid])s.unload();
}
function prepareBattleTextures(keys,openingOnly=false){
 const renderer=app.renderer;
 if(!renderer.gl||renderer.gl.isContextLost())return;
 syncSheetSize();
 // Máy 4 GB chỉ đủ chỗ nạp sẵn khi tấm còn nửa cỡ.
 if(!canWarm())return;
 // Only atlas pages used in the opening exchanges. Share pages across duplicate fighters.
 const units=keys?keys.map(key=>({key,S:SPR[key]})):[...new Map(G.units.map(u=>[u.key,u])).values()];
 const special={khienmay:'km',songkiem:'dual',giaodai:'spear',nongbinh:'farm'};
 const limit=openingOnly?256*1024*1024:1536*1024*1024;
 const batch=gather((upload,walk)=>{
 // The portraits, move sheets and archer's opening shot appear together at kickoff.
 for(const k of HUD.cards||[])upload(k.p?.texture);
 for(const tex of window.BQHinhSom?.anh||[])upload(tex);
 for(const u of units)upload(u.S?.idle?.tex?.[0]);
 for(const u of units)upload(u.S?.settle?.tex?.[0]);
 for(const u of units)upload(u.S?.move?.tex?.[0]);
 for(const u of units)if(u.key==='cungthu')upload(u.S?.attack?.tex?.[0]);
 for(const i of [0,1])for(const u of units){
  const clip=window.BQClips?.[u.key]?.[i];
  const pose=window.BQMotion?.[special[u.key]]?.frames?.[i];
  const oar=u.key==='phuthuyen'&&window.BQMotion?.oars?.[i?'active':'attack'];
  // Directional clips use separate sheets instead of the fallback attack.
  if(!pose?.[0]&&!oar?.frames?.[0]&&clip?.up?.frames?.[0]&&clip?.down?.frames?.[0]){
   for(const direction of ['up','down','level'])upload(clip[direction]?.frames?.[0]);
   continue;
  }
  upload(pose?.[0]||oar?.frames?.[0]||clip?.tex?.[0]||clip?.frames?.[0]||u.S?.[i?'active':'attack']?.tex?.[0]);
 }
 if(!openingOnly){
  for(const u of units){
   if(u.key==='cungthu')upload(u.S?.ult?.tex?.[0]);
   if(u.key==='phuthuyen')for(const action of Object.values(window.BQMotion.oars||{}))upload(action.frames?.[0]);
  }
  if(!keys&&input?.teams?.some(t=>t.some(f=>f.heroId==='bui-khe'&&f.unitTypeId==='songkiem')))for(const tex of window.BQKhe?.sheets?.()||[])upload(tex);
  restTextures(units.map(u=>u.key),walk);
 }
 },limit);
 // Chỉ thu hồi khi đã chốt đội ván thật. Lướt đội hình và Quân sư không làm mất ảnh đang dùng.
 if(!keys&&!openingOnly)releaseBenchedSheets(new Set(units.map(u=>u.key)),batch.seen);
 return batch;
}
function releaseBenchedSheets(active,keep){
 const other=Object.keys(SPR).filter(k=>!active.has(k));
 if(!other.length)return;
 // limit 0 chỉ lấy tấm đã lên GPU. Bỏ qua ảnh dùng chung, đích vẽ và ảnh nhỏ.
 const {seen}=gather((upload,walk)=>restTextures(other,walk),0);
 for(const s of seen){
  if(keep.has(s)||s.width*s.height<1024*1024)continue;
  if(!(s.resource instanceof HTMLImageElement||s.resource instanceof HTMLCanvasElement))continue;
  if(pinned.delete(s))s.autoGarbageCollect=true;
  // Giữ ảnh nguồn và toàn bộ khung cắt. Pixi có thể nạp lại nguyên cỡ khi quân trở lại.
  s.unload();
 }
}
// Các tấm còn lại mà lần đầu ra chiêu sẽ nạp giữa trận (mỗi tấm 2304–4096 px khựng 40–400 ms): hình chiêu riêng, clip, ult, trúng đòn, ngã.
function restTextures(keys,walk){
 const own={khienmay:['km'],songkiem:['dual'],giaodai:['spear'],nongbinh:['farm'],phuthuyen:['oars'],tangnhan:['hat','spin','autoMonk']},S=k=>typeof SPR!=='undefined'?SPR[k]:null;
 for(const k of keys)for(const m of own[k]||[])walk(window.BQMotion?.[m]);
 for(const k of keys)walk(window.BQClips?.[k]);
 // Chỉ hoãn nạp GPU cho các đòn đã có hoạt ảnh riêng. SPR vẫn giữ nguyên
 // để Pixi nạp theo nhu cầu khi có bóng, tư thế đặc biệt hoặc chiêu bị ngắt.
 // Cung Thủ còn dùng khung gốc nối bước, Đô Vật đánh thường bằng hình gốc.
 const sheets=keys.map(k=>{
  const base=S(k)
  if(!base)return {}
  const clips=window.BQClips?.[k]
  const dual=k==='songkiem'&&window.BQMotion?.dual
  const custom=['nguoinhai','thaythuoc','hoaho','thanco','codong'].includes(k)
  if(!custom&&!dual?.ready)return base
  const result={...base}
  if(dual?.ready?dual.frames[0]?.[0]:clips?.[0]?.frames?.[0])delete result.attack
  if(dual?.ready?dual.frames[2]?.[0]:clips?.[2]?.frames?.[0])delete result.ult
  return result
 })
 for(const name of ['ult','hurt','attack','active','death'])for(const sheet of sheets)walk(sheet[name])
 for(const sheet of sheets)walk(sheet)
}
// walk dừng ở đấu sĩ: clip có thể giữ người vừa ra đòn (owner), lần tiếp sẽ sang bộ vẽ và kho texture nháp của Pixi.
// Gom tấm theo thứ tự fill gọi, tối đa limit byte chưa nạp; seen gồm cả tấm đã có trên GPU.
function gather(fill,limit){
 const uid=app.renderer.uid,seen=new Set(),list=[];let bytes=0;
 const upload=tex=>{const s=tex?.source;if(!s||seen.has(s)||s.destroyed)return;const size=sheetBytes(s),on=!!s._gpuData?.[uid];if(!on&&bytes+size>limit)return;seen.add(s);if(!on){bytes+=size;list.push(tex)}};
 const walk=o=>{const q=[o],done=new WeakSet();while(q.length){const x=q.pop();if(!x||typeof x!=='object'||done.has(x))continue;done.add(x);if(x instanceof PIXI.Texture){upload(x);continue}if(x instanceof PIXI.Container||ArrayBuffer.isView(x)||x instanceof AudioBuffer||x.fighterId!==undefined||x.spr)continue;q.push(...Object.values(x))}};
 fill(upload,walk);
 return {list,seen};
}
// Nạp cùng danh sách ảnh như khi khai trận, nhưng không tạo trận hay chạy mô phỏng.
// Trong Phủ, nhường luồng giao diện khi người chơi đang thao tác.
let rendererPrepared=false;
// Mỗi loại bộ lọc, mặt nạ và lưới mà chiêu dùng, vẽ mờ một lần để card đồ họa dựng shader trước trận.
function effectSamples(){
 const box=new PIXI.Container(),tex=TEX.soft;
 const add=(edit,make=()=>new PIXI.Sprite(tex))=>{
  const o=make();
  o.position.set(40*box.children.length,40);
  edit(o);
  box.addChild(o);
 };
 for(const make of window.BQHinhSom?.loc||[])add(o=>{o.filters=[make()]});
 // SCR chỉ bật khi có sóng xung kích hoặc tuyệt chiêu. Biên dịch cùng shader
 // trên mẫu nhỏ, không đổi trạng thái bộ lọc đang gắn với sân.
 if(typeof SCR!=='undefined'&&SCR)add(o=>{
  o.filters=[new PIXI.Filter({glProgram:SCR.glProgram,resources:{u:SCR.resources.u}})];
 });
 for(const mode of ['normal','add']){
  add(o=>{const f=new PIXI.ColorMatrixFilter();f.blendMode=mode;o.filters=[f]});
  add(o=>{o.blendMode=mode},()=>new PIXI.MeshPlane({texture:tex,verticesX:20,verticesY:27}));
 }
 for(const mode of ['erase','max'])add(o=>{const s=new PIXI.Sprite(tex);s.blendMode=mode;o.addChild(new PIXI.Sprite(tex),s);o.filters=[new PIXI.AlphaFilter()]},()=>new PIXI.Container());
 add(o=>{const m=new PIXI.Sprite(tex);o.addChild(new PIXI.Sprite(tex),m);o.mask=m},()=>new PIXI.Container());
 return box;
}
const warmImages=new Map();
function prepareBadges(preview){
 const urls=new Set((preview?.badges||[]).map(b=>b?.src).filter(Boolean));
 for(const url of warmImages.keys())if(!urls.has(url))warmImages.delete(url);
 return Promise.all([...urls].map(url=>{
  if(warmImages.has(url))return warmImages.get(url).ready;
  const image=new Image();
  image.src=url;
  const ready=image.decode().catch(()=>{if(warmImages.get(url)?.image===image)warmImages.delete(url)});
  warmImages.set(url,{image,ready});
  return ready;
 }));
}
function compileShadersOnce(){
 if(rendererPrepared||!app.renderer.gl||app.renderer.gl.isContextLost())return;
 const renderer=app.renderer,w=app.screen.width,h=app.screen.height;
 let som;
 try{
  renderer.resize(640,360);
  root.scale.set(640/W);
  som=effectSamples();
  app.stage.addChild(som);
  app.render();
  rendererPrepared=true;
 }finally{
  som?.destroy({children:true});
  fit();
  renderer.resize(w||1,h||1);
 }
}
async function prepareArena(keys,preview,boot=true){
 if(!keys.length){stopWarm();return}
 if(input&&!G.over)return;
 const ground=window.BQSanThi,key=ground?.cua(preview);
 const field=key?ground.nap(key).then(image=>{
  if(!image||input&&!G.over)return;
  const old=ground.key;
  try{ground.dat(key);ground.mau()}finally{ground.dat(old)}
 }):loadStoneCourt(preview);
 await Promise.all([field,preview&&window.BQKhe?.load(preview),warmTeam(keys,boot,preview),prepareBadges(preview)]);
 if(!rendererPrepared&&!input&&!app.ticker.started&&(boot&&!!parent.document.querySelector('.v6Boot')||performance.now()-lastInput>1200)){
  compileShadersOnce();
 }
}
const pinned=new Set();
let warmGen=0,warmKeys='',lastInput=-Infinity;
// Một tác vụ cho mỗi nguồn. Khi chuyển cảnh, bên nhận lấy quyền đóng bitmap,
// kể cả khi createImageBitmap chưa trả về. Chỉ giữ các tác vụ đang dở.
const decoding=new Map();
function dropDecode(job){
 if(decoding.get(job.source)!==job)return;
 decoding.delete(job.source);
 if(job.timer)clearTimeout(job.timer);
 job.promise.then(bitmap=>bitmap?.close());
}
function transferDecodes(keep){
 for(const job of decoding.values()){
  if(job.mode==='battle')continue;
  if(!keep){dropDecode(job);continue}
  job.held=true;
  if(job.timer)clearTimeout(job.timer);
  job.timer=setTimeout(()=>dropDecode(job),6000);
 }
}
function requestDecode(source,mode){
 const old=decoding.get(source);
 if(old?.timer)clearTimeout(old.timer);
 const img=source.resource;
 const share=old&&old.img===img;
 if(old&&!share)dropDecode(old);
 const job={source,img,mode,promise:share?old.promise:decodeSheet(source)};
 decoding.set(source,job);
 return job;
}
function releaseDecode(job){
 if(job&&!job.held)dropDecode(job);
}
function stopWarm(entering=false){warmGen++;warmKeys='';transferDecodes(entering)}
try{
 const home=parent,events=['pointerdown','pointerup','pointermove','wheel','keydown','touchmove'];
 const inputAt=e=>{if(e.type!=='pointermove'||e.buttons)lastInput=performance.now()};
 const listen=()=>{for(const t of events)home.addEventListener(t,inputAt,{capture:true,passive:true})};
 listen();
 addEventListener('pagehide',()=>{stopWarm();for(const t of events)home.removeEventListener(t,inputAt,true)});
 addEventListener('pageshow',e=>{if(e.persisted)listen()});
}catch{}
const canWarm=()=>navigator.deviceMemory>=(VFXOPT.nhe?4:8);
const warmDelay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function idleAtHome(cancelled){
 let retries=0;
 while(!cancelled()){
  if(document.hidden||performance.now()-lastInput<900){await warmDelay(120);continue}
  const slot=await new Promise(resolve=>{
   if(parent.requestIdleCallback)parent.requestIdleCallback(resolve,{timeout:160});
   else parent.requestAnimationFrame(()=>resolve(null));
  });
  if(slot&&!slot.didTimeout&&slot.timeRemaining()<4&&retries++<3)continue;
  if(!document.hidden&&performance.now()-lastInput>=900)return !cancelled();
 }
 return false;
}
// createImageBitmap từ thẻ img vẫn có thể giải mã đồng bộ. Dùng dữ liệu nén
// của chính lần tải ảnh đó. Chỉ cho phép đọc lại từ máy khi chạy ở localhost.
async function decodeSheet(s){
 const img=s.resource;
 if(typeof HTMLImageElement==='undefined'||!(img instanceof HTMLImageElement)||s.width*s.height<1024*1024||typeof createImageBitmap!=='function')return;
 try{
  let blob;
  if(typeof combatPacks!=='undefined')blob=combatPacks.sheetBlob?.(img);
  else if(/^https?:/.test(img.src)){
   const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
   const res=await fetch(img.src,{cache:local?'force-cache':'only-if-cached',mode:'same-origin'});
   if(res.ok)blob=await res.blob();
  }
  if(!blob)return;
  const bitmap=await createImageBitmap(blob,{premultiplyAlpha:s.alphaMode==='premultiply-alpha-on-upload'?'premultiply':'none'});
  if(bitmap.width===img.naturalWidth&&bitmap.height===img.naturalHeight)return bitmap;
  bitmap.close();
 }catch{} // Ảnh gốc vẫn sẵn sàng khi vào trận.
}
async function warmRemaining(keys,cancelled){
 if(cancelled())return;
 if(!parent.document?.querySelector('.v6Boot')&&!await idleAtHome(cancelled))return;
 const batch=prepareBattleTextures(keys,false);
 if(!batch)return;
 for(const s of pinned)if(!batch.seen.has(s)){s.autoGarbageCollect=true;pinned.delete(s)}
 releaseBenchedSheets(new Set(keys),batch.seen);
 for(const s of batch.seen)if(s.autoGarbageCollect){s.autoGarbageCollect=false;pinned.add(s)}
 await uploadSheets(batch.list,cancelled,'home');
}
// Giới hạn số ảnh giải mã đồng thời và chỉ đưa từng tấm lên GPU.
// Đội đổi giữa chừng vẫn phải đóng cả bitmap chưa lấy khỏi hàng đợi.
async function uploadSheets(list,cancelled,mode){
 const renderer=app.renderer,home=mode==='home',boot=mode==='boot'||mode==='early';
 const idle=()=>home&&!parent.document?.querySelector('.v6Boot');
 const depth=navigator.deviceMemory>=8?(home?2:3):1;
 const pending=[];
 let next=0,until=0,bytes=0;
 const stop=()=>cancelled()||(boot&&!parent.document.querySelector('.v6Boot'));
 try{
  while(next<list.length||pending.length){
   if(stop())return;
   if(idle()&&performance.now()>=until){
    if(!await idleAtHome(stop))return;
    until=performance.now()+4;
   }
   while(next<list.length&&pending.length<depth){
    const tex=list[next++],s=tex.source;
    if(s.destroyed||s._gpuData?.[renderer.uid])continue;
    const large=s.width*s.height>=1024*1024;
    pending.push({tex,img:s.resource,large,decoded:large?requestDecode(s,mode):null});
   }
   if(!pending.length)break;
   const {tex,img,large,decoded}=pending.shift(),s=tex.source;
   const bitmap=decoded?await decoded.promise:null;
   try{
    if(stop())return;
    if(idle()&&large&&!await idleAtHome(stop))return;
    if(stop()||(decoded&&decoding.get(s)!==decoded))return;
    if(s.destroyed||s._gpuData?.[renderer.uid]||s.resource!==img)continue;
    // Pixi chỉ đọc ảnh lúc bind. Giữ nguồn gốc cho lần khôi phục WebGL.
    if(bitmap)s.resource=bitmap;
    try{renderer.texture.bind(tex,0)}finally{if(bitmap)s.resource=img}
   }finally{releaseDecode(decoded)}
   if(home){if(large)until=0;if(!idle())await warmDelay(0);continue}
   bytes+=sheetBytes(s);
   if(bytes>=8*1024*1024||performance.now()>=until){
    if(boot)await warmDelay(0);
    else await new Promise(requestAnimationFrame);
    bytes=0;until=performance.now()+4;
   }
  }
 }finally{for(const item of pending)releaseDecode(item.decoded)}
}
// Chỉ nhìn các tấm đã có, không gọi loader hoặc khởi tạo ván thử.
// Trong lúc các quân khác đang tải, dùng tối đa 768 MiB trong ngân sách của đội.
async function earlySheets(keys){
 const gen=warmGen,renderer=app.renderer;
 const stop=()=>gen!==warmGen||ready||!!input||parent.arenaGpuLow||renderer.gl.isContextLost()||!parent.document.querySelector('.v6Boot');
 let budget=768*1024*1024;
 const done=new Set();
 while(!stop()&&budget>0){
  const fresh=keys.filter(k=>!done.has(k)&&SPR[k]&&BQArt.has([k]));
  if(!fresh.length){await warmDelay(100);continue}
  for(const key of fresh)done.add(key);
  const {list}=gather((upload,walk)=>restTextures(fresh,walk),budget);
  const big=list.filter(t=>t.source.width>=1000);
  for(const t of big)budget-=sheetBytes(t.source);
  await uploadSheets(big,stop,'early');
  if(done.size===keys.length)return;
 }
}
async function warmEffects(keys,preview,cancelled){
 const team=preview?.teams?.flat()||[];
 const khe=team.some(f=>f.heroId==='bui-khe'&&f.unitTypeId==='songkiem');
 // V6B gắn lớp chữ sau sự kiện load của iframe. Chỉ tác vụ nền đợi phông.
 if(window.frameElement?.v6Art){
  for(let i=0;i<30&&!window.v6CutTextures&&!cancelled();i++)await warmDelay(50);
  if(window.v6CutFont)await window.v6CutFont;
 }
 const textures=battleTextures([],keys.map(key=>({key})),khe,team);
 // Không tạo cả nhóm canvas trong một lần, kể cả khi phông về muộn.
 while(!cancelled()){
  if(!parent.document?.querySelector('.v6Boot')&&!await idleAtHome(cancelled))return;
  const item=textures.next();
  if(item.done)return;
  const tex=item.value,s=tex?.source;
  if(s&&!s.destroyed&&!s._gpuData?.[app.renderer.uid])app.renderer.texture.bind(tex,0);
  await warmDelay(0);
 }
}
async function warmTeam(keys,boot,preview){
 keys=[...new Set(keys)];
 const signature=keys.slice().sort().join()+'|'+JSON.stringify(preview?.teams?.flat().map(f=>[f.unitTypeId,f.heroId,f.skillUpgrades]));
 if(signature===warmKeys)return;
 transferDecodes(boot);
 const renderer=app.renderer,gen=++warmGen;
 const cancelled=()=>gen!==warmGen||!!input&&!G.over||!renderer.gl||renderer.gl.isContextLost()||parent.arenaGpuLow;
 warmKeys=signature;
 const finish=()=>{if(gen===warmGen)warmKeys=''};
 let deferred=false;
 try{
  if(cancelled()||(!boot&&navigator.connection?.saveData))return;
  if(!boot&&!await idleAtHome(cancelled))return;
  await window.BQArt?.ensure(keys);
  if(cancelled()||!canWarm())return;
  const effects=warmEffects(keys,preview,cancelled).catch(e=>console.warn('[warm-effects]',e));
  if(boot&&parent.document.querySelector('.v6Boot')){
   const open=prepareBattleTextures(keys,true);
   if(!open)return;
   for(const s of open.seen)if(s.autoGarbageCollect){s.autoGarbageCollect=false;pinned.add(s)}
   await uploadSheets(open.list,cancelled,'boot');
   if(cancelled())return;
   // Bắt đầu ngay, phần tiếp theo chạy song song với biên dịch shader.
   deferred=true;
   Promise.all([warmRemaining(keys,cancelled),effects]).catch(e=>console.warn('Nạp sẵn đội bỏ qua',e)).finally(finish);
  }else await Promise.all([warmRemaining(keys,cancelled),effects]);
 }finally{if(!deferred)finish()}
}
// V6B: token và HUD vẫn có thể hoạt động khi lớp sân không vẽ.
// Chỉ kiểm ván xem trực tiếp. Quân sư, đấu nhanh và bỏ qua không cần hình.
// Chép một hàng điểm ảnh vào bộ đệm WebGL2 rồi lấy ở khung sau.
// Đọc thẳng vào RAM buộc luồng game đợi GPU, kể cả khi chỉ đọc vài KB.
async function readFieldRow(gl,row){
 const x=Math.floor(gl.drawingBufferWidth*.25),y=Math.floor(gl.drawingBufferHeight*.53);
 const read=to=>gl.readPixels(x,y,row.length/4,1,gl.RGBA,gl.UNSIGNED_BYTE,to);
 if(!gl.fenceSync){read(row);return}
 const target=gl.PIXEL_PACK_BUFFER,buffer=gl.createBuffer();
 if(!buffer)throw Error('pixel buffer');
 const bound=fn=>{
  const old=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
  gl.bindBuffer(target,buffer);
  try{fn()}finally{gl.bindBuffer(target,old)}
 };
 let fence;
 try{
  bound(()=>{gl.bufferData(target,row.byteLength,gl.STREAM_READ);read(0)});
  fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!fence)throw Error('pixel fence');
  gl.flush();
  // Thăm dò ở task riêng giữa các lượt vẽ, không thêm callback khi ticker đang duyệt. Nếu đọc sau lượt vẽ,
  // getBufferSubData có thể chờ cả khung kế tiếp dù fence cũ đã xong.
  await new Promise((resolve,reject)=>{
   let attempts=0;
   function poll(){
    try{
     const status=gl.clientWaitSync(fence,0,0);
     if(status===gl.TIMEOUT_EXPIRED&&++attempts<240){setTimeout(poll,4);return}
     if(status!==gl.CONDITION_SATISFIED&&status!==gl.ALREADY_SIGNALED)throw Error('pixel timeout');
     bound(()=>gl.getBufferSubData(target,0,row));
     resolve();
    }catch(error){reject(error)}
   }
   setTimeout(poll,4);
  });
 }finally{
  if(fence)gl.deleteSync(fence);
  gl.deleteBuffer(buffer);
 }
}
let fieldCheck=null;
function holdForField(){
 if(fieldCheck?.scene===world&&fieldCheck.failed)return true;
 if(fast||skipping||G.skip||G.over||!app.ticker.started||!window.frameElement?.v6Art)return false;
 if(!fieldCheck||fieldCheck.scene!==world)
  fieldCheck={scene:world,hold:true,next:0,miss:0,pending:false,failed:false};
 const check=fieldCheck,gl=app.renderer.gl;
 if(document.hidden||!innerWidth||!innerHeight||gl.isContextLost()){
  check.hold=true;check.next=0;return true;
 }
 const invalid=()=>{
  // Ngoài lúc vẽ, stack bộ lọc phải rỗng. Giữ đồng hồ cho chốt arena-gpu xử lý.
  if(app.renderer.filter?._filterStackIndex)return 'filter';
  if(!world.visible||!world.renderable||world.alpha<=0||!L.units.visible||!L.units.children.length)return 'layer';
  // Mặt nạ sân là hình chữ nhật trong root, phải chứa tâm khung.
  const mask=world.mask;
  if(mask?.getLocalBounds){
   const b=mask.getLocalBounds();
   if(!(b.minX<=W/2&&b.maxX>=W/2&&b.minY<=H/2&&b.maxY>=H/2))return 'mask';
  }
  if(!(G.zoom>0&&root.scale.x>0&&root.scale.y>0&&world.scale.x>0&&world.scale.y>0)||
     ![G.cx,G.cy,G.zoom,world.pivot.x,world.pivot.y,world.x,world.y,world.scale.x,world.scale.y].every(Number.isFinite))return 'camera';
  return '';
 };
 if(invalid())check.hold=true;
 if(!check.pending&&(check.hold||performance.now()>=check.next)){
  check.pending=true;
  // Pixi vẽ ở ưu tiên -25. Đọc hai dải ngoài tâm (tránh số đếm), trước khi trình duyệt xóa framebuffer.
  app.ticker.addOnce(async()=>{
   const stale=()=>check!==fieldCheck||check.scene!==world||paused||fast||skipping||G.over||document.hidden||gl.isContextLost();
   if(stale()){check.pending=false;return}
   let reason=invalid();
   if(!reason){
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,n=Math.floor(w*.5);
    if(!n||!h){check.pending=false;check.hold=true;return}
    if(check.row?.length!==n*4)check.row=new Uint8Array(n*4);
    const row=check.row;
    try{await readFieldRow(gl,row)}catch(e){reason='readback';console.warn('[san-toi] GPU',e.message)}
    if(stale()){check.pending=false;return}
    let lo=255,hi=0;
    for(let i=0;i<n;i++){
     if(i>n*.26&&i<n*.74)continue;
     const value=Math.max(row[i*4],row[i*4+1],row[i*4+2]);lo=Math.min(lo,value);hi=Math.max(hi,value);
    }
    if(!reason&&hi<48&&hi-lo<=2)reason='blank';
   }
   check.pending=false;
   check.hold=!!reason;
   // Mỗi lần đọc điểm ảnh khựng 10–25 ms trên máy yếu. Kiểm ngay lần đầu vào sân, sau đó giãn thưa hẳn để tránh giật khung lúc giao tranh.
   if(!reason){check.miss=0;check.good=(check.good||0)+1;check.next=performance.now()+(check.good<2?2500:8000);return}
   check.good=0;
   // Dừng từ mẫu hỏng đầu tiên. Chỉ trả lỗi sau nhiều khung liên tiếp.
   if(++check.miss===1)check.since=performance.now();
   if(check.miss<3||performance.now()-check.since<300)return;
   check.failed=true;
   console.warn('[san-toi]',reason,G.clock,check.miss);
   // V6B bỏ iframe, giữ nguyên pending và chỉ dựng lại khi người chơi chọn Thử lại.
   send({type:'BQ60_ERROR',message:'Không thấy hình sân đấu. Thử lại để đánh lại từ đầu ván này.'});
  },null,-100);
 }
 return check.hold;
}
// Giữ màn chờ của V6B tới khi tải xong ảnh của trận lên GPU và đã vẽ sân, tránh khựng 150–400 ms khi tung tuyệt chiêu giữa trận.
let preparingToken=null;
async function prepareIntro(openList,token){
 preparingToken=token;
 try{
  if(!rendererPrepared)compileShadersOnce();
  await warmTextures(openList,token);
  // Chờ Pixi vẽ cả sân và HUD trước khi trang mùa giải gỡ màn chờ.
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
 }catch(error){
  if(startedToken===token)send({type:'BQ60_ERROR',message:error.message});
 }finally{
  if(preparingToken===token)preparingToken=null;
 }
}
// Chỉ tạo vân thép cho đội thực sự ra sân. Mỗi màu dùng chung cache với mesh
// trong trận. Sinh lần lượt để warmTextures có thể nhường khung và hủy giữa chừng.
function* battleTextures(list,units=G.units,khe=window.BQKhe?.active(),team){
 yield* list;
 if(window.kheSteel&&units.some(u=>u.key==='songkiem')){
  yield window.kheSteel('rose');
  yield window.kheSteel('gold');
  if(khe){
   yield window.kheSteel('kheJade');
   yield window.kheSteel('kheSky');
  }
 }
 if(typeof LuaMatSan!=='undefined'&&LuaMatSan.texture&&units.some(u=>u.key==='hoaho')){
  yield LuaMatSan.texture();
 }
 if(window.v6CutTextures)yield* window.v6CutTextures(team);
}
async function warmTextures(list,token){
 const renderer=app.renderer;
 await new Promise(requestAnimationFrame);   // bài kiểm tự gọi tick ngay sau start (ticker dừng) thì không giữ
 const cancelled=()=>startedToken!==token||G.over||skipping||fast||!app.ticker.started||!renderer.gl||renderer.gl.isContextLost();
 if(cancelled())return;
 // Cung Thủ vẽ tư thế kéo dây từ hai tấm này bằng canvas. Giải mã sẵn, nếu không phát cung đầu khựng ~30 ms mỗi tấm.
 const archer=G.units.find(u=>u.key==='cungthu')?.S;
 if(archer){
  const ink=document.createElement('canvas').getContext('2d');
  for(const clip of [archer.attack,archer.ult]){const image=clip?.tex?.[0]?.source?.resource;if(image)ink.drawImage(image,0,0,1,1)}
 }
 if(list.length){
  await uploadSheets(list,cancelled,'battle');
  if(cancelled())return;
 }
 let slice=performance.now(),bytes=0;
 for(const tex of battleTextures([])){
  const source=tex.source;
  if(!source||source.destroyed||source._gpuData?.[renderer.uid])continue;
  renderer.texture.bind(tex,0);
  bytes+=sheetBytes(source);
  if(bytes>=8*1024*1024||performance.now()-slice>=4){
   await new Promise(requestAnimationFrame);
   if(cancelled())return;
   slice=performance.now();bytes=0;
  }
 }
}
 function startNow(payload,skip){if(input?.token===payload.token&&startedToken===payload.token){fast=!!skip;return}window.BQKhe?.clear();input=payload;startedToken=null;world.visible=true;nenBat(false);if(HUD.top)HUD.top.visible=true;window.BQ_AI={cap:payload.teams.map(t=>t.filter(f=>f.captain).map(f=>String(f.fighterId))),smart:payload.aiSmart||[1,1],coord:payload.aiCoord||[false,false]};reported=false;skipping=false;fast=!!skip;acc=0;simulationState=payload.seed||1;const teams=payload.teams.map(team=>team.map(f=>({fighterId:f.fighterId,unitTypeId:f.unitTypeId,row:f.row,col:f.col,skillUpgrades:f.heroId==='bui-khe'&&f.unitTypeId==='songkiem'?{}:f.skillUpgrades||{},tactics:f.tactics||{behavior:'team'}})));ensureMode(payload.mode);if(Array.isArray(payload.teamNames)&&typeof PHU!=='undefined')payload.teamNames.slice(0,2).forEach((n,i)=>{if(n)PHU[i]=String(n)});loading=true;runSeeded(()=>{buildParty(payload,teams)});
 // The standalone intro was built before personal stats were applied.
 const labels=HUD.intro?.children.filter(label=>/^Lực \d/.test(label.text))||[];
 if(labels.length===2&&payload.displayPower?.length===2){
  labels.forEach((label,i)=>{label.text='Lực '+payload.displayPower[i]});
 }
 compactMenu();loading=false;
 phase=1;
 let warmOpen;
 if(!skip&&QS.get('perf')!=='base'&&QS.get('warm')!=='0'){
  try{
   const fullBatch=prepareBattleTextures(null,false);
   warmOpen=fullBatch?.list||[];
  }catch(e){console.warn('Atlas warmup skipped',e)}
 }
 for(const dialog of document.querySelectorAll('dialog'))if(dialog.open)dialog.close();initial=[];obs=QS.get('obs')==='0'?null:{joint:[null,null],heal:[null,null]};/* ?obs=0 chỉ để đối chứng: kết quả phải giống hệt khi tắt quan sát */for(const u of G.units){const f=payload.teams.flat().find(f=>f.fighterId===u.fighterId&&f.side===u.side);if(!f)continue;if(f.heroId==='vd-'+u.key)u.vdPortrait=f.heroId;if(f.face&&u.bt?.bo16){u.bt.face=f.face;for(const k of HUD.cards||[])if(k.u===u)k.btf=null}/* cùng khuôn mặt với Phủ; HUD đã gán ảnh lúc dựng sân nên phải gán lại. Chỉ là hình */const branchTitle=(u.thU||u.tuyetHoc)&&u.d.ult;BQStats.apply(u,{unitTypeId:f.unitTypeId,roleId:BQStats.data.units[f.unitTypeId].roleId,level:f.level,growthRanks:f.growthRanks,resolvedStats:f.resolvedStats,version:BQStats.data.version});if(branchTitle)u.d.ult=branchTitle;u.managerFx=f.fx||{};u.managerEdict=u.side===0?payload.edict:null;u.managerDamage=0;u.managerKills=0;u.managerFell=false;u.managerHits=new Set();u.managerAssists=0;u.managerTaken=0;u.managerHealing=0;u.managerShield=u.max*(f.fx?.shieldP||0)+(f.fx?.shield||0);u.managerCharge=f.fx?.charge||0;u.rage=Math.min(100,(BQStats.data.initialRage||0)+(f.fx?.mana||0)*100);u.cd=0;u.managerBase={cd:u.d.cd,as:u.d.as,spd:u.d.spd};u.managerObs={id:f.fighterId,near:['tank','melee'].includes(BQStats.data.units[f.unitTypeId].roleId),fell:null,hit:null,hurt:null,n:0,by:new Map()};initial.push({u,id:f.fighterId,side:u.side,max:u.max})}setupTalents();window.BQKhe?.install(initial,payload);beginWild(payload);G.paused=false;G.auto=true;G.intro=skip?0:INTRO;G.speed=1;endSeq=null;daBoQua=false;introTruoc=G.intro;ketMan.className='';khaiEl.className='';G.skip=0;simulationState=payload.seed||1;startedToken=payload.token;nenBat(false);if(skip){skipping=true;nenBat(true)}send({type:'BQ60_STARTED',gameId:payload.id,token:payload.token,stats:initial.map(({u,id,max})=>({id,max,d:{attack:u.d.attack,skillBonus:u.d.skillBonus,armor:u.d.armorPoints,attackRate:1/u.d.cd,moveSpeed:u.d.spd,rageRate:u.d.toc}}))});if(!skip&&app.ticker.started)prepareIntro(warmOpen||[],payload.token)}
 function chupKetQua(){const winner=G.over==='win'?0:G.over==='lose'?1:null,mvp=winner===null?null:initial.filter(x=>x.side===winner).sort((a,b)=>(b.u.managerDamage||0)-(a.u.managerDamage||0)||a.id.localeCompare(b.id))[0]?.id;return {gameId:input.id,token:input.token,outcome:G.over,...(encounter?.key==='xaccao'?{foxHits:encounter.hits.slice()}:{}),elapsed:G.clock,mvpFighterId:mvp,units:initial.map(({u,id,side,max})=>({fighterId:id,side,hp:u.st==='dead'||u.ghost?0:Math.max(0,u.hp),maxHp:u.max,maxHpAtStart:max,fell:u.st==='dead'||!!u.ghost/* vong binh Cô Đồng là người đã ngã */,damage:u.managerDamage||0,kills:u.managerKills,assists:u.managerAssists,taken:u.managerTaken,healing:u.managerHealing})),obs:obsOut()}}
 // Kết trận (16/12): hạ địch cuối → 0,65 s chậm lại + chớp sáng, bảng Thắng/Thua (showEnd của engine, bỏ dòng "Bấm để xem kết quả"),
 // (16/12 sau góp ý: chỉ giữ chữ Thắng/Thua + dòng phụ, thẻ Công đầu chuyển sang màn tổng kết) đủ 2 s thì màn mực phủ dần rồi mới gửi BQ60_RESULT. Số liệu chụp ngay lúc G.over nên các nhịp sau không đổi kết quả. Bấm/Enter khi bảng hiện: sang tổng kết ngay.
 function result(){if(reported||!input||!G.over)return;const now=performance.now();
  if(fast){reported=true;send({type:'BQ60_RESULT',result:chupKetQua()});return}
  if(!endSeq){
   const snap=chupKetQua();
   // Chỉ giữ vị trí sau khi chụp biên nhận, không dừng nhịp idle hay dư chấn. Quân gục vẫn phát hết hoạt ảnh ngã.
   const standing=G.units.filter(u=>!u.ghost&&u.st!=='dead'&&u.hp>0&&u.spr&&u.S?.idle?.tex?.length)
    .map(u=>({u,x:u.x,y:u.y,face:u.face,since:u.an==='idle'?u.anT:G.t}));
   endSeq={t0:now,snap,standing,quick:daBoQua,plate:false,fade:0};
   drawAll(0);
   if(!endSeq.quick){chopEl.className='';void chopEl.offsetWidth;chopEl.className='on'}}
  const el=now-endSeq.t0;if(!endSeq.plate&&el>=(endSeq.quick?0:END_PLATE)){endSeq.plate=true;try{showEnd()}catch(e){console.warn(e)}}
  if(!endSeq.fade&&el>=END_WAIT)endSeq.fade=el;if(endSeq.fade){ketMan.className='on';if(el>=endSeq.fade+END_FADE){reported=true;send({type:'BQ60_RESULT',result:endSeq.snap})}}}
 // Iframe nạp sẵn trong #combat-layer[hidden] (display:none) có innerWidth = 0: fit() đặt root.scale = 0, drawAll tính G.cx = 0/0 = NaN,
 // lerp (và bản sao camera riêng của lớp camera tự khung) giữ NaN mãi nên world.pivot = NaN: cả sân (nền + người) không vẽ, chỉ còn HUD ("sân đen").
 // Khi khung chưa có kích thước thì bỏ qua vẽ (lúc đó không có trận nào chạy: trận nạp sẵn đang G.paused, trận quản lý chỉ chạy khi lớp trận hiện) để camera không bao giờ nhận NaN.
 const engineDraw=drawAll;
 drawAll=function(dt){
  if(!(innerWidth>0&&innerHeight>0&&root.scale.x>0&&app.screen.width>0))return;
  if(!G.over||!endSeq)return engineDraw(dt);
  for(const {u,x,y,face,since} of endSeq.standing){
   u.x=x;u.y=y;u.face=face;
   if(u.st!=='idle')setSt(u,'idle',6);
   u.jump=u.rot=u.lunge=u.lungeG=u.pz=u.xf=u.flashA=0;
   u.an='idle';u.anT=since;
  }
  engineDraw(dt);
  // Các chiêu có thể thay sprite sau sprFrame. Giữ đúng vòng idle và bỏ dư ảnh động tác cũ.
  for(const {u,x,y,face,since} of endSeq.standing){
   if(u.c.destroyed)continue;
   const s=u.spr,A=u.S.idle,k=viewScale(y);
   u.c.position.set(x,y);u.c.scale.set(k*face,k);u.c.rotation=0;
   u.c.visible=s.visible=s.renderable=true;u.c.alpha=s.alpha=1;
   u.sp2.alpha=u.sp3.alpha=u.sfl.alpha=0;
   if(!window.BQKhe?.endPose(u)){
    const i=Math.floor((G.t-since)*A.n/A.dur)%A.n||0;
    s.texture=A.tex[i];
    s.anchor.set(A.ax?.[i]??A.px??A.pivot.x,A.by?.[i]??A.pivot.y);
    s.scale.set(u.sk*A.rel*(A.rs?.[i]??1));
   }
   s.position.set(0,0);s.rotation=0;u.an='idle';
  }
 };
 // Nút »/menu "Bỏ qua tới kết quả" đặt G.skip; ×1/×2 đặt G.speed. Mô phỏng luôn chạy bước cố định 1/30 s với G.speed = 1, G.skip = 0
 // (cùng chuỗi ngẫu nhiên runSeeded nên kết quả y như xem thường); cầu nối tự đổi tốc độ thành số bước. Bỏ qua: chạy bước theo ngân sách400ms mỗi khung (150ms ở chế độ đối chiếu)
 // tới khi xong trận (giữ cùng cập nhật lunge/tiêu điểm solo mà điểm ngắm và cinematic của mô phỏng đang đọc), hiện lớp "Đang tính kết quả…". HUD vẽ với tốc độ/bỏ qua người chơi chọn để nút ×2 sáng đúng.
 let endSeq=null,daBoQua=false,introTruoc=0;const END_PLATE=750,END_WAIT=2000,END_FADE=420;
 // Biên nhận đã chụp thì máu đứng yên: hồi, cháy và đòn còn bay trong lúc hiện băng không cộng trừ hay hạ ai nữa, HUD khớp với bảng kết quả.
 {const het=()=>!!input&&!!endSeq&&!!G.over,h=heal,d=dot,o=hurt,k=kill;kill=function(){if(!het())return k.apply(this,arguments)};heal=function(){if(!het())return h.apply(this,arguments)};dot=function(){if(!het())return d.apply(this,arguments)};hurt=function(){if(!het())return o.apply(this,arguments)}}
 const ketMan=document.createElement('div');ketMan.id='bq-ket-man';const chopEl=document.createElement('div');chopEl.id='bq-chop';
 const khaiEl=document.createElement('div');khaiEl.id='bq-khai';khaiEl.innerHTML='<b>KHAI CUỘC</b>';khaiEl.setAttribute('aria-hidden','true');
 {const st=document.createElement('style');st.textContent=`
 #bq-ket-man{position:fixed;inset:0;z-index:2147482000;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,#0c080640 0%,#0c0806e6 85%);transition:opacity .42s ease-in}
 #bq-ket-man.on{opacity:1}
 #bq-chop{position:fixed;inset:0;z-index:2147481900;pointer-events:none;opacity:0;background:radial-gradient(circle at center,#fff6dccc 0%,#ffe2a055 35%,#0000 70%)}
 #bq-chop.on{animation:bqChop .6s ease-out}
 @keyframes bqChop{0%{opacity:0}12%{opacity:1}100%{opacity:0}}
 #bq-khai{position:fixed;inset:0;z-index:2147481800;pointer-events:none;display:none;align-items:center;justify-content:center}
 #bq-khai.on{display:flex}
 #bq-khai b{font:italic 700 clamp(48px,9vw,150px)/1 serif;letter-spacing:.12em;color:#b8322a;-webkit-text-stroke:3px #f3e8d0;paint-order:stroke fill;text-shadow:0 6px 18px #0009;animation:bqKhai 1.1s cubic-bezier(.2,.9,.3,1) forwards}
 @keyframes bqKhai{0%{opacity:0;transform:scale(1.8)}18%{opacity:1;transform:scale(1)}70%{opacity:1;transform:scale(1.04)}100%{opacity:0;transform:scale(1.12)}}
 @media(prefers-reduced-motion:reduce){#bq-chop.on{animation:none}#bq-khai b{animation-duration:.01s}#bq-ket-man{transition:none}}
 `;document.head.append(st)}
 document.body.append(khaiEl,chopEl,ketMan);khaiEl.addEventListener('animationend',()=>{khaiEl.className=''});
 {const goc=showEnd;showEnd=function(){if(!input)return goc.apply(this,arguments);if(G.endPh>=1)return;const r=goc.apply(this,arguments);const k=HUD.end.children,i=k.findIndex(x=>typeof x.text==='string'&&x.text.includes(' · '));if(i>=0)for(let j=i+1;j<k.length;j++)k[j].visible=false;return r}}
 {const goc=showResult;showResult=function(){if(!input)return goc.apply(this,arguments);if(endSeq&&!endSeq.fade)endSeq.fade=performance.now()-endSeq.t0}}
 let skipping=false;const view={speed:1,skip:0},engineHud=drawHud;
 const nenBQ=document.createElement('div');nenBQ.id='bq-skip-bg';nenBQ.innerHTML='<div class="scramble" aria-hidden="true"><i>◆</i><i>◆</i><b>✦</b></div><span role="status">Đang giao đấu…</span>';
 const motion=document.createElement('style');
 motion.textContent=`
 #bq-skip-bg .scramble{position:absolute;left:50%;top:50%;width:min(65vw,680px);height:min(24vw,230px);transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:space-between;filter:drop-shadow(0 6px 5px #2b1607a8)}
 #bq-skip-bg .scramble i{display:grid;place-items:center;width:28%;aspect-ratio:1;border-radius:50%;border:4px solid #ffdc8e;background:radial-gradient(#f6df8c,#0e5848 63%);font:800 42px serif;color:#ffefad;animation:bqCharge .56s infinite alternate cubic-bezier(.45,0,.75,1)}
 #bq-skip-bg .scramble i:last-of-type{background:radial-gradient(#fff3b2,#8e311c 63%);animation-name:bqCounter}
 #bq-skip-bg .scramble img{width:100%;height:100%;border-radius:50%;object-fit:cover}
 #bq-skip-bg .scramble b{position:absolute;left:50%;top:45%;font:900 min(16vw,165px)/1 serif;color:#fff6bb;text-shadow:0 0 30px #ff7d16;animation:bqSpark 1.12s infinite}
 @keyframes bqCharge{0%{transform:translate(0,5%) rotate(-14deg)}85%,100%{transform:translate(90%,-4%) rotate(12deg)}}
 @keyframes bqCounter{0%{transform:translate(0,-6%) rotate(15deg)}88%,100%{transform:translate(-90%,4%) rotate(-12deg)}}
 @keyframes bqSpark{0%,30%,72%,100%{opacity:0;transform:translate(-50%,-50%) scale(.2)}48%,54%{opacity:1;transform:translate(-50%,-50%) scale(1.4) rotate(62deg)}}
 @media(prefers-reduced-motion:reduce){#bq-skip-bg .scramble>*{animation:none!important}#bq-skip-bg .scramble b{transform:translate(-50%,-50%)}}
 `;document.head.append(motion);
 {const st=document.createElement('style');st.textContent='#bq-skip-bg{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;background:#1b1612 url(skip-bg.webp) center/contain no-repeat;pointer-events:none}#bq-skip-bg span{position:absolute;left:50%;transform:translateX(-50%);top:calc(50% + min(14vw,130px,28vh));white-space:nowrap;font:700 clamp(15px,min(2.4vw,4vh),31px)/1.45 "Segoe UI",Arial,sans-serif;color:#f4e6c8;padding:.5em 1.6em;border-radius:999px;background:rgba(27,22,18,.55);border:1px solid rgba(244,230,200,.45);text-shadow:0 2px 6px #000;animation:bqNhip 1.2s ease-in-out infinite alternate}@keyframes bqNhip{from{opacity:.65}to{opacity:1}}';document.head.append(st)}
 document.body.append(nenBQ);let shownAt=null;
 const nenBat=on=>{
  if(on&&shownAt===null){
   shownAt=performance.now();
   nenBQ.querySelectorAll('i').forEach((el,i)=>{
    const dau=input?.teams[i]?.[0],key=dau?.unitTypeId,mat=dau?.face|0;
    if(key&&/^[a-z0-9_]+$/i.test(key)){
     const im=new Image();im.alt='';im.src='../pc/son-ha/v6b/portraits/512/'+(dau.heroId==='bui-khe'||dau.heroId==='vd-'+key?dau.heroId:key+(mat>1?'_'+mat:''))+'.webp';el.replaceChildren(im);
    }
   });
  }
  if(!on)shownAt=null;
  nenBQ.style.display=on?'flex':'none';
 };
 {const im=new Image();im.src='skip-bg.webp'}   // nạp sẵn để lúc bấm » hiện ngay
 drawHud=function(){if(!input)return engineHud();const s=G.speed,k=G.skip;G.speed=view.speed;G.skip=view.skip;try{return engineHud()}finally{G.speed=s;G.skip=k}};
 tick=function(dt){phase=1;if(!input)return engineTick(dt);if(paused||(preparingToken&&preparingToken===startedToken&&!fast)){drawAll(0);return}
  if(holdForField())return;
  if(G.skip&&!G.over){skipping=true;G.intro=0}if(G.over&&shownAt!==null&&performance.now()-shownAt<850)return;if(G.over&&shownAt!==null){world.visible=true;if(HUD.top)HUD.top.visible=true;nenBat(false);skipping=false;view.skip=0;drawAll(0);result();return}if(G.over)skipping=false;
  if(G.over&&endSeq&&!reported){const cham=!endSeq.quick&&performance.now()-endSeq.t0<650?.3:1;acc+=Math.min(.1,dt)*cham;const n=Math.min(8,Math.floor(acc*30));acc-=n/30;if(n)runSeeded(()=>{for(let i=0;i<n;i++)engineTick(1/30)});else drawAll(0);result();return}
  const speed=fast?1:Math.max(1,G.speed||1);G.speed=1;G.skip=0;view.speed=speed;view.skip=skipping?1:0;
  if(skipping){daBoQua=true;const t0=performance.now(),nhanh=window.BQ_SKIP_NHANH!==0;nenBat(true);
   // Bỏ qua nhanh (09/12): trong lúc tính không vẽ sân, không sinh hạt trang trí (BQ_VFX_TAT, rút VR không seed nên không đổi kết quả), ẩn world; mỗi đợt 400 ms
   // Lunge affects chest/projectile aiming; solo focus affects cinematic time. Keep those updates even with painting suppressed.
   const veGoc=drawAll,vfxGoc=window.BQ_VFX_TAT;if(nhanh){drawAll=window.BQSkipSimulationStep||veGoc;window.BQ_VFX_TAT=1;world.visible=false;if(HUD.top)HUD.top.visible=false;if(HUD.flash)HUD.flash.alpha=0}
   try{runSeeded(()=>{while(!G.over&&performance.now()-t0<(nhanh?32:24))engineTick(1/30)})}finally{if(nhanh){drawAll=veGoc;window.BQ_VFX_TAT=vfxGoc}}
   if(G.over&&performance.now()-shownAt<850)return;if(G.over){skipping=false;view.skip=0;world.visible=true;if(HUD.top)HUD.top.visible=true;nenBat(false);drawAll(0)}else if(nhanh)drawHud();G.speed=speed;result();return}
  if(nenBQ.style.display!=='none')nenBat(false);
  acc+=Math.min(.1,dt)*speed;let steps=fast?60:Math.min(8,Math.floor(acc*30));if(!fast)acc-=steps/30;const blend=smooth&&!fast&&!G.paused&&speed===1;
  runSeeded(()=>{
   for(let i=0;i<steps&&!G.over;i++){
    if(blend&&i===steps-1)rememberPose();
    engineTick(1/30);
   }
  });
  if(blend&&!G.over)phase=cl(acc*30);
  if(introTruoc>0&&!(G.intro>0)&&!G.over&&!fast){khaiEl.className='';void khaiEl.offsetWidth;khaiEl.className='on'}introTruoc=G.intro||0;
  G.speed=speed;result()};
 addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin)return;try{if(e.data?.type==='BQ60_START'&&ready){syncTicker();start(e.data.input,e.data.fast)}else if(e.data?.type==='BQ60_PAUSE')paused=true;else if(e.data?.type==='BQ60_RESUME')paused=false;else if(e.data?.type==='BQ60_FAST')fast=!!e.data.fast;else if(e.data?.type==='BQ60_WARM'&&ready&&Array.isArray(e.data.keys))prepareArena(e.data.keys,e.data.preview,false).catch(e=>console.warn('Nạp sẵn đội bỏ qua',e))}catch(error){send({type:'BQ60_ERROR',message:error.message})}});
 // Tham số can lấy từ đội hình do V6B gửi khi tạo iframe.
 if(window.BQArt?.need?.size&&window.frameElement&&parent.document.querySelector('.v6Boot')
    &&canWarm()&&!VFXOPT.nhe&&!navigator.connection?.saveData&&!parent.arenaGpuLow){
  const init=setInterval(()=>{
   if(ready||!parent.document.querySelector('.v6Boot')){clearInterval(init);return}
   if(typeof app==='undefined'||!app?.renderer?.gl||typeof SPR==='undefined')return;
   clearInterval(init);
   earlySheets([...BQArt.need]).catch(e=>console.warn('[warm-early]',e));
  },80);
 }
 const timer=setInterval(()=>{if(typeof G!=='undefined'&&G?.units?.length&&typeof app!=='undefined'&&window.BQCharacterArtReady){ready=true;G.paused=true;for(const d of document.querySelectorAll('dialog'))if(d.open)d.close();clearInterval(timer);send({type:'BQ60_READY'})}},50);
 // Khung trận nạp sẵn nằm trong #combat-layer[hidden] (display:none, 0x0) suốt lúc ở Phủ. Ticker Pixi vẫn chạy 60 hình/giây
 // nên tiến trình GPU phình dần (đo Edge headless 17/12/2026: 560–800 MB, có lúc 3,8 GB rồi crash; bỏ khung trận còn 246 MB).
 // Từ lúc Pixi khởi tạo (cả trước READY: lần vẽ đầu trong khung ẩn đơ Phủ ~0,6–1 s): khung không có kích thước thì dừng ticker, hiện lại thì chạy tiếp. Không đụng mô phỏng (trận chỉ chạy khi lớp trận hiện).
 const syncTicker=()=>{if(typeof app==='undefined'||!app?.ticker)return;let on=innerWidth>0&&innerHeight>0;try{const fe=window.frameElement;if(fe)on=fe.getClientRects().length>0}catch{}/* khung đã từng hiện vẫn giữ innerWidth cũ khi bị display:none */if(on&&!app.ticker.started)app.ticker.start();else if(!on&&app.ticker.started)app.ticker.stop()};
 // Khung ẩn: dừng ticker ngay khi Pixi khởi tạo xong, đừng chờ vòng 500 ms (bị nghẽn lúc nạp) — lần vẽ đầu sau khi dựng cảnh tốn ~1 s luồng chính của Phủ. Lần vẽ đó dời sang lúc vào trận.
 const hiddenFrame=()=>{try{const fe=window.frameElement;return !!fe&&!fe.getClientRects().length}catch{return false}};
 if(typeof app!=='undefined'&&app?.ticker){if(hiddenFrame())app.ticker.stop()}
 else if(window.PIXI?.Application){const init=PIXI.Application.prototype.init;PIXI.Application.prototype.init=async function(...args){const r=await init.apply(this,args);if(hiddenFrame())this.ticker?.stop();return r}}
 addEventListener('resize',syncTicker);addEventListener('message',()=>setTimeout(syncTicker,0));let nhip=0;setInterval(()=>{if(typeof app==='undefined'||!app?.ticker?.started||++nhip%4===0)syncTicker()},500);   // đang chạy thì soi thưa: getClientRects bắt trang Phủ xếp lại bố cục, ~6 ms một lần
 // Quân sư đoán ván sau (V6B): đánh ngầm một ván trong khung ẩn, cùng seed và cùng bước 1/30 s như ván thật.
 // Không vẽ, không tiếng, không gửi BQ60_RESULT. alive() trả false thì bỏ dở ngay; ván thật vào sau tự dựng lại từ đầu.
 async function trial(payload,alive){
  if(!ready||input&&!G.over)return null;
  const frame=()=>new Promise(r=>parent.requestAnimationFrame(r));
  // Nhường luồng cho bàn phím, chuột và vẽ giữa các đợt 8 ms. Chỉ ưu tiên nền cho sân ẩn.
  const next=hiddenFrame()&&parent.scheduler?.postTask
   ?()=>parent.scheduler.postTask(()=>{},{priority:'background'}):frame;
  await Promise.all([window.BQKhe?.load(payload),window.BQArt?.ensure(payload.teams.flat().map(f=>f.unitTypeId))]);
  await frame();if(!alive())return null;
  const quiet=fn=>{const c=window.BQAmThanh?.cfg,on=c?.bat;if(c)c.bat=false;try{return fn()}finally{if(c)c.bat=on}};
  await quiet(()=>start(payload,true));
  const mine=()=>startedToken===payload.token&&input===payload;
  try{
   while(mine()&&!G.over&&G.clock<600){
    await next();if(!alive()||!mine())return null;
    const draw=drawAll,hud=drawHud,vfx=window.BQ_VFX_TAT,t0=performance.now();
    drawAll=window.BQSkipSimulationStep||draw;drawHud=()=>{};window.BQ_VFX_TAT=1;
    try{quiet(()=>runSeeded(()=>{while(!G.over&&performance.now()-t0<8)engineTick(1/30)}))}finally{drawAll=draw;drawHud=hud;window.BQ_VFX_TAT=vfx}
   }
   return mine()&&['win','lose'].includes(G.over)?chupKetQua():null;
  }finally{if(mine()){reported=true;G.over||='lose';skipping=false;nenBat(false);
   // Pixi giữ mọi vật đã đổi trong danh sách chờ tới lần vẽ sau. Trận thử không vẽ nên phải tự xả, nếu không mỗi trận giữ lại ~8 MB.
   const rg=app.stage.renderGroup;for(const e of [rg.childrenRenderablesToUpdate,...Object.values(rg.childrenToUpdate)]){e.list.length=0;e.index=0}
  }}
 }
// Miếu giữa rừng. Chỉ nạp tranh khi Vân Du gửi trận chantinh.
// Trạng thái chiêu chỉ tiến qua unitTick, kể cả khi bấm tới kết quả.
let tranArt=null
async function loadPython(){
 if(tranArt)return
 const load=async file=>{
  const img=new Image()
  img.src=new URL('van-du/a/'+file,parent.document.baseURI).href
  await img.decode()
  return PIXI.Texture.from(img)
 }
 const [bg,bite]=await Promise.all(['vd-mieu-rung.webp','tran-tinh.webp'].map(load))
 const sheet=(tex,count)=>Array.from({length:count},(_,i)=>new PIXI.Texture({
  source:tex.source,frame:new PIXI.Rectangle(i*256%tex.width,Math.floor(i*256/tex.width)*256,256,256)
 }))
 tranArt={bg,frames:sheet(bite,25)}
}
function isPython(u){return input?.boss==='chantinh'&&u?.side===1&&u.fighterId==='vd-tran-tinh'}
function installPython(){
 const orig=unitTick,hit=hurt,damage=dot
 const mod=t=>isPython(t)&&t.solo?(t.solo.move==='open'?1.5:t.solo.move==='guard'?.85:1):1
 hurt=function(a,b,n,o){return hit(a,b,n*mod(b),o)}
 dot=function(b,n,a){return damage(b,n*mod(b),a)}
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 unitTick=function(u,dt){
 if(!isPython(u)||u.st==='dead'||G.over)return orig(u,dt)
 const a=G.units[0],t=G.clock
 const s=u.solo??={move:'rest',end:0,phase:1,next:8,tail:4,rush:0,bite:0,count:0,cc:0,far:0,breaks:0,coils:0,attacks:0,opened:0}
 if(!dt||a.st==='dead')return
 if(t>=30){s.timeout=true;G.over='lose';return}
 u.rage=0;u.tgt=a;u.face=a.x>u.x?1:-1;u.shield=Math.max(0,u.shield-dt);u.hurtT=Math.max(0,u.hurtT-dt)
 const state=(k,d)=>{s.move=k;s.end=t+d}
 const strike=(rate,range,push=0)=>{
 if(gap(a,u)>range)return false
 const hp=a.hp,shield=a.shield,barrier=a.managerShield||0
 s.snap=t+.21;hurt(u,a,u.d.attack*rate,{kb:0})
 s.attacks++
 s.block=(s.block||0)+Math.max(0,barrier-(a.managerShield||0))+(shield>0?Math.max(0,hp-a.hp):0)
 if(push)a.x=Math.min(1780,Math.max(140,a.x+u.face*push))
 return true}
 const walk=(speed,x=a.x,y=a.y,stop=152)=>{
 const d=Math.hypot(x-u.x,y-u.y),q=Math.max(0,Math.min(speed*dt,d-stop))/Math.max(d,1)
 u.x+=(x-u.x)*q;u.y+=(y-u.y)*q}
 const grab=s.move==='warn'||s.move==='hold'
 if(grab){
 s.heal+=Math.max(0,a.hp-s.hp);s.hp=a.hp
 const cc=u.stun>0&&t>=s.cc
 if(s.base-u.hp>=u.max*.04||s.block+s.heal>=a.max*.04||cc){
 if(cc)s.cc=t+3
 u.stun=0;s.breaks++;s.opened=t;state('open',2);return
 }}
 if(u.stun>0){
 if(t>=s.cc){s.cc=t+3;s.until=t+Math.min(.6,u.stun)}
 u.stun=0}
 if(t<s.until&&!grab){s.end+=dt;return}
 if(s.move==='hold'){a.x=s.ax;a.y=s.ay}
 if(s.move==='warn')walk(1300,s.tx,s.ty,120)
 if(s.move==='rush')walk(2650,s.tx,s.ty)
 if(t<s.end)return
 const phase=s.phase===2
 switch(s.move){
 case 'warn':if(gap(u,a)>270){state('open',1.5);return}
 s.ax=a.x;s.ay=a.y;s.pulse=0
 case 'hold':strike([.7,1,1.6][s.pulse++],Infinity);s.hp=a.hp;state(s.pulse===3?'rest':'hold',1);return
 case 'wind':strike(phase?.75:1,234);s.count++;state(phase?'second':'rest',phase?.3:.25);return
 case 'second':strike(.55,234);state('rest',.25);return
 case 'sweep':strike(1.5,315,125);s.swipe=t+.2;s.tail=t+7;state(phase?'back':'rest',phase?.6:.3);return
 case 'back':strike(.8,360);state('rest',.3);return
 case 'aim':s.tx=a.x;s.ty=a.y;state('rush',.4);return
 case 'rush':s.rush=t+4;state(strike(1.2,230)?'rest':'open',gap(a,u)<=230?.25:1);return
 case 'shed':s.phase=2;break
 case 'guard':s.count=0;break
 }
 s.move='rest';if(s.phase===1&&u.hp<=.45*u.max){state('shed',.9);return}
 if(t>=s.next){s.next+=12;s.coils++;s.tx=a.x;s.ty=a.y;s.base=u.hp;s.heal=s.block=0;s.hp=a.hp;state('warn',1.2);return}
 if(!phase&&s.count>=2){state('guard',1);return}
 const d=gap(a,u)
 if(d>205){s.far+=dt;if(s.far>=1&&t>=s.rush){s.far=0;state('aim',.5);return}walk(395);return}
 s.far=0
 if(t>=s.tail){state('sweep',.7);return}
 if(t>=s.bite){s.bite=t+1.6;state('wind',.35)}
 }
 const draw=unitDraw
 const names={guard:'Vảy đá',sweep:'Quét sân miếu',aim:'Trườn đuổi',warn:'Ba vòng đoạt mạng',open:'Lộ bụng',shed:'Lột xác'}
 unitDraw=function(u,dt){
  draw(u,dt)
  if(!isPython(u)||!tranArt||!u.spr)return
  const {bg,frames}=tranArt
  if(!u.tranView){
   const scene=new PIXI.Sprite(bg)
   scene.width=1920;scene.height=1080;L.under.addChildAt(scene,0)
   const sprite=new PIXI.Sprite(frames[0]);sprite.anchor.set(.5,.875);u.c.addChild(sprite)
   const fx=new PIXI.Graphics();L.txt.addChild(fx)
   const label=new PIXI.Text({text:'',style:{fontFamily:'Arial',fontSize:27,fontWeight:'bold',fill:0xffefbf,stroke:{color:0x2b140d,width:6}}})
   label.anchor.set(.5,1);L.txt.addChild(label)
   u.tranView={sprite,fx,label,scene}
  }
  const {sprite,fx,label}=u.tranView
  for(const z of [u.spr,u.sp2,u.sp3,u.sfl,u.mesh,u.flash])if(z)z.renderable=false
  const s=u.solo||{},m=s.move,t=G.clock,a=G.units[0],dead=u.st==='dead'
  // Sheet AutoSprite quay phải lúc thủ, xoay đầu sang trái ở khung 10.
  // Khớp cú cắn với tick gây sát thương, không phụ thuộc tốc độ hiển thị.
  let pose=-1
  const remain=s.end-t
  if(dead)pose=17
  else if(m==='wind'||m==='second')pose=Math.min(13,Math.max(5,14-Math.ceil(remain*26)))
  else if(t<s.snap)pose=14+Math.floor((t-s.snap+.21)*22)
  else if(m==='rush'||m==='hold')pose=14
  else if(m==='warn'||m==='aim'||m==='shed')pose=8
  else if(m==='open')pose=16
  const facing=pose>=10?-1:1
  sprite.texture=pose<0?frames[[0,1,2,3,4,5,6,7,6,5,4,3,2,1][Math.floor(t*7)%14]]:frames[pose]
  const size=845/sprite.texture.width
  sprite.scale.set(facing*size,size)
  sprite.x=-183+(pose>=12&&pose<=16?88:0)
  sprite.tint=u.hurtT>.05?0xff9b87:m==='open'?0xffdfad:m==='guard'?0x8799a7:s.phase===2?0x86c4de:0xffffff
  sprite.alpha=dead?Math.max(0,1-u.t*.9):1
  u.bar.pivot.set(-65,66);u.rg.x=u.x+62;u.sh.x=u.x+62
  const k=HUD.cards?.find(k=>k.u===u)
  if(k?.p){k.p.texture=frames[0];k.p.width=k.p.height=78;k.p.scale.x=-Math.abs(k.p.scale.x);k.p.anchor.set(.5);k.p.position.set(0,0)}
  fx.clear();label.visible=!dead&&!G.over
  if(!label.visible)return
  label.text=names[m]||(['wind','second'].includes(m)?'Mổ chớp':'')|| (m==='hold'?'Siết '+s.pulse+'/3':'')
  label.position.set(u.x+60,u.y-390)
  if(m==='warn'||m==='aim'){
   const r=m==='aim'?72:132
   fx.ellipse(s.tx,s.ty,r,r*.32).fill({color:0x9f130b,alpha:.18}).stroke({color:0xffc25d,width:4})
  }
  if(m==='hold'){
   for(let j=0;j<s.pulse;j++){
    const y=a.y-58-44*j
    fx.ellipse(a.x,y,76,14).stroke({color:0x291919,width:19})
    fx.ellipse(a.x,y,76,14).stroke({color:0xc59148,width:9})
   }
  }
  if(m==='sweep'||m==='back'||t<s.swipe){
   const q=Math.max(0,Math.min(1,1-(s.end-t)/(m==='sweep'?.7:.6)))
   const x=u.x+70,y=u.y-12,z=m==='back'?1-q:q
   const ex=x+240-510*z,ey=y-115*Math.sin(z*Math.PI)
   for(const [color,width] of [[0x211b15,30],[0xa1773c,19],[0x463321,10]])
    fx.moveTo(x,y).quadraticCurveTo(x+205,y-50,ex,ey).stroke({color,width,cap:'round'})
  }
  if(m==='open'&&s.opened&&t-s.opened<.55){
   const q=(t-s.opened)/.55
   fx.circle(a.x,a.y-120,35+q*175).stroke({color:0xffdb74,width:6,alpha:1-q})
  }
  if(m==='shed')fx.ellipse(u.x+58,u.y-42,125,32).stroke({color:0xe0dbbc,width:12,alpha:.65})
 }
}
installPython()
// Vân Du – mỗi trận giữ bộ đếm riêng. Kiểm điều kiện sau từng tick cả khi tua.
const wildSheets=new Map()
let encounter=null
async function loadWild(payload){
 const key=payload.boss
 if(wildSheets.has(key))return
 const load=async file=>{
  const img=new Image()
  img.src=new URL('van-du/a/'+file,parent.document.baseURI).href
  await img.decode()
  return PIXI.Texture.from(img)
 }
 const [bg,atlas]=await Promise.all([load('san-'+key+'.webp'),load('boss-'+key+(["xaccao","tiengga","khe3","chiendan"].includes(key)?'.webp':'.png'))])
 const frames=Array.from({length:25},(_,i)=>new PIXI.Texture({source:atlas.source,frame:new PIXI.Rectangle(i%5*256,Math.floor(i/5)*256,256,256)}))
 const khe=key==='khe3'?await load('../../portraits/128/bui-khe.webp'):null
 wildSheets.set(key,{bg,frames,khe})
}
function buildParty(payload,teams){
 const uneven=!!payload.boss&&teams[0].length!==teams[1].length
 const mode=uneven?'2v2':payload.mode
 if(uneven&&!BQ_MODE_DATA[mode])BQ_MODE_DATA[mode]={...JSON.parse(JSON.stringify(BQ_MODE_DATA['5v5'])),teamSize:2,label:'Vân Du'}
 ensureMode(mode);BQModes.set(mode)
 // Bộ kiểm lưới yêu cầu hai bên bằng nhau. Ô đệm chỉ ở bước kiểm, không tạo quân trong engine.
 const pad='vd-empty-slot'
 if(uneven)teams.find(x=>x.length===1).push({fighterId:pad,unitTypeId:'nongbinh',row:0,col:0,skillUpgrades:{},tactics:{behavior:'team'}})
 BQStats.setBattleSetup({mode,teams,teamTactics:payload.teamTactics||[{preset:'balanced'},{preset:'balanced'}]})
 if(!uneven)return engineBuild()
 // Chỉ thay bản đọc trong lần build đồng bộ này, trả getter gốc kể cả khi gặp lỗi.
 const prop=Object.getOwnPropertyDescriptor(BQStats,'battleSetup')
 const setup=BQStats.battleSetup
 setup.teams=setup.teams.map(team=>team.filter(f=>f.fighterId!==pad))
 Object.defineProperty(BQStats,'battleSetup',{configurable:true,value:setup})
 try{return engineBuild()}finally{Object.defineProperty(BQStats,'battleSetup',prop)}
}
const standing=u=>u.hp>0&&u.st!=='dead'&&!u.ghost
function beginWild(payload){
 const key=payload.boss
 encounter=null
 if(!key||key==='chantinh')return
 const friends=G.units.filter(u=>!u.side),foes=G.units.filter(u=>u.side)
 encounter={key,friends,foes,limit:parent.BQGame60.VD.bosses[key].seconds,hits:[],damage:[],phase:'',until:0}
 foes.forEach((u,i)=>{
  u.wild={next:i?3.4:1.75,index:i,pose:0}
  if(key==='chiendan'){u.x=1120+i*245;u.y=705+i*127}
 })
}
function checkWild(){
 if(!encounter)return
 const {key,friends,foes,limit,hits}=encounter
 const expired=G.clock>=limit
 if(!friends.every(standing)){G.over='lose';return}
 if(foes.every(u=>!standing(u))||key==='tiengga'&&expired||key==='xaccao'&&hits.length>=3||key==='khe3'&&foes[0].hp<=.3*foes[0].max)G.over='win'
 else if(expired)G.over='lose'
}
function trackWild(a,b,amount,direct){
 if(!encounter||!b?.wild||!encounter.friends.includes(a)||amount<=0)return
 const {key,damage,hits}=encounter,t=G.clock
 if(key==='khe3')damage.push({a,t,amount})
 if(key==='xaccao'&&direct&&t<24&&t%6>=2&&hits.length<3&&(!hits.length||Math.floor(hits[hits.length-1]/6)<Math.floor(t/6))){
  hits.push(t);b.hp=b.max*(3-hits.length)/3
 }
}
function installWild(){
 const normal=unitTick,draw=unitDraw,hit=hurt,dotHit=dot
 hurt=function(a,b,n,o){
  if(!b?.wild)return hit(a,b,n,o)
  if(encounter.key==='xaccao'){trackWild(a,b,n,!o?.managerReflected);return}
  const hp=b.hp
  const out=hit(a,b,n*(b.wild.rest>G.clock?1.45:1),o)
  trackWild(a,b,hp-b.hp,true);return out
 }
 dot=function(b,n,a){
  if(!b?.wild)return dotHit(b,n,a)
  if(encounter.key==='xaccao')return
  const hp=b.hp,out=dotHit(b,n,a)
  trackWild(a,b,hp-b.hp,false);return out
 }
 unitTick=function(u,dt){
  if(!u.wild||u.st==='dead')return normal(u,dt)
  if(!dt||G.over||G.clock>=encounter.limit)return
  const {key,friends,damage}=encounter,t=G.clock,s=u.wild
  let target=friends[0]
  if(key==='khe3'){
   while(damage.length&&damage[0].t<t-4)damage.shift()
   const dealt=f=>damage.reduce((sum,d)=>sum+(d.a===f?d.amount:0),0)
   if(dealt(friends[1])>dealt(target))target=friends[1]
  }
  if(!standing(target))return
  u.hurtT=Math.max(0,u.hurtT-dt);u.shield=Math.max(0,u.shield-dt);u.rage=0
  u.tgt=target;u.face=target.x>u.x?1:-1
  const dist=Math.hypot(target.x-u.x,target.y-u.y)
  const move=(speed,gap)=>{
   const f=Math.min(speed*dt,Math.max(0,dist-gap))/Math.max(1,dist)
   u.x+=f*(target.x-u.x);u.y+=f*(target.y-u.y)
  }
  const strike=(mult,range)=>{
   if(dist<=range)hurt(u,target,u.d.attack*mult,{kb:0})
   s.flash=t+.32;s.victim=target
  }
  const wait=s.next-t
  s.label=''
  if(key==='chiendan'){
   if(wait<.85)s.label='Quật rễ'
   if(wait<=0){strike(1.25,Infinity);s.next=t+3.65}
   return
  }
  if(s.rest>t){s.label='Hụt hơi';return}
  if(key==='tiengga'){
   const step=s.step||0
   move(step===2&&wait<.4?1480:325,step===2?160:240)
   if(wait<.75)s.label=['Sóng thứ nhất','Sóng thứ hai','Ngoạm sóng'][step]
   if(wait<=0){
    strike([.82,.94,1.65][step],step===2?290:Infinity)
    s.step=(step+1)%3
    if(step===2){s.rest=t+1.65;s.next=t+3.1;s.lights=(s.lights||0)+1}
    else s.next=t+(step?1.2:.85)
   }
   return
  }
  if(key==='xaccao'){
   const phase=t%6,round=Math.floor(t/6)
   if(s.round!==round){s.round=round;u.x=target.x<960?1450:470;u.y=round%2?805:645}
   if(phase>=2)move(440,155)
   // Bóng giả đánh trước khi tan, bóng thật vồ rồi quật đuôi.
   const pulse=phase>=4.7?3:phase>=2.85?2:phase>=1.45?1:0
   if(pulse&&s.struck!==round*3+pulse){
    strike([0,1.25,1.65,1.25][pulse],Infinity)
    s.struck=round*3+pulse
   }
   s.label=(phase<2?'Đổi đèn':'Bóng thật')+' · '+encounter.hits.length+'/3'
   return
  }
  move(wait<.28?1550:415,155)
  if(wait<.75)s.label='Vồ · '+(target===friends[1]?'Bùi Khê':input.teams[0][0].name)
  if(wait<=0){
   strike(s.pounce?1.65:1,260)
   s.pounce=!s.pounce;s.next=t+(s.pounce?1.85:1.3)
  }
 }
 unitDraw=function(u,dt){
  draw(u,dt)
  if(u.wild&&encounter)drawWild(u)
 }
}

function drawWild(u){
 const e=encounter,{key,foes}=e,{bg,frames}=wildSheets.get(key),t=G.clock,s=u.wild
 const root=key==='chiendan',fox=key==='xaccao',fish=key==='tiengga'
 if(!e.scene){
  const scene=e.scene=new PIXI.Sprite(bg)
  scene.width=1920;scene.height=1080;L.under.addChildAt(scene,0)
  if(root){
   const tree=e.tree=new PIXI.Sprite(frames[0])
   tree.anchor.set(.5,.89);tree.position.set(1450,740);tree.scale.set(-2.15,2.15);L.under.addChild(tree)
  }
 }
 if(!s.view){
  const sprite=new PIXI.Sprite(frames[0])
  sprite.anchor.set(.5,fish?.694:fox?.85:.68)
  u.c.addChild(sprite)
  const fx=new PIXI.Graphics();L.under.addChild(fx)
  const label=new PIXI.Text({text:'',style:{fontFamily:'Arial',fontSize:26,fontWeight:'bold',fill:0xffefbf,stroke:{color:0x211507,width:6}}})
  label.anchor.set(.5,1);L.txt.addChild(label)
  const copies=fox?[-1,1].map(i=>{
   const copy=new PIXI.Sprite(frames[0]);copy.anchor.set(.5,.85);copy.alpha=.53;copy.tint=0xa3dbff
   L.under.addChild(copy);return copy
  }):[]
  s.view={sprite,fx,label,copies}
 }
 const {sprite,fx,label,copies}=s.view
 for(const z of [u.spr,u.sp2,u.sp3,u.sfl,u.mesh,u.flash])if(z)z.renderable=false
 const dead=!standing(u),remain=s.next-t,flash=s.flash>t
 let frame=Math.floor(t*8)%8
 if(flash)frame=15+Math.floor((t+.32-s.flash)*24)
 else if(fox)frame=Math.min(24,Math.max(0,Math.floor((t%6-1.55)*11)))
 else if(remain<.78)frame=6+Math.floor((.78-remain)*11)
 sprite.texture=frames[Math.min(24,frame)]
 sprite.visible=!root&&!dead
 sprite.tint=u.hurtT>.09?0xffbdb0:0xffffff
 const size=(fish?865:fox?715:820)/256
 sprite.scale.set(size);sprite.x=flash?-35:-142
 sprite.y=fish?-35+Math.sin(t*4)*14:0
 u.bar.pivot.set(root?0:-58,fox?48:root?-70:10)
 if(key==='khe3'){
  const friend=HUD.cards?.find(k=>k.u===e.friends[1])
  if(friend?.p)friend.p.texture=wildSheets.get(key).khe
 }
 const card=HUD.cards?.find(k=>k.u===u)
 if(card?.p){card.p.texture=frames[0];card.p.anchor.set(.5);card.p.position.set(0,0);card.p.width=card.p.height=83;card.p.scale.x=-Math.abs(card.p.scale.x)}
 fx.clear();label.visible=!dead&&!G.over
 label.position.set(u.x+50,u.y-(fish?435:fox?380:root?195:320))
 label.text=s.label||''
 if(fox){
  for(const [i,c] of copies.entries()){
   c.visible=!dead&&!G.over&&t%6<2
   c.texture=sprite.texture;c.scale.set(u.face*.96,.96)
   c.position.set(u.x+(i?1:-1)*218,u.y+(i?88:-108))
  }
 }
 if(dead||G.over)return
 if(root){
  const active=foes.filter(standing).sort((a,b)=>a.wild.next-b.wild.next)[0]
  if(active===u)e.tree.texture=frames[Math.max(0,Math.min(12,Math.floor((.92-remain)*13)))]
  // Mỗi rễ tách thành các nhánh thuôn nhọn. Dùng thời gian trận để cử động, không rút số từ RNG.
  const x=u.x,y=u.y,up=remain<.85?Math.sin(Math.max(0,remain)*3.69)*92:0
  const end=flash?s.victim.x:x-34
  const bark=u.hurtT>.06?0xc46642:0x604335
  const tendril=(point,width,seed)=>{
   const edges=[]
   for(let j=0;j<=26;j++){
    const f=j/26,[ax,ay]=point(f),[bx,by]=point(f+.002)
    const d=Math.hypot(bx-ax,by-ay)||1
    const radius=width*(1-f**2)*(.91+.12*Math.sin(j*1.65+seed))
    edges.push([ax,ay,(by-ay)/d*radius,(ax-bx)/d*radius])
   }
   const band=(a,b,color)=>{
    const at=([px,py,dx,dy],k)=>[px+k*dx,py+k*dy]
    const pts=edges.map(e=>at(e,a)).concat(edges.slice().reverse().map(e=>at(e,b)))
    fx.poly(pts.flat()).fill(color)
   }
   band(-1,1,0x1a1715);band(-.88,.87,0x392621);band(-.63,.56,bark)
   band(-.58,-.38,0xb48c67);band(.16,.34,0x362722)
   for(let j=3;j<23;j+=4){
    const [px,py,dx,dy]=edges[j]
    fx.moveTo(px-dx*.77,py-dy*.77).quadraticCurveTo(px+6,py+4,px+dx*.4,py+dy*.4).stroke({color:0x271d17,width:1.8})
   }
  }
  const stem=(f,j)=>[1453+(end-1453)*f+Math.sin(12*f+j)*18*f,724+(y-724)*f-(46+up+20*j)*Math.sin(Math.PI*f)+Math.sin(15*f+2*j)*14+j*19*f]
  for(const j of [-1,1,0]){
   tendril(f=>stem(f,j),j?15:24,j)
   const [px,py]=stem(.74,j)
   tendril(f=>[px-49*f+j*42*f,py+(y-py+11*j)*f-34*Math.sin(f*Math.PI)],11,j)
   const [lx,ly]=stem(.47,j)
   for(let i=0;i<5;i++)fx.ellipse(lx+Math.cos(i*5)*14,ly-8+i*3,8,4).fill(i%2?0x475329:0x829042)
  }
 }
 if(fish){
  // Thuyền đi trong dải nước xa sau ghềnh. Mỗi đợt hụt hơi mở thêm một quãng.
  const progress=Math.min(1,((s.lights||0)+Math.max(0,1-(s.next-t)/3.1)*.35)/4)
  const x=705+progress*910,y=487+2*Math.sin(t*3)
  fx.ellipse(x,y+5,39,3).fill({color:0xc9ebf6,alpha:.59})
  fx.moveTo(x-31,y-5).quadraticCurveTo(x,y+1,x+31,y-7).lineTo(x+19,y+4).lineTo(x-20,y+4).closePath().fill(0x30282a)
  fx.moveTo(x-15,y-1).lineTo(x-15,y-27).lineTo(x-4,y-27).stroke({width:2,color:0x261d19})
  fx.circle(x-5,y-21,15).fill({color:0xffb033,alpha:.32}).circle(x-5,y-21,6).fill(0xffe59b)
  fx.moveTo(x+2,y-4).quadraticCurveTo(x+9,y-19,x+20,y-4).fill(0x4f3c32)
  if(flash)fx.ellipse(s.victim.x,s.victim.y,75+(.32-s.flash+t)*400,25).stroke({color:0xb9f6fc,width:8,alpha:.8})
 }
 if(!fox&&remain<.7&&remain>0)fx.ellipse(u.tgt.x,u.tgt.y,76+remain*63,27).stroke({color:0xffb75c,width:5,alpha:.85})
}
installWild()


 window.BQ60Bridge={trial,prepareArena,get preparingToken(){return preparingToken},get input(){return input},get ready(){return ready},get startedToken(){return startedToken},get resultSent(){return reported},get initial(){return initial},get skipping(){return skipping},get skipped(){return daBoQua},get view(){return{...view}},start};
})();
