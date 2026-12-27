'use strict'
const isCampaign=true,slot=BQGame60.KEY,units=[],clubs=[],enemy=[]
const copy=x=>structuredClone(x),present=a=>a.filter(x=>x!=null)
let s,game,memoryOnly=false,stockList=[],run,rev,settings
const fmt=n=>Number(n).toLocaleString('vi-VN'),signed=n=>(n>0?'+':'')+fmt(n)
const xpText=n=>fmt(Math.round(n*10)/10) // chỉ làm tròn khi hiện, save giữ nguyên phần lẻ
const khongCham=c=>c.replace(/(?<!\.)\.$/,'') // lời nói ở Phủ không có dấu chấm cuối câu
const me=id=>s.roster.find(p=>p.id===id),lineup=()=>present(s.team),healthy=()=>s.roster.filter(p=>!p.inj&&!p.source.travelId)
const wage=()=>Q.totalWage(game),silver=()=>game.silver,stock=()=>stockList,cost=p=>p.quote.purchaseCost
const power=ids=>teamPower(ids),foePower=()=>measuredPower(enemy).value
const ready=()=>lineup().length===Q.teamSize(game)&&lineup().every(i=>!me(i).inj),shortage=()=>healthy().length<Q.teamSize(game)
const nextAction=()=>s.rookie?'Tuyển tân binh':shortage()?'Tuyển người':ready()?'Xem đội':'Xếp đội'
const rival=()=>clubs[s.opp]||'Chưa xác định',competition=()=>Q.event(game).name,canScout=()=>s.scout>=4
const changes=()=>copy({team:s.team,tactic:s.tactic,orders:s.orders,leader:s.leader})
const pending=()=>!!s.choice
const tactics=[
 ['Cân bằng','Đỡ đòn giữ tuyến, quân tầm xa giữ khoảng cách.',1],
 ['Bảo vệ chủ lực','Đỡ đòn và cận chiến lùi về che cho chủ lực.',1],
 ['Ép giao tranh','Cận chiến chủ động áp sát, hỗ trợ bám đội.',1],
 ['Đánh hàng sau','Ưu tiên tiếp cận tuyến sau.',2]]
