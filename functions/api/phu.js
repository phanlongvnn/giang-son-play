// Server-side rules. Only commands cross the trust boundary, never imported saves.
import '../../game60-data.js'
import '../../pc/son-ha/v6b/van-du/data.js'
import '../../game60.js'
import '../../pc/home-support.js'
import {rank,schema} from '../../lib-metrics/rank.mjs'
const Q=globalThis.BQGame60
const encoder=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
const random=(n=32)=>hex(crypto.getRandomValues(new Uint8Array(n)))
const digest=async value=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(value)))
async function derive(proof,salt){
 const key=await crypto.subtle.importKey('raw',encoder.encode(proof),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},key,256))
}
function fail(status,message){throw Object.assign(new Error(message),{status})}
const stale=()=>fail(409,'Phủ đã thay đổi ở nơi khác. Hãy tải lại bản trên máy chủ.')
const bad=()=>fail(401,'Tên tài khoản, mật khẩu hoặc mã khôi phục không đúng.')
const ttl=30*86400
const tables=[...schema,
 'CREATE TABLE IF NOT EXISTS gs_test_revision (uid TEXT PRIMARY KEY,rev INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS gs_accounts (uid TEXT PRIMARY KEY,name TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,verifier TEXT NOT NULL,recovery TEXT NOT NULL,epoch INTEGER NOT NULL DEFAULT 1,seed INTEGER NOT NULL,rev INTEGER NOT NULL DEFAULT -1,updated INTEGER,save TEXT,unverified INTEGER NOT NULL DEFAULT 0)',
 'CREATE TABLE IF NOT EXISTS gs_sessions (hash TEXT PRIMARY KEY,uid TEXT NOT NULL,epoch INTEGER NOT NULL,expires INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS gs_limits (key TEXT PRIMARY KEY,expires INTEGER NOT NULL,n INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS gs_checkpoints (uid TEXT,slot INTEGER,rev INTEGER,save TEXT,PRIMARY KEY(uid,slot))'
]
const initialized=new WeakSet()
function guard(x,depth=0){
 if(depth>15||typeof x==='number'&&(!Number.isFinite(x)||Math.abs(x)>Number.MAX_SAFE_INTEGER))fail(400,'Sai dữ liệu.')
 if(typeof x==='string'&&(x.length>1024||/[<>\x00-\x08]/.test(x)||Object.hasOwn(Object.prototype,x)||x==='prototype'))fail(400,'Nội dung không hợp lệ.')
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){guard(k,depth+1);guard(v,depth+1)}
}
function checkBattle(s,a){
 const p=Q.VD.pending(s)?.battle||s.chieuHien?.pending||s.series?.pending
 const r=a.result
 if(!p||r?.gameId!==p.id||r.token!==p.token||!Array.isArray(r.units)||r.units.length!==p.teams.flat().length)stale()
 for(const u of r.units){
  const fighter=p.teams.flat().find(f=>f.fighterId===u.fighterId&&f.side===u.side)
  if(!fighter||typeof u.fell!=='boolean'||u.hp>u.maxHp||u.maxHp>fighter.resolvedStats.hp*20||
   ['hp','maxHp','damage','healing','taken','kills','assists'].some(k=>!Number.isFinite(u[k])||u[k]<0||u[k]>1e8))fail(400,'Số liệu trận đấu không hợp lệ.')
 }
 // These consistency checks do not establish who won. Ranked PvP uses an independent server simulation.
}
function advance(u,d){
 if(d.uid!==u.uid||d.rev!==u.rev)stale()
 if(d.op==='found'&&!u.save){
  const {club,crest,starter,tutorial}=d
  if(typeof club!=='string'||!/^[-\p{L}\p{M}\d ._]{1,22}$/u.test(club)||!club.trim()||typeof crest!=='string'||!/^[-a-z0-9_]{1,60}$/i.test(crest)||typeof tutorial!=='boolean')fail(400,'Kiểm tra tên phủ và huy hiệu.')
  const game=Q.foundClub(club,u.seed,{starter,tutorial},Q.starterUnlocks({getItem:()=>null}))
  game.crest=crest
  return {game:Q.validate(game),matches:0}
 }
 if(d.op!=='play'||!u.save||!Array.isArray(d.actions)||!d.actions.length||d.actions.length>40)fail(400,'Chỉ nhận lệnh chơi từ phủ online.')
 guard(d.actions)
 const before=Q.validate(JSON.parse(u.save))
 let next=before,matches=0
 for(const a of d.actions){
  if(typeof a?.type!=='string'||['state','game','save','roster','silver','revision','id','expectedRevision','receipts'].some(k=>Object.hasOwn(a,k)))fail(400,'Lệnh không hợp lệ.')
  const battle=a.type==='result'||a.type==='van-du'&&a.op==='tran-result'||a.type==='chieu-hien'&&a.op==='result'
  if(battle){checkBattle(next,a);matches++}
  else if('result' in a)fail(400,'Không nhận kết quả ngoài trận.')
  const rev=next.revision
  next=Q.command(next,{...a,id:a.type==='result'?'result:'+a.result.gameId:'campaign:'+rev,expectedRevision:rev})
  if(next.revision!==rev+1)stale()
 }
 if(d.journal)globalThis.GSApprovedHome.record(before,next,d.actions[0],Q)
 return {game:next,matches}
}
async function account(request,db,local=false){
 const headers=new Headers({'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'})
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers})
 try{
  const origin=local?'http://127.0.0.1:5492':'https://giangson.pages.dev'
  if(request.headers.get('Origin')!==origin||!local&&new URL(request.url).origin!==origin)fail(403,'Sai nguồn yêu cầu.')
  if(local){
   headers.set('Access-Control-Allow-Origin',origin);headers.set('Access-Control-Allow-Credentials','true')
   headers.set('Access-Control-Allow-Methods','POST');headers.set('Access-Control-Allow-Headers','Content-Type')
   if(request.method==='OPTIONS')return reply({})
  }
  if(request.method!=='POST'||request.headers.get('Content-Type')!=='application/json')fail(400,'Sai định dạng.')
  const len=Number(request.headers.get('Content-Length'))
  if(len>131072)fail(413,'Yêu cầu không đúng kích thước.')
  const body=await request.text();if(body.length>131072)fail(413,'Lệnh quá dài.')
  let d;try{d=JSON.parse(body)}catch{fail(400,'Sai định dạng.')}
  if(!local&&d?.op==='test-status')return reply({testing:(request.headers.get('Cookie')||'').split(/; */).includes('__Secure-gs_test=1')})
  if(!d||!['register','recover','login','logout','load','found','play','rank'].includes(d.op))fail(400,'Lệnh không hợp lệ.')
  const q=(text,...params)=>params.length?db.prepare(text).bind(...params):db.prepare(text)
  if(!initialized.has(db)){await db.batch(tables.map(t=>q(t)));initialized.add(db)}
  const now=Date.now(),cookie=local?'gs_local':'__Secure-gs_account'
  const setCookie=(sid,age)=>headers.set('Set-Cookie',cookie+'='+sid+'; Path=/api/phu; HttpOnly; SameSite=Strict; Max-Age='+age+(local?'':'; Secure'))
  const sid=await digest((request.headers.get('Cookie')||'').split(/; */).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||'')
  if(d.op==='logout'){
   await q('DELETE FROM gs_sessions WHERE hash=?',sid).run()
   setCookie('',0);return reply({})
  }
  const get=()=>q('SELECT a.* FROM gs_sessions s JOIN gs_accounts a ON a.uid=s.uid AND s.epoch=a.epoch WHERE s.hash=? AND s.expires>?',sid,now).first()
  const view=u=>({name:u.name,uid:u.uid,rev:u.rev,updated:u.updated,seed:u.save?undefined:u.seed,game:u.save?Q.validate(JSON.parse(u.save)):null,unverified:u.unverified})
  if(['register','login','recover'].includes(d.op)){
   const name=String(d.name||'').toLowerCase().trim()
   if(!/^[a-z0-9_]{4,24}$/.test(name)||typeof d.proof!=='string'||!/^[a-f0-9]{64}$/.test(d.proof))fail(400,'Kiểm tra tên tài khoản và mật khẩu.')
   const ip=request.headers.get('CF-Connecting-IP')||'local'
   const bucket=Math.floor(now/600000)
   const rate=await db.batch([await digest(ip+':'+bucket),'name:'+name+':'+bucket].map(k=>q('INSERT INTO gs_limits VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET n=n+1 RETURNING n',k,now+600000)))
   if(rate[0].results[0].n>60||rate[1].results[0].n>10)fail(429,'Thử quá nhiều lần. Hãy đợi 10 phút.')
   let u=await q('SELECT * FROM gs_accounts WHERE name=?',name).first()
   if(d.op==='register'&&u)fail(409,'Tên tài khoản đã được dùng.')
   const salt=d.op==='login'&&u?u.salt:random(16)
   const verifier=await derive(d.proof,salt)
   const recovery=d.op==='login'?undefined:random(16)
   if(d.op==='register'){
    const uid=random(16),seed=crypto.getRandomValues(new Uint32Array(1))[0]||1
    const result=await q('INSERT OR IGNORE INTO gs_accounts(uid,name,salt,verifier,recovery,seed) VALUES(?,?,?,?,?,?)',uid,name,salt,verifier,await digest(recovery),seed).run()
    if(!result.meta.changes)fail(409,'Tên tài khoản đã được dùng.')
    u=await q('SELECT * FROM gs_accounts WHERE uid=?',uid).first()
   }else if(d.op==='recover'){
    const hash=await digest(String(d.code||'').toLowerCase().replace(/[-\s]/g,''))
    if(!u)bad()
    const result=await q('UPDATE gs_accounts SET verifier=?,salt=?,recovery=?,epoch=epoch+1 WHERE uid=? AND recovery=? RETURNING *',verifier,salt,await digest(recovery),u.uid,hash).first()
    if(!result)bad()
    u=result
   }else if(!u||await digest(verifier)!==await digest(u.verifier))bad()
   const secret=random()
   await db.batch([q('DELETE FROM gs_sessions WHERE hash=? OR expires<=? OR (uid=? AND epoch<>?)',sid,now,u.uid,u.epoch),q('DELETE FROM gs_limits WHERE expires<=?',now),q('INSERT INTO gs_sessions VALUES(?,?,?,?)',await digest(secret),u.uid,u.epoch,now+ttl*1000)])
   setCookie(secret,ttl)
   return reply({...view(u),recovery})
  }
  const u=await get()
  if(!u)fail(401,'Cần đăng nhập.')
  // Only successful save writes from this browser are excluded. No account flag on login.
  const testRevision=!local&&(request.headers.get('Cookie')||'').split(/; */).includes('__Secure-gs_test=1')?
    (uid,rev)=>q('INSERT OR REPLACE INTO gs_test_revision(uid,rev) SELECT ?,? WHERE changes()=1',uid,rev):null
  if(d.op==='rank'){guard(d);return reply(await rank({q,u,d,now,db,random,digest,sid,stale,testRevision}))}
  if(d.op==='load')return reply(view(u))
  let out
  try{out=advance(u,d)}catch(e){if(e.status)throw e;fail(422,'Máy chủ không chấp nhận thao tác này.')}
  const {game,matches}=out,save=JSON.stringify(game)
  if(encoder.encode(save).length>1900000)fail(413,'Bản lưu vượt dung lượng. Tiến độ trước đó vẫn an toàn.')
  const batch=[]
  if(u.save&&game.week!==JSON.parse(u.save).week)batch.push(q('INSERT OR REPLACE INTO gs_checkpoints SELECT uid,?,rev,save FROM gs_accounts WHERE uid=? AND rev=? AND epoch=?',game.week%2,u.uid,u.rev,u.epoch))
  batch.push(q('UPDATE gs_accounts SET save=?,rev=?,updated=?,unverified=unverified+? WHERE uid=? AND rev=? AND epoch=? AND EXISTS(SELECT 1 FROM gs_sessions WHERE hash=? AND uid=? AND epoch=?)',save,game.revision,now,matches,u.uid,u.rev,u.epoch,sid,u.uid,u.epoch))
  if(testRevision)batch.push(testRevision(u.uid,game.revision))
  const results=await db.batch(batch)
  if(!results.at(-1).meta.changes)stale()
  return reply({rev:game.revision,updated:now,unverified:u.unverified+matches,hash:await digest(save)})
 }catch(e){
  if(!e.status)console.error('GS account error',e.name)
  return reply({error:e.status?e.message:'Chưa kết nối được kho lưu.'},e.status||503)
 }
}
export const onRequest=({request,env})=>account(request,env.GS_STATS)
