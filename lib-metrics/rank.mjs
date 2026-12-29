// One table per weekly bracket. All scoring inputs come from published teams.
const Q=globalThis.BQGame60
const DAY=86400000,OFFSET=7*3600000
export const weekOf=now=>Math.floor((now+OFFSET+3*DAY)/(7*DAY))
export const schema=[
 'CREATE TABLE IF NOT EXISTS gs_teams(w INTEGER,uid TEXT,pid TEXT UNIQUE,slot TEXT,name TEXT,n INTEGER,team TEXT,stamp TEXT,PRIMARY KEY(w,uid))',
 'CREATE TABLE IF NOT EXISTS gs_battles(w INTEGER,day INTEGER,uid TEXT,target TEXT,id TEXT UNIQUE,points INTEGER,report TEXT,at INTEGER,UNIQUE(w,uid,id),PRIMARY KEY(day,uid,target))',

 'CREATE TABLE IF NOT EXISTS gs_prizes(w INTEGER,uid TEXT,prize TEXT,done INTEGER,PRIMARY KEY(w,uid))'
]
function check(ok,message){if(!ok)throw Object.assign(Error(message),{status:422})}
function normalize(t){
 check(t&&[5,7].includes(t.units?.length)&&Array.isArray(t.units)&&Q.TACTIC_PLANS.includes(t.plan),'Cần đủ 5 hoặc 7 quân và chiến thuật hợp lệ.')
 const used=new Set()
 const units=t.units.map(f=>{
  check(f&&typeof f.key==='string'&&Object.hasOwn(Q.D.units,f.key)&&[f.row,f.col].every(x=>[0,1,2].includes(x))&&!used.has(f.row*3+f.col),'Loại quân hoặc vị trí không hợp lệ.')
  used.add(f.row*3+f.col)
  return {key:f.key,row:f.row,col:f.col,captain:f.captain===true}
 })
 check(units.filter(x=>x.captain).length<=1,'Chỉ chọn một đội trưởng.')
 return {plan:t.plan,units:units.sort((a,b)=>a.row-b.row||a.col-b.col)}
}
const pick=a=>a[crypto.getRandomValues(new Uint32Array(1))[0]%a.length]
function deploy(t){
 return t.units.map(f=>{
  const base=Q.resolved({key:f.key,age:22,xp:Q.xpAt(30),growth:{THE:'B',LUC:'B',THU:'B',TOC:'B'},baseDelta:{},statCards:[],upgrades:{}},[])
  return {...f,...base,max:base.hp,role:Q.D.units[f.key].roleId,plan:t.plan}
 })
}
function duel(a,b){
 const sides=[a,b].map(deploy),alive=team=>team.filter(x=>x.hp>0)
 const log=[]
 // Simultaneous volleys. Healing and damage are settled together at the end of a round.
 for(let i=1;i<=15;i++){
  const live=sides.map(alive)
  if(live.some(team=>!team.length))break
  for(const u of live.flat())u.delta=0
  live.forEach((team,k)=>{
   for(const u of team){
    const rear=['ranged','mage','support'].includes(u.role)
    const bonus=(u.captain?1.1:1)*(rear?1+.04*u.row:1-.05*u.row)
    const power=u.attack*u.attackRate*bonus*2.7*(pick([90,95,100,105,110])/100)
    if(u.role==='support'){
     const weak=team.slice().sort((x,y)=>x.hp/x.max-y.hp/y.max)[0]
     if(weak.hp<weak.max*.8){weak.delta+=Math.round(power*1.25);continue}
    }
    const flank=u.plan==='backline'&&(rear||u.role==='melee'&&i>2)
    const priority=v=>(flank?-v.row:v.row)*3+Math.abs(u.col-v.col)*2+v.hp/v.max
    const target=live[1-k].slice().sort((x,y)=>priority(x)-priority(y))[0]
    const attack=flank?.82:u.plan==='pressure'&&i<=4?1.25:1
    const defend=target.plan==='protect'&&target.row>0?.8:target.plan==='pressure'?1.12:1
    target.delta-=Math.max(1,Math.round(power*attack*defend*100/(100+target.armor)))
   }
  })
  for(const u of live.flat())u.hp=Math.min(u.max,Math.max(0,u.hp+u.delta))
  log.push(sides.map(team=>[alive(team).length,Math.round(team.reduce((sum,u)=>sum+u.hp,0))]))
 }
 const score=sides.map(t=>alive(t).length+0.99*t.reduce((sum,u)=>sum+u.hp/u.max,0)/t.length)
 return {log,points:score[0]>score[1]?20:score[0]<score[1]?-10:5}
}
const standings=`WITH scores AS (
 SELECT t.w,t.uid,t.pid,t.name,t.n,t.team,count(b.id) games,1000+coalesce(sum(b.points),0) score,
 sum(case when b.points>5 then 1 else 0 end) wins,max(b.at) last
 FROM gs_teams t LEFT JOIN gs_battles b ON t.w=b.w AND t.uid=b.uid
 WHERE t.w=? GROUP BY t.uid
), ranked AS (SELECT *,row_number() OVER(PARTITION BY n ORDER BY (games>0) DESC,score DESC,wins DESC,last,pid) pos FROM scores) `
export async function rank({q,u,d,now,db,random,digest,sid,stale}){
 const w=weekOf(now),day=Math.floor((now+OFFSET)/DAY),uid=u.uid
 const slot=d.online===true?'online':await digest('save:'+d.slot)
 check(d.online===true?!!u.save:typeof d.slot==='string'&&d.slot.length>0&&d.slot.length<=100,'Hãy mở phủ trước.')
 check(d.online===true?JSON.parse(u.save).season>=4:Number.isSafeInteger(d.season)&&d.season>=4,'PvP mở từ mùa 4.')
 const own=await q('SELECT * FROM gs_teams WHERE w=? AND uid=?',w,uid).first()
 const n=own?.n||(d.size===7?7:5)
 const valid='EXISTS(SELECT 1 FROM gs_sessions WHERE hash=? AND uid=? AND epoch=? AND expires>?)'
 const auth=[sid,uid,u.epoch,now]
 if(d.action==='board'){
  const page=Number.isSafeInteger(d.page)&&d.page>=0&&d.page<=100000?d.page:0
  const list=await q(standings+'SELECT pid,name,games,score,wins,pos,team FROM ranked WHERE n=? ORDER BY pos LIMIT 7 OFFSET ?',w,n,page*6).all()
  const me=await q(standings+'SELECT games,pos,score,wins FROM ranked WHERE uid=?',w,uid).first()
  const today=(await q('SELECT target,report FROM gs_battles WHERE uid=? AND day=? ORDER BY at DESC',uid,day).all()).results
  const due=await q('SELECT t.w FROM gs_teams t LEFT JOIN gs_prizes p ON t.w=p.w AND t.uid=p.uid WHERE t.uid=? AND t.slot=? AND t.w<? AND coalesce(p.done,0)=0 AND EXISTS(SELECT 1 FROM gs_battles b WHERE b.w=t.w AND b.uid=t.uid) ORDER BY t.w LIMIT 1',uid,slot,w).first()
  return {user:u.name,n,w,page,me,pid:own?.pid,locked:own&&slot!==own.slot,more:list.results.length>6,players:list.results.slice(0,6).map(x=>({...x,team:JSON.parse(x.team)})),today:today.map(x=>x.target),last:today.length?JSON.parse(today[0].report):null,due:due?.w}
 }
 if(d.action==='claim'||d.action==='ack'){
  check(Number.isInteger(d.w)&&d.w<w,'Tuần chưa kết thúc.')
  const team=await q('SELECT slot FROM gs_teams WHERE w=? AND uid=?',d.w,uid).first()
  check(team?.slot===slot,'Mở đúng phủ đã đăng đội.')
  if(d.action==='ack'&&slot!=='online'){
   await q('UPDATE gs_prizes SET done=1 WHERE uid=? AND w=? AND done=0',uid,d.w).run()
   return {}
  }
  const place=await q(standings+'SELECT pos FROM ranked WHERE uid=? AND games>0',d.w,uid).first()
  check(place,'Chưa đấu xếp hạng tuần này.')
  const tier=Q.rankTiers.find(x=>place.pos<=x.top)
  const T=globalThis.GSVanDuData.P.thuoc,pool=Object.keys({...T.thuong,...T.quy}).filter(x=>x!=='phongan')
  const prize={id:'rank:'+d.w+':'+random(12),pos:place.pos,silver:tier.silver,items:Array.from({length:tier.count},()=>pick(pool)),grade:tier.grade,key:tier.grade?pick(Object.keys(Q.D.units)):null}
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
    q('UPDATE gs_prizes SET done=1 WHERE uid=? AND w=? AND changes()=1',uid,d.w)])
   if(!res.at(-1).meta.changes)stale()
  }
  return {reward}
 }
 check(d.w===w&&(!own||own.slot===slot),'Tuần đã đổi hoặc tài khoản đã đăng phủ khác trong tuần.')
 if(d.action==='publish'){
  const team=normalize(d.team)
  check(team.units.length===n&&typeof d.club==='string'&&/^[-\p{L}\p{M}\d ._]{1,22}$/u.test(d.club)&&d.club.trim(),'Kiểm tra tên phủ và số quân trong bảng.')
  const result=await q('INSERT INTO gs_teams SELECT ?,?,?,?,?,?,?,? WHERE '+valid+' ON CONFLICT(w,uid) DO UPDATE SET team=excluded.team,stamp=excluded.stamp WHERE gs_teams.slot=excluded.slot AND gs_teams.n=excluded.n',w,uid,random(12),slot,d.club,n,JSON.stringify(team),random(12),...auth).run()
  if(!result.meta.changes)stale()
  return {}
 }
 check(own&&d.action==='fight'&&typeof d.pid==='string'&&own.pid!==d.pid,'Cần đăng đội và chọn đối thủ khác.')
 const foe=await q('SELECT * FROM gs_teams WHERE w=? AND pid=? AND n=?',w,d.pid,n).first()
 check(foe,'Không tìm thấy đội cùng bảng.')
 const report={...duel(JSON.parse(own.team),JSON.parse(foe.team)),names:[own.name,foe.name]}
 const result=await q(`INSERT OR IGNORE INTO gs_battles SELECT ?,?,?,?,?,?,?,?
 WHERE (SELECT count(*) FROM gs_battles WHERE day=? AND uid=?)<5
 AND (SELECT count(*) FROM gs_teams WHERE w=? AND stamp IN (?,?))=2 AND `+valid,
 w,day,uid,d.pid,random(16),report.points,JSON.stringify(report),now,day,uid,w,own.stamp,foe.stamp,...auth).run()
 check(result.meta.changes,'Đã đấu đội này hôm nay, hết lượt hoặc đội đã thay đổi.')
 return {report}
}
