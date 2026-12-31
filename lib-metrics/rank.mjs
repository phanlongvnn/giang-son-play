// One table per weekly bracket. All scoring inputs come from published teams.
import '../pc/son-ha/v6b/rank-team.js'
import {opponent,force} from './opponents.mjs'
import {catalogue} from './opponent-index.mjs'
const Q=globalThis.BQGame60
const DAY=86400000,OFFSET=7*3600000
export const weekOf=now=>Math.floor((now+OFFSET+3*DAY)/(7*DAY))
export const schema=[
 'CREATE TABLE IF NOT EXISTS gs_pairing(uid TEXT PRIMARY KEY,day INTEGER,turn INTEGER,payload TEXT)',
 'CREATE TABLE IF NOT EXISTS gs_teams(w INTEGER,uid TEXT,pid TEXT UNIQUE,slot TEXT,name TEXT,n INTEGER,team TEXT,stamp TEXT,PRIMARY KEY(w,uid))',
 'CREATE TABLE IF NOT EXISTS gs_battles(w INTEGER,day INTEGER,uid TEXT,target TEXT,id TEXT UNIQUE,points INTEGER,report TEXT,at INTEGER,UNIQUE(w,uid,id),PRIMARY KEY(day,uid,target))',

 'CREATE TABLE IF NOT EXISTS gs_prizes(w INTEGER,uid TEXT,prize TEXT,done INTEGER,PRIMARY KEY(w,uid))'
]
function check(ok,message){if(!ok)throw Object.assign(Error(message),{status:422})}
const pick=a=>a[crypto.getRandomValues(new Uint32Array(1))[0]%a.length]
const D=Q.D,P=globalThis.GSVanDuData.P,M=D.config.proposed.management60Runtime.seasonManagement
const has=(dict,key)=>typeof key==='string'&&Object.hasOwn(dict,key)
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max
const list=(v,n)=>Array.isArray(v)&&v.length<=n
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
function fields(v,keys){
 check(record(v)&&Object.keys(v).every(k=>keys.includes(k)),'Dữ liệu PvP không hợp lệ. Hãy tải lại game và đăng đội.')
}
function fighter(u,i,size,season){
 fields(u,['source','extended','key','row','col','captain','heroId','xp','age','growth','baseDelta','form','kills','years','talent','talent2','upgrades','extraPicks','stats','legacy','marks','tonics','tactic'])
 const {key,row,col,captain,heroId,age,xp,growth,baseDelta,form,talent,talent2,kills,years,upgrades,stats,legacy,tonics,marks,tactic,extraPicks}=u
 check(has(D.units,key)&&integer(row,0,2)&&integer(col,0,2)&&typeof captain==='boolean','Loại quân hoặc ô không hợp lệ.')
 const need=(ok,msg)=>check(ok,D.units[key].displayName+' · '+msg)
 need(typeof u.source==='string'&&u.source.length>0&&u.source.length<=96&&typeof u.extended==='boolean','Thiếu mã quân.')
 need(integer(age,16,u.extended?62:52)&&Number.isFinite(xp)&&xp>=0&&xp<=Q.xpAt(60)&&integer(years,0,Math.min(age-16,season-1))&&integer(kills,0,100),'Sai tuổi, kinh nghiệm, thâm niên hoặc sao.')
 need(Number.isFinite(form)&&form>=-M.expansion.formLimit&&form<=0,'Sai phong độ.')
 const ranks=['THE','LUC','THU','TOC'],base=Object.keys(D.units[key].baseStats)
 fields(growth,ranks);fields(baseDelta,base)
 need(ranks.every(k=>D.rankNames.includes(growth[k]))&&base.every(k=>integer(baseDelta[k],-M.baseSpreadPercent,M.baseSpreadPercent)),'Sai tư chất hoặc chỉ số gốc.')
 const f={id:'r'+i,key,row,col,captain,heroId,age,xp,growth,baseDelta,form,talent,talent2,upgrades,careerKills:kills,service:{completed:years},tonics,tactic}
 const khe=heroId==='bui-khe'
 need((heroId===null||heroId==='vd-'+key||khe&&key==='songkiem')&&khe===(talent==='voikhonglui'),'Sai danh tướng.')
 if(khe)need(base.every(k=>baseDelta[k]===10)&&ranks.map(k=>growth[k]).join('')==='BSBA','Sai chỉ số Bùi Khê.')
 function fits(id,slot){
  if(!has(D.talents,id))return false
  const t=D.talents[id]
  return (t.slot??1)===slot&&(!t.units||t.units.includes(key))&&(!t.roles||t.roles.includes(Q.role(f))||t.roles.includes('siege')&&['hoaho','thanco'].includes(key))
 }
 need(fits(talent,1)&&(talent2===null||fits(talent2,2)&&D.talents[talent].family!==D.talents[talent2].family),'Thiên phú sai ô hoặc không hợp loại quân.')
 if(legacy!==null){
  fields(legacy,['t','k','quality','rank'])
  const {t,k,quality,rank}=legacy
  need(t==='hr'&&has(D.config.approved.heritage.cards,k)&&integer(quality,1,5)&&integer(rank,1,5)||t==='pk'&&has(D.talents,k)&&!D.talents[k].special&&D.talents[k].rank<=3,'Sai di sản.')
  f.inherited={t,k,lineage:{id:f.id,quality,rank}}
 }
 const budget={ACTIVE:0,PASSIVE:0,ULTIMATE:0,stat:0}
 for(const [l,kind] of Object.entries(D.config.proposed.cards.milestones))if(+l<=Q.level(f))budget[kind==='stat'?'stat':kind.split('_')[0].toUpperCase()]++
 need(integer(extraPicks,0,2)&&list(stats,budget.stat+extraPicks),'Thừa thẻ chỉ số.')
 f.statCards=stats.map(c=>{
  fields(c,['stat','value','rarity'])
  const {stat,value,rarity}=c,k={hp:'THE',luc:'LUC',armor:'THU',attackRate:'TOC'}[stat]
  need(k&&integer(rarity,0,3)&&D.config.proposed.statCards.values[k]?.[rarity]===value,'Thẻ chỉ số sai bậc.')
  return {stat,value,flat:stat==='armor'}
 })
 const slots={},catalog=Q.unitCards(f)
 need(record(upgrades),'Thiếu thẻ nâng chiêu.')
 for(const [id,rank] of Object.entries(upgrades)){
  const c=catalog.find(x=>x.id===id)
  need(c&&integer(rank,1,c.maxRank)&&!c.retired&&(budget[c.slot]-=rank)>=0,'Chiêu vượt cấp hoặc sai loại quân.')
  if(c.th){need(!slots[c.slot]&&rank===1,'Trùng nhánh Tuyệt Học.');slots[c.slot]=c.th}
 }
 for(const c of catalog)if(upgrades[c.id]&&!c.th)need(slots[c.slot]&&(!c.fits||c.fits.includes(slots[c.slot])),'Thẻ không thuộc nhánh đã chọn.')
 need(list(marks,3)&&marks.every(k=>integer(k,0,P.dauAnChon.length-1))&&list(tonics,P.thuoc.binhChiSoToiDa)&&tonics.every(k=>has(P.thuoc.binhChiSo,k)),'Dấu ấn hoặc bình thuốc không hợp lệ.')
 f.marks=marks.map(k=>({fx:P.dauAnChon[k]}))
 fields(tactic,['behavior','attack','move','guard'])
 const allowed=Q.allowedBehaviors(key)
 need(allowed.includes(tactic.behavior)&&Q.behaviorOpen(f,tactic.behavior)&&integer(tactic.guard,-1,size-1)&&tactic.guard!==i,'Sai chiến thuật cá nhân.')
 if(tactic.behavior!=='custom')need(tactic.attack==null&&tactic.move==null,'Sai lệnh cá nhân.')
 if(tactic.behavior==='custom')need(['role','nearest','finish','backline','guard'].includes(tactic.attack)&&['role','hold','guard','pursue','flank','kite'].includes(tactic.move)&&(!['flank','kite'].includes(tactic.move)||allowed.includes(tactic.move)),'Sai lệnh tác chiến.')
 return f
}
export function deploy(t,season=Number.MAX_SAFE_INTEGER){
 check(t?.version===2,'Đội hình cũ cần được đăng lại để giữ chỉ số đã nuôi.')
 fields(t,['version','plan','gift','relics','treasures','units'])
 check(Array.isArray(t.units)&&[5,7].includes(t.units.length)&&Q.TACTIC_PLANS.includes(t.plan)&&typeof t.gift==='boolean','Đội hình chưa hợp lệ.')
 const roster=t.units.map((u,i)=>fighter(u,i,t.units.length,season))
 check(new Set(roster.map(f=>f.row*3+f.col)).size===roster.length&&roster.filter(f=>f.captain).length<=1,'Trùng vị trí hoặc đội trưởng.')
 check(new Set(t.units.map(u=>u.source)).size===roster.length,'Trùng mã quân.')
 const heroes=roster.map(f=>f.heroId).filter(Boolean)
 check(new Set(heroes).size===heroes.length,'Trùng danh tướng.')
 check(list(t.relics,Object.keys(P.kyVatMon).length)&&new Set(t.relics).size===t.relics.length&&t.relics.every(k=>has(P.kyVatMon,k)),'Kỷ vật không hợp lệ.')
 fields(t.treasures,Object.keys(P.baoVat))
 const treasures={},worn=new Set()
 for(const [k,id] of Object.entries(t.treasures)){
  check(integer(id,-1,roster.length-1)&&(id<0||P.baoVat[k].fx&&!worn.has(id)),'Sai người đeo bảo vật.')
  if(id>=0)worn.add(id)
  treasures[k]=roster[id]?.id??null
 }
 for(const b of Object.values(P.truyenDai))check(Object.values(b.baoVat).filter(k=>Object.hasOwn(treasures,k)).length<=1,'Trùng bảo vật của hai kết thúc.')
 const s={roster,lineup:roster.map(f=>f.id),vd:{relics:t.relics,treasures},receipts:{'tieu-an:gift':t.gift}}
 return roster.map(f=>{
  const fx={crit:Q.CRIT_BASE}
  for(const e of Q.effects(f))for(const [k,v] of Object.entries(e))if(typeof v==='number')fx[k]=(fx[k]||0)+v
  const base=Q.VD.apply(s,f,Q.resolved(f,roster),fx)
  check(base.hp>0&&Object.values(base).every(Number.isFinite),'Sai chỉ số chiến đấu.')
  const skills={}
  for(const c of Q.unitCards(f))if(f.upgrades[c.id]){
   const slot=skills[c.slot]??={rank:0}
   slot.rank+=f.upgrades[c.id]
   if(c.th)slot.branch=c.th
  }
  return {...f,...base,max:base.hp,role:Q.role(f),plan:t.plan,fx,skills}
 })
}
function publicTeam(t){
 if(t.version!==2)return t
 return {version:2,plan:t.plan,units:t.units.map(({key,row,col,captain,xp})=>({key,row,col,captain,level:Q.level({xp})}))}
}


