// Pages Function. All reads require the operator key, writes accept bounded event batches.
const origin='https://giangson.pages.dev', day=86400000
const initialized=new WeakSet()
const fields={
 open:'entry existing',ready:'ms',play:'',active:'ms',error:'kind',found:'tutorial size',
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
 !Object.hasOwn(fields,e.name)||!subset(e.data,fields[e.name])||!bounded(e.data))return false
 const d=e.data,list=x=>Array.isArray(x)&&x.every(code)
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
async function allowed(request,env){
 const token=request.headers.get('Authorization')||''
 if(!/^Bearer [A-Za-z0-9_-]{43}$/.test(token))return false
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token.slice(7)))
 const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
 return hash===(env.GS_INSIGHTS_HASH||'78f556646a35f61df086945fe52ddeeb53b1e2f4d7a796eb0b633fd52eee62fd')
}
export async function onRequest({request,env}){
 const now=Date.now(),db=env.GS_STATS,url=new URL(request.url)
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
 try{
  if(request.method==='GET'){
   if(!await allowed(request,env))return reply({error:'locked'},401)
   await setup(db)
   const a=url.searchParams,at=Number(a.get('at')||now-90*day),id=a.get('id')||''
   if(!Number.isSafeInteger(at)||id&&!uuid(id))return reply({},400)
   const {results}=await db.prepare('SELECT payload FROM gs_insight WHERE (at,id)>(?,?) AND at>=? ORDER BY at,id LIMIT 401').bind(at,id,now-90*day).all()
   return reply({more:results.length>400,events:results.slice(0,400).map(r=>JSON.parse(r.payload)),now})
  }
  if(request.method!=='POST')return reply({},405)
  if(request.headers.get('Origin')!==origin||request.headers.get('Content-Type')!=='application/json')return reply({},403)
  if(+request.headers.get('Content-Length')>60000)return reply({},413)
  const raw=await request.text()
  if(raw.length>48000)return reply({},413)
  let batch
  try{batch=JSON.parse(raw)}catch{return reply({},400)}
  if(!Array.isArray(batch)||batch.length<1||batch.length>18)return reply({},400)
  const items=batch.filter(e=>valid(e,now))
  if(items.length){
   await setup(db)
   await db.batch([...items.map(e=>db.prepare('INSERT OR IGNORE INTO gs_insight(id,at,payload) VALUES(?,?,?)').bind(e.id,e.at,JSON.stringify(e))),
     db.prepare('DELETE FROM gs_insight WHERE id IN (SELECT id FROM gs_insight WHERE at<? LIMIT 500)').bind(now-90*day)])
  }
  return reply({ids:items.map(e=>e.id),rejected:batch.filter(e=>!items.includes(e)&&uuid(e?.id)).map(e=>e.id)})
 }catch{return reply({error:'unavailable'},503)}
}
