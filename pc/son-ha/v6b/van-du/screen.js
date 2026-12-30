'use strict';
// Chỉ hiện chỉ báo bàn phím sau thao tác phím, không khi tự focus nút Tiếp.
addEventListener('keydown',()=>document.body.classList.add('keys'),true);
addEventListener('pointerdown',()=>document.body.classList.remove('keys'),true);
const $=q=>document.querySelector(q),man=$('#man'),canh=$('#canh'),hop=$('#hop');
const NGHE={nongbinh:'Nông Binh',khienmay:'Khiên Mây',cungthu:'Cung Thủ',phuthuyen:'Phu Chèo Thuyền',giaodai:'Giáo Dài',lienchau:'Nỏ Liên Châu',nguoinhai:'Người Nhái',songkiem:'Song Kiếm',trongtran:'Trống Trận',thaythuoc:'Thầy Thuốc Nam',codong:'Cô Đồng',tangnhan:'Tăng Nhân',hoaho:'Hỏa Hổ',dovat:'Đô Vật',thanco:'Thần Cơ',thanhdong:'Thầy Địa Lý'};

// Tọa độ biển tên (%) và đường đi trên bản đồ lụa 1536 × 1024.
const CHO={nuitan:[14,37],phongchau:[39,24],thanglong:[64,39],phudong:[87,25],vandon:[84,64],datrach:[76,89],hoalu:[41,55],lamson:[13,86]};
const TUYEN={
 nuitan:'M458 770 C360 745 369 827 313 814 M180 737 C157 653 257 668 230 600 S350 561 392 510 Q400 490 348 452 T353 377 L284 377',
 vandon:'M789 713 C909 674 770 647 948 619 S1006 593 1126 587 L1205 630',
 phongchau:'M631 605 Q568 546 606 521 M511 479 Q382 443 405 316 T590 244',
 thanglong:'M627 605 Q570 546 608 521 Q860 538 849 480 Q850 450 980 404',
 datrach:'M812 795 C944 800 828 853 1014 865 L1113 901',
 lamson:'M458 770 C360 745 369 827 313 814 L260 854',
 hoalu:'M631 605 Q606 578 624 550',
 phudong:'M789 713 Q886 673 861 647 T976 615 Q1065 546 940 488 T1054 393 Q1236 364 1330 253'
};
function tuyen(k,them=false){
 const d=TUYEN[k];
 return `<svg class="${them?'lo':''}" viewBox="0 0 1536 1024" preserveAspectRatio="none" aria-hidden="true"><path class="duong under" d="${d}"/><path class="duong" d="${d}"/></svg>`
}
function dauNguoi(c,i){
 const p=theoId(c.nguoi)
 return `<img class="mat nguoi" data-trip="${i}" alt="${p.ten}" src="${matNguoi(p.f)}">`
}
const LOAI={chac:'Chắc ăn',lieu:'Liều',sotruong:'Sở trường'};
const KQ=['cat','duoc','khong','thuong'],TENKQ={cat:'Đại cát',duoc:'Được việc',khong:'Tay không',thuong:'Bị thương'};
const SO=x=>String(Math.round(x*10)/10).replace('.',',');
const ds=v=>Object.entries(TRUYEN).filter(([,t])=>t.vung===v).map(([k,t])=>({k,...t})),theoId=i=>DOI.find(d=>d.id===i);
const hinh=k=>`a/${{phuthuyen:'khienmay',lienchau:'trongtran',dovat:'nguoinhai'}[k]||k}.webp`,icon=(k,alt='')=>`<img src="a/i-${k}.webp" alt="${alt}">`;
// Người gặp không được trùng mặt người đi
const matNguoi=(f,size=128)=>f.heroId==='vd-'+f.key&&Object.hasOwn(NGHE,f.key)?'../portraits/'+size+'/'+f.heroId+'.webp':hinh(f.key);
const matNpc=(mat,nghe)=>hinh(mat)!==hinh(nghe)?hinh(mat):hinh({codong:'thanco',nongbinh:'trongtran',nguoinhai:'hoaho',thanhdong:'thaythuoc'}[nghe]||'giaodai');
const tr=k=>KHE[k]||TRUYEN[k]||NOI[k]||DAI[k];
function hangDi(c,i){
 const p=theoId(c.nguoi);
 return '<article class="hanhtrinh"><img class="mat" src="'+matNguoi(p.f)+'" alt=""><div><h3>'+p.ten+'</h3><b>'+VUNG[c.vung].ten+'</b><p>'+hanVe(p)+'</p></div></article>'
}

