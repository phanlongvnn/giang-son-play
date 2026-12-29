const allowed=['https://giangson.pages.dev','https://phanlongvnn.github.io']
const areas=['Vào game','Quản lý phủ','Đội hình','Trận đấu','Lưu game','Website','Khác']
export async function onRequest({request,env}){
 const origin=request.headers.get('Origin')
 const headers={'Cache-Control':'no-store','Vary':'Origin'}
 const reply=(status,data={})=>Response.json(data,{status,headers})
 if(!allowed.includes(origin))return reply(403)
 headers['Access-Control-Allow-Origin']=origin
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'}})
 if(request.method!=='POST')return reply(405)
 if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415)
 const size=Number(request.headers.get('content-length'))
 if(!size||size>12000)return reply(413)
 const v=await request.json().catch(()=>null)
 const check=v?.check===true && Object.keys(v).length===1
 if(!check&&(!v||!areas.includes(v.area)||typeof v.id!=='string'||!/^GS-[A-F0-9]{16}$/.test(v.id)))return reply(400)
 const valid=(s,min,max)=>typeof s==='string'&&s.trim().length>=min&&s.length<=max
 if(!check&&(!valid(v.title,4,120)||!valid(v.details,10,2000)||!valid(v.device,0,120)))return reply(400)
 try{
  const db=env.GS_STATS
  await db.prepare("CREATE TABLE IF NOT EXISTS bug_reports (id TEXT PRIMARY KEY, received_vn TEXT NOT NULL, status TEXT DEFAULT 'Mới', area TEXT, title TEXT, details TEXT, device TEXT)").run()
  await db.prepare("CREATE INDEX IF NOT EXISTS bugs_time ON bug_reports(received_vn)").run()
  if(check){await db.prepare("SELECT id,received_vn,status,area,title,details,device FROM bug_reports LIMIT 0").all();return reply(200,{ready:true})}
  const result=await db.prepare(`INSERT OR IGNORE INTO bug_reports(id,received_vn,area,title,details,device)
    SELECT ?,datetime('now','+7 hours'),?,?,?,? WHERE (SELECT count(*) FROM bug_reports WHERE received_vn>=datetime('now','+7 hours','-1 minute'))<30`).bind(v.id,v.area,v.title.trim(),v.details.trim(),v.device.trim()).run()
  if(!result.meta.changes&&!await db.prepare('SELECT 1 FROM bug_reports WHERE id=? AND title=? AND details=?').bind(v.id,v.title.trim(),v.details.trim()).first())return reply(429)
  return reply(200,{id:v.id})
 }catch{return reply(503)}
}
