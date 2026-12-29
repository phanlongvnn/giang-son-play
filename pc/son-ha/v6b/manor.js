'use strict'
// Normal season only. The weekly prototype and preseason keep their own home screens.
const manorSites=[
 ['Chợ · Chiêu mộ',"go('market')",10,53,18,23],
 ['Nhiệm vụ','missions()',25,42,11,18],
 ['Chính điện · Ngân khố','budget()',50,33,36,30],
 ['Thám báo',"go('scouts')",87,37,12,15],
 ['Sân tập · Xếp đội',"go('squad')",85,55,24,20]
]
function manorScene(){
 const sites=manorSites.map(([name,action,x,y,w,h],i)=>b('<span>'+name+(['cho',null,'kb','tb','vd'][i]?' · Cấp '+game.facilities[['cho',null,'kb','tb','vd'][i]]:'')+'</span>',action,'manorSite','','aria-label="'+name+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"')).join('')
 const actors=lineup().slice(0,5).map((id,i)=>{
  const p=me(id)
  return b(actor(p)+(fitness(p)<40?'<em class="fatigue">Phong độ '+fitness(p)+'%</em>':''),'showUnit('+id+')','villager',p.name+' · '+p.type+' · '+p.power+' lực · Phong độ '+fitness(p)+'%','aria-label="'+attr(p.name)+'" style="left:'+[28,39,50,61,70][i]+'%;bottom:'+[19,28,15,27,19][i]+'%;--dir:'+(i>=3?-1:1)+'"')
 }).join('')
 return '<div class="scenery"><div class="village">' +sites+actors+questBox()+'</div></div>'+(questLive()?'':seasonBoard())
}
const missionLinks={
 points:['flag','Giải đấu',"go('league')"],rank:['podium','Bảng xếp hạng',"go('league')"],
 finish:['scroll','Lịch mùa','calendar()'],reserves:['squad','Xếp đội',"go('squad')"],
 healthy:['heal','Xếp đội',"go('squad')"],level:['talent','Đấu sĩ','rosterBook()'],
 cards:['manual','Đấu sĩ','rosterBook()'],upgrade:['seal','Cơ sở',"go('facility')"],fund:['purse','Ngân khố','budget()']
}
function seasonBoard(full=false){
 const items=agenda(),done=missionCount()
 if(!items.length)return ''
 if(!full&&done===items.length)return ""
 const rows=items.filter(o=>full||!o.paid).map(o=>{
  const gift=o.paid?'':' · '+Q.VD.missionGifts(game,o).map(GSKho.ten).join(' + ')
  const [icon,label,dest]=o.type==='cards'&&pending()?['manual','Chọn thẻ','cards()']:missionLinks[o.type]||['edict','Nhiệm vụ','missions()']
  if(!full)return b(stamp(icon)+'<span>'+attr(o.title)+'</span><strong>'+o.progress+'/'+o.target+'</strong>',dest,'questRow','+'+money(o.reward)+gift+' · '+label)
  const ratio=Math.max(0,Math.min(100,100*o.progress/o.target))
  const mark=o.paid?'<span class="paidSeal">Đã nhận</span>':'<strong>+'+money(o.reward)+'</strong>'
  const text='<span class="goalText"><b>'+attr(o.title)+'</b><span class="goalTrack"><i style="width:'+ratio+'%"></i></span></span>'
  const hint=(o.paid?'Đã nhận '+money(o.reward)+' · ':'')+'Mở '+label+gift
  return b(stamp(icon)+text+'<span class="goalValue">'+o.progress+'/'+o.target+mark+'</span>',dest,'manorGoal'+(o.paid?' paid':''),hint)
 }).join('')
 if(!full)return '<div class="quests" role="group" aria-label="Nhiệm vụ mùa">'+rows+'</div>'
 return '<div class="seasonBoard"><div class="pair">'+h('Nhiệm vụ mùa')+b(done+' / '+items.length+'　›','missions()','bare','Chi tiết phần thưởng')+'</div>'+rows+'</div>'
}
let manorRecovery
function rememberRecovery(previous,next){
 if(previous.week===next.week&&previous.season===next.season)return
 const names=previous.roster.filter(p=>p.injury&&next.roster.some(f=>f.id===p.id&&!f.injury)).map(p=>p.name)
 manorRecovery={run,season:next.season,week:next.week,names}
}
function manorNews(){
 const r=manorRecovery
 return r?.run===run&&r.season===s.season&&r.week===s.week&&r.names.length?[r.names.join(', ')+' đã bình phục',...s.news]:s.news
}
function bulletin(){
 pop('Bảng công cáo',seasonBoard(true)+h('Tin trong phủ')+'<div class="bulletinNews">'+manorNews().map(n=>note(attr(n))).join('')+'</div>',act('Lịch sử thi đấu','historyBook()')+closeButton(),'bulletin')
}
function manorActions(){
 const n=game.aiMarket.offers.length,z=game.series,advance=z?.settled||game.side?.receipt||stage()==='rest'
 const need=!ready()&&!z?.pending&&(advance||(!z&&sideWeek()&&!s.rookie))
 return (need?green(stamp('squad')+' '+nextAction(),'work()'):'')+
  (pending()?green(stamp('manual')+' Chọn thẻ · '+cardQueue().length,'cards()'):'')+
  (GSPhuChu.coKhach()?green(stamp('seal')+' Có người xin gặp','GSPhuChu.tiepKhach()'):'')+
  (n?act(stamp('purse')+' Hỏi mua · '+n,'offers()'):'')
}
function manorHome(){
 const side='<div class="stack manorSide">'+matchup()+'</div>'
 layout(split('<section class="land">'+manorScene()+'</section>',side),manorActions()+act('Lịch sử','historyBook()'),progress(true),'home manor')
 window.GSV6Advisor?.home()
 questCoin()
}
