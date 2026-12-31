import {validStep} from '../../lib-metrics/journey.mjs'
import {serverSaves} from '../../lib-metrics/server-saves.mjs'
import {report} from '../../lib-metrics/report.mjs'
// Public aggregate reads and bounded gameplay writes.
const origin='https://giangson.pages.dev', day=86400000
const initialized=new WeakSet()
const fields={
 onboard:'step',
 resume:'source people buildings power silver wins draws losses points plan quest chest phase',open:'entry existing',ready:'ms',play:'',active:'ms',error:'kind',found:'tutorial size',
 battle_start:'match mode fast',battle:'match mode index outcome elapsed units power plan ai enemy fast fps slow speed skipped',
 series:'mode score outcome forfeit',offer:'offer key lv kind options reroll prior',reroll:'offer key lv ms',
 choice:'offer key lv pick ms',cash:'reason change after',week:'silver people buildings seasonEnd nextTier power',
 season:'from to',guide:'stage step enabled',quest:'step',five:'',recruit:'key source',leave:'key source',
 xp:'source value',action:'type op',blocked:'type reason',market:'keys',load:'ms'
}
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x)
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)
const subset=(o,list)=>object(o)&&Object.keys(o).every(k=>list.split(' ').includes(k))
const code=v=>typeof v==='string'&&/^[a-z0-9_.:+-]{1,96}$/i.test(v)
function bounded(x,d=0){
 if(d>6)return false
 if(typeof x==='number')return Number.isFinite(x)&&Math.abs(x)<1e10
 if(typeof x==='boolean'||x===null)return true
 if(typeof x==='string')return code(x)
 if(Array.isArray(x))return x.length<=96&&x.every(v=>bounded(v,d+1))
 return object(x)&&Object.entries(x).every(([k,v])=>code(k)&&!['__proto__','constructor','prototype','token','password','name','email'].includes(k)&&bounded(v,d+1))
}
function valid(e,now){
 if(!subset(e,'id person session at seq name v build balance platform lang browser save season week tier rev data')||
 !uuid(e.id)||!uuid(e.person)||!uuid(e.session)||(e.save!==undefined&&!uuid(e.save))||
 e.v!==1||!Number.isSafeInteger(e.at)||e.at<now-7*day||e.at>now+300000||!Number.isSafeInteger(e.seq)||
 !code(e.build)||!code(e.balance)||!code(e.lang)||!code(e.browser)||!['pc','mobile'].includes(e.platform)||
 ![e.rev,e.week,e.tier,e.season].every(x=>x===undefined||Number.isSafeInteger(x))||
 !code(e.name)||!Object.hasOwn(fields,e.name)||!subset(e.data,fields[e.name])||!bounded(e.data))return false
 if(e.name==='onboard')return validStep(e.data.step)
 const d=e.data,list=x=>Array.isArray(x)&&x.every(code)
 if(Object.entries(d).some(([k,v])=>!['units','power','people','buildings','keys','prior','options','score'].includes(k)&&v!==null&&typeof v==='object'))return false
 if(e.name==='resume'){
  const int=(v,low=0,high=1e9)=>Number.isSafeInteger(v)&&v>=low&&v<=high
  const maybe=v=>v===undefined||int(v)
  return uuid(e.save)&&int(e.season,1)&&int(e.week,0)&&int(e.tier,1,4)&&int(e.rev)&&
    ['local','online'].includes(d.source)&&int(d.silver,-1e9)&&maybe(d.power)&&
    [d.wins,d.draws,d.losses,d.points,d.quest].every(maybe)&&typeof d.chest==='boolean'&&
    (!d.plan||code(d.plan))&&code(d.phase)&&subset(d.buildings,'dt tb ldt kb tt cho vd yt')&&Object.values(d.buildings).every(v=>int(v,0,100))&&
    Array.isArray(d.people)&&d.people.every(p=>subset(p,'key lv cell talents cards ranks stats')&&
    code(p.key)&&int(p.lv,1,60)&&int(p.cell,-1,14)&&list(p.talents)&&p.talents.length<=2&&list(p.stats)&&
    list(p.cards)&&Array.isArray(p.ranks)&&p.ranks.length===p.cards.length&&p.ranks.every(n=>int(n,1,100)))
 }
 if(e.name==='battle')return uuid(d.match)&&code(d.mode)&&code(d.outcome)&&Number.isFinite(d.elapsed)&&
 Array.isArray(d.units)&&d.units.length>0&&d.units.length<=24&&d.units.every(u=>
 subset(u,'side key lv row col form grade role cards ranks stats talents hp max dead life dmg taken heal kills assists mvp casts hits proc')&&
 [0,1].includes(u.side)&&code(u.key)&&list(u.cards)&&list(u.talents)&&list(u.stats)&&Array.isArray(u.ranks)&&
 (!u.proc||object(u.proc)&&Object.values(u.proc).every(p=>subset(p,'effects blocked damage heal shield cc'))))
 if(e.name==='week')return Array.isArray(d.people)&&d.people.every(p=>subset(p,'key lv main form injured cards'))&&object(d.buildings)
 if(e.name==='offer')return uuid(d.offer)&&list(d.options)&&list(d.prior)
 if(e.name==='market')return list(d.keys)
 return true
}
async function setup(db){
 if(initialized.has(db))return
 await db.batch([
 db.prepare('CREATE TABLE IF NOT EXISTS gs_insight (id TEXT PRIMARY KEY, at INTEGER NOT NULL, payload TEXT NOT NULL)'),
 db.prepare('CREATE INDEX IF NOT EXISTS gs_insight_date ON gs_insight(at,id)')])
 initialized.add(db)
}
// Only aggregate reports leave the server. No endpoint for event export.
async function dashboard(db,url,now,reply){
 const query=url.searchParams,tab=Number(query.get('tab')||0)
 const days=Number(query.get('days')||7)
 if(!Number.isInteger(tab)||tab<0||tab>8||![1,7,14,30,60,90].includes(days))return reply({},400)
 if(query.has('id')||query.has('at')||url.search.length>1000)return reply({},400)
 await setup(db)
 const from=Math.max(now-90*day,tab===0||tab===8?0:Math.floor((now+25200000)/day)*day-25200000-(days-1)*day)
 const rows=[]
 let cursor=from,id=''
 // Load in bounded pages. A partial report must never masquerade as the full window.
 const predicate=tab===8?" AND json_extract(payload,'$.name')='resume' AND json_extract(payload,'$.data.source')='local'":" AND json_extract(payload,'$.name')<>'resume'"
 const stmt=db.prepare('SELECT payload FROM gs_insight WHERE (at,id)>(?,?) AND at<=?'+predicate+' ORDER BY at,id LIMIT 500')
 let bytes=0
 for(let i=0;i<60;i++){
   const {results}=await stmt.bind(cursor,id,now).all()
   for(const r of results){
     bytes+=r.payload.length
     if(bytes>14000000)return reply({error:'narrow'},422)
     const e=JSON.parse(r.payload)
     cursor=e.at;id=e.id
     rows.push(e)
   }
   if(results.length<500){
     rows.sort((a,b)=>a.at-b.at||a.seq-b.seq)
     // Online progress comes exclusively from the current save, never from a visit.
     const current=tab===8?await serverSaves(db):null
     return reply({now,...report(current?rows.concat(current.events):rows,now,tab,query,current?.skipped)})
   }
 }
 return reply({error:'narrow'},422)
}
export async function onRequest({request,env}){
 const now=Date.now(),db=env.GS_STATS,url=new URL(request.url)
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
 try{
  if(request.method==='GET')return await dashboard(db,url,now,reply)
  if(request.method!=='POST')return reply({},405)
  if(request.headers.get('Origin')!==origin||request.headers.get('Content-Type')!=='application/json')return reply({},403)
  if(+request.headers.get('Content-Length')>60000)return reply({},413)
  const raw=await request.text()
  if(raw.length>48000)return reply({},413)
  let batch
  try{batch=JSON.parse(raw)}catch{return reply({},400)}
  if(!Array.isArray(batch)||batch.length<1||batch.length>18)return reply({},400)
  const items=batch.filter(e=>valid(e,now))
  // Acknowledge legacy clients without storing a second copy of an online save.
  const writes=items.filter(e=>e.name!=='resume'||e.data.source!=='online')
  if(writes.length){
   await setup(db)
   await db.batch([...writes.map(e=>db.prepare('INSERT OR IGNORE INTO gs_insight(id,at,payload) VALUES(?,?,?)').bind(e.id,e.at,JSON.stringify(e))),
     db.prepare('DELETE FROM gs_insight WHERE id IN (SELECT id FROM gs_insight WHERE at<? LIMIT 500)').bind(now-90*day)])
  }
  return reply({ids:items.map(e=>e.id),rejected:batch.filter(e=>!items.includes(e)&&uuid(e?.id)).map(e=>e.id)})
 }catch{return reply({error:'unavailable'},503)}
}