// PvP uses simultaneous three-second rounds. Branches a/b affect single-target,
// area and defensive actions. All stats and talent flags below are server-derived.
const chance=p=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296<p
const distance=(a,b)=>Math.abs(a.col-b.col)+Math.abs(a.row-b.row)
const ratio=u=>u.hp/u.max
const other=(team,u)=>team.filter(v=>v!==u)
const lowest=(team,key)=>team.reduce((a,b)=>key(a)<=key(b)?a:b)
const tier=(f,k)=>f['tp'+k]||0
function initTeam(team){
 for(const u of team){
  const f=u.fx
  u.shield=Math.round(u.max*((f.shieldP||0)+.08*tier(f,50)))
  u.rage=(f.mana||0)*100-10*tier(f,88)+15*team.filter(x=>x.fx.tp111).length
  u.casts=0;u.slow=0;u.shred=0;u.streak=0
 }
 for(const u of team)if(u.fx.tp46)lowest(other(team,u),v=>v.max).shield+=Math.round(.06*u.fx.tp46*u.max)
}
function act(u,team,foes,round,size){
 const f=u.fx,t=k=>tier(f,k),friends=other(team,u)
 const aura=(k,d=10)=>Math.max(0,...friends.filter(v=>distance(u,v)<=d).map(v=>tier(v.fx,k)))
 const {ACTIVE:a,PASSIVE:p,ULTIMATE:z}=u.skills
 const rear=['ranged','mage','support'].includes(u.role),early=round<=3
 const move=u.tactic.behavior==='custom'?u.tactic.move:u.tactic.behavior
 const flank=move==='flank'||u.tactic.attack==='backline'||u.plan==='backline'&&(rear||round>2)
 const gap=v=>Math.abs(u.col-v.col)+u.row+v.row+1
 const priority=v=>(flank?-v.row:v.row)*3+Math.abs(u.col-v.col)*2+ratio(v)
 const target=lowest(foes,u.tactic.attack==='finish'?ratio:u.tactic.attack==='nearest'?gap:priority)
 u.streak=u.target===target?u.streak+1:0;u.target=target
 const ramp=f.tp110?Math.min(5,Math.floor((round-1)*3/5))*.05:0
 const personal=(u.captain?1.1:1)*(rear?1+.04*u.row:1-.05*u.row)
 const opening=early?(.05+.10*t(85))*!!t(85)-.10*!!t(86):-.05*!!t(85)+.09*t(86)
 const offense=1+opening+.08*t(89)+.12*t(87)*(ratio(u)>.7)+.04*t(32)*(size-team.length)
  +.08*t(31)*!friends.some(v=>distance(u,v)<=2)+.15*t(33)*(ratio(u)<.35)
  +.05*aura(100)+(team.length>=3?.06*aura(62,2):0)+.10*t(65)*(round>1)
  -.08*!!t(95)-.05*!!t(96)+.06*(p?.rank||0)+.04*(p?.branch==='a')
 const reach=(f.rng||0)+Number(!!f.tp95)+Number(!!f.tp102)
 const mobility=u.moveSpeed*(1-.1*!!t(91)-.15*!!t(102))*(1+.2*t(48)*(ratio(target)<.4))
 const speed=Math.max(.8,Math.min(1.2,1+(mobility-180)/1200+.02*reach))
 const power=u.attack*u.attackRate*personal*speed*2.7*Math.max(.25,offense-u.slow)*(1+ramp)**2*(pick([90,95,100,105,110])/100)
 u.rage+=3*u.rageRate*(1+(f.rage||0))+12+(round>2?3*t(88):0)
 if(friends.length){
  const low=lowest(friends,v=>v.rage)
  if(round%2===0&&f.tp99){const give=Math.min(6*t(99),Math.max(0,u.rage));u.rage-=give;low.nextRage+=give}
  if(round%3===0)low.nextRage+=6*t(60)
 }
 const ultimate=u.rage>=100&&(!t(98)||round>1)
 const active=round%3===0&&!ultimate
 const skill=ultimate?z:active?a:null
 let factor=1
 if(ultimate){
  u.rage-=100
  if(u.casts<3)u.rage+=8*t(55)
  if(!u.casts&&f.tp111)for(const v of friends)v.nextRage+=20
  if(f.tp97)u.heal-=Math.min(u.hp-1,.04*u.hp)
  factor=1.6+u.skillBonus+.18*t(97)+(!u.casts?.25*t(98)+.12*t(56):.05*t(58)*Math.min(3,u.casts))-.08*!!t(100)
  if(f.tp61)for(const v of team)v.cleanse=true
  u.casts++
 }else if(active)factor=1.2+u.skillBonus
 if(skill)factor+=.13*skill.rank
 const weak=lowest(team,ratio)
 if(u.role==='support'&&(ratio(weak)<.8||ultimate)){
  const heal=power*factor*1.25
  if(skill?.branch==='b')for(const v of team)v.heal+=heal*1.25/team.length
  else weak.heal+=heal
  return
 }
 const defense=skill&&(u.key==='khienmay'?(active?'b':'a')===skill.branch:['phuthuyen','tangnhan'].includes(u.key)&&skill.branch==='b')
 if(defense)weak.bonusShield+=Math.round(power*.65)
 const splash=skill?.branch==='b'&&!defense
 const hitRate=1+(flank?-.12:0)+(u.plan==='pressure'&&round<=4?.25:0)
 let hit=power*factor*hitRate*(splash?.8:defense?.88:1)
 hit*=1+(ratio(target)<.35?.18*t(94):-.06*!!t(94))+.12*t(34)*(target.max>u.max)
  +(ratio(u)<.35?f.lowDmg||0:0)+.14*t(63)*(target.row===0)+.04*Math.min(4,u.streak)*t(52)
 if(!ultimate){
  if(round%4===0)hit*=1+.30*t(49)
  if(round%3===0)hit*=1+.45*t(101)
  if(gap(target)>=4)hit*=1+.12*t(51)
  if(round===1)hit*=1+(f.charge||0)
  if(target.shield>0)hit+=Math.min(target.shield,hit*.30*t(53))
 }
 if(chance(f.crit||0))hit*=1.5+(f.critDmg||0)+.25*t(93)
 if(chance(target.fx.dodge||0))return
 const v=target,g=v.fx,protectors=other(foes,v)
 const cover=Math.max(0,...protectors.filter(x=>distance(v,x)<=1).map(x=>tier(x.fx,92)))
 const guard=protectors.some(x=>x.tactic.guard!==-1&&'r'+x.tactic.guard===v.id)
 const armor=Math.max(0,v.armor-v.shred-3*!!g.tp93-5*t(96)+2*tier(g,45)*Math.min(3,team.filter(x=>gap(x)<=2).length))
 const resist=.10*tier(g,36)*(round<=2)+.07*tier(g,91)*!ultimate+.06*cover+.12*tier(g,43)*(v.shield>0)
  +.06*(v.skills.PASSIVE?.branch==='b')+.08*guard+.05*['hold','kite'].includes(v.tactic.behavior)
  -.05*!!g.tp92-.05*!!g.tp87*(ratio(v)<.3)
 const plan=v.plan==='protect'&&v.row>0?.8:v.plan==='pressure'?1.12:1
 const damage=hit*plan*Math.max(.3,1-resist)*100/(100+armor)+(f.burn||0)*3
 v.damage+=damage;u.heal+=damage*(f.ls||0);u.damage+=damage*(g.thorn||0)
 const area=(splash?.55:0)+(round%3===0?.25*t(54)+.15*t(66):0)
 if(area&&protectors.length)lowest(protectors,x=>distance(v,x)).damage+=damage*area
 v.nextShred=Math.max(v.nextShred,3*t(47))
 const slow=.04*t(44)+(ultimate?.10*t(57):0)+(round%4===0?.13*t(64):0)
 v.nextSlow=Math.max(v.nextSlow,slow*Math.max(.3,1-.12*tier(g,35)))
}
function duel(a,b){
 const sides=[deploy(a),deploy(b)],alive=team=>team.filter(x=>x.hp>0)
 sides.forEach(initTeam)
 const log=[]
 for(let i=1;i<=15;i++){
  const live=sides.map(alive)
  if(live.some(team=>!team.length))break
  for(const u of live.flat())Object.assign(u,{damage:0,heal:0,nextSlow:0,nextShred:0,nextRage:0,bonusShield:0,cleanse:false})
  live.forEach((team,k)=>team.forEach(u=>act(u,team,live[1-k],i,sides[k].length)))
  for(const u of live.flat()){
   const f=u.fx,shield=u.shield+u.bonusShield
   if(i>=7&&i<=9)u.heal+=u.max*.03*tier(f,37)
   u.shield=Math.max(0,shield-u.damage)
   u.before=ratio(u)
   u.hp=Math.min(u.max,Math.max(0,Math.round(u.hp+u.heal-Math.max(0,u.damage-shield))))
   if(!u.hp&&f.tp109&&!u.saved){u.saved=true;u.hp=Math.ceil(u.max*.35)}
   u.slow=u.cleanse?0:u.nextSlow;u.shred=u.nextShred;u.rage+=u.nextRage
  }
  for(const team of live)for(const u of alive(team)){
   if(!u.target.hp)u.rage+=8*tier(u.fx,38)
   if(u.fx.tp112&&ratio(u)<.4&&!u.rallied){
    u.rallied=true
    for(const v of alive(team)){v.shield+=v.max*.18;v.slow=0}
   }
   if(u.fx.tp59&&!u.rescued){
    const weak=other(alive(team),u).find(v=>v.before>=.3&&ratio(v)<.3)
    if(weak){u.rescued=true;weak.hp=Math.min(weak.max,weak.hp+Math.round(weak.max*.1*u.fx.tp59))}
   }
  }
  log.push(sides.map(team=>[alive(team).length,team.reduce((sum,u)=>sum+u.hp,0)]))
 }
 const score=sides.map(t=>alive(t).length+.99*t.reduce((sum,u)=>sum+ratio(u),0)/t.length)
 return {log,points:score[0]>score[1]?20:score[0]<score[1]?-10:5}
}


