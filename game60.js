'use strict';
// Pure sixty-level management. Combat runs in the existing Trận Thử engine, never the retired simulator.
globalThis.BQGame60=(()=>{
 // Phạm vi MVP (docs/PHAM_VI_MVP.md): Bản thử tiếp tục thi đấu trong nước 5v5 ở Quốc tuyển đến khi mở Đại Minh. Công cụ mô phỏng 60 cấp đặt MVP.edition='full'.
 const MVP={edition:'demo',endTier:1},demoEnd=tier=>MVP.edition==='demo'&&tier<=MVP.endTier;
 const D=globalThis.BQ60Data,C=D.config.approved,R=D.config.proposed.management60Runtime,U=D.units,clone=x=>JSON.parse(JSON.stringify(x)),ranks=D.rankNames,KEY='bq_save_60_v1',BACKUP_BEFORE_UPDATE='bq_save_60_before_update',VERSION=15,roles={tank:'Đỡ đòn',melee:'Cận chiến',ranged:'Tầm xa',mage:'Pháp sư',support:'Hỗ trợ',siege:'Công thành'};

 // Điều chỉnh nền trước khi áp dụng cá tính, tăng trưởng, thẻ và thiên phú.
 for(const [key,factor] of Object.entries(R.baseStatFactors||{})){
  const unit=U[key];
  unit.baseStats=Object.fromEntries(Object.entries(unit.baseStats).map(([stat,value])=>[stat,value*factor]));
 }
 const assert=(v,m)=>{if(!v)throw Error(m)},XP_TABLE=(coefficient=C.xp.totalFormula.lateCoefficient)=>{const p=C.xp.totalFormula,t=[0,0];for(let l=2;l<=60;l++)t[l]=t[l-1]+(l<=p.earlyEndLevel?2*l+p.levelOffset-2:Math.round(p.lateBase+coefficient*Math.pow(l-p.earlyEndLevel,p.lateExponent)));return t},XPT=XP_TABLE(),xpAt=l=>XPT[Math.min(60,Math.max(1,l))],level=f=>{let l=1;while(l<60&&f.xp>=xpAt(l+1))l++;return l},supported=f=>!!U[f.key],role=f=>U[f.key]?.roleId||'unavailable';
// Vân Du · mọi thay đổi đi qua command và biên nhận của game.
const VD=(()=>{
 const data=globalThis.GSVanDuData;
 if(!data&&typeof require==='function')require('./pc/son-ha/v6b/van-du/data.js');
 const {P,TRUYEN,NOI,DAI}=globalThis.GSVanDuData||{};
 const {KHE,NHAKHE}=globalThis.GSVanDuData;
 Object.defineProperty(D.talents,'voikhonglui',{configurable:true,value:{
  id:'voikhonglui',slot:1,name:P.hauDue.nha.khe.thienPhu.ten,rank:3,
  family:'voikhonglui',fx:{},desc:'Công +10%, công cả đội +5%'
 }});
 function nextKhe(s){
  const d=s.vd;
  if(d.retryKhe>s.season)return null;
  return Object.keys(KHE).find(k=>!d.done.includes(k))
 }
 function quiz(d,rolls){
  const pool=NHAKHE.hoi.map((_,i)=>i).filter(i=>!d.lastKhe?.includes(i));
  const take=i=>pool.splice(Math.floor(rolls[i]*pool.length),1)[0];
  const questions=[take(0),take(1),NHAKHE.hoi.length];
  const orders=questions.map((_,i)=>{
   const a=[1,2,3];
   for(let j=2;j;j--){const k=Math.floor(rolls[2+i*2+j]*(j+1));[a[j],a[k]]=[a[k],a[j]]}
   return a
  });
  return {questions,orders,answers:[]}
 }
 function answer(s,t,a){
  const d=s.vd,q=t?.quiz;
  assert(t?.key==='khe7'&&q&&t.id===a.trip&&!t.result&&a.index===q.answers.length&&[0,1,2].includes(a.choice),'Câu hỏi đã qua');
  q.answers.push(q.orders[a.index][a.choice]);
  if(q.answers.length<P.hauDue.soCau)return;
  const f=s.roster.find(p=>p.id===t.fid),base=C.xp.baseByCompetitionTier[({4:'domestic4',3:'domestic3',2:'domestic2',1:'daiMinh'})[s.tier]];
  const before=f.xp;grantXp(s,f,Math.round(base*t.n*P.qua.xpDuongTuan));delete f.travelId;
  const score=q.answers.filter(x=>x===1).length;
  const win=q.answers.at(-1)===1&&score>=P.hauDue.dungDeTheo;
  t.result={score,win,loot:['+'+(f.xp-before)+' XP']};
  if(!win){
   d.lastKhe=q.questions.slice(0,2);d.retryKhe=s.season+P.hauDue.hoiLaiSauMua;
   d.hintsKhe=Math.min((d.hintsKhe||0)+1,NHAKHE.goiy.length);return
  }
  const avg=Math.round(s.lineup.reduce((n,id)=>n+level(s.roster.find(p=>p.id===id)),0)/s.lineup.length);
  // Giữ riêng chuỗi gieo Vân Du, chỉ chia sẻ bộ đếm mã đấu sĩ.
  const rng={rngState:d.rngState,nextId:s.nextId};
  const p=newFighter(rng,NHAKHE.nghe,{age:22,khe:true,level:avg,growth:{...KHE_GROWTH}});
  d.rngState=rng.rngState;s.nextId=rng.nextId;
  p.name=NHAKHE.ten;
  const delay=score<P.hauDue.soCau;
  d.guests.push({khe:true,id:t.id,f:p,price:delay?Math.round(value(s,p)*.8):0,delay,week:s.week});
  d.done.push(t.key);d.log[t.key]=s.season;d.followKhe=false
 }

 const story=k=>KHE[k]||TRUYEN[k]||NOI[k]||DAI[k];
 const away=f=>!!f?.travelId;
 const pending=s=>s.vd?.trips.find(t=>t.due<=s.week);
 const busy=s=>s.series&&!s.series.settled;
 function init(s){
  if(s.vd){
   // Các bản cũ dùng tên làm khóa. Chỉ đổi người đã ký hoặc đang xin theo.
   // Không ghi lại snapshot của ván đang chờ.
   const d=s.vd,aliases=globalThis.GSVanDuData.legacyRecruits;
   if(aliases&&Array.isArray(d.signed)){
    const migrate=f=>{
     if(!f||f.heroId||!Object.hasOwn(aliases,f.name))return;
     const [name,key]=TRUYEN[aliases[f.name]].nguoi;
     if(f.key===key){f.name=name;f.heroId='vd-'+key}
    };
    for(const g of d.guests||[])migrate(g.f);
    if(d.signed.length)for(const f of s.roster||[])if(d.signed.includes(f.name))migrate(f);
    for(let i=0;i<d.signed.length;i++){
     const name=d.signed[i];
     if(Object.hasOwn(aliases,name))d.signed[i]=TRUYEN[aliases[name]].nguoi[0]
    }
   }
   return
  }
  s.vd={rngState:(s.rngState^0x6917fa21)>>>0||1,trips:[],log:{},done:[],memory:{},items:{},relics:[],signed:[],guests:[],treasures:{}};
  s.vd.cho=choMoi(s)
 }
 // Chợ Gò (docs/KICH_BAN_CHO_GO.md): mỗi mùa một phiên. Hàng tính từ seed của save và số mùa, tải lại không đổi.
 // ghe: số mùa đã ghé, mua: mùa ghé gần nhất, da: món đã mua trong mùa đó.
 const G=P.choGo,choMoi=s=>({seed:(s.vd.rngState^0x3c60e14b)>>>0,ghe:0,mua:0,da:[]});
 function sap(s){
  const c=s.vd.cho,so=k=>noise('cho-go/'+c.seed+'/'+s.season+'/'+k);
  const rut=(ds,n)=>{const co=ds.slice().sort((a,b)=>so(a)-so(b)).slice(0,n);return ds.filter(k=>co.includes(k))};
  return [...rut(G.binh,G.soBinh),...rut(G.quy,G.soQuy),...rut(Object.keys(G.vatPham),2)].map(key=>{
   const price=G.vatPham[key]??G.gia[key]
   return {key,price,sold:c.mua===s.season&&c.da.includes(key)}
  })
 }
 const choMo=s=>s.phase==='season'&&s.week===G.tuan&&!busy(s);
 function vaoCho(s){
  const c=s.vd.cho;assert(choMo(s),'Chợ Gò chỉ họp tuần '+G.tuan);
  if(c.mua!==s.season)Object.assign(c,{ghe:c.ghe+1,mua:s.season,da:[]})
 }
 function muaCho(s,item){
  const c=s.vd.cho;assert(choMo(s)&&c.mua===s.season,'Chợ Gò chỉ họp tuần '+G.tuan);
  const x=sap(s).find(x=>x.key===item);assert(x,'Sạp không có món này');assert(!x.sold,'Món này đã bán');assert(s.silver>=x.price,'Không đủ bạc');
  s.silver-=x.price;c.da.push(item);s.vd.items[item]=(s.vd.items[item]||0)+1
 }
 function groups(s,v){
  if(!P.vung[v]||s.season<P.vung[v].mua)return [];
  const d=s.vd,free=k=>!d.trips.some(t=>t.key===k)&&d.log[k]!==s.season;
  const le=Object.keys(TRUYEN).filter(k=>TRUYEN[k].vung===v&&!TRUYEN[k].khoa&&free(k));
  const open=o=>Object.keys(o).filter(k=>o[k].vung===v&&free(k)&&!d.done.includes(k)&&(o[k].can||[o[k].truoc]).every(x=>d.log[x]));
  const started=Object.values(P.truyenDai).filter(b=>b.mo&&b.hoi.some(h=>d.log[h.id])).flatMap(b=>b.hoi.map(h=>h.id));
  const fresh=le.filter(k=>!d.log[k]),old=le.filter(k=>d.log[k]);
  const key=nextKhe(s);if(d.followKhe&&KHE[key]?.vung===v&&free(key))return [[key],[],fresh,old];
  return [[...open(DAI),...fresh.filter(k=>started.includes(k))],open(NOI),fresh,old.filter(k=>!d.relics.includes(k)||TRUYEN[k].nguoi&&!d.signed.includes(TRUYEN[k].nguoi[0])),old]
 }
 const pool=(s,v)=>groups(s,v).find(g=>g.length)||[];
 const slots=s=>s.facilities.tb>=3?2:1;
 function reason(s,f){
  if(s.phase!=='season'||['preseason','chest'].includes(s.onboarding?.stage))return 'Chưa vào mùa';
  if(s.season===1&&s.week<5)return 'Mở từ tuần 5';
  if(s.week>14)return 'Đã qua tuần 14';
  if(busy(s))return 'Còn cuộc đấu dở';
  if(pending(s))return 'Có người trở về';
  if(s.vd.trips.length>=slots(s))return 'Đã đủ người đi';
  if(!f||!supported(f))return 'Chưa chọn người';
  if(away(f))return 'Đang đi xa';
  if(s.lineup.includes(f.id))return 'Đang ra sân';
  if(f.injury)return 'Bị thương · '+f.injury+' tuần';
  if(s.aiMarket.offers.some(o=>o.fighterId===f.id))return 'Có đề nghị mua';
  if(s.roster.filter(p=>supported(p)&&!p.injury&&!away(p)).length<teamSize(s)+2)return 'Cần thêm người khỏe';
  return ''
 }
 const talent=f=>P.nheGot[D.talents[f.talent]?.fx?.travel];
 function send(s,a,f){
  const d=s.vd,v=a.region,err=reason(s,f);assert(!err,err);
  const ks=pool(s,v);assert(ks.length,'Không còn truyện tại vùng này');
  const n=pick(d,P.lich.soTuan),ng=talent(f),days=Math.max(1,n-(ng&&rand(d)<ng.xacSuat?1:0));
  const t={seed:d.rngState,id:'vd-'+s.revision,fid:f.id,region:v,key:pick(d,ks),week:s.week,due:s.week+days,n,rolls:Array.from({length:12},()=>rand(d))};
  if(t.key==='khe7')t.quiz=quiz(d,t.rolls);
  d.trips.push(t);f.travelId=t.id;s.academy=s.academy.map(x=>x===f.id?null:x);syncAcademy(s)
 }
 function odds(f,kind){
  const row=P.ketQua[kind];assert(Array.isArray(row)&&kind!=='thuTu','Cách chọn không hợp lệ');
  const injury=row[3]*P.ketQua.heSoTheTrang[traitTier(f,'physique')]*(talent(f)?.heSoBiThuong||1);
  return [row[0],row[1],row[2]+row[3]-injury,injury]
 }
 function outcome(f,kind,r){return P.ketQua.thuTu[odds(f,kind).findIndex(p=>(r-=p)<0)]||'thuong'}
 // Chỉ cần nhớ các mốc có lời kể phụ thuộc vào kết quả trước.
 function scene(d,k){
  const b=story(k),past=d.storyResults||{};
  if(k==='bangvang'&&past.chantinh==='cat')
   return {...b,dan:'Con trăn chết trước thềm miếu đêm người của phủ canh. Nay cửa ô treo bảng thưởng lý trưởng. Cậu học trò từng đốt đền đang chép từng chữ.'};
  if(k==='vocuoi'&&['tiengga','chiendan','xaccao'].every(x=>['cat','duoc'].includes(past[x]))){
   const thoai=b.thoai.slice();
   thoai[2]='n|À, phủ các vị cứu thuyền, đuổi trộm, còn dẫn người ra khỏi hang của tôi. Đêm nay định cứu ai?';
   return {...b,thoai}
  }
  if(k==='mamcau'&&past.kemua!=='cat')
   return {...b,dan:'Sau hôm chàng rể đi hỏi mua vuốt, cô gái tự mang trả mâm cau. Hôm nay cô tới phủ, cầm theo bức thư hắn vừa gửi.'};
  return b
 }
 function ending(d,k,kind,result){
  const b=story(k),c=b.chon.find(x=>x.loai===kind);
  const text=b.ketNho?.[d.memory[b.bo]]?.[result]||c.ket?.[result]||b.ket[result];
  return c.danKet&&result!=='thuong'?c.danKet+' '+text:text
 }
 const bosses={
  chantinh:{name:'Trăn Tinh',seconds:30,goal:'Hạ Trăn Tinh trong 30 giây',bg:'vd-mieu-rung'},
  tiengga:{name:'Ngư Tinh',seconds:20,goal:'Trụ 20 giây hoặc hạ Ngư Tinh',bg:'vd-ghenh-da',hp:6850,attack:345,
   win:'Đèn đã qua ghềnh. Lưỡi dao của {a} mắc vào hàm cá. Kéo lên, hóa ra là một thanh tre bọc vải ướt. Trên đá có năm người ôm lồng gà bỏ chạy.',
   lose:'Thuyền chài lật úp. Vọng kéo {a} lên bờ. Thuyền buôn mắc cạn, mất hai kiện vải. Dưới chân ghềnh còn vương đầy lông gà.'},
  chiendan:{name:'Mộc Tinh',seconds:25,goal:'Phá cả hai rễ trong 25 giây',bg:'cay',hp:2400,attack:265,
   win:'Rễ thứ hai đứt phựt. Hai người lăn ra, tay còn nắm dây chão. Cậu bé nhặt gói xôi, ngồi ngay trên cái mặt nạ gỗ mà ăn.',
   lose:'{a} bị hất ra ngoài, tay vẫn nắm một đầu dây. Cậu bé lật mặt dưới sợi dây lên. “Rễ cây mà cũng phải thắt nút à?” Dân làng thôi đòi nộp người.'},
  xaccao:{name:'Hồ Tinh',seconds:24,goal:'Đánh trúng bóng thật 3 lần trong 24 giây',bg:'vd-dam-lau',hp:3000,attack:425,
   win:'Đến lần thứ ba, {a} cố tình hát sai. Cô gái bật cười. Cả hang cười theo. Một người đứng dậy, ngơ ngác hỏi sao mình còn mặc nguyên áo đi chợ.',
   lose:'Khi tỉnh lại, {a} nằm ngoài cửa hang. Một người đã ra được, đang che nắng cho khách bằng cuốn sách. Trên vách vẫn còn hai cái bóng, dù đèn đã tắt.'},
  khe3:{name:'Hổ dữ',seconds:25,goal:'Cả hai cùng trụ, ép hổ còn 30% máu trong 25 giây',bg:'khe-nen3',hp:11500,attack:255,
   win:'Hổ bỏ đường đèo. Người áo rách xin mượn vai Khê. Đi được một quãng, cô hỏi “Chân đau bên kia, sao anh cứ tựa bên này?”',
   lose:'Khê đập hai sống kiếm vào nhau, kéo hổ về phía rừng. Dân gánh củi tới tiếp ứng. Khi quay lại, cô thấy người áo rách đang cõng vị khách vừa cứu anh.'}
 }
 function bossBattle(s,t,f){
  const spec=bosses[t.key]
  const battle=pythonBattle(s,t,f)
  if(t.key==='chantinh')return battle
  const [friends,foes]=battle.teams,enemy=foes[0]
  enemy.name=spec.name;enemy.fighterId='vd-'+t.key
  Object.assign(enemy.resolvedStats,{hp:spec.hp,attack:spec.attack})
  if(t.key==='chiendan'){
   enemy.name='Rễ trước'
   foes.push({...clone(enemy),fighterId:'vd-re-sau',name:'Rễ sau',row:2,col:2})
  }
  if(t.key==='khe3'){
   friends.push({...clone(enemy),side:0,fighterId:'vd-khe-ban',heroId:'bui-khe',unitTypeId:'songkiem',name:'Bùi Khê',row:2,col:2,
    resolvedStats:{hp:2900,attack:106,armor:26,attackRate:1.75,moveSpeed:425,rageRate:3,skillBonus:0}})
  }
  battle.teamNames[1]=spec.name
  battle.size=Math.max(friends.length,foes.length)
  battle.mode=friends.length+'v'+foes.length
  return battle
 }
 function finishBoss(s,t,r){
  if(t.key==='chantinh')return finishPython(s,t,r)
  const spec=bosses[t.key]
  assert(spec&&t.battle&&!t.result,'Không có trận Vân Du đang chờ')
  validateResult(t.battle,r)
  const down=u=>u.fell||u.hp<=0,me=r.units.find(u=>u.fighterId===t.fid)
  const foes=r.units.filter(u=>u.side===1),lost=r.units.some(u=>!u.side&&down(u))
  const timeout=r.elapsed>=spec.seconds
  let won=foes.every(down)
  if(t.key==='tiengga')won||=timeout
  if(t.key==='khe3')won=foes[0].hp<=foes[0].maxHpAtStart*.30
  if(t.key==='xaccao'){
   const hits=r.foxHits
   assert(Array.isArray(hits)&&hits.length<=3&&hits.every((n,i)=>Number.isFinite(n)&&n>=0&&n<=r.elapsed&&n<24&&n%6>=2&&(!i||Math.floor(n/6)>Math.floor(hits[i-1]/6))),'Sai lượt đổi bóng')
   won=hits.length===3
  }
  assert(r.elapsed<=spec.seconds+.04&&(lost||won||timeout)&&r.outcome===(!lost&&won?'win':'lose'),'Sai kết cục Vân Du')
  const k=down(me)?'thuong':!lost&&won?'cat':'khong'
  reward(s,t,s.roster.find(f=>f.id===t.fid),'lieu',k)
  t.result.tranText=k==='cat'?spec.win:spec.lose
  t.battle=null
 }

 function pythonBattle(s,t,f){
  const id=t.id+':'+t.key,seed=t.seed>>>0||1
  const fx=effects(f).reduce((o,e)=>{for(const [k,v] of Object.entries(e))if(typeof v==='number')o[k]=(o[k]||0)+v;return o},{crit:CRIT_BASE})
  const base={row:1,col:1,tactics:{behavior:'team'},captain:false}
  // Bù quân số khi đánh boss. Tốc đánh, di chuyển và tích nộ giữ đúng chỉ số của võ tướng.
  const stats=resolved(f,[f])
  stats.hp*=2
  stats.armor*=2
  stats.attack=Math.round(stats.attack*3.2)
  const actor={...base,side:0,fighterId:f.id,unitTypeId:f.key,name:f.name,level:level(f),growthRanks:clone(f.growth),skillUpgrades:clone(f.upgrades),fx,
   resolvedStats:apply(s,f,stats,fx),...(f.face?{face:f.face}:{}),...(f.heroId?{heroId:f.heroId}:{})}
  // Chỉ mượn lớp giáp và sát thương của Nông Binh. Bridge điều khiển toàn bộ chiêu.
  const boss={...base,side:1,fighterId:'vd-tran-tinh',unitTypeId:'nongbinh',name:'Trăn Tinh',level:15,growthRanks:{THE:'C',LUC:'C',THU:'C',TOC:'B'},skillUpgrades:{},fx:{crit:0},
   resolvedStats:{hp:6050,attack:225,armor:18,attackRate:1,moveSpeed:395,rageRate:0,skillBonus:0}}
  return {id,token:id+':'+seed+':'+s.revision,seed,boss:t.key,mode:'1v1',size:1,gameIndex:0,seriesId:t.id,
   aiSmart:[1,1],aiCoord:[false,false],teamNames:[f.name,boss.name],teamTactics:[{preset:'balanced'},{preset:'balanced'}],teams:[[actor],[boss]]}
 }
 function finishPython(s,t,r){
  assert(t.key==='chantinh'&&t.battle&&!t.result,'Không có trận Trăn Tinh đang chờ')
  validateResult(t.battle,r)
  const me=r.units.find(u=>u.side===0),enemy=r.units.find(u=>u.side===1)
  const down=me.fell||me.hp<=0,kill=enemy.fell||enemy.hp<=0
  assert(r.elapsed<=30.04&&(down||kill||r.elapsed>=30)&&r.outcome===(!down&&kill?'win':'lose'),'Kết cục Trăn Tinh không hợp lệ')
  const k=down?'thuong':kill?'cat':'khong'
  reward(s,t,s.roster.find(f=>f.id===t.fid),'lieu',k)
  t.result.tranText={
   cat:'Trăn đổ qua bậc cửa. Lý trưởng đợi đuôi nó thôi giật mới bước vào. Sáng ra, cả làng đã nghe kể ông đánh trăn suốt đêm.',
   khong:'Gà vừa gáy, trăn đã tuột xuống giếng. {a} lấy đá chặn miệng giếng. Lý trưởng đến xin mượn chiếc dùi kẻng, bảo cần đem lên huyện làm chứng.',
   thuong:'Dùi kẻng rơi khỏi tay. Một đứa trẻ ngoài cổng nhặt lấy, gõ liền ba tiếng. Khi dân làng khiêng {a} về, lý trưởng đã ôm chiếc kẻng đi trước.'
  }[k]
  t.battle=null
 }

 function reward(s,t,f,kind,forced){
  const d=s.vd,k=t.key,b=story(k),r=t.rolls;
  assert(b.chon.some(c=>c.loai===kind&&(!c.nghe||c.nghe===f.key)),'Không có sở trường này');
  assert(!b.nho||t.memory,'Cần chọn lời trước');
  const result=forced??outcome(f,kind,r[0]),cat=result==='cat',ok=cat||result==='duoc',q=P.qua;
  const base=C.xp.baseByCompetitionTier[({4:'domestic4',3:'domestic3',2:'domestic2',1:'daiMinh'})[s.tier]]*t.n;
  if(['chantinh','tiengga','chiendan','xaccao','kemua'].includes(k)){
   const past=d.storyResults??={};
   if(!past[k]||result==='cat'||(ok&&past[k]!=='cat'))past[k]=result
  }
  const res=t.result={result,kind,loot:[]},add=x=>res.loot.push(x);
  let zone=t.region==='datrach'?['nuitan','vandon','phongchau','thanglong'][Math.floor(r[1]*4)]:t.region;
  const xp=(p,n)=>{const before=p.xp;grantXp(s,p,Math.round(n));add((p===f?'':p.name+' · ')+'+'+Math.round(p.xp-before)+' XP')};
  const give=(rare,extra=false)=>{const table=P.thuoc[rare?'quy':'thuong'];let roll=r[4]*100,key=Object.keys(table).find(key=>(roll-=table[key])<0);if(key==='phongan')key='thienco';d.items[key]=(d.items[key]||0)+1;if(extra)res.extra=key;else res.item=key};
  if(ok&&zone==='nuitan'){
   let amount=base*q.nuitanXpTuan;
   if(cat){
    const marks=f.marks??=[],up=['physique','mental'].filter(x=>baseTrait(f,x)<4);
    if(up.length&&(marks.length>=3||r[2]<.25)){const x=up[Math.floor(r[3]*up.length)];f[x]=baseTrait(f,x)+1;add((x==='mental'?'Tâm lý':'Thể trạng')+' bậc '+f[x])}
    else if(marks.length<3){const fx=P.dauAnChon[Math.floor(r[3]*P.dauAnChon.length)];marks.push({story:k,fx});res.mark=fx}
    else amount+=base*q.xpKhiHetDuong
   }xp(f,amount)
  }else xp(f,base*q.xpDuongTuan);
  if(result==='thuong'){f.injury=3;f.incurredWeek=s.week;add('Nghỉ 3 tuần')}
  if(ok){
   const already=b.nguoi&&d.signed.includes(b.nguoi[0]),special=b.cuoi==='catvung'||(b.cuoi==='nguoi'&&already);
   if(zone==='vandon'){
    const rates=kind==='lieu'?q.vandonLieuBacTuan:q.vandonBacTuan;
    const n=Math.round(winOf(s)*t.n*rates[special?'cat':result]);
    s.silver+=n;add('+'+n+' bạc')
   }
   if(zone==='thanglong'){
    const list=s.roster.filter(p=>!away(p)&&p!==f);if(list.length)xp(list[Math.floor(r[5]*list.length)],base*q.sachXpTuan[special?'cat':result])
   }
   // Hai số có sẵn của chuyến đi, độc lập với thuốc, kỷ vật và người xin theo.
   if(r[9]<P.quaThem[result]){
    const list=P.quaThem.mon,key=list[Math.floor(r[10]*list.length)]
    d.items[key]=(d.items[key]||0)+1
    res.supply=key
   }
   if(zone==='phongchau'||b.cuoi==='quy')give(cat||b.cuoi==='quy');
   if(KHE[k]?.hoi>=P.hauDue.tuHoi)give(cat,true);
   if(TRUYEN[k]&&!d.relics.includes(k)&&r[6]<P.kyVat[result]){d.relics.push(k);add('Kỷ vật · '+b.vat)}
   if(b.nguoi&&!already&&!d.guests.some(g=>g.f.name===b.nguoi[0])&&(b.cuoi==='nguoi'||r[7]<P.nguoiXinTheo[result])){
    const p=newFighter(s,b.nguoi[1],{level:Math.min(60,Math.max(1,Math.round(s.roster.reduce((n,h)=>n+level(h),0)/s.roster.length)-2+Math.floor(r[8]*4))),growth:travelGrowth(s)});
    p.name=b.nguoi[0];p.heroId='vd-'+p.key;travelTalent(p);const price=b.cuoi==='nguoi'?0:Math.round(value(s,p)*.8);
    d.guests.push({id:t.id,f:p,price,week:s.week});res.guest=t.id
   }
   if(b.ketNho){const id=P.truyenDai[b.bo].baoVat[d.memory[b.bo]];assert(P.baoVat[id],'Thiếu bảo vật');d.treasures[id]=null;add('Bảo vật · '+P.baoVat[id].ten)}
  }
  if(!(b.cuoi||b.ketNho)||ok){d.log[k]=s.season;if(!TRUYEN[k])d.done.push(k)}
  delete f.travelId
 }
 // Người về theo: từng chỉ số C đến A, trung bình bốn chỉ số từ B trở lên, ở mọi hạng giải.
 function travelGrowth(s){
  let g;
  do g=['THE','LUC','THU','TOC'].map(k=>[k,1+Math.floor(rand(s)*3)]);
  while(g.reduce((n,[,r])=>n+r,0)<8);
  return Object.fromEntries(g.map(([k,r])=>[k,ranks[r]]))
 }
 function travelTalent(f){
  const rank=D.talents[f.talent]?.rank;
  if(rank<=3&&noise('vd/'+f.id+'/'+f.name)<1/(1+Object.values(D.talents).filter(t=>t.rank===rank&&!t.fx?.travel).length))f.talent='nhegot'+rank;
  return f
 }
 function pickNext(s,f){
  if(!f.relearn)return;
  while(f.relearn.length){
   const [l,kind]=f.relearn.shift(),c=makeChoice(s.vd,f,+l,kind);if(c.options.length){f.choices[l]=c;return}
  }
  delete f.relearn
 }
 const supplies={
  thambao:{name:'Lệnh Thám Báo',ticket:true,desc:'Làm mới toàn bộ Chợ miễn phí.'},
  chieuhien:{name:'Lệnh Chiêu Hiền',ticket:true,rare:true,desc:'Làm mới Chợ miễn phí. Có ít nhất một đấu sĩ tiềm năng 4/5 trở lên.'},
  homenh:{name:'Bùa Hộ Mệnh',ward:true,rare:true,desc:'Tích chọn khi dùng Bình Tiềm Năng để giữ hạng cũ nếu rút thấp hơn. Mỗi lượt dùng một bùa.'},
  tiemnang:{name:'Bình Tiềm Năng I',roll:ranks.slice(),rates:[32,30,23,10,5],grade:'I'},
  tiemnang2:{name:'Bình Tiềm Năng II',roll:ranks.slice(3),rates:[50,50],grade:'II'},
  doimenh:{name:'Bùa Đổi Mệnh',icon:'inheritance'},doivan:{name:'Bùa Đổi Vận',icon:'refresh'}}
 for(const [i,n] of [60,180,450].entries()){
  const grade=['I','II','III'][i]
  supplies['sach'+(i+1)]={name:'Sách XP '+grade,icon:'xp',xp:n,grade}
  supplies['tui'+(i+1)]={name:'Túi bạc '+grade,icon:'silver',silver:[50,150,350][i],grade}
 }
 // Dùng chung cho kết quả lưu và vị trí kim, kể cả khi Hộ Mệnh giữ hạng cũ.
 function growthDraw(item,r){
  let cumulative=0
  return item.roll[item.rates.findIndex(n=>(cumulative+=n)>r*100)]
 }
 function missionGifts(s,item){
  const grade=Math.min(3,5-s.tier)
  return [['doivan'],['sach'+grade,'tiemnang'],['tui'+grade,'thambao']][s.objectives.items.indexOf(item)]
 }
 function alternatives(f,slot,key){
  const ids=talentIds(f),old=D.talents[ids[slot-1]],other=D.talents[ids[2-slot]]
  if(![1,2].includes(slot)||!old||old.special||old.rank>3||old.id==='voikhonglui')return []
  return Object.values(D.talents).filter(t=>!t.special&&t.id!=='voikhonglui'&&!ids.includes(t.id)&&
   (t.slot===2?2:1)===slot&&(key==='doimenh'?[3,4].includes(t.rank):t.rank===old.rank)&&(!t.family||t.family!==other?.family)&&
   (!t.units||t.units.includes(f.key))&&(!t.ages||f.age>=t.ages[0]&&f.age<=t.ages[1])&&talentRole(t,f))
 }
 function use(s,f,key,slot,protect){
  if(protect)assert(protect===true&&supplies[key]?.roll&&s.vd.items.homenh>0,'Cần Bình Tiềm Năng và Bùa Hộ Mệnh')
  if(Object.hasOwn(supplies,key)){
   const item=supplies[key],d=s.vd
   assert(s.phase==='season'&&!busy(s)&&!pending(s)&&!s.chieuHien?.pending&&d.items[key]>0,'Chưa thể dùng vật phẩm')
   assert(!item.ticket&&!item.ward,'Dùng lệnh tại Chợ hoặc bùa khi rút tiềm năng')
   if(item.silver)s.silver+=item.silver
   else{
    assert(f&&!away(f),'Cần chọn đấu sĩ ở phủ')
    if(item.roll){
     assert(['THE','LUC','THU','TOC'].includes(slot),'Chọn một chỉ số tăng trưởng')
     const draw=growthDraw(item,rand(d))
     if(protect)d.items.homenh--
     if(!protect||ranks.indexOf(draw)>=ranks.indexOf(f.growth[slot]))f.growth[slot]=draw
    }else if(item.xp){
     assert(level(f)<60,'Đã đạt cấp 60')
     grantXp(s,f,item.xp,true)
    }else{
     let pool=alternatives(f,slot,key)
     if(key==='doimenh'&&pool.some(t=>t.rank===4)){
      const rank=rand(d)<.1?4:3
      pool=pool.filter(t=>t.rank===rank)
     }
     assert(pool.length,'Chọn một thiên phú có thể đổi')
     // Chốt ô phụ của save cũ trước khi đổi ô chính.
     f.talent2=secondTalent(f)
     const next=pick(d,pool).id
     f[slot===1?'talent':'talent2']=next
     if(next==='thien_menh'){
      const stat=pick(d,Object.keys(f.growth))
      f.growth[stat]=ranks[Math.min(4,ranks.indexOf(f.growth[stat])+1)]
     }
    }
   }
   d.items[key]--
   return
  }
  const d=s.vd,T=P.thuoc;
  const notice=key==='truongsinh'&&pendingRetirement(s,f);
  assert(f&&!away(f)&&!busy(s)&&(s.phase==='season'||notice)&&d.items[key]>0,'Không thể dùng lúc này');
  if(T.binhChiSo[key]){const a=f.tonics??=[];assert(a.length<4,'Đã uống 4 bình');a.push(key)}
  else if(key==='trasen'){assert(f.form<0,'Phong độ đã đầy');f.form=Math.min(0,f.form+10)}
  else if(key==='thuocnam'){assert(f.injury>1,'Cần nghỉ trên một tuần');f.injury--}
  else if(key==='truongsinh'){assert(!f.retireBonus,'Đã dùng Trường Sinh');f.retireBonus=10;f.retirement=null}
  else if(key==='thienco'){assert(!f.relearn&&!(f.extraPicks>=2),'Chưa thể dùng Bình Thiên Cơ');f.extraPicks=(f.extraPicks||0)+1;const l=60+f.extraPicks;f.choices[l]=makeChoice(d,f,l,'stat')}
  else if(key==='lu'){
   assert(!f.relearn&&Object.keys(f.choices).length,'Chưa thể chọn lại');
   f.relearn=Object.entries(D.config.proposed.cards.milestones).filter(([l])=>+l<=level(f));
   for(let i=1;i<=(f.extraPicks||0);i++)f.relearn.push([60+i,'stat']);
   f.choices={};f.upgrades={};f.statCards=[];pickNext(s,f)
  }else throw Error('Món chưa mở');
  d.items[key]--
 }
 function handle(s,a){
  const d=s.vd,t=pending(s),f=s.roster.find(x=>x.id===a.fid);
  if(a.op==='followKhe'){
   assert(!d.trips.some(x=>KHE[x.key])&&!d.done.includes('khe7'),'Không thể đổi nhà');
   d.followKhe=!d.followKhe;return
  }
  if(a.op==='answerKhe')return answer(s,t,a);
  if(a.op==='send')return send(s,a,f);
  if(a.op==='use')return use(s,f,a.item,a.slot,a.protect);
  if(a.op==='vaoCho')return vaoCho(s);
  if(a.op==='muaCho')return muaCho(s,a.item);
  if(a.op==='equip'){
   assert(!busy(s)&&Object.hasOwn(d.treasures,a.item)&&P.baoVat[a.item]?.fx,'Không thể đổi bảo vật');
   if(a.fid){
    assert(f&&!away(f),'Người đang đi xa');
    for(const k in d.treasures)if(d.treasures[k]===f.id)d.treasures[k]=null // món cũ tự về kho
   }
   d.treasures[a.item]=a.fid||null;return
  }
  if(['sign','decline'].includes(a.op)){
   const g=d.guests.find(x=>x.id===a.trip);assert(g&&!busy(s),'Lời xin đã hết hạn');
   if(g.khe){
    assert(a.op==='sign'&&s.phase==='season','Bùi Khê sẽ chờ');
    if(g.delay)d.scarfSeason=s.season+P.hauDue.vatTreMua;else d.treasures.khando=null
   }
   if(a.op==='sign'){assert(s.roster.length<capacity(s)&&s.silver>=g.price,'Phủ đầy hoặc thiếu bạc');s.silver-=g.price;signFighter(s,g.f,g.price);s.roster.push(g.f);d.signed.push(g.f.name)}
   d.guests=d.guests.filter(x=>x!==g);if(t?.id!==a.trip)return
  }
  assert(t&&a.trip===t.id,'Chuyến đi đã xử lý');
  const b=story(t.key);
  if(a.op==='memory'){assert(!t.memory&&b.nho&&Object.hasOwn(b.nho.dap,a.answer),'Đã chọn hoặc không có đáp án');d.memory[b.bo]=t.memory=a.answer;return}
  if(a.op==='tran-result')return finishBoss(s,t,a.result)
  if(a.op==='resolve'){
   assert(!t.result&&!t.battle&&!b.hoicuoi,'Đã chọn hoặc cần trả lời bài vị')
   const actor=s.roster.find(p=>p.id===t.fid)
   if(bosses[t.key]&&a.kind==='lieu'){
    assert(!s.series?.pending&&!s.chieuHien?.pending,'Đang có trận khác')
    t.battle=bossBattle(s,t,actor)
    return
   }
   return reward(s,t,actor,a.kind)
  }
  assert(t.result&&['close','sign','decline'].includes(a.op),'Chưa nhận kết quả');d.trips=d.trips.filter(x=>x!==t)
 }
 function bonus(s,f){
  const d=s.vd,o={},sum=x=>{for(const [k,n] of Object.entries(x||{}))o[k]=(o[k]||0)+n};
  if(!d)return o;
  if(s.receipts['tieu-an:gift'])sum({pow:P.kyVatRieng?.loidan?.pow??0.02});
  const effect=P.hauDue.nha.khe.thienPhu.fx;
  if(f.talent==='voikhonglui')sum({attackPct:effect.dmg});
  if(s.lineup.some(id=>s.roster.find(p=>p.id===id)?.talent==='voikhonglui'))sum({attackPct:effect.team.dmg});
  addRelics(d.relics,sum);
  for(const m of f.marks||[])sum(m.fx);for(const k of f.tonics||[])sum(P.thuoc.binhChiSo[k]);
  for(const [k,id] of Object.entries(d.treasures)){
   const b=P.baoVat[k],fx=b.fx||{},on=id&&s.lineup.includes(id);
   if(id===f.id){const {team,hp,armor,...rest}=fx;sum(rest);sum({hpPct:hp||0,armor:armor||0})}
   if(on)sum(fx.team);if(b.phu?.doiRaSan)sum({hpPct:b.phu.doiRaSan.hp})
  }
  return o
 }
 function addRelics(keys,sum){
  const count={};
  for(const k of keys){
   sum(P.kyVatMon[k]);
   const v=TRUYEN[k].vung;
   count[v]=(count[v]||0)+1;
   sum(P.kyVatBo[v][count[v]]);
  }
 }
 // Mỗi vùng lấy ba kỳ vật trước, sau đó hoàn thiện bộ sáu.
 const regions=Object.keys(P.kyVatBo).map(v=>Object.keys(P.kyVatMon).filter(k=>TRUYEN[k].vung===v));
 const pathAI=[0,3].flatMap(i=>regions.flatMap(keys=>keys.slice(i,i+3)));
 function aiBonus(s){
  const [lo,hi]=aiTier(s).relicsByWeek;
  const n=lo+Math.floor((hi-lo)*Math.min(19,Math.max(0,s.week-1))/19);
  const b={};
  addRelics(pathAI.slice(0,n),x=>{for(const [k,v] of Object.entries(x||{}))b[k]=(b[k]||0)+v});
  return b;
 }
 function apply(s,f,o,fx,b=bonus(s,f)){
  if(!Object.keys(b).length)return o;
  for(const k of ['hp','attack','armor','moveSpeed'])o[k]=(o[k]+(b[k]||0))*(1+(b[k+'Pct']||0));
  o.hp=Math.round(o.hp);o.attackRate*=1+(b.spd||0);o.rageRate*=1+(b.rageRate||0);o.skillBonus=(o.skillBonus||0)+(b.pow||0);
  if(fx)for(const k of ['crit','critDmg','dodge','ls','shieldP','mana','charge','lowDmg'])if(b[k])fx[k]=(fx[k]||0)+b[k];
  return o
 }
 function check(s){
  const d=s.vd;
  assert(d&&Array.isArray(d.trips)&&d.trips.length<=slots(s)&&new Set(d.trips.map(t=>t.key)).size===d.trips.length,'Save Vân Du hỏng');
  for(const t of d.trips){const f=s.roster.find(p=>p.id===t.fid);assert(f&&story(t.key)?.vung===t.region&&Number.isInteger(t.due)&&t.due>=s.week&&t.due<=18&&t.rolls.length===12&&t.rolls.every(r=>r>=0&&r<1)&&(t.result||f.travelId===t.id&&!s.lineup.includes(f.id)),'Chuyến đi không hợp lệ')}
  for(const t of d.trips)if(t.battle){
   const m=t.battle
   assert(t===pending(s)&&!t.result&&bosses[t.key]&&m.boss===t.key&&m.id===t.id+':'+t.key&&m.seed===(t.seed>>>0||1)&&m.token,'Trận Vân Du không hợp lệ')
   const expected=bossBattle(s,t,s.roster.find(f=>f.id===t.fid))
   assert(m.mode===expected.mode&&m.teams.length===2&&expected.teams.every((team,i)=>team.length===m.teams[i].length&&team.every((u,j)=>m.teams[i][j].fighterId===u.fighterId&&m.teams[i][j].side===i)),'Sai đội hình Vân Du')
  }
  for(const f of s.roster)if(away(f))assert(d.trips.some(t=>t.fid===f.id&&t.id===f.travelId&&!t.result),'Người vắng không có chuyến');
  for(const [k,n] of Object.entries(d.items))assert(Number.isInteger(n)&&n>=0&&k!=='phongan'&&(Object.hasOwn(supplies,k)||P.thuoc.thuong[k]||P.thuoc.quy[k]),'Kho không hợp lệ');
  const c=d.cho;assert(c&&[c.seed,c.ghe,c.mua].every(n=>Number.isInteger(n)&&n>=0)&&Array.isArray(c.da)&&new Set(c.da).size===c.da.length&&c.da.every(k=>Object.hasOwn(G.gia,k)||Object.hasOwn(G.vatPham,k)),'Save Chợ Gò hỏng');
  assert(new Set(d.relics).size===d.relics.length&&d.relics.every(k=>P.kyVatMon[k]),'Kỷ vật không hợp lệ');
  for(const [key,id] of Object.entries(d.treasures))if(id&&!s.roster.some(p=>p.id===id))d.treasures[key]=null
 }
 return {supplies,growthDraw,missionGifts,alternatives,bosses,scene,ending,nextKhe,init,check,reason,away,slots,pending,groups,pool,odds,outcome,handle,apply,bonus,aiBonus,pickNext,travelTalent,sap,choMo,choMoi}
})();

// Phủ chủ phân xử và quân nhớ việc (docs/THIET_KE_PHU_CHU.md). Dãy số riêng, không đụng s.rngState khi chọn việc.
const PX=(()=>{
 const P=D.config.proposed.management60Runtime.phanXu;
 const moi=s=>({rngState:(s.rngState^0x51f15e2d)>>>0||1,viec:null,xong:[],hua:[],ve:[]});
 const VAN_DU=['thuong','di'];
 const nguoi=(s,id)=>s.roster.find(f=>f.id===id),busy=s=>s.series&&!s.series.settled,chinhThuc=z=>['league','cup'].includes(z.kind);
 const nenXp=s=>C.xp.baseByCompetitionTier[({4:'domestic4',3:'domestic3',2:'domestic2',1:'daiMinh'})[s.tier]];
 const tien=(s,c)=>c.bac?Math.round(R.income.economyBaseByTier[s.tier]*c.bac/5)*5:0;
 const hanHua=(s,k)=>k==='di'?Math.min(14,s.week+P.hanDi):Math.min(20,s.week+P.hanHua);
 const loiMua=(s,f)=>s.aiMarket.offers.find(o=>o.fighterId===f.id);
 function nho(s,f,k,them={}){
  const ds=f.kyNiem??=[];ds.push({k,mua:s.season,tuan:s.week,...them});
  if(ds.length>P.kyNiemToiDa){const i=ds.findIndex(x=>x.k==='tin'||x.k==='duong');ds.splice(i<0?0:i,1)}
 }
 // Gọi khi một cuộc đấu vừa quyết toán. ra: mã người đã ra sân.
 function sauTran(s,z,ra,ketQua){
  if(!chinhThuc(z)||!z.results.length)return;
  const p=s.phanXu;
  for(const f of s.roster){
   const h=p.hua.find(h=>h.id===f.id&&h.loai==='suat');
   if(!ra.has(f.id)){if(!f.injury&&!f.travelId){f.ngoi=(f.ngoi||0)+1;if(h)h.tran++}continue}
   const cho=f.ngoi||0;f.ngoi=0;
   if(h){giuLoi(s,h)}
   else if(f.apps===ra.get(f.id))nho(s,f,'tran',{kq:ketQua});
   else if(cho>=P.ngoiNgoai||z.kind==='cup'&&s.week===20)nho(s,f,'tin',{ck:cho<P.ngoiNgoai});
  }
 }
 function giuLoi(s,h){
  const f=nguoi(s,h.id);s.phanXu.hua=s.phanXu.hua.filter(x=>x!==h);adjustForm(f,P.giuHua,facilityEffects(s));nho(s,f,'hua',{giu:true})
 }
 // Sau mỗi lệnh Vân Du: cử người đã hứa thì giữ lời, có kết quả thì ghi kỷ niệm đường xa và để dành việc cho tuần sau.
 function sauVanDu(s,truoc){
  const p=s.phanXu;
  for(const h of p.hua.filter(h=>h.loai==='di'&&nguoi(s,h.id)?.travelId))giuLoi(s,h);
  for(const t of s.vd.trips){
   if(!t.result||truoc.vd.trips.find(x=>x.id===t.id)?.result)continue;
   const f=nguoi(s,t.fid);if(!f)continue;
   const kq=t.result.result||(t.result.win?'duoc':'khong');
   nho(s,f,'duong',{vung:t.region,kq});
   p.ve.push({id:f.id,mua:s.season,tuan:s.week,cat:kq==='cat',thuong:(f.injury||0)>=P.thuongTu})
  }
 }
 // Hết tuần: việc chưa quyết trôi qua. Lời hứa quá hạn mà người đó chưa có trận nào để ra sân thì hủy, không phạt.
 function hetTuan(s){
  const p=s.phanXu;p.viec=null;
  p.hua=p.hua.filter(h=>{
   const f=nguoi(s,h.id);if(!f||f.injury)return false;
   if(h.loai==='di'&&s.week<=14&&s.vd.trips.length<VD.slots(s))h.tran++;
   if(s.week<h.han)return true;
   if(h.tran){adjustForm(f,P.thatHua,facilityEffects(s));nho(s,f,'hua',{giu:false})}
   return false
  })
 }
 function ungVien(s,co){
  const o={},thu=(k,ds)=>{if(ds.length)o[k]=ds};
  const q=s.roster.filter(f=>supported(f)&&!f.travelId&&!co.has(f.id)),khoe=q.filter(f=>!f.injury),chinh=khoe.filter(f=>s.lineup.includes(f.id));
  thu('suat',khoe.filter(f=>!s.lineup.includes(f.id)&&(f.ngoi||0)>=P.ngoiNgoai).map(f=>[f.id]));
  thu('me',chinh.filter(f=>(f.form||0)<=P.phongDoMet).map(f=>[f.id]));
  thu('mua',khoe.filter(f=>loiMua(s,f)).map(f=>[f.id]));
  thu('cai',chinh.flatMap((a,i)=>chinh.slice(i+1).filter(b=>role(a)===role(b)).map(b=>[a.id,b.id])));
  // Hai việc nối Vân Du chỉ có khi vừa có người về tuần trước.
  const ve=s.phanXu.ve.filter(v=>v.mua===s.season&&v.tuan===s.week-1);
  thu('thuong',q.filter(f=>f.injury&&ve.some(v=>v.thuong&&v.id===f.id)).map(f=>[f.id]));
  if(ve.some(v=>v.cat)&&s.week<=14&&s.vd.trips.length<VD.slots(s))thu('di',khoe.filter(f=>!s.lineup.includes(f.id)&&!ve.some(v=>v.id===f.id)).map(f=>[f.id]));
  return o
 }
 // Đầu tuần: mỗi khoảng trong mùa tối đa một việc.
 function dauTuan(s){
  const p=s.phanXu,w=s.week,i=P.khoang.findIndex(([a,b])=>w>=a&&w<=b);
  if(i<0||s.season===1&&w<P.tuanDauMua1||VD.pending(s)||w===2&&s.receipts['tieu-an:open']&&s.season===3)return;
  const nay=p.xong.filter(x=>x.mua===s.season);if(nay.some(x=>x.khoang===i))return;
  const o=ungVien(s,new Set(nay.flatMap(x=>x.ids))),hetVanDu=nay.filter(x=>VAN_DU.includes(x.k)).length>=P.toiDaVanDu;
  let ds=Object.keys(o).filter(k=>!nay.some(x=>x.k===k)&&!(hetVanDu&&VAN_DU.includes(k)));
  const la=ds.filter(k=>!p.xong.some(x=>x.mua===s.season-1&&x.k===k));if(la.length)ds=la;
  const noi=ds.filter(k=>VAN_DU.includes(k));
  if(noi.length)ds=noi;else if(w<P.khoang[i][1]&&rand(p)>=P.coHoiMoiTuan)return;
  if(!ds.length)return;
  const k=pick(p,ds),ids=pick(p,o[k]);
  p.viec={k,ids,mua:s.season,tuan:w};
  p.xong=p.xong.filter(x=>x.mua>=s.season-1).concat({mua:s.season,khoang:i,k,ids})
 }
 // Bán, giải nghệ, đi xa hay hết lời hỏi mua thì việc tự rút.
 function don(s){
  const p=s.phanXu,v=p.viec;
  p.ve=p.ve.filter(x=>x.mua===s.season&&x.tuan>=s.week-1);
  if(v&&(s.phase!=='season'||v.ids.some(id=>{const f=nguoi(s,id);return !f||f.travelId||(v.k==='thuong')===!f.injury||v.k==='mua'&&!loiMua(s,f)||v.k==='suat'&&(f.ngoi||0)<P.ngoiNgoai||v.k==='di'&&s.vd.trips.length>=VD.slots(s)})))p.viec=null;
  p.hua=s.phase==='season'?p.hua.filter(h=>nguoi(s,h.id)):[]
 }
 function ap(s,i){
  const p=s.phanXu,v=p.viec,c=v&&P.viec[v.k][i],fx=facilityEffects(s);assert(c,'Việc này đã qua');
  assert(!busy(s),'Hoàn tất cuộc đấu trước');
  assert(s.silver>=tien(s,c)||!c.bac,'Không đủ bạc');s.silver-=tien(s,c);
  for(const id of v.ids){
   const f=nguoi(s,id);
   if(c.xp)grantXp(s,f,Math.round(nenXp(s)*c.xp));
   if(c.form)adjustForm(f,c.form,fx);
   if(c.som)f.injury=Math.max(0,f.injury-c.som);
   if(c.giu)s.aiMarket.offers=s.aiMarket.offers.filter(o=>o.fighterId!==id);
   if(c.hua)p.hua.push({id,loai:v.k,han:hanHua(s,v.k),tran:0});
   else nho(s,f,'phanxu',{viec:v.k,cach:i})
  }
  p.viec=null
 }
 // Được gì, mất gì của từng cách, tính trên bản sao để số trên nút đúng bằng số thật nhận.
 function xem(s){
  const v=s.phanXu.viec;if(!v||busy(s))return null;
  return {k:v.k,ids:v.ids,cach:P.viec[v.k].map((c,i)=>{
   const bac=-tien(s,c)||0;if(c.bac&&s.silver<-bac)return {bac,khoa:true};
   const t=clone(s);ap(t,i);const f=nguoi(s,v.ids[0]),g=nguoi(t,v.ids[0]);
   return {bac,xp:Math.round(g.xp-f.xp),form:Math.round(((g.form||0)-(f.form||0))*100/extra.formLimit),day:c.form>0&&!f.form,som:c.som||0,hua:c.hua?hanHua(s,v.k):0,nghe:!!c.nghe}
  })}
 }
 // Kỷ niệm còn mới để quân nhắc ở sân Phủ.
 function gan(s,f){
  const moi=x=>x.mua===s.season&&s.week-x.tuan>=0&&s.week-x.tuan<P.tuanConNhac;
  const ds=(f.kyNiem||[]).filter(moi).reverse();
  if(f.service&&moi({mua:f.service.joined,tuan:f.service.week}))ds.push({k:'ve',mua:s.season,tuan:f.service.week});
  return s.phase==='season'?ds:[]
 }
 function check(s){
  const p=s.phanXu,so=Number.isInteger;
  assert(p&&so(p.rngState)&&Array.isArray(p.xong)&&Array.isArray(p.hua)&&Array.isArray(p.ve),'Save phân xử hỏng');
  assert(p.xong.every(x=>P.viec[x.k]&&Array.isArray(x.ids)&&so(x.mua)),'Sổ phân xử hỏng');
  assert(!p.viec||P.viec[p.viec.k]&&p.viec.ids?.length&&p.viec.ids.every(id=>nguoi(s,id)),'Việc phân xử không hợp lệ');
  assert(p.hua.every(h=>['suat','di'].includes(h.loai)&&nguoi(s,h.id)&&so(h.han)&&so(h.tran)),'Lời hứa không hợp lệ');
  for(const f of [...s.roster,...s.retired])if(f.kyNiem!==undefined)assert(Array.isArray(f.kyNiem)&&f.kyNiem.length<=P.kyNiemToiDa&&f.kyNiem.every(x=>['tran','tin','duong','phanxu','hua'].includes(x.k)&&so(x.mua)&&so(x.tuan)&&(x.k!=='phanxu'||P.viec[x.viec]?.[x.cach])),'Kỷ niệm không hợp lệ')
 }
 return {moi,sauTran,sauVanDu,hetTuan,dauTuan,don,ap,xem,gan,check}
})();

for(let i=1;i<=3;i++){const id='nhegot'+i;Object.defineProperty(D.talents,id,{value:{id,slot:1,name:'Nhẹ Gót '+['','I','II','III'][i],rank:i,roles:null,family:'nhegot',fx:{travel:i}},configurable:true})}

 Object.assign(D.talents,C.marketTalentPolicy.additionalTalents)
 function talentRole(t,f){
  return !t.roles||t.roles.includes(role(f))||t.roles.includes('siege')&&['hoaho','thanco'].includes(f.key)
 }
 // Save cũ chỉ lưu bậc gốc, không lưu mã trước khi đổi. Không tiêu hao RNG mùa giải.
 function retireAchievementTalent(f){
  delete f.talentOffers
  if(!D.talents[f.talent]?.special)return
  const rank=f.marketTalent?.rarity||1
  const eligible=Object.values(D.talents).filter(t=>!t.special&&t.slot!==2&&!t.ages&&!t.units&&t.id!=='thien_menh'&&talentRole(t,f)&&t.family!==D.talents[f.talent2]?.family)
  const same=eligible.filter(t=>t.rank===rank)
  const pool=same.length?same:eligible.filter(t=>t.rank===1)
  f.talent=pool[Math.floor(noise([f.id,f.key,'retired-talent'].join('/'))*pool.length)].id
 }
 function transferRate(f){return C.inheritanceExperience.fraction*(1+[0,.3,.6,1][D.talents[f.talent]?.fx?.tp41||0])}
 function seasonTalentGain(f,count){
   const fx=D.talents[f.talent]?.fx||{},aux=D.talents[secondTalent(f)]?.fx||{}
   const xp=(f.age>=30?[0,.35,.6,.9][fx.tp40||0]:0)-[0,.12,.2,.3][aux.tp90||0]
   return {field:count?1+xp:1,study:1+[0,.2,.35,.55][fx.tp42||0]+[0,.35,.6,.9][aux.tp90||0]}
 }
 function rand(s){let x=s.rngState>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rngState=x>>>0||1;return(s.rngState>>>0)/4294967296}const pick=(s,a)=>a[Math.floor(rand(s)*a.length)],id=s=>'f'+s.nextId++,weighted=(s,p)=>{let t=rand(s);for(let i=0;i<p.length;i++){t-=p[i];if(t<0)return i}return p.length-1};
 // Thiên phú có khoảng tuổi (ages) chỉ cộng khi đấu sĩ đang ở tuổi đó.
 function talentFx(f,id){
  const t=D.talents[id]
  if(!t||t.ages&&(f.age<t.ages[0]||f.age>t.ages[1]))return {}
  if(t.fx.tp39){
   const rate=t.fx.tp39*.01*Math.min(4,f.service?.completed||0)
   return {...t.fx,hp:rate,dmg:rate}
  }
  return t.fx
 }
 // Thiên phú II (đánh đổi) gieo riêng theo id, không lệch chuỗi seed chợ và thẻ. Save cũ suy ra cùng cách nên không cần chuyển.
 // Tách 1 sao từ nhóm 2 sao, giữ cùng phân bố thiên phú ở cả hai ô.
 const talentOdds=stars=>C.marketTalentPolicy.rarityProbabilities[stars===1?2:stars];
 function secondTalent(f,seed='',rarity=null){
  if(D.talents[f?.talent2])return f.talent2;
  if(!f||f.talent2===null||!U[f.key])return null;
  const key=n=>noise([seed,f.id,f.key,f.name,'thien-phu-2',n].join('/'));
  const odds=rarity||talentOdds(f.marketTalent?.potentialAtRoll)||talentOdds(3);
  const roll=key('bac'),rank=roll<odds[0]?1:roll<odds[0]+odds[1]?2:3;
  const pool=Object.values(D.talents).filter(t=>t.slot===2&&t.rank===rank&&talentRole(t,f)&&t.family!==D.talents[f.talent]?.family);
  return pool[Math.floor(key('loai')*pool.length)].id;
 }
 const talentIds=f=>[f.talent,secondTalent(f)];
 function effects(f){return [...talentIds(f).map(id=>talentFx(f,id)),...(f.statCards||[]).map(c=>({[c.stat]:c.value})),heritageFx(f.inherited)].filter(Boolean)}
 function heritageFx(card){if(!card)return{};if(card.t==='hr'){const c=C.heritage.cards[card.k];if(!c)return{};const q=Math.max(1,Math.min(5,card.lineage?.quality||1))-1,r=Math.max(1,Math.min(5,card.lineage?.rank||1))-1,o={};for(const[k,table]of Object.entries(c.rankFx))if(k==='teamHp')o.team={hp:table[q][r]/100};else o[k]=table[q][r]/(k==='armor'?1:100);return o}return card.t==='pk'?clone(D.talents[card.k]?.fx||{}):clone(card.fx||{})}
 const edictDef=(category,id)=>D.config.proposed.edictBalance[category].find(e=>e.id===id)||{};
 const sumFx=(f,k)=>effects(f).reduce((v,e)=>v+(e[k]||0),0),mulFx=(f,k)=>effects(f).reduce((v,e)=>v*(e[k]??1),1),capacity=s=>R.capacity.base+(s.facilities.dt||1)*R.capacity.perCampLevel,teamSize=s=>s.tier===1&&!s.quocTuyen5?7:5;
 // Biến thiên được gieo riêng để không làm lệch chuỗi seed trận, chợ và thẻ.
function noise(text){
 let h=2166136261;
 for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
 return (h>>>0)/4294967296;
}
const policy=R.seasonManagement,extra=policy.expansion;
const buildings=['dt','tb','ldt','kb','tt','cho','vd','yt'];
function facilityEffects(s){
 const {dt,tt=1,cho=1,vd=1,yt=1,tb=1}=s.facilities;
 const quality=C.recruitmentNeeds.marketQualityByTier[s.tier||4];
 return {homeTicketMultiplier:R.income.homeTicketMultipliers[s.facilities.kb-1],reserveShare:D.config.inherited.facilities.reserveShares[dt-1],meditationShare:extra.meditationShare[tt-1],
 offers:extra.offers[cho-1],marketOne:quality.one[cho-1],marketTwo:quality.two[cho-1],marketFour:quality.four[cho-1],marketFive:quality.five[cho-1],matchBonus:extra.matchBonus[vd-1],injuryReduction:extra.injuryReduction[yt-1],formProtection:extra.formProtection[yt-1],restRecovery:extra.restRecovery[yt-1],scoutExtras:extra.scoutExtras[tb-1]};
}
function syncAcademy(s){
 if(!s.facilities||!Array.isArray(s.roster))return;
 for(const key of ['tt','cho','vd','yt'])s.facilities[key]??=1;
 const slots=Array.isArray(s.academy)?s.academy:[s.tinhThat];
 s.academy=Array.from({length:3},(_,i)=>{
  const id=slots[i];
  return id&&slots.indexOf(id)===i&&s.roster.some(f=>f.id===id&&!f.travelId)&&!s.lineup?.includes(id)?id:null;
 });
 s.academyAuto=Array.from({length:3},(_,i)=>s.academyAuto?.[i]===true);
 s.tinhThat=s.academy.find(Boolean)||null;
}
// Ô bật tự động mà đang trống thì nhận dự bị khỏe: chưa kịch cấp → tiềm năng cao → cấp thấp → thứ tự trong phủ.
function fillAcademy(s){
 if(s.phase!=='season'||s.series&&!s.series.settled||sideOpen(s)||!s.academyAuto?.includes(true))return;
 syncAcademy(s);
 const bench=s.roster.filter(f=>supported(f)&&!f.travelId&&!f.injury&&!s.lineup.includes(f.id)&&!s.academy.includes(f.id))
  .sort((a,b)=>(level(a)>=60)-(level(b)>=60)||potential(b)-potential(a)||level(a)-level(b));
 s.academy=s.academy.map((id,i)=>id||(s.academyAuto[i]&&bench.shift()?.id)||null);
 s.tinhThat=s.academy.find(Boolean)||null;
}
// Thể trạng / Tâm lý: 5 mốc (1–5). Thiếu hoặc sai thì suy ra cố định theo id để save cũ vẫn chạy.
const TRAITS=extra.traits,TRAIT_KEYS=['physique','mental'];
function baseTrait(f,k,seed=''){const v=f?.[k];if(Number.isInteger(v)&&v>=1&&v<=5)return v;const w=TRAITS.weights;let r=noise([seed,f?.id,f?.key,k].join('/'))*w.reduce((a,b)=>a+b,0),t=0;while(t<w.length-1&&r>=w[t]){r-=w[t];t++}return t+1}
function rollTraits(f,seed){for(const k of TRAIT_KEYS)f[k]=baseTrait(f,k,seed)}
// Chỉ cộng khi đọc. Lưu và nâng bậc luôn dùng chỉ số gốc.
function traitTier(f,k){
 const bonus=Number.isFinite(f?.age)&&k===(f.age<30?'physique':'mental');
 return Math.min(5,baseTrait(f,k)+Number(bonus))
}
function adjustForm(f,delta,effects){
 const m=traitTier(f,'mental')-1,step=delta<0?delta*(1-effects.formProtection)*TRAITS.mental.formLoss[m]:delta*TRAITS.mental.formGain[m];
 f.form=Math.max(-extra.formLimit,Math.min(0,Math.round(((f.form||0)+step)*100)/100));
}
const labels={hp:'HP',attack:'Công',armor:'Giáp',attackRate:'Tốc đánh',moveSpeed:'Tốc chạy',rageRate:'Hồi nộ'};
const KHE_GROWTH={THE:'B',LUC:'S',THU:'B',TOC:'A'};
function initKheStats(f){
 if(f.kheStatsVersion>=1)return;
 f.baseDelta=Object.fromEntries(Object.keys(labels).map(k=>[k,10]));
 f.growth={...KHE_GROWTH};
 f.kheStatsVersion=1;
}
function rollBase(s,f){
 const spread=policy.baseSpreadPercent;
 f.baseDelta=Object.fromEntries(Object.keys(labels).map(k=>[k,Math.floor(noise([s.rngState,f.id,f.key,k].join('/'))*(spread*2+1))-spread]));
 f.careerKills=0;
}
function personalBase(f){
 return Object.fromEntries(Object.entries(U[f.key].baseStats).map(([k,v])=>[k,v*(1+(f.baseDelta?.[k]||0)/100)]));
}
function baseCompare(f){
 const b=personalBase(f),ref=U[f.key].baseStats,fmt=v=>v.toLocaleString('vi-VN',{maximumFractionDigits:3});
 return ['Chỉ số gốc · cá nhân / chuẩn cùng mẫu quân',...Object.entries(labels).map(([k,label])=>{
  const n=f.baseDelta?.[k]||0;
  return label+'   '+fmt(b[k])+' / '+fmt(ref[k])+'   '+(ref[k]?(n>0?'+':'')+n+'%':'—');
 })].join('\n');
}
function starRate(f){return policy.careerStars.reduce((n,item)=>f.careerKills>=item.kills?item.rate:n,0)}
function recordStats(s,kind,teamId,members,units,win){
 const board=s.competition.individual??={};
 const total=Math.max(1,units.reduce((a,u)=>a+u.damage,0));
 for(const u of units){
  const f=members.find(p=>p.id===u.fighterId);if(!f)continue;
  f.careerKills=(f.careerKills||0)+(u.kills||0);
  if(kind!=='league')continue;
  const row=board[f.id]??={id:f.id,club:teamId,name:f.name,points:0,wins:0,games:0,kills:0};
  const r=role(f),share=u.damage/total;
  const impact=r==='tank'?Math.min(1,(u.taken||0)/Math.max(1,u.maxHpAtStart)):r==='support'?Math.min(1,(u.healing||0)/Math.max(1,u.maxHpAtStart)+share*3):Math.min(1,share*2.5);
  const contribution=Math.min(1,(u.kills||0)*.34+(u.assists||0)*.16);
  row.points+=Math.round(40*impact+30*contribution+20*Number(win)+10*Number(!u.fell));
  row.games++;row.wins+=Number(win);row.kills+=u.kills||0;
  for(const key of ['damage','taken','healing','assists'])row[key]=(row[key]||0)+Math.round(u[key]||0);
 }
}
function individualTable(s){
 const active=new Map();
 for(const c of s.competition.clubs)for(const f of c.id==='player'?s.roster:c.roster)active.set(f.id,c.id);
 return Object.values(s.competition.individual||{}).filter(v=>active.has(v.id)).map(v=>({...v,club:active.get(v.id)}))
  .sort((a,b)=>b.points-a.points||b.wins-a.wins||a.id.localeCompare(b.id));
}
function officialStats(s,z,g){
 if(!['league','cup'].includes(z.kind))return;
 const club=s.competition.clubs.find(c=>c.id===z.opponentClubId);
 for(const side of [0,1]){
  const group=g.units.filter(u=>u.side===side);
  for(const u of group)for(const k of ['damage','taken','healing','kills','assists']){
   if(u[k]==null)u[k]=0;
   assert(Number.isFinite(u[k])&&u[k]>=0,'Số liệu cá nhân không hợp lệ');
   if(k==='kills'||k==='assists')assert(Number.isInteger(u[k])&&u[k]<=teamSize(s),'Số mạng không hợp lệ');
  }
  assert(group.reduce((v,u)=>v+u.kills,0)<=g.units.filter(u=>u.side!==side&&u.fell).length,'Số mạng vượt số đối thủ bị hạ');
  recordStats(s,z.kind,side?club.id:'player',side?club.roster:s.roster,group,g.outcome===(side?'lose':'win'));
 }
 // Đối thủ được chụp lúc mở cuộc đấu. Sao mới có hiệu lực ở ván kế.
 for(const f of z.opponent)f.careerKills=club.roster.find(g=>g.id===f.id)?.careerKills||0;
}
// Trận máy dùng tỷ số đã chốt. Phân bổ đóng góp của người ra sân theo vai, sức mạnh và seed riêng.
function otherStats(s,key,r){
 if(!r||r.teams.includes('player')||r.statsCounted)return;
 const pair=r.teams.map(id=>s.competition.clubs.find(c=>c.id===id)),lines=pair.map(c=>aiLine(c,teamSize(s),s));
 const games=r.wins[0]+r.wins[1];
 lines.forEach((line,side)=>{for(const f of line)aiFormAfter(s,pair[side],f,games,r.wins[1-side])});
 for(let i=0;i<games;i++){
  const winner=i<r.wins[0]?0:1;
  const groups=lines.map((line,side)=>line.map((f,n)=>{
   const v=personal(f),roll=suffix=>noise([s.season,key,i,f.id,suffix].join('/')),r=role(f);
   const fell=side!==winner||roll('dead')<.44&&n!==0;
   return {fighterId:f.id,maxHpAtStart:v.hp,fell,kills:0,assists:0,
    damage:v.attack*v.attackRate*(r==='support'||r==='tank'?10:24)*(.6+roll('hit')),
    taken:v.hp*(fell?1:roll('hurt')),healing:r==='support'?v.hp*roll('heal')*.85:0};
  }));
  for(const side of [0,1]){
   const group=groups[side],victims=groups[1-side].filter(u=>u.fell);
   for(const victim of victims){
    const id=key+'/'+i+'/'+victim.fighterId;
    let v=noise(id)*group.reduce((n,u)=>n+u.damage,0);
    const attacker=group.find(u=>(v-=u.damage)<=0)||group[0];attacker.kills++;
    for(const a of group)if(a!==attacker&&noise(id+a.fighterId)<.55)a.assists++;
   }
   recordStats(s,r.kind,r.teams[side],lines[side],group,side===winner);
  }
 }
 r.statsCounted=true;
}
function settleAdvertising(s){
 const w=R.income.economyBaseByTier[s.tier];
 const leaders=individualTable(s).slice(0,2).map((row,i)=>({...row,title:i?'Silver Star':'MVP',silver:Math.round(w*policy.sponsorRates[i])}));
 s.awards={season:s.season,week:s.week,leaders};
 for(const a of leaders){
  if(a.club==='player'){
   s.silver+=a.silver;logEntry(s,'Tài trợ '+a.title+' · '+a.name,a.silver);
  }else{
   const club=s.competition.clubs.find(c=>c.id===a.club);
   club.sponsorship=(club.sponsorship||0)+a.silver;
  }
 }
}
function personal(f,rounded=true){assert(supported(f),'Mẫu quân chưa có bộ chiến đấu60: '+f.key);const b=personalBase(f),t=(level(f)-1)/59,own=talentIds(f).map(id=>talentFx(f,id)).reduce((o,fx)=>{for(const[k,v]of Object.entries(fx))if(typeof v==='number')o[k]=(o[k]||0)+v;return o},{}),inh=heritageFx(f.inherited),cards=f.statCards||[],o={};const rk={hp:'THE',attack:'LUC',armor:'THU',attackRate:'TOC',moveSpeed:'TOC'},fxKey={attack:'dmg',attackRate:'spd',moveSpeed:'spd'};for(const [k,v]of Object.entries(b)){let value=v*(1+(rk[k]?t*C.growth.rankFactors[f.growth[rk[k]]]*(k==='attackRate'||k==='moveSpeed'?C.growth.speedGrowthMultiplier:1):0));for(const c of cards)if(c.stat===k||c.stat==='luc'&&k==='attack'||c.stat==='attackRate'&&k==='moveSpeed')value+=c.flat?c.value:v*c.value;const key=fxKey[k]||k,flat=k==='armor'?(own.armor||0)+(inh.armor||0):0;value+=flat;const bonus=k==='armor'?0:(own[key]||0)+(inh[key]||0);value*=1+bonus;if(rounded)value*=1+starRate(f);const scale=['attackRate','rageRate'].includes(k)?100:1;o[k]=rounded?Math.floor(Math.max(0,value)*scale+.5+1e-10)/scale:Math.max(0,value)}const sb=Math.max(0,(own.pow||0)+(inh.pow||0)+cards.filter(c=>c.stat==='skillBonus'||c.stat==='skillPower').reduce((s,c)=>s+c.value,0));o.skillBonus=rounded?Math.round(sb*(1+starRate(f))*1000)/1000:sb;return o}
 function lineup(s){return s.lineup.map(x=>s.roster.find(f=>f.id===x)).filter(Boolean)}
 function auraFor(people){const rows={};for(const f of people)for(const [source,fx]of [...talentIds(f).map(id=>[id,talentFx(f,id)]),['inherit:'+f.inherited?.lineage?.id,heritageFx(f.inherited)]])for(const[k,v]of Object.entries(fx?.team||{})){if(!(v>0))continue;const row={stat:k,value:v,fighterId:f.id,fighterName:f.name,sourceId:source,sourceName:D.talents[source]?D.talents[source].name:cardName(f.inherited)};(rows[k]??=[]).push(row)}return Object.values(rows).map(a=>{a.sort((x,y)=>y.value-x.value||String(x.fighterId).localeCompare(String(y.fighterId))||x.sourceId.localeCompare(y.sourceId));return{...a[0],others:a.slice(1).map(r=>({...r,equivalent:r.value===a[0].value}))}})}
 const auras=s=>auraFor(lineup(s)),cardName=c=>c?.t==='hr'?(C.heritage.cards[c.k]?.name||c.k)+' · '+C.heritage.qualityLabels[(c.lineage?.quality||1)-1]+' · Dòng '+C.heritage.rankLabels[(c.lineage?.rank||1)-1]:D.talents[c?.k]?.name||'Thẻ đã lưu';
 function resolved(f,people){const o=personal(f,false);for(const a of auraFor(people)){if(a.stat==='pow'){o.skillBonus=(o.skillBonus||0)+a.value;continue}const key={dmg:'attack',armorPct:'armor',spd:'attackRate'}[a.stat]||a.stat;if(key in o)o[key]*=1+a.value;if(a.stat==='spd'&&'moveSpeed'in o)o.moveSpeed*=1+a.value}for(const k of Object.keys(o)){o[k]*=(1+starRate(f))*(1+(f.form||0)/100);const scale=k==='skillBonus'?1000:['attackRate','rageRate'].includes(k)?100:1;o[k]=Math.floor(o[k]*scale+.5+1e-10)/scale}return o}
 function talentPercent(f,byRank){
  return talentIds(f).reduce((sum,id)=>sum+(byRank[D.talents[id]?.rank]??0),0);
 }
 function wage(s,f,season=s.season,tier=s.tier){
  const w=R.wages,points=growthPoints(f);
  const base=w.base+level(f)*w.perLevel+points/4*w.perAverageGrowthRank;
  const growthPercent=Math.max(0,points-w.growthThreshold)*w.percentPerExtraPoint;
  const rankPercent=talentPercent(f,w.talentPercentByRank);
  const amount=base*(w.tierScale[tier]||1)*interpolate(w.ageFactor,f.age)
   *(1+growthPercent/100)*(1+rankPercent/100)*mulFx(f,'wage');
  // Loại sai số dấu phẩy động ở mốc nửa bạc trước khi làm tròn.
  return Math.max(1,Math.round(Number(amount.toFixed(8))));
 }
 const totalWage=(s,roster=s.roster,season=s.season,tier=s.tier)=>roster.reduce((v,f)=>v+wage(s,f,season,tier),0);
 // Thâm niên tính riêng cho từng lần gia nhập. Chỉ ghi mùa trọn vẹn khi chốt tuần cuối.
 const marketRules={...C.economyPricing.transfer,age:C.retirement.agePriceAnchors,serviceSeasons:C.inheritanceExperience.minimumFullSeasons};
 function interpolate(points,x){
  if(x<=points[0][0])return points[0][1];
  for(let i=1;i<points.length;i++){
   const [a,v]=points[i-1],[b,u]=points[i];
   if(x<=b)return v+(u-v)*(x-a)/(b-a);
  }
  return points.at(-1)[1];
 }
 function signFighter(s,f,paid,season=s.season,week=s.week){
  if(f.retirement)delete f.retirement.successorId;
  delete f.scoutHistory;
  f.service={joined:season,week,completed:0,last:season-1};
  f.acquisition={paid,baseline:value(s,f),wages:0};
 }
 function restoreService(s,f){
  if(f.service)return;
  const end=s.season-(s.phase==='off'?0:1);
  const receipt=(s.transferReceipts||[]).filter(r=>r.fighterId===f.id&&r.direction==='in').at(-1);
  // Old saves only prove full years after the earliest appearance, or since founding.
  const years=Object.keys(f.clubCareer||{}).map(Number).filter(y=>Number.isInteger(y)&&y>=1&&y<=s.season);
  const joined=receipt?.season??(f.foundedClub?1:Math.min(...years,s.season));
  const week=receipt?.week??(f.foundedClub?1:joined===s.season?s.week:20);
  f.service={joined,week,completed:Math.max(0,end-joined+Number(week===1)),last:end,estimated:!receipt&&!f.foundedClub};
 }
 function serviceYears(s,f){
  if(!f)return 0;
  if(!f.service){f={...f};restoreService(s,f)}
  return f.service.completed;
 }
 function canTeach(s,f){return !f?.travelId&&serviceYears(s,f)>=marketRules.serviceSeasons}
 function legacyXp(s,l){
  const donor=s.roster.find(f=>f.id===l.teacherId);
  return canTeach(s,donor)?l.teacherXp*C.inheritanceExperience.fraction:0;
 }
 function creditService(s,f){
  restoreService(s,f);
  const t=f.service;
  if(t.last>=s.season)return;
  if(t.joined<s.season||t.week===1)t.completed++;
  t.last=s.season;
 }
 function marketFactors(s,f){
  const l=level(f),curve=C.economyPricing.model.levelCurve;
  const base=(curve.base+Math.min(l-1,curve.earlyEndLevel-1)*curve.earlyPerLevel)*(1+curve.veteranPerLevel)**Math.max(0,l-curve.earlyEndLevel);
  const potential=R.priceQuality.baseFactor+R.priceQuality.maximumGrowthBonus*growthPoints(f)/16;
  let actual=potential;
  if(supported(f)){
   const stats=personal(f,false),ref=personal({...f,baseDelta:{},growth:{THE:'B',LUC:'B',THU:'B',TOC:'B'},talent:null,talent2:null,inherited:null,statCards:[]},false);
   const keys=['hp','attack','armor','attackRate','moveSpeed'].filter(k=>ref[k]>0);
   if(keys.length)actual=Math.max(.8,Math.min(1.4,1.1*keys.reduce((sum,k)=>sum+stats[k]/ref[k],0)/keys.length));
  }
  const weight=interpolate([[10,.8],[20,.65],[30,.5],[40,.35],[50,.2],[60,0]],l)*interpolate([[35,1],[50,0]],f.age);
  const quality=actual+(potential-actual)*weight;
  const skills=1+Math.min(.35,Object.keys(f.upgrades||{}).length*R.priceQuality.perUpgrade);
  const remaining=f.retirement?f.retirement.finalSeason-s.season+(s.phase==='off'?0:1):Infinity;
  const age=Math.min(interpolate(marketRules.age,f.age),remaining<=0?0:remaining===1?(s.phase==='season'&&s.week>10?C.retirement.lateLastSeasonPriceFactor:C.retirement.lastSeasonPriceFactor):remaining===2?C.retirement.extendedNoticePriceFactor:Infinity);
  const career=careerOf(f),honors=1+Math.min(.25,Math.min(.05,.005*career.mvp)+.05*career.cups);
  const form=Math.max(.9,Math.min(1.1,1+(f.form||0)/100)),health=Math.max(.7,1-.05*(f.injury||0));
  return {base,quality,skills,age,honors,form,health,fame:mulFx(f,'val')};
 }
 function value(s,f){
  const {fame,...m}=marketFactors(s,f);
  if(m.age===0)return 0;
  const base=Math.round(Object.values(m).reduce((v,x)=>v*x,1));
  const premium=R.priceQuality.potentialPremiumByPoints[growthPoints(f)]??0;
  const percent=talentPercent(f,R.priceQuality.talentPercentByRank);
  return Math.max(1,Math.round((base+premium)*fame*(100+percent)/100));
 }
 function ownedWeeks(s,f){
  const t=f.service;
  return t&&!t.estimated?Math.max(0,(s.season-t.joined)*20+s.week-t.week):Infinity;
 }
 function resale(s,f,gross){
  const paid=f.acquisition?.paid||0,weeks=ownedWeeks(s,f);
  const band=marketRules.gainWeeks.filter(start=>weeks>=start).length-1;
  const net=paid>0?Math.min(paid,gross)+Math.max(0,gross-paid)*marketRules.gain[band]:gross*(marketRules.free[Math.floor(weeks/2)]??1);
  return gross>0?Math.max(1,Math.round(net)):0;
 }
 // Đấu sĩ từ Lò hoặc rương cuối mùa phải ở phủ đủ saleHold tuần mới được bán. Trả về số tuần còn phải chờ.
 function saleWait(s,f){return f?.saleHold&&f.service?Math.max(0,f.saleHold-(s.season-f.service.joined)*20-s.week+f.service.week):0}
 const saleWaitText=(s,f)=>'Bán được sau '+saleWait(s,f)+' tuần';
 function sellPrice(s,f){const v=value(s,f);return v?resale(s,f,Math.max(1,Math.round(v*marketRules.quick))):0}

 // Giữ nguyên giá, mã ứng viên và thời hạn kể cả khi làm mới hoặc sang mùa.
 const terms=extra.marketTerms,marketWeek=s=>(s.season-1)*20+s.week;
 function refreshFee(s){
  const prices=terms.refreshFees[s.tier];
  return prices[Math.min(s.paidRefreshes||0,prices.length-1)];
 }
 function holdTerms(s,level=s.facilities.cho){
  const slots=terms.holdSlots[level-1],weeks=terms.holdWeeks[level-1];
  return {slots,weeks,used:(s.market||[]).filter(o=>o.hold).length};
 }
 function quote(s,offer){
  assert(offer&&offer.f,'Ứng viên không còn');
  const f=offer.f,hold=offer.hold,price=hold?.price??Math.max(1,value(s,f));
  const deposit=hold?.deposit??Math.max(1,Math.round(price*terms.depositPercent/100));
  const purchaseCost=price-(hold?deposit:0),w=wage(s,f),wageBefore=totalWage(s);
  return {revision:s.revision,offerId:offer.id,candidate:clone(f),purchaseCost,price,deposit,
   holdUntil:hold?.until??null,discount:0,wage:w,wageBefore,wageAfter:wageBefore+w,
   remainingSilver:s.silver-purchaseCost,space:capacity(s)-s.roster.length-heldBids(s).length};
 }
 function holdOffer(s,a){
  assert(s.phase==='season'&&tradingOpen(s),'Mua bán mở sau trận đầu tiên');
  assert(!s.series||s.series.settled,'Hoàn tất cuộc đấu trước khi tuyển');
  const offer=s.market.find(o=>o.id===a.offerId),q=quote(s,offer);
  const {slots,weeks,used}=holdTerms(s);
  assert(!offer.hold,'Đã đặt cọc');
  assert(slots>0,'Cần Chợ cấp 2');
  assert(used<slots,'Đã hết chỗ giữ ứng viên');
  assert(a.expectedPrice==null||a.expectedPrice===q.deposit,'Báo giá đã thay đổi');
  assert(s.silver>=q.deposit,'Không đủ bạc đặt cọc');
  s.silver-=q.deposit;
  offer.hold={price:q.price,deposit:q.deposit,until:marketWeek(s)+weeks};
 }
 function transferBalance(s,f,net,wait=0){
  const cost=f.acquisition,paid=cost?.paid||0,wages=cost?.wages||0;
  const pending=wait*wage(s,f),outlay=paid+wages+pending;
  const partial=!cost||!!cost.partial,profit=partial?null:net-outlay;
  const elapsed=ownedWeeks(s,f);
  return {paid,wages,pending,outlay,net,partial,profit,weeks:Number.isFinite(elapsed)?elapsed:null,
   roi:partial||!outlay?null:Math.round(1000*profit/outlay)/10};
 }
 function listingBalance(s,f,price,start){
  return transferBalance(s,f,resale({...s,week:start},f,price),start-s.week);
 }
 function chargeWages(s){
  let total=0;
  for(const f of s.roster){
   const amount=wage(s,f),cost=f.acquisition??={paid:0,partial:true};
   cost.wages=(cost.wages||0)+amount;total+=amount;
  }
  return total;
 }
 // Kho tên theo giới của chân dung V6B. Mỗi tên bốc đúng ba lần (họ, đệm, tên) để giữ dãy ngẫu nhiên của seed cũ.
 const TEN_DAU_SI={quanNu:['codong','songkiem','thanco'],
  ho:'Nguyễn Trần Lê Phạm Hoàng Huỳnh Phan Vũ Võ Đặng Bùi Đỗ Hồ Ngô Dương Lý Đào Đinh Đoàn Trịnh Mai Trương Tạ Hà Cao Lương Phùng Nghiêm Doãn'.split(' '),
  nam:{dem:'Văn Minh Thanh Quang Bảo Đức Hữu Quốc Công Đình Trọng Thế Duy Gia Khắc Bá Viết Đăng Trung Hùng'.split(' '),
   ten:'An Hà Lâm Bình Hưng Sơn Dũng Tuấn Khang Long Phong Hải Tùng Nghĩa Hiếu Thắng Khoa Quân Cường Vinh Thành Kiên Tiến Nam Bách Tín Khôi Lộc Toàn Trí Việt Hoàn Thịnh Phú Quý Tài Đạt Bằng Hào Lực Nhân Thiện Tâm Khải Tráng Sang Ninh Thuận Hậu Định Cương Giang Hoạt'.split(' ')},
  nu:{dem:'Thị Ngọc Thu Kim Bích Thùy Diệu Mỹ Tuyết Hồng Thúy Cẩm Phương Nguyệt'.split(' '),
   ten:'Lan Mai Hạnh Yến Quyên Trâm Diệp Ngân Nhã Liên Oanh Vy Chi Hoa Cúc Đào Huệ Loan Nga Nhung Trinh Trang Dung Hiền Hằng Hương Thảo Thơ Uyên Vân Xuân Châu Thư My Như Nhi Quỳnh Sương Thoa Tiên Trúc Tú Ánh Hiên Đoan Lụa Thắm Duyên'.split(' ')}};
 const tenDauSi=(s,key)=>{const N=TEN_DAU_SI,g=N.quanNu.includes(key)?N.nu:N.nam;return pick(s,N.ho)+' '+pick(s,g.dem)+' '+pick(s,g.ten)};
 function newFighter(s,key,options={}){const quality=options.quality??1;const f={id:id(s),key,name:tenDauSi(s,key),age:options.age??(18+Math.floor(rand(s)*16)),xp:options.startXp??xpAt(options.level||1),growth:options.growth||Object.fromEntries(['THE','LUC','THU','TOC'].map(k=>[k,ranks[Math.min(4,Math.max(0,quality+Math.floor(rand(s)*3)-1))]])),talent:null,statCards:[],upgrades:{},choices:{},apps:0,seasonApps:0,injury:0,inherited:null,acquisition:{paid:0,baseline:0},retirement:null};rollBase(s,f);
 if(options.veteran){
  f.foundingVeteran=true;
  f.face=FD.foundingVeteran.faces[key];
  for(const k of Object.keys(f.baseDelta))f.baseDelta[k]=FD.foundingVeteran.baseDelta;
  f.retirement={finalSeason:FD.foundingVeteran.finalSeason,extended:false};
 }
 if(options.aiCaptain){
  // Áp dụng chuẩn tuyển trước khi tính tiềm năng, thiên phú và thẻ tăng cấp.
  for(const k of Object.keys(f.baseDelta))f.baseDelta[k]=Math.round((f.baseDelta[k]+policy.baseSpreadPercent)/2);
  for(const k of Object.keys(f.growth))if(ranks.indexOf(f.growth[k])<ranks.indexOf('B'))f.growth[k]='B';
 }
 rollTraits(f,s.rngState);const pot=potential(f),rarity=weighted(s,options.talentRarity||talentOdds(pot))+1;const pool=Object.values(D.talents).filter(t=>!t.special&&t.slot!==2&&t.rank===rarity&&(!t.ages||f.age>=t.ages[0]-2&&f.age<=t.ages[1]-2)&&(!t.units||t.units.includes(key))&&talentRole(t,f)&&!options.excludeTalents?.includes(t.id));f.talent=pick(s,pool).id;if(options.khe){f.talent='voikhonglui';f.heroId='bui-khe';initKheStats(f)}if(f.talent==='thien_menh'){const k=pick(s,Object.keys(f.growth));f.growth[k]=ranks[Math.min(4,ranks.indexOf(f.growth[k])+1)]}f.marketTalent={potentialAtRoll:pot,rarity};f.talent2=secondTalent(f,s.rngState,options.talentRarity);for(const [l,kind]of Object.entries(D.config.proposed.cards.milestones))if(+l<=level(f)){const choice=makeChoice(s,f,+l,kind);if(choice.options.length){const k=aiBest(f,choice),o=choice.options[k];if(o.type==='stat')f.statCards.push(clone(o));else f.upgrades[o.id]=o.rank;choice.selected=k}f.choices[l]=choice}return f}
 // Chọn bộ tăng trưởng trước khi gieo thiên phú. Thiên Mệnh vẫn được cộng sau đó.
 // Mỗi bậc dùng 3 hạng liền nhau, chỉ giữ tổ hợp đúng số sao.
 const YOUTH=D.config.inherited.facilities.youth;
 function trainYouth(s,advance){
  const y=s.youth,i=s.facilities.ldt-1;
  if(advance){
   if(y.offer&&--y.offer.left===0)y.offer=null;
   y.elapsed++;
  }
  if(y.elapsed<YOUTH.weeks[i])return;
  // Một lượt dài hơn hạn nhận, kể cả khi nâng thẳng lên cấp tối đa.
  const stars=1+weighted(s,YOUTH.starsPercent[i].map(n=>n/100));
  const [min,max]=YOUTH.age,age=min+Math.floor(rand(s)*(max-min+1));
  const f=newFighter(s,pick(s,Object.keys(U)),{age,level:1,growth:marketGrowth(s,stars)});
  y.offer={f,left:YOUTH.decisionWeeks};
  y.elapsed=0;
 }
 function youthBlock(s){
  if(s.phase!=='season'||!s.youth.offer)return 'Ứng viên không còn';
  if(s.series&&!s.series.settled)return 'Hoàn tất cuộc đấu trước khi tuyển';
  if(s.roster.length>=capacity(s))return 'Đội đã đầy';
  if(s.roster.length+heldBids(s).length>=capacity(s))return 'Chỗ còn lại đã giữ cho đề nghị hỏi mua';
  return '';
 }
 function decideYouth(s,a){
  const o=s.youth.offer;
  assert(s.phase==='season'&&o&&o.f.id===a.fid&&typeof a.accept==='boolean','Ứng viên không còn');
  if(a.accept){
   const blocked=youthBlock(s);assert(!blocked,blocked);
   signFighter(s,o.f,0);
   o.f.academyOrigin=true;
   o.f.saleHold=YOUTH.saleHoldWeeks;
   s.roster.push(o.f);
  }
  s.youth.offer=null;
 }
 const marketGrowthPools={};
 function marketGrowth(s,stars){
  if(!marketGrowthPools[stars]){
   const start=Math.max(0,stars-3),grades=ranks.slice(start,start+3),pool=[];
   for(const THE of grades)for(const LUC of grades)for(const THU of grades)for(const TOC of grades){
    const growth={THE,LUC,THU,TOC};
    if(potential({growth})===stars)pool.push(growth);
   }
   marketGrowthPools[stars]=pool;
  }
  return {...pick(s,marketGrowthPools[stars])};
 }
 // Mốc tuyển theo người có cấp cao nhất trong phủ, độc lập đội hình ra sân.
 function marketReferenceLevel(s){
  const levels=s.roster.filter(supported).map(level).sort((a,b)=>b-a).slice(0,teamSize(s));
  const average=Math.round(levels.reduce((sum,lv)=>sum+lv,0)/Math.max(1,levels.length));
  return Math.max(1,Math.min(average,RN.marketLevels.capByTier[s.tier]));
 }
 function drawMarketLevel(s,base){
  const {earlyBelow,earlyOffset,groups}=RN.marketLevels;
  // Dùng cùng lượt gieo cho nhóm và vị trí trong khoảng cấp của nhóm.
  let roll=rand(s)*100;
  for(const {percent,offset} of groups){
   if(roll<percent){
    if(!offset)return 1;
    const [lo,hi]=base<earlyBelow?earlyOffset:offset;
    return Math.max(1,base+lo+Math.floor(roll/percent*(hi-lo+1)));
   }
   roll-=percent;
  }
  throw Error('Invalid market level weights');
 }
 function refreshMarket(s,manual=false,elite=false){
  if(!manual)s.paidRefreshes=0;
  const held=(s.market||[]).filter(o=>o.hold&&o.hold.until>=marketWeek(s));
  const base=marketReferenceLevel(s);
  const {offers,marketOne,marketTwo,marketFour,marketFive,scoutExtras}=facilityEffects(s);
  // Mọi suất dùng chung tỷ lệ. Lệnh Chiêu Hiền chỉ nâng sàn suất đầu.
  function candidate(key,level,guaranteed=false){
   const roll=rand(s);
   let stars=3;
   if(roll<marketFive)stars=5;
   else if(guaranteed||roll<marketFive+marketFour)stars=4;
   else if(roll>=1-marketOne)stars=1;
   else if(roll>=1-(marketOne+marketTwo))stars=2;
   return newFighter(s,key,{level,growth:marketGrowth(s,stars)});
  }
  s.marketRefreshKey=s.season+':'+s.week;
  const prefix='market:'+s.marketRefreshKey+':'+(manual?'r'+s.revision+':':'');
  s.market=Array.from({length:offers},(_,i)=>{
   const lv=drawMarketLevel(s,base);
   const f=candidate(marketKey(s),lv,elite&&i===0);
   return {id:prefix+i,f:VD.travelTalent(f),free:false,aimed:false};
  });
  const order=s.scoutOrder;
  if(order&&!manual){
   for(let i=0;i<scoutExtras;i++){
    const f=candidate(marketKey(s,order.role),drawMarketLevel(s,base));
    s.market.push({id:prefix+'tim'+i,f,free:false,aimed:true,scouted:order.role});
   }
   s.scoutOrder=null;
  }
  const bands=C.xp.reserveTraining.marketBands;
  s.market.forEach(({f},i)=>{
   const lv=level(f),band=(s.week*3+s.season+i*7)%bands.length;
   if(lv<60)f.xp+=Math.floor((xpAt(lv+1)-xpAt(lv))*bands[band]);
  });
  s.market.unshift(...held);
 }
 function autoLine(s){const all=s.roster.filter(f=>supported(f)&&!f.travelId&&!f.injury),lim=extra.autoRestForm,fit=Number.isFinite(lim)?all.filter(f=>(f.form||0)>=lim):all,tired=all.filter(f=>!fit.includes(f)).sort((a,b)=>(b.form||0)-(a.form||0)),chosen=[];for(const r of ['tank','melee','ranged','support','mage','siege','tank']){const f=fit.filter(f=>!chosen.includes(f.id)&&role(f)===r).sort((a,b)=>level(b)-level(a))[0];if(f)chosen.push(f.id);if(chosen.length===teamSize(s))break}for(const f of fit.concat(tired))if(chosen.length<teamSize(s)&&!chosen.includes(f.id))chosen.push(f.id);s.lineup=chosen}
 // Chốt 09/12/2026 (docs/tinh-nang/chan-thuong.md): người bị thương tự rời đội ra sân, không đưa lại được tới khi khỏi hẳn.
 // Ô trống lấy người dự bị khỏe theo thứ tự cố định (không gieo): không phải người Tĩnh Thất → cùng vai → cấp cao hơn → thứ tự trong phủ.
 // Người thay nhận đúng ô lưới của người rời; chiến thuật riêng của người bị thương giữ nguyên. Không còn người khỏe thì để trống, canStart chặn vào trận.
 // Khỏi thương không tự trở lại đội: người chơi tự quyết.
 function replaceInjured(s){if(!s||!Array.isArray(s.lineup)||!Array.isArray(s.roster))return[];const byId=id=>s.roster.find(f=>f.id===id),hurt=s.lineup.filter(id=>byId(id)?.injury>0);if(!hurt.length)return[];const own=lineup(s),cells=lineCells(s,own),out=[];if(!s.formation||typeof s.formation!=='object')s.formation={};for(const id of hurt){const f=byId(id),i=s.lineup.indexOf(id),cell=cells[own.findIndex(g=>g.id===id)],bench=s.roster.map((g,k)=>({g,k})).filter(({g})=>supported(g)&&!g.travelId&&!g.injury&&!s.lineup.includes(g.id));bench.sort((a,b)=>(a.g.id===s.tinhThat)-(b.g.id===s.tinhThat)||(role(b.g)===role(f))-(role(a.g)===role(f))||level(b.g)-level(a.g)||a.k-b.k);const r=bench[0]?.g||null;if(r){s.lineup[i]=r.id;if(cell)s.formation[r.id]=cell.slice()}else s.lineup.splice(i,1);out.push({outId:f.id,outName:f.name,inId:r?r.id:null,inName:r?r.name:null,weeks:f.injury})}s.lineupNotice={id:'thay:'+s.season+':'+s.week+':'+(s.revision||0)+':'+hurt.join(','),items:clone(out)};return out}

 const leagueWeeks=[1,2,3,5,6,7,8,10,11,12,13,15,16,17];
 function aiReferenceLevel(s){
  const starters=lineup(s).filter(supported);
  const bench=s.roster.filter(f=>supported(f)&&!starters.includes(f)).sort((a,b)=>level(b)-level(a)).slice(0,5);
  const group=starters.concat(bench);
  return Math.max(1,Math.round(group.reduce((v,f)=>v+level(f),0)/(group.length||1)));
 }
 function competition(s){const previous=s.competition,levelMean=aiReferenceLevel(s),names=['Phủ Đông Sơn','Phủ Thiên Trường','Phủ Vạn Kiếp','Phủ Bạch Đằng','Phủ Lam Sơn','Phủ Hoa Lư','Phủ Phú Xuân'],offs=aiShuffle(s,(aiTier(s).offs||[-2,-1,0,1,1,2,3]).slice()),T=aiTier(s);s.competition={clubs:[{id:'player',name:s.name},...names.map((name,i)=>({id:'ai'+i,name,power:offs[i],roster:C.aiOpponents.styles['ai'+i].keys.map(key=>newFighter(s,key,{level:Math.max(1,Math.min(aiLevelCap(s),Math.min(T.ceiling??60,Math.max(T.floor,levelMean+T.bonus))+offs[i])),quality:offs[i]>=2?T.topQ:T.q}))}))],rounds:[],results:{},cup:null};const a=s.competition.clubs.map(c=>c.id);for(let r=0;r<7;r++){const pairs=[];for(let i=0;i<4;i++)pairs.push([a[i],a[7-i]]);s.competition.rounds.push(pairs);a.splice(1,0,a.pop())}s.competition.rounds.push(...clone(s.competition.rounds).map(round=>round.map(([a,b])=>[b,a])));shapeClubs(s,previous);aiReserves(s,levelMean);for(const c of s.competition.clubs)if(c.id!=='player'){aiCaptain(s,c);c.formRotation=Number.isFinite(T.formRotation)?T.formRotation:null}}
 // Dự bị phủ máy (chủ dự án chốt 17/12/2026): bậc càng cao càng nhiều dự bị để xoay vòng phong độ. Dự bị thấp hơn cấp phủ 1, theo thứ tự ô của lối đánh.
 function aiReserves(s,levelMean){const T=aiTier(s),n=T.reserves||0;if(!n)return;for(const c of s.competition.clubs){if(c.id==='player')continue;const st=styleOf(c),keys=st?st.keys:c.roster.map(f=>f.key);for(let k=0;k<n;k++)c.roster.push(newFighter(s,keys[k%keys.length],{level:Math.max(1,Math.min(aiLevelCap(s),Math.min(T.ceiling??60,Math.max(T.floor,levelMean+T.bonus))+c.power-1)),quality:T.q}))}}
 function standings(s){const rows=s.competition.clubs.map(c=>({id:c.id,name:c.name,played:0,points:0,won:0,drawn:0,lost:0,gamesWon:0,gamesLost:0}));for(const r of Object.values(s.competition.results).filter(r=>r.kind==='league')){for(let i=0;i<2;i++){const t=rows.find(t=>t.id===r.teams[i]);t.played++;t.points+=r.winner===null?1:r.winner===i?3:0;t.won+=r.winner===i?1:0;t.drawn+=r.winner===null?1:0;t.lost+=r.winner!==null&&r.winner!==i?1:0;t.gamesWon+=r.wins[i];t.gamesLost+=r.wins[1-i]}}return rows.sort((a,b)=>b.points-a.points||(b.gamesWon-b.gamesLost)-(a.gamesWon-a.gamesLost)||b.gamesWon-a.gamesWon||a.id.localeCompare(b.id))}
 // ---- Bổ sung 09/12: AI lên cấp theo tuần, tự chọn thẻ, xếp đội, độ mạnh riêng, đội trưởng ----
 // Phân hạng AI (chủ dự án duyệt 09/12): tiềm năng đội thường / 2 phủ mạnh nhất / đội trưởng, cấp cộng thêm, sàn cấp, cấp đội trưởng hơn đồng đội, tỉ lệ XP so với người chơi
 // floor: theo đường cấp 3, người chơi lên hạng ngay sau 1 mùa đạt ~cấp 16 / 30 / 41 khi vào Hạng 3 / 2 / 1; sàn đặt cao hơn 2 cấp
 const AI_TIERS=C.aiOpponents.tiers,aiTier=s=>AI_TIERS[s.tier]||AI_TIERS[4];
 // levelCap: cấp cao nhất của mọi quân máy ở bậc này, Làng 20, Huyện 35, Trấn 45, Quốc tuyển 60 (chủ máy giao 23/12/2026). ceiling chỉ chặn cấp gốc lúc lập đội đầu mùa.
 const aiLevelCap=s=>aiTier(s).levelCap??60;
 function aiShuffle(s,a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 // Ưu tiên thẻ trúng nhiều địch khi có đồng đội gom/giữ chân, hồi phục nhiều mục tiêu cho tuyến trước dày.
 const areaCards=new Set(['nongbinh_bo_day','cungthu_pierce','cungthu_rain_waves','giaodai_xuyen_ke','hoaho_dau_tach','thanco_manh_sat','lienchau_rai_gim','songkiem_kiem_vong']);
 function aiBest(f,c,line){
  const combo=o=>!line?0:
   areaCards.has(o.id)&&line.some(g=>g!==f&&['dovat','tangnhan','lienchau'].includes(g.key))?6:
   ['thaythuoc_cao_ke','thanhdong_loc_ke','khienmay_khien_ke'].includes(o.id)&&line.filter(g=>['tank','melee'].includes(role(g))).length>=2?6:0;
  const r=role(f),def=['tank','support'].includes(r),score=o=>o.type==='stat'?(o.rarity||0)*10+(def?(['hp','armor'].includes(o.stat)?2:0):(['luc','attackRate'].includes(o.stat)?2:0)):(o.rank||1)*5+combo(o)+(c.kind==='ultimate_pool'?1:0);let best=0;c.options.forEach((o,i)=>{if(score(o)>score(c.options[best]))best=i});return best}
 function aiPickAll(f,s={rngState:f.xp*2654435761+1>>>0||1},line){for(const c of Object.values(f.choices||{}))if(c&&c.selected===null&&c.options?.length){const k=aiBest(f,c,line),o=c.options[k];if(o.type==='stat')f.statCards.push(clone(o));else f.upgrades[o.id]=o.rank;c.selected=k;if(cardOf(f,o.id)?.th)reofferSlot(s,f,c.kind)}}
 // Tuyệt Học: lượt đầu của mỗi ô kỹ năng là chọn nhánh A hoặc B, các lượt sau chỉ mời thẻ hợp nhánh đó.
 // Thẻ: th = nhánh, fits = các nhánh còn dùng được, retired = không mời nữa (người đã có vẫn giữ), filler = chỉ mời khi thiếu thẻ.
 const CARD_SLOT={active_pool:'ACTIVE',passive_pool:'PASSIVE',ultimate_pool:'ULTIMATE'};
 const kheCards=[
 {
  "slot": "ACTIVE",
  "th": "a",
  "id": "khe_th_aa",
  "name": "Liên Hoàn Kiếm",
  "kind": "SIGNATURE",
  "maxRank": 1,
  "behavior": "Dồn 504% Công lên một địch. Nếu cả hai nhát đầu làm cùng đích mất máu, nhát nhảy bỏ qua 15 điểm giáp còn lại của đích đó."
 },
 {
  "slot": "ACTIVE",
  "th": "b",
  "id": "khe_th_ab",
  "name": "Kiếm Vũ",
  "kind": "SIGNATURE",
  "maxRank": 1,
  "behavior": "Đích chính chịu 300% Công. Mỗi nhát lan 60 / 68 / 100% Công tương ứng lên tối đa hai địch khác gần đích nhất trong bán kính 320. Tổng tối đa 756% Công."
 },
 {
  "id": "BK11",
  "fits": "ab",
  "name": "Hộ Thế",
  "kind": "COMMON",
  "maxRank": 3,
  "filler": false,
  "slot": "ACTIVE",
  "behavior": "4/7/10% máu tối đa · Khi rời đất, Khê nhận khiên trong 2 giây. Một lần mỗi chiêu, thay khiên cùng nguồn."
 },
 {
  "id": "BK12",
  "fits": "a",
  "name": "Tỏa Bộ",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "ACTIVE",
  "behavior": "1,2/1,8 giây · Nhát hai làm mất máu thì trói chân đích chính, vẫn cho phản đòn và dùng chiêu. Tôn trọng miễn khống chế."
 },
 {
  "id": "BK13",
  "fits": "a",
  "name": "Thừa Hư",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "ACTIVE",
  "behavior": "+55/85% Công · Cộng vào nhát nhảy nếu đích đã mất ít nhất 10 điểm giáp do giảm giáp hoặc còn tối đa 15 giáp trước xuyên. Chỉ tính một lần."
 },
 {
  "id": "BK14",
  "fits": "b",
  "name": "Hợp Kích",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "ACTIVE",
  "behavior": "+40/65% Công · Cộng vào phần lan nhát nhảy trên từng đích phụ đang bị đồng đội khác trói, choáng hoặc hất tung. Tối đa hai đích."
 },
 {
  "id": "BK15",
  "fits": "b",
  "name": "Thu Kiếm",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "ACTIVE",
  "behavior": "−1/1,5 giây · Nếu ít nhất ba địch khác nhau mất máu trong cả chiêu, trừ hồi chiêu này một lần khi kết thúc. Hồi tối thiểu 3 giây."
 },
 {
  "id": "BK16",
  "fits": "ab",
  "name": "Luyện Chiêu",
  "kind": "COMMON",
  "maxRank": 1,
  "filler": true,
  "slot": "ACTIVE",
  "behavior": "+10% sát thương · Nhân toàn bộ sát thương chủ động kể cả phần lan và thẻ cộng sát thương."
 },
 {
  "id": "BK17",
  "fits": "ab",
  "name": "Tốc Hồi",
  "kind": "COMMON",
  "maxRank": 1,
  "filler": true,
  "slot": "ACTIVE",
  "behavior": "−8% hồi chiêu · Hồi cơ sở còn 5,52 giây trước khi trừ Thu Kiếm."
 },
 {
  "slot": "PASSIVE",
  "th": "a",
  "id": "khe_th_pa",
  "name": "Bảo Kiếm Phá Giáp",
  "kind": "SIGNATURE",
  "maxRank": 1,
  "behavior": "Mỗi địch giữ riêng tối đa 12 tầng, mỗi nhát giảm 3 giáp, tối đa 36 giáp trong 4 giây. Trúng tiếp làm mới cả cụm. Giáp sàn 0, có thể giải. Đồng đội hưởng từ đòn sau."
 },
 {
  "slot": "PASSIVE",
  "th": "b",
  "id": "khe_th_pb",
  "name": "Kiếm Tâm",
  "kind": "SIGNATURE",
  "maxRank": 1,
  "behavior": "Mỗi nhát cho một tầng, mỗi tầng tăng 3,6% tốc đánh và xuyên 3,6 điểm giáp cá nhân cho mọi đòn vật lý. Tối đa 5 tầng (+18%, xuyên 18). Đổi đích giữ tầng, trúng tiếp làm mới 4 giây. Chỉ rút thời gian chờ giữa các lượt thường."
 },
 {
  "id": "BK21",
  "fits": "ab",
  "name": "Dư Kình",
  "kind": "COMMON",
  "maxRank": 3,
  "filler": false,
  "slot": "PASSIVE",
  "behavior": "+0,5/1/1,5 giây · Tăng thời hạn cả cụm tầng của nhánh đang chọn. Không kéo dài hiệu ứng thẻ khác."
 },
 {
  "id": "BK22",
  "fits": "ab",
  "name": "Hồi Lực",
  "kind": "COMMON",
  "maxRank": 3,
  "filler": false,
  "slot": "PASSIVE",
  "behavior": "2/3,5/5% máu tối đa · Nhát hai của lượt thường làm mất máu khi đích hoặc Khê đã đủ tầng sau nhát đó thì hồi máu cho Khê. Hồi nội bộ 6 giây."
 },
 {
  "id": "BK23",
  "fits": "a",
  "name": "Bạch Nhận",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "PASSIVE",
  "behavior": "+50/80% Công đồng minh · Khi dấu của Khê đưa giáp từ dương về 0, đòn thường đầu tiên của đồng minh khác làm mất máu đích đó trong 3 giây được cộng sát thương vật lý. Một lần mỗi dấu, hồi 6 giây mỗi đích."
 },
 {
  "id": "BK24",
  "fits": "a",
  "name": "Liệt Giáp",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "PASSIVE",
  "behavior": "+0,6/1,2 giáp phá mỗi nhát · Tăng tốc phá lên 3,6/4,2 điểm mỗi nhát. Đủ 10/9 tầng chạm trần 36, kể cả khi giáp gốc thấp hơn. Không nâng trần."
 },
 {
  "id": "BK25",
  "fits": "b",
  "name": "Tá Thế",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "PASSIVE",
  "behavior": "+15/25% tốc đánh · Khi đồng minh khác giảm được giáp của địch Khê đang đánh, tăng tốc 2 giây. Hồi 6 giây. Tổng tốc tăng từ Kiếm Tâm và thẻ này tối đa 43%."
 },
 {
  "id": "BK26",
  "fits": "b",
  "name": "Hoàn Phong",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "PASSIVE",
  "behavior": "−25/40% sát thương · Khi vừa đủ 5 tầng, giảm một đòn trực tiếp kế tiếp trong 3 giây. Hồi 6 giây. Khi hết hồi, nhát thường hợp lệ ở đủ tầng có thể kích lại. Không giảm sát thương theo thời gian."
 },
 {
  "slot": "ULTIMATE",
  "th": "a",
  "id": "khe_th_ua",
  "name": "Hồng Ảnh Xuyên Trận",
  "kind": "SIGNATURE",
  "maxRank": 1,
  "behavior": "Mỗi chặng gây 148% Công, lan 47% lên tối đa hai địch kề. Mở vào đích đang đánh. Nhát kết gây 120% Công cho từng địch trong elip, riêng tâm cộng 60% Công mỗi địch thiếu so với 5. Một địch chịu tổng 508% Công."
 },
 {
  "slot": "ULTIMATE",
  "th": "b",
  "id": "khe_th_ub",
  "name": "Nhất Kiếm Định Mệnh",
  "kind": "SIGNATURE",
  "maxRank": 1,
  "behavior": "Mỗi chặng gây 100% Công, lan 25% lên tối đa hai địch kề. Mở vào địch có Công cao nhất khi tung, hòa ưu tiên gần hơn. Kết đơn mục tiêu 750% Công, cộng 40% mỗi địch thiếu so với 5 và thêm 120% nếu đích còn dưới 30% máu trước nhát kết. Không xử tử."
 },
 {
  "id": "BK31",
  "fits": "ab",
  "name": "Kiếm Quyết",
  "kind": "COMMON",
  "maxRank": 3,
  "filler": false,
  "slot": "ULTIMATE",
  "behavior": "+10/15/20% Công mỗi địch · Cộng N lần vào riêng đích chính của nhát kết. Tối đa +50/75/100% Công. Không nhân theo số lần lan."
 },
 {
  "id": "BK32",
  "fits": "a",
  "name": "Ngọc Toái",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "ULTIMATE",
  "behavior": "+10/15% Công · Mỗi lần lan trước nhát kết tăng từ 47 lên 57/62% Công. Giữ trần hai lần nhận lan mỗi địch."
 },
 {
  "id": "BK33",
  "fits": "a",
  "name": "Tiếp Sức",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "ULTIMATE",
  "behavior": "+10/15 nộ · Ghé ít nhất ba địch thì khi kết, đồng minh khác còn sống gây nhiều sát thương nhất lên các đích đã ghé trong 5 giây trước khi tung nhận nộ một lần. Phải có đóng góp, hòa ưu tiên gần Khê."
 },
 {
  "id": "BK34",
  "fits": "b",
  "name": "Đoạt Mệnh",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "ULTIMATE",
  "behavior": "40/50% máu · Nâng ngưỡng kích hoạt phần cộng 120% Công từ dưới 30% lên dưới 40/50%. Không cộng thêm lần thứ hai."
 },
 {
  "id": "BK35",
  "fits": "b",
  "name": "Truy Phong",
  "kind": "SIGNATURE",
  "maxRank": 2,
  "filler": false,
  "slot": "ULTIMATE",
  "behavior": "+70/110% Công · Cộng vào nhát kết nếu vẫn đánh đúng đích đầu và đích này đứng ngoài bán kính 210 quanh Khê lúc mở chiêu. Chốt khoảng cách trước khi lướt."
 },
 {
  "id": "BK36",
  "fits": "ab",
  "name": "Tinh Thông",
  "kind": "COMMON",
  "maxRank": 1,
  "filler": true,
  "slot": "ULTIMATE",
  "behavior": "+8% sát thương · Nhân toàn bộ sát thương tuyệt chiêu sau mọi phần cộng."
 },
 {
  "id": "BK37",
  "fits": "ab",
  "name": "Dồn Khí",
  "kind": "COMMON",
  "maxRank": 1,
  "filler": true,
  "slot": "ULTIMATE",
  "behavior": "+8 nộ · Hoàn cho Khê một lần sau nhát kết nếu đích chính mất máu. Không hoàn khi bị ngắt."
 }
];
 for(const c of kheCards){
   if(c.th){
     const pair={ACTIVE:['Dồn 504% Công, nhát nhảy xuyên giáp','Lan sang hai địch bên cạnh'],PASSIVE:['Giảm tới 36 giáp cho cả đội','Tốc đánh và xuyên giáp riêng'],ULTIMATE:['Nhát kết đánh cả cụm','Dồn nhát kết vào địch Công cao nhất']}[c.slot]
     const copy={
      khe_th_aa:['135 + 145 + 224% Công','Trúng cả hai nhát đầu, nhát nhảy xuyên 15 giáp.'],
      khe_th_ab:['300% Công lên đích chính','Lan thêm 228% Công mỗi địch, tối đa hai địch gần.'],
      khe_th_pa:['−3 giáp mỗi nhát thường','Tối đa 12 tầng trong 4 giây. Cả đội hưởng.'],
      khe_th_pb:['+3,6% tốc đánh, xuyên 3,6 giáp','Mỗi nhát thường thêm một tầng. Tối đa 5 tầng, giữ 4 giây.'],
      khe_th_ua:['148% Công, lan 47%','Kết vùng 120%. Tâm cộng 60% Công mỗi địch thiếu.'],
      khe_th_ub:['100% Công, lan 25%','Kết 750%, cộng 40% mỗi địch thiếu và 120% khi đích dưới 30% máu.']
     }
     ;[c.headline,c.summary]=copy[c.id]
     c.gain=pair[+(c.th==='b')];c.loss=pair[+(c.th==='a')];c.rankEffects=[''];continue
   }
   const value=c.behavior.split(' · ')[0],parts=value.split('/'),unit=parts.at(-1).replace(/^[+−]?[0-9,]+/,'');
   c.rankEffects=parts.map((x,i)=>i===parts.length-1?x:x+unit)
 }
 const isKhe=f=>f?.key==='songkiem'&&(f.heroId==='bui-khe'||f.talent==='voikhonglui');
 const unitCards=f=>isKhe(f)?kheCards:D.catalog.find(u=>u.unitTypeId===f.key)?.cards||[];
 const cardOf=(f,id)=>unitCards(f).find(c=>c.id===id);
 const branchOf=(f,slot)=>unitCards(f).find(c=>c.th&&c.slot===slot&&f.upgrades?.[c.id]);
 // Chữ của thẻ cũ gọi tên chiêu gốc, đổi sang tên nhánh đang dùng.
 function cardText(f,c){
  const b=!c.th&&c.slot!=='PASSIVE'&&branchOf(f,c.slot),names=b&&D.catalog.find(u=>u.unitTypeId===f.key).baseSkillNames?.[c.slot];
  return (names||[]).reduce((text,name)=>text.replaceAll(name,b.name),c.behavior);
 }
 function reofferSlot(s,f,kind){for(const c of Object.values(f.choices))if(c.kind===kind&&c.selected===null)c.options=makeChoice(s,f,c.level,kind).options}
 function skillOffer(s,f,kind){
  const slot=CARD_SLOT[kind],cards=unitCards(f).filter(c=>c.slot===slot),branch=branchOf(f,slot);
  let offer;
  if(!branch)offer=aiShuffle(s,cards.filter(c=>c.th));
  else{
   const open=aiShuffle(s,cards.filter(c=>!c.th&&!c.retired&&(!c.fits||c.fits.includes(branch.th))&&(f.upgrades[c.id]||0)<c.maxRank));
   const main=open.filter(c=>!c.filler);offer=main.slice(0,3);
   for(const k of ['COMMON','SIGNATURE'])if(offer.length===3&&!offer.some(c=>c.kind===k)&&main.some(c=>c.kind===k))offer[2]=main.find(c=>c.kind===k);
   offer=offer.concat(open.filter(c=>c.filler)).slice(0,3);
  }
  return offer.map(c=>({type:'skill',id:c.id,name:c.name,description:cardText(f,c),rank:(f.upgrades[c.id]||0)+1}));
 }
 const styleOf=club=>C.aiOpponents.styles?.[club?.id];
 // Sức của quân máy = cấp cộng tiềm năng: hơn một bậc tiềm năng đáng khoảng 1/6 số cấp (đo 23/12/2026: 3 cấp ở cấp 15, 6 cấp ở cấp 36).
 const avgRank=f=>Object.values(f.growth).reduce((v,r)=>v+ranks.indexOf(r),0)/4,aiWorth=f=>level(f)*(1+avgRank(f)/4);
 function renewCore(s,club,previous){
  const style=styleOf(club);
  if(!style||!previous)return;
  const old=previous.clubs.find(c=>c.id===club.id)?.roster||[];
  const pool=old.filter(f=>supported(f)&&!f.captain&&!f.retirement&&f.age+1<C.retirement.minAge&&level(f)<=aiLevelCap(s))
    .sort((a,b)=>level(b)-level(a)||a.age-b.age);
  const keys=style.keys.slice();
  const kept=new Map();
  // Retain two specialists. A younger recruit of the same role can succeed an ageing starter.
  for(const slot of style.core){
   const r=U[keys[slot]].roleId;
   const f=pool.find(x=>role(x)===r&&!kept.has(x.id)&&(!keys.includes(x.key)||x.key===keys[slot]));
   if(f){kept.set(f.id,slot);keys[slot]=f.key}
  }
  const saved=new Map([...kept].map(([id,i])=>[i,old.find(f=>f.id===id)]));
  for(const [i,key]of keys.entries()){
   const oldF=saved.get(i),fresh=club.roster[i];
   if(oldF){
    const f=clone(oldF);f.age++;f.injury=Math.max(0,(f.injury||0)-1);f.seasonApps=0;
    if(level(f)<aiTier(s).floor)grantXp(s,f,xpAt(aiTier(s).floor)-f.xp,true);
    aiPickAll(f);club.roster[i]=f;
   }else if(fresh.key!==key||old.length&&style.core.includes(i)){
    club.roster[i]=newFighter(s,key,{level:level(fresh),quality:club.power>=2?aiTier(s).topQ:aiTier(s).q,...(old.length&&style.core.includes(i)?{age:18}:{})});
   }
  }
  // Người phủ đã bỏ tiền mua hoặc đang luyện ở Tĩnh Thất thì ở lại mùa sau nếu bằng hoặc hơn người mới cùng vai.
  const hall=previous.clubs.find(c=>c.id===club.id)?.academy||[];
  for(const g of pool.filter(f=>(f.aiBought||hall.includes(f.id))&&!kept.has(f.id))){
   const f=clone(g);f.age++;f.injury=Math.max(0,(f.injury||0)-1);f.seasonApps=0;
   if(level(f)<aiTier(s).floor)grantXp(s,f,xpAt(aiTier(s).floor)-f.xp,true);
   aiPickAll(f);
   const slot=club.roster.map((x,i)=>({x,i})).filter(({x})=>role(x)===role(f)&&!old.some(o=>o.id===x.id)).sort((a,b)=>aiWorth(a.x)-aiWorth(b.x))[0];
   if(slot&&aiWorth(f)>=aiWorth(slot.x))club.roster[slot.i]=f;
  }
 }
 function lineWorth(f,key){
  return aiWorth(f)*(1+(f.key===key?0.04:0));
 }
 function styleLine(club,fit,size,style){
  const slots=size===7?[0,1,5,2,3,6,4]:[0,1,2,3,4];
  const keys=slots.map(i=>style.keys[i]),need=keys.map(k=>U[k].roleId);
  const out=Array(size).fill(null),cap=fit.find(f=>f.captain);
  if(cap){
   const exact=keys.indexOf(cap.key),same=need.indexOf(role(cap));
   out[exact>=0?exact:same>=0?same:size-1]=cap;
  }
  for(const pass of [0,1])for(let i=0;i<size;i++){
   if(out[i])continue;
   const candidates=fit.filter(f=>!out.includes(f)&&(pass||role(f)===need[i]));
   candidates.sort((a,b)=>lineWorth(b,keys[i])-lineWorth(a,keys[i])||Number(b.key===keys[i])-Number(a.key===keys[i])||a.age-b.age);
   if(candidates.length)out[i]=candidates[0];
  }
  return out.filter(Boolean);
 }
 // Cùng thang lực chiến V6B, giữ số lẻ khi so ứng viên sát điểm nhau.
 function aiPower(f,line,b={}){
  const v=VD.apply(null,f,resolved(f,line),null,b),base=U[f.key].baseStats;
  const endurance=v.hp/base.hp*(100+v.armor)/(100+base.armor);
  const output=v.attack/base.attack*v.attackRate/base.attackRate;
  const cards=unitCards(f);
  const upgrades=Object.entries(f.upgrades||{}).reduce((n,[id,r])=>n+Math.min(cards.find(c=>c.id===id)?.maxRank||0,r),0);
  const skill=(1+v.skillBonus)*v.rageRate/base.rageRate*(1+.1*upgrades);
  return 10*endurance**.4*output**.4*skill**.2;
 }
 function aiLine(club,size,s){
  const fit=club.roster.filter(f=>supported(f)&&!f.travelId&&!f.injury);
  const line=aiStarters(club,size,fit.slice());
  return rotateAI(s,club,line,fit);
 }
 function rotateAI(s,club,line,fit){
  const limit=club.formRotation;
  if(!Number.isFinite(limit)||!line.some(f=>f.form<=limit))return line;
  const b=s?VD.aiBonus(s):{};
  const total=group=>group.reduce((n,f)=>n+aiPower(f,group,b),0);
  for(const [i,f] of line.entries()){
   if((f.form||0)>limit)continue;
   const own=aiPower(f,line,b);
   let best=total(line),pick=f;
   for(const alt of fit){
    if(line.includes(alt)||role(alt)!==role(f)||(alt.form||0)<=limit)continue;
    const trial=line.slice();trial[i]=alt;
    if(aiPower(alt,trial,b)<=own)continue;
    const score=total(trial);
    if(score>best){best=score;pick=alt}
   }
   line[i]=pick;
  }
  return line;
 }
 function aiStarters(club,size,fit){const chosen=[];if(styleOf(club)&&[5,7].includes(size))return styleLine(club,fit,size,styleOf(club));const cap=fit.find(f=>f.captain);if(cap)chosen.push(cap);for(const r of ['tank','melee','ranged','support','mage','siege','tank']){if(chosen.length>=size)break;const f=fit.filter(f=>!chosen.includes(f)&&role(f)===r).sort((a,b)=>level(b)-level(a))[0];if(f&&!(r!=='tank'&&chosen.some(g=>role(g)===r)))chosen.push(f)}for(const f of fit.slice().sort((a,b)=>level(b)-level(a)))if(chosen.length<size&&!chosen.includes(f))chosen.push(f);return chosen.slice(0,size)}
 function aiCaptain(s,club){if(club.roster.some(f=>f.captain))return;const pref=prefsOf(club),top=Math.max(...club.roster.map(level)),keys=Object.keys(U).filter(k=>pref.includes(U[k].roleId));const style=styleOf(club),key=style?style.keys[style.captain]:keys.length?pick(s,keys):pick(s,Object.keys(U)),T=aiTier(s),cap=newFighter(s,key,{level:Math.min(aiLevelCap(s),top+T.capPlus),quality:T.capQ,aiCaptain:true,age:C.aiOpponents.captainAgeRange[0]+Math.floor(rand(s)*(C.aiOpponents.captainAgeRange[1]-C.aiOpponents.captainAgeRange[0]+1))}); cap.captain=true;cap.name+=' ★';let j=club.roster.findIndex(f=>f.key===key);if(j<0)j=club.roster.map((f,i)=>i).sort((a,b)=>level(club.roster[a])-level(club.roster[b]))[0];club.roster[j]=cap}
 // Phong độ máy (chủ dự án chốt 16/12/2026): cùng luật người chơi (mỗi ván −playCost, thua thêm −defeatCost, tuần không ra sân +restRecovery, nhân Tâm lý), giảm mất phong độ theo Y Quán của phủ máy.
 // Công trình của phủ máy tự lên cấp 1–5 theo cấp trung bình cả phủ, không tốn bạc (chủ máy giao 23/12/2026).
 // Dùng bảng hiệu quả của người chơi: Võ Đường (XP ra sân), Tĩnh Thất (XP trong ô), Y Quán (giảm mất phong độ).
 const aiFacilities=club=>{const lv=club.roster.reduce((v,f)=>v+level(f),0)/(club.roster.length||1),n=C.aiOpponents.facilityLevelAt.filter(x=>lv>=x).length||1;return{level:n,meditationShare:extra.meditationShare[n-1],matchBonus:extra.aiMatchBonus[n-1],formProtection:extra.formProtection[n-1],restRecovery:extra.restRecovery[n-1]}};
 function aiFormAfter(s,club,f,games,defeats){adjustForm(f,-games*extra.playCost-defeats*extra.defeatCost,aiFacilities(club));f.formWeek=s.season+':'+s.week}
 function aiFormRest(s){const tag=s.season+':'+s.week;for(const club of s.competition?.clubs||[]){if(club.id==='player'||club.formRestWeek===tag)continue;club.formRestWeek=tag;const fx=aiFacilities(club);for(const f of club.roster)if(f.formWeek!==tag)adjustForm(f,fx.restRecovery,fx)}}
 // Tĩnh Thất của phủ máy (chủ máy giao 23/12/2026): số ô theo bậc, nhận dự bị khỏe còn trẻ, chưa kịch trần → tiềm năng cao → cấp thấp. Người trong ô nhận XP theo cấp Tĩnh Thất.
 function aiHall(s,club,line){const A=C.aiOpponents.academy,full=f=>level(f)>=aiLevelCap(s);return club.roster.filter(f=>supported(f)&&!f.captain&&!f.travelId&&!f.injury&&f.age<=A.maxAge&&!line.includes(f)).sort((a,b)=>full(a)-full(b)||avgRank(b)-avgRank(a)||level(a)-level(b)).slice(0,A.slots[s.tier]||0)}
 function aiWeekly(s){aiFormRest(s);const ek=event(s).kind,cupRound=s.competition?.cup?.rounds?.[s.week-18];if(!s.competition?.clubs||(ek==='rest'&&!cupRound))return;const tag=s.season+':'+s.week,tier={4:'domestic4',3:'domestic3',2:'domestic2',1:'daiMinh'}[s.tier],base=['duel','trio'].includes(ek)?(C.xp[ek].win+C.xp[ek].loss)/2:C.xp.baseByCompetitionTier[tier]+C.xp.winBonus/2;for(const club of s.competition.clubs){if(club.id==='player'||club.xpWeek===tag)continue;
 if(cupRound&&!cupRound.some(pair=>pair.includes(club.id)))continue;
 club.xpWeek=tag;aiCaptain(s,club);
 // formWeek được ghi khi quyết toán trận, trước khi xoay đội theo phong độ.
 const played=club.roster.filter(f=>f.formWeek===tag);
 const line=played.length?played:aiLine(club,teamSize(s),s),hall=aiHall(s,club,line),fx=aiFacilities(club);club.academy=hall.map(f=>f.id);for(const f of club.roster){const n=Math.round(base*aiTier(s).xp*(C.aiOpponents.weeklyRandomRange[0]+rand(s)*(C.aiOpponents.weeklyRandomRange[1]-C.aiOpponents.weeklyRandomRange[0]))*(line.includes(f)?1+fx.matchBonus:hall.includes(f)?fx.meditationShare:C.aiOpponents.reserveXpShare));const left=xpAt(aiLevelCap(s))-f.xp;if(left>0)grantXp(s,f,Math.min(n,left));aiPickAll(f,undefined,line)}}}
 // Đội máy hạng 2 và hạng 1 (coord): đội bạn có quân hồi máu thì Đánh hàng sau (người hồi đứng tuyến sau), không thì Cân bằng; hạng thấp đánh Cân bằng.
// Chỉ đổi lệnh trong bản sao của ván. Không đọc lệnh riêng của người chơi.
function aiOrders(p,tier,results){
 const T=AI_TIERS[tier]||AI_TIERS[4], [enemy,team]=p.teams;
 p.aiSmart=[1,T.smart];p.aiCoord=[false,T.coord];
 if(enemy.length<3)return;
 const last=results.at(-1);
 if(!T.coord){
  if(last?.outcome==='win'&&last.aiPreset==='balanced')p.teamTactics[1]={preset:'pressure'};
  return;
 }
 const kind=f=>U[f.unitTypeId]?.roleId,count=r=>enemy.filter(f=>kind(f)===r).length;
 const dives=enemy.filter(f=>['songkiem','nguoinhai'].includes(f.unitTypeId)).length;
 const heal=enemy.some(f=>['thaythuoc','thanhdong','codong'].includes(f.unitTypeId));
 const packed=enemy.some(f=>enemy.filter(g=>g.row===f.row).length>=3);
 const plans=dives>=2?['protect','pressure']:heal?['backline','pressure']:
  count('tank')>=2?['backline','balanced']:count('ranged')+count('mage')>=2?['pressure','backline']:
  packed?['pressure','balanced']:['balanced','pressure'];
 const preset=last?.outcome==='win'&&last.aiPreset===plans[0]?plans[1]:plans[0];
 p.teamTactics[1]={preset};
 if(preset==='protect')return;
 // Một quân tầm xa kết liễu. Khi địch tụ hàng, cho Thần Cơ và Hỏa Hổ giữ vị trí bắn mục tiêu gần.
 const finisher=team.find(f=>kind(f)==='ranged');
 if(finisher&&tier<=2&&preset!=='backline')finisher.tactics={behavior:'custom',move:'role',attack:'finish'};
 if(packed)for(const f of team)if(['thanco','hoaho'].includes(f.unitTypeId))
  f.tactics={behavior:'custom',move:'hold',attack:'nearest'};
}
 function simulatePair(s,teams,league){   // giải: hai ván, mỗi ván thắng với xác suất prob, 1–1 thì hòa; cúp: ba ván thắng hai
const a=s.competition.clubs.find(c=>c.id===teams[0]),b=s.competition.clubs.find(c=>c.id===teams[1]),strength=c=>{const own=c.id==='player'?lineup(s):aiLine(c,teamSize(s),s);return own.reduce((v,f)=>v+level(f),0)/(own.length||1)},/* sức theo cấp trung bình người ra sân, thêm dự bị không mạnh lên */prob=1/(1+Math.exp((strength(b)-strength(a))/8));if(league){const w=(rand(s)<prob)+(rand(s)<prob);return{teams:clone(teams),winner:w===1?null:w===2?0:1,wins:[w,2-w]}}const winner=rand(s)<prob?0:1;return{teams:clone(teams),winner,wins:winner===0?[2,rand(s)<.5?0:1]:[rand(s)<.5?0:1,2]}}
 const seedPairs=s=>{const a=standings(s).map(r=>r.id);return[[a[0],a[7]],[a[3],a[4]],[a[1],a[6]],[a[2],a[5]]]};
 function ensureCup(s){if(!s.competition.cup)s.competition.cup={rounds:[seedPairs(s)],results:{}}}
 function opponentFor(s){if(event(s).kind==='cup'){ensureCup(s);const round=s.week-18,pair=s.competition.cup.rounds[round]?.find(p=>p.includes('player'));assert(pair,'Đội đã bị loại cúp');const opponentId=pair.find(k=>k!=='player');return{opponentId,fixtureId:'cup:'+s.season+':'+round+':'+s.competition.cup.rounds[round].indexOf(pair),pair}}const round=leagueWeeks.indexOf(s.week),pair=s.competition.rounds[round].find(p=>p.includes('player'));return{opponentId:pair.find(k=>k!=='player'),fixtureId:'league:'+s.season+':'+round+':'+s.competition.rounds[round].indexOf(pair),pair}}
 function saveFixtureResult(s,z){{const club=s.competition.clubs.find(c=>c.id===z.fixturePair.find(k=>k!=='player'));if(club)for(const f of club.roster){const g=z.results.filter(g=>g.units.some(u=>u.side===1&&u.fighterId===f.id));if(g.length)aiFormAfter(s,club,f,g.length,g.filter(x=>x.outcome==='win').length)}}const ownIndex=z.fixturePair.indexOf('player'),winner=z.decision.winner===null?null:z.decision.winner===0?ownIndex:1-ownIndex,wins=ownIndex===0?clone(z.decision.wins):clone(z.decision.wins).reverse(),r={kind:z.kind,teams:clone(z.fixturePair),winner,wins};if(z.kind==='cup')s.competition.cup.results[z.fixtureId]=r;
 else{
  // Remember only the share observed in this meeting, independent of later transfers.
  const rear=new Set(z.opponent.filter(f=>['ranged','mage','siege'].includes(role(f))).map(f=>f.id));
  let total=0,back=0;
  for(const g of z.results)for(const u of g.units)if(u.side===1){
   total+=u.damage||0;
   if(rear.has(u.fighterId))back+=u.damage||0;
  }
  if(total>0)r.enemyRearPct=Math.round(100*back/total);
  s.competition.results[z.fixtureId]=r;
 }
}
 function finishOtherFixtures(s){const round=leagueWeeks.indexOf(s.week);if(round>=0){s.competition.rounds[round].forEach((pair,i)=>{const key='league:'+s.season+':'+round+':'+i;if(!s.competition.results[key])s.competition.results[key]={kind:'league',...simulatePair(s,pair,true)};otherStats(s,key,s.competition.results[key])})}if(s.week>=18){ensureCup(s);const n=s.week-18,winners=[];for(const [i,pair]of (s.competition.cup.rounds[n]||[]).entries()){const key='cup:'+s.season+':'+n+':'+i;const r=s.competition.cup.results[key]||(s.competition.cup.results[key]={kind:'cup',...simulatePair(s,pair)});otherStats(s,key,r);winners.push(pair[r.winner])}if(n<2&&!s.competition.cup.rounds[n+1])s.competition.cup.rounds[n+1]=Array.from({length:winners.length/2},(_,i)=>winners.slice(i*2,i*2+2))}}

 // ---- Bổ sung 06/12: mở khóa A+B, Thám Báo theo nhu cầu, AI hỏi mua, truyền nghề, Tĩnh Thất, Lôi Đài ----
 // Các khoản theo hệ số cũ giữ nguyên khi đổi thưởng thắng giải.
 const UL=R.unlock,AO=R.aiOffers,SA=R.sideArena,RN=C.recruitmentNeeds,CAL=D.config.proposed.calendar,ROLE_IDS=Object.keys(roles),winOf=s=>R.income.economyBaseByTier[s.tier];
 function migrateXpCurve(s){const T2=XP_TABLE(C.xp.totalFormula.legacyCoefficients['2']),old=s.xpCurve===2?l=>T2[l]:l=>(l-1)*(l+35),seen=new Set(),fix=f=>{assert(Number.isFinite(f.xp)&&f.xp>=0&&f.xp<=old(60),'XP save không hợp lệ');let l=1;while(l<60&&f.xp>=old(l+1))l++;const part=l<60?(f.xp-old(l))/(old(l+1)-old(l)):0;f.xp=Math.min(xpAt(60),xpAt(l)+(l<60?Math.round(part*(xpAt(l+1)-xpAt(l))):0))},walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);if(typeof o.key==='string'&&typeof o.xp==='number'&&o.growth)fix(o);for(const v of Object.values(o))walk(v)};walk(s)}
 // Match previous choices by pool and ordinal, keeping their original offers and receipts.
 function migrateCards(s){
  if(s.cardSchedule===19||!Array.isArray(s.roster))return;
  const schedule=Object.entries(D.config.proposed.cards.milestones),rng={rngState:s.rngState};
  const seen=new Set();
  function convert(f,player=false){
   if(!f?.choices||!supported(f)||seen.has(f))return;
   seen.add(f);
   const next={};
   for(const c of Object.values(f.choices)){
    const slot=schedule.find(([l,k])=>k===c.kind&&!next[l]);
    assert(slot,'Lượt nâng cũ không hợp lệ');
    next[slot[0]]={...c,level:+slot[0]};
   }
   f.choices=next;
   for(const [l,k] of schedule)if(+l<=level(f)&&!next[l]){
    next[l]=makeChoice(rng,f,+l,k);
    if(!player)aiPickAll(f);
   }
  }
  for(const f of s.roster)convert(f,true);
  for(const c of s.competition?.clubs||[])if(c.id!=='player')for(const f of c.roster||[])convert(f);
  for(const o of s.market||[])convert(o.f);
  s.cardSchedule=19;
 }
 // Save trước Tuyệt Học: trả lại mọi lượt thẻ kỹ năng để chọn lại từ nhánh. Thẻ chỉ số, cấp và XP giữ nguyên.
 function migrateTuyetHoc(s){
  if(s.tuyetHoc===1||!Array.isArray(s.roster))return;
  const rng={rngState:s.rngState},seen=new Set();
  function redo(f,player=false){
   if(!f?.choices||!supported(f)||seen.has(f))return;
   seen.add(f);const list=Object.values(f.choices).filter(c=>CARD_SLOT[c.kind]);
   f.upgrades={};
   for(const c of list){c.selected=null;delete c.rerolled;delete c.rerollCost;c.options=makeChoice(rng,f,c.level,c.kind).options}
   if(!player)aiPickAll(f,rng);
  }
  for(const f of s.roster)redo(f,true);
  for(const c of s.competition?.clubs||[])if(c.id!=='player')for(const f of c.roster||[])redo(f);
  for(const o of [...(s.market||[]),...(s.summary?.candidates||[])])redo(o.f);
  s.tuyetHoc=1;
 }
 // A saved round can outlive a retired plan or a change of lineup.
 function normalizeRoundOrders(pending){
  if(!pending)return;
  if(Array.isArray(pending.teamTactics))for(const order of pending.teamTactics){
   if(order?.preset==='hunt_healer'||order?.preset==='hunt_captain')order.preset=C.battleTactics.defaultPlan;
  }
  // Only adapt the round copy. Keep the player's preferred ward for future rounds.
  if(Array.isArray(pending.teams))for(const team of pending.teams){
   if(!Array.isArray(team))continue;
   for(const fighter of team){
    const order=fighter?.tactics;
    if(typeof order?.guardId==='string'&&!team.some(ally=>ally?.fighterId===order.guardId))delete order.guardId;
   }
  }
 }
 // Đổi cấu trúc save: tăng VERSION và thêm một bước vào cuối SCHEMA_STEPS. Bước thứ n chuyển save từ schemaVersion n lên n+1.
 // Không sửa bước đã phát hành. Đổi số cân bằng thì không cần bước nào: chỉ số luôn tính lại từ dữ liệu hiện hành.
 const SCHEMA_STEPS=[
  // 1→2: các bước chuyển cũ dùng cờ riêng (đường XP, lịch thẻ, Tuyệt Học); mỗi bước tự bỏ qua khi save đã chuyển.
  s=>{if(s.xpCurve!==3){assert(s.xpCurve===undefined||s.xpCurve===1||s.xpCurve===2,'Phiên bản đường XP chưa được hỗ trợ');migrateXpCurve(s);s.xpCurve=3}migrateCards(s);migrateTuyetHoc(s)},
  // 2→3: trạng thái Quân Sư theo phủ (FTUE v3). Save đã qua trận giải đầu hoặc đã tắt hướng dẫn thì không tự bật lại.
  s=>{s.coach??=newCoach(!!s.onboarding?.enabled&&s.season===1&&!s.progress?.firstMatch&&!(s.history||[]).length)},
  // 3→4: nhiệm vụ chính. Phủ lập theo luật mới mà chưa đánh trận giải đầu thì có chuỗi; phủ đã qua trận đầu thì không.
  s=>{s.quest??=s.onboarding?.starter&&s.season===1&&!s.progress?.firstMatch&&!(s.history||[]).length?newQuest():null},
  // 4→5: sổ phân xử của Phủ chủ. Quân cũ có sổ kỷ niệm trống.
  s=>{s.phanXu??=PX.moi(s)},
  // 5→6: Lôi Đài thành bảng đấu ba vòng. Trận kiểu cũ đang dở thành trận tứ kết, giữ nguyên đối thủ và ván đang chờ.
  s=>{
   const a=s.side,foe=s.series?.opponentClubId;if(!a||a.receipt||!foe)return;
   const pairs=seedPairs(s),cu=pairs.find(p=>p.includes('player')).find(id=>id!=='player');
   Object.assign(a,{out:[],reward:0,cup:{rounds:[pairs.map(p=>p.map(id=>id===cu?foe:id===foe?cu:id))],winners:[]}})
  },
  // 6→7: Chợ Gò tuần 14. Save cũ chưa ghé phiên nào.
  s=>{s.vd.cho??=VD.choMoi(s)},
  // 7→8: Đại Hội Chiêu Hiền tùy chọn tuần 14.
  s=>{s.chieuHien??=null},
  // 8→9: Chuyến cũ chưa chọn giao chiến. Giữ nguyên kết quả đã lĩnh.
  s=>{for(const t of s.vd?.trips||[])t.battle=null},
  // 9→10: đề nghị cũ chưa trừ bạc, vẫn thanh toán khi nhận quân.
  s=>{if(s.aiMarket)s.aiMarket.counters=[]},
  // 10→11: giữ nguyên giá của đề nghị đã phát hành, không tự tăng giá khi nạp save.
  s=>{for(const o of s.aiMarket?.offers||[])o.legacyOffer=true},
  // 11→12: tính các tuần đã qua trong mùa, không gieo người khi tải save.
  // Tổng kết đã tạo theo luật cũ giữ nguyên danh sách, mùa sau bắt đầu từ 0.
  s=>{s.youth={elapsed:s.phase==='season'?Math.min(s.week-1,YOUTH.weeks[s.facilities.ldt-1]-1):0,offer:null}},
  // 12→13: thêm tin đăng và quân đã bán lên hạng trên, giữ các lời mời cũ.
  s=>{if(s.aiMarket){s.aiMarket.listings??=[];s.aiMarket.upper??={}}},
  // 13→14: tính lại từ ngày ký cũ. Chỉ hủy giao dịch bán bị khóa lại.
  s=>{
   const held=new Set(),m=s.aiMarket;
   for(const f of [...s.roster,...(s.summary?.candidates||[]).map(c=>c.f)]){
    if(!f?.saleHold)continue;
    f.saleHold=f.academyOrigin?YOUTH.saleHoldWeeks:C.seasonFighterReward.resale.saleHoldWeeks;
    if(saleWait(s,f))held.add(f.id);
   }
   if(!held.size||!m)return;
   m.offers=m.offers.filter(o=>!held.has(o.fighterId));
   m.listings=(m.listings||[]).filter(l=>!held.has(l.fid));
   if(m.bids)m.bids=m.bids.filter(b=>b.type!=='league-sale'||!held.has(b.fid));
  },
  // 14→15: lịch sử cũ chỉ có lương cả đội, không suy ngược từ lương hiện tại.
  s=>{
   s.paidRefreshes=(s.ledger?.entries||[]).filter(e=>e.value<0&&e.label==='Làm mới Chợ').length;
   for(const f of s.roster){
    const cost=f.acquisition??={paid:0,partial:true};
    cost.wages=0;
    if(ownedWeeks(s,f)>0||s.phase==='off')cost.partial=true;
   }
  }
 ];
 function upgradeSchema(s){let v=s.schemaVersion??1;assert(Number.isInteger(v)&&v>=1,'Phiên bản save không hợp lệ');assert(v<=VERSION,'Save này từ bản game mới hơn; hãy mở bằng bản mới nhất');for(;v<VERSION;v++){SCHEMA_STEPS[v-1](s);s.schemaVersion=v+1}}
 // Mã quân và thiên phú đã phát hành không được xóa hay đổi tên. Buộc phải đổi thì ghi mã cũ → mã mới ở đây; save cũ tự đổi khi nạp.
 const ID_ALIAS={unit:{},talent:{}};
 function renameIds(s){if(!Object.keys(ID_ALIAS.unit).length&&!Object.keys(ID_ALIAS.talent).length)return;const seen=new Set(),walk=o=>{if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);if(typeof o.key==='string'&&o.growth&&typeof o.xp==='number'){o.key=ID_ALIAS.unit[o.key]||o.key;for(const k of ['talent','talent2'])if(ID_ALIAS.talent[o[k]])o[k]=ID_ALIAS.talent[o[k]]}for(const v of Object.values(o))walk(v)};walk(s)}
 function ensure(s){if(!s||typeof s!=='object')return s;renameIds(s);VD.init(s);
 // Save bản thử cũ dừng ở tổng kết Trấn. Giữ nguyên rương và quyết định nhân sự.
 if(s.phase==='off'&&s.summary?.demoEnd&&s.summary.nextTier===1)s.summary.demoEnd=false;
 for(const c of s.competition?.clubs||[])if(c.id!=='player')c.formRotation=aiTier(s).formRotation;
 // Only update the roster and guests. A fight already prepared keeps its snapshot.
 for(const f of s.roster||[])if(f){
  if(isKhe(f))initKheStats(f)
  retireAchievementTalent(f)
 }
 for(const g of s.vd?.guests||[])if(g.f&&isKhe(g.f))initKheStats(g.f);
 upgradeSchema(s);s.rulesVersion=D.version;s.progress??={bestTier:s.tier,firstMatch:s.season>1||s.week>1||(s.history||[]).length>0};if(!('scout' in s))s.scout=null;if(!('scoutOrder' in s))s.scoutOrder=null;s.aiMarket??={season:s.season,clubs:{},offers:[],listings:[],upper:{}};syncAcademy(s);if(!('side' in s))s.side=null;s.teaching??={};s.transferReceipts??=[];s.aiMarket.offers=s.aiMarket.offers.filter(o=>o.season===s.season&&o.expiresWeek>=s.week);for(const f of s.roster||[])restoreService(s,f);s.formation??={};s.tactics??={plan:C.battleTactics.defaultPlan,personal:{}};if(!C.battleTactics.teamPlans.includes(s.tactics.plan))s.tactics.plan=C.battleTactics.defaultPlan;normalizeRoundOrders(s.series?.pending);s.onboarding??=doneOnboarding();if(s.edicts&&!s.edicts.removed)initEdicts(s);
 s.scoutAlert??={enabled:false,min:5,role:''};
 if(s.market)for(const offer of s.market)if(offer.free)offer.free=false;
 // Lượt thẻ lưu từ bản cũ giữ cả tên và mô tả. Không bốc lại hay đổi thứ tự.
 for(const f of s.roster||[])if(f?.choices){
  for(const choice of Object.values(f.choices)){
   const slot=CARD_SLOT[choice?.kind];if(!slot)continue;
   for(const o of choice.options||[]){
    const card=cardOf(f,o.id);
    if(card?.slot===slot){
     o.name=card.name;
     o.description=cardText(f,card)
    }
   }
  }
 }
 if(Array.isArray(s.roster))for(const f of s.roster)if(f&&TRAIT_KEYS.some(k=>!Number.isInteger(f[k])))rollTraits(f);
 if(s.roster&&s.league&&s.facilities&&(!s.objectives||s.objectives.season!==s.season||!s.ledger)){
  beginManagement(s);
  if(s.phase==='season'&&!s.aiMarket.offers.length&&s.competition){
   const rng=s.rngState;generateOffers(s);s.rngState=rng;
  }
 }
 return s}
 const bestTier=s=>Math.min(s.progress?.bestTier??s.tier,s.tier);
 function facilityCap(s,k){return D.config.inherited.facilities.levels}
 const tradingOpen=s=>!UL.tradingAfterFirstMatch||!!s.progress?.firstMatch,aiOffersOpen=s=>s.phase==='season'&&s.season>=UL.aiOffers.seasonAtLeast,tinhThatOpen=s=>!!s.facilities.tt;
 function unlocks(s){return{trading:tradingOpen(s),aiOffers:aiOffersOpen(s),tinhThat:tinhThatOpen(s),caps:Object.fromEntries(buildings.map(k=>[k,facilityCap(s,k)]))}}
 // Thám Báo theo nhu cầu: lưu yêu cầu không đổi chợ; chỉ suất thường được nhắm khi chợ làm mới.
 function cleanRequest(q){if(q===null)return null;assert(q&&typeof q==='object','Yêu cầu không hợp lệ');const num=v=>v===null||v===undefined||v===''?null:Number(v),o={role:q.role||null,maxPrice:num(q.maxPrice),maxWage:num(q.maxWage),minAge:num(q.minAge),maxAge:num(q.maxAge)};assert(o.role===null||ROLE_IDS.includes(o.role),'Vai không hợp lệ');for(const k of ['maxPrice','maxWage'])assert(o[k]===null||Number.isFinite(o[k])&&o[k]>=0,'Trần giá/lương phải từ 0');for(const k of ['minAge','maxAge'])assert(o[k]===null||Number.isInteger(o[k])&&o[k]>=RN.minAge&&o[k]<=RN.maxAge,'Tuổi phải trong '+RN.minAge+'–'+RN.maxAge);assert(o.minAge===null||o.maxAge===null||o.minAge<=o.maxAge,'Tuổi từ phải nhỏ hơn tuổi đến');return o}
 function scoutMatch(s,offer,q=s.scout){if(!q||!offer?.f)return false;const f=offer.f;if(q.role&&role(f)!==q.role)return false;if(q.minAge!==null&&f.age<q.minAge||q.maxAge!==null&&f.age>q.maxAge)return false;if(q.maxPrice!==null||q.maxWage!==null){const p=quote(s,offer);if(q.maxPrice!==null&&p.purchaseCost>q.maxPrice||q.maxWage!==null&&p.wage>q.maxWage)return false}return true}
 function scoutResults(s){if(!s.scout)return[];return s.market.filter(o=>scoutMatch(s,o)).slice(0,RN.resultLimitByLevel[s.facilities.tb||1])}
 function marketKey(s,wanted){if(!wanted)return pick(s,Object.keys(U));const keys=Object.keys(U).filter(k=>U[k].roleId===wanted);return keys.length?pick(s,keys):pick(s,Object.keys(U))}
 // AI hỏi mua: roster thật đã lưu của từng phủ, vai thiếu, quỹ4W và trần lương0,2W mỗi mùa.
 const prefsOf=club=>(RN.rolePreferences[club.personality]||[]).map(r=>AO.personalityRoleMap[r]||r).filter((r,i,a)=>ROLE_IDS.includes(r)&&a.indexOf(r)===i);
 function aiNeeds(s,club){const count=Object.fromEntries(ROLE_IDS.map(r=>[r,0]));for(const f of club.roster)if(count[role(f)]!==undefined)count[role(f)]++;const style=styleOf(club),core=(style?.core||[]).map(i=>U[style.keys[i]].roleId);
 const shortage=r=>core.filter(x=>x===r).length>club.roster.filter(f=>role(f)===r&&f.age<C.retirement.minAge-1&&!f.retirement).length;
 const need=ROLE_IDS.filter(r=>r!=='siege'&&(count[r]<1||shortage(r))),pref=prefsOf(club);return need.sort((a,b)=>shortage(b)-shortage(a)||(pref.includes(b)-pref.includes(a))||ROLE_IDS.indexOf(a)-ROLE_IDS.indexOf(b))}
 // Quỹ phủ máy = vốn đầu mùa + thưởng mỗi cuộc giải đã thắng (chủ máy giao 23/12/2026), trừ tiền đã tiêu và tiền đang giữ cho đề nghị.
 const leagueWins=(s,id)=>Object.values(s.competition.results).filter(r=>r.kind==='league'&&r.winner!==null&&r.teams[r.winner]===id).length;
 // Hai phủ hạng liền trên dành mỗi phủ một chỗ tuyển cho mùa này.
 function upperBuyers(s){
  if(s.tier<=1)return [];
  const clubs=s.competition.clubs.filter(c=>c.id!=='player');
  return [0,1].map(i=>{
   const source=clubs[(s.season-1+i)%clubs.length];
   return {id:'upper:'+source.id,localId:source.id,name:source.name,upperTier:s.tier-1,
    personality:source.personality,roster:s.aiMarket.upper?.[source.id]||[]};
  });
 }
 // Hai phủ khách chỉ dự chuyển nhượng Quốc tuyển, không thêm trận vào lịch giải.
 function guestBuyers(s){
  if(s.tier!==1)return upperBuyers(s);
  return AO.scouting.elite.names.map((name,i)=>({
   id:'elite:'+i,localId:'elite:'+i,name,elite:true,roster:s.aiMarket.elite?.['elite:'+i]||[]
  }));
 }
 const buyerTier=(s,club)=>club.upperTier||s.tier;
 const wageLimit=(s,club)=>RN.aiWageLimitWinFraction*R.income.economyBaseByTier[buyerTier(s,club)];
 const canPayWage=(s,club,f)=>wage(s,f,s.season,buyerTier(s,club))<=wageLimit(s,club);
 function bringRecruits(s,upper){
  for(const club of s.competition.clubs){
   const recruit=upper?.[club.id]?.[0];
   if(!recruit||club.id==='player')continue;
   const reserve=club.roster.filter(g=>!g.captain).reverse();
   const out=reserve.find(g=>role(g)===role(recruit))||reserve[0];
   if(!out)continue;
   recruit.age++;recruit.seasonApps=0;recruit.form=0;
   recruit.injury=Math.max(0,(recruit.injury||0)-1);
   club.roster[club.roster.indexOf(out)]=recruit;
   if(club.academy)club.academy=club.academy.filter(id=>id!==out.id);
  }
 }
 function clubFund(s,id){
  const tier=id.startsWith('upper:')?s.tier-1:s.tier;
  const wins=s.tier===1&&id.startsWith('elite:')?AO.scouting.elite.budgetWins:RN.aiBudgetWinMultiples[tier];
  const st=s.aiMarket.clubs[id]??{budget:wins*R.income.economyBaseByTier[tier],spent:0,purchases:0};
  const asked=s.aiMarket.offers.filter(o=>o.clubId===id).reduce((v,o)=>v+aiGross(s,o),0)
   +(s.aiMarket.bids||[]).filter(b=>b.type==='league-sale'&&b.clubId===id).reduce((v,b)=>v+b.price,0);
  // Chỉ giữ phần cần bù. Chưa cộng tiền bán vào quỹ khi chưa đổi quân.
  const club=asked&&s.competition.clubs.find(c=>c.id===id&&c.id!=='player');
  const reserved=Math.max(0,asked-(club?aiRoom(s,club)?.credit||0:0));
  return {...st,reserved,free:st.budget+(st.saleIncome||0)+leagueWins(s,id)*winOf(s)-st.spent-reserved};
 }
 const aiRosterCap=s=>RN.aiRosterCap[teamSize(s)];
 function weakestForSale(s,club){
  const protectedIds=new Set([...(s.aiMarket.bids||[]),...(s.aiMarket.counters||[])].map(b=>b.fid));
  return club.roster.filter(g=>!g.captain&&!g.travelId&&!protectedIds.has(g.id))
   .sort((a,b)=>aiWorth(a)-aiWorth(b)||value(s,a)-value(s,b))[0];
 }
 // Chỉ lập phương án. Không bán trước khi cả hai bên chốt và đủ bạc bù chênh lệch.
 function aiRoom(s,club){
  if(club.upperTier||club.elite)return club.roster.length?null:{out:null,credit:0};
  const cap=aiRosterCap(s);
  if(club.roster.length<cap)return {out:null,credit:0};
  const out=weakestForSale(s,club);
  return out&&club.roster.length===cap?{out,credit:value(s,out)}:null;
 }
 const improves=(room,f)=>!!room&&(!room.out||aiWorth(f)>aiWorth(room.out));
 function sellToMarket(s,club,out){
  const price=value(s,out),i=club.roster.indexOf(out);
  assert(i>=0&&!out.captain,'Quân thay không còn hợp lệ');
  const c=s.aiMarket.clubs[club.id]??={budget:RN.aiBudgetWinMultiples[s.tier]*winOf(s),spent:0,purchases:0};
  club.roster.splice(i,1);
  if(club.academy)club.academy=club.academy.filter(id=>id!==out.id);
  c.saleIncome=(c.saleIncome||0)+price;
  (s.aiMarket.shopSales??=[]).push({week:s.week,clubId:club.id,fid:out.id,price});
 }
 // Giữ chỗ cho giao dịch với người chơi khi chỉ còn một ô hoặc cần bán bù giá.
 const pendingPlayerDeal=(s,club)=>club.roster.length>=aiRosterCap(s)-1&&
  (s.aiMarket.offers.some(o=>o.clubId===club.id)||(s.aiMarket.bids||[]).some(b=>b.type==='league-sale'&&b.clubId===club.id));
 // Cuối tuần, tối đa một vụ trong giải. Sổ giao dịch đặt lại cùng aiMarket đầu mùa.
 function aiTrade(s,busy){
  const market=s.aiMarket,history=market.transfers||[],size=teamSize(s),M=RN.aiMarketBuy;
  if(history.some(t=>t.week===s.week))return;
  for(const b of [...(market.bids||[]),...(market.counters||[])])busy.add(b.clubId);
  const clubs=s.competition.clubs.filter(c=>c.id!=='player'&&!busy.has(c.id));
  const ready=f=>supported(f)&&!f.travelId&&!f.injury;
  const sides=clubs.map(club=>({club,line:aiLine({...club,formRotation:null},size),fit:club.roster.filter(ready),fund:clubFund(s,club.id)}));
  const pool=[];
  for(const seller of sides){
   const {club,line,fit}=seller;
   if(pendingPlayerDeal(s,club)||fit.length<=size+2||history.filter(t=>t.from===club.id).length>=2)continue;
   const rotating=aiLine(club,size,s);
   for(const f of fit){
    if(f.captain||f.retirement||line.includes(f)||rotating.includes(f)||history.some(t=>t.fid===f.id))continue;
    if(!fit.some(g=>g!==f&&role(g)===role(f))||level(f)>aiLevelCap(s)||wage(s,f)>RN.aiWageLimitWinFraction*winOf(s))continue;
    const price=value(s,f);
    if(price>0)pool.push({seller,f,price});
   }
  }
  const deals=[];
  for(const buyer of sides){
   const {club,line,fund}=buyer;
   if(history.filter(t=>t.to===club.id).length>=2)continue;
   const room=aiRoom(s,club);if(!room||pendingPlayerDeal(s,club))continue;
   const needs=aiNeeds(s,club);
   for(const {seller,f,price} of pool){
    if(club===seller.club||!improves(room,f)||price>fund.free+room.credit)continue;
    const r=role(f),same=line.filter(g=>role(g)===r&&!g.captain).sort((a,b)=>aiWorth(a)-aiWorth(b)),starter=same[0];
    const gain=aiWorth(f)-(starter?aiWorth(starter):0);
    const missing=needs.includes(r)&&!buyer.fit.some(g=>role(g)===r);
    const upgrade=room.out||starter&&gain>0;
    const successor=f.age<=M.raiseMaxAge&&club.roster.some(g=>role(g)===r&&(g.retirement||g.age>=C.retirement.minAge-1)&&level(g)-level(f)<=M.raiseMaxLevelGap&&avgRank(f)>=avgRank(g));
    if(!missing&&!upgrade&&!successor)continue;
    deals.push({buyer,seller,f,price,priority:missing?0:upgrade?(needs.includes(r)||styleOf(club)?.keys.includes(f.key)?1:2):3,gain:room.out?aiWorth(f)-aiWorth(room.out):gain,out:room.out});
   }
  }
  const deal=deals.sort((a,b)=>a.priority-b.priority||b.gain-a.gain||a.price-b.price)[0];
  if(!deal)return;
  const {buyer,seller,f,price,priority}=deal,from=seller.club,to=buyer.club;
  const account=side=>market.clubs[side.club.id]??={budget:side.fund.budget,spent:0,purchases:0};
  if(deal.out)sellToMarket(s,to,deal.out);
  account(buyer).spent+=price;
  const vendor=account(seller);vendor.saleIncome=(vendor.saleIncome||0)+price;
  from.roster.splice(from.roster.indexOf(f),1);
  if(from.academy)from.academy=from.academy.filter(id=>id!==f.id);
  f.aiBought=true;to.roster.push(f);
  const reason=['bổ sung vị trí thiếu','tăng sức đội hình','tìm người kế cận'][priority];
  const news=to.name+' mua '+U[f.key].displayName+' '+f.name+' từ '+from.name+' · '+price+' bạc · '+reason;
  (market.transfers??=[]).push({week:s.week,from:from.id,to:to.id,fid:f.id,price,news});
  market.news.push(news);
 }
 function aiShop(s){
  const M=RN.aiMarketBuy,busy=new Set();
  s.aiMarket.news=[];
  // Save cũ vượt trần: quyết toán phần dư đúng một lần khi chốt tuần.
  for(const club of s.competition.clubs.filter(c=>c.id!=='player')){
   while(club.roster.length>aiRosterCap(s)){
    const out=weakestForSale(s,club);if(!out)break;
    sellToMarket(s,club,out);
   }
  }
  if(!tradingOpen(s)||s.week>=20)return;
  for(const club of aiShuffle({rngState:(s.rngState^0x3c6ef372)>>>0||1},s.competition.clubs.filter(c=>c.id!=='player'))){
   if(s.aiMarket.news.length>=M.perWeek)break;
   const fund=clubFund(s,club.id);
   const room=aiRoom(s,club);
   if(!room||pendingPlayerDeal(s,club)||(fund.marketBuys||0)>=M.perClubSeason)continue;
   const line=aiLine({...club,formRotation:null},teamSize(s)),weakest=a=>a.sort((x,y)=>aiWorth(x)-aiWorth(y)||value(s,x)-value(s,y))[0];
   const needs=aiNeeds(s,club),preferred=styleOf(club)?.keys||[];
   const fitScore=f=>Number(needs.includes(role(f)))*2+Number(preferred.includes(f.key));
   const deals=s.market.flatMap(offer=>{
    if(offer.hold)return [];
    const f=offer.f,price=supported(f)?value(s,f):0;
    if(!price||price>fund.free+room.credit||!improves(room,f)||level(f)>aiLevelCap(s)||wage(s,f)>RN.aiWageLimitWinFraction*winOf(s))return [];
    if(room.out)return [{offer,price,gain:aiWorth(f)-aiWorth(room.out)}];
    const same=club.roster.filter(g=>role(g)===role(f)&&!g.captain),starter=weakest(same.filter(g=>line.includes(g)));
    if(!starter)return [];
    const gain=aiWorth(f)-aiWorth(starter);
    if(gain>0)return [{offer,price,gain}];
    const spare=weakest(same.filter(g=>!line.includes(g)&&!g.aiBought)),grow=avgRank(f)-avgRank(starter);
    return spare&&f.age<=M.raiseMaxAge&&level(starter)-level(f)<=M.raiseMaxLevelGap&&grow>=M.raiseMinRank&&avgRank(f)>avgRank(spare)?[{offer,price,raise:true,gain:grow}]:[];
   }).filter(d=>{
    // Giữ một phần quỹ nếu chỉ nâng nhẹ ở vị trí ngoài sở trường.
    return room.out||d.raise||fitScore(d.offer.f)||d.gain>=aiWorth(d.offer.f)*.1||d.price<=fund.free*.75;
   }).sort((a,b)=>!!a.raise-!!b.raise||fitScore(b.offer.f)-fitScore(a.offer.f)||b.gain-a.gain||a.price-b.price);
   if(!deals.length)continue;
   const {offer,price,raise}=deals[0],f=offer.f,out=room.out;
   if(out)sellToMarket(s,club,out);
   f.aiBought=true;club.roster.push(f);
   s.market=s.market.filter(o=>o!==offer);
   const c=s.aiMarket.clubs[club.id]??={budget:fund.budget,spent:0,purchases:0};
   busy.add(club.id);c.spent+=price;c.marketBuys=(c.marketBuys||0)+1;
   s.aiMarket.news.push(club.name+' mua '+U[f.key].displayName+' '+f.name+' cấp '+level(f)+(raise?' về nuôi':'')+' · '+price+' bạc'+(out?', bán '+out.name+' · '+room.credit+' bạc':''));
  }
  aiTrade(s,busy);
 }
 function aiBoard(s){if(!aiOffersOpen(s)||s.phase!=='season')return[];return s.competition.clubs.filter(c=>c.id!=='player').map(c=>({clubId:c.id,name:c.name,needs:aiNeeds(s,c),fund:clubFund(s,c.id),wageCap:Math.floor(RN.aiWageLimitWinFraction*winOf(s))})).filter(r=>r.needs.length&&r.fund.purchases<RN.aiMaxPurchasesPerSeason).slice(0,RN.aiBoardLimit)}
 const talentRank=f=>Math.max(D.talents[f.talent]?.rank||0,D.talents[f.talent2]?.rank||0);
 function bidCap(f){
  const rank=talentRank(f),stars=potential(f);
  return AO.caps[rank>=4?4:rank===3?3:stars>=4?2:stars===3?1:0];
 }
 // So với người thay thế mua được ngay, giữ cả chất lượng dài hạn và trần lương.
 function comparablePrice(s,f){
  let best=Infinity;
  for(const {f:g,hold} of s.market){
   if(hold)continue;
   if(!supported(g)||g.injury||g.retirement||role(g)!==role(f)||g.age>f.age+AO.peerAgeGap||
      aiWorth(g)<aiWorth(f)||potential(g)<potential(f)||talentRank(g)<talentRank(f)||
      level(g)>aiLevelCap(s)||wage(s,g)>RN.aiWageLimitWinFraction*winOf(s))continue;
   const price=value(s,g);if(price>0)best=Math.min(best,price);
  }
  return best;
 }
 function listingInfo(s,f){
  const base=value(s,f),min=Math.max(1,Math.round(base*.7)),report=scouting(s,f),max=Math.round(base*(s.tier===1&&report.elite?AO.scouting.elite.cap:offerCap(s,f,report))/100);
  const wait=f.acquisition?.paid>0?AO.minPaidWeeks-ownedWeeks(s,f):0;
  const start=s.week+Math.max(1,wait),until=Math.min(20,start+2);
  const reason=!aiOffersOpen(s)||!tradingOpen(s)?'Mua bán mở sau trận đầu tiên':
   s.series&&!s.series.settled?'Hoàn tất cuộc đấu trước':
   s.roster.length<=teamSize(s)?'Cần giữ đủ quân':
   f.travelId?'Đang đi Vân Du':saleWait(s,f)?saleWaitText(s,f):
   !base||!supported(f)||start>20?'Đã hết hạn mùa này':
   s.aiMarket.bids?.some(b=>b.fid===f.id)?'Đang chờ phản hồi':'';
  return {min,max,start,until,reason,listing:s.aiMarket.listings?.find(l=>l.fid===f.id)};
 }
 function listSale(s,a){
  const f=s.roster.find(r=>r.id===a.fid);
  assert(f,'Người không còn');
  const {min,max,start,until,reason,listing}=listingInfo(s,f);
  if(a.type==='sale-unlist')assert(listing,'Tin đăng đã hết hạn');
  else{
   assert(!reason,reason);
   assert(Number.isSafeInteger(a.price)&&a.price>=min&&a.price<=max,'Giá đề nghị không hợp lệ');
  }
  const posts=(s.aiMarket.listings||[]).filter(l=>l.fid!==a.fid);
  if(a.type==='sale-list')posts.push({fid:f.id,price:a.price,start,until});
  s.aiMarket.listings=posts;
 }
 function cleanListings(s){
  const m=s.aiMarket;
  if(!m.listings)return;
  m.listings=m.listings.filter(l=>s.phase==='season'&&s.roster.length>teamSize(s)&&l.until>=s.week&&
    s.roster.some(f=>f.id===l.fid&&!f.travelId&&!saleWait(s,f)));
 }
 // Chỉ dùng thành tích mùa hiện tại, tránh cộng lại danh hiệu suốt sự nghiệp.
 function scouting(s,f){
  const rules=AO.scouting,e=rules.elite,stars=potential(f);
  const row=s.competition.individual?.[f.id],year=f.clubCareer?.[s.season];
  const rating=row?.games>=4?row.points/row.games:0,mvp=year?.mvp||0;
  const form=Math.min(rules.formCap,(rating>=65?20:rating>=55?14:rating>=45?7:0)+Math.min(3,mvp)*5);
  const h=f.scoutHistory||[];
  let penalty=0;
  if(f.age<=23&&h.length>=rules.window){
   if(h.filter(x=>x.played).length<rules.minApps)penalty+=rules.lowApps;
   if(level(f)<60&&level(f)<=h[0].level)penalty+=rules.stalled;
  }
  const youth=penalty?0:f.age<=23&&stars>=3?10+5*(stars-3):f.age<=RN.aiMarketBuy.raiseMaxAge&&stars>=3?5*(stars-2):0;
  const elite=!penalty&&!f.injury&&!f.retirement&&((row?.games>=e.minGames&&rating>=e.minRating)||mvp>=e.minMvp);
  const listing=s.aiMarket.listings?.find(l=>l.fid===f.id&&l.start<=s.week&&s.week<=l.until);
  return {youth,form,listing,penalty,elite};
 }
 function offerCap(s,f,report,club){
  if(club?.elite)return AO.scouting.elite.cap;
  // Không để trần sao thấp xóa hết phần thưởng thi đấu và đúng vai.
  return Math.min(AO.caps.at(-1),bidCap(f)+Math.floor(report.form/2));
 }
 function buyerInterest(s,club,f,report=scouting(s,f)){
  const {youth,form,listing,penalty,elite}=report,fit=prefsOf(club).includes(role(f));
  if(club.elite){
   if(!elite)return null;
   return {priority:0,rate:100+form+youth+AO.scouting.elite.bonus};
  }
  if(club.upperTier){
   if(penalty||f.injury||f.retirement||(!youth&&form<10)||level(f)>AI_TIERS[club.upperTier].levelCap)return null;
   if(!fit&&!listing&&youth<10&&form<10)return null;
   return {priority:0,rate:100+youth+form+(fit?10:5)};
  }
  const same=club.roster.filter(a=>role(a)===role(f)),need=demand(s,club,f);
  if(penalty&&!need)return null;
  const stronger=same.some(a=>!a.captain&&aiWorth(a)<aiWorth(f));
  const young=f.age<=RN.aiMarketBuy.raiseMaxAge&&same.some(a=>a.retirement||a.age>=C.retirement.minAge-1);
  const priority=penalty?3:need||form>=10||youth>=10?0:stronger||form||youth?1:young||listing?2:3;
  const normal=Math.round(100*(need||(stronger?1:young?.95:.9)));
  const rate=Math.max(normal,listing&&fit?105:0,form||youth?100:0)+youth+form+(need?AO.scouting.need:0)-penalty;
  return {priority,rate};
 }
 function raiseOffers(s,offers,clubs){
  for(const fid of new Set(offers.map(o=>o.fighterId))){
   const group=offers.filter(o=>o.fighterId===fid),f=s.roster.find(g=>g.id===fid);
   if(!f||group.length<2||group[0].week+1!==s.week)continue;
   const base=value(s,f),peer=comparablePrice(s,f);
   if(!base)continue;
   // Mỗi phủ chỉ theo giá một lần. Nếu hòa, phủ gửi trước đang dẫn.
   let leader=group.reduce((a,b)=>aiGross(s,a)>=aiGross(s,b)?a:b);
   const challengers=group.filter(o=>o!==leader&&!o.raisedBy&&!o.legacyOffer).sort((a,b)=>a.multiplier-b.multiplier);
   for(const [index,o] of challengers.entries()){
    const club=clubs.find(c=>c.id===o.clubId);
    if(!club)continue;
    const room=aiRoom(s,club),fund=clubFund(s,club.id),interest=buyerInterest(s,club,f);
    if(!interest||!improves(room,f)||interest.priority===3||fund.purchases>=RN.aiMaxPurchasesPerSeason||
       !canPayWage(s,club,f))continue;
    const old=aiGross(s,o),top=aiGross(s,leader),available=fund.free+fund.reserved+room.credit;
    const start=Math.round(o.multiplier*100),limit=Math.min(offerCap(s,f,scouting(s,f),club),start+AO.maxRaise,interest.rate+AO.maxRaise);
    // Còn đối thủ phía sau thì chỉ vượt giá dẫn đầu một bước.
    const target=index+1<challengers.length?Math.min(limit,Math.round(leader.multiplier*100)+AO.minRaise):limit;
    for(let rate=target;rate>=start+AO.minRaise;rate--){
     const price=Math.round(base*rate/100);
     if(price<=top||price<=old)break;
     if(price>peer||price>available)continue;
     o.multiplier=rate/100;o.price=price;o.raisedBy=rate-start;leader=o;break;
    }
   }
  }
 }
 function generateOffers(s){
  if(s.phase!=='season')return;
  const market=s.aiMarket;
  // Save cũ có thể còn lời tự phát. Tính từ tuần gửi, kể cả khi đã từ chối hoặc bán.
  if(market.lastAutoOfferWeek==null){
   const last=Math.max(0,...market.offers.filter(o=>o.season===s.season&&!o.listed).map(o=>o.week));
   if(last)market.lastAutoOfferWeek=last;
  }
  const offers=market.offers=market.offers.filter(o=>o.season===s.season&&o.expiresWeek>=s.week);
  if(!aiOffersOpen(s)||s.roster.length<=teamSize(s))return;
  const clubs=s.competition.clubs.filter(c=>c.id!=='player');
  cleanListings(s);
  for(let i=clubs.length-1;i>0;i--){const j=Math.floor(rand(s)*(i+1));[clubs[i],clubs[j]]=[clubs[j],clubs[i]]}
  // Không đổi chuỗi gieo đội trong hạng khi thêm phủ hạng trên.
  clubs.push(...guestBuyers(s));
  // Thực lực và quỹ mua có thể thay đổi khi đấu sĩ lên cấp hoặc phủ mua thêm người.
  for(let i=offers.length-1;i>=0;i--){
   const o=offers[i],club=clubs.find(c=>c.id===o.clubId),f=s.roster.find(g=>g.id===o.fighterId);
   const room=club&&aiRoom(s,club),fund=club&&clubFund(s,club.id);
   if(!club||!f||saleWait(s,f)||!improves(room,f)||!canPayWage(s,club,f)||fund.free<0||
      fund.purchases>=RN.aiMaxPurchasesPerSeason)offers.splice(i,1);
  }
  raiseOffers(s,offers,clubs);
  const pool=s.roster.filter(f=>!f.travelId&&!saleWait(s,f)&&supported(f)&&!market.bids?.some(b=>b.fid===f.id)
   &&(!(f.acquisition?.paid>0)||ownedWeeks(s,f)>=AO.minPaidWeeks)&&!offers.some(o=>o.fighterId===f.id))
   .map(f=>({f,base:value(s,f),peer:comparablePrice(s,f),report:scouting(s,f)}));
  const candidates=[];
  for(const club of clubs){
   if(offers.some(o=>o.clubId===club.id))continue;
   const fund=clubFund(s,club.id),room=aiRoom(s,club);
   if(!room||fund.purchases>=RN.aiMaxPurchasesPerSeason)continue;
   for(const {f,base,peer,report} of pool){
    const {youth,form,listing,penalty}=report,interest=buyerInterest(s,club,f,report);
    if(!interest||!canPayWage(s,club,f))continue;
    const {priority,rate}=interest;
    const multiplier=Math.min(rate,offerCap(s,f,report,club))/100,price=Math.round(base*multiplier);
    if(price<=0||price>peer||price<(listing?.price||0)||!improves(room,f)||price>fund.free+room.credit)continue;
    const recent=s.week-(market.declined?.[f.id]??-10)<=3;
    const score=priority*10-youth-form+penalty-(listing?60:0)-(club.elite?AO.scouting.elite.bonus:0);
    candidates.push({club,f,priority,multiplier,price,recent,score,listed:!!listing});
   }
  }
  candidates.sort((a,b)=>a.recent-b.recent||a.score-b.score||b.price-a.price);
  const sent=new Set(offers.filter(o=>o.week===s.week).map(o=>o.fighterId));
  function send({club,f,multiplier,price,listed}){
   sent.add(f.id);market.offeredWeek=s.week;
   if(!listed)market.lastAutoOfferWeek=s.week;
   offers.push({id:'ai:'+s.season+':'+s.week+':'+club.id,clubId:club.id,clubName:club.name,...(club.upperTier?{upperTier:club.upperTier}:{}),...(listed?{listed:true}:{}),fighterId:f.id,fighterName:f.name,role:role(f),price,multiplier,season:s.season,week:s.week,expiresWeek:Math.min(20,s.week+AO.expiresAfterWeeks-1)});
  }
  // Ưu tiên phủ có nhu cầu thật. Một phủ không giữ quỹ cho hai người cùng lúc.
  for(const c of candidates){
   if(sent.size>=AO.maxNewOffersPerWeek||(sent.size&&c.recent))break;
   if(!c.listed&&market.lastAutoOfferWeek!=null&&s.week-market.lastAutoOfferWeek<AO.unsolicitedIntervalWeeks)continue;
   if(sent.has(c.f.id)||offers.some(o=>o.clubId===c.club.id))continue;
   send(c);
  }
  // Chừa phủ trống cho tuần sau nếu còn nhiều người chưa được hỏi.
  const reserve=s.week===20?0:Math.min(AO.maxNewOffersPerWeek,pool.length-sent.size);
  for(const c of candidates){
   if(!c.club.upperTier&&!c.club.elite&&clubs.filter(k=>!k.upperTier&&!k.elite&&!offers.some(o=>o.clubId===k.id)).length<=reserve)continue;
   if(c.priority===3||c.recent||!sent.has(c.f.id)||offers.some(o=>o.clubId===c.club.id))continue;
   if(offers.filter(o=>o.fighterId===c.f.id).length<AO.maxBidders)send(c);
  }
 }
 function shapeClubs(s,previous){
  const names=Object.keys(RN.rolePreferences);
  s.competition.clubs.filter(c=>c.id!=='player').forEach((club,i)=>{
   club.personality=names[i%names.length];renewCore(s,club,previous);
  });
 }

 // Người đang ra sân rời phủ: chỉ thay đúng ô đó, giữ nguyên những người còn lại.
 function benchFor(s,f){const bench=s.roster.map((g,k)=>({g,k})).filter(({g})=>g!==f&&supported(g)&&!g.travelId&&!g.injury&&!s.lineup.includes(g.id));bench.sort((a,b)=>(a.g.id===s.tinhThat)-(b.g.id===s.tinhThat)||(role(b.g)===role(f))-(role(a.g)===role(f))||level(b.g)-level(a.g)||a.k-b.k);return bench[0]?.g}
 function replaceLeaver(s,f){const i=s.lineup.indexOf(f.id),r=i<0?null:benchFor(s,f);if(!r)return;const own=lineup(s),cell=lineCells(s,own)[own.indexOf(f)];s.lineup[i]=r.id;if(cell){s.formation??={};s.formation[r.id]=cell.slice()}}
 function removeFromRoster(s,a,ownerType){replaceLeaver(s,a);if(a.inherited?.lineage?.id)s.lineages[a.inherited.lineage.id]={ownerType,ownerId:a.id};s.roster=s.roster.filter(g=>g!==a);s.lineup=s.lineup.filter(id=>id!==a.id);if(s.tinhThat===a.id)s.tinhThat=null;s.aiMarket.offers=s.aiMarket.offers.filter(o=>o.fighterId!==a.id);delete s.teaching[a.id];if(s.lineup.length<teamSize(s))autoLine(s)}
 function demand(s,club,f){
  const r=role(f),style=styleOf(club),same=club.roster.filter(a=>role(a)===r);
  if(!aiNeeds(s,club).includes(r))return 0;
  const core=style?.core.some(i=>U[style.keys[i]].roleId===r);
  if(core&&same.some(a=>a.retirement||a.age>=39||a.injury))return !f.retirement&&f.age<39?1.3:0;
  if(!same.length&&core&&s.week>=12&&standings(s).slice(0,2).some(c=>c.id===club.id))return 1.5;
  if(!same.length)return core?1.15:1;
  return .9;
 }
 function aiGross(s,o){
  if(o.direct||o.listed)return o.price;
  const f=s.roster.find(a=>a.id===o.fighterId);
  return f?Math.round(value(s,f)*(o.multiplier||1)):o.price;
 }
 function aiOfferPrice(s,o){
  const f=s.roster.find(a=>a.id===o.fighterId),gross=aiGross(s,o);
  return o.direct?o.net:f?resale(s,f,gross):0;
 }
 function transferToAi(s,o,expectedPrice=o.price){
  const a=s.roster.find(f=>f.id===o.fighterId),club=(o.upperTier||o.clubId.startsWith('elite:')?guestBuyers(s):s.competition.clubs).find(c=>c.id===o.clubId&&c.id!=='player');
  assert(a&&club,'Người hoặc phủ mua không còn');
  assert(!saleWait(s,a),saleWaitText(s,a));
  assert(s.roster.length>teamSize(s),'Không bán dưới số quân tối thiểu');
  assert(canPayWage(s,club,a),'Vượt trần lương của phủ mua');
  const price=aiOfferPrice(s,o),gross=aiGross(s,o),st=clubFund(s,club.id);
  assert(price>0&&expectedPrice===price,'Giá đã đổi, hãy kiểm tra lại');
  const room=aiRoom(s,club);
  assert(improves(room,a),'Phủ đầy, cần người mạnh hơn');
  assert(st.purchases<RN.aiMaxPurchasesPerSeason&&st.free+room.credit>=gross,'Phủ mua không đủ quỹ hoặc đã mua đủ');
  const balance=transferBalance(s,a,price);
  finishTraining(s,a);removeFromRoster(s,a,'sold');
  delete a.scoutHistory;delete a.service;delete a.foundedClub;delete a.acquisition;delete a.saleHold;
  if(room.out)sellToMarket(s,club,room.out);
  club.roster.unshift(a);
  if(club.upperTier)(s.aiMarket.upper??={})[club.localId]=club.roster;
  if(club.elite)(s.aiMarket.elite??={})[club.id]=club.roster;
  const c=s.aiMarket.clubs[club.id]??={budget:st.budget,spent:0,purchases:0};c.spent+=gross;c.purchases++;
  s.silver+=price;
  s.transferReceipts.push({id:o.id,fighterId:a.id,fighterName:a.name,clubId:club.id,price,gross,fee:gross-price,balance,season:s.season,week:s.week,direction:'out'});
 }
 function dealQuote(s,a){
  const buy=a.type==='league-bid',club=s.competition.clubs.find(c=>c.id===a.clubId&&c.id!=='player');
  const f=(buy?club?.roster:s.roster)?.find(t=>t.id===a.fid);
  assert(club&&f&&supported(f),'Không tìm thấy đấu sĩ');
  const need=buy?0:demand(s,club,f),report=buy?null:scouting(s,f);
  const multiplier=buy?1:need?Math.min(offerCap(s,f,report,club),100*need+AO.scouting.need+report.form-report.penalty)/100:0,percent=a.percent;
  assert(Number.isInteger(percent)&&percent>=(buy?100:70)&&percent<=(buy?300:multiplier>=1.3?200:150),'Giá đề nghị không hợp lệ');
  const price=Math.round(value(s,f)*percent/100),net=buy?price:resale(s,f,price);
  const ratio=percent/multiplier;
  const chance=buy?20+(percent-100)*.4:ratio>150?0:Math.round(interpolate(marketRules.acceptance,ratio));
  return {price,net,chance,multiplier};
 }
 function heldBids(s){return (s.aiMarket?.bids||[]).filter(b=>b.type==='league-bid'&&b.held===b.price&&b.price>0)}
 function payrollGap(s){return Math.max(0,totalWage(s)-R.income.broadcastByTier[s.tier])}
 function dealBlock(s,a,q,settling=false){
  const buy=a.type==='league-bid',club=s.competition.clubs.find(c=>c.id===a.clubId);
  const f=(buy?club.roster:s.roster).find(t=>t.id===a.fid);
  if(!buy&&s.aiMarket.listings?.some(l=>l.fid===f.id))return 'Hãy gỡ tin đăng trước khi chào bán riêng';
  if(!buy&&f?.travelId)return 'Đang đi Vân Du';if(!buy&&saleWait(s,f))return saleWaitText(s,f);if(!buy&&s.aiMarket.offers.some(o=>o.fighterId===a.fid))return 'Đang có đề nghị hỏi mua';
  if(!q.price||!q.chance)return 'Giá vượt mức chấp nhận';
  if(buy){
   if(s.roster.some(t=>t.id===a.fid)||s.roster.length>=capacity(s))return 'Đội đã đầy hoặc đã có đấu sĩ';
   const held=heldBids(s);
   if(s.roster.length+held.length>=capacity(s))return 'Chỗ còn lại đã giữ cho đề nghị khác';
   if(s.silver<q.price)return 'Không đủ bạc';
   const gap=settling?0:payrollGap(s);
   if(s.silver-q.price<gap)return 'Thiếu '+(q.price+gap-s.silver)+' bạc sau trả lương';
   const leaving=new Set(held.filter(b=>b.clubId===club.id).map(b=>b.fid));
   if(club.roster.filter(t=>t!==f&&!leaving.has(t.id)&&supported(t)&&!t.injury).length<teamSize(s))return 'Phủ thiếu người để bán';
  }else{
   if(s.roster.length<=teamSize(s))return 'Cần giữ đủ quân';
   if(!demand(s,club,f))return 'Phủ không cần người này';
   if(!settling&&q.price>Math.round(value(s,f)*offerCap(s,f,scouting(s,f),club)/100))return 'Vượt trần giá của phủ';
   if(!settling&&q.price>comparablePrice(s,f))return 'Chợ có người tương đương rẻ hơn';
   const fund=clubFund(s,club.id);
   if(fund.purchases>=RN.aiMaxPurchasesPerSeason||s.aiMarket.offers.some(o=>o.clubId===club.id))return 'Phủ đã có giao dịch';
   const room=aiRoom(s,club);
   if(!improves(room,f))return 'Phủ đầy, cần người mạnh hơn';
   if(q.price>fund.free+room.credit)return 'Vượt ngân sách phủ mua';
   if(wage(s,f)>RN.aiWageLimitWinFraction*winOf(s))return 'Vượt trần lương';
  }
  return '';
 }
 function queueDeal(s,a){
  assert(s.phase==='season'&&(!s.series||s.series.settled)&&s.week<20,'Chưa mở hoặc đã hết hạn chuyển nhượng');
  const q=dealQuote(s,a);
  assert(!s.aiMarket.bids?.some(b=>b.fid===a.fid),'Đã có đề nghị chờ xử lý');
  assert(!s.aiMarket.counters?.some(b=>b.fid===a.fid),'Phủ đã báo giá chốt tuần này');
  const reason=dealBlock(s,a,q);
  assert(!reason,reason);
  const bids=s.aiMarket.bids??=[];
  assert(!bids.some(b=>a.type==='league-sale'&&b.type==='league-sale'&&b.clubId===a.clubId),'Đã có đề nghị chờ xử lý');
  assert(!s.aiMarket.offers.some(o=>o.fighterId===a.fid),'Đang có đề nghị hỏi mua');
  assert((a.expectedPrice==null||a.expectedPrice===q.net),'Báo giá đã thay đổi');
  const person=(a.type==='league-bid'?s.competition.clubs.find(c=>c.id===a.clubId).roster:s.roster).find(t=>t.id===a.fid);
  const name=person.name,held=a.type==='league-bid'?q.price:0;
  s.silver-=held;
  bids.push({name,held,base:held?value(s,person):undefined,id:'deal:'+s.season+':'+s.week+':'+s.revision,type:a.type,clubId:a.clubId,fid:a.fid,percent:a.percent,season:s.season,week:s.week,...q});
 }
 function receiveFighter(s,club,f,a){
  club.roster.splice(club.roster.indexOf(f),1);
  if(f.captain){delete f.captain;f.name=f.name.replace(/ ★$/,'');const next=club.roster.slice().sort((a,b)=>Number(!!a.injury)-Number(!!b.injury)||aiPower(b,[b])-aiPower(a,[a]))[0];next.captain=true;next.name+=' ★'}
  delete f.aiBought;signFighter(s,f,a.price);f.seasonApps=0;
  if(f.inherited?.lineage?.id)s.lineages[f.inherited.lineage.id]={ownerType:'fighter',ownerId:f.id};
  s.roster.push(f);if(a.held!==a.price)s.silver-=a.price;
  s.transferReceipts.push({id:a.id,fighterId:f.id,clubId:club.id,price:a.price,season:s.season,week:s.week,direction:'in'});
 }
 function counterQuote(s,id){
  const a=s.aiMarket.counters?.find(t=>t.id===id&&t.week===s.week&&t.season===s.season);
  assert(a&&s.phase==='season'&&Number.isSafeInteger(a.price)&&a.price>0,'Giá chốt đã hết hạn');
  const club=s.competition.clubs.find(c=>c.id===a.clubId&&c.id!=='player'),f=club?.roster.find(t=>t.id===a.fid);
  const reason=!f||!supported(f)?'Đấu sĩ đã rời phủ':s.series&&!s.series.settled?'Cần hoàn tất trận':dealBlock(s,a,a);
  return {a,club,f,reason};
 }
 function acceptCounter(s,action){
  const {a,club,f,reason}=counterQuote(s,action.counterId);
  assert(!reason,reason);assert(action.expectedPrice===a.price,'Báo giá đã thay đổi');
  receiveFighter(s,club,f,a);
  s.aiMarket.counters=s.aiMarket.counters.filter(t=>t!==a);
  const result=club.name+' · '+f.name+' · Đã mua '+a.price+' bạc';
  s.aiMarket.answers=s.aiMarket.answers.map(t=>t===a.message?result:t);
  s.history.unshift({id:a.id,result,reason:'Chuyển nhượng',reward:-a.price,xp:[]});
 }
 function settleDeals(s){
  const market=s.aiMarket,bids=market.bids||[];
  // Giữ các lệnh mua chưa xử lý để tránh bán nhầm người đang được hỏi.
  market.bids=bids.filter(b=>b.type!=='league-sale');market.answers=[];market.counters=[];
  for(const item of bids){
   market.bids=market.bids.filter(b=>b!==item);
   const a=item.type?item:{...item,type:'league-bid',net:item.price,chance:20+(item.percent-100)*.4};
   if(!['league-sale','league-bid'].includes(a.type)||!Number.isSafeInteger(a.price)||a.price<=0||!Number.isSafeInteger(a.net)||a.net<1||a.net>a.price||!(a.chance>0&&a.chance<=100))continue;
   if(a.season!==s.season||a.week!==s.week-1)continue;
   const buy=a.type==='league-bid',club=s.competition.clubs.find(c=>c.id===a.clubId&&c.id!=='player');
   const f=(buy?club?.roster:s.roster)?.find(t=>t.id===a.fid);
   let reason='Đấu sĩ đã rời phủ';
   if(f&&club){
    // Bạc và chỗ đã giữ khi gửi. Chấn thương mới của đồng đội không hủy cam kết.
    reason=buy&&a.held===a.price?'':dealBlock(s,a,a,true);
    if(!reason&&rand(s)*100>=a.chance){
     reason='Từ chối';
     if(buy){
      const base=a.base||Math.round(a.price*100/a.percent);
      const price=Math.min(3*base,Math.max(Math.ceil(2.5*base),Math.ceil(1.5*a.price)));
      reason='Giá chốt '+price+' bạc · Tìm trong giải tuần này';
      market.counters.push({id:'counter:'+a.id,type:'league-bid',fid:f.id,clubId:club.id,price,refund:a.held||0,chance:100,season:s.season,week:s.week,message:club.name+' · '+f.name+' · '+reason});
     }
    }
    if(!reason){
     if(buy){
      receiveFighter(s,club,f,a);
     }else{
      // Both the buyer's budget and the seller's net were quoted at submission.
      transferToAi(s,{...a,direct:true,fighterId:f.id},a.net);
     }
     logEntry(s,(buy?'Mua ':'Bán ')+f.name,buy?(a.held===a.price?0:-a.price):a.net);
    }
   }
   if(reason&&buy&&a.held===a.price){s.silver+=a.price;logEntry(s,'Hoàn bạc · '+a.name,a.price)}
   const result=[club?.name,f?.name,reason||((buy?'Đã mua ':'Đã bán ')+a.net+' bạc')].filter(Boolean).join(' · ');
   market.answers.push(result);
   s.history.unshift({id:a.id,result,reason:reason||'Chuyển nhượng',reward:reason?0:buy?-a.price:a.net,xp:[]});
  }
 }


 // Truyền nghề chủ động: thầy rời phủ, người nhận +50%XP thầy (không nhân thiên phú) và một thẻ.
 function teachOffer(s,teacherId){const t=s.roster.find(f=>f.id===teacherId);assert(t,'Thầy không còn');assert(canTeach(s,t),'Thầy cần phục vụ cùng phủ đủ '+marketRules.serviceSeasons+' mùa');const o=s.teaching[teacherId];if(o&&o.season===s.season)return o;const legacy=makeLegacy(s,t);for(const c of legacy.options){c.lineage.receivedSeason=s.season;c.lineage.firstFullSeason=s.season+1;c.lineage.matches=0}return s.teaching[teacherId]={teacherId,season:s.season,options:legacy.options}}
 function teach(s,a){assert(a.confirmed,'Cần xác nhận: thầy sẽ rời phủ');assert(s.phase==='season'&&(!s.series||s.series.settled),'Hoàn tất cuộc đấu trước khi truyền nghề');const t=s.roster.find(f=>f.id===a.teacherId),r=s.roster.find(f=>f.id===a.recipientId);assert(t&&r&&t.id!==r.id,'Thầy và người nhận phải là hai người trong phủ');assert(canTeach(s,t),'Thầy cần phục vụ cùng phủ đủ '+marketRules.serviceSeasons+' mùa');assert(supported(r),'Người nhận chưa có bộ chiến đấu60');assert(s.roster.length-1>=teamSize(s),'Không truyền nghề dưới số quân tối thiểu');const offer=s.teaching[t.id];assert(offer&&offer.season===s.season&&offer.options[a.index],'Mở bảng truyền nghề trước');assert(!r.inherited||a.replaceConfirmed,'Cần xác nhận thay thẻ di sản');const card=clone(offer.options[a.index]);if(r.inherited?.lineage?.id)s.lineages[r.inherited.lineage.id]={ownerType:'replaced',ownerId:r.id};r.inherited=card;for(const c of offer.options)s.lineages[c.lineage.id]={ownerId:c.lineage.id===card.lineage.id?r.id:null,ownerType:c.lineage.id===card.lineage.id?'fighter':'spent',rank:c.lineage.rank,quality:c.lineage.quality};finishTraining(s,t);const before=r.xp;grantXp(s,r,t.xp*transferRate(t),true);const receipt={teacherId:t.id,recipientId:r.id,recipientName:r.name,xp:r.xp-before,card:cardName(card),season:s.season,week:s.week};s.retired.push({...clone(t),retiredSeason:s.season,leftBy:'teach',inheritedTo:receipt});removeFromRoster(s,t,'teacher-left');s.history.unshift({id:'teach:'+t.id,result:'Truyền nghề',reason:t.name+' → '+r.name+' · +'+Math.round(receipt.xp)+'XP · '+receipt.card,reward:0,xp:[]});return receipt}
 // Lưới 3×3 và chiến thuật trước trận (xep-doi-5x3.md, chien-thuat-truoc-tran.md); combat tự phân giải hành vi.
 const TACTIC_PLANS=C.battleTactics.teamPlans,ATTACKS=['role','nearest','finish','backline','guard'],MOVES=['role','hold','guard','pursue','flank','kite'];
 const tacticRole=key=>U[key]?.roleId==='tank'?'tank':['songkiem','nguoinhai'].includes(key)?'assassin':U[key]?.roleId==='support'?'support':['nongbinh','giaodai'].includes(key)?'melee':'ranged';
 // Mở khóa chiến thuật (15/12/2026): mẫu đội theo tuổi phủ hoặc hạng đã đạt; hành vi riêng theo cấp đấu sĩ. Lựa chọn đang khóa không áp vào trận.
  const TU=C.battleTactics.unlock||{},CRIT_BASE=R.seasonManagement.profileCombat?.critChance||0,planNeed=id=>TU.plans?.[id]||null,planOpen=(s,id)=>{const r=planNeed(id);return !r||s.season>=r.season||bestTier(s)<=r.tier},behaviorLevel=id=>TU.behaviorLevel?.[id]||1,behaviorOpen=(f,id)=>level(f)>=behaviorLevel(id||'team'),playPlan=s=>planOpen(s,s.tactics.plan)?s.tactics.plan:C.battleTactics.defaultPlan,playTactic=(f,v)=>v&&behaviorOpen(f,v.behavior)?clone(v):{behavior:'team'};
  const allowedBehaviors=key=>{const r=tacticRole(key);return['team','hold','guard','pursue',...(r==='assassin'||r==='melee'?['flank']:[]),...(r==='ranged'||r==='support'?['kite']:[]),'custom']};
 function cleanTactic(f,v){if(!v||v.behavior==='team')return null;assert(allowedBehaviors(f.key).includes(v.behavior),'Hành vi không hợp với quân này');const o={behavior:v.behavior};if(v.behavior==='custom'){assert(ATTACKS.includes(v.attack)&&MOVES.includes(v.move),'Chọn đủ cách đánh và di chuyển');const a=allowedBehaviors(f.key);assert(!['flank','kite'].includes(v.move)||a.includes(v.move),'Quân này không dùng cách di chuyển đó');o.attack=v.attack;o.move=v.move}if(v.guardId!=null){assert(typeof v.guardId==='string'&&v.guardId!==f.id,'Người được hộ vệ không hợp lệ');o.guardId=v.guardId}return o}
 function lineCells(s,own){const used=new Set(),out=new Array(own.length);own.forEach((f,i)=>{const c=s.formation?.[f.id];if(Array.isArray(c)&&c.every(x=>Number.isInteger(x)&&x>=0&&x<=2)&&!used.has(c.join()))
   {out[i]=c.slice();used.add(c.join())}});const defaults=[...cellsBySize[own.length]||cells7,...[0,1,2].flatMap(r=>[0,1,2].map(c=>[r,c]))];own.forEach((f,i)=>{if(out[i])return;const c=defaults.find(c=>!used.has(c.join()));out[i]=c.slice();used.add(c.join())});return out}
 function place(s,fid,row,col){const own=lineup(s);assert(own.some(f=>f.id===fid),'Chỉ xếp ô cho người ra sân');assert([row,col].every(x=>Number.isInteger(x)&&x>=0&&x<=2),'Ô ngoài lưới 3×3');const cells=lineCells(s,own),i=own.findIndex(f=>f.id===fid),j=cells.findIndex(c=>c[0]===row&&c[1]===col);if(j>=0&&j!==i)s.formation[own[j].id]=cells[i].slice();s.formation[fid]=[row,col];for(const [k,f]of own.entries())if(!s.formation[f.id])s.formation[f.id]=cells[k].slice()}
 // Lôi Đài: một ván, không hòa; thiếu người/phí thì bỏ qua không phạt.
 const sideSize=k=>k==='duel'?C.sideArena.duelParticipants:C.sideArena.trioParticipants;
 const sideFit=s=>s.roster.filter(f=>supported(f)&&!f.travelId&&!f.injury);
 function sideInfo(s){const e=event(s);if(!['duel','trio'].includes(e.kind))return null;const n=sideSize(e.kind),fee=Math.round(winOf(s)*SA.feeWin[e.kind]),reward=Math.round(winOf(s)*SA.rewardWin[e.kind]),healthy=sideFit(s);return{kind:e.kind,name:e.name,size:n,fee,reward,eachMatch:SA.rewardEachMatch[e.kind],xp:C.xp[e.kind],canEnter:healthy.length>=n&&s.silver>=fee,healthy:healthy.length,done:!!s.side?.receipt}}
 function enterSide(s,ids){assert(!['preseason','chest'].includes(s.onboarding?.stage),'Hoàn tất tiền mùa trước');const info=sideInfo(s);assert(info,'Tuần này không có Lôi Đài');assert(!s.series&&!s.side,'Đã tham dự hoặc bỏ qua tuần này');assert(Array.isArray(ids)&&ids.length===info.size&&new Set(ids).size===ids.length,'Cần đúng '+info.size+' người');const own=ids.map(id=>s.roster.find(f=>f.id===id));assert(own.every(f=>f&&supported(f)&&!f.travelId&&!f.injury),'Người chưa thể ra sân');assert(s.silver>=info.fee,'Không đủ bạc phí');s.silver-=info.fee;s.side={id:'side:'+s.season+':'+s.week,kind:info.kind,fee:info.fee,ids:ids.slice(),out:[],opponentClubId:null,reward:0,cup:{rounds:[seedPairs(s)],winners:[]},receipt:null};sideSeries(s)}
 // Lôi Đài (chủ máy chốt 22/12/2026): bảng 8 phủ, ba vòng trong một tuần, mỗi trận một ván, thua là dừng.
 // side.cup.winners có bao nhiêu vòng thì đã xong bấy nhiêu trận. Mỗi trận là một series riêng theo số vòng.
 const sideOpen=s=>!!s.side&&!s.side.receipt;
 const SIDE_ACTIONS=['result','side-next','side-swap','coach','tutorial-step','tutorial-off','quest-check','quest-tip'];
 const sideFoe=s=>{const c=s.side.cup;return c.rounds[c.winners.length].find(p=>p.includes('player')).find(id=>id!=='player')};
 const sideFoes=(s,clubId)=>{
  const club=s.competition.clubs.find(c=>c.id===clubId);
  const fit=club.roster.filter(f=>supported(f)&&!f.injury&&!f.travelId).sort((a,b)=>level(b)-level(a)||a.id.localeCompare(b.id));
  return clone(rotateAI(s,club,fit.slice(0,sideSize(event(s).kind)),fit));
 };
 function sideSeries(s){
  const a=s.side,clubId=a.opponentClubId=sideFoe(s);
  s.series={id:'series:'+s.season+':'+s.week+':'+a.cup.winners.length,kind:a.kind,single:true,size:a.ids.length,ownIds:a.ids.slice(),seed:Math.floor(rand(s)*1e9),opponent:sideFoes(s,clubId),opponentClubId:clubId,results:[],pending:null,settled:false,createdRevision:s.revision};
  prepareGame(s)
 }
 function sideNext(s){
  assert(sideOpen(s)&&s.series?.settled,'Không có trận Lôi Đài kế tiếp');
  assert(s.side.ids.every(id=>sideFit(s).some(f=>f.id===id)),'Cần thay người bị thương trước');
  sideSeries(s)
 }
 function sideSwap(s,ids){
  assert(sideOpen(s)&&s.series?.settled,'Chưa đến lượt thay người');
  const a=s.side,fit=new Set(sideFit(s).map(f=>f.id));
  assert(Array.isArray(ids)&&ids.length===a.ids.length&&new Set(ids).size===ids.length&&ids.every(id=>fit.has(id)),'Cần đúng '+a.ids.length+' người khỏe');
  assert(a.ids.every(id=>!fit.has(id)||ids.includes(id)),'Chỉ thay người bị thương');
  a.out.push(...a.ids.filter(id=>!fit.has(id)));a.ids=ids.slice()
 }
 function sideRound(s,win){
  const c=s.side.cup,pairs=c.rounds[c.winners.length],won=pairs.map(p=>p.includes('player')?win?'player':p.find(id=>id!=='player'):p[simulatePair(s,p).winner]);
  c.winners.push(won);if(won.length>1)c.rounds.push(Array.from({length:won.length/2},(_,i)=>won.slice(i*2,i*2+2)))
 }
 // Sau mỗi trận: tính các cặp cùng vòng, rồi chờ trận kế hoặc chốt giải.
 function sideAfter(s,win){
  const a=s.side,c=a.cup;let at=c.winners.length,reason=s.series.receipt.reason;
  a.reward+=s.series.receipt.reward;sideRound(s,win);
  if(win&&at<2){
   const fit=sideFit(s);
   if(fit.length>=a.ids.length)return;
   at++;win=false;reason='Không đủ người thay';sideRound(s,false)
  }
  while(c.winners.length<3)sideRound(s);
  a.receipt={id:a.id,kind:a.kind,result:win?'Vô địch':['Dừng ở tứ kết','Dừng ở bán kết','Á quân'][at],reason,reward:a.reward,fee:a.fee,xp:[]};
  s.history.splice(1,0,clone(a.receipt)) // trận cuối vẫn đứng đầu nhật ký
 }
 function skipSide(s){const info=sideInfo(s);assert(info,'Tuần này không có Lôi Đài');assert(!s.series&&!s.side,'Đã tham dự tuần này');s.side={id:'side:'+s.season+':'+s.week,kind:info.kind,skipped:true,receipt:{id:'side:'+s.season+':'+s.week,result:'Bỏ qua',reason:info.name+' · không phạt, không XP trận',reward:0,xp:[]}};s.history.unshift(clone(s.side.receipt))}

 function newGame(name='Long Vân',seed=307,options=null){const s={youth:{elapsed:0,offer:null},chieuHien:null,cardSchedule:19,tuyetHoc:1,xpCurve:3,schemaVersion:VERSION,rulesVersion:D.version,revision:0,rngState:seed||307,nextId:1,name:name||'Long Vân',season:1,week:1,tier:4,silver:R.startingSilver,phase:'season',roster:[],lineup:[],market:[],facilities:{dt:1,tb:1,ldt:1,kb:1,tt:1,cho:1,vd:1,yt:1},academy:[null,null,null],edicts:{season:1,economy:null,military:null,decided:{economy:false,military:false},offers:{}},league:{points:0,wins:0,draws:0,losses:0},history:[],retired:[],lineages:{},receipts:{},series:null,summary:null,migration:null,progress:{bestTier:4,firstMatch:false},scout:null,aiMarket:{season:1,clubs:{},offers:[],listings:[],upper:{}},tinhThat:null,side:null,teaching:{},transferReceipts:[],onboarding:doneOnboarding(),coach:newCoach(false),quest:options?newQuest():null};s.phanXu=PX.moi(s);if(options){const st=FD.starters.find(x=>x.id===options.starter);assert(st,'Bộ khởi đầu không hợp lệ');
 const veteranIndex=st.xp.indexOf(Math.max(...st.xp)),v=FD.foundingVeteran;
 st.keys.forEach((k,i)=>{
  const options={quality:1,startXp:st.xp[i]};
  if(i===veteranIndex)Object.assign(options,{veteran:true,age:v.age,growth:Object.fromEntries(['THE','LUC','THU','TOC'].map(key=>[key,v.growth])),excludeTalents:['thien_menh']});
  s.roster.push(newFighter(s,k,options));
 });
 s.onboarding={enabled:!!options.tutorial,stage:options.tutorial?'preseason':'season',step:options.tutorial?'roster5':'done',preseason:{index:0,results:[],tries:0},chestOpened:false,chestReceipt:null,rookies:[],rookieBought:null,starter:st.id};s.coach=newCoach(!!options.tutorial)}else for(const k of ['khienmay','nongbinh','cungthu','thaythuoc','codong','phuthuyen','songkiem'])s.roster.push(newFighter(s,k,{age:k==='nongbinh'?39:k==='songkiem'?17:25+Math.floor(rand(s)*8),quality:1}));for(const f of s.roster){f.foundedClub=true;signFighter(s,f,0)}initEdicts(s);autoLine(s);competition(s);refreshMarket(s);beginManagement(s);if(options&&!options.tutorial){openChest(s);logEntry(s,'Rương lập phủ',FD.chest.silver)}generateOffers(s);VD.init(s);return ganMat(s)}
// ---- Lập phủ 3+1+1 và hướng dẫn mùa đầu (lap-phu-long-van.md) ----
const FD=R.founding,OB_STAGES=['preseason','chest','season','done'],OB_STEPS=['roster5','firstMatch','levelUp','tabs','done'];
const doneOnboarding=()=>({enabled:false,stage:'done',step:'done',preseason:{index:3,results:[],tries:0},chestOpened:true,chestReceipt:null,rookies:[],rookieBought:null,starter:null});
// 14/12/2026: trận tập 3 dạy xếp đội; cells={fighterId:[row,col]} (row 0 Tiền tuyến, 2 Hậu tuyến), ghi vào s.formation để giữ cho mùa giải.
function preseasonCells(s,ids){const fm=FD.preseason.matches[s.onboarding.preseason.index]?.formation,back=fm?.backRoles||[],row=fm?.backRow??2,out={},used=new Set(),own=ids.map(id=>s.roster.find(f=>f.id===id)).filter(Boolean);for(const pass of [true,false])for(const f of own){if(back.includes(role(f))!==pass||out[f.id])continue;const rows=pass?[row,1,0]:[0,1,2].filter(r=>r!==row).concat(row);for(const r of rows){const c=[1,0,2].find(c=>!used.has(r+','+c));if(c!==undefined){out[f.id]=[r,c];used.add(r+','+c);break}}}return out}
function preseasonStart(s,ids,cells){const o=s.onboarding;assert(o.stage==='preseason','Không ở tiền mùa');assert(!s.series,'Đang có ván tiền mùa');const m=FD.preseason.matches[o.preseason.index],size=m.enemies.length;assert(Array.isArray(ids)&&ids.length===size&&new Set(ids).size===size,'Trận này cần đúng '+size+' người');const own=ids.map(id=>s.roster.find(f=>f.id===id));assert(own.every(f=>f&&supported(f)&&!f.travelId&&!f.injury),'Người chưa thể ra sân');const fm=m.formation;if(cells!=null||fm){assert(cells&&typeof cells==='object'&&!Array.isArray(cells),'Xếp đội hình trước khi vào tập');const used=new Set();for(const id of ids){const c=cells[id];assert(Array.isArray(c)&&c.length===2&&c.every(x=>Number.isInteger(x)&&x>=0&&x<=2)&&!used.has(c.join()),'Ô đội hình không hợp lệ');used.add(c.join())}if(fm)for(const f of own)assert(!fm.backRoles.includes(role(f))||cells[f.id][0]===fm.backRow,f.name+' cần đứng Hậu tuyến');if(!s.formation||typeof s.formation!=='object')s.formation={};for(const id of ids)s.formation[id]=cells[id].slice()}const opponent=m.enemies.map(k=>newFighter(s,k,{quality:FD.preseason.enemyQuality,level:FD.preseason.enemyLevel}));o.preseason.tries++;s.series={id:'preseason:'+o.preseason.index+':'+o.preseason.tries,kind:'preseason',single:true,size,ownIds:ids.slice(),seed:Math.floor(rand(s)*1e9),opponent,opponentName:m.enemyName,results:[],pending:null,settled:false,createdRevision:s.revision};prepareGame(s)}
function finishPreseason(s){const z=s.series,o=s.onboarding,last=z.results.at(-1),win=last.outcome==='win';const nameOf=(id,side)=>(side===0?s.roster:z.opponent).find(f=>f.id===id);o.preseason.results.push({index:o.preseason.index,outcome:win?'win':'lose',gameId:last.gameId,elapsed:Math.round(last.elapsed||0),opponentName:z.opponentName,units:last.units.map(u=>{const f=nameOf(u.fighterId,u.side);return{id:u.fighterId,side:u.side,name:f?.name||'',key:f?.key||'',hp:Math.round(u.hp||0),max:Math.round(u.maxHpAtStart||u.maxHp||0),fell:!!u.fell,damage:Math.round(u.damage||0)}}),...(last.obs?{obs:clone(last.obs)}:{})});if(win){o.preseason.index++;if(o.preseason.index>=FD.preseason.matches.length)o.stage='chest'}s.series=null}
function makeRookies(s){const have=new Set(s.roster.map(role)),all=[...new Set(Object.keys(U).map(k=>U[k].roleId))],order=[...all.filter(r=>!have.has(r)),...all.filter(r=>have.has(r))].slice(0,FD.rookieBoard.candidates);return order.map((r,i)=>({id:'rookie:'+i,f:newFighter(s,pick(s,Object.keys(U).filter(k=>U[k].roleId===r)),{quality:1,startXp:FD.rookieBoard.xp})}))}
function openChest(s){const o=s.onboarding;assert(!o.chestOpened,'Rương lập phủ đã mở');assert(o.stage==='chest'||(!o.enabled&&o.stage==='season'),'Chưa tới lúc mở rương');const have=new Set(s.roster.map(role)),keys=Object.keys(U).filter(k=>!have.has(U[k].roleId)),f=newFighter(s,pick(s,keys),{quality:1,startXp:FD.chest.xp});s.silver+=FD.chest.silver;signFighter(s,f,0);s.roster.push(f);o.chestOpened=true;o.chestReceipt={silver:FD.chest.silver,fighterId:f.id};o.rookies=makeRookies(s);o.stage='season';autoLine(s)}
function rookieQuote(s,offerId){const o=s.onboarding?.rookies?.find(x=>x.id===offerId);assert(o,'Tân binh không còn');const candidate=clone(o.f),edict=0,cost=Math.max(1,Math.round(value(s,o.f)*(1-FD.rookieBoard.discount))),w=wage(s,candidate),wb=totalWage(s);return{offerId,candidate,discount:edict,purchaseCost:cost,wage:w,wageBefore:wb,wageAfter:wb+w,remainingSilver:s.silver-cost,space:capacity(s)-s.roster.length-heldBids(s).length}}
function rookieBuy(s,offerId){const o=s.onboarding;assert(o.rookieBought===null&&o.rookies.length&&!s.progress.firstMatch,'Bảng tân binh đã đóng');assert(!s.series||s.series.settled,'Hoàn tất cuộc đấu trước khi tuyển');const q=rookieQuote(s,offerId);assert(q.space>0,'Đội đã đầy');assert(s.silver>=q.purchaseCost,'Không đủ bạc tuyển tân binh');s.silver-=q.purchaseCost;signFighter(s,q.candidate,q.purchaseCost);s.roster.push(q.candidate);o.rookieBought=offerId;o.rookies=[];autoLine(s)}
function tutorialStep(s,step){const o=s.onboarding,cur=OB_STEPS.indexOf(o.step),next=OB_STEPS.indexOf(step);assert(o.enabled&&cur>=0&&next===cur+1,'Sai bước hướng dẫn');if(step==='firstMatch')assert(s.roster.length>=teamSize(s),'Chưa đủ người cho bước này');if(step==='levelUp')assert(s.progress.firstMatch,'Cần xong trận đầu cho bước này');o.step=step;if(step==='done'&&o.stage==='season')o.stage='done'}
const lockedTabs=s=>[];
// ---- FTUE Quân Sư v3 (docs/FTUE_QUAN_SU.md): quyền bộ khởi đầu ngoài save, tiến độ học theo phủ ----
const SX=FD.starterAccess,CO=R.coach;
function newCoach(active){return{v:1,active:!!active,ended:!active,marks:{},topics:{},skips:{},once:{},mute:null,note:null,last:null}}
// Bộ không có điều kiện mở được chọn ngay từ lần lập phủ đầu tiên.
const initialStarters=()=>FD.starters.map(x=>x.id).filter(id=>id===SX.initial||!SX.unlockOnce[id]);
// Mốc có bằng chứng trong save đã quyết toán. Trận tập, bản xem trước và ván đang chờ không tính.
function starterProof(s){const out=initialStarters(),add=id=>{if(id&&!out.includes(id)&&FD.starters.some(x=>x.id===id))out.push(id)};if(!s||typeof s!=='object')return out;add(s.onboarding?.starter);const season=s.season>1||s.phase==='off',league=season||!!s.league&&s.league.wins+s.league.draws+s.league.losses>0;for(const [id,rule] of Object.entries(SX.unlockOnce))if(rule==='firstLeagueSeriesSettled'?league:rule==='firstVillageSeasonSettled'&&season)add(id);return out}
function starterUnlocks(storage,extra=[]){const have=new Set([...initialStarters(),...extra]);try{const v=JSON.parse(storage.getItem(SX.storageKey));if(v&&Array.isArray(v.unlocked))for(const id of v.unlocked)have.add(id)}catch{}return FD.starters.map(x=>x.id).filter(id=>have.has(id))}
// Ghi hợp quyền đã có với mốc của save vừa lưu. Trả về các bộ mới mở; lỗi ghi được ném ra để nơi gọi giữ tạm trong phiên.
function grantStarters(storage,s){const have=starterUnlocks(storage),add=starterProof(s).filter(id=>!have.includes(id));if(add.length)storage.setItem(SX.storageKey,JSON.stringify({version:1,unlocked:[...have,...add]}));return add}
// Lập phủ thật: cùng một quy tắc với giao diện. newGame vẫn dùng cho bản xem trước và công cụ kiểm thử.
function foundClub(name,seed,options,unlocked){assert(options&&Array.isArray(unlocked)&&unlocked.includes(options.starter)&&FD.starters.some(x=>x.id===options.starter),'Bộ khởi đầu chưa mở');return newGame(name,seed,options)}
const leagueRound=s=>CAL.leagueWeeks.indexOf(s.week)+1;
const coachOpen=s=>!!(s.coach&&s.coach.active&&!s.coach.ended&&s.season===CO.season&&s.phase==='season');
// Mốc tính theo lịch thật: 4 + 2 × (vòng giải − 1) + gameIndex. Chỉ giải vòng tròn 5v5 mùa đầu, vòng 1–11.
function coachMark(s){const z=s.series;if(!coachOpen(s)||['preseason','chest'].includes(s.onboarding?.stage)||event(s).kind!=='league'||teamSize(s)!==CO.size||(z&&(z.kind!=='league'||z.settled)))return null;const round=leagueRound(s);if(round<1||round>CO.guidedSeries)return null;const gameIndex=z?z.pending?z.pending.gameIndex:z.results.length:0;return gameIndex>=CO.gamesPerSeries?null:{round,gameIndex,mark:CO.firstMark+CO.gamesPerSeries*(round-1)+gameIndex}}
// Gọi trong đúng giao dịch recordGame: kết quả lặp đã bị chặn theo gameId trước khi tới đây.
function coachRecord(s,z,g,m){const c=s.coach;if(!m||c.marks[m.mark])return;c.marks[m.mark]={gameId:g.gameId,outcome:g.outcome};const n=c.note&&c.note.mark===m.mark?c.note:null;if(n&&n.topic){const t=c.topics[n.topic]??={seen:0,guided:0,solo:[]};t.seen++;if(n.solved&&n.hinted)t.guided++;if(n.solved&&!n.hinted&&n.ctx&&!t.solo.includes(n.ctx)&&t.solo.length<4)t.solo.push(n.ctx)}c.last={seriesId:z.id,gameId:g.gameId,mark:m.mark,note:n};c.note=null}
function coachCommand(s,a){const c=s.coach,text=(v,n)=>String(v??'').slice(0,n);assert(c,'Save chưa có Quân Sư');
 if(a.op==='active'){assert(typeof a.value==='boolean','Giá trị không hợp lệ');assert(!a.value||(!c.ended&&s.season===CO.season),'Hướng dẫn mùa đầu đã khép lại');c.active=a.value;if(!a.value)c.note=null}
 else if(a.op==='note'){const m=coachMark(s);assert(m&&a.mark===m.mark&&!s.series?.pending,'Sai mốc bài');const n=a.note||{};c.note={mark:m.mark,slot:text(n.slot,8),topic:text(n.topic,24),problem:!!n.problem,hinted:!!n.hinted,solved:!!n.problem&&!!n.solved,ctx:text(n.ctx,40),focus:n.focus==null?null:text(n.focus,16)}}
 else if(a.op==='skip'){const m=coachMark(s);assert(m,'Sai mốc bài');const k=text(a.topic,24)||'-';c.skips[k]=(c.skips[k]||0)+1;if(c.skips[k]>=2)c.mute=s.season+':'+s.week}
 else if(a.op==='once'){assert(/^[a-z0-9-]{1,24}$/.test(a.key||''),'Khóa không hợp lệ');c.once[a.key]=true}
 else assert(false,'Lệnh Quân Sư không hợp lệ')}

// ---- Nhiệm vụ chính (docs/THIET_KE_NHIEM_VU_CHINH.md): chuỗi tuần tự, tự trả bạc, rương cuối ----
const MQ=R.mainQuest;
function newQuest(){return{v:1,step:0,picked:false,chest:null,tips:{}}}
const questReady=s=>!!s.quest&&s.phase==='season'&&!['preseason','chest'].includes(s.onboarding?.stage);
const questStep=s=>questReady(s)&&!s.quest.chest?MQ.steps[s.quest.step]?.id||'chest':null;
// Lịch gợi ý mùa đầu chỉ chi phối giao diện. Làm sớm vẫn ghi nhận và trả thưởng như cũ.
const questWeek={card:2,bench:3,swap:3,plan:3,upgrade:5,retreat:6,week:6};
function questPrompt(s){
 const step=questStep(s);
 return s.season===1&&s.week<(questWeek[step]||1)?null:step
}
// Đội hình trước khi bấm Áp dụng. Giao diện gửi kèm lệnh quest-check ở cuối gói để so một lần, không tính các bước đổi ô trung gian.
function questLine(s){const own=lineup(s),cells=lineCells(s,own);return{plan:s.tactics.plan,cells:Object.fromEntries(own.map((f,i)=>[f.id,cells[i].join()]))}}
function questReached(s,id,action,prev,first){
 const was=first&&action.type==='quest-check'&&action.before?.cells?action.before:null,now=was&&questLine(s);
 switch(id){
  case'recruit':return s.roster.length>=teamSize(s);
  case'move':return !!was&&Object.keys(now.cells).some(k=>was.cells[k]&&was.cells[k]!==now.cells[k]);
  case'match':return !!s.progress.firstMatch&&(!s.series||s.series.settled);
  case'card':return !!s.quest.picked;
  case'bench':return s.roster.length>teamSize(s);
  case'swap':return !!was&&Object.keys(now.cells).some(k=>!was.cells[k]);
  case'plan':return !!was&&was.plan!==now.plan;
  case'upgrade':return Object.values(s.facilities).some(v=>v>=2);
  case'retreat':return s.academy.some(Boolean);
  case'week':return first&&(s.week!==prev.week||s.season!==prev.season);
 }
 return false}
// Chạy cuối mỗi giao dịch. Việc cần thao tác mới (đổi ô, thay người, chiến thuật, sang tuần) chỉ xét khi đang đúng lượt.
function questRun(s,prev,action){
 if(!questReady(s))return;
 if(action.type==='choice')s.quest.picked=true;
 for(let first=true;s.quest.step<MQ.steps.length;first=false){
  const step=MQ.steps[s.quest.step];
  if(!questReached(s,step.id,action,prev,first))break;
  s.quest.step++;s.silver+=step.silver;logEntry(s,'Nhiệm vụ chính',step.silver);
 }
 for(const k of Object.keys(TIP_WHEN))if(TIP_WHEN[k](s))s.quest.tips[k]??=s.season+':'+s.week;
}
const questGain=(a,b)=>!a.quest||!b.quest?0:MQ.steps.slice(a.quest.step,b.quest.step).reduce((n,x)=>n+x.silver,0)+(b.quest.chest&&!a.quest.chest?b.quest.chest.silver:0);
// Lời nhắc theo tình huống: chỉ hiện trong tuần gặp lần đầu, bấm vào là hết.
const TIP_WHEN={
 injury:s=>s.roster.some(f=>f.injury>0),
 arena:s=>event(s).kind==='duel'&&!s.side&&!s.series,
 personal:s=>s.season===1&&s.week===7&&!s.series&&s.progress.firstMatch&&s.lineup.length>0&&!Object.values(s.tactics?.personal||{}).some(o=>o?.behavior&&o.behavior!=='team'),
 offer:s=>(s.season>1||s.week>=8)&&!!s.progress.firstMatch&&s.roster.length>teamSize(s)&&s.aiMarket.offers.length>0&&(!s.series||s.series.settled)
};
const questTip=s=>questReady(s)&&Object.keys(TIP_WHEN).find(k=>s.quest.tips[k]===s.season+':'+s.week&&TIP_WHEN[k](s))||null;
function questChest(s){
 assert(questStep(s)==='chest','Chưa xong nhiệm vụ chính');assert(!s.series?.pending,'Hoàn tất ván trước khi mở rương');assert(s.roster.length<capacity(s),'Đội đã đầy');
 const {silver,level:lv,growth:g,excludeTalents}=MQ.chest,have=new Set(s.roster.map(f=>f.key)),keys=Object.keys(U).filter(k=>!have.has(k));
 // Tạo thấp hơn một cấp để thẻ ở cấp nhận còn nguyên cho người chơi chọn.
 const f=newFighter(s,pick(s,keys),{level:lv-1,growth:{THE:g,LUC:g,THU:g,TOC:g},excludeTalents}),kind=D.config.proposed.cards.milestones[lv];
 f.xp=xpAt(lv);if(kind)f.choices[lv]=makeChoice(s,f,lv,kind);
 signFighter(s,f,0);s.roster.push(f);s.silver+=silver;s.quest.chest={silver,fighterId:f.id}}

 // Chiếu chỉ đã bỏ khỏi game (06/12/2026): khung s.edicts giữ cho save cũ, luôn rỗng, không còn hiệu ứng.
function initEdicts(s){s.edicts={season:s.season,economy:null,military:null,decided:{economy:true,military:true},offers:{economy:[],military:[]},removed:true}}
 function event(s){if(s.phase==='off')return{kind:'summary',name:'Tổng kết mùa'};if(s.week===CAL.duelWeek)return{kind:'duel',name:'Lôi Đài Đơn'};if(s.week===CAL.trioWeek)return{kind:'trio',name:'Lôi Đài Ba'};if(s.week===CAL.guardWeek&&!SA.guardEnabled)return{kind:'rest',name:'Chợ Gò'};if([4,9,14].includes(s.week))return{kind:'rest',name:'Tuần nghỉ'};if(s.week>=18)return s.cupEliminated?{kind:'rest',name:'Nghỉ sau cúp'}:{kind:'cup',name:['Tứ kết','Bán kết','Chung kết'][s.week-18]};return{kind:'league',name:'Giải vòng tròn'}}
 function grantXp(s,f,n,inheritance=false){const before=level(f),bonus=inheritance?1:1+sumFx(f,'xp');f.xp=Math.min(xpAt(60),Math.max(0,f.xp+n*bonus));for(const [l,kind]of Object.entries(D.config.proposed.cards.milestones))if(+l>before&&+l<=level(f)&&!f.choices[l]){
    if(f.relearn){f.relearn.push([l,kind]);continue}f.choices[l]=makeChoice(s,f,+l,kind);
    if(s.roster.includes(f))s.weeklyUnlocks=(s.weeklyUnlocks||0)+1;
   }return level(f)-before}
 // Luyện dự bị dùng XP đã tính thiên phú một lần tại trận. Không giữ lại thẻ đã mở.
 function finishTraining(s,f){
  const t=f.reserveTraining;if(!t)return 0;
  delete f.reserveTraining;const before=f.xp;grantXp(s,f,t.xp,true);return f.xp-before
 }
 function trainReserves(s){
  const cfg=C.xp.reserveTraining,quiet=cfg.quietWeeks.includes(s.week)||event(s).kind==='rest';
  const list=s.roster.filter(f=>!f.travelId&&f.reserveTraining).sort((a,b)=>a.reserveTraining.due-b.reserveTraining.due);
  const paid=[];
  for(const f of list){
   const t=f.reserveTraining,deadline=s.week>=t.due||s.week===20;
   const crosses=Object.keys(D.config.proposed.cards.milestones).some(l=>!f.choices[l]&&xpAt(+l)>f.xp&&xpAt(+l)<=f.xp+t.xp);
   if(!deadline){
    if(!crosses&&!quiet)continue;
    if(crosses&&(s.weeklyUnlocks||0)>=(quiet?2:1))continue;
   }
   const amount=finishTraining(s,f);if(amount)paid.push({id:f.id,value:amount})
  }
  s.lastTraining={season:s.season,week:s.week,paid};s.weeklyUnlocks=0
 }
 function makeChoice(s,f,l,kind){let choices;if(kind==='stat'){const fields=['hp','luc','armor','attackRate'].sort(()=>0);for(let i=fields.length-1;i>0;i--){const j=Math.floor(rand(s)*(i+1));[fields[i],fields[j]]=[fields[j],fields[i]]}choices=fields.slice(0,3).map(stat=>{const q=weighted(s,C.statCards.rarities.map(r=>C.statCards.rarityProbabilities[r])),key=({hp:'THE',luc:'LUC',armor:'THU',attackRate:'TOC'})[stat];return{type:'stat',stat,value:D.config.proposed.statCards.values[key][q],flat:stat==='armor',rarity:q}})}else choices=skillOffer(s,f,kind);return{id:f.id+':'+l,level:l,kind,options:choices,selected:null}}
 function edictText(id){return({ 'mo-hoi-vo-phu':'Vé +40% · phát sóng −15%', 'chieu-hien-dai-si':'Phí mua −30% · lương người hưởng +20%', 'doc-suc-dao-tao':'XP ra sân +35% · thưởng thắng −25%', 'nuoi-quan-du-bi':'XP dự bị +25 điểm% · XP ra sân −20%', 'tich-bac-duong-phu':'Phát sóng +30% · vé −20%', 'danh-nhanh-thang-gon':'Trước 20s: sát thương +25% · sau đó −20%', 'giu-tran-chac-quan':'Sát thương nhận −20% · tốc chạy −25%', 'dut-diem-ke-yeu':'Sát thương +35% khi địch dưới40%HP · còn lại −15%', 'lay-ben-thang-gap':'Từ30s: tốc đánh +25% · trước đó −20%'})[id]||'Bỏ qua'}
 function canStart(s){assert(!['preseason','chest'].includes(s.onboarding?.stage),'Hoàn tất tiền mùa trước');assert(s.phase==='season'&&event(s).kind!=='rest','Tuần này không có trận');assert(lineup(s).length===teamSize(s),'Cần đủ '+teamSize(s)+' người ra sân');assert(lineup(s).every(f=>supported(f)&&!f.travelId&&!f.injury),'Đội có người chưa thể ra sân')}
 function canForfeit(s){
  return s.phase==='season'&&!s.series&&s.progress.firstMatch&&['league','cup'].includes(event(s).kind)
   &&s.roster.filter(f=>supported(f)&&!f.travelId&&!f.injury).length<teamSize(s);
 }
 function startSeries(s,forfeit=false){
  if(forfeit)assert(canForfeit(s),'Chỉ nhận thua khi không đủ người khỏe để thi đấu');
  else canStart(s);
  assert(['league','cup'].includes(event(s).kind),'Tuần này dùng luồng Lôi Đài');if(s.series&&!s.series.settled)return;const fixture=opponentFor(s);assert(!(s.series?.settled&&s.series.id==='series:'+s.season+':'+s.week)&&!s.competition.results[fixture.fixtureId]&&!s.competition.cup?.results?.[fixture.fixtureId],'Cuộc đấu tuần này đã quyết toán');const enemy=clone(aiLine(s.competition.clubs.find(c=>c.id===fixture.opponentId),teamSize(s),s));s.series={id:'series:'+s.season+':'+s.week,kind:event(s).kind,seed:Math.floor(rand(s)*1e9),opponent:enemy,opponentClubId:fixture.opponentId,fixtureId:fixture.fixtureId,fixturePair:fixture.pair,results:[],pending:null,settled:false,createdRevision:s.revision}}
 const cells5=[[0,0],[0,2],[2,0],[2,2],[1,1]],cells7=[[0,0],[0,1],[0,2],[2,0],[2,1],[2,2],[1,1]],cellsBySize={1:[[1,1]],3:[[0,1],[1,1],[2,1]],5:cells5,7:cells7};
 // Đại Hội Chiêu Hiền. Quân mượn chỉ vào roster khi xác nhận chiêu mộ.
 const CH_RULE=R.chieuHien;
 // Cho phép hoàn tất cả kỳ hội đã lưu từ bản cũ ở mùa đầu.
 const chAvailable=s=>s.phase==='season'&&s.week===14&&(s.season>=2||!!s.chieuHien);
 function chRange(s){
  const top=s.roster.filter(supported).map(level).sort((a,b)=>b-a).slice(0,5);
  const mid=Math.round(top.reduce((sum,n)=>sum+n,0)/(top.length||1))||1;
  return [Math.max(1,mid-CH_RULE.levelBelow),Math.min(60,mid+CH_RULE.levelAbove)]
 }
 const chOrder=d=>d.teams[0].length%2?d.order.slice().reverse():d.order;
 const chTeam=(d,k)=>d.teams[k].map(i=>d.pool[i]);
 const chFoe=d=>d.rounds[d.round].find(pair=>pair.includes(0)).find(k=>k!==0);
 function chNextPick(d){
  // Mỗi lượt phát một người cho từng phủ. Dừng ngay trước lượt của người chơi.
  while(d.cursor<40){
   const turn=Math.floor(d.cursor/8),k=d.order[turn%2?7-d.cursor%8:d.cursor%8];
   if(!k)return;
   const own=chTeam(d,k),used=new Set(d.teams.flat()),roleOf=f=>U[f.key].balanceRole;
   const score=f=>{
    const r=roleOf(f),count=own.filter(x=>roleOf(x)===r).length;
    return level(f)+f.marketTalent.potentialAtRoll+rand(d)*4
     +(!count&&r==='TANK'?7:!count&&r==='SUPPORT'?5:!count?3:0)
     -(own.some(x=>x.key===f.key)?8:0)-Math.max(0,count-1)*4
   };
   const choices=d.pool.flatMap((f,i)=>used.has(i)?[]:[{i,n:score(f)}]);
   d.teams[k].push(choices.sort((a,b)=>b.n-a.n)[0].i);d.cursor++
  }
  d.stage='bracket';
  const own=chTeam(d,0),front=f=>U[f.key].balanceRole==='TANK'?0:U[f.key].combatRange<=200?1:2;
  d.grid=Array(9).fill(null);
  own.map((f,i)=>i).sort((a,b)=>front(own[a])-front(own[b])).forEach((i,j)=>d.grid[[2,8,4,0,6][j]]=i)
 }
 function chEnter(s){
  assert(!s.chieuHien&&!s.series&&s.silver>=CH_RULE.fee,'Đã dự hội hoặc không đủ bạc');
  const [lo,hi]=chRange(s),d=s.chieuHien={
   stage:'draft',season:s.season,rngState:Math.floor(rand(s)*4294967295)||1,order:[0,1,2,3,4,5,6,7],
   cursor:0,pool:[],teams:Array.from({length:8},()=>[]),round:0,rounds:[[[0,1],[2,3],[4,5],[6,7]]],
   tactics:Array(5).fill('team'),games:[],scores:[],pending:null,award:null
  };
  s.silver-=CH_RULE.fee;
  for(let i=7;i>0;i--){const j=Math.floor(rand(d)*(i+1));[d.order[i],d.order[j]]=[d.order[j],d.order[i]]}
  for(let i=0;i<48;i++){
   const f=newFighter(s,D.catalog[i%16].unitTypeId,{level:lo+Math.floor(rand(d)*(hi-lo+1)),quality:1+Math.floor(rand(d)*3)});
   f.face=chonMat(f,d.pool,d.pool);d.pool.push(f)
  }
  chNextPick(d)
 }
 function chPrepare(s,d){
  const own=chTeam(d,0),k=chFoe(d),club=s.competition.clubs[k],formation={},personal={};
  own.forEach((f,i)=>{
   const cell=d.grid.indexOf(i);formation[f.id]=[2-cell%3,Math.floor(cell/3)];
   personal[f.id]={behavior:d.tactics[i]}
  });
  const series={id:'chieu-hien:'+s.season+':'+d.round,kind:'chieu-hien',size:5,ownIds:own.map(f=>f.id),
   results:d.games,seed:Math.floor(rand(d)*4294967295),opponent:chTeam(d,k),opponentClubId:club.id,opponentName:club.name};
  const temp={...s,series,roster:own,formation,tactics:{personal,plan:C.battleTactics.defaultPlan},academy:[],tinhThat:null,rngState:d.rngState};
  prepareGame(temp);d.rngState=temp.rngState;d.pending=series.pending
 }
 function chResult(s,d,result){
  assert(d.pending,'Không có ván Đại Hội đang chờ');validateResult(d.pending,result);
  d.games.push({id:d.pending.id,win:result.outcome==='win'});d.pending=null;
  const wins=d.games.filter(x=>x.win).length,losses=d.games.length-wins;
  if(Math.max(wins,losses)<2)return;
  const power=k=>chTeam(d,k).reduce((n,f)=>n+level(f)+f.marketTalent.potentialAtRoll,0);
  const scores=d.rounds[d.round].map(([a,b])=>{
   if(!a)return [wins,losses];
   const x=power(a),y=power(b),pair=[0,0];
   while(Math.max(...pair)<2)pair[rand(d)<x/(x+y)?0:1]++;
   return pair
  });
  d.scores.push(scores);d.stage='result';
  if(wins===2&&d.round<2){
   const next=d.rounds[d.round].map((pair,i)=>pair[scores[i][0]===2?0:1]);
   d.rounds.push(Array.from({length:next.length/2},(_,i)=>next.slice(i*2,i*2+2)));return
  }
  const rank=wins===2?3:d.round,bonus=CH_RULE.prizes[rank];
  s.silver+=bonus;d.award={rank,bonus,xp:0,recruit:null};
  if(rank===1){
   const eligible=s.roster.filter(f=>supported(f)&&level(f)<60);
   eligible.forEach((f,i)=>{
    const n=Math.floor(CH_RULE.xp/eligible.length)+(i<CH_RULE.xp%eligible.length?1:0),before=f.xp;
    grantXp(s,f,n,true);d.award.xp+=f.xp-before
   })
  }
  s.history.unshift({id:'chieu-hien:'+s.season,kind:'chieu-hien',season:s.season,week:14,result:['Tứ kết','Bán kết','Á quân','Vô địch'][rank],reason:'Đại Hội Chiêu Hiền',reward:bonus})
 }
 function chCommand(s,a){
  assert(chAvailable(s)&&!s.series,'Đại Hội mở ở tuần 14 từ mùa 2');
  if(a.op==='enter')return chEnter(s);
  const d=s.chieuHien;
  assert(d&&d.season===s.season&&d.stage!=='done','Đại Hội không còn mở');
  if(a.op==='pick'&&d.stage==='draft'){
   assert(Number.isInteger(a.i)&&d.pool[a.i]&&!d.teams.flat().includes(a.i)&&d.cursor===a.cursor,'Lượt chọn đã thay đổi');
   d.teams[0].push(a.i);d.cursor++;return chNextPick(d)
  }
  if(a.op==='line'&&d.stage==='bracket'){d.stage='line';return}
  if(d.stage==='line'){
   if(a.op==='result')return chResult(s,d,a.result);
   assert(!d.pending,'Đang có ván chưa xong');
   if(a.op==='bracket'){d.stage='bracket';return}
   if(a.op==='play')return chPrepare(s,d);
   assert(Number.isInteger(a.i)&&a.i>=0&&a.i<5,'Chọn quân trong đội');
   if(a.op==='move'){
    assert(Number.isInteger(a.to)&&a.to>=0&&a.to<9,'Ô ngoài sân');
    const at=d.grid.indexOf(a.i);[d.grid[at],d.grid[a.to]]=[d.grid[a.to],a.i];return
   }
   if(a.op==='order'){
    const f=chTeam(d,0)[a.i];
    assert(allowedBehaviors(f.key).includes(a.behavior)&&!['custom','guard'].includes(a.behavior)&&behaviorOpen(f,a.behavior),'Chiến thuật không phù hợp');
    d.tactics[a.i]=a.behavior;return
   }
  }
  if(d.stage==='result'&&a.op==='next'){
   if(!d.award){d.round++;d.games=[];d.stage='bracket'}
   else d.stage=d.award.rank>=2?'reward':'done';
   return
  }
  if(d.stage==='reward'&&['sign','skip'].includes(a.op)){
   if(a.op==='sign'){
    assert(d.teams[0].includes(a.i)&&!d.award.recruit,'Chọn một người đã ra sân');
    const f=clone(d.pool[a.i]),price=d.award.rank===2?CH_RULE.price:0;
    assert(s.roster.length<capacity(s)&&s.silver>=price,'Phủ đầy hoặc thiếu bạc');
    signFighter(s,f,price);s.roster.push(f);s.silver-=price;d.award.recruit=a.i
   }
   d.stage='done';return
  }
  assert(false,'Thao tác Đại Hội không hợp lệ')
 }
 function chValidate(s){
  const d=s.chieuHien;if(!d)return;
  const ok=x=>assert(x,'Dữ liệu Đại Hội Chiêu Hiền không hợp lệ');
  ok(s.week===14&&s.phase==='season'&&d.season===s.season&&['draft','bracket','line','result','reward','done'].includes(d.stage));
  ok(d.pool.length===48&&new Set(d.pool.map(f=>f.id)).size===48&&d.pool.every(f=>supported(f)&&!f.captain));
  d.pool.forEach(f=>cardsOk(f));
  const used=d.teams.flat();
  ok(d.teams.length===8&&used.length===d.cursor&&new Set(used).size===used.length&&used.every(i=>Number.isInteger(i)&&d.pool[i]));
  ok(d.order.slice().sort().join()==='0,1,2,3,4,5,6,7'&&d.teams.every(t=>t.length<=5));
  if(d.stage==='draft')ok(d.cursor<40&&chOrder(d)[d.cursor%8]===0);
  else ok(d.cursor===40&&d.grid.length===9&&d.grid.filter(i=>i!==null).sort().join()==='0,1,2,3,4');
  ok([0,1,2].includes(d.round)&&d.games.length<=3&&d.rounds[d.round].some(p=>p[0]===0));
  if(d.pending){
   const p=d.pending;
   ok(d.stage==='line'&&p.gameIndex===d.games.length&&p.gameIndex<3&&typeof p.token==='string'&&p.teams.length===2);
   p.teams.forEach((team,k)=>{const own=chTeam(d,k?chFoe(d):0);ok(team.length===5&&team.every((u,i)=>u.fighterId===own[i].id&&u.unitTypeId===own[i].key&&!u.captain))})
  }
  if(d.stage==='reward'||d.stage==='done')ok(d.award&&[0,1,2,3].includes(d.award.rank)&&d.award.rank>=(d.stage==='reward'?2:0))
 }



 function prepareGame(s){assert(s.series&&!s.series.settled,'Chưa có cuộc đấu');if(s.series.pending)return;const series=s.series,index=series.results.length;assert(index<(series.single?1:series.kind==='league'?2:3),'Cuộc đấu đã đủ ván');const size=series.size||teamSize(s),own=series.ownIds?series.ownIds.map(id=>s.roster.find(f=>f.id===id)).filter(Boolean):lineup(s);assert(own.length===size,'Đội hình chưa đủ');if(index===0&&!('tinhThatId' in series)){const t=s.roster.find(f=>f.id===s.tinhThat);series.tinhThatId=tinhThatOpen(s)&&t&&supported(t)&&!t.injury&&!own.includes(t)?t.id:null}if(!series.academy)series.academy=s.academy.filter(id=>id&&!own.some(f=>f.id===id));const people=[own,series.opponent],cells=cellsBySize[size],ownCells=lineCells(s,own);series.pending={aiSmart:[1,aiTier(s).smart],aiCoord:[false,aiTier(s).coord],id:series.id+':game:'+index,token:'token:'+Math.floor(rand(s)*1e12),seed:(series.seed+index*997)>>>0,mode:size===7?'7v7':size===5?'5v5':size+'v'+size,size,seriesId:series.id,gameIndex:index,teamNames:[s.name,series.opponentName||s.competition.clubs.find(c=>c.id===series.opponentClubId)?.name||'Đối thủ'],edict:null,edictDefinition:{},teamTactics:[{preset:playPlan(s)},{preset:C.battleTactics.defaultPlan}],teams:people.map((p,side)=>p.map((f,i)=>({fighterId:f.id,unitTypeId:f.key,name:f.name,...(f.face?{face:f.face}:{}),captain:!!f.captain,side,row:(side?cells:ownCells)[i][0],col:(side?cells:ownCells)[i][1],tactics:side?{behavior:'team'}:playTactic(f,s.tactics.personal[f.id]),level:level(f),growthRanks:clone(f.growth),resolvedStats:resolved(f,p),...(isKhe(f)?{heroId:'bui-khe'}:f.heroId==='vd-'+f.key?{heroId:f.heroId}:{}),skillUpgrades:clone(f.upgrades),fx:effects(f).reduce((o,e)=>{for(const[k,v]of Object.entries(e))if(typeof v==='number')o[k]=(o[k]||0)+v;return o},{crit:CRIT_BASE})})))};if(series.kind!=='chieu-hien')for(const [i,u] of series.pending.teams[0].entries())VD.apply(s,own[i],u.resolvedStats,u.fx);
 if(['league','cup','duel','trio'].includes(series.kind)){
  const b=VD.aiBonus(s);
  for(const u of series.pending.teams[1])VD.apply(s,null,u.resolvedStats,u.fx,b);
 }
 aiOrders(series.pending,s.tier,series.results);normalizeRoundOrders(series.pending);if(series.kind==='preseason'){const sc=FD.preseason.enemyStatScale||{};for(const u of series.pending.teams[1])for(const k of ['hp','attack'])if(sc[k]&&Number.isFinite(u.resolvedStats[k]))u.resolvedStats[k]=Math.round(u.resolvedStats[k]*sc[k])} }
 function validateResult(input,result){assert(result&&result.gameId===input.id&&result.token===input.token,'Kết quả không thuộc ván đang chờ');assert(['win','lose'].includes(result.outcome),'Kết quả ván không hợp lệ (ván không có hòa)');const expected=input.teams.flat();assert(Array.isArray(result.units)&&result.units.length===expected.length,'Thiếu kết quả người ra sân');const seen=new Set();for(const f of result.units){const e=expected.find(u=>u.fighterId===f.fighterId&&u.side===f.side);assert(e&&!seen.has(f.fighterId),'ID kết quả không hợp lệ');seen.add(f.fighterId);assert(Number.isFinite(f.hp)&&f.hp>=0&&Number.isFinite(f.maxHpAtStart)&&f.maxHpAtStart===e.resolvedStats.hp&&f.hp<=Math.max(e.resolvedStats.hp,f.maxHp||0)+1,'HP kết quả không hợp lệ')}assert(Number.isFinite(result.elapsed)&&result.elapsed>=0&&result.elapsed<=600,'Thời gian ván không hợp lệ')}
 function cupDecision(results,seed){const wins=[results.filter(r=>r.outcome==='win').length,results.filter(r=>r.outcome==='lose').length];if(wins[0]!==wins[1])return{winner:wins[0]>wins[1]?0:1,reason:'Số ván thắng',wins};const last=results.at(-1),hp=[0,0],max=[0,0];for(const u of last.units){if(u.ghost||u.summon)continue;hp[u.side]+=u.hp;max[u.side]+=u.maxHpAtStart}const cross=hp[0]*max[1]-hp[1]*max[0];if(Math.abs(cross)>Number.EPSILON*8*Math.max(1,Math.abs(hp[0]*max[1]),Math.abs(hp[1]*max[0])))return{winner:cross>0?0:1,reason:'Tỷ lệ HP cuối ván '+results.length,hp,max,wins};return{winner:seed%2,reason:'Bốc thăm đã lưu',seed,hp,max,wins}}
 function recordGame(s,result){const z=s.series;assert(z&&!z.settled,'Cuộc đấu không chờ kết quả');if(z.results.some(r=>r.gameId===result.gameId))return;assert(z.pending,'Không có snapshot ván');validateResult(z.pending,result);const saved=clone(result);
 // Giữ nguyên kết quả cũ không có MVP. Nếu có, tính lại theo cùng luật với cầu nối.
 if(saved.mvpFighterId!=null){
  const winner=saved.outcome==='win'?0:1;
  const damage=u=>Number.isFinite(u.damage)?u.damage:0;
  saved.mvpFighterId=saved.units.filter(u=>u.side===winner).sort((a,b)=>damage(b)-damage(a)||a.fighterId.localeCompare(b.fighterId))[0]?.fighterId??null;
 }
 officialStats(s,z,saved);saved.participantSnapshot=clone(z.pending.teams[0]);if(saved.obs&&(typeof saved.obs!=='object'||JSON.stringify(saved.obs).length>8000))delete saved.obs;const cm=coachMark(s);saved.aiPreset=z.pending.teamTactics?.[1]?.preset;z.results.push(saved);z.pending=null;coachRecord(s,z,saved,cm);const wins=[z.results.filter(r=>r.outcome==='win').length,z.results.filter(r=>r.outcome==='lose').length];if(z.kind==='preseason'){finishPreseason(s);return}if(z.single){z.decision=cupDecision(z.results,z.seed);if(z.decision.reason==='Số ván thắng')z.decision.reason='Hạ hết đối thủ';settleSeries(s);return}// 08/12/2026: ván không hòa. Giải đánh đủ hai ván (1–1 thì hòa); đấu loại ba ván thắng hai.
  if(z.kind==='league'?z.results.length>=2:Math.max(...wins)>=2){z.decision=wins[0]===wins[1]?{winner:null,reason:'Hòa 1–1',wins}:{winner:wins[0]>wins[1]?0:1,reason:z.kind==='league'?'Thắng cả hai ván':'Hai ván thắng',wins};settleSeries(s)} }
 // Separate from official kills, star bonuses and rewards. Only called on first settlement.
 function careerRecord(s,z,f,count){
  const record=f.clubCareer??={};
  const row=record[s.season]??={matches:0,games:0,mvp:0,league:0,cup:0};
  row.matches++;row.games+=count;row[z.kind]++;
  const honors=z.results.filter(g=>g.mvpFighterId===f.id).length;
  row.mvp+=honors;
  if(z.kind==='cup'&&s.week===20&&z.decision.winner===0&&honors)row.hero=true;
 }
 function careerOf(f){
  const years=Object.entries(f.clubCareer||{}).map(([season,r])=>({...r,season:Number(season)}));
  const sum=k=>years.reduce((n,r)=>n+Number(r[k]||0),0);
  const titles=[];
  if(years.some(r=>r.hero))titles.push('Người hùng chung kết');
  if(f.foundedClub&&years.length>=3)titles.push('Công thần khai phủ');
  return {years,titles,matches:sum('matches'),games:sum('games'),mvp:sum('mvp'),promotions:sum('promoted'),cups:sum('champion')};
 }
 function seasonHonors(s,nextTier){
  const final=s.competition.cup?.results['cup:'+s.season+':2:0'];
  for(const f of s.roster){
   const row=f.clubCareer?.[s.season];if(!row)continue;
   if(row.league&&nextTier<s.tier)row.promoted=true;
   if(row.cup&&final?.teams[final.winner]==='player')row.champion=true;
  }
 }
 function settleSeries(s){const z=s.series;assert(z&&!z.settled&&z.decision,'Chưa có kết quả cuộc đấu');const side=['duel','trio'].includes(z.kind),win=z.decision.winner===0,draw=z.decision.winner===null,W=side?winOf(s):R.income.winByTier[s.tier],tier={4:'domestic4',3:'domestic3',2:'domestic2',1:'daiMinh'}[s.tier],n=z.results.length,base=side?(win?C.xp[z.kind].win:C.xp[z.kind].loss):C.xp.baseByCompetitionTier[tier]+(win?C.xp.winBonus:0),participation=new Map(),fallen=new Set();for(const r of z.results)for(const u of r.units.filter(u=>u.side===0)){participation.set(u.fighterId,(participation.get(u.fighterId)||0)+1);if(u.fell)fallen.add(u.fighterId)}
  const effects=facilityEffects(s),academy=z.academy||[z.tinhThatId],eco=side?null:null,fieldGain=(f,count)=>{let g=base*count/n;if(eco==='doc-suc-dao-tao')g*=1+edictDef('economy','doc-suc-dao-tao').benefitRate;if(eco==='nuoi-quan-du-bi')g*=1-edictDef('economy','nuoi-quan-du-bi').penaltyRate;if(!side)g+=z.results.filter(r=>r.mvpFighterId===f.id).length*C.xp.mvpBonus;return g*(1+effects.matchBonus)};
  const fielded=s.roster.filter(f=>participation.get(f.id)&&!f.injury),average=fielded.length?fielded.reduce((v,f)=>v+fieldGain(f,participation.get(f.id)),0)/fielded.length:0,reserveShare=Math.min(1,effects.reserveShare+(eco==='nuoi-quan-du-bi'?edictDef('economy','nuoi-quan-du-bi').benefitPoints:0));
  const xp=[],levelUps=[],injuries=[];for(const f of s.roster){if(f.travelId)continue;const count=participation.get(f.id)||0,lv0=level(f);let gain=count?fieldGain(f,count):academy.includes(f.id)?average*effects.meditationShare:average*reserveShare*(Object.hasOwn(s.vd.treasures,"nieucom")?1.1:1);const bonus=seasonTalentGain(f,count);
 if(count)gain*=bonus.field;else if(academy.includes(f.id))gain*=bonus.study;

 // Sáu trận chính thức đủ điều kiện gần nhất của lần gia nhập này, kể cả qua mùa.
 if(f.age<=23&&!f.injury&&(z.kind==='league'||z.kind==='cup')){
  const h=f.scoutHistory??=[];
  h.push({level:lv0,played:count>0});
  if(h.length>AO.scouting.window)h.shift();
 }
 if(f.injury)gain=0;const xpBefore=f.xp;
 if(gain&&!count&&!academy.includes(f.id)&&level(f)<60){
  const cfg=C.xp.reserveTraining,training=gain*cfg.fraction;
  const t=f.reserveTraining??={xp:0,due:Math.min(20,s.week+cfg.maxWeeks-(Number(f.id.slice(1))||0)%3)};
  t.xp+=training*(1+sumFx(f,'xp'));gain-=training
 }
 if(gain)grantXp(s,f,gain);
 if(count){if(!side&&['league','cup'].includes(z.kind))careerRecord(s,z,f,count);f.apps+=count;f.seasonApps++;if(f.inherited?.lineage&&!side)f.inherited.lineage.matches=(f.inherited.lineage.matches||0)+1}if(fallen.has(f.id)&&rand(s)<Math.max(.01,.05-.01*(s.facilities.dt-1))*mulFx(f,'inj')*TRAITS.physique.injuryChance[traitTier(f,'physique')-1]){const quick=Math.min(1,2*effects.injuryReduction+TRAITS.physique.quickRecovery[traitTier(f,'physique')-1]),[w0,w1]=extra.injuryWeeks;let weeks=w0+Math.floor(rand(s)*(w1-w0+1));if(weeks>w0&&quick>0&&rand(s)<quick)weeks--;f.injury=weeks;f.incurredWeek=s.week;injuries.push(f.id)}
 if(count){
  const defeats=z.results.filter(g=>g.outcome==='lose'&&g.units.some(u=>u.side===0&&u.fighterId===f.id)).length;
  adjustForm(f,-count*extra.playCost-defeats*extra.defeatCost,effects);
 }
 if(level(f)>lv0)levelUps.push({id:f.id,from:lv0,to:level(f)});xp.push({id:f.id,value:f.xp-xpBefore,tinhThat:!count&&academy.includes(f.id)||undefined})}
  let reward=side?(win&&(SA.rewardEachMatch[z.kind]||s.side.cup.winners.length===2)?Math.round(W*SA.rewardWin[z.kind]):0):win?W:0;if(win&&eco==='doc-suc-dao-tao')reward=Math.round(reward*(1-edictDef('economy','doc-suc-dao-tao').penaltyRate));
  // Vé cơ bản cho cả hai sân, một lần mỗi cuộc đấu thực chơi. Kho Phủ chỉ tăng vé sân nhà.
  const home=z.fixturePair?.[0]==='player';
  const ticket=n>0&&!side&&(home||z.fixturePair?.[1]==='player')?R.income.homeTicketsByTier[s.tier]:0;
  const ticketFactor=eco==='mo-hoi-vo-phu'?1+edictDef('economy','mo-hoi-vo-phu').benefitRate:eco==='tich-bac-duong-phu'?1-edictDef('economy','tich-bac-duong-phu').penaltyRate:1;
  const tickets=Math.round(ticket*ticketFactor*(home?effects.homeTicketMultiplier+Math.max(0,...s.roster.filter(f=>participation.get(f.id)).map(f=>sumFx(f,'tk'))):1));
  s.silver+=reward+tickets;
  if(z.kind==='league'){s.league.points+=win?3:draw?1:0;s.league.wins+=win?1:0;s.league.draws+=draw?1:0;s.league.losses+=!win&&!draw?1:0}else if(z.kind==='cup'&&!win)s.cupEliminated=true;PX.sauTran(s,z,participation,win?'thang':draw?'hoa':'thua');if(!side)saveFixtureResult(s,z);s.progress.firstMatch=true;if(s.onboarding)s.onboarding.rookies=[];z.settled=true;z.receipt={id:z.id,kind:z.kind,result:win?'Thắng':draw?'Hòa':'Thua',reason:z.decision.reason,reward,fee:side&&!s.side.cup.winners.length?s.side.fee:0,tickets,xp,levelUps,injuries,wins:z.decision.wins,games:n};z.receipt.replacements=replaceInjured(s);s.history.unshift(clone(z.receipt));if(side)sideAfter(s,win);s.history=s.history.slice(0,80);if(s.coach&&!s.coach.ended&&z.kind==='league'&&(s.season!==CO.season||leagueRound(s)>=CO.guidedSeries))s.coach.ended=true}

 function closeWeek(s,prev){assert(!s.chieuHien||s.chieuHien.stage==='done','Hãy hoàn tất Đại Hội Chiêu Hiền trước khi sang tuần');s.chieuHien=null;assert(!VD.pending(s),'Cần nghe chuyện Vân Du trước');s.vd.guests=s.vd.guests.filter(g=>g.khe);assert(s.phase==='season','Đang nghỉ mùa');const ek=event(s).kind;assert(ek==='rest'||(['duel','trio'].includes(ek)?!!s.side?.receipt:s.series?.settled),'Phải hoàn tất cuộc đấu');finishOtherFixtures(s);settleAdvertising(s);aiWeekly(s);aiShop(s);const w=chargeWages(s),broadcast=Math.round((R.income.broadcastByTier[s.tier])*(null==='mo-hoi-vo-phu'?1-edictDef('economy','mo-hoi-vo-phu').penaltyRate:null==='tich-bac-duong-phu'?1+edictDef('economy','tich-bac-duong-phu').benefitRate:1));s.silver+=broadcast-w;const fx=facilityEffects(s);for(const f of s.roster){if(f.travelId)continue;if(!s.side?.out?.includes(f.id)&&!s.series?.results?.some(g=>g.units.some(u=>u.side===0&&u.fighterId===f.id)))adjustForm(f,fx.restRecovery,fx);if(f.injury&&f.incurredWeek!==s.week)f.injury=Math.max(0,f.injury-1);else if(!f.injury)grantXp(s,f,C.xp.healthyWeek)}for(const c of s.competition.clubs)if(c.id!=='player')for(const f of c.roster)if(f.injury&&f.incurredWeek!==s.week)f.injury=Math.max(0,f.injury-1);
 trainReserves(s);
 trainYouth(s,true);
 PX.hetTuan(s);
 sealLedger(s,prev,w,broadcast);
 if(s.coach&&!s.coach.ended&&(s.season!==CO.season||s.week>=CO.lastGuidedWeek))s.coach.ended=true;
 s.series=null;s.side=null;
 if(s.week===20){
  s.aiMarket.counters=[];const before=s.silver;prepareSummary(s);
  logEntry(s,'Thưởng cuối mùa',s.silver-before);s.lastWeek.closing=s.silver;
 }else{
  s.week++;refreshMarket(s);
  s.ledger={season:s.season,week:s.week,opening:s.silver,entries:[]};
  settleDeals(s);generateOffers(s);
  PX.dauTuan(s);
 }
}
 function quality(f){const development=Math.min(1,(level(f)-1)/59*Object.values(f.growth).reduce((v,r)=>v+C.growth.rankFactors[r],0)/8),potential=Object.values(f.growth).reduce((v,r)=>v+ranks.indexOf(r),0)/16;return Math.min(5,1+Math.floor((C.heritage.strengthWeight*development+C.heritage.potentialWeight*potential)*5))}
 function makeLegacy(s,f){const q=quality(f),chosen=[];if(f.inherited){const card=clone(f.inherited),l=card.lineage||{};if((Array.isArray(l.matches)?l.matches.length:l.matches||0)>=10&&s.season>=(l.firstFullSeason??l.receivedSeason??s.season+1))l.rank=Math.min(5,(l.rank||1)+1);card.lineage=l;chosen.push(card)}const pool=Object.keys(C.heritage.cards);while(chosen.length<3){const k=pick(s,pool);if(chosen.some(c=>c.k===k))continue;chosen.push({t:'hr',k,lineage:{id:'line:'+f.id+':'+s.season+':'+chosen.length,quality:q,rank:1,matches:0,receivedSeason:s.season+1}})}return{teacherId:f.id,name:f.name,teacherXp:f.xp,options:chosen,plan:null,discarded:false}}
 function pendingRetirement(s,f){
  return s.phase==='off'&&!!s.summary&&f?.retirement?.finalSeason===s.season+1&&!f.retirement.extended&&!f.retirement.notified;
 }
 function prepareSummary(s){assert(!s.summary,'Tổng kết đã tồn tại');for(const f of s.roster)creditService(s,f);s.phase='off';s.aiMarket.offers=[];const position=standings(s).findIndex(r=>r.id==='player')+1,nextTier=position<=2?Math.max(1,s.tier-1):position>=7&&s.season>1?Math.min(4,s.tier+1):s.tier,retireIds=[];seasonHonors(s,nextTier);
 for(const f of s.roster){f.age++;if(f.retirement&&f.retirement.finalSeason<=s.season)retireIds.push(f.id);else if(!f.retirement&&(f.age-(f.retireBonus||0))>=40){const p=C.retirement.probabilityByAge[String(Math.min(50,f.age-(f.retireBonus||0)))]??((f.age-(f.retireBonus||0))>=50?1:.1);if((f.age-(f.retireBonus||0))>=50||rand(s)<p)f.retirement={finalSeason:s.season+1,extended:false}}}const award=Math.round((R.income.economyBaseByTier[s.tier])*(Math.max(.5,4-s.league.losses/4)+(R.income.seasonRankBonus[position-1]||0)));s.silver+=award;
 const candidates=[];
 // Chỉ rương và bù quân tối thiểu còn dùng bảng nhân sự cuối mùa.
 {
  const age=18+Math.floor(rand(s)*5);
  const row=C.seasonFighterReward.tierTable.find(r=>r.id===({4:'domestic4',3:'domestic3',2:'domestic2',1:'tong'}[s.tier])),q=weighted(s,row.probabilitiesPercent.map(p=>p/100)),profile=C.seasonFighterReward.qualityDefinition.profiles[C.seasonFighterReward.probabilityQualityOrder[q]],tuples=[];
  for(const a of profile.allowedRanks)for(const b of profile.allowedRanks)for(const c of profile.allowedRanks)for(const d of profile.allowedRanks){const tuple=[a,b,c,d];if(tuple.filter(r=>r===profile.topRank).length>=profile.minimumTopRankCount)tuples.push(tuple)}
  const selected=pick(s,tuples);const [low,high]=row.levelRange;const options={age,level:low+Math.floor(rand(s)*(high-low+1)),talentRarity:row.talentRarityPercent.map(p=>p/100),growth:Object.fromEntries(['THE','LUC','THU','TOC'].map((k,j)=>[k,selected[j]]))};
  const f=newFighter(s,pick(s,Object.keys(U)),options);
  signFighter(s,f,0,s.season+1,1);f.saleHold=C.seasonFighterReward.resale.saleHoldWeeks;
  candidates.push({id:'candidate:'+f.id,f,source:'Thưởng mùa',accepted:false,decision:null});
 }
 const futureSize=nextTier===1&&!demoEnd(nextTier)?7:5;while(s.roster.length-retireIds.length+candidates.length<futureSize){const f=newFighter(s,pick(s,Object.keys(U)),{age:18});candidates.push({id:'candidate:'+f.id,f,source:'Bù quân tối thiểu',accepted:false,decision:null})}s.summary={id:'transition:'+s.season,wageBefore:s.lastWeek?.week===20?s.lastWeek.wage:totalWage(s),nextTier,demoEnd:false,retireIds,candidates,legacies:retireIds.map(fid=>makeLegacy(s,s.roster.find(f=>f.id===fid))),award,chest:false,discardConfirmed:false,committed:false};}
 // Rương cuối mùa: bạc đã vào ngân khố lúc tổng kết, mở rương là nhận đấu sĩ thưởng. Vẫn đổi ý từ chối được trước khi sang mùa.
 const chestFighter=s=>s.summary?.candidates.find(c=>c.f.saleHold);
 function openSeasonChest(s){assert(s.phase==='off'&&s.summary?.chest===false,'Không có rương cuối mùa để mở');s.summary.chest=true;const c=chestFighter(s);c.accepted=true;c.decision='accept'}
 function projection(s){const t=s.summary;assert(t,'Chưa có tổng kết');const inheritanceReceipts=[];const roster=clone(s.roster.filter(f=>!t.retireIds.includes(f.id))).concat(clone(t.candidates.filter(c=>c.accepted).map(c=>c.f)));for(const l of t.legacies){if(!l.plan||l.discarded)continue;const f=roster.find(f=>f.id===l.plan.recipientId);if(!f)continue;f.inherited=clone(l.options[l.plan.index]);f.inherited.lineage.receivedSeason=s.season+1;f.inherited.lineage.matches=0;const beforeXp=f.xp;f.xp=Math.min(xpAt(60),f.xp+legacyXp(s,l));inheritanceReceipts.push({teacherId:l.teacherId,recipientId:f.id,accepted:f.xp-beforeXp,discarded:Math.max(0,legacyXp(s,l)-(f.xp-beforeXp))})}return{roster,inheritanceReceipts,wageBefore:t.wageBefore,wageAfter:totalWage(s,roster,s.season+1,t.nextTier),delta:totalWage(s,roster,s.season+1,t.nextTier)-t.wageBefore,space:capacity(s)-roster.length+(chestFighter(s)?.accepted?1:0),pendingLegacy:t.legacies.filter(l=>!l.plan&&!l.discarded),pendingCandidates:t.candidates.filter(c=>c.decision===null)}}
 function startSeason(s,letters=[]){assert(s.phase==='off'&&s.summary,'Chưa tổng kết');const t=s.summary,p=projection(s);const domestic=t.nextTier===1&&demoEnd(t.nextTier);assert(!p.pendingCandidates.length,'Nhận hoặc từ chối người mới trước khi sang mùa');assert(!p.pendingLegacy.length,'Nhận hoặc xác nhận bỏ di sản còn lại');assert(p.roster.length>= teamSize({tier:t.nextTier,quocTuyen5:domestic}),'Đội mùa tới còn thiếu người');assert(p.space>=-s.roster.filter(f=>f.saleHold&&!f.academyOrigin).length,'Đội mùa tới quá sức chứa');
 assert(Array.isArray(letters),'Thư từ biệt không hợp lệ');
 for(const f of s.roster.filter(f=>t.retireIds.includes(f.id))){
  const former={...clone(f),retiredSeason:s.season};
  const letter=letters.find(x=>x?.fid===f.id);
  if(letter){
   assert(Array.isArray(letter.lines)&&letter.lines.length<=6&&letter.lines.every(x=>typeof x==='string'&&x.length<=800)&&
    (letter.reply==null||typeof letter.reply==='string'&&letter.reply.length<=160),'Thư từ biệt không hợp lệ');
   former.farewell={lines:letter.lines.slice(),reply:letter.reply??null};
  }
  s.retired.push(former);
 }
 const beforeInheritance=new Map();
 for(const receipt of p.inheritanceReceipts)beforeInheritance.set(receipt.recipientId,(beforeInheritance.get(receipt.recipientId)||0)+receipt.accepted);
 s.roster=p.roster;
 for(const c of t.candidates)if(c.accepted&&c.source==='Lò Đào Tạo'){const f=s.roster.find(x=>x.id===c.f.id);if(f)f.academyOrigin=true}
 for(const f of s.roster)if(!f.service)signFighter(s,f,0,s.season+1,1);for(const l of t.legacies)if(l.plan&&!l.discarded){const f=s.roster.find(f=>f.id===l.plan.recipientId),received=p.inheritanceReceipts.find(r=>r.teacherId===l.teacherId)?.accepted||0;for(const c of l.options)s.lineages[c.lineage.id]={ownerId:c.lineage.id===f.inherited.lineage.id?f.id:null,ownerType:c.lineage.id===f.inherited.lineage.id?'fighter':'spent',rank:c.lineage.rank,quality:c.lineage.quality};
 if(beforeInheritance.has(f.id)){
  const from=BQLevel({xp:f.xp-beforeInheritance.get(f.id)});
  for(const [level,kind]of Object.entries(D.config.proposed.cards.milestones))if(+level>from&&+level<=BQLevel(f)&&!f.choices[level])f.choices[level]=makeChoice(s,f,+level,kind);
  beforeInheritance.delete(f.id);
 }
 l.receipt={recipientId:f.id,xp:received};const retired=s.retired.find(g=>String(g.id)===String(l.teacherId));if(retired)retired.inheritedTo={...l.receipt,recipientName:f.name,card:cardName(l.options[l.plan.index])}}s.lastTransition={id:t.id,wage:p.wageAfter,retired:t.retireIds,newIds:t.candidates.filter(c=>c.accepted).map(c=>c.f.id),legacies:clone(t.legacies)};s.lastSeasonStandings=standings(s);const promoted=t.nextTier===s.tier-1?s.aiMarket.upper:null;s.season++;if(s.vd.scarfSeason<=s.season){s.vd.treasures.khando=null;delete s.vd.scarfSeason};s.tier=t.nextTier;if(domestic)s.quocTuyen5=true;else delete s.quocTuyen5;s.progress.bestTier=Math.min(s.progress.bestTier,s.tier);s.aiMarket={season:s.season,clubs:{},offers:[],listings:[],upper:{}};s.teaching={};s.week=1;s.phase='season';s.summary=null;s.league={points:0,wins:0,draws:0,losses:0};s.cupEliminated=false;for(const f of s.roster){f.seasonApps=0;f.form=0}initEdicts(s);autoLine(s);competition(s);if(promoted)bringRecruits(s,promoted);for(const c of s.competition?.clubs||[])if(c.id!=='player')for(const f of c.roster||[])f.form=0;refreshMarket(s);generateOffers(s);assert(totalWage(s)===p.wageAfter,'Lương thực nhận khác dự toán')}const BQLevel=level;
 function cardsOk(f){assert(f?.face===undefined||Number.isInteger(f.face)&&f.face>=1&&f.face<=FACE_COUNT,'Số khuôn mặt không hợp lệ');assert(f.form==null||Number.isFinite(f.form)&&Math.abs(f.form)<=extra.formLimit,'Phong độ không hợp lệ');assert(TRAIT_KEYS.every(k=>f[k]==null||Number.isInteger(f[k])&&f[k]>=1&&f[k]<=5),'Thể trạng/Tâm lý không hợp lệ');if(f?.baseDelta)assert(Object.entries(f.baseDelta).every(([k,v])=>Object.hasOwn(labels,k)&&Number.isInteger(v)&&Math.abs(v)<=policy.baseSpreadPercent),'Chỉ số gốc không hợp lệ');if(f?.careerKills!==undefined)assert(Number.isSafeInteger(f.careerKills)&&f.careerKills>=0,'Số mạng hạ không hợp lệ');if(!f||typeof f!=='object'||f.statCards===undefined)return;assert(Array.isArray(f.statCards),'Thẻ chỉ số không hợp lệ');for(const c of f.statCards)assert(c&&typeof c==='object'&&!Array.isArray(c)&&typeof c.stat==='string'&&Number.isFinite(c.value)&&(c.flat===undefined||typeof c.flat==='boolean'),'Thẻ chỉ số save hỏng')}
 // Bản lưu nhập từ tệp có thể do người khác gửi: đổi ký tự mã HTML sang ký tự nhìn giống, để tên không chạy thành mã.
 const CHU_LANH={'<':'‹','>':'›','"':'”',"'":'’','`':'‘','&':'＆'};
 function importSave(v){const lanh=t=>t.replace(/[<>"'`&]/g,c=>CHU_LANH[c]),di=x=>typeof x==='string'?lanh(x):Array.isArray(x)?x.map(di):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,y])=>[lanh(k),di(y)])):x;return validate(di(v))}
 // Khuôn mặt: mỗi người một số 1..34, ghi một lần rồi giữ suốt sự nghiệp. Chỉ là hình, không tốn lượt bốc seed.
 // tre: mặt trẻ, cho người dưới 25. gia: có râu hoặc tóc bạc, cho người từ 35. bac: tóc bạc hoặc râu dài, không dùng cho người dưới 35.
 const MAT_NAM={tre:[1,2,3,4,8,11,13,15],gia:[5,6,9,10,12,14,16],bac:[10,12,14,16]},MAT_NU={tre:[1,2,3,4,8,9,10,13,16],gia:[7,12,15],bac:[12]},MAT={
  codong:MAT_NU,thanco:MAT_NU,
  songkiem:{tre:[2,3,7,8,9,11,13,15],gia:[5,6,10,12,14],bac:[6]},
  thanhdong:{tre:[3,6,8,10,14],gia:[1,4,5,7,9,11,12,15,16],bac:[5,7,9,11,16]},
  thaythuoc:{tre:[3,5,7,10,12,14],gia:[1,2,4,6,8,9,11,13,15,16],bac:[2,4,6,8,9,11,13,15]},
  giaodai:{...MAT_NAM,tre:[1,2,3,4,8,11,15],gia:[5,6,7,9,10,12,14,16]},
  hoaho:{...MAT_NAM,tre:[1,2,3,4,8,11,15],gia:[5,6,7,9,10,12,14,16]},
  khienmay:{...MAT_NAM,gia:[5,6,7,9,10,12,14,16]}
 };
 // Hai trang mới, mỗi trang 3 hàng theo tuổi. Giữ cách phân nhóm của 16 ảnh đầu.
 const FACE_COUNT=34,matTheoTuoi=new Map();
 function faceGroups(key){
  if(!matTheoTuoi.has(key)){
   const old=MAT[key]||MAT_NAM;
   const tre=[...old.tre,17,18,19,26,27,28],gia=[...old.gia,23,24,25,32,33,34];
   const trung=Array.from({length:16},(_,i)=>i+1).filter(n=>!old.bac.includes(n));
   matTheoTuoi.set(key,{tre,trung:[...trung,20,21,22,29,30,31],gia,bac:[...old.bac,23,24,25,32,33,34]});
  }
  return matTheoTuoi.get(key);
 }
 function chonMat(f,doi,all){
  const N=faceGroups(f.key),nhom=f.age<25?N.tre:f.age>=35?N.gia:N.trung;
  const dem=(list,n)=>list.reduce((v,g)=>v+(g!==f&&g.key===f.key&&g.face===n),0),dau=[...f.key+f.id].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%nhom.length;
  // Ít trùng nhất trong đội, rồi ít trùng nhất trong cả giải, rồi tới thứ tự theo mã người.
  return nhom.map((_,i)=>nhom[(dau+i)%nhom.length]).map((n,i)=>[dem(doi,n),dem(all,n),i,n]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2])[0][3];
 }
 function ganMat(s){
  const nguoi=a=>(Array.isArray(a)?a:[]).map(x=>x?.f||x).filter(f=>f&&typeof f==='object'&&f.growth&&supported(f)&&!isKhe(f));
  // Người trong phủ và người có thể về phủ tính chung một đội, nên tuyển ai về cũng khác mặt người cùng loại.
  const doi=[[s.roster,s.market,s.onboarding?.rookies,s.vd?.guests,s.summary?.candidates,[s.youth?.offer]].flatMap(nguoi),...(s.competition?.clubs||[]).map(c=>nguoi(c?.roster)),nguoi(s.series?.opponent),nguoi(s.aiMarket?.offers),nguoi(s.retired)],all=doi.flat();
  if(!all.some(f=>f.face===undefined))return s;
  const mat=new Map(all.filter(f=>f.face!==undefined).map(f=>[f.id,f.face]));
  for(const d of doi)for(const f of d)if(f.face===undefined){f.face=mat.get(f.id)??chonMat(f,d,all);mat.set(f.id,f.face)}
  const van=[...(s.series?.pending?.teams||[]).flat(),...(s.series?.results||[]).flatMap(r=>r?.participantSnapshot||[])];
  for(const u of van)if(u&&u.face===undefined&&mat.has(u.fighterId))u.face=mat.get(u.fighterId);
  return s;
 }
 function validate(s){ensure(s);chValidate(s);
 assert(Number.isSafeInteger(s.paidRefreshes)&&s.paidRefreshes>=0,'Save hỏng số liệu');
 if(Array.isArray(s.market)&&s.facilities){
  const ids=new Set();
  for(const o of s.market)if(o?.hold){
   const {price,deposit,until}=o.hold;
   assert(Number.isSafeInteger(price)&&price>=1&&deposit===Math.max(1,Math.round(price*terms.depositPercent/100))&&
    Number.isSafeInteger(until)&&until>=marketWeek(s)&&until<=marketWeek(s)+holdTerms(s).weeks&&
    !ids.has(o.id)&&!s.roster.some(f=>f.id===o.f.id),'Save hỏng số liệu');
   ids.add(o.id);
  }
  assert(ids.size<=holdTerms(s).slots,'Save hỏng số liệu');
 }
 for(const f of s.roster||[])if(f?.acquisition?.wages!=null)
  assert(Number.isSafeInteger(f.acquisition.wages)&&f.acquisition.wages>=0,'Save hỏng số liệu');
 const upper=s.aiMarket.upper??{},signed=new Set();
 for(const [id,roster] of [...Object.entries(upper),...Object.entries(s.aiMarket.elite??{})]){
  const recruit=roster?.[0];
  assert(Array.isArray(roster)&&roster.length===1&&recruit?.id&&supported(recruit)&&
   guestBuyers(s).some(c=>c.localId===id&&c.roster===roster)&&!signed.has(recruit.id)&&
   !s.roster.some(f=>f.id===recruit.id)&&!s.competition.clubs.some(c=>c.roster?.some(f=>f.id===recruit.id)),'Save hỏng số liệu');
  cardsOk(recruit);signed.add(recruit.id);
 }
 const listings=s.aiMarket.listings??[];
 assert(Array.isArray(listings)&&new Set(listings.map(l=>l.fid)).size===listings.length&&listings.every(l=>
  Number.isSafeInteger(l.price)&&l.price>0&&Number.isInteger(l.start)&&Number.isInteger(l.until)&&
  l.start>=1&&l.start<=l.until&&l.until<=20&&l.until-l.start<=2&&s.roster.some(f=>f.id===l.fid)),'Save hỏng số liệu');
 const y=s.youth,o=y?.offer;
 assert(Number.isInteger(y?.elapsed)&&y.elapsed>=0&&y.elapsed<YOUTH.weeks[s.facilities.ldt-1]&&
  (o===null||Number.isInteger(o?.left)&&o.left>0&&o.left<=YOUTH.decisionWeeks&&o.f?.id&&supported(o.f)&&
   !s.roster.some(f=>f.id===o.f.id)&&o.f.xp===0&&potential(o.f)>=1&&D.talents[o.f.talent]&&D.talents[o.f.talent2]),'Save hỏng số liệu');
 if(!s?.series?.pending&&Array.isArray(s?.roster))for(const f of [...(s.roster||[]),...(s.vd?.guests||[]).map(x=>x.f)])if(isKhe(f)&&!f.heroId){
   f.heroId='bui-khe';
   const rng={rngState:s.rngState};f.upgrades={};
   for(const c of Object.values(f.choices||{}))if(CARD_SLOT[c.kind]){
     c.selected=null;delete c.rerolled;delete c.rerollCost;c.options=makeChoice(rng,f,c.level,c.kind).options
   }
 }
 assert(s&&s.schemaVersion===VERSION&&s.rulesVersion===D.version,'Phiên bản save chưa được hỗ trợ');assert(Number.isInteger(s.revision)&&s.revision>=0&&Number.isFinite(s.silver),'Save hỏng số liệu');assert(Number.isInteger(s.season)&&s.season>0&&s.week>=1&&s.week<=20,'Lịch save không hợp lệ');assert(Array.isArray(s.roster)&&Array.isArray(s.market)&&Array.isArray(s.lineup)&&Array.isArray(s.history)&&Array.isArray(s.retired),'Save thiếu danh sách');assert(['season','off'].includes(s.phase)&&s.edicts&&s.facilities,'Save thiếu trạng thái');assert(s.competition&&Array.isArray(s.competition.clubs)&&s.competition.clubs.length===8&&Array.isArray(s.competition.rounds)&&s.competition.rounds.length===14&&s.competition.results,'Save thiếu lịch giải');assert(new Set(s.competition.clubs.map(c=>c.id)).size===8&&s.competition.clubs.some(c=>c.id==='player'),'Danh tính giải không hợp lệ');for(const k of buildings)assert(Number.isInteger(s.facilities[k])&&s.facilities[k]>=1&&s.facilities[k]<=5,'Cấp cơ sở save không hợp lệ');{const o=s.onboarding,n=FD.preseason.matches.length;assert(o&&OB_STAGES.includes(o.stage)&&OB_STEPS.includes(o.step)&&typeof o.enabled==='boolean'&&typeof o.chestOpened==='boolean'&&(o.rookieBought===null||typeof o.rookieBought==='string')&&o.preseason&&Number.isInteger(o.preseason.index)&&o.preseason.index>=0&&o.preseason.index<=n&&(o.stage!=='preseason'||o.preseason.index<n)&&Array.isArray(o.preseason.results)&&Array.isArray(o.rookies)&&o.rookies.every(r=>r&&typeof r.id==='string'&&r.f&&U[r.f.key]),'Save hỏng trạng thái hướng dẫn');assert(s.series?.kind!=='preseason'||o.stage==='preseason','Save hỏng trạng thái hướng dẫn: ván tập ngoài tiền mùa')}{const c=s.coach;assert(c&&typeof c==='object'&&typeof c.active==='boolean'&&typeof c.ended==='boolean'&&c.marks&&typeof c.marks==='object'&&c.topics&&typeof c.topics==='object'&&c.skips&&typeof c.skips==='object','Save hỏng trạng thái Quân Sư');c.once??={}}{const q=s.quest;assert(q===null||q&&Number.isInteger(q.step)&&q.step>=0&&q.step<=MQ.steps.length&&q.tips&&typeof q.tips==='object'&&(q.chest===null||q.step===MQ.steps.length&&typeof q.chest?.fighterId==='string'),'Save hỏng nhiệm vụ chính')}if(s.phase==='off')assert(s.summary&&Array.isArray(s.summary.candidates)&&Array.isArray(s.summary.legacies),'Save thiếu tổng kết');{const chk=(a,g=x=>x)=>{if(Array.isArray(a))for(const x of a)cardsOk(g(x))};chk(s.roster);chk(s.market,x=>x?.f);chk(s.retired);chk(s.competition.clubs.flatMap(c=>Array.isArray(c?.roster)?c.roster:[]));chk(s.summary?.candidates,x=>x?.f);chk(s.onboarding.rookies,x=>x?.f)}const lineageIds=new Set(),ids=new Set();for(const f of s.roster){assert(typeof f.id==='string'&&!ids.has(f.id),'Save trùng danh tính');ids.add(f.id);const service=f.service;assert(service.last===s.season-(s.phase==='season'?1:0)&&service.completed===Math.max(0,service.last-service.joined+Number(service.week===1))&&Number.isInteger(service.completed)&&service.completed>=0&&service.completed<=s.season-(s.phase==='season'?1:0)&&Number.isInteger(service.joined)&&service.joined>=1&&service.joined<=s.season+(s.phase==='off'?1:0)&&Number.isInteger(service.week)&&service.week>=1&&service.week<=20,'Thâm niên không hợp lệ');assert(Number.isInteger(f.age)&&f.age>=0&&Array.isArray(f.statCards)&&f.upgrades&&typeof f.upgrades==='object'&&f.choices&&typeof f.choices==='object','Save thiếu dữ liệu người');if(f.inherited?.lineage?.id){assert(!lineageIds.has(f.inherited.lineage.id),'Save có bản sao dòng truyền');lineageIds.add(f.inherited.lineage.id)}assert(Number.isFinite(f.xp)&&f.xp>=0&&f.xp<=xpAt(60),'XP save không hợp lệ');assert(['THE','LUC','THU','TOC'].every(k=>ranks.includes(f.growth[k])),'Hạng tăng trưởng không hợp lệ')}replaceInjured(s);assert(new Set(s.lineup).size===s.lineup.length&&s.lineup.every(id=>ids.has(id)),'Đội hình save không hợp lệ');if(s.series){assert(Array.isArray(s.series.results)&&s.series.results.length<=3&&new Set(s.series.results.map(r=>r.gameId)).size===s.series.results.length,'Save cuộc đấu không hợp lệ');if(s.series.pending){const p=s.series.pending;assert(p.gameIndex<(s.series.single?1:3)&&p.gameIndex===s.series.results.length&&typeof p.token==='string'&&p.seriesId===s.series.id,'Save chứa ván vượt giới hạn');const size=p.size||(p.mode==='7v7'?7:5);assert([1,3,5,7].includes(size)&&Array.isArray(p.teams)&&p.teams.length===2&&p.teams.every(t=>t.length===size),'Snapshot thiếu người')}}VD.check(s);PX.check(s);return ganMat(s)}
 // Mỗi phủ lưu biên nhận cùng phần thưởng, không nhận lại khi tải save.
 const rankBonus=pos=>Number.isInteger(pos)&&pos>=1&&pos<=10?['doimenh','tiemnang2','chieuhien',...(pos<=3?['homenh']:[])]:[]
 const rankTiers=[
  {top:1,silver:3000,count:10,grade:'SSSS'},
  {top:2,silver:2200,count:8,grade:'SSSA'},
  {top:3,silver:1800,count:7,grade:'SSAA'},
  {top:10,silver:1200,count:5,grade:'SAAA'},
  {top:50,silver:800,count:3,grade:'AAAA'},
  {top:Infinity,silver:400,count:2,grade:null}
 ]
 function rankGift(state,r){
  const s=ensure(clone(state))
  if(s.receipts[r.id])return s
  if(r.grade){
   assert(s.roster.length+heldBids(s).length<capacity(s),'Cần một chỗ trống trong phủ. Rương vẫn còn.')
   const growth=Object.fromEntries(['THE','LUC','THU','TOC'].map((k,i)=>[k,r.grade[i]]))
   const f=newFighter(s,r.key,{level:1,growth,excludeTalents:['thien_menh']})
   for(const k of Object.keys(f.baseDelta))f.baseDelta[k]=0
   signFighter(s,f,0);s.roster.push(f)
  }
  for(const k of r.items)s.vd.items[k]=(s.vd.items[k]||0)+1
  s.silver+=r.silver
  s.receipts[r.id]={revision:++s.revision}
  return validate(s)
 }


 function redeemGift(s,input){
  const code=String(input||'').trim().toUpperCase(),key='gift:'+code;
  assert(!s.receipts[key],'Phủ đã nhận mã này.');
  const reward={revision:s.revision+1};
  switch(code){
   case 'GS500':
    reward.silver=500;s.silver+=reward.silver;break;
   case 'GSKHO':{
    const T=globalThis.GSVanDuData.P.thuoc;
    reward.item=pick(s,Object.keys({...T.thuong,...T.quy}).filter(k=>k!=='phongan'));
    const items=s.vd.items;
    items[reward.item]=(items[reward.item]||0)+1;
    break;
   }
   case 'GSANHTAI':{
    assert(s.roster.length+heldBids(s).length<capacity(s),'Cần một chỗ trống trong phủ. Mã vẫn còn hiệu lực.');
    const f=newFighter(s,pick(s,Object.keys(U)),{level:1,growth:{THE:'B',LUC:'B',THU:'B',TOC:'B'},excludeTalents:['thien_menh']});
    for(const k of Object.keys(f.baseDelta))f.baseDelta[k]=0;
    signFighter(s,f,0);s.roster.push(f);reward.fighterId=f.id;
    break;
   }
   default:throw Error('Mã quà tặng không hợp lệ.');
  }
  s.receipts[key]=reward;
 }
 function command(state,action){const s=ensure(clone(state));assert(!/^(tieu-an|phu-chu|gift):/.test(String(action.id)),'Mã dành riêng cho truyện');if(action.id&&s.receipts[action.id])return s;assert(action.expectedRevision===undefined||action.expectedRevision===s.revision,'Dữ liệu đã thay đổi, tải lại trước khi xác nhận');const f=id=>s.roster.find(f=>f.id===id);if(['sell','teach','teach-preview','place','personal-tactic'].includes(action.type))for(const id of [action.fid,action.teacherId,action.recipientId])assert(!f(id)?.travelId,'Người đang đi Vân Du');
 assert(!sideOpen(s)||SIDE_ACTIONS.includes(action.type),'Đánh xong Lôi Đài rồi mới làm việc khác');
 if(VD.pending(s))assert(action.type==='van-du'||action.type==='tieu-an'||action.type==='phu-chu-skip','Cần nghe chuyện Vân Du trước');
 switch(action.type){case'youth':decideYouth(s,action);break;case'gift-code':redeemGift(s,action.code);break;case'chieu-hien':chCommand(s,action);break;case'van-du':{const rng=s.rngState;s.rngState=VD.pending(s)?.seed||s.vd.rngState;VD.handle(s,action);s.rngState=rng;PX.sauVanDu(s,state);break}case'auto':assert(!s.series?.pending,'Hoàn tất ván trước khi xếp lại đội');autoLine(s);break;case'lineup':assert(!s.series?.pending,'Đang có ván chưa xong');assert((action.ids.length===teamSize(s)||(action.allowPartial===true&&action.ids.length>0&&action.ids.length<teamSize(s)))&&new Set(action.ids).size===action.ids.length,'Đội hình sai số người hoặc trùng đấu sĩ');assert(!action.ids.some(id=>f(id)?.injury>0),'Người bị thương chưa thể vào đội ra sân, chờ khỏi hẳn');assert(action.ids.every(id=>f(id)&&supported(f(id))&&!f(id).travelId&&!f(id).injury),'Người chưa thể ra sân');s.lineup=action.ids.slice();break;case'edict':throw Error('Chiếu chỉ đã bỏ khỏi game');case'buy':{assert(!s.series||s.series.settled,'Hoàn tất cuộc đấu trước khi tuyển');assert(tradingOpen(s),'Mua bán mở sau trận đầu tiên');const offer=s.market.find(o=>o.id===action.offerId),q=quote(s,offer);assert(q.space>0,'Đội đã đầy');assert(s.silver>=q.purchaseCost,'Không đủ bạc');s.silver-=q.purchaseCost;signFighter(s,q.candidate,q.price,s.phase==='off'?s.season+1:s.season,s.phase==='off'?1:s.week);s.roster.push(q.candidate);s.market=s.market.filter(o=>o!==offer);break}case'sell':{assert(!s.series||s.series.settled,'Hoàn tất cuộc đấu trước khi bán');assert(tradingOpen(s),'Mua bán mở sau trận đầu tiên');const a=f(action.fid);assert(a,'Người không còn');assert(!saleWait(s,a),saleWaitText(s,a));assert(!s.summary?.retireIds.includes(a.id),'Người này đã chốt giải nghệ; giữ thêm trước nếu muốn bán');if(a.inherited?.lineage?.id)s.lineages[a.inherited.lineage.id]={ownerType:'sold',ownerId:a.id};assert(s.roster.length>teamSize(s),'Không bán dưới số quân tối thiểu');const price=sellPrice(s,a);assert(price>0&&(action.expectedPrice==null||action.expectedPrice===price),'Giá bán đã thay đổi');const gross=Math.max(1,Math.round(value(s,a)*marketRules.quick));
 s.transferReceipts.push({id:'quick:'+s.revision,fighterId:a.id,fighterName:a.name,clubId:null,price,gross,fee:gross-price,
  balance:transferBalance(s,a,price),season:s.season,week:s.week,direction:'out'});
 s.silver+=price;s.roster=s.roster.filter(g=>g!==a);s.lineup=s.lineup.filter(id=>id!==a.id);if(s.tinhThat===a.id)s.tinhThat=null;s.aiMarket.offers=s.aiMarket.offers.filter(o=>o.fighterId!==a.id);delete s.teaching[a.id];if(s.summary){s.summary.wageBefore=state.summary.wageBefore;}if(s.summary)for(const l of s.summary.legacies)if(l.plan?.recipientId===a.id)l.plan=null;break}case'upgrade':{assert(!s.series||s.series.settled,'Hoàn tất cuộc đấu trước khi nâng cơ sở');const k=action.key;assert(buildings.includes(k),'Cơ sở không hợp lệ');const l=s.facilities[k];assert(l<5,'Cơ sở đã tối đa');assert(l<facilityCap(s,k),'Chưa có quyền nâng lên cấp '+(l+1)+' (tiến trình mở khóa)');const cost=D.config.inherited.facilities.upgradeCosts[k][l-1];assert(s.silver>=cost,'Không đủ bạc');s.silver-=cost;s.facilities[k]++;if(k==='ldt')trainYouth(s,false);break}case'choice':{const a=f(action.fid),c=a?.choices[action.level];assert(c&&c.selected===null&&c.options[action.index],'Lựa chọn không còn');const o=c.options[action.index];if(o.type==='stat')a.statCards.push(clone(o));else {
  assert((a.upgrades[o.id]||0)+1===o.rank,'Bậc thẻ không hợp lệ');
  a.upgrades[o.id]=o.rank;
  const card=cardOf(a,o.id);
  if(card.th)reofferSlot(s,a,c.kind);
  else for(const other of Object.values(a.choices)){
   if(other===c||other.selected!==null||other.kind!==c.kind)continue;
   const same=other.options.find(x=>x.id===o.id);
   if(!same)continue;
   if(o.rank<card.maxRank)same.rank=o.rank+1;
   else other.options=makeChoice(s,a,other.level,other.kind).options;
  }
 }c.selected=action.index;VD.pickNext(s,a);break}case'forfeit':{
  assert(action.confirmed===true,'Cần xác nhận nhận thua');
  startSeries(s,true);
  s.series.decision={winner:1,wins:[0,2],reason:'Xử thua do thiếu người khỏe'};
  settleSeries(s);
  break;
 }case'series':startSeries(s);prepareGame(s);break;case'next-game':canStart(s);prepareGame(s);break;case'result':recordGame(s,action.result);break;case'week':closeWeek(s,state);break;case'candidate':{assert(s.phase==='off','Chưa tổng kết');const a=s.summary.candidates.find(c=>c.id===action.candidateId);assert(a,'Người mới không còn');a.accepted=!!action.accept;a.decision=action.accept?'accept':'decline';if(!a.accepted)for(const l of s.summary.legacies)if(l.plan?.recipientId===a.f.id)l.plan=null;assert(!a.accepted||projection(s).space>=0,'Đội mùa tới đã đầy');break}case'season-chest':openSeasonChest(s);break;case'legacy':{const l=s.summary?.legacies.find(l=>l.teacherId===action.teacherId);assert(l&&!l.discarded&&l.options[action.index],'Di sản không còn');const recipient=projection(s).roster.find(f=>f.id===action.recipientId);assert(recipient,'Người nhận không có trong đội mùa tới');assert(!s.summary.legacies.some(x=>x!==l&&x.plan?.recipientId===recipient.id),'Người này đã nhận di sản khác');assert(!recipient.inherited||action.replaceConfirmed,'Cần xác nhận thay thẻ di sản');l.plan={recipientId:recipient.id,index:action.index};break}case'discard-legacy':{assert(action.confirmed,'Cần xác nhận bỏ di sản');for(const l of s.summary.legacies)if(!l.plan)l.discarded=true;break}case'nominate-heir':{
 const teacher=f(action.fid),r=teacher?.retirement;
 assert(s.phase==='season'&&r?.finalSeason===s.season&&(!s.series||s.series.settled),'Chỉ chọn người kế tục trong mùa cuối, ngoài trận');
 if(action.recipientId===null)delete r.successorId;
 else{
  const heir=f(action.recipientId);
  assert(heir&&supported(heir)&&heir!==teacher&&heir.retirement?.finalSeason!==s.season,'Người kế tục phải còn ở phủ mùa tới');
  assert(!s.roster.some(x=>x!==teacher&&x.retirement?.successorId===heir.id),'Đã được người khác chỉ định');
  r.successorId=heir.id;
 }
 break
}case'retirement-notice':{
 const a=f(action.fid);
 assert(pendingRetirement(s,a),'Không còn lời cáo lui');
 a.retirement.notified=true;break
}case'extend':{assert(!s.series||s.series.settled,'Hoàn tất cuộc đấu trước khi giữ thêm');const a=f(action.fid);assert(a?.retirement&&!a.retirement.extended,'Không giữ thêm được');const fee=4*wage(s,a);assert(s.silver>=fee,'Không đủ bạc');s.silver-=fee;if(a.acquisition)a.acquisition.paid+=fee;a.retirement.extended=true;a.retirement.finalSeason++;if(s.summary){s.summary.retireIds=s.summary.retireIds.filter(id=>id!==a.id);s.summary.legacies=s.summary.legacies.filter(l=>l.teacherId!==a.id);assert(projection(s).space>=0,'Đội mùa tới đã đầy, từ chối bớt người mới trước')}break}case'start-season':
  startSeason(s,action.letters);
  if(s.season===3)s.receipts['tieu-an:open']={revision:s.revision+1};
  if(s.season===4)s.receipts['phu-chu:open']={revision:s.revision+1};
  break;
 case'phan-xu':
  assert(s.phase==='season','Đang nghỉ mùa');
  PX.ap(s,action.cach);
  break;
 case'phu-chu-skip':
  assert(s.phase==='season'&&s.season===4&&s.week===1&&s.receipts['phu-chu:open'],'Chưa đến cảnh Phủ chủ xuất trận');
  if(s.receipts['phu-chu:seen'])return s;
  s.receipts['phu-chu:seen']={revision:s.revision+1};
  break;
 case'tieu-an':{
  const r=s.receipts;
  assert(s.season===3&&s.phase==='season'&&r['tieu-an:open'],'Chưa đến đoạn Tiều Ẩn cáo lão');
  assert((s.week===1&&action.op==='gift')||(s.week===2&&action.op==='week2'&&r['tieu-an:gift']),'Sai tuần truyện');
  const key='tieu-an:'+action.op;
  if(r[key])return s;
  r[key]={revision:s.revision+1};
  break
 }case'scout':s.scout=cleanRequest(action.request);break;case'alert-config':{
 assert(s.facilities.tb>=policy.alertLevel,'Thám Báo cần cấp 4');
 assert([4,5].includes(action.min)&&(!action.role||Object.hasOwn(roles,action.role)),'Bộ lọc không hợp lệ');
 s.scoutAlert={enabled:!!action.enabled,min:action.min,role:action.role||''};break}
 case'rescue':assert(canRescue(s),'Quân sư chỉ giúp một lần, khi bạc xuống âm');s.rescued=true;s.silver+=RESCUE;break;
 case'market-hold':holdOffer(s,action);break;
 case'market-refresh':{
  assert(s.phase==='season'&&(!s.series||s.series.settled),'Hoàn tất cuộc đấu trước');
  if(action.ticket!==undefined){
   const k=action.ticket
   assert(s.progress.firstMatch&&!s.chieuHien?.pending,'Chợ chưa mở')
   assert((k==='thambao'||k==='chieuhien')&&s.vd.items[k]>0,'Không còn lệnh này')
   s.vd.items[k]--
   refreshMarket(s,true,k==='chieuhien')
  }else{
   const fee=refreshFee(s)
   assert(action.expectedPrice==null||action.expectedPrice===fee,'Báo giá đã thay đổi')
   assert(s.silver>=fee,'Không đủ bạc làm mới Chợ')
   s.silver-=fee
   s.paidRefreshes++
   refreshMarket(s,true)
  }
  break;
 }case'sale-list':case'sale-unlist':listSale(s,action);break;case'league-counter':acceptCounter(s,action);break;case'league-bid':case'league-sale':queueDeal(s,action);break;case'scout-order':{const P=RN.paidScout;assert(s.phase==='season','Tìm người làm trong mùa giải');assert(!s.scoutOrder,'Đã có lệnh tìm người đang chờ');assert(Object.values(U).some(u=>u.roleId===action.role),'Vai không hợp lệ');assert(s.silver>=P.silverCost,'Cần '+P.silverCost+' bạc');s.silver-=P.silverCost;s.scoutOrder={role:action.role,season:s.season,week:s.week,cost:P.silverCost};break}case'ai-offer':{assert(s.phase==='season','Đề nghị đã hết hạn');assert(!s.series||s.series.settled,'Hoàn tất cuộc đấu trước');const o=s.aiMarket.offers.find(o=>o.id===action.offerId);assert(o&&o.season===s.season&&o.expiresWeek>=s.week,'Đề nghị không còn');s.aiMarket.offeredWeek=s.week;s.aiMarket.offers=s.aiMarket.offers.filter(x=>x!==o);if(action.accept){const person=f(o.fighterId);assert(person,'Người không còn');transferToAi(s,o,action.expectedPrice)}else{(s.aiMarket.declined??={})[o.fighterId]=s.week}break}case'teach-preview':assert(s.phase==='season','Đang nghỉ mùa');teachOffer(s,action.teacherId);break;case'teach':teach(s,action);break;case'tinh-that':{
  assert(!s.series||s.series.settled,'Hoàn tất cuộc đấu trước');
  const id=action.fid,slot=action.slot??(id===null?s.academy.indexOf(s.tinhThat):s.academy.indexOf(null));
  assert(Number.isInteger(slot)&&slot>=0&&slot<3,'Chọn một trong ba ô Tĩnh Thất');
  if(id!==null){
   const person=f(id);
   assert(person&&supported(person)&&!person.travelId&&!person.injury&&!s.lineup.includes(id),'Cần chọn dự bị khỏe');
   assert(!s.academy.includes(id)||s.academy[slot]===id,'Đã chọn người này');
  }
  if(id===null)s.academyAuto[slot]=false; // bỏ người bằng tay thì ô thôi tự nhận
  s.academy[slot]=id;syncAcademy(s);break;
 }case'tinh-that-auto':{
  assert(!s.series||s.series.settled,'Hoàn tất cuộc đấu trước');
  assert(Number.isInteger(action.slot)&&action.slot>=0&&action.slot<3,'Chọn một trong ba ô Tĩnh Thất');
  s.academyAuto[action.slot]=!!action.on;break;
 }case'side-enter':enterSide(s,action.ids);break;case'side-next':sideNext(s);break;case'side-swap':sideSwap(s,action.ids);break;case'place':assert(!s.series?.pending,'Đang có ván chưa xong');place(s,action.fid,action.row,action.col);break;case'team-plan':assert(!s.series?.pending,'Chỉ đổi chiến thuật trước hoặc giữa các ván');assert(TACTIC_PLANS.includes(action.plan),'Mẫu chiến thuật lạ');assert(action.plan===s.tactics.plan||planOpen(s,action.plan),'Mẫu chiến thuật chưa mở');s.tactics.plan=action.plan;break;case'personal-tactic':{assert(!s.series?.pending,'Chỉ đổi chiến thuật trước hoặc giữa các ván');const a=f(action.fid);assert(a,'Người không còn');const v=cleanTactic(a,action.value);assert(!v||behaviorOpen(a,v.behavior)||JSON.stringify(v)===JSON.stringify(s.tactics.personal[a.id]||null),'Hành vi này mở ở cấp '+behaviorLevel(v?.behavior));if(v)s.tactics.personal[a.id]=v;else delete s.tactics.personal[a.id];break}case'reroll':{const a=f(action.fid),c=a?.choices[action.level];assert(c&&c.selected===null,'Lựa chọn không còn');assert(!c.rerolled,'Đã dùng lượt đổi của lựa chọn này');assert(c.kind==='stat'||branchOf(a,CARD_SLOT[c.kind]),'Lượt chọn nhánh luôn có đủ hai nhánh, không cần đổi');const cost=C.choiceReroll.silverCost;assert(s.silver>=cost,'Cần '+cost+' bạc để đổi cả bộ');s.silver-=cost;const n=makeChoice(s,a,+action.level,c.kind);c.options=n.options;c.rerolled=true;c.rerollCost=cost;break}case'side-skip':skipSide(s);break;case'preseason-start':preseasonStart(s,action.ids,action.cells);break;case'preseason-skip':assert(s.onboarding.stage==='preseason'&&(!s.series||s.series.kind==='preseason'),'Không bỏ qua được lúc này');s.series=null;s.onboarding.stage='chest';break;case'open-chest':openChest(s);break;case'rookie-buy':rookieBuy(s,action.offerId);break;case'tutorial-step':tutorialStep(s,action.step);break;case'tutorial-off':{const o=s.onboarding;o.enabled=false;o.step='done';if(o.stage==='season')o.stage='done';if(s.coach){s.coach.active=false;s.coach.note=null}break}case'coach':coachCommand(s,action);break;case'quest-check':break;case'quest-chest':questChest(s);break;case'quest-tip':assert(s.quest&&Object.hasOwn(TIP_WHEN,action.key),'Lời nhắc không hợp lệ');s.quest.tips[action.key]='done';break;default:throw Error('Lệnh không hợp lệ')}if(s.phase==='season'&&s.roster.length<teamSize(s)&&s.onboarding?.rookies?.length&&s.silver<state.silver){
  const fee=Math.min(...s.onboarding.rookies.map(o=>rookieQuote(s,o.id).purchaseCost));
  assert(s.silver>=fee,'Cần giữ '+fee+' bạc để ký tân binh thứ năm');
 }
 // Phủ mới chỉ vừa đủ quân ra sân. Xét ngay khi có dự bị đầu tiên trong tuần.
 if(s.phase==='season'&&state.week===s.week&&state.season===s.season&&
    state.roster.length<=teamSize(s)&&s.roster.length>teamSize(s)&&
    !s.aiMarket.offers.length&&s.aiMarket.offeredWeek!==s.week){
  const rng=s.rngState;generateOffers(s);s.rngState=rng
 }
 if(s.roster.length<=teamSize(s))s.aiMarket.offers=[];
 cleanListings(s);
 PX.don(s);
 fillAcademy(s);
 const reserved=heldBids(s).length;
 if(reserved)assert(s.roster.length+reserved<=capacity(s),'Chỗ còn lại đã giữ cho đề nghị hỏi mua');
 // Dự định không giữ chỗ khi người nhận đã rời phủ.
 for(const t of s.roster)if(t.retirement?.successorId&&!s.roster.some(f=>f.id===t.retirement.successorId))delete t.retirement.successorId;
 recordAction(s,state,action);
 questRun(s,state,action);
 s.revision++;if(action.id)s.receipts[action.id]={revision:s.revision};return validate(s)}
 function migrate(old){assert(old&&Array.isArray(old.roster),'Save trước không nhận diện được');assert(old.phase==='off'||(old.week||0)<18,'Save trước đang giữa chặng cúp cần bộ chuyển lịch riêng; bản gốc vẫn được giữ, chưa tự đổi tiến độ.');const s=newGame(old.name||'Long Vân',old.seed||307);s.roster=[];s.migration={source:'bq_save_v1',warnings:[],performedAtVersion:D.version};const thresholds=[0,4,10,18,28,40,54,70,90],convertXp=x=>{let lv=1;while(lv<9&&(x||0)>=thresholds[lv])lv++;const progress=lv<9?Math.max(0,Math.min(1,((x||0)-thresholds[lv-1])/(thresholds[lv]-thresholds[lv-1]))):0,target=1+(lv-1+progress)*59/8,low=Math.floor(target),part=target-low;return Math.min(xpAt(60),xpAt(low)+(low<60?part*(xpAt(low+1)-xpAt(low)):0))};for(const g of old.roster){const f=clone(g),mapped={kybinh:'tangnhan',voichien:'dovat'}[g.key]||g.key;const xp=convertXp(g.mx||0);const a={...f,id:String(g.id),key:mapped,name:g.name||'Người đã lưu',age:g.age||20,xp:Math.min(xpAt(60),xp),growth:{THE:ranks[g.gr?.hp??2],LUC:ranks[g.gr?.dmg??2],THU:ranks[g.gr?.def??2],TOC:ranks[g.gr?.spd??2]},talent:(g.tp||[]).find(id=>D.talents[id])||null,statCards:[],upgrades:clone(g.skillUpgrades||{}),choices:{},inherited:clone(g.inh||null),apps:g.apps||g.tot||0,seasonApps:g.apps||0,injury:g.inj||0,acquisition:{paid:g.priceAcquisition?.paid||0,baseline:0},retirement:g.retirement?{...g.retirement}:g.ret?{finalSeason:old.season+1,extended:false}:null,legacyData:clone(g)};if(!supported(a))s.migration.warnings.push('Giữ '+a.name+' trong đội; '+a.key+' chưa có bộ chiêu60.');for(const c of g.cards||[])if(c.t==='st'&&['hp','dmg','pow','armor','spd'].includes(c.k))a.statCards.push({type:'stat',stat:{dmg:'attack',pow:'skillBonus',spd:'attackRate'}[c.k]||c.k,value:c.v,flat:c.k==='armor'});else s.migration.warnings.push('Giữ thẻ cũ của '+a.name+' trong dữ liệu gốc, cần ánh xạ để dùng60.');for(const [l,kind]of Object.entries(D.config.proposed.cards.milestones))if(+l<=level(a))a.choices[l]={id:a.id+':'+l,level:+l,kind,options:[],selected:'legacy-preserved'};s.roster.push(a)}s.nextId=Math.max(old.nid||1,...s.roster.map(f=>parseInt(f.id.replace(/^f/,''),10)||0))+1;s.silver=Number.isFinite(old.silver)?old.silver:600;s.season=Math.max(1,old.season||1);s.tier=Math.min(4,Math.max(1,old.tier||4));s.week=Math.min(20,Math.max(1,old.week||1));s.facilities={dt:old.fac?.dt||1,tb:old.fac?.tb||1,ldt:old.fac?.ldt||1,kb:old.fac?.kb||1};s.retired=clone(old.retiredFighters||[]);s.lineages=clone(old.lineages||{});s.migration.legacyEnvelope=clone(old);s.migration.warnings.push('Lịch đang dở được tiếp nhận ở tuần hiện tại; kết quả cũ giữ trong bản gốc. Chiếu mùa cũ không tự đổi thành chiếu trọn mùa.');initEdicts(s);if(s.week>1)s.edicts.decided={economy:true,military:true};autoLine(s);const kept=Object.values(old.line||{}).map(String).filter(id=>s.roster.some(f=>f.id===id&&supported(f)&&!f.travelId&&!f.injury));if(kept.length>=teamSize(s))s.lineup=kept.slice(0,teamSize(s));competition(s);refreshMarket(s);s.aiMarket={season:s.season,clubs:{},offers:[],listings:[],upper:{}};beginManagement(s);if(old.phase==='off'){s.phase='off';s.week=20;const legacies=[];for(const l of old.legacy||[]){const options=(l.o||[]).filter(c=>c.t==='hr'&&C.heritage.cards[c.k]||c.t==='pk'&&D.talents[c.k]).map(clone);if(options.length){const donor=(old.retiredFighters||[]).find(f=>String(f.id)===String(l.donorId));legacies.push({teacherId:String(l.donorId??l.id),name:l.name||'Sư phụ đã lưu',teacherXp:convertXp(donor?.mx||0),options,plan:null,discarded:false})}if(options.length!==(l.o||[]).length){(s.migration.unmappedPendingLegacies??=[]).push(clone(l));s.migration.warnings.push('Di sản '+l.name+' có lựa chọn chưa ánh xạ60, đã giữ nguyên bản gốc để chuyển tiếp.')}}const candidates=[];for(let i=0;i<Math.max(0,s.facilities.ldt-1);i++){const f=newFighter(s,pick(s,Object.keys(U)),{age:18});candidates.push({id:'candidate:'+f.id,f,source:'Lò Đào Tạo',accepted:false,decision:null})}s.summary={id:'transition:'+s.season,wageBefore:totalWage(s),nextTier:s.tier,retireIds:[],candidates,legacies,award:0,discardConfirmed:false,committed:false};s.migration.warnings.push('Giữ nghỉ mùa và di sản hợp lệ đang chờ; không trả thưởng mùa thêm lần nữa.')}return validate(s)}
 function load(storage){try{const raw=storage.getItem(KEY);if(raw!==null){try{return{state:validate(JSON.parse(raw)),error:null}}catch(e){return{state:null,error:'Save60 chưa đọc được: '+e.message,raw}}}const legacy=storage.getItem('bq_save_v1');if(legacy!==null){try{if(storage.getItem('bq_save_before_60')===null)storage.setItem('bq_save_before_60',legacy);else if(storage.getItem('bq_save_before_60')!==legacy){let h=2166136261;for(let i=0;i<legacy.length;i++)h=Math.imul(h^legacy.charCodeAt(i),16777619);storage.setItem('bq_save_before_60_'+(h>>>0).toString(16),legacy)}const state=migrate(JSON.parse(legacy));storage.setItem(KEY,JSON.stringify(state));return{state,error:null,migrated:true}}catch(e){return{state:null,error:'Chưa chuyển được save trước: '+e.message,raw:legacy}}}return{state:null,error:null}}catch(e){return{state:null,error:'Trình duyệt không cho đọc/lưu dữ liệu: '+e.message}}}
 function persist(storage,before,after,options={}){const raw=storage.getItem(KEY);if(raw===null)assert(options&&options.allowCreate===true,'Không còn save hiện tại; tải lại để tránh ghi đè');else{const cur=validate(JSON.parse(raw)),b=validate(clone(before));assert(cur.revision===b.revision&&JSON.stringify(cur)===JSON.stringify(b),'Save đã đổi ở tab khác; tải lại để tránh ghi đè')}const out=validate(clone(after));assert(storage.getItem(KEY)===raw,'Save đã đổi trong lúc lưu; tải lại để tránh ghi đè');if(raw!==null&&JSON.parse(raw).xpCurve!==3){const key='bq_save_60_before_xp_curve_3';if(storage.getItem(key)===null)storage.setItem(key,raw);else if(storage.getItem(key)!==raw){let h=2166136261;for(let i=0;i<raw.length;i++)h=Math.imul(h^raw.charCodeAt(i),16777619);storage.setItem(key+'_'+(h>>>0).toString(16),raw)}assert(storage.getItem(KEY)===raw,'Save đã đổi trong lúc sao lưu; tải lại để tránh ghi đè')}if(raw!==null){const old=JSON.parse(raw);if((old.schemaVersion??1)<VERSION||old.rulesVersion!==D.version){/* Lần ghi đầu sau khi cập nhật game: giữ nguyên văn bản trước cập nhật (chỉ bản gần nhất). Đầy chỗ thì vẫn lưu, không chặn chơi. */try{storage.setItem(BACKUP_BEFORE_UPDATE,raw)}catch(e){}}}storage.setItem(KEY,JSON.stringify(out));return out}
 function replaceSave(storage,expectedRaw,next,backupKey){assert(typeof expectedRaw==='string'||expectedRaw===null,'Thiếu ảnh chụp save; tải lại trang');const cur=storage.getItem(KEY);assert(cur===expectedRaw,'Save đã đổi ở tab khác; tải lại để tránh ghi đè');const out=next===null?null:validate(clone(next));if(cur!==null){assert(typeof backupKey==='string'&&backupKey,'Thiếu khóa sao lưu');const old=storage.getItem(backupKey);if(old!==cur){/* Chỉ giữ bản gần nhất của từng thao tác. Không đụng vào kho cũ. */storage.setItem(backupKey,cur)}}assert(storage.getItem(KEY)===expectedRaw,'Save đã đổi ở tab khác; tải lại để tránh ghi đè');if(out===null)storage.removeItem(KEY);else storage.setItem(KEY,JSON.stringify(out));return out}
 // Mọi khoản tiền được ghi theo giao dịch đã thành công, kể cả khi UI đang ẩn.
function growthPoints(f){return Object.values(f.growth).reduce((sum,v)=>sum+ranks.indexOf(v),0)}
function potential(f){
 return Math.min(5,1+Math.floor(growthPoints(f)/3));
}
function scoutAlerts(s){
 const a=s.scoutAlert;
 return !a?.enabled||s.facilities.tb<policy.alertLevel?[]:s.market.filter(o=>potential(o.f)>=a.min&&(!a.role||role(o.f)===a.role));
}
function newObjectives(s,previous){
 const difficulty=Math.max(0,4-s.tier),first=s.season===1,promoted=previous&&previous.tier>s.tier;
 const recovering=previous&&(previous.tier<s.tier||previous.objectives?.items.every(i=>!i.paid));
 const w=R.income.economyBaseByTier[s.tier],left=21-s.week,remaining=leagueWeeks.filter(x=>x>=s.week&&!(x===s.week&&s.series?.settled)).length;
 const task=(type,title,target,slot)=>({type,title,target,progress:0,reward:Math.round(w*policy.missionRates[slot]),paid:false});
 const position=promoted?6:2,points=Math.min((first?6:12)+difficulty*3,remaining*2);
 const result=(!first&&!recovering&&s.week===1)?task('rank','Kết thúc giải trong top '+position,1,0):
  remaining?task('points','Giành thêm điểm vòng tròn',points,0):task('finish','Hoàn thành tuần cuối mùa',left,0);
 const reserves=s.roster.filter(f=>!s.lineup.includes(f.id)).map(f=>f.id);
 const growth=promoted&&reserves.length>=2&&remaining>=2?task('reserves','Dự bị đầu mùa chơi '+(2+difficulty)+' cuộc mỗi người',2,1):
  s.roster.some(f=>level(f)<60)&&remaining>=3?task(first?'level':'cards',first?'Đấu sĩ lên cấp':'Đấu sĩ nhận thẻ',Math.min(3+difficulty,s.roster.filter(f=>level(f)<60).length),1):
  task('healthy','Kết tuần với đội ra sân đủ người',Math.min(5,left),1);
 const economy=first&&Object.values(s.facilities).some(v=>v<5)&&s.week<18?task('upgrade','Nâng một công trình',1,2):
  task('fund','Tuần đủ tiền trả '+(recovering?1:2)+' kỳ lương',Math.min(left,(promoted?4:recovering?3:6)+difficulty),2);
 return {season:s.season,goal:first?'Xây nền đội hình':recovering?'Phục hồi lực lượng':promoted?'Trụ hạng':'Tranh suất thăng hạng',
  startPoints:s.league.points,reserveTarget:2+difficulty,reserves,apps:{},people:[],weeks:0,wagePeriods:recovering?1:2,items:[result,growth,economy]};
}
function beginManagement(s,previous){
 s.scoutAlert??={enabled:false,min:5,role:''};s.awards=null;s.objectives=newObjectives(s,previous);
 s.ledger={season:s.season,week:s.week,opening:s.silver,entries:[]};
}
function logEntry(s,label,value=0){s.ledger.entries.push({label,value})}
function progressGoals(s,action,prev,closing=false){
 const o=s.objectives;
 if(s.phase!=='season'||!o||o.season!==s.season)return;
 const receipt=action.type==='result'&&s.series?.settled&&!prev.series?.settled?s.series.receipt:null;
 if(receipt&&['league','cup'].includes(receipt.kind)){
  const ids=new Set(s.series.results.flatMap(r=>r.units.filter(u=>u.side===0).map(u=>u.fighterId)));
  for(const id of o.reserves)if(ids.has(id))o.apps[id]=(o.apps[id]||0)+1;
 }
 const training=o.items[1].type;
 if(training==='level')for(const f of s.roster){
  const old=prev.roster.find(a=>a.id===f.id);
  if(old&&level(f)>level(old)&&!o.people.includes(f.id))o.people.push(f.id);
 }
 if(training==='cards'&&action.type==='choice'&&!o.people.includes(action.fid))o.people.push(action.fid);
 if(closing)o.weeks++;
 const hasFund=s.silver>=totalWage(s)*o.wagePeriods;
 for(const item of o.items){
  if(item.paid)continue;
  switch(item.type){
   case 'points':item.progress=s.league.points-o.startPoints;break;
   case 'rank':if(closing&&s.week===leagueWeeks.at(-1)&&standings(s).slice(0,o.goal==='Trụ hạng'?6:2).some(c=>c.id==='player'))item.progress=1;break;
   case 'finish':item.progress=o.weeks;break;
   case 'cards':case 'level':item.progress=o.people.length;break;
   case 'reserves':item.progress=Object.values(o.apps).filter(n=>n>=(o.reserveTarget||2)).length;break;
   case 'upgrade':if(action.type==='upgrade')item.progress=1;break;
   case 'fund':if(closing&&hasFund)item.progress++;break;
   case 'healthy':if(closing&&lineup(s).length===teamSize(s))item.progress++;break;
  }
  if(item.progress>=item.target){
   item.progress=item.target;item.paid=true;item.paidWeek=s.week;
   const gifts=VD.missionGifts(s,item)
   if(receipt){
    const entry={title:item.title,reward:item.reward,gifts}
    ;(receipt.missionRewards??=[]).push(entry)
    if(s.history[0]?.id===receipt.id)s.history[0].missionRewards=clone(receipt.missionRewards)
   }
   for(const gift of gifts)s.vd.items[gift]=(s.vd.items[gift]||0)+1
   s.silver+=item.reward;logEntry(s,'Nhiệm vụ · '+item.title,item.reward);
  }
 }
}
function peopleEvents(s,prev,action){
 for(const f of s.roster){
  const g=prev.roster.find(t=>t.id===f.id);
  if(!g)logEntry(s,f.name+' gia nhập phủ');
  else if(!g.injury&&f.injury)logEntry(s,f.name+' bị thương');
  else if(g.injury&&!f.injury)logEntry(s,f.name+' đã hồi phục');
  else if(level(f)>level(g))logEntry(s,f.name+' lên cấp '+level(f));
 }
 for(const f of prev.roster)if(!s.roster.some(g=>g.id===f.id)){
  const why=action.type==='teach'?'truyền nghề và rời phủ':action.type==='start-season'?'giải nghệ':'chuyển nhượng';
  logEntry(s,f.name+' · '+why);
 }
}
function recordAction(s,prev,action){
 if(action.type==='week')return;
 if(action.type==='start-season'){
  beginManagement(s,prev);peopleEvents(s,prev,action);return;
 }
 const delta=s.silver-prev.silver;
 const z=s.series,r=z?.receipt;
 if(action.type==='forfeit')logEntry(s,r.reason+' · 0–2',0);
 else if(action.type==='result'&&r&&!prev.series?.settled&&z.settled){
  logEntry(s,r.result+' · '+r.wins.join('–')+' · thưởng cuộc đấu',r.reward);
  if(r.tickets)logEntry(s,z.fixturePair[0]==='player'?'Vé sân nhà':'Vé sân khách',r.tickets);
 }else if(delta){
  const key=action.type==='chieu-hien'?'ch-'+action.op:action.type;
  logEntry(s,({'gift-code':'Quà tặng · Giftcode',rescue:'Tiền tích góp của quân sư','market-refresh':'Làm mới Chợ','market-hold':'Đặt cọc Chợ',buy:'Phí ký',sell:'Bán đấu sĩ','league-bid':'Giữ bạc hỏi mua','league-counter':'Mua theo giá chốt','league-sale':'Chào bán cho phủ khác','ai-offer':'Bán cho phủ khác',upgrade:'Nâng '+({dt:'Doanh Trại',tb:'Thám Báo',kb:'Kho Phủ',ldt:'Lò Đào Tạo',tt:'Tĩnh Thất',cho:'Chợ',vd:'Võ Đường',yt:'Y Quán'})[action.key],
   'rookie-buy':'Ký tân binh','open-chest':'Rương lập phủ','quest-chest':'Rương nhập môn','scout-order':'Phí tìm người',reroll:'Đổi bộ thẻ',extend:'Giữ thêm một mùa','phan-xu':'Phân xử','side-enter':'Phí Lôi Đài','ch-enter':'Ghi danh Đại Hội Chiêu Hiền','ch-result':'Thưởng Đại Hội Chiêu Hiền','ch-sign':'Chiêu mộ tại Đại Hội'})[key]||(action.op==='muaCho'?'Mua ở Chợ Gò':action.type==='van-du'&&action.op==='use'?VD.supplies[action.item]?.name:'Giao dịch khác'),delta);
 }
 peopleEvents(s,prev,action);
 progressGoals(s,action,prev);
}
function sealLedger(s,prev,wage,broadcast){
 logEntry(s,'Phát sóng',broadcast);logEntry(s,'Lương toàn đội',-wage);
 peopleEvents(s,prev,{type:'week'});
 progressGoals(s,{type:'week'},prev,true);
 const l=s.ledger;
 const total=l.entries.reduce((n,e)=>n+e.value,0);
 assert(l.opening+total===s.silver,'Sổ thu chi tuần chưa khớp ngân khố');
 s.lastWeek={...l,wage,broadcast,leaders:clone(s.awards?.leaders||[]),closing:s.silver,objectives:clone(s.objectives.items)};
}
// Cứu trợ phá sản: quân sư cho tiền tích góp, một lần mỗi ván chơi.
const RESCUE=500,canRescue=s=>s.silver<0&&!s.rescued;
function nextCard(f){
 const levelNow=level(f),entry=Object.entries(D.config.proposed.cards.milestones).find(([l])=>+l>levelNow&&!f.choices?.[l]);
 if(!entry)return null;
 return {level:+entry[0],kind:entry[1],xp:Math.ceil(xpAt(+entry[0])-f.xp)};
}
return{YOUTH,youthBlock,listingInfo,rankGift,rankBonus,rankTiers,transferRate,aiOrders,CH_RULE,chAvailable,chRange,chOrder,chFoe,TEN_DAU_SI,faceGroups,FACE_COUNT,importSave,RESCUE,VD,PX,canRescue,talentFx,secondTalent,marketRules,marketFactors,serviceYears,canTeach,legacyXp,pendingRetirement,dealQuote,dealBlock,counterQuote,aiGross,clubFund,aiWorth,aiFacilities,traitTier,formRecovery:(f,yt=1)=>Math.round(extra.restRecovery[yt-1]*TRAITS.mental.formGain[traitTier(f,'mental')-1]*10)/10,facilityEffects,canForfeit,baseCompare,personalBase,starRate,individualTable,scoutAlerts,potential,nextCard,unitCards,cardText,branchOf,D,MVP,KEY,BACKUP_BEFORE_UPDATE,VERSION,aiLine,aiReferenceLevel,aiPower,styleOf,careerOf,roles,clone,level,xpAt,role,supported,personal,resolved,effects,heritageFx,cardName,auras,auraFor,lineup,teamSize,capacity,wage,totalWage,value,quote,refreshFee,holdTerms,marketWeek,transferBalance,listingBalance,newGame,command,event,projection,validate,migrate,load,persist,replaceSave,aiOfferPrice,cupDecision,edictText,standings,lineCells,allowedBehaviors,TACTIC_PLANS,planNeed,planOpen,behaviorLevel,behaviorOpen,CRIT_BASE,sellPrice,saleWait,saleWaitText,chestFighter,facilityCap,unlocks,scoutResults,scoutMatch,aiBoard,aiNeeds,sideInfo,sideOpen,sideFoes,seedPairs,preseasonCells,teachOffer:(s,id)=>s.teaching?.[id]||null,ensure,lockedTabs,rookieQuote,onboarding:s=>s.onboarding,starterProof,starterUnlocks,grantStarters,foundClub,leagueRound,coachOpen,coachMark,questStep,questPrompt,questTip,questLine,questGain,foeCells:n=>clone(cellsBySize[n]||[])};
})();
if(typeof module!=='undefined')module.exports=globalThis.BQGame60;
