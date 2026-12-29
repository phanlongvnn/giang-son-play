const allowed=['https://giangson.pages.dev','https://phanlongvnn.github.io']
const areas=['Vào game','Quản lý phủ','Đội hình','Trận đấu','Lưu game','Website','Khác']
export async function onRequest({request,env}){
 const origin=request.headers.get('Origin')
 const headers={'Cache-Control':'no-store','Vary':'Origin'}
 const reply=(status,data={})=>Response.json(data,{status,headers})
 if(origin!=='null'&&!allowed.includes(origin))return reply(403)
 headers['Access-Control-Allow-Origin']=origin
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'}})
 if(request.method!=='POST')return reply(405)
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415)
 const size=Number(request.headers.get('content-length'))
 if(!size||size>780000)return reply(413)
 const v=await request.json().catch(()=>null)

 const db=env.GS_STATS

 const validId=id=>typeof id==='string'&&/^GS-[A-F0-9]{16}$/.test(id)
 const statuses=['Mới','Đang xử lý','Đã sửa','Cần thêm thông tin']
 if(v?.action==='status'&&origin!=='null'){
  if(!validId(v.id))return reply(400)
  const row=await db.prepare('SELECT status FROM bug_reports WHERE id=?').bind(v.id).first()
  return row?reply(200,{status:row.status}):reply(404)
 }
 const manager=origin===allowed[0]&&v?.action==='manage'
 if(origin==='null'||manager){
  if(typeof v?.key!=='string'||v.key.length!==64)return reply(403)
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v.key))),x=>x.toString(16).padStart(2,'0')).join('')
  if(manager?hash!=='dde188af3992bef570e64c7047a0cbd9a96afc39de822b78f3f82168fdbbf98d':hash!=='89156228a4f28bc7cb3711408effefaa8341fdd099772eb0b0b354be4d69e283')return reply(403)
  if(manager&&v.update){
   if(!validId(v.update)||!statuses.includes(v.status)||!statuses.includes(v.before))return reply(400)
   const result=await db.prepare('UPDATE bug_reports SET status=? WHERE id=? AND status=?').bind(v.status,v.update,v.before).run()
   return result.meta.changes?reply(200,{ok:true}):reply(409)
  }
  if(v.photo){
   if(!validId(v.photo))return reply(400)
   const row=await db.prepare('SELECT jpeg FROM bug_photos WHERE id=?').bind(v.photo).first()
   return row?reply(200,row):reply(404)
  }
  const offset=Number.isSafeInteger(v.offset)&&v.offset>=0?v.offset:0
  const filter=manager&&statuses.includes(v.filter)?v.filter:''
  const id=manager&&validId(v.id)?v.id:''
  const rows=await db.prepare("SELECT b.*, p.id IS NOT NULL AS photo FROM bug_reports b LEFT JOIN bug_photos p ON p.id=b.id WHERE (?='' OR b.status=?) AND (?='' OR b.id=?) ORDER BY b.received_vn DESC,b.rowid DESC LIMIT 31 OFFSET ?").bind(filter,filter,id,id,offset).all()
  return reply(200,rows.results)
 }
 const image=v?.image??''
 if(typeof image!=='string'||image.length>760000)return reply(413)
 if(image){
  try{
   const bytes=atob(image)
   if(!image.startsWith('/9j/')||bytes.length<100||!bytes.endsWith('\xff\xd9'))return reply(400)
  }catch{return reply(400)}
 }
 const check=v?.check===true && Object.keys(v).length===1
 if(!check&&(!v||!areas.includes(v.area)||typeof v.id!=='string'||!/^GS-[A-F0-9]{16}$/.test(v.id)))return reply(400)
 const valid=(s,min,max)=>typeof s==='string'&&s.trim().length>=min&&s.length<=max
 if(!check&&(!valid(v.title,4,120)||!valid(v.details,10,2000)||!valid(v.device,0,120)))return reply(400)
 try{
  await db.prepare("CREATE TABLE IF NOT EXISTS bug_photos (id TEXT PRIMARY KEY REFERENCES bug_reports(id) ON DELETE CASCADE, jpeg TEXT NOT NULL)").run()
  await db.prepare("CREATE TABLE IF NOT EXISTS bug_reports (id TEXT PRIMARY KEY, received_vn TEXT NOT NULL, status TEXT DEFAULT 'Mới', area TEXT, title TEXT, details TEXT, device TEXT)").run()
  await db.prepare("CREATE INDEX IF NOT EXISTS bugs_time ON bug_reports(received_vn)").run()
  if(check){await db.prepare("SELECT id,received_vn,status,area,title,details,device FROM bug_reports LIMIT 0").all();return reply(200,{ready:true,photos:true})}
  const insert=db.prepare(`INSERT OR IGNORE INTO bug_reports(id,received_vn,area,title,details,device)
    SELECT ?,datetime('now','+7 hours'),?,?,?,? WHERE (SELECT count(*) FROM bug_reports WHERE received_vn>=datetime('now','+7 hours','-1 minute'))<30`).bind(v.id,v.area,v.title.trim(),v.details.trim(),v.device.trim())
  const result=image?(await db.batch([insert,db.prepare('INSERT OR IGNORE INTO bug_photos(id,jpeg) SELECT id,? FROM bug_reports WHERE id=? AND title=? AND details=? AND area=? AND device=?').bind(image,v.id,v.title.trim(),v.details.trim(),v.area,v.device.trim())]))[0]:await insert.run()
  if(!result.meta.changes&&!await db.prepare('SELECT 1 FROM bug_reports WHERE id=? AND title=? AND details=?').bind(v.id,v.title.trim(),v.details.trim()).first())return reply(429)
  return reply(200,{id:v.id})
 }catch{return reply(503)}
}