const DAILY=5
// Both human and CPU opponents use the same expected strength curve.
export function stakes(mine,theirs){
 const delta=Math.max(-12,Math.min(12,Math.round(40*Math.log2(theirs/mine))))
 return {win:20+delta,draw:5,lose:-10+Math.round(delta/2)}
}
function preview(ticket){
 const {id,enemy,ours,values}=ticket
 return {ticket:id,score:enemy.score,name:enemy.name,pid:enemy.pid,cpu:enemy.pid.startsWith('cpu-'),team:publicTeam(enemy.team),
  own:publicTeam(ours),values,stakes:stakes(...values)}
}
async function assign(q,own,n,uid,w,day,played,random){
 const ours=JSON.parse(own.team);delete ours.power;delete ours.startScore
 const mine=force(deploy(ours))
 const {score}=await q(humans+'SELECT score FROM scores WHERE uid=?',w,n,uid).first()
 const tier=division(score)
 const rows=await q(humans+`SELECT s.pid,s.name,t.team,s.score FROM scores s JOIN gs_teams t ON t.pid=s.pid
 WHERE s.uid<>? AND json_extract(t.team,'$.version')=2 AND s.score BETWEEN ? AND ?
 AND NOT EXISTS(SELECT 1 FROM gs_battles b WHERE b.day=? AND b.uid=? AND b.target=s.pid)
 ORDER BY abs(json_extract(t.team,'$.power')-?),abs(s.score-?),random() LIMIT 12`,
 w,n,uid,tier?1000+tier*100:0,tier===6?999999:1099+tier*100,day,uid,mine,score).all()
 let enemy,best=Infinity
 for(const row of rows.results){
  const raw=JSON.parse(row.team)
  delete raw.power;delete raw.startScore
  const power=force(deploy(raw)),gap=Math.abs(Math.log(power/mine))
  if(gap<=Math.log(1.3)&&gap<best){
   best=gap;enemy={pid:row.pid,name:row.name,team:raw,power,score:row.score}
  }
 }
 if(!enemy){
  const used=new Set(played.map(x=>x.target)),pool=catalogue[n]
  const first=sizes.slice(0,tier).reduce((a,b)=>a+b,0)
  const candidates=[]
  for(let i=first;i<first+sizes[tier];i++){
   const [power,id]=pool[i]
   if(!used.has('cpu-'+id))candidates.push({id,score:botScores[i],
    distance:Math.abs(botScores[i]-score)+80*Math.abs(Math.log(power/mine))})
  }
  candidates.sort((a,b)=>a.distance-b.distance)
  const chosen=pick(candidates.slice(0,12)),cpu=opponent(chosen.id,n)
  enemy={...cpu,name:cpu.name+' · Máy',score:chosen.score,power:force(deploy(cpu.team))}
 }
 return {id:random(16),ours,enemy,values:[mine,enemy.power]}
}