function ve(){

 const di=s.chonThem?null:s.di,d=di&&theoId(di.nguoi),vg=di?di.vung:s.vung,v=VUNG[vg],t=ds(vg),het=!conTruyen(vg).length;
 man.innerHTML=`<div class="hai"><div class="khung"><div class="ban">${tuyen(vg)}<div class="nha"><img src="a/hieu.webp" alt=""><span class="bien">${esc(state.name)}</span></div>
 ${Object.entries(VUNG).map(([k,o])=>`<button class="vung ${k===vg?'chon':''} ${o.khoa?'khoa':''}" title="${esc(o.khoa||o.ten)}" data-vung="${k}" style="left:${CHO[k][0]}%;top:${CHO[k][1]}%" ${di||o.khoa?'disabled':''} aria-pressed="${k===vg}"><span class="bien">${o.ten}${o.khoa?`<small>${o.khoa}</small>`:''}${!o.khoa&&chang(k).length?`<i class="dodang" title="Còn chuyện dở: ${chang(k).map(t=>t.ten).join(', ')}"></i>`:''}</span></button>`).join('')}
 ${s.khac||s.chonThem?tuyen((s.khac||s.di).vung,true):""}${dangDi().map((c,i)=>dauNguoi(c,i)).join("")}</div></div>
 <section class="giay phai"><h2>${s.khac?"Đang đi":v.ten}</h2>${s.khac?dangDi().map(hangDi).join(""):d?`<div class="dangdi"><img class="mat" src="${matNguoi(d.f)}" alt=""><h2>${d.ten}</h2><p>${hanVe(d)}</p>${api.canDepart&&V.slots(state)>1?'<button data-them>Cử thêm người</button>':""}</div>`
 :`<div class="thuong"><b>Được việc</b><span>${v.duoc}</span><b>Đại cát</b><span>${v.cat}</span></div><div class="dem"><span>Truyện <b>${t.filter(t=>s.so.includes(t.k)).length}/${t.length}</b></span><span>Kỷ vật <b>${t.filter(t=>s.vat.includes(t.k)).length}/${t.length}</b></span></div>
 <div class="ds">${DOI.filter(p=>!state.lineup.includes(p.id)&&p.id!==s.di?.nguoi).map(p=>`<button class="ng" data-nguoi="${p.id}" aria-pressed="${p.id===s.nguoi}" ${p.khoa?'disabled':''}><img class="mat" src="${matNguoi(p.f)}" alt=""><span>${p.ten}<small>${NGHE[p.nghe]} · cấp ${p.cap}</small></span><span class="phu">${p.phu}</span></button>`).join('')}</div>
 <p class="chuthich">${s.nguoi?hanVe(theoId(s.nguoi)):TUAN>14?"Đã qua tuần 14":state.season===1&&TUAN<5?"Mở từ tuần 5":""}</p>`}</section></div>
 <footer><div>${GSKho.nut().replace('../i-kho.svg','../../i-kho.svg')}<button data-so>Sổ truyện</button><button data-bai>Bài vị</button></div><div>${s.cho.length?'<button data-cho>Lời xin theo · '+s.cho.length+'</button>':""}${s.chonThem?'<button data-huythem>Quay lại</button>':""}${d||!api.canDepart?'':`<button class="son" data-di ${s.nguoi&&!het?'':'disabled'}>${het?'Hết truyện mùa này':s.nguoi?'Lên đường':'Chọn người đi'}</button>`}</div></footer>`;
 datMat()
}
// Dịch chân dung tới chỗ trống gần đường đi, kể cả khi hai chuyến trùng đích.
function datMat(){
 const ban=man.querySelector('.ban').getBoundingClientRect();
 const cam=[...man.querySelectorAll('.bien,.nha')].map(e=>e.getBoundingClientRect());
 for(const img of man.querySelectorAll('.nguoi')){
  const trip=dangDi()[Number(img.dataset.trip)]
  const line=man.querySelector((s.chonThem||Number(img.dataset.trip)?'.lo':'svg')+' .duong:not(.under)')
  if(!trip||!line)continue
  const point=line.getPointAtLength(line.getTotalLength()*.5)
  img.style.left=point.x/15.36+'%'
  img.style.top=point.y/10.24+'%'
  const r=img.getBoundingClientRect();
  tim:for(let n=0;n<10;n++)for(let i=0;i<16;i++){
   const x=r.x+n*r.width*.33*Math.cos(i*Math.PI/8),y=r.y+n*r.height*.33*Math.sin(i*Math.PI/8);
   if(x<ban.left||y<ban.top||x+r.width>ban.right||y+r.height>ban.bottom)continue;
   if(cam.some(q=>x<q.right+4&&x+r.width+4>q.left&&y<q.bottom+4&&y+r.height+4>q.top))continue;
   img.style.left=(x-ban.left+r.width/2)/ban.width*100+'%';
   img.style.top=(y-ban.top+r.height/2)/ban.height*100+'%';
   cam.push(img.getBoundingClientRect());break tim
  }
 }
}
addEventListener('resize',datMat);
document.fonts.ready.then(datMat);
const nen=k=>`<div class="nen n-${k}"></div>${k==='chodem'?[[14,40],[24,46],[33,43],[66,44],[76,40],[87,47]].map(([x,y])=>`<i class="den" style="left:${x}%;top:${y}%"></i>`).join(''):''}<div class="suong"></div><div class="vien"></div>`;
function moTruyen(khoa,di,lai){
 const t=V.scene(state.vd,khoa),khe=t.nha==='khe';
 buoc={...di,t,khoa,lai,gapLai:!lai&&s.so.includes(khoa),i:-1};
 canh.innerHTML=nen(khe?kheBase[t.hoi]:t.nen)+'<div id="lop"></div>';
 // Nạp trước tranh của hồi hiện tại bằng cùng URL CSS, kể cả khi đóng gói Blob.
 if(khe||t.minhHoa?.cau!=null){
  const frames=[khe?t.nen:'vd-tranh-'+khoa];
  if(t.hoi===6)frames.push('khe9');
  if(t.hoi===7)frames.push('khe8');
  canh.insertAdjacentHTML('beforeend',frames.map(k=>'<span aria-hidden="true" class="nen n-'+k+'" style="visibility:hidden;pointer-events:none"></span>').join(''))
 }
 canh.hidden=false;veCanh()
}
function veCanh(){

 const {t,i}=buoc,p=theoId(buoc.nguoi),lop=$('#lop');
 if(i<0)lop.innerHTML=`<div class="dau"><p class="noi">${VUNG[t.vung].ten}</p><h2>${t.ten}</h2><p>${buoc.gapLai?GAPLAI[buoc.khoa]:t.dan}</p></div><button class="son daunut" data-tiep>Tiếp</button>`;
 else{
  const het=i>=t.thoai.length,c=t.thoai[Math.min(i,t.thoai.length-1)],a=het||c[0]==='a';


  const khe=t.nha==='khe',art=khe&&i===kheMoment[t.hoi]?t.nen:i===t.minhHoa?.cau?'vd-tranh-'+buoc.khoa:null;
  const npc=khe?'a/khe-npc'+t.hoi+'.webp':t.npc.ten==='Chàng học trò'?'a/thaythuoc.webp':matNpc(t.npc.mat,p.nghe);
  const actors=art?nen(art):`<img class="chan t ${a?'':'im'}" src="${matNguoi(p.f,512)}" alt=""><img class="chan p ${a?'im':''}" src="${npc}" alt="">`;
  lop.innerHTML=actors+(het&&khe&&t.hoicuoi?kheQuestions(buoc.quiz):het
  ?t.nho&&!buoc.daNho?`<div class="chon giay hoi nho"><h3>${t.nho.cau}</h3>${Object.entries(t.nho.dap).map(([k,c],i)=>`<button data-nho="${k}"><i>${i+1}</i><span>${c}</span></button>`).join('')}</div>`:`<div class="chon giay">${t.chon.filter(c=>!c.nghe||c.nghe===p.nghe).map((c,k)=>`<button class="${c.loai}" data-chon="${c.loai}" title="${V.bosses[buoc.khoa]&&c.loai==='lieu'?'Bị hạ sẽ nghỉ 3 tuần':SO(V.odds(p.f,c.loai)[3]*100)+'% bị thương'}"><i>${k+1}</i><em>${LOAI[c.loai]}</em><span>${V.bosses[buoc.khoa]&&buoc.khoa!=='chantinh'&&c.loai==='lieu'?V.bosses[buoc.khoa].goal:c.chu}</span></button>`).join('')}</div>`
  :`<div class="thoai giay"><span class="ten bien ${a?'':'p'}">${a?p.ten:t.npc.ten}</span><p>${c.slice(2)}</p><button class="son" data-tiep>Tiếp</button></div>`);
 }
 lop.querySelector('[data-tiep]')?.focus({preventScroll:true});
}
function mo(tieude,than,rong){hop.className='giay'+(rong?' rong':'');hop.innerHTML=`<header><h2>${tieude}</h2><button data-dong>Đóng</button></header>${than}`;if(!hop.open)hop.showModal()}
function so(){const het=false;mo('Sổ truyện '+(state.receipts?.['tieu-an:gift']?'<button onclick="parent.tieuAnBook()">Tiều Ẩn</button>':'')+'<button data-bai>Bài vị · Nhà khăn đỏ</button>',`<div class="so">${Object.entries(VUNG).map(([k,v])=>`<section><h3>${v.ten}</h3>${ds(k).map(t=>t.khoa?`<span title="${het?t.tom:''}">${het?t.ten:'Chưa mở'}</span>`:het||s.so.includes(t.k)?`<button data-xemlai="${t.k}">${t.ten}</button>`:'<span>Chưa gặp</span>').join('')}${Object.entries({...NOI,...DAI}).filter(([n,t])=>t.vung===k&&(het||s.so.includes(n))).map(([n,t])=>`<button data-xemlai="${n}">↳ ${t.ten}</button>`).join('')}</section>`).join('')}</div>`,1)}
const {KHE,NHAKHE,P,TRUYEN,VUNG,NOI,DAI,GAPLAI}=parent.GSVanDuData?structuredClone(parent.GSVanDuData):{};
const api=parent.GSVanDu,GSKho=parent.GSKho,Q=parent.BQGame60,V=Q.VD;
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let state,DOI,TUAN,buoc=null;
const s={vung:'vandon',nguoi:null,chonThem:false},routes=['phu','doi','cho','giai','co','tham','vd'];
function sync(){
 state=api.state;TUAN=state.week;
 const d=state.vd,travel=d.trips.map(t=>({...t,nguoi:t.fid,vung:t.region}));
 Object.assign(s,{bac:state.silver,di:travel[0],khac:travel[1],cho:d.guests,vat:d.relics,nho:d.memory,so:Object.keys(d.log)});
 for(const [k,v] of Object.entries(P.vung))VUNG[k].khoa=state.season<v.mua?'Mùa '+v.mua:'';
 DOI=state.roster.map(f=>{
  const err=V.reason(state,f),ng=P.nheGot[Q.D.talents[f.talent]?.fx?.travel];
  return {id:f.id,ten:esc(f.name),nghe:f.key,cap:Q.level(f),tuoi:f.age,phu:err||(ng?Q.D.talents[f.talent].name:state.academy.includes(f.id)?'Sẽ rời Tĩnh Thất':''),khoa:!!err,som:ng?.xacSuat===1?1:0,min:ng?1:2,cuoi:!!f.retirement,ts:f.retireBonus,tc:f.extraPicks,uong:f.tonics?.length,dau:f.injury,f}
 });
}
function run(op,args={}){
 const ok=api.send({type:'van-du',op,...args,expectedRevision:state.revision});
 if(ok)sync();else mo('Vân Du','<p>'+esc(api.error||'Không thể thực hiện')+'</p>');
 return ok
}
const chang=v=>V.groups(state,v).slice(0,2).flat().map(tr),conTruyen=v=>V.pool(state,v),dangDi=()=>[s.di,s.khac].filter(Boolean);
function hanVe(p){
 const week=state.vd.trips.find(t=>t.fid===p.id)?.week??TUAN;
 return 'Về khoảng tuần '+(week+p.min)+'–'+(week+4-p.som)
}
function guest(g){
 const f=g.f;
 return '<div class="theo"><img class="mat" src="'+(g.khe?'a/khe.webp':matNguoi(f))+'" alt=""><span><b>'+esc(f.name)+'</b> xin theo về phủ<small>'+NGHE[f.key]+' · cấp '+Q.level(f)+' · '+esc(Q.D.talents[f.talent].name)+' · lương '+Q.wage(state,f)+' bạc/tuần</small></span></div>'
}
function guestActions(g,wait){
 const full=state.roster.length>=Q.capacity(state);
 return '<button data-refuse="'+g.id+'">Từ chối</button>'+(full?(wait?'<button class="son" data-market>Dọn chỗ</button>':'<button class="son" data-nhan>Phủ đầy · giữ đến hết tuần</button>'):'<button class="son" data-sign="'+g.id+'" '+(g.price>s.bac?'disabled':'')+'>'+(g.price?'Ký · '+g.price+' bạc':'Ký miễn phí')+'</button>')
}
function choKy(){
 const g=s.cho.find(x=>!x.khe)||s.cho[0];if(g.khe)return bai();
 mo('Lời xin theo',guest(g)+'<p>Có thể ký đến hết tuần '+TUAN+'.</p><div class="lua">'+guestActions(g,true)+'</div>');hop.classList.add('xacnhan')
}
function vaoMieu(){
 canh.hidden=false
 const t=V.pending(state),b=V.bosses[t.key]
 canh.innerHTML=nen(b.bg)+'<div class="dau"><p class="noi">'+tr(t.key).ten+'</p><h2>'+b.name+'</h2><p>'+b.goal+'</p></div><button class="son daunut" data-boss>Vào trận</button>'
 canh.querySelector('[data-boss]').focus()
}
function ketThuc(kind){
 if(buoc.lai)return endScene();
 if(!run('resolve',{trip:buoc.id,kind}))return;
 if(V.pending(state).battle){vaoMieu();api.fight();return}
 showResult(V.pending(state))
}
function showResult(t,seen=false){
 const image=TRUYEN[t.key]?.minhHoa?.ket?.includes(t.result.result)?'vd-tranh-'+t.key:
  t.key==='khe7'&&t.result.win?'khe8':t.key==='khe6'&&['cat','duoc'].includes(t.result.result)?'khe9':null;
 if(image&&!seen){
  buoc={...t,xong:true};canh.hidden=false;
  canh.innerHTML=nen(image)+'<button class="son daunut" data-outcome>Tiếp</button>';
  canh.querySelector('[data-outcome]').focus({preventScroll:true});return
 }
 if(t.key==='khe7')return kheEnd(t);
 const b=tr(t.key),p=theoId(t.fid),r=t.result,k=r.result,c=b.chon.find(x=>x.loai===r.kind);
 const g=s.cho.find(x=>x.id===r.guest),ket=r.tranText||V.ending(state.vd,t.key,r.kind,k);
 buoc={...t,xong:true};canh.hidden=false;
 const loot=r.loot.map(x=>'<div>'+(x.startsWith('Kỷ vật')&&parent.GSMon.includes(t.key)?GSKho.hinh(t.key):icon(x.includes('bạc')?'silver':x.includes('XP')?'xp':x.startsWith('Nghỉ')?'injury':'offer'))+esc(x)+'</div>');
 if(r.supply)loot.push('<div>'+GSKho.hinh(r.supply,false)+GSKho.ten(r.supply)+'</div>');
 if(r.extra)loot.push('<div>'+GSKho.hinh(r.extra)+GSKho.ten(r.extra)+'</div>');
 if(r.item)loot.push('<div>'+GSKho.hinh(r.item)+GSKho.ten(r.item)+'</div>');
 if(r.mark)loot.push('<div>'+icon('heart')+'Dấu ấn · '+KV.chu(r.mark)+'</div>');
 const note=b.manhmoi?'<div class="km">'+token(b.hoi)+'<span>'+b.manhmoi+'</span></div>':'<p class="tich"><b>Tích cũ.</b> '+b.tich+' <i>('+b.nguon+')</i></p>';
 canh.innerHTML=nen(KHE[t.key]?kheBase[b.hoi]:b.nen)+'<div class="ketqua giay '+k+'"><h2>'+TENKQ[k]+'</h2><p class="ke"><i>“'+c.chu+'”</i><br>'+ket.replaceAll('{a}',p.ten.split(' ').pop())+'</p><div class="qua">'+loot.join('')+'</div>'+(g?guest(g):'')+note+'<div class="nut">'+(g?guestActions(g,false):'<button class="son" data-nhan>Nhận</button>')+'</div></div>';
 canh.querySelector('.son').focus()
}
function endScene(){
 buoc=null;canh.hidden=true;canh.innerHTML='';ve();resume()
}
function resume(){
 const t=V.pending(state);if(!t)return;
 if(t.result)return showResult(t);
 if(t.battle)return vaoMieu();
 moTruyen(t.key,{...t,nguoi:t.fid,daNho:!!t.memory},false)
}
addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
 if('outcome' in d)return showResult(V.pending(state),true);
 if('bai' in d)return bai();
 if('follow' in d&&run('followKhe')){ve();return bai()}
 if(d.visit){s.vung=d.visit;hop.close();return ve()}
 if('reply' in d){
  if(run('answerKhe',{trip:buoc.id,index:+d.index,choice:+d.reply})){
   const t=V.pending(state);buoc.quiz=t.quiz;
   if(t.result)return showResult(t);
   veCanh()
  }return
 }
 if('market' in d)return api.go('cho');
 if(d.vung){
  if(s.vung===d.vung)return
  const top=man.querySelector('.ds')?.scrollTop
  s.vung=d.vung;ve()
  if(top&&man.querySelector('.ds'))man.querySelector('.ds').scrollTop=top
  man.querySelector('.vung.chon')?.focus({preventScroll:true})
  const heading=man.querySelector('.phai h2')
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)heading?.animate([{opacity:.5},{opacity:1}],{duration:180})
 }
 else if(d.nguoi){
  s.nguoi=d.nguoi
  for(const item of man.querySelectorAll('[data-nguoi]'))item.setAttribute('aria-pressed',String(item.dataset.nguoi===s.nguoi))
  man.querySelector('.chuthich').innerHTML=hanVe(theoId(s.nguoi))
  const send=man.querySelector('[data-di]')
  if(send&&conTruyen(s.vung).length){send.disabled=false;send.textContent='Lên đường'}
 }
 else if('di' in d){if(run('send',{fid:s.nguoi,region:s.vung})){s.chonThem=false;s.nguoi=null;ve()}}
 else if('them' in d||'huythem' in d){s.chonThem='them' in d;s.nguoi=null;ve()}
 else if('cho' in d)choKy();
 else if(d.sign||d.refuse){const moi=s.cho.find(g=>g.id===d.sign);if(run(d.sign?'sign':'decline',{trip:d.sign||d.refuse})){hop.close();endScene();if(moi)parent.GSPhuChu.kheUoc(moi.f,moi.price)}}
 else if('tiep' in d){buoc.i=buoc.gapLai?buoc.t.thoai.length:buoc.i+1;veCanh()}
 else if('boss' in d)api.fight();
 else if(d.chon)ketThuc(d.chon);
 else if('nhan' in d){if(run('close',{trip:buoc.id}))endScene()}
 else if('so' in d)so();
 else if(d.nho){if(buoc.lai||run('memory',{trip:buoc.id,answer:d.nho})){buoc.daNho=true;veCanh()}}
 else if('dong' in d)hop.close();
 else if(d.xemlai){hop.close();const n=tr(d.xemlai).chon?.[2]?.nghe;moTruyen(d.xemlai,{nguoi:(DOI.find(p=>p.nghe===n)||DOI[0]).id},true)}
});
addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.repeat||document.querySelector('dialog[open]')||e.target.closest('select,input'))return;
 if(!canh.hidden){
  if(/^[1-3]$/.test(e.key))canh.querySelectorAll('[data-chon],[data-nho],[data-reply]')[+e.key-1]?.click();
  if((e.key===' '||e.key==='Enter')&&!e.target.closest('button')){e.preventDefault();canh.querySelector('.son')?.click()}
  return
 }
 if(/^[1-6]$/.test(e.key))api.go(routes[+e.key-1]);
 if(e.key==='Escape')api.go('phu');
 if(e.key.toLowerCase()==='b')parent.GSAdvisor.book(parent.document);
 if(e.key.toLowerCase()==='m')api.settings()
});
// Căn theo giao diện cha cả khi chiều cao thanh công cụ đổi sau khi tải font.
const shell=parent.document.getElementById('game'),bar=shell.firstElementChild
function fitShell(){
 const art=shell.querySelector(':scope>article')
 if(!art||!window.frameElement)return
 const rect=art.getBoundingClientRect(),frame=window.frameElement.getBoundingClientRect()
 // Parent rectangles include CSS zoom. The map needs unscaled iframe pixels.
 const scale=Number(parent.getComputedStyle(shell).zoom)||1
 const style=man.style
 style.setProperty('--top',(rect.top-frame.top)/scale+'px')
 style.setProperty('--side',(rect.left-frame.left)/scale+'px')
 style.setProperty('--height',rect.height/scale+'px')
 style.setProperty('--foot',shell.querySelector(':scope>footer').getBoundingClientRect().height/scale+'px')
 style.setProperty('--left-panel',parent.getComputedStyle(shell).getPropertyValue('--left-panel'))
 datMat()
}
const observer=new ResizeObserver(fitShell)
observer.observe(shell.querySelector(':scope>article'))
addEventListener('resize',fitShell)
const lock=new MutationObserver(()=>{
 bar.inert=!canh.hidden||!!document.querySelector('dialog[open]')
})
lock.observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden','open']})
addEventListener('pagehide',()=>{observer.disconnect();lock.disconnect()},{once:true})

