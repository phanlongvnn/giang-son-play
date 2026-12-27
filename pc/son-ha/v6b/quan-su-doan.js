'use strict'
// Quân sư đoán ván sau (docs/THIET_KE_QUAN_SU_DOAN_TRAN.md trong workspace).
// Thua một ván giải hoặc cúp: đánh ngầm ván kế trên bản sao save, cùng seed, tối đa 8 cách, rồi đưa đúng một lời.
// Không ghi save, không đổi đội hình. Vào ván thật thì dừng thử ngay.
const doan={van:'',xong:false,win:false,noi:'',theo:'',lan:0}
// Mã ván đang cần lời khuyên, rỗng khi không áp dụng. Chỉ mùa 1 và 2 (chủ máy chốt 22/12/2026).
function doanVan(){
 const z=game?.series
 if(!z||z.settled||z.pending||game.season>2||!['league','cup'].includes(z.kind)||Q.teamSize(game)!==5)return ''
 if(!window.GSAdvisor||GSAdvisor.mode==='off'||z.results.at(-1)?.outcome!=='lose')return ''
 return z.id+':'+z.results.length
}
// Đội hình và chiến thuật, không phụ thuộc thứ tự trong danh sách.
function doanDoi(g){
 const own=Q.lineup(g),cells=Q.lineCells(g,own)
 return JSON.stringify([own.map((f,i)=>[f.id,...cells[i],g.tactics.personal[f.id]||{behavior:'team'}]).sort((a,b)=>a[0]<b[0]?-1:1),g.tactics.plan])
}
// Áp đội giống hệt nút Áp dụng ở màn Đội hình (applyTeam): đủ người theo thứ tự ô, rồi mẫu đội.
function doanAp(g,team,plan){
 const order=team.slice().sort((a,b)=>a.col*3-a.row-(b.col*3-b.row))
 return [{type:'lineup',ids:order.map(t=>t.f.id)},...order.map(t=>({type:'place',fid:t.f.id,row:t.row,col:t.col})),{type:'team-plan',plan}].reduce(reduce,g)
}
function doanCach(g){
 const own=Q.lineup(g),cells=Q.lineCells(g,own),plan=g.tactics.plan,last=g.series.results.at(-1)
 const team=own.map((f,i)=>({f,row:cells[i][0],col:cells[i][1]}))
 const name=f=>g.roster.filter(x=>x.key===f.key).length>1?f.name:Q.D.units[f.key].displayName // phủ có hai người cùng loại thì gọi tên riêng
 const list=[{noi:'giữ thế trận này',tao:()=>g}]
 for(const p of Q.TACTIC_PLANS)if(p!==plan&&Q.planOpen(g,p))list.push({noi:'đánh theo '+tactics[Q.TACTIC_PLANS.indexOf(p)][0],tao:()=>doanAp(g,team,p)})
 // Người ngã sớm nhất ở ván vừa thua đổi chỗ trước với người trụ lâu nhất.
 const fell=t=>last.obs?.units?.[t.f.id]?.fell??(last.units.find(u=>u.side===0&&u.fighterId===t.f.id)?.fell?500:999)
 const [weak,...rest]=team.slice().sort((a,b)=>fell(a)-fell(b))
 // Chỉ thử dự bị đã nạp hình trong sân: nạp mới làm giao diện khựng hơn 0,1 giây.
 const art=arenaFrame?.contentWindow?.BQArt,coHinh=key=>!art||art.has([key])
 const bench=g.roster.filter(f=>!own.includes(f)&&Q.supported(f)&&!f.travelId&&!f.injury&&coHinh(f.key)).sort((a,b)=>Q.level(b)-Q.level(a))
 const sub=bench.find(f=>Q.role(f)===Q.role(weak.f))||bench[0]
 for(const other of rest.reverse().slice(0,sub?3:4))list.push({noi:'đổi chỗ '+name(weak.f)+' với '+name(other.f),
  tao:()=>doanAp(g,team.map(t=>t===weak?{...t,row:other.row,col:other.col}:t===other?{...t,row:weak.row,col:weak.col}:t),plan)})
 if(sub)list.push({noi:'cho '+name(sub)+' vào thay '+name(weak.f),tao:()=>doanAp(g,team.map(t=>t===weak?{...t,f:sub}:t),plan)})
 return list.slice(0,8)
}
const doanNghi=ms=>new Promise(r=>setTimeout(r,ms))
async function doanThu(van){
 while(doan.van===van&&doanVan()===van){
  const g=game,frame=arenaFrame,bridge=frame?.contentWindow?.BQ60Bridge
  if(waiting||!bridge?.ready||!bridge.trial){await doanNghi(500);continue}
  const doi=doanDoi(g)
  let seen=g,same=true
  const con=()=>{
   if(game!==seen){seen=game;same=doanVan()===van&&doanDoi(game)===doi}
   return same&&!waiting&&doan.van===van&&doanVan()===van&&arenaFrame===frame
  }
  let best=null
  for(const c of doanCach(g)){
   if(!con())break
   try{
    const next=c.tao(),input=reduce(next,{type:'next-game'}).series.pending
    const r=await bridge.trial({...input,token:input.token+':thu:'+(++doan.lan),tier:g.tier},con)
    if(!r)continue
    const foe=r.units.reduce((n,u)=>n+(u.side?u.hp:0),0),win=r.outcome==='win'
    if(win||!best||foe<best.foe)best={win,foe,noi:c.noi,theo:doanDoi(next)}
    if(win)break
   }catch(e){console.warn('Quân sư bỏ qua một cách thử',e)}
  }
  if(!con()){await doanNghi(300);continue} // vừa đổi đội: thử lại từ đội mới
  doan.noi=''
  if(best){doan.win=best.win;doan.noi=best.noi;doan.theo=best.theo}
  doan.xong=true
  return doanVe()
 }
 if(doan.van===van)doan.van='' // bỏ dở: lần hiện sau thử lại
}
function doanLoi(){
 if(!doan.xong)return 'Để ta xem thế trận ván sau…'
 if(!doan.noi)return '' // không cách nào chạy được
 const z=game.series,giu=doanDoi(game)===doan.theo // đã làm theo lời thì khuyên giữ, không bảo đổi lần nữa
 if(!doan.win)return 'Cường địch, khó thắng. '+(giu?'Giữ thế trận này vẫn là tốt nhất.':'Cơ hội nhất là '+doan.noi+'.')
 const hoa=z.results.some(r=>r.outcome==='win')?'Có cơ hội thắng ván quyết định.':'Có cơ hội gỡ hòa.'
 return (giu?'Cứ giữ thế trận này':doan.noi[0].toUpperCase()+doan.noi.slice(1))+'. '+hoa
}
function doanVe(){
 const loi=doanVan()===doan.van?doanLoi():''
 for(const el of document.querySelectorAll('.quanSuDoan')){el.textContent=loi&&'Quân sư · '+loi;el.hidden=!loi}
}
// Gắn dòng quân sư trước phần tử at. Trả true khi ván này quân sư có việc để nói.
function doanGan(at){
 const van=doanVan()
 if(!van||!at)return false
 if(doan.van!==van){
  Object.assign(doan,{van,noi:'',theo:'',xong:false})
  doanThu(van)
 }
 const line=document.createElement('div')
 line.className='matchAdvice quanSuDoan'
 line.setAttribute('role','status')
 at.before(line)
 doanVe()
 return !line.hidden
}
