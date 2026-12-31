// Read-only view. No account IDs, checkpoint rows or per-account analytics writes.
import '../game60-data.js'
import '../pc/son-ha/v6b/van-du/data.js'
import '../game60.js'
const Q=globalThis.BQGame60
// Generated from V6B combat-power.js and home-power-config.js
const config={"version": "normalized-unit-v1-review", "status": "REVIEW_ONLY_NOT_BALANCE_APPROVED", "basePoints": 10, "armorConstant": 100, "weights": {"endurance": 0.4, "output": 0.4, "skill": 0.2}, "skillRankStep": 0.1, "enemyTotalVisibleFromStart": true, "enemyDetailsScoutLevel": 4, "comparisonRelativeGap": 0.1};
function create(config,bases){
 const finite=(v,label)=>{if(!Number.isFinite(v)||v<0)throw Error('Invalid power input: '+label);return v};
 function fighter(f){if(!bases[f.key])throw Error('Unknown power unit: '+f.key);if(f.injury)return{id:f.id,value:0,available:false};const b=bases[f.key],s=f.stats,K=config.armorConstant;
  for(const key of ['hp','attack','armor','attackRate','rageRate'])finite(s[key],key);
  const endurance=s.hp/b.hp*(K+s.armor)/(K+b.armor),output=s.attack/b.attack*s.attackRate/b.attackRate,skill=(1+finite(s.skillBonus||0,'skillBonus'))*(s.rageRate/b.rageRate)*(1+config.skillRankStep*finite(f.upgradeRanks||0,'upgradeRanks'));
  const raw=config.basePoints*Math.pow(endurance,config.weights.endurance)*Math.pow(output,config.weights.output)*Math.pow(skill,config.weights.skill);
  return{id:f.id,value:Math.max(0,Math.round(raw)),available:true,raw,factors:{endurance,output,skill}};
 }
 function team(fighters){const ids=new Set();for(const f of fighters){if(!f.id||ids.has(f.id))throw Error('Duplicate/missing power fighter ID');ids.add(f.id)}const members=fighters.map(fighter);return{value:members.reduce((sum,f)=>sum+f.value,0),members,count:members.filter(f=>f.available).length}}
 function compare(own,enemy){finite(own,'own');finite(enemy,'enemy');return{own,enemy,share:own+enemy?own/(own+enemy):.5}}
 return{fighter,team,compare,version:config.version};
}

const model=create(config,Object.fromEntries(Object.entries(Q.D.units).map(([key,v])=>[key,v.baseStats])))
function power(g){
 const team=Q.lineup(g)
 if(!team.length)return
 try{
  return model.team(team.map(f=>({
   id:f.id,key:f.key,injury:f.injury,stats:Q.VD.apply(g,f,Q.resolved(f,team)),
   upgradeRanks:Object.entries(f.upgrades||{}).reduce((sum,[id,n])=>{
    const c=Q.unitCards(f).find(c=>c.id===id)
    return sum+(c?Math.max(0,Math.min(c.maxRank,n)):0)
   },0)
  }))).value
 }catch{return undefined}
}
const props='id key xp growth talent talent2 statCards upgrades injury inherited baseDelta marks tonics physique mental'.split(' ')
const roster="SELECT json_group_array(json_object("+props.map(k=>"'"+k+"',json_extract(f.value,'$."+k+"')").join(',')+")) FROM json_each(a.save,'$.roster') f"
const columns=['season','week','tier','silver','lineup','facilities','league','tactics.plan','quest.step','quest.chest','vd.relics','vd.treasures','receipts.tieu-an:gift']
const projection="json_extract(a.save,"+columns.map(k=>"'$."+k+"'").join(',')+")"
// A test marker follows only the revision written from the opted-out browser.
const whereSave="a.save IS NOT NULL AND length(a.save)>0 AND NOT EXISTS (SELECT 1 FROM gs_test_revision t WHERE t.uid=a.uid AND t.rev=a.rev)"
const step=80
const sql="SELECT a.rowid AS pos,a.updated,CASE WHEN json_valid(a.save) THEN "+projection+" END AS fields,"+
 "CASE WHEN json_valid(a.save) THEN ("+roster+") END AS fighters FROM gs_accounts a WHERE "+whereSave+" AND a.rowid>? AND a.rowid<=? ORDER BY a.rowid LIMIT "+step
function decode(row){
 const [season,week,tier,silver,lineup,facilities,league,plan,quest,chest,relics,treasures,gift]=JSON.parse(row.fields)
 const roster=JSON.parse(row.fighters)
 if(![season,week,tier,silver].every(Number.isFinite)||!Array.isArray(roster)||!roster.length||!Array.isArray(lineup))throw Error('invalid state')
 const g={lineup,roster,vd:relics?{relics,treasures:treasures||{}}:null,receipts:{'tieu-an:gift':gift}}
 const people=roster.map(f=>{
  const skills=Object.entries(f.upgrades||{}).filter(([,n])=>n>0)
  return {key:f.key,lv:Q.level(f),cell:lineup.indexOf(f.id),cards:skills.map(([k])=>k),ranks:skills.map(([,n])=>n),
   talents:[f.talent,f.talent2].filter(t=>t&&Object.hasOwn(Q.D.talents,t)),
   stats:(f.statCards||[]).map(o=>o.id||('stat_'+o.stat+'_'+(o.tier??o.rarity??1)))}
 })
 const {wins,draws,losses,points}=league||{}
 return {name:'resume',at:row.updated,season,week,tier,data:{source:'online',people,buildings:facilities||{},power:power(g),silver,wins,draws,losses,points,plan,quest,chest:!!chest}}
}
// Only transient gameplay metrics are reused, never account records. Recheck changes on every request.
let cache
export async function serverSaves(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS gs_test_revision (uid TEXT PRIMARY KEY,rev INTEGER NOT NULL)').run()
 const read=db.withSession?db.withSession('first-primary'):db
 const {results:[meta]}=await read.prepare('SELECT count(*) AS n, max(rowid) AS last, max(updated) AS stamp, sum(rev) AS rev FROM gs_accounts a WHERE '+whereSave).all()
 const signature=JSON.stringify(meta)
 if(cache?.key===signature&&Date.now()-cache.time<30000)return cache.view
 const events=[]
 let cursor=0,skipped=0
 const stmt=read.prepare(sql)
 while(cursor<meta.last){
  const {results}=await stmt.bind(cursor,meta.last).all()
  if(!results.length)break
  for(const row of results){
   cursor=row.pos
   try{events.push(decode(row))}catch{skipped++}
  }
 }
 if(events.length+skipped!==meta.n)throw Error('incomplete scan')
 const view={events,skipped}
 cache={key:signature,time:Date.now(),view}
 return view
}