function token(i){
 return '<i class="kv" style="background-position:'+((i-1)%4*100/3)+'% '+(i>4?100:0)+'%"></i>'
}
function khan(g){
 return guest(g)+'<p>'+token(8)+' Khăn Đỏ · '+(g.delay?'sau một mùa':'khi ký')+'</p><div class="lua">'+
 (state.roster.length>=Q.capacity(state)?'<button data-market>Dọn chỗ</button>':'<button class="son" data-sign="'+g.id+'" '+(g.price>s.bac?'disabled':'')+'>'+(g.price?'Ký · '+g.price+' bạc':'Ký miễn phí')+'</button>')+'</div>'
}
function bai(){
 const d=state.vd,g=d.guests.find(x=>x.khe),key=V.nextKhe(state),b=KHE[key],trip=d.trips.some(t=>KHE[t.key]),active=d.followKhe;
 const clues=Object.entries(KHE).filter(([k,b])=>b.manhmoi&&d.done.includes(k));
 let actions='';
 if(!buoc){
  if(g)actions=khan(g);
  else if(api.canDepart&&!d.done.includes('khe7')&&!trip)actions='<div class="lua"><button data-follow class="'+(active?'':'son')+'">'+(active?'Tạm dừng':'Theo Nhà khăn đỏ')+'</button>'+
   (active&&b?'<button class="son" data-visit="'+b.vung+'">'+VUNG[b.vung].ten+' · '+(VUNG[b.vung].khoa||'Hồi '+b.hoi)+'</button>':'')+'</div>'
 }
 const after=d.done.includes('khe7')?NHAKHE.tich+(d.scarfSeason?' Khăn Đỏ về phủ mùa '+d.scarfSeason+'.':''):d.retryKhe>state.season?'Hẹn gặp lại mùa '+d.retryKhe+'.':trip?'Đang đi · '+b.ten:b.ten;
 mo('Bài vị họ Bùi · '+clues.length+'/6', '<div class="kbook"><section><img src="'+(d.done.includes('khe7')?'a/khe.webp':'a/khe-npc7.webp')+'" alt="Bùi Khê"><h3>Nhà khăn đỏ</h3><p>“Nhà tôi thờ một người, mà bài vị mất chữ.”</p></section><section><h3>'+after+'</h3>'+
 (g?'<p>22 tuổi · Tăng trưởng A/A/A/A</p><p>Voi Không Lùi · Công +10%, cả đội +5% công.</p><p>Khăn Đỏ · Máu +12%, hút máu 12%.</p>':clues.map(([k,b])=>'<div>'+token(b.hoi)+'<span>'+b.manhmoi+'</span></div>').join('')||'<p>Trường làng Phong Châu · '+(VUNG.phongchau.khoa||'Hồi 1')+'</p>')+
 (d.hintsKhe&&!d.done.includes('khe7')?'<p>Thầy đồ · '+NHAKHE.goiy.slice(0,d.hintsKhe).join(' ')+'</p>':'')+actions+'</section></div>',1)
}
// Nền thoại và chỉ số câu chuyển sang tranh sự kiện theo hồi.
const kheBase=[null,'khe-nen7','khe-nen2','khe-nen3','khe-nen4','khe-nen5','khe-nen6','khe-nen7'];
const kheMoment=[null,4,2,6,5,1,6,2];
function kheQuestions(q){
 const j=q.answers.length,ask=[...NHAKHE.hoi,NHAKHE.tenHoi][q.questions[j]];
 return '<div class="chon giay hoi"><h3>'+ask[0]+'<small>Bài vị · '+(j+1)+'/3</small></h3>'+
 q.orders[j].map((x,n)=>'<button data-reply="'+n+'" data-index="'+j+'"><i>'+(n+1)+'</i><span>'+ask[x]+'</span></button>').join('')+
 '<button class="xem" data-bai>Xem manh mối</button></div>'
}
function kheEnd(t){
 const b=KHE[t.key],r=t.result,g=s.cho.find(x=>x.id===t.id);
 buoc={...t,xong:true};canh.hidden=false;
 const text=r.win?b.dung:r.score===1&&t.quiz.answers.at(-1)===1?'“Đúng tên bà rồi. Nhưng chuyện của bà, sang năm anh kể lại cho tôi nhé.”':b.sai;
 canh.innerHTML=nen(kheBase[7])+'<div class="ketqua giay"><h2>'+(r.win?NHAKHE.to:'Hẹn mùa sau')+'</h2>'+
 '<p class="ke">'+text+'</p><p class="tich">'+(r.win?NHAKHE.tich:'Thầy đồ · '+NHAKHE.goiy[state.vd.hintsKhe-1])+'</p>'+
 '<div class="qua"><div>'+icon('xp')+r.loot.join(' · ')+'</div></div>'+(g?khan(g):'')+
 '<div class="nut"><button data-nhan class="'+(g?'':'son')+'">'+(g?'Để sau':'Nhận')+'</button></div></div>';
 canh.querySelector('[data-nhan]').focus({preventScroll:true})
}

sync();ve();resume();