// One fixed ladder per format. The catalogue is sorted by power, weakest first.
// Only materialize fighters for the visible rows or the selected opponent.
const launchWeek=weekOf(Date.UTC(2026,11,30))
const sizes=[300,250,200,150,75,20,5]
const botScores=sizes.flatMap((count,i)=>Array.from({length:count},(_,j)=>1000+100*i+Math.floor(100*j/count)))
const botJSON=JSON.stringify(botScores)
const division=score=>Math.min(6,Math.max(0,Math.floor((score-1000)/100)))
const humans=`WITH scores AS (
 SELECT t.uid,t.pid,t.name,count(b.id) games,
 coalesce(json_extract(t.team,'$.startScore'),1000)+coalesce(sum(b.points),0) score,
 sum(case when b.points=5 then 1 else 0 end) draws,sum(case when b.points>5 then 1 else 0 end) wins,max(b.at) last
 FROM gs_teams t LEFT JOIN gs_battles b ON t.w=b.w AND t.uid=b.uid
 WHERE t.w=? AND t.n=? GROUP BY t.uid
) `
// Unplayed teams are visible but cannot displace an eligible club. A played
// human wins ties against a fixed bot. Closed pre-launch weeks stay unchanged.
function standings(q,w,n,sql,...args){
 return q(humans+`, entries AS (
 SELECT *,NULL bot FROM scores
 UNION ALL SELECT NULL,NULL,NULL,0,value,0,0,NULL,key FROM json_each(?)
 ), ranked AS (
 SELECT *,row_number() OVER(ORDER BY (games>0 OR bot IS NOT NULL) DESC,
 score DESC,(bot IS NULL) DESC,wins DESC,last,pid,bot DESC) pos FROM entries
 ) `+sql,w,n,w>=launchWeek?botJSON:'[]',...args)
}
function publicRow({bot,team,...row},n){
 if(bot==null){
  const t=JSON.parse(team)
  return {...row,cpu:false,power:t.power,team:publicTeam(t)}
 }
 const [power,id]=catalogue[n][bot],cpu=opponent(id,n)
 return {...row,pid:cpu.pid,name:cpu.name,cpu:true,power,team:publicTeam(cpu.team)}
}
async function openingScore(q,w,n,uid){
 const prev=await q(`SELECT t.w,coalesce(json_extract(t.team,'$.startScore'),1000)+sum(b.points) score
 FROM gs_teams t JOIN gs_battles b ON t.w=b.w AND t.uid=b.uid
 WHERE t.uid=? AND t.w<? AND t.n=? GROUP BY t.w ORDER BY t.w DESC LIMIT 1`,uid,w,n).first()
 return prev?1000+Math.floor(Math.max(0,prev.score-1000)/2**(w-prev.w)):1000
}
export async function rank({q,u,d,now,db,random,digest,sid,stale,testRevision}){
 const w=weekOf(now),day=Math.floor((now+OFFSET)/DAY),uid=u.uid
 const slot=d.online===true?'online':await digest('save:'+d.slot)
 check(d.online===true?!!u.save:typeof d.slot==='string'&&d.slot.length>0&&d.slot.length<=100,'Hãy mở phủ trước.')
 check(d.online===true?JSON.parse(u.save).season>=4:Number.isSafeInteger(d.season)&&d.season>=4,'PvP mở từ mùa 4.')
 const own=await q('SELECT * FROM gs_teams WHERE w=? AND uid=?',w,uid).first()
 const n=own?.n||(d.size===7?7:5)
 const valid='EXISTS(SELECT 1 FROM gs_sessions WHERE hash=? AND uid=? AND epoch=? AND expires>?)'
 const auth=[sid,uid,u.epoch,now]
 if(d.action==='board'){
  const me=await standings(q,w,n,'SELECT games,pos,score,wins FROM ranked WHERE uid=?',uid).first()
  const page=d.page==='mine'&&me?Math.floor((me.pos-1)/6):Number.isSafeInteger(d.page)&&d.page>=0&&d.page<=100000?d.page:0
  const list=await standings(q,w,n,`SELECT p.*,t.team FROM (
   SELECT pid,name,games,score,wins,draws,pos,bot,count(*) OVER() total
   FROM ranked ORDER BY pos LIMIT 7 OFFSET ?
  ) p LEFT JOIN gs_teams t ON t.pid=p.pid ORDER BY p.pos`,page*6).all()
  const today=(await q('SELECT target,report FROM gs_battles WHERE uid=? AND day=? ORDER BY at DESC',uid,day).all()).results
  const due=await q('SELECT t.w,t.n FROM gs_teams t LEFT JOIN gs_prizes p ON t.w=p.w AND t.uid=p.uid WHERE t.uid=? AND t.slot=? AND t.w<? AND coalesce(p.done,0)=0 AND EXISTS(SELECT 1 FROM gs_battles b WHERE b.w=t.w AND b.uid=t.uid) ORDER BY t.w LIMIT 1',uid,slot,w).first()
  const saved=own&&JSON.parse(own.team)
  const mine=saved?.version===2&&own.slot===slot?{...publicTeam(saved),name:own.name,power:saved.power,
   orders:saved.units.map(({source,tactic})=>({source,tactic}))}:null
  const prize=due?await standings(q,due.w,due.n,'SELECT pos FROM ranked WHERE uid=? AND games>0',uid).first():null
  return {user:u.name,n,w,page,me,mine,prizePos:prize?.pos,total:list.results[0]?.total||0,remaining:DAILY-today.length,refresh:own&&JSON.parse(own.team).version!==2,pid:own?.pid,locked:own&&slot!==own.slot,more:list.results.length>6,players:list.results.slice(0,6).map(x=>publicRow(x,n)),today:today.map(x=>x.target),last:today.length?JSON.parse(today[0].report):null,due:due?.w}
 }
 if(d.action==='claim'||d.action==='ack'){
  check(Number.isInteger(d.w)&&d.w<w,'Tuần chưa kết thúc.')
  const team=await q('SELECT slot,n FROM gs_teams WHERE w=? AND uid=?',d.w,uid).first()
  check(team?.slot===slot,'Mở đúng phủ đã đăng đội.')
  if(d.action==='ack'&&slot!=='online'){
   await q('UPDATE gs_prizes SET done=1 WHERE uid=? AND w=? AND done=0',uid,d.w).run()
   return {}
  }
  const place=await standings(q,d.w,team.n,'SELECT pos FROM ranked WHERE uid=? AND games>0',uid).first()
  check(place,'Chưa đấu xếp hạng tuần này.')
  const tier=Q.rankTiers.find(x=>place.pos<=x.top)
  const T=globalThis.GSVanDuData.P.thuoc,pool=Object.keys({...T.thuong,...T.quy}).filter(x=>x!=='phongan')
  const prize={id:'rank:'+d.w+':'+random(12),pos:place.pos,silver:tier.silver,items:[...Array.from({length:tier.count},()=>pick(pool)),...Q.rankBonus(place.pos)],grade:tier.grade,key:tier.grade?pick(Object.keys(Q.D.units)):null}
  await q('INSERT OR IGNORE INTO gs_prizes SELECT ?,?,?,0 WHERE '+valid,d.w,uid,JSON.stringify(prize),...auth).run()
  const record=await q('SELECT * FROM gs_prizes WHERE w=? AND uid=?',d.w,uid).first()
  check(record&&!record.done,'Đã nhận rương.')
  const reward=JSON.parse(record.prize)
  if(slot==='online'){
   if(d.rev!==u.rev)stale()
   let game
   try{game=Q.rankGift(Q.validate(JSON.parse(u.save)),reward)}catch(e){check(false,e.message)}
   const save=JSON.stringify(game)
   check(new TextEncoder().encode(save).length<=1900000,'Bản lưu vượt dung lượng.')
   const res=await db.batch([
    q('UPDATE gs_accounts SET save=?,rev=?,updated=? WHERE uid=? AND rev=? AND epoch=? AND '+valid+' AND EXISTS(SELECT 1 FROM gs_prizes WHERE uid=? AND w=? AND done=0)',save,game.revision,now,uid,u.rev,u.epoch,...auth,uid,d.w),
    q('UPDATE gs_prizes SET done=1 WHERE uid=? AND w=? AND changes()=1',uid,d.w),
    ...(testRevision?[testRevision(uid,game.revision)]:[])])
   if(!res.at(-1).meta.changes)stale()
  }
  return {reward}
 }
 check(d.w===w&&(!own||own.slot===slot),'Tuần đã đổi hoặc tài khoản đã đăng phủ khác trong tuần.')
 if(d.action==='publish'||d.action==='estimate'){
  const game=d.online===true?Q.validate(JSON.parse(u.save)):null
  const team=game?globalThis.GSRankTeam(game):d.team
  if(game){check(game.revision===d.rev&&game.name===d.club&&Q.teamSize(game)===n,'Phủ đã thay đổi. Hãy tải lại.')}
  // Phủ online chỉ nhận vị trí và lệnh. Toàn bộ quân và chỉ số lấy từ save máy chủ.
  if(game&&d.orders){
   const {plan,units}=d.orders
   check(Array.isArray(units)&&units.length===team.units.length,'Đội hình đã thay đổi.')
   team.plan=plan
   team.units.forEach((f,i)=>{
    const order=units[i]
    check(order?.source===f.source,'Quân ra sân đã thay đổi.')
    f.row=order.row;f.col=order.col;f.tactic=order.tactic
   })
  }
  const power=force(deploy(team,game?.season??d.season))
  if(d.action==='estimate')return {power}
  check(team.units.length===n&&typeof d.club==='string'&&/^[-\p{L}\p{M}\d ._]{1,22}$/u.test(d.club)&&d.club.trim(),'Kiểm tra tên phủ và số quân trong bảng.')
  const startScore=own?(JSON.parse(own.team).startScore??1000):await openingScore(q,w,n,uid)
  const result=await q('INSERT INTO gs_teams SELECT ?,?,?,?,?,?,?,? WHERE '+valid+' ON CONFLICT(w,uid) DO UPDATE SET team=excluded.team,stamp=excluded.stamp WHERE gs_teams.slot=excluded.slot AND gs_teams.n=excluded.n',w,uid,random(12),slot,d.club,n,JSON.stringify({...team,power,startScore}),random(12),...auth).run()
  if(!result.meta.changes)stale()
  return {}
 }
 check(own&&['find','fight'].includes(d.action),'Hãy đăng đội trước.')
 const played=(await q('SELECT target FROM gs_battles WHERE day=? AND uid=?',day,uid).all()).results
 const turn=played.length
 check(turn<DAILY,'Hết 5 lượt hôm nay. Lượt mới có lúc 0h giờ Việt Nam.')
 const read=()=>q('SELECT payload FROM gs_pairing WHERE uid=? AND day=? AND turn=?',uid,day,turn).first()
 let slotData=await read()
 if(d.action==='find'){
  if(!slotData){
   const match=await assign(q,own,n,uid,w,day,played,random)
   await q(`INSERT INTO gs_pairing SELECT ?,?,?,? WHERE
    (SELECT count(*) FROM gs_battles WHERE day=? AND uid=?)=?
    AND EXISTS(SELECT 1 FROM gs_teams WHERE w=? AND uid=? AND stamp=?) AND `+valid+`
    ON CONFLICT(uid) DO UPDATE SET day=excluded.day,turn=excluded.turn,payload=excluded.payload
    WHERE gs_pairing.day<excluded.day OR (gs_pairing.day=excluded.day AND gs_pairing.turn<excluded.turn)`,
    uid,day,turn,JSON.stringify(match),day,uid,turn,w,uid,own.stamp,...auth).run()
   slotData=await read()
  }
  check(slotData,'Đội hoặc lượt đã thay đổi. Hãy tìm lại.')
  return preview(JSON.parse(slotData.payload))
 }
 check(slotData,'Hãy tìm trận trước khi đấu.')
 const ticket=JSON.parse(slotData.payload),foe=ticket.enemy
 check(ticket.id===d.ticket&&foe.pid===d.pid&&d.pid!==own.pid,'Trận đã thay đổi. Hãy mở lại PvP.')
 const report=duel(ticket.ours,foe.team)
 const before=await standings(q,w,n,'SELECT pos,games,score FROM ranked WHERE uid=?',uid).first()
 report.before=before
 report.own=publicTeam(ticket.ours)
 report.cpu=foe.pid.startsWith('cpu-')
 const outcome=report.points===20?'win':report.points===5?'draw':'lose'
 Object.assign(report,{outcome,points:stakes(...ticket.values)[outcome],values:ticket.values,names:[own.name,foe.name]})
 const result=await q(`INSERT OR IGNORE INTO gs_battles SELECT ?,?,?,?,?,?,?,?
 WHERE (SELECT count(*) FROM gs_battles WHERE day=? AND uid=?)=? AND ?<5
 AND EXISTS(SELECT 1 FROM gs_pairing WHERE uid=? AND day=? AND turn=? AND json_extract(payload,'$.id')=?)
 AND `+valid,w,day,uid,foe.pid,ticket.id,report.points,JSON.stringify(report),now,day,uid,turn,turn,uid,day,turn,ticket.id,...auth).run()
 check(result.meta.changes,'Đã ghi kết quả hoặc hết lượt. Hãy tải lại BXH.')
 return {report}
}
