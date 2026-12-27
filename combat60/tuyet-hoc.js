'use strict';
// Chỉ hiển thị. Không rút số ngẫu nhiên từ mô phỏng hay tạo thêm lần trúng.
const HinhTuyetHoc=(()=>{
 const tat=()=>hatTat();
 const {sin,cos,PI}=Math;
 const mo=()=>VFXOPT.lowFlash ? .47 : 1;
 function anh(parent,texture,ax=.5,ay=.5){
  const s=new PIXI.Sprite(texture);s.anchor.set(ax,ay);parent.addChild(s);return s
 }
 function song(u,n){
  if(tat())return;
  const x=u.x,y=u.y,f=u.face,t=G.t,life=.62;
  const front=()=>x+f*(64+836*(1-(1-cl((G.t-t)/life))**1.55));
  WaveInk.release(u);
  WaveInk.crest(front,y,f,scaleAt(y)*(n===3?1:.86),148,life);
  BQSceneFX.play('phuthuyen',x,y,f,{front});
 }
 function coc(u,x,y){
  if(tat())return;
  // Bảy đầu tre vạt chéo của Rừng Giáo. Đường báo vẫn theo vùng luật suốt 5 giây.
  for(let i=0;i<7;i++){
   const a=2*PI*i/7-PI*.5;
   window.fxEvent?.('giaodai',u,{i,x:x+278*cos(a),y:y+137*sin(a),pop:0},4,.28)
  }
 }
 function tuong(x){
  LuaMatSan(x,(GY0+GY1)/2,(GY1-GY0)/2,6.4,false,true)
 }
 function phao(u,k){
  if(tat())return;
  window.fxEvent?.('thanco',u,k.x,k.y);
  BQSceneFX.play('thanco',k.x,k.y,u.face)
 }
 // Mỗi lần ôm có lịch sử riêng. Lưu texture và phép biến đổi lúc người bị quật còn đang trên tay.
 function bong(u,b,dai){
  if(tat())return;
  const g=new PIXI.Container(),echo=[anh(g,PIXI.Texture.EMPTY),anh(g,PIXI.Texture.EMPTY)];
  const poses=[],inv=new PIXI.Matrix(),m=new PIXI.Matrix();
  addFx(g,L.under,dai,(o,p)=>{
   const s=b.spr;
   g.visible=!!(s?.visible&&!s.destroyed&&b.heldBy===u&&b.st!=='dead'&&u.st!=='dead'&&p<1);
   if(!g.visible)return;
   g.getGlobalTransform(inv).invert();s.getGlobalTransform(m);
   const matrix=inv.clone().append(m);
   // Giữ pivot như V7. dien-hoat thu sprite ngay trước render.
   matrix.a*=.795;matrix.b*=.795;matrix.c*=.795;matrix.d*=.795;
   poses.push({matrix,t:G.vt,texture:s.texture,x:s.anchor.x,y:s.anchor.y,r:b.c.rotation});
   while(poses.length>1&&G.vt-poses[0].t>.16)poses.shift();
   echo.forEach((e,i)=>{
    const d=(i+1)/30,last=poses.find(a=>G.vt-a.t<=d+.013);
    e.visible=false;if(!last||last.t===G.vt)return;
    const dist=Math.hypot(matrix.tx-last.matrix.tx,matrix.ty-last.matrix.ty)+100*Math.abs(last.r-b.c.rotation);
    if(dist<4||dist>300)return;
    e.visible=true;e.texture=last.texture;e.anchor.set(last.x,last.y);e.setFromMatrix(last.matrix);
    e.tint=0xfff5df;e.alpha=(i ? .105 : .225)*sm(4,27,dist)
   })
  })
 }
 return {song,coc,tuong,phao,bong}
})();

/* Tuyệt chiêu Đô Vật. Chọn nhánh bằng u.tuyetHoc = 'khoa' | 'quat'; không đặt thì giữ chiêu gốc.
   Đo thời gian bằng addFx (không dùng after: trong ULT after bị nhân AFTK). */
(()=>{
const TAM=500,NAP=1,
 KH={dai:7,nhip:.5,mul:.5,quat:4,giam:.4,mau:.5},                         // Khóa Chủ Tướng
 QL={so:3,mul:2.4,nem:150,choang:1.2,dai:.7,nghi:.1,toiThieu:2,noi:850,cho:2};            // Quật Liên Hoàn: dai = thời gian một cú nhấc và quật
const MAU=window.BQMauChieu.dovat,CHO=2,TEN={khoa:'Cầm Long Tỏa',quat:'Liên Hoàn Quật'},H=()=>window.TuyetHocDoVatHinh||{},nh=u=>u&&u.key==='dovat'&&!u.ghost?u.tuyetHoc:null;
const hopLe=(u,e)=>!!e&&e.st!=='dead'&&!e.ghost&&tsHopLe(u,e)&&foes(u).includes(e);
const gan=(u,tam=TAM)=>foes(u).filter(e=>hopLe(u,e)&&Math.hypot(e.x-u.x,e.y-u.y)<=tam);
const manh=u=>gan(u).sort((a,b)=>b.d.dmg-a.d.dmg||dist(u,a)-dist(u,b))[0]||(hopLe(u,u.tgt)?u.tgt:null);
const nha=u=>{if(G.ultBusy===u){G.ultBusy=null;if(G.focus===u)G.focus=null}};
const hoan=u=>{u.rage=Math.min(100,u.rage+(u.d.cost||100));if(G.ultBusy===u)endUlt(u,.2)};
const dem=(u,k,n=1)=>{const o=u.thDem||(u.thDem={cast:0,om:0,xong:0,cu:0});o[k]+=n};
// hẹn giờ theo nhịp trận, tự bỏ khi đổi trận
const hen=(s,fn)=>{const g=G;let xong=0;addFx(new PIXI.Container(),L.under,s,(o,p)=>{if(p>=1&&!xong){xong=1;if(G===g&&!G.over)fn()}})};
const diem=b=>({x:b.x,y:b.y-40});

function nap(u,chon,ra){if(u.st==='dead'||u.ghost){nha(u);return}
 let cur=chon(u),xong=0;if(!cur){hoan(u);return}
 window.emit3?.('charge',cur.x,cur.y,u.face,cur);
 const g=new PIXI.Graphics();
 addFx(g,L.under,NAP,(o,p)=>{if(u.st==='dead'||u.ghost){if(!xong){xong=1;nha(u)}g.clear();return}
  if(!hopLe(u,cur))cur=chon(u)||cur;
  const s=scaleAt(cur.y),r=lerp(240,90,p)*s;g.clear().ellipse(cur.x,cur.y,r,r*.42).stroke({width:9,color:MAU,alpha:.9}).ellipse(cur.x,cur.y,r,r*.42).stroke({width:2,color:0xffffff,alpha:.9});
  if(p>=1&&!xong){xong=1;ra(u,cur)}})}

/* ---------- chạy lao tới đích: dời thật từng nhịp, dáng chạy, người đổ về trước ---------- */
const LAO={toc:1900,min:.16,max:.42,sat:120};
function lao(u,e,n,toi,mat){const x0=u.x,y0=u.y,dir=Math.sign(e.x-x0)||u.face,dx=()=>cl(e.x-dir*LAO.sat,ARENA.left+120,ARENA.right-120),d=Math.hypot(dx()-x0,e.y-y0);
 tsNhaUlt(u);nha(u);if(d<70)return toi(e);
 const dai=cl(d/LAO.toc,LAO.min,LAO.max),glide=window.BQGlide(u,x0,y0,dx()-x0,e.y-y0),m=u.thLao={t:0,dai,x0,y0,dir,n},g=G;glide.progress=0;u.khoa=true;u.face=dir;H().luot?.(u,x0,y0,dai,n);
 addFx(new PIXI.Container(),L.under,dai+1,(o,p,dt)=>{if(u.thLao!==m||G!==g)return;
  if(u.st==='dead'||u.ghost||G.over){u.thLao=null;u.rot=0;return}
  if(!hopLe(u,e)){glide.cancel=true;xong();return mat()}
  m.t+=dt;const q=cl(m.t/dai),k=.4*q+.6*sm(0,1,q);glide.progress=k;u.x=lerp(x0,dx(),cl(k));u.y=lerp(y0,e.y,cl(k));u.face=dir;u.rot=dir*.2*Math.sin(Math.PI*Math.min(1,q*1.15));
  if(q>=1){xong();toi(e)}});
 function xong(){u.thLao=null;u.rot=0;u.khoa=false}}
{const ot=unitTick;unitTick=function(u,dt){if(!u.thLao||u.st==='dead')return ot(u,dt);const s0=u.stun;u.stun=1e3;try{ot(u,dt)}finally{u.stun=s0;if(u.st!=='dead'&&u.thLao)u.st='move'}}}

/* ---------- A · Khóa Chủ Tướng ---------- */
function khoa(u){nap(u,manh,(u,b)=>{if(!hopLe(u,b))b=manh(u);if(!b){hoan(u);return}
 const bat=b=>{if(!hopLe(u,b)){hoan(u);return}
 if(!grab(u,b,KH.dai,quatDon)){hoan(u);return}
 dem(u,'om');BQSkillUltArt.grabStart(u,b,KH.dai);HinhTuyetHoc.bong(u,b,KH.dai);nha(u);shake(.3);dust(b.x,b.y,5,0);
 let acc=0,t=0;const ve=H().khoa;if(ve)ve(u,b,KH.dai);const g=new PIXI.Graphics();g.thKhoa=1;g.visible=!ve;
 addFx(g,L.under,KH.dai,(o,p,dt)=>{g.clear();if(u.st==='dead'||b.st==='dead'||b.heldBy!==u||b.apart!=='grab')return;
  t+=dt;const x=(u.x+b.x)/2,s=scaleAt(u.y),R=200*s,con=cl(1-t/KH.dai),a0=-Math.PI/2;
  // vòng sới vơi dần: phần sáng là thời gian còn lại
  g.ellipse(x,u.y,R,R*.42).fill({color:0x1a0f08,alpha:.35}).stroke({width:10,color:0x1a0f08,alpha:.6});
  for(let i=0,n=Math.ceil(48*con);i<n;i++){const a=a0+i/48*6.2832,b1=a0+Math.min(i+1,48*con)/48*6.2832;g.moveTo(x+Math.cos(a)*R,u.y+Math.sin(a)*R*.42).lineTo(x+Math.cos(b1)*R,u.y+Math.sin(b1)*R*.42)}
  g.stroke({width:7,color:MAU,alpha:1});
  acc-=dt;if(acc<=0&&dt>0){acc+=KH.nhip;H().siet?.(u,b);hurt(u,b,u.d.dmg*0.65,{ult:1,contactPoint:diem(b)});b.pvx=b.pvz=0}})};lao(u,b,1,bat,()=>{const c=manh(u);c?lao(u,c,1,bat,()=>hoan(u)):hoan(u)})})}
function quatDon(a,b){dem(a,'xong');BQSkillUltArt.slam(a,b);window.emit3?.('slam',b.x,b.y,a.face,b);if(b.st!=='dead')hurt(a,b,a.d.dmg*5,{ult:1,heavy:1,contactPoint:diem(b)});
 shake(.7);stop(.1);if(H().quatDon)return H().quatDon(a,b.x,b.y);dust(b.x,b.y,6,0);ring(b.x,b.y,20,130,.35,MAU,12,L.under,{bac:'tuyet'})}
HOOK.on('trung',(src,t,amt)=>nh(t)==='khoa'&&t.holds?amt*(1-KH.giam):amt);

/* ---------- B · Quật Liên Hoàn ---------- */
const chonGan=(u,bo)=>gan(u,bo&&bo.size?QL.noi:TAM).filter(e=>!bo||!bo.has(e)).sort((a,b)=>dist(u,a)-dist(u,b))[0]||null;
function quatLien(u){nap(u,chonGan,(u,b)=>{const bo=new Set();let n=0;
 const ke=e=>{if(u.st==='dead'||u.ghost||G.over)return;if(!hopLe(u,e)||bo.has(e))e=chonGan(u,bo);
  if(!e){if(!n)hoan(u);return}
  lao(u,e,n+1,bat,()=>ke(null))};
 const bat=e=>{if(u.st==='dead'||G.over)return;if(!hopLe(u,e))return ke(null);
  if(!grab(u,e,QL.dai,(a,t)=>{BQSkillUltArt.slam(a,t);window.emit3?.('slam',t.x,t.y,a.face,t);dem(a,'cu');const cuoi=n>=QL.so,x=t.x,y=t.y;
    if(t.st!=='dead')hurt(a,t,a.d.dmg*3,{ult:1,heavy:1,contactPoint:diem(t)});
    if(t.st!=='dead'){t.pvx=t.pvz=0;knock(t,QL.nem,a.side?-1:1);addSt(t,'stun',QL.choang,{src:a})}
    shake(cuoi?.8:.4);if(H().cu)H().cu(a,x,y,n,cuoi);else{dust(x,y,cuoi?8:4,0);ring(x,y,20,cuoi?240:150,.35,MAU,cuoi?14:9,L.under,{bac:cuoi?'tuyet':'chuDong'})}
    if(!cuoi)hen(QL.nghi,()=>ke(null))})){if(!n)hoan(u);return}
  n++;bo.add(e);BQSkillUltArt.grabStart(u,e,QL.dai);HinhTuyetHoc.bong(u,e,QL.dai);BQSkillUltArt.state(u).nhanh=1;nha(u);
  if(n===1)dem(u,'om');};
 ke(b)})}
// một cú ngắn: trải đủ khung nhấc, lộn, quật trong cả thời lượng
{const of=BQSkillUltArt.gripFrame;BQSkillUltArt.gripFrame=v=>v.nhanh?15+26*cl((G.t-v.start)/v.duration):of(v)}

/* ---------- nối vào chiêu gốc ---------- */
{const ou=ULT.dovat;ULT.dovat=u=>{const k=nh(u);if(!k)return ou(u);dem(u,'cast');return(k==='khoa'?khoa:quatLien)(u)}}
// AI: chờ đúng lúc tối đa CHO giây rồi vẫn tung
{const ot=tryUlt;tryUlt=function(u){const k=nh(u);if(!k||u.st==='dead'||u.rage<(u.d.cost||100))return ot(u);
  if(u.holds||u.thLao)return false;
  const ok=k==='khoa'?u.hp>=u.max*KH.mau&&!!manh(u):gan(u).length>0&&gan(u,QL.noi).length>=QL.toiThieu;
  if(!gan(u).length&&k==='quat')return false;
  if(u.d.ult!==TEN[k])u.d=Object.assign(Object.create(Object.getPrototypeOf(u.d)),u.d,{ult:TEN[k]});
  if(ok||u.want){u.thCho=null;return ot(u)}
  if(u.thCho==null)u.thCho=G.t;if(G.t-u.thCho<(k==='quat'?QL.cho:CHO))return false;return ot(u)}}
window.TuyetHocDoVat={KH,QL,TEN};
})();

/* Tuyệt Học 16 quân. Nhánh lấy từ thẻ <quân>_th_{u,a,p}{a,b}; thẻ rèn: _th_ren_u, _th_nen (tuyệt chiêu), _th_ren_a, _th_nhanh (chủ động).
   Nạp sau manager-bridge60.js. Giờ đo bằng addFx, không dùng after (after trong ULT bị nhân AFTK). Hình chỉ dùng đồ có sẵn, chờ bộ VFX riêng. */
(()=>{
const N={U:{},A:{},P:{}};
// Giữ sắc lửa của pháo gốc cho đúng các hiệu ứng sinh ra lúc trúng đạn.
function trungPhao(u,e,heSo){
 const mark=fxs.length;
 dam(u,e,heSo,{heavy:1});
 for(let i=mark;i<fxs.length;i++){
  const o=fxs[i].o;
  if(o)o.tint=0xda8039
 }
}
const song=u=>!!u&&u.st!=='dead'&&!u.ghost&&!G.over;
const nhU=u=>u&&!u.ghost&&u.thU&&N.U[u.key]?.[u.thU],nhA=u=>u&&!u.ghost&&u.thA&&N.A[u.key]?.[u.thA],nhP=u=>u&&!u.ghost&&u.thP&&N.P[u.key]?.[u.thP];
const col=u=>window.BQMauChieu?.[u.key]??0xffd897,cach=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*2);
const dich=u=>foes(u).filter(e=>e.st!=='dead'&&!e.ghost),ban=u=>mates(u).filter(m=>m.st!=='dead'&&!m.ghost&&!isApart(m));
const ganDich=(u,r,tam=u)=>dich(u).filter(e=>cach(tam,e)<=r).sort((a,b)=>cach(tam,a)-cach(tam,b));
const lan=(u,dai,rong=130)=>dich(u).filter(e=>(e.x-u.x)*u.face>-20&&Math.abs(e.x-u.x)<=dai&&Math.abs(e.y-u.y)<=rong).sort((a,b)=>Math.abs(a.x-u.x)-Math.abs(b.x-u.x));
const yeu=u=>ban(u).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0],chuLuc=u=>ban(u).filter(m=>m!==u).sort((a,b)=>b.d.dmg-a.d.dmg)[0]||u;
const cum=(u,r,tam=1e9)=>{let best=null,n=0;for(const e of dich(u)){if(cach(u,e)>tam)continue;const k=ganDich(u,r,e).length;if(k>n){n=k;best=e}}return best&&{x:best.x,y:best.y,n,t:best}};
const dem=(u,k,n=1)=>{const o=u.thD||(u.thD={});o[k]=(o[k]||0)+n};
const dam=(u,e,c,o={})=>{if(!song(u)||!e||e.st==='dead')return 0;const h=e.hp;hurt(u,e,u.d.dmg*c,{ult:1,...o});return Math.max(0,h-Math.max(0,e.hp))};
// thẻ rèn: phần sát thương, hồi, khiên, nộ và tăng lực sinh ra trong chính chiêu đó mạnh thêm
const bac=(u,t)=>window.BQUpgrades?BQUpgrades.value(u,'th_'+t):0;
const ren=(u,s)=>1+(s==='ULTIMATE'?bac(u,'ren_u'):s==='ACTIVE'?bac(u,'ren_a'):0);
const luc=(u,c=BQUpgrades.context)=>u&&c&&c.owner===u&&!c.secondary&&!u.ghost?ren(u,c.slot):1,lucCh=()=>luc(BQUpgrades.context?.owner);
// báo cho thẻ cũ biết chiêu nhánh vừa làm việc tương đương chiêu gốc
const lua=(u,x,y,r,s)=>(G.comboZones??=[]).push({x,y,r,end:G.t+s,owner:u});
const bao=(u,ten,p={})=>BQUpgrades.emit(ten,u,p);
const damA=(u,e,c,o={})=>dam(u,e,c,{ult:0,...o});

/* ---------- giờ và chuyển động ---------- */
const hen=(u,s,fn)=>{const g=G;let x=0;addFx(new PIXI.Container(),L.under,s,(o,p)=>{if(p>=1&&!x){x=1;if(G===g&&song(u))fn()}})};
const nhip=(u,dai,buoc,fn,o={})=>{const g=G,tong=Math.round(dai/buoc);let t=0,n=0,het=0;const dung=()=>{if(!het){het=1;o.het?.()}};
 addFx(new PIXI.Container(),L.under,dai+.5,(q,p,dt)=>{if(het)return;if(G!==g||!song(u)||o.ngat?.())return dung();t+=dt;
  while(!het&&n<tong&&t+1e-6>=(n+(o.ngay?0:1))*buoc){n++;fn(n)}if(n>=tong&&t>=dai-1e-6)dung()})};
// dời một người tới điểm trong s giây, không nhảy cóc
const doi=(u,x,y,s,xong,giua)=>{const g=G,x0=u.x,y0=u.y,X=cl(x,ARENA.left+120,ARENA.right-120),Y=cl(y,GY0+60,GY1-20);let t=0,h=0;
 const glide=window.BQGlide(u,x0,y0,X-x0,Y-y0);glide.progress=0;
 addFx(new PIXI.Container(),L.under,s+.5,(o,p,dt)=>{if(h)return;if(G!==g||!song(u)||isApart(u)){h=1;return}t+=dt;const q=cl(t/s);glide.progress=sm(0,1,q);u.x=lerp(x0,X,sm(0,1,q));u.y=lerp(y0,Y,sm(0,1,q));giua?.(q);if(q>=1){h=1;xong?.()}})};

/* ---------- hình tạm ---------- */
const vong=(u,x,y,r,dai,c=col(u))=>{const g=new PIXI.Graphics();addFx(g,L.under,dai,(o,p)=>{const a=Math.min(1,p*12)*(1-sm(.88,1,p));
 g.clear().ellipse(x,y,r,r*.5).fill({color:c,alpha:.1*a}).stroke({width:6,color:VT.toi(c,.35),alpha:.6*a}).ellipse(x,y,r,r*.5).stroke({width:2.5,color:c,alpha:.95*a})})};
const no=(u,x,y,r,big)=>{ring(x,y,20,r,.4,col(u),big?13:8,L.under,{bac:big?'tuyet':'chuDong'});dust(x,y,big?6:3,0)};

/* ---------- trạng thái ---------- */
// Đỡ gạt của Tăng Nhân đỡ trọn đòn: hiệu ứng xấu đi kèm trong cùng lần tung cũng mất.
const doTron=(s,t)=>{const p=t?.doTron;return !!p&&!!s&&p.src===s&&(p.t===G.t||!!p.ctx&&p.ctx===BQUpgrades.context)};
{const xau=new Set(['stun','slow','weak','sunder','taunt','burn','mark','ctSlow','ctRoot']),chu=()=>BQUpgrades.context?.owner;
 const oa=addSt;addSt=function(t,k,d,o){if(xau.has(k)&&doTron(o?.src||o?.by||chu(),t))return;return oa(t,k,d,o)};
 const ok=knock;knock=function(t,px,dir){if(doTron(chu(),t))return;return ok(t,px,dir)};
 const oh=airborne;airborne=function(t,d,h){if(doTron(chu(),t))return;return oh(t,d,h)}}
const cham=(u,t,f,s,id='x')=>{if(t.noCC||doTron(u,t))return;const tag='th:'+u.fighterId+id,a=t.ctSlows||(t.ctSlows=[]),p=a.find(q=>q.tag===tag);if(p){p.fraction=f;p.until=G.t+s}else a.push({tag,fraction:f,until:G.t+s})};
const giu=(t,s)=>{if(!t.noCC)t.ctRootUntil=Math.max(t.ctRootUntil||0,G.t+s)};
const choang=(u,t,s)=>addSt(t,'stun',s,{src:u}),pha=(u,t,s)=>addSt(t,'sunder',s,{src:u});
const khien=(u,t,f,s)=>{(t.bqShields||(t.bqShields={}))['th:'+u.fighterId]={remaining:t.max*f*luc(u),until:G.t+s,owner:u,card:u.key+'_th'};t.shF=1};
const manh=(t,f,s)=>{t.thManh={f:f*lucCh(),until:G.t+s}},nhanh=(t,f,s)=>{t.thNhanh={f:f*lucCh(),until:G.t+s}};
const bot=(u,t,f,s)=>{(t.bqBuffs||(t.bqBuffs={}))['th:'+u.fighterId]={owner:u,card:u.key+'_th',kind:'reduction',fraction:Math.min(.6,f*luc(u)),until:G.t+s}};
const themNo=(t,n)=>{t.rage=cl(t.rage+n*lucCh(),0,100)};
const nha=u=>{if(u.st==='ult'){setSt(u,'idle',8);u.goalFix=null;u.cd=.4}if(G.ultBusy===u){G.ultBusy=null;if(G.focus===u)G.focus=null}};
const hoan=u=>{u.rage=Math.min(100,u.rage+(u.d.cost||100));if(G.ultBusy===u)endUlt(u,.2)};
// đứng yên thi triển: không đi, không đánh; bị choáng thật thì u.stun vẫn trôi
const dung=(u,s)=>{nha(u);u.thDung=G.t+s;u.khoa=true};
const chan=u=>{u.thDung=0;u.khoa=!!(u.dm&&(u.dm.bay||u.dm.sink||u.dm.giu||u.dm.vat))};
{const ot=unitTick;unitTick=function(u,dt){
 if(song(u)&&u.thDung){if(u.thDung>G.t){const s=u.stun;u.stun=1e3;try{ot(u,dt)}finally{u.stun=Math.max(0,s-dt);if(u.st!=='dead'&&u.st!=='ult')u.st='idle'}nhU(u)?.tick?.(u,dt);return}chan(u)}
 ot(u,dt);if(!song(u)||!(dt>0))return;nhU(u)?.tick?.(u,dt);if(u.stun>0)return;
 const p=nhP(u);let f=u.thNhanh?.until>G.t?1+u.thNhanh.f:1;if(p?.toc)f*=p.toc;
 if(f!==1&&!u.khoa&&u.st!=='ult')u.cd-=dt*(f-1);p?.tick?.(u,dt)}}
{const om=mvSpd;mvSpd=function(u){return om(u)*(nhP(u)?.chay||1)}}

/* ---------- sát thương: nội tại, tăng lực, phản đòn, nối sát thương ---------- */
let trongLop=0;const NOI=new Set();
const thuong=(s,o)=>{const c=o.bqContext||BQUpgrades.context;return !!s&&!!c&&c.owner===s&&c.slot==='BASIC'&&!o.ult};
{const oh=hurt;hurt=function(s,t,a,o={}){
 if(!t||t.st==='dead')return oh(s,t,a,o);
 const b=thuong(s,o),that=s&&!s.ghost;if(that&&b)a*=s.key==='codong'?0.9:s.key==='cungthu'?0.9:1;if(that&&!o.generatedByUpgrade)a*=luc(s,o.bqContext||BQUpgrades.context);
 if(that&&!trongLop){const p=nhP(s);if(p?.danh)a*=p.danh(s,t,o,b);if(s.thManh?.until>G.t)a*=1+s.thManh.f;
  for(const m of G.units){if(m===s||!song(m))continue;const q=nhP(m);if(!q)continue;if(m.side===s.side){if(q.giup)a*=q.giup(m,s,t)}else if(q.ep)a*=q.ep(m,s)}}
 const p=nhP(t);if(p?.chiu)a*=p.chiu(t,s,o);for(const m of G.units)if(m.side===t.side&&m!==t&&song(m)){const q=nhP(m);if(q?.che)a*=q.che(m,t,s)}
 const h=t.hp,r=oh(s,t,a,o),d=h-Math.max(0,t.hp);
 if(d>0&&!trongLop){trongLop++;try{
  if(that){nhP(s)?.trung?.(s,t,d,o,b);nhU(s)?.trung?.(s,t,d,o,b)}
  if(song(t)&&s){nhP(t)?.nhan?.(t,s,d,o,b);nhU(t)?.nhan?.(t,s,d,o,b)}
  for(const n of NOI){if(n.g!==G||n.het<=G.t||!song(n.u)){NOI.delete(n);continue}if(s&&s.side===n.u.side&&n.ds.includes(t))for(const e of n.ds)if(e!==t&&e.st!=='dead'&&!isApart(e)){dem(n.u,'noi',d*0.55);dot(e,d*0.55/BQStats.damageMultiplier(e,{dot:1},n.u),n.u)}}/* d đã trừ giáp, không trừ lần nữa */
 }finally{trongLop--}}
 return r}}
{const ok=kill;kill=function(t,src,dir){if(t&&!t.ghost&&t.st!=='dead'){if(t.thBatTu>G.t){t.hp=1;return}const n=nhU(t);if(n?.chet&&n.chet(t,src))return}
 const s0=t&&t.st!=='dead',r=ok(t,src,dir);if(s0&&t.st==='dead'&&!t.ghost){t.thNga=G.t;if(src&&song(src)&&src.side!==t.side){nhP(src)?.ha?.(src,t);nhU(src)?.ha?.(src,t)}}return r}}
{const ol=heal;heal=function(t,a){if(t?.thCam>G.t)return;return ol(t,a*lucCh())}}
{const od=dot;dot=function(t,a,src){return od(t,a*luc(src),src)}}
// Vách Sắt: tuyệt chiêu bắn tới cũng bị tường chặn
{const vach=(u,o)=>o.ult&&foes(u).some(e=>e.thVach>G.t)?{...o,ult:0}:o;
 const oa=arrow;arrow=function(u,x,y,t,d,o={}){return oa(u,x,y,t,d,vach(u,o))};const ob=bolt;bolt=function(u,x,y,t,d,o={}){return ob(u,x,y,t,d,vach(u,o))}}

/* ========== TUYỆT CHIÊU ==========
   cho(u): lúc AI nên tung; toi: chờ tối đa bao nhiêu giây rồi vẫn tung (Infinity = chỉ tung khi đúng) */
N.U.nongbinh={
 A:{ten:'Tiên Phong',toi:6,cho:u=>!!ganDich(u,300)[0],
  tick(u){if(!u.thMo){u.thMo=1;u.rage=Math.max(u.rage,60)}},
  run(u){u.thXT=G.t+11;nhanh(u,1,11);bot(u,u,0.3,11);BQMotion.farm?.buff?.(u);no(u,u.x,u.y,220,1);nhip(u,11,1,()=>{const san=u.max*.15;if(u.hp>san)u.hp=Math.max(san,u.hp-u.max*0.01)});endUlt(u,.5)},
  trung(u,t,d){if(u.thXT>G.t)heal(u,d*0.6)}},
 B:{ten:'Hồi Quang',toi:Infinity,cho:()=>false,
  chet(u){if(u.thHQ)return false;u.thHQ={ha:0};u.hp=1;const s=5.5*ren(u,'ULTIMATE');u.lmEnd=G.t+s;addSt(u,'lieumang',s,{src:u});khung(u,'ULTIMATE',()=>{});BQMotion.farm?.buff?.(u);no(u,u.x,u.y,260,1);dem(u,'cast');return true},
  ha(u){const q=u.thHQ;if(q&&!q.xong){if(q.ha<2)u.lmEnd+=2;q.ha++}},
  tick(u){const q=u.thHQ;if(q&&!q.xong&&u.lmEnd<=G.t){q.xong=1;if(q.ha){u.hp=Math.max(u.hp,u.max*0.2*ren(u,'ULTIMATE'));dem(u,'songLai')}else kill(u,null,0)}}}};
N.U.phuthuyen={
 A:{ten:'Tam Trùng Lãng',toi:4,cho:u=>lan(u,900,170).length>=2,
  run(u){nhip(u,2.1,.7,n=>{HinhTuyetHoc.song(u,n);shake(.3);
   for(const e of lan(u,900,170)){dam(u,e,1.7);if(e.st!=='dead'){e.pvx=0;knock(e,100,u.face);cham(u,e,.25,2)}}},{ngay:1});endUlt(u,2)}},
 B:{ten:'Cứu Viện',toi:8,cho:u=>{const m=yeu(u);return !!m&&m.hp<m.max*.55},
  run(u){const m=ban(u).filter(q=>q!==u&&!q.khoa).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]||u;khien(u,m,.3,5);cleanse(m);dem(u,'khien');if(m!==u)doi(m,u.x-(u.side?-1:1)*130,u.y,.35);BQSceneFX.play('phuthuyen',m.x,m.y,u.face);endUlt(u,.7)}}};
N.U.giaodai={
 A:{ten:'Xuyên Trận',toi:4,cho:u=>lan(u,700).length>=2,
  run(u){hen(u,.25,()=>{const c=chest(u);BQMotion.spear?.slam?.(u);catThang(c.x,c.y,u.x+u.face*700,c.y,col(u),{bac:'tuyet',dur:.35,w:1.6,tia:0,sy:u.y});shake(.7);
   lan(u,700).slice(0,3).forEach((e,i)=>{dam(u,e,i?2.5:4.5,{heavy:1});if(e.st!=='dead')pha(u,e,5)})});endUlt(u,1)}},
 B:{ten:'Thương Trận',toi:4,cho:u=>ganDich(u,300).length>=2,
  run(u){const x=u.x,y=u.y,cd=new Map();vong(u,x,y,290,5);HinhTuyetHoc.coc(u,x,y);BQMotion.spear?.slam?.(u);shake(.6);
   nhip(u,5,.25,()=>{for(const e of ganDich(u,290,{x,y}))if(!((cd.get(e)||0)>G.t)){cd.set(e,G.t+1.5);dam(u,e,1.2);if(e.st!=='dead')giu(e,.8);no(u,e.x,e.y,70)}},{ngay:1});endUlt(u,.9)}}};
N.U.lienchau={
 A:{ten:'Bạo Vũ Liên Nỏ',toi:3,cho:u=>ganDich(u,u.d.range).length>=2,
  run(u){BQSkillUltArt.volleyStart(u);let n=0;nhip(u,4,.2,()=>{const es=ganDich(u,u.d.range);if(!es.length)return;const c=chest(u);arrow(u,c.x+u.face*120,c.y-40,es[n++%es.length],u.d.dmg*.5,{ult:1,gop:2})},
   {ngat:()=>u.stun>0||u.st!=='ult',het(){BQSkillUltArt.volleyEnd(u);if(G.ultBusy===u)endUlt(u,.15)}})}},
 B:{ten:'Định Hồn Tiễn',toi:3,cho:u=>!!u.tgt&&cach(u,u.tgt)<=u.d.range,
  run(u){const t=u.tgt;BQSkillUltArt.volleyStart(u);nhip(u,1.2,.2,n=>{if(!t||t.st==='dead'||!foes(u).includes(t))return;const c=chest(u);arrow(u,c.x+u.face*120,c.y-40,t,u.d.dmg*1.3,{ult:1,gop:2});if(n===6)hen(u,.3,()=>{if(t.st!=='dead')choang(u,t,2.5)})},
   {ngat:()=>u.stun>0,het(){BQSkillUltArt.volleyEnd(u);if(G.ultBusy===u)endUlt(u,.2)}})}}};
const conMoi=u=>dich(u).filter(e=>tsHopLe(u,e)).sort((a,b)=>(b.key==='thaythuoc')-(a.key==='thaythuoc')||b.rage-a.rage)[0];
N.U.nguoinhai={
 A:{ten:'Trầm Uyên',toi:Infinity,cho:u=>!!conMoi(u)&&!tach().pool,
  run(u){const b=conMoi(u);if(!b||!soloPool(u,b,5,{bonus:.8*luc(u)}))return hoan(u);window.fxEvent?.('nguoinhai',b,u);b.thCam=G.t+6;dem(u,'trung');const P=tach().pool,g=G;let h=0;
   addFx(new PIXI.Container(),L.under,12,()=>{if(h||G!==g||tach().pool===P)return;h=1;b.thCam=0;if(song(u)&&b.st!=='dead'){u.hp=Math.max(1,u.hp-u.max*.2);dem(u,'hut')}})}},
 B:{ten:'Thủy Quỷ',toi:3,cho:u=>dich(u).length>=2,
  run(u){const ds=dich(u).sort((a,b)=>(a.d.kind==='melee')-(b.d.kind==='melee')||a.hp-b.hp).slice(0,3);dung(u,.9*ds.length+.3);let i=0;
   const ke=()=>{const e=ds[i++];if(!e)return chan(u);if(e.st==='dead'||!foes(u).includes(e))return ke();sink(u,.2);
    hen(u,.22,()=>{const d=Math.sign(e.x-u.x)||1;u.x=cl(e.x-d*100,ARENA.left+120,ARENA.right-120);u.y=e.y;u.face=Math.sign(e.x-u.x)||1;sink(u,.2,{nguoc:true});window.fxEvent?.('wet',u);
     hen(u,.28,()=>{if(e.st!=='dead'&&foes(u).includes(e)){dam(u,e,3,{heavy:1});no(u,e.x,e.y,130,1)}hen(u,.3,ke)})})};ke()}}};
N.U.tangnhan={
 A:{ten:'Cuồng Phong',toi:4,cho:u=>ganDich(u,380).length>=2,
  run(u){u.thMua=G.t;vong(u,u.x,u.y,350,3.5);bot(u,u,.4,3.5);nhip(u,3.5,.5,()=>{for(const e of ganDich(u,380)){if(cach(u,e)>150)knock(e,70,u.x-e.x);if(cach(u,e)<=260)dam(u,e,1.2)}ring(u.x,u.y,320,60,.4,col(u),9,L.under,{bac:'tuyet'})},{ngay:1});endUlt(u,3.5)}},
 B:{ten:'Kim Cang',toi:4,cho:u=>!!ganDich(u,240)[0],
  run(u){dung(u,6);u.thMua=G.t;u.thKC=G.t+6;u.thCd=new Map();bot(u,u,.4,6);vong(u,u.x,u.y,320,6);nhip(u,6,1,()=>{for(const e of ganDich(u,330))if(!e.noCC)addSt(e,'taunt',1.2,{by:u})},{ngay:1})},
  nhan(u,s){if(!(u.thKC>G.t)||(u.thCd.get(s)||0)>G.t||!foes(u).includes(s))return;u.thCd.set(s,G.t+.5);if(!(G.t-u.thVung<.4)){u.thVung=G.t;u.thHuong=Math.sign(s.x-u.x)||u.face}dam(u,s,2.4,{noParry:1});dem(u,'phan');no(u,s.x,s.y,80)}}};
const chay=(u,e,s)=>addStIm(e,'burn',s,{dps:0,giu:1,dpsT:0,src:u});
N.U.cungthu={
 A:{ten:'Vạn Tiễn Quy Tâm',toi:3,cho:u=>!!ganDich(u,980)[0],
  run(u){const es=ganDich(u,980),t=es.find(e=>e.sx.mark)||es.sort((a,b)=>a.hp-b.hp)[0];if(!t)return hoan(u);const g=new PIXI.Graphics();
   addFx(g,L.under,2.6,(o,p)=>{g.clear();if(t.st==='dead')return;const r=lerp(230,80,cl(p*2.6));g.ellipse(t.x,t.y,r,r*.42).stroke({width:6,color:0xe0443a,alpha:.9*(1-sm(.9,1,p))})});
   hen(u,1,()=>nhip(u,1.5,.125,()=>{if(t.st==='dead'||!foes(u).includes(t))return;const c=chest(u);arrow(u,c.x+u.face*95,c.y-30,t,u.d.dmg*0.7,{})},{ngay:1}));endUlt(u,2.5)}},
 B:{ten:'Hỏa Vũ Phủ Thành',toi:3,cho:u=>(cum(u,320,980)?.n||0)>=2,
  run(u){const k=cum(u,320,980);if(!k)return hoan(u);SK.cungthu.hinh?.mua?.(u,1,0);hen(u,1,()=>{vong(u,k.x,k.y,320,6,0xff751c);lua(u,k.x,k.y,320,6);nhip(u,6,.5,()=>{for(const e of ganDich(u,320,k)){chay(u,e,.8);cham(u,e,.25,.7);dot(e,u.d.dmg*0.25,u)}},{ngay:1})});endUlt(u,1.3)}}};
const chemT=(u,t)=>{const c=chest(t),a=hrnd(6);slash(c.x,c.y,150,a,a+3,{glow:col(u),dur:.2,w:.8})};
N.U.songkiem={
 A:{ten:'Tuyệt Mệnh',toi:3,cho:u=>!!u.tgt&&u.tgt.st!=='dead'&&cach(u,u.tgt)<=520,
  run(u){const t=u.tgt;if(!t||t.st==='dead')return hoan(u);const d=Math.sign(t.x-u.x)||1;
   doi(u,t.x-d*(u.d.range-90),t.y,.15,()=>nhip(u,1.2,1.2/9,()=>{if(t.st==='dead'||!foes(u).includes(t))return;if(t.hp<t.max*.3&&!BQKetLieu.coKhien(t)&&!t.sx.parry)BQKetLieu.epMau(u,t);chemT(u,t);dam(u,t,1.25)},{ngay:1,het:()=>bao(u,'danceEnd')}));endUlt(u,1.6)}},
 B:{ten:'Huyết Ảnh Vũ',toi:3,cho:u=>ganDich(u,600).length>=2,
  run(u){let cu=null;nhip(u,2.2,.2,()=>{const es=ganDich(u,900),t=es.find(e=>e!==cu)||es[0];if(!t)return;cu=t;u.tgt=t;const d=Math.sign(t.x-u.x)||1;u.face=d;
   doi(u,t.x-d*130,t.y,.12,()=>{chemT(u,t);heal(u,dam(u,t,1.3)*.15)})},{ngay:1,ngat:()=>isApart(u),het:()=>bao(u,'danceEnd')});endUlt(u,2.4)}}};
N.U.trongtran={
 A:{ten:'Tướng Quân Lệnh',toi:4,cho:u=>{const m=chuLuc(u);return m!==u&&m.rage<=50},
  run(u){BQSceneFX.play('trongtran',u.x,u.y,u.face);hen(u,.5,()=>{const m=chuLuc(u);themNo(m,70);manh(m,.8,10);m.nhayVang=G.t+.7;no(u,m.x,m.y,200,1);bao(u,'drumUltimate')});endUlt(u,1.1)}},
 B:{ten:'Quân Hành Cổ',toi:3,cho:u=>ban(u).length>=3,
  run(u){dung(u,3.1);bao(u,'drumUltimate');nhip(u,3,.6,()=>{BQSceneFX.play('trongtran',u.x,u.y,u.face);dem(u,'nhip');for(const m of ban(u)){if(m!==u)themNo(m,6);nhanh(m,.25,6)}},{ngay:1,ngat:()=>u.stun>0,het:()=>chan(u)})}}};
N.U.thaythuoc={
 A:{ten:'Cải Tử Hồi Sinh',toi:12,cho:u=>{const m=yeu(u);return !!m&&m.hp<m.max*.4},
  run(u){hen(u,.4,()=>{const m=yeu(u);if(!m)return;bao(u,'beforeRestore');heal(m,m.max*0.5);m.thBatTu=G.t+2.5;BQSceneFX.play('thaythuoc',m.x,m.y,u.face,{follow:m});no(u,m.x,m.y,200,1);bao(u,'medicineUltimate')});endUlt(u,.9)}},
 B:{ten:'Bách Thảo Viên',toi:8,cho:u=>ban(u).filter(m=>m.hp<m.max*.75).length>=2,
  run(u){let q0=yeu(u),n=-1;if(!q0)return hoan(u);for(const q of ban(u)){const k=ban(u).filter(z=>cach(q,z)<=350).reduce((s,z)=>s+1-z.hp/z.max,0);if(k>n){n=k;q0=q}}
   bao(u,'medicineUltimate');const x=q0.x,y=q0.y;vong(u,x,y,420,6,VT.mau.hoiMau);nhip(u,6,.5,()=>{for(const q of ban(u))if(cach({x,y},q)<=420)heal(q,q.max*0.022)});endUlt(u,.9)}}};
const nguoiNga=u=>G.units.filter(q=>q.side===u.side&&q!==u&&q.st==='dead'&&!q.ghost).sort((a,b)=>(b.thNga||0)-(a.thNga||0))[0];
N.U.codong={
 A:{ten:'Triệu Anh Linh',toi:Infinity,cho:u=>!!nguoiNga(u),
  run(u){hen(u,.8,()=>{const q=nguoiNga(u);if(!q)return hoan(u);const khac=G.units.filter(z=>z.side===u.side&&z.st==='dead'&&z!==q&&!z.ghost);for(const z of khac)z.ghost=true;
   try{if(summonGhosts(u.side,10,1.5*luc(u)))dem(u,'trung')}finally{for(const z of khac)z.ghost=false}no(u,q.x,q.y,200,1)});endUlt(u,1.2)}},
 B:{ten:'Liên Mệnh Chú',toi:4,cho:u=>dich(u).length>=2,
  run(u){hen(u,.4,()=>{const ds=dich(u).sort((a,b)=>b.d.dmg-a.d.dmg).slice(0,3);u.hp=Math.max(1,u.hp-u.max*.06);NOI.add({g:G,u,ds,het:G.t+7});const g=new PIXI.Graphics();
   addFx(g,L.under,7,()=>{g.clear();const s=ds.filter(e=>e.st!=='dead');for(let i=1;i<s.length;i++)g.moveTo(s[i-1].x,s[i-1].y-60).lineTo(s[i].x,s[i].y-60).stroke({width:5,color:col(u),alpha:.8})})});endUlt(u,.9)}}};
N.U.hoaho={
 A:{ten:'Hỏa Long',toi:4,cho:u=>lan(u,700,110).length>=2,
  run(u){const f=u.face;window.emit3?.('fire',u.x,u.y,f,u,700,2);nhip(u,2,.2,()=>{u.face=f;for(const e of lan(u,700,110))dam(u,e,0.95)},{ngay:1});endUlt(u,2.1)}},
 B:{ten:'Liệt Diễm Thành',toi:4,cho:u=>ganDich(u,700).length>=2,
  run(u){const es=ganDich(u,800);if(!es.length)return hoan(u);let X=es[0].x,n=0;for(const e of es){const k=es.filter(q=>Math.abs(q.x-e.x)<=90).length;if(k>n){n=k;X=e.x}}
   const cd=new Map();HinhTuyetHoc.tuong(X);
   hen(u,.4,()=>{for(const y of[GY0+60,(GY0+GY1)/2,GY1-40])lua(u,X,y,90,6);nhip(u,6,.2,()=>{for(const e of dich(u))if(Math.abs(e.x-X)<=85&&!((cd.get(e)||0)>G.t)){cd.set(e,G.t+2.5);dam(u,e,4.4);if(e.st!=='dead')cham(u,e,.4,2)}},{ngay:1})});endUlt(u,.9)}}};
N.U.khienmay={
 A:{ten:'Thiết Bích',toi:4,cho:u=>ban(u).length>=3&&ban(u).some(m=>m.hp<m.max*.85),
  run(u){nha(u);holdFrame(u,'ult',13,6);dung(u,6);u.guard=6;u.thVach=G.t+6;delete u.sx.arrowWall;addStIm(u,'arrowWall',6,{r:420,src:u});no(u,u.x,u.y,420,1);
   nhip(u,6,.25,()=>{for(const m of ban(u))if(cach(u,m)<=900&&(m===u||(m.x-u.x)*(u.side?1:-1)>=-80)){bot(u,m,.45,.4);dem(u,'che')}},{ngay:1})}},
 B:{ten:'Phá Trận Thuẫn',toi:4,cho:u=>ganDich(u,600).length>=2,
  run(u){const t=ganDich(u,650).slice(-1)[0]||u.tgt;if(!t)return hoan(u);const f=Math.sign(t.x-u.x)||u.face,da=new Set();u.face=f;no(u,u.x,u.y,160);
   doi(u,u.x+f*600,lerp(u.y,t.y,.6),.4,null,()=>{u.face=f;for(const e of dich(u))if(!da.has(e)&&Math.abs(e.x-u.x)<=150&&Math.abs(e.y-u.y)<=140){da.add(e);dam(u,e,2.7,{heavy:1});if(e.st!=='dead'){choang(u,e,1.8);if(!e.noCC)addSt(e,'taunt',3,{by:u})}shake(.4)}});endUlt(u,.8)}}};
N.U.thanco={
 A:{ten:'Khai Sơn',toi:4,cho:u=>!!cum(u,180),
  run(u){const k=cum(u,180);if(!k)return hoan(u);vong(u,k.x,k.y,180,2.1);bao(u,'aim',{spot:{x:k.x,y:k.y}});hen(u,2,()=>{bao(u,'cannonFired');HinhTuyetHoc.phao(u,k);shake(1);stop(.12);const ds=ganDich(u,180,k);ds.forEach((e,i)=>{trungPhao(u,e,i?5.5:11);if(e.st!=='dead')pha(u,e,5)});bao(u,'cannonUltimate',{spot:{x:k.x,y:k.y},targets:ds})});endUlt(u,2.2)}},
 B:{ten:'Hỏa Lôi',toi:4,cho:u=>dich(u).length>=2,
  run(u){bao(u,'cannonFired');nhip(u,2.5,.5,n=>{const k=cum(u,220);if(!k)return;vong(u,k.x,k.y,220,.5);hen(u,.4,()=>{HinhTuyetHoc.phao(u,k);shake(.5);const ds=ganDich(u,220,k);for(const e of ds)trungPhao(u,e,1.75);if(n===5)bao(u,'cannonUltimate',{spot:{x:k.x,y:k.y},targets:ds})})},{ngay:1});endUlt(u,2.9)}}};
N.U.thanhdong={
 A:{ten:'Đế Vương Mạch',toi:5,cho:u=>{const m=chuLuc(u);return m!==u&&(m.rage<=60||m.hp<m.max*.7)},
  run(u){hen(u,.6,()=>{const m=chuLuc(u),prior=m.rage;heal(m,m.max*0.25);themNo(m,50);manh(m,0.6,8);BQSceneFX.play('thanhdong',m.x,m.y,u.face);no(u,m.x,m.y,220,1);bao(u,'fortuneKham');bao(u,'fortuneCan',{target:m,prior})});endUlt(u,1.2)}},
 B:{ten:'Trấn Địa',toi:4,cho:u=>(cum(u,380)?.n||0)>=2,
  run(u){const k=cum(u,380);if(!k)return hoan(u);hen(u,.4,()=>{vong(u,k.x,k.y,380,6);BQSceneFX.play('thanhdong',k.x,k.y,u.face);nhip(u,6,.5,n=>{const ds=ganDich(u,380,k);if(n===1&&ds[0])bao(u,'fortuneLy',{target:ds[0]});for(const e of ds){dam(u,e,0.48,{phep:1});if(e.st!=='dead')cham(u,e,.3,.7)}},{ngay:1})});endUlt(u,1)}}};

const khung=(u,slot,fn)=>{const B=BQUpgrades,ctx={owner:u,slot,id:'th-'+G.t+u.fighterId,target:u.tgt,targets:new Set(),flags:{},hitCount:0,apartAtStart:u.apart||null,start:G.t};if(slot==='ULTIMATE')ctx.allyObservers=B.allies(u);
 return B.within(ctx,()=>{B.emit('before'+slot,u,{ctx});const r=fn();B.emit(slot,u,{ctx});if(slot==='ULTIMATE')B.emit('allyUltimate',u,{ctx});return r})};
const nen=u=>{const n=bac(u,'nen');if(n)u.rage=Math.min(100,u.rage+n)};
for(const k of Object.keys(N.U)){const ou=ULT[k];ULT[k]=function(u){const n=nhU(u);if(!n||!n.run)return ou(u);dem(u,'cast');khung(u,'ULTIMATE',()=>n.run(u));nen(u)}}
{const ov=ULT.dovat;ULT.dovat=u=>{if(!u.tuyetHoc||u.ghost)return ov(u);khung(u,'ULTIMATE',()=>ov(u));nen(u)}}
// Luật tung chiêu (chủ máy chốt 20/12/2026): AI giữ tuyệt chiêu tối đa HAN_GIU giây. Chiêu toi:Infinity vẫn chỉ tung khi đúng điều kiện.
const HAN_GIU=2;
{const ot=tryUlt;tryUlt=function(u){const n=nhU(u);if(!n)return ot(u);if(u.rage<(u.d.cost||100)||u.st==='dead'||u.thDung>G.t)return false;
 if(u.d.ult!==n.ten)u.d=Object.assign(Object.create(Object.getPrototypeOf(u.d)),u.d,{ult:n.ten});
 if(u.want&&!n.run){u.want=0;return false}
 if(!u.want&&!n.cho(u)){if(u.thCho==null)u.thCho=G.t;if(!(G.t-u.thCho>=(n.toi===Infinity?n.toi:Math.min(HAN_GIU,n.toi))))return false}
 const w=u.want;u.want=1;let r;try{r=ot(u)}finally{u.want=w}if(r)u.thCho=null;return r}}

// Thầy Thuốc: giữ tuyệt chiêu tới khi có người mất từ 25% máu, giữ chiêu hồi nhỏ khi cả đội đầy máu. Bấm tay vẫn tung ngay.
const chuaCan=(u,muc)=>u.key==='thaythuoc'&&!u.ghost&&!u.want&&!mates(u).some(m=>m.st!=='dead'&&!m.ghost&&m.hp<=m.max*muc);
{const ot=tryUlt;tryUlt=function(u){return chuaCan(u,.75)?false:ot(u)}}
{const oa=actReady;actReady=function(u){return !chuaCan(u,.99)&&oa(u)}}

// Dùng chung texture và tái sử dụng sprite cho các nhánh chủ động.
const VfxPhu=(()=>{
const T={},pi=Math.PI;
function bake(name,w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h;
 draw(el.getContext('2d'));T[name]=PIXI.Texture.from(el)
}
const noise=i=>.5+.5*Math.sin(i*32.797+Math.sin(i*23)*17);
function light(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fffde7');g.addColorStop(.17,color+'ed');g.addColorStop(.49,color+'69');g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
bake('glow',96,96,c=>light(c,48,48,48,'#ffffff'));
for(const [name,dark,mid,pale] of [['rose','#b21939','#ff4932','#fff2a7'],['sun','#c44b0a','#ffac23','#fffcca'],['wave','#144752','#23b8ab','#cfffee'],['jade','#185446','#e7b52d','#fffdaf'],['clay','#6d2e18','#d77735','#fff6ae'],['ink','#393361','#a568cf','#efd1ff'],['steel','#24435d','#85c7dc','#eafffa']]){
 bake(name,384,160,c=>{
 for(let i=0;i<11;i++){
 const y=i<3?0:(noise(i)-.5)*54;
 const x=i<3?4:18+noise(i+23)*170;
 c.beginPath();c.moveTo(x,127+y);c.bezierCurveTo(159,65+y,271,126+y*.8,375,18+y*.6);
 c.bezierCurveTo(279,157+y,192,80+y,x,127+y);c.closePath();
 c.fillStyle=!i?dark:i===1?mid:i===2?pale:i%2?mid:pale;
 c.globalAlpha=i<3?1:.58;c.shadowColor=i?mid:dark;c.shadowBlur=i===1?20:i===2?5:1;
 if(i===2){c.lineWidth=4;c.strokeStyle=pale;c.stroke()}else c.fill()
 }
 c.shadowBlur=0;for(let i=0;i<32;i++){let x=65+noise(i)*280;c.fillStyle=i%2?pale:mid;c.beginPath();c.ellipse(x,123-.12*x-45*Math.pow(x/365,6)+42*(noise(i+5)-.5),2+noise(i+8)*6,1+noise(i)*2,-.4,0,pi*2);c.fill()}
 })
}
bake('motes',196,196,c=>{for(let i=0;i<18;i++){c.save();c.translate(98,98);c.rotate(i*2.4);c.fillStyle=i%2?'#ffde78':'#ff8b33';c.shadowBlur=4;c.shadowColor='#ff5d14';c.beginPath();c.ellipse(24+noise(i)*56,0,5+noise(i+4)*12,1+noise(i+11)*2,0,0,pi*2);c.fill();c.restore()}});
bake('oil',512,256,c=>{
 c.translate(256,128);c.scale(1,.5);
 for(let j=0;j<10;j++){
 c.beginPath();for(let i=0;i<=360;i++){let a=i*pi/180,d=7*Math.sin(a*7+j)+4*Math.cos(a*13-j)+noise(i)*4,r=j===0?238+d*1.05:240-j*15+d*1.9;c.lineTo(r*Math.cos(a),r*Math.sin(a))}
 c.closePath();c.fillStyle=j%2?'#b4470910':'#66261910';c.fill();c.strokeStyle=j===0?'#8f481d67':'#f9903217';c.lineWidth=j?3:4;c.stroke()
 }
 for(let i=0;i<74;i++){let a=i*2.4,r=239-114*noise(i);c.strokeStyle=['#ffd673af','#b7491b99','#ff9436cc'][i%3];c.lineWidth=1+noise(i+4)*5;c.beginPath();c.arc(0,0,r,a,a+.02+noise(i+2)*.26);c.stroke()}
});
bake('blast',384,192,c=>{c.scale(1,.5);for(let i=0;i<62;i++){let a=i*2.4,r=135+noise(i)*30;light(c,192+r*Math.cos(a),192+r*Math.sin(a),12+noise(i+7)*17,i%3?'#ff891e':'#de4c15')}});

bake('arc',384,144,c=>{
 for(let j=0;j<14;j++){
  c.beginPath();let z=noise(j)*23;
  c.moveTo(8+noise(j+4)*112,111-z);c.bezierCurveTo(258,148-z,463,76-z,300,17-z*.45);
  c.bezierCurveTo(459,81-z,242,153-z,8+noise(j+4)*112,111-z);
  c.fillStyle=j<7?'#ffd99393':'#fffad791';c.shadowBlur=5;c.shadowColor='#d58424';c.fill()
 }
});
bake('leaflet',80,80,c=>{
 c.translate(40,40);c.rotate(.29);c.beginPath();c.moveTo(0,-34);c.bezierCurveTo(-34,9,-12,19,0,32);c.bezierCurveTo(4,14,34,15,0,-34);c.fillStyle='#72b884';c.shadowColor='#cfff94';c.shadowBlur=7;c.fill();c.strokeStyle='#f1ffd3';c.lineWidth=3;c.beginPath();c.moveTo(-2,32);c.lineTo(2,-17);c.stroke()
});
const active=[],free=[];let world;
function spawn(key,layer,x,y,w,h,angle,dur,alpha=1,tint=0xffffff,delay=0,dx=0,dy=0,grow=.32,arc=0,minor=false){
 if(minor&&(fxs.length>=96||active.length>=16||hatTat()))return;
 if(active.length>=36)return;
 let s=free.pop()||new PIXI.Sprite(T[key]);s.texture=T[key];s.anchor.set(.5);s.tint=tint;s.rotation=angle;s.visible=false;layer.addChild(s);
 active.push({s,x,y,dx,dy,w:w/s.texture.width,h:h/s.texture.height,dur,alpha,grow,arc,start:G.t+delay});
}
function update(){
 for(let i=active.length-1;i>=0;i--){
 const a=active[i],s=a.s,p=(G.t-a.start)/a.dur;
 if(p>=1||world!==G||s.destroyed||hatTat()){if(!s.destroyed){s.removeFromParent();free.push(s)}active.splice(i,1);continue}
 if(p<0)continue;
 const t=p*(2-p),z=1-a.grow*(1-t)**2;
 s.visible=true;s.position.set(a.x+a.dx*t,a.y+a.dy*t-a.arc*4*t*(1-t));s.scale.set(z*a.w,z*a.h);
 s.alpha=(VFXOPT.lowFlash ? .65 : 1)*a.alpha*(1-p**(a.dur>3?12:1.45))
 }world=G
}

function play(kind,u,m,r){
 if(hatTat())return;
 if(!active.length)world=G;
 let a=chest(u),b=m?.c?chest(m):{x:m?.x??u.x,y:(m?.y??u.y)-148},f=u.face||1,x=b.x,y=b.y,F=L.fx,U=L.under;
 const glow=(x,y,d,color,alpha=.83,delay=0)=>spawn('glow',F,x,y,d,d,0,.26,alpha,color,delay);
 const ray=(tex,s,t,width,life,delay=0,arc=0)=>{
 const dx=t.x-s.x,dy=t.y-s.y,d=Math.hypot(dx,dy);
 spawn(tex,F,(t.x+s.x)/2,(t.y+s.y)/2,d*1.19,width,Math.atan2(dy,dx)+Math.atan2(width*.65,d),life,1,0xffffff,delay,0,0,.14,arc)
 };
 if(kind==='hoe'||kind==='staff'){
  const monk=kind==='staff';
  ray(monk?'sun':'clay',{x:x-f*74,y:y-119},{x:x+18*f,y:y+69},monk?66:84,.21);
  glow(x,y,108,monk?0xffcc66:0xffa353,.62);
  if(monk)spawn('glow',U,m.x,m.y,158,48,0,.18,.78,0xffbc59,.6)
 }else if(kind==='sweep'||kind==='staffSweep'){
  const staff=kind==='staffSweep';
  spawn('arc',F,a.x+66*f,a.y+24,f*(staff?510:412),staff?179:126,-f*.14,.27,.97,staff?0xffdc97:0xffbc8c,0,26*f,-17,.4);
 }else if(kind==='paddle'||kind==='push'){
  const push=kind==='push';
  ray('wave',{x:x-f*102,y:y+(push?14:60)},{x:x+f*56,y:y-(push?9:44)},push?49:71,.21);
  glow(x,y,103,0xa0f2db,.68);
  if(push)for(let j=0;j<3;j++)spawn('glow',F,x,y+24*j,63,23,-f*.22,.29,.7,0x81edee,.018*j,f*(148-j*22),-24,.14,22,true)
 }else if(kind==='pierce'||kind==='point'){
  glow(x,y,kind==='pierce'?118:78,0xa1edff,.78);
  if(kind==='pierce')ray('steel',{x:x-83*f,y},{x:x+88*f,y:y-7},42,.19)
 }else if(kind==='lane'){
  spawn('steel',F,u.x+f*284,a.y,492*f,55,.068*f,.24,.91,0xffffff,0,39*f,0,.22)
 }else if(kind==='seal'||kind==='thread'){
  const single=kind==='seal';
  ray('ink',a,b,single?43:24,.27);
  glow(x,y,single?151:101,0xcb8fff,.8);
  if(single)spawn('arc',F,x,y,160,96,-.6,.29,.92,0xcd8fff)
 }else if(kind==='herb'||kind==='purify'||kind==='heal'){
  const clean=kind==='purify',strong=kind==='herb';
  glow(x,y+22,strong?170:103,0x91ffa6,.72);
  if(clean)spawn('arc',F,x,y+65,185,91,0,.42,.96,0x81ffe6,0,0,-146,.18);
  if(clean||strong)for(let j=0;j<3;j++)spawn('leaflet',F,x+(j-1)*24,y+85,26,38,.77*(j-1),.56,1,0xffffff,j*.042,34*(j-1),-119-j*17,.38,20,j>0)
 }else if(kind==='cut'||kind==='fan'){
 const fan=kind==='fan',sign=fan?1:r;
 const reach=fan?296:Math.min(277,Math.max(130,Math.abs(x-a.x)+55));
 spawn(sign===1?'rose':'sun',F,a.x+f*reach*.49,a.y-5,reach*f*1.42,(fan?205:154)*sign,sign*f*(fan?.22:-.32),.265,1,0xffffff,0,f*30,-sign*17,.42);
 if(fan)spawn('sun',F,a.x-f*36,a.y+46,-f*368,-139,-.16*f,.31,.95,0xffffff,.035,f*12,8,.44);
 glow(x,y,135,sign===1?0xff7142:0xffc945,.74)
 }else if(kind==='water'||kind==='drain'){
 ray('wave',{x:a.x-12*f,y:a.y+47},{x:x+54*f,y:y-43},114,.24);
 glow(x,y,124,0x7fffe1);
 if(kind==='drain'){
 spawn('wave',F,x,y,-f*118,-75,.13*f,.42,.96,0xffffff,.07,-112*f,-54,.13,26);
 for(let i=0;i<3;i++)spawn('glow',F,x,y,50-i*8,41-i*7,0,.36,1,0x70ffe3,.055*i,-f*(97+12*i),-66+22*i,.15,39,true)
 }
 }else if(kind==='oil'){
 LuaMatSan(m.x,m.y,r,5,true);
 spawn('blast',U,m.x,m.y,r*2.2,r*1.1,0,.38,.52,0xffffff,0,0,0,.82);
 for(let i=0;i<4;i++){const t=2.4*i;spawn('glow',U,m.x+r*.78*Math.cos(t),m.y+r*.38*Math.sin(t),68,34,0,1.12,.65,0xff9d20,.08*i,0,-15,.32,0,true)}
 }else if(kind==='gift'){
 ray('jade',a,b,r?41:24,.26);
 glow(x,y,r?158:115,0xffdc60,.84,.04);
 for(let i=0;i<2;i++)spawn('glow',F,x+(i-.5)*28,y+52,30,47,0,.51,1,0xffdf59,.04*i,12*(i-1),-132,.08,0,i>0)
 }else{
 const burst=kind==='burst';

 glow(x,y,burst?270:168,0xff8729);
 spawn('motes',F,x,y,burst?402:191,burst?329:161,0,.34,1,0xffffff,0,0,-26,.91);
 if(burst)spawn('blast',U,m.x,m.y,695,348,0,.35,.93,0xffffff,0,0,0,.88)
 }
}


// One premultiplied sprite contains the core, warm halo and taper.
const el=document.createElement('canvas');el.width=192;el.height=112;
const c=el.getContext('2d');c.translate(129,56);
let halo=c.createRadialGradient(0,0,0,0,0,54);
for(const [p,col] of [[0,'#fffde4'],[.21,'#fff5b7'],[.35,'#ffd150'],[.49,'#ff8617bf'],[.76,'#fd5c123a'],[1,'#ee460000']])halo.addColorStop(p,col);
c.fillStyle=halo;c.fillRect(-55,-55,110,110);
for(let [i,h] of [15,9,4].entries()){
 let g=c.createLinearGradient(-122,0,0,0);g.addColorStop(0,'#ff9e0600');g.addColorStop(.61,['#fc5f1388','#ffbd3bda','#ffe48e'][i]);g.addColorStop(1,'#ffffe4');
 c.fillStyle=g;c.beginPath();c.moveTo(-121,0);c.quadraticCurveTo(-44,-h*.3,0,-h);c.lineTo(0,h);c.quadraticCurveTo(-35,h*.25,-121,0);c.fill()
}
c.fillStyle='#ffffee';c.beginPath();c.ellipse(0,0,15,11,0,0,Math.PI*2);c.fill();
const tex=PIXI.Texture.from(el),pool=[],shots=new Set(),old=drawAll;

function shot(u,t,track){
 if(hatTat())return ()=>{};
 const f=u.face||1,k=scaleAt(u.y),x=u.x+f*k*150,y=u.y-k*308-(u.jump||0);
 const s=pool.pop()||new PIXI.Sprite(tex);s.anchor.set(129/192,.5);s.visible=true;s.scale.set(.54);s.position.set(x,y);L.fx.addChild(s);
 const shot={s,t,x,y,track,start:G.t,world:G};shots.add(shot);
 const done=()=>{if(!shots.delete(shot))return;if(!s.destroyed){s.removeFromParent();pool.push(s)}};
 shot.done=done;
 return done
};
drawAll=function(dt){
 old(dt);
 if(active.length)update();
 if(!shots.size)return;
 for(const q of shots){
 const {s,x,y,t,track}=q,d=G.t-q.start;
 if(hatTat()||q.world!==G||s.destroyed||d>.37||track&&t.st==='dead'){q.done();continue}
 const p=Math.min(1,d/.34),end=track?chest(t):{x:t.x,y:t.y-148},dx=end.x-x,dy=end.y-y;
 const lift=Math.min(25,Math.abs(dx)*.067);
 s.position.set(x+p*dx,y+dy*p-4*lift*p*(1-p));s.rotation=Math.atan2(dy-4*lift*(1-2*p),dx);
 s.scale.set(.55+.045*Math.sin(Math.PI*p));s.alpha=VFXOPT.lowFlash ? .7 : 1;
 }
}

return {play,shot};
})();

/* ========== CHỦ ĐỘNG ========== run(u,t): t = đích hiện tại */
const ten3=(u,t,c,o)=>{const q=chest(u);arrow(u,q.x+u.face*95,q.y-30,t,u.d.dmg*c,o||{})};
const dauT=(u,t,s=4)=>hen(u,.35,()=>{if(t.st!=='dead'&&foes(u).includes(t))addSt(t,'mark',s,{src:u})});
const dauLua=(u,t,r,c,sl)=>{const x=t.x,y=t.y;VfxPhu.play('oil',u,{x,y},r);lua(u,x,y,r,5);bao(u,'oilImpact',{spot:{x,y}});nhip(u,5,.5,()=>{for(const e of ganDich(u,r,{x,y})){chay(u,e,.8);if(sl)cham(u,e,sl,.7,'a');dot(e,u.d.dmg*c,u)}})};
const manhNhat=u=>dich(u).sort((a,b)=>b.d.dmg-a.d.dmg);
N.A={
 songkiem:{A:{ten:'Song Trảm',run(u,t){addSt(u,'fury',1.5,{src:u});VfxPhu.play('cut',u,t,1);damA(u,t,2.1);hen(u,.15,()=>{if(t.st!=='dead')VfxPhu.play('cut',u,t,-1);damA(u,t,2.1)})}},B:{ten:'Kiếm Hoa',run(u){VfxPhu.play('fan',u,u.tgt);no(u,u.x,u.y,300);addSt(u,'fury',1.5,{src:u});for(const e of ganDich(u,320))damA(u,e,2.1)}}},
 nongbinh:{A:{ten:'Khai Sơn Kích',run(u,t){VfxPhu.play('hoe',u,t);damA(u,t,4.2,{heavy:1});u.hp=Math.max(1,u.hp-u.max*.05);no(u,t.x,t.y,150)}},B:{ten:'Bát Phương Kích',run(u){VfxPhu.play('sweep',u,u);for(const e of ganDich(u,300).slice(0,3))damA(u,e,1.65);no(u,u.x+u.face*120,u.y,220)}}},
 cungthu:{A:{ten:'Xuyên Tâm Tiễn',run(u,t){const e=ganDich(u,u.d.range).find(q=>q.sx.mark)||t;ten3(u,e,e.sx.mark?2.6:1.5);dauT(u,e)}},B:{ten:'Tam Tinh Ấn',run(u){for(const e of ganDich(u,u.d.range).slice(0,3)){ten3(u,e,0.8);dauT(u,e)}}}},
 phuthuyen:{A:{ten:'Phá Lãng',run(u,t){VfxPhu.play('paddle',u,t);damA(u,t,3.7,{heavy:1});no(u,t.x,t.y,140)}},B:{ten:'Kích Lãng',run(u,t){VfxPhu.play('push',u,t);damA(u,t,1.3);knock(t,450,u.side?-1:1);hen(u,.5,()=>{if(t.st!=='dead'&&(t.x<ARENA.left+190||t.x>ARENA.right-190))choang(u,t,1)})}}},
 giaodai:{A:{ten:'Phá Giáp Thương',run(u,t){const c=chest(u),q=chest(t);catThang(c.x,c.y,q.x,q.y,col(u),{w:1,tia:0,sy:t.y});VfxPhu.play('pierce',u,t);damA(u,t,2.4,{heavy:1});if(t.st!=='dead')pha(u,t,2)}},B:{ten:'Nhất Tuyến Xuyên',run(u){const c=chest(u);catThang(c.x,c.y,u.x+u.face*520,c.y,col(u),{w:1,tia:0,sy:u.y});VfxPhu.play('lane',u,u);for(const e of lan(u,520,110)){VfxPhu.play('point',u,e);damA(u,e,1.95)}}}},
 nguoinhai:{A:{ten:'Phong Hầu',run(u,t){const lung=t.face===Math.sign(t.x-u.x);damA(u,t,lung?3.5:1.8,{heavy:lung?1:0});VfxPhu.play('water',u,t);dem(u,lung?'lung':'mat')}},B:{ten:'Đoạt Nộ Trảm',run(u,t){damA(u,t,1.3);if(t.st!=='dead'&&!doTron(u,t)){const p=t.rage;themNo(t,-20);VfxPhu.play(p>t.rage?'drain':'water',u,t)}else VfxPhu.play('water',u,t)}}},
 lienchau:{A:{ten:'Tứ Tiễn Liên Châu',run(u,t){nhip(u,.64,.16,()=>{if(t.st!=='dead')ten3(u,t,.9)},{ngay:1});nhip(u,.24,.08,()=>{if(t.st!=='dead')addPin(t,u)},{ngay:1})}},B:{ten:'Tán Xạ',run(u){for(const e of ganDich(u,u.d.range)){ten3(u,e,.9);hen(u,.1,()=>{if(e.st!=='dead'){addPin(e,u);addPin(e,u)}})}}}},
 codong:{A:{ten:'Tru Sát Phù',run(u,t){const e=manhNhat(u)[0]||t;hen(u,.28,()=>{VfxPhu.play('seal',u,e);damA(u,e,2.4,{phep:1});no(u,e.x,e.y,120);if(e.st!=='dead')bao(u,'curseApplied',{target:e})})}},B:{ten:'Tam Trùng Nhược Chú',run(u){manhNhat(u).slice(0,3).forEach((e,i)=>hen(u,.28,()=>{damA(u,e,0.3,{phep:1});if(e.st==='dead')return;addSt(e,'weak',2.5,{src:u});VfxPhu.play('thread',u,e);if(!i)bao(u,'curseApplied',{target:e})}))}}},
 tangnhan:{A:{ten:'Chấn Sơn Côn',run(u,t){VfxPhu.play('staff',u,t);damA(u,t,2.8,{heavy:1});if(t.st!=='dead'){airborne(t,.6,140);hen(u,.64,()=>{if(t.st!=='dead')choang(u,t,1.5)})}}},B:{ten:'Hoành Tảo Côn',run(u){VfxPhu.play('staffSweep',u,u);no(u,u.x,u.y,260);for(const e of ganDich(u,300).slice(0,3)){damA(u,e,2.1);if(e.st!=='dead'){airborne(e,.6,120);hen(u,.64,()=>{if(e.st!=='dead')choang(u,e,.7)})}}}}},
 hoaho:{A:{ten:'Liệt Hỏa Du',run(u,t){dauLua(u,t,140,0.62,0)}},B:{ten:'Lưu Hỏa Du',run(u,t){dauLua(u,t,300,0.32,.35)}}},
 thaythuoc:{A:{ten:'Cấp Cứu Đan',run(u){const m=yeu(u);if(m){heal(m,m.max*0.1);VfxPhu.play('herb',u,m);no(u,m.x,m.y,110);bao(u,'medicineActive',{target:m,removed:false})}}},B:{ten:'Thanh Tâm Đan',run(u){ban(u).sort((a,b)=>a.hp/a.max-b.hp/b.max).slice(0,3).forEach((m,i)=>{const bi=!!(m.sx.burn||m.sx.weak||m.sx.bqWeak||m.sx.sunder);heal(m,m.max*0.034);cleanse(m);VfxPhu.play(bi&&!(m.sx.burn||m.sx.weak||m.sx.bqWeak||m.sx.sunder)?'purify':'heal',u,m);no(u,m.x,m.y,90);if(!i)bao(u,'medicineActive',{target:m,removed:bi})})}}},
 thanhdong:{A:{ten:'Tụ Phúc',run(u){const m=chuLuc(u);addSt(m,'loc',3,{src:u});manh(m,0.35,3);themNo(m,15);VfxPhu.play('gift',u,m,1);no(u,m.x,m.y,120);bao(u,'fortuneActive',{target:m})}},B:{ten:'Tam Tinh Phúc Lộc',run(u){ban(u).filter(q=>q!==u).sort((a,b)=>b.d.dmg-a.d.dmg).slice(0,3).forEach((m,i)=>{manh(m,0.15,5);themNo(m,5);VfxPhu.play('gift',u,m,0);no(u,m.x,m.y,90);if(!i)bao(u,'fortuneActive',{target:m})})}}},
 khienmay:{A:{ten:'Xung Kích',run(u,t){damA(u,t,1.7,{heavy:1});if(t.st!=='dead')choang(u,t,1.1);no(u,t.x,t.y,130)}},B:{ten:'Trấn Thủ',run(u){holdFrame(u,'ult',13,6);u.guard=6;delete u.sx.arrowWall;addStIm(u,'arrowWall',6,{r:420,src:u});for(const m of ban(u))if(m!==u&&cach(u,m)<=450)bot(u,m,.07,6);no(u,u.x,u.y,200)}}},
 trongtran:{A:{ten:'Điểm Tướng',run(u){const m=ban(u).filter(q=>q!==u&&q.rage<90).sort((a,b)=>b.d.dmg-a.d.dmg)[0]||chuLuc(u);themNo(m,48);addSt(m,'fury',4,{src:u});addSt(m,'shield',3,{src:u});m.nhayVang=G.t+.7;no(u,m.x,m.y,120);bao(u,'drumActive',{targets:[m],shieldTarget:m,fullRage:[]})}},B:{ten:'Hộ Quân Cổ',run(u){for(const m of ban(u))khien(u,m,0.045,4);no(u,u.x,u.y,500);bao(u,'drumActive',{targets:ban(u),shieldTarget:null,fullRage:[]})}}},
 dovat:{A:{ten:'Phản Thủ Quật',run(u,t){damA(u,t,3.6,{heavy:1});if(t.st!=='dead')choang(u,t,1.5);no(u,t.x,t.y,150)}},B:{ten:'Dẫn Địch Quật',run(u,t){damA(u,t,2.7,{heavy:1});if(t.st!=='dead'){airborne(t,.6,190);knock(t,350,u.side?1:-1);if(!t.noCC)addSt(t,'taunt',3,{by:u})}}}},
 thanco:{A:{ten:'Xuyên Giáp Đạn',run(u,t){const finish=VfxPhu.shot(u,t,true);hen(u,.35,()=>{finish();if(t.st==='dead')return;VfxPhu.play('shot',u,t);pha(u,t,.2);damA(u,t,3.8,{heavy:1});bao(u,'cannonActive',{spot:{x:t.x,y:t.y},targets:[t],brokeShield:false});BQSceneFX.play('thanco',t.x,t.y,u.face)})}},B:{ten:'Tán Hoa Đạn',run(u,t){const k=cum(u,320,u.d.range+200)||t,x=k.x,y=k.y;vong(u,x,y,320,.4);const finish=VfxPhu.shot(u,{x,y},false);hen(u,.35,()=>{finish();BQSceneFX.play('thanco',x,y,u.face);VfxPhu.play('burst',u,{x,y});const ds=ganDich(u,320,{x,y});for(const e of ds)damA(u,e,1.8,{heavy:1});bao(u,'cannonActive',{spot:{x,y},targets:ds,brokeShield:false})})}}}};
for(const k of Object.keys(N.A)){const a=SK[k].act,or=a.run;a.run=function(u){const n=nhA(u);if(!n)return or(u);const t=u.tgt&&u.tgt.st!=='dead'?u.tgt:pickTgt(u);if(!t)return;dem(u,'act');khung(u,'ACTIVE',()=>n.run(u,t))}}

/* ========== NỘI TẠI ========== chồng lên nội tại gốc, luôn có được và mất.
   danh: hệ số đòn gây ra · chiu: đòn nhận · giup: đồng đội gây · che: đồng đội nhận · ep: địch gây · toc: nhịp đánh · chay: tốc chạy */
const tam=u=>u.hp/u.max;
N.P={
 nongbinh:{A:{ten:'Cuồng Huyết',danh:u=>tam(u)<.5?1.3:.9},B:{ten:'Thiết Bì',danh:()=>.9,chiu:u=>tam(u)<.5?0.78:1}},
 khienmay:{A:{ten:'Phản Chấn',chiu:()=>1.08,nhan(u,s,d,o,b){if(b&&!(u.thGai>G.t)){u.thGai=G.t+.8;dam(u,s,.45,{ult:0,noParry:1})}}},B:{ten:'Hộ Quân',danh:u=>0.87,che:(u,m)=>cach(u,m)<=260?.88:1}},
 cungthu:{A:{ten:'Liệp Sát',danh:(u,t)=>tam(t)<.4?1.15:tam(t)>.7?.9:1},B:{ten:'Viễn Xạ',danh:(u,t)=>cach(u,t)>500?1.02:cach(u,t)<250?.75:1}},
 phuthuyen:{A:{ten:'Trọng Kích',toc:.9,danh(u,t,o,b){if(!b)return 1;u.thC=(u.thC||0)+1;return u.thC%4?1:2.4},trung(u,t,d,o,b){if(b&&u.thC%4===0&&t.st!=='dead')knock(t,120,u.side?-1:1)}},B:{ten:'Hộ Vệ',chay:.85,che:(u,m)=>cach(u,m)<=360?.87:1}},
 giaodai:{A:{ten:'Phục Kích',danh:(u,t,o,b)=>o.gc?2:b?.93:1},B:{ten:'Trường Thương',chay:.92,tick(u){if(!u.thTam){u.thTam=1;u.d=Object.assign(Object.create(Object.getPrototypeOf(u.d)),u.d,{range:u.d.range*1.35})}}}},
 lienchau:{A:{ten:'Xuyên Cốt',toc:.92,danh:(u,t)=>1+.085*(t.sx?.pin?.n||0)},B:{ten:'Liên Hoàn Tiễn',danh:()=>.95,trung(u,t,d,o,b){if(!b)return;const e=ganDich(u,230,t).find(q=>q!==t);if(e)dam(u,e,.42,{ult:0})}}},
 nguoinhai:{A:{ten:'Sát Thủ',danh:(u,t)=>t.d.kind==='melee'?.85:1.22},B:{ten:'Thủy Ảnh',danh:()=>.94,tick(u){if((u.nAct||0)!==(u.thLan||0)){u.thLan=u.nAct;u.thBong=G.t+2.5}},chiu:u=>u.thBong>G.t?.6:1}},
 songkiem:{A:{ten:'Thị Huyết',danh:u=>.94+.1*Math.min(3,u.thMang||0),ha(u){u.thMang=(u.thMang||0)+1}},B:{ten:'Hấp Huyết',danh:()=>.92,trung(u,t,d){heal(u,d*.11)}}},
 trongtran:{A:{ten:'Chiến Âm',chiu:()=>1.1,giup:(u,s)=>cach(u,s)<=650?1.04:1},B:{ten:'Dưỡng Sinh',danh:()=>.7,tick(u,dt){u.thHoi=(u.thHoi||0)+dt;if(u.thHoi>=2){u.thHoi-=2;for(const m of ban(u))if(cach(u,m)<=650&&m.hp<m.max)heal(m,m.max*.004)}}}},
 thaythuoc:{A:{ten:'Tận Tâm',chiu:()=>1.08},B:{ten:'Phòng Hộ',chiu:()=>1.04}},
 codong:{A:{ten:'Oán Khí',danh:u=>.94+0.17*G.units.filter(q=>q.side===u.side&&q.st==='dead').length},B:{ten:'Nhiếp Hồn',danh:()=>.94,trung(u,t,d,o,b){if(b&&t.st!=='dead'){themNo(t,-2);themNo(u,1.5)}}}},
 tangnhan:{A:{ten:'Thiền Quyền',danh(u,t,o,b){if(b&&u.thDo){u.thDo=0;return 3.2}return .96}},B:{ten:'Đồng Thân',toc:.92,chiu:u=>0.85,tick(u){u.noKnock=true}}},
 hoaho:{A:{ten:'Liệu Nguyên',danh:(u,t)=>t.sx?.burn?1.25:.92},B:{ten:'Hắc Yên',danh:()=>.94,ep:(u,s)=>cach(u,s)<=320?0.78:1}},
 dovat:{A:{ten:'Thừa Thế',danh:(u,t)=>t.stun>0||t.dm?.bay||t.apart||t.sx?.taunt?1.45:.94},B:{ten:'Bất Động Như Sơn',chay:.88,chiu:u=>1-Math.min(0.26,0.065*ganDich(u,260).length)}},
 thanco:{A:{ten:'Trọng Pháo',toc:.78,danh:(u,t,o,b)=>b?1.31:1},B:{ten:'Tốc Xạ',toc:1.35,danh:(u,t,o,b)=>b?.82:1}},
 thanhdong:{A:{ten:'Linh Mạch',danh:()=>.93,che:(u,m)=>m.sx?.loc||m.thManh?.until>G.t?0.84:1},B:{ten:'Sát Quái',danh(u,t,o,b){if(!b)return 1;if(!o.nay)u.thQ=(u.thQ||0)+1;return u.thQ%4?.97:1.5}}}};
BQUpgrades.on('tangnhan','parry',u=>{if(u.thP==='A')u.thDo=1});
// gói thuốc thường: Tận Tâm hồi thêm cho người nguy cấp, Thuốc Phòng kèm khiên
BQUpgrades.on('thaythuoc','medicine',(u,{target:t,amount})=>{if(!t||t.st==='dead')return;if(u.thP==='B')khien(u,t,amount*.18/t.max,3);else if(u.thP==='A'&&tam(t)<.45)heal(t,amount*.3)});

{const oc=castAct;castAct=function(u){const r=oc(u),n=r&&!u.ghost?bac(u,'nhanh'):0;if(n)u.acd*=1-n;return r}}
const chon=(u,U,A,P)=>{if(u.key==='dovat')u.tuyetHoc=U==='A'?'khoa':U==='B'?'quat':null;else u.thU=U||null;u.thA=A||null;u.thP=P||null;
 // HUD đọc tên ngay khi vào trận, kể cả các nhánh tự kích hoạt trước khi đầy nộ.
 const name=u.key==='dovat'?window.TuyetHocDoVat.TEN[u.tuyetHoc]:N.U[u.key]?.[U]?.ten;
 if(name&&u.d&&u.d.ult!==name){u.d=Object.create(Object.getPrototypeOf(u.d),Object.getOwnPropertyDescriptors(u.d));u.d.ult=name}
};
const doc=u=>{const c=u.skillUpgrades||{},k=s=>c[u.key+'_th_'+s+'a']?'A':c[u.key+'_th_'+s+'b']?'B':null;chon(u,k('u'),k('a'),k('p'))};
// mkUnit gọi bản apply riêng của nang-cap-16 nên bọc mkUnit, không bọc BQUpgrades.apply
{const om=mkUnit;mkUnit=function(...a){const u=om(...a);doc(u);return u}}
window.TuyetHoc={N,NOI,chon,doc};
})();

// VFX tuyệt học · 20 nhánh đã chọn. Mỗi lượt thi triển có lớp và pool riêng.
// V1 Tuyệt Mệnh, Thúc Chủ Tướng, Cải Tử. V2 Hồi Quang, Đò Cứu,
// Xiên Trận, Bão Nỏ, Trống Quân Hành, Gọi Tướng Hồn. Còn lại V3.
;(()=>{
if(typeof document==='undefined'||typeof PIXI==='undefined'||typeof sprFrame!=='function')return;
'use strict';
const {sin,cos,PI,abs,max,min,atan2,hypot}=Math,TAU=2*PI;
const gold=0xffbb50,cream=0xffedac,red=0xff532a,teal=0x64ffdc;
const C=x=>max(0,min(1,x)),bell=x=>sin(PI*C(x)),env=(x,d=.8)=>sm(0,.08,x)*(1-sm(d,1,x));
function paint(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
 ctx.lineCap='round';ctx.lineJoin='round';fn(ctx,w,h);return PIXI.Texture.from(c)
}
const brush=paint(512,128,(c,w,h)=>{
 for(let j=0;j<26;j++){
 const off=(j%2?1:-1)*j*.81;
 c.globalAlpha=j<3?.84:.52-j*.017;c.strokeStyle=j<4?'white':'#ffeccc';c.lineWidth=j<3?5:1.8;
 c.beginPath();for(let i=0;i<=90;i++){
 const q=i/90,p=.01+j*.003+q*(.97-.007*j*(1+.85*sin(j))),x=p*w,y=110-82*sin(p*PI)+(off+.9*sin(i*.73+j))*sin(PI*p)**.7;
 if(!i)c.moveTo(x,y);else if(j<7||sin(j*27+i*.04)>-.74)c.lineTo(x,y);else c.moveTo(x,y)
 }c.stroke()
 }
});
const leaf=paint(100,58,c=>{
 c.fillStyle='#184b34';c.strokeStyle='#ffe69b';c.lineWidth=2;
 let a=new Path2D('M4 47Q17 0 95 6Q58 72 4 47');c.fill(a);c.stroke(a);c.fillStyle='#8abd50';c.fill(new Path2D('M7 45Q19 10 92 7Q50 35 7 45'));c.stroke(new Path2D('M4 52Q30 35 85 11M38 32L49 17M53 25L75 22'))
});
const dauCon=[
 [113,88],[114,88],[118,86],[122,83],[128,75],[128,71],[113,64],[102,61],[115,72],
 [119,68],[114,64],[105,64],[26,62],[44,62],[95,62],[118,63],[135,65],
 [129,65],[17,61],[19,60],[38,58],[43,65],[16,63],[9,62],[11,61],
 [22,59],[92,68],[83,57],[117,58],[126,58],[128,62],[121,64],[104,65],
 [24,61],[8,60],[2,60],[8,52],[19,45],[60,37],[82,36],[110,45],
 [117,50],[123,60],[123,64],[121,73],[120,77]
];
const tdClips=[];
if(typeof Image!=='undefined')window.BQQueLong?.forEach((url,k)=>{
 const image=new Image();
 image.onload=()=>{
  const size=image.width/5,source=PIXI.Texture.from(image).source;
  tdClips[k]=Array.from({length:20},(_,i)=>new PIXI.Texture({source,
    frame:new PIXI.Rectangle(i%5*size,Math.floor(i/5)*size,size,size),label:(k?'long-mach-':'que-nay-')+i}))
 };
 image.src=url
});
const bagua=paint(560,560,c=>{
 c.translate(280,280);c.strokeStyle='#ffc665';c.fillStyle='#40271698';c.lineWidth=6;
 c.beginPath();c.arc(0,0,266,0,TAU);c.fill();c.stroke();
 for(let r of [254,147,94]){c.lineWidth=4;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
 c.fillStyle='#ffdf80';for(let n of [7,3,5,1,0,4,2,6]){
 for(let j=0;j<3;j++){let y=-231+26*j;if(n&(1<<j))c.fillRect(-46,y,92,13);else for(let dx of [-46,9])c.fillRect(dx,y,37,13)}
 c.rotate(PI/4)
 }
 c.beginPath();c.arc(0,0,87,-PI/2,PI/2);c.arc(0,43.5,43.5,PI/2,-PI/2);c.arc(0,-43.5,43.5,PI/2,-PI/2,true);c.fill();
 for(let j of [-1,1]){c.fillStyle=j<0?'#ffe98d':'#61371c';c.beginPath();c.arc(0,j*43,10,0,TAU);c.fill()}
});

const chung=paint(392,424,c=>{
 const path=(d,w,color,fill)=>{const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}c.lineWidth=w;c.strokeStyle=color;c.stroke(p)};
 const metal=c.createLinearGradient(12,0,383,0);
 ['#9d471545','#ffae3380','#fff1a63b','#ffb3310a','#ffe47234','#ffad2973','#8f3d1252'].forEach((v,i)=>metal.addColorStop(i/6,v));
 const line=(d,w=5)=>{path(d,w+3,'#994d196b');path(d,w,'#ffce55');path(d,1.7,'#fffee1')};
 line('M166 63C129 -9 263 -9 226 63M179 58C161 15 231 15 213 58',6);
 const edge='M14 346 Q52 318 62 221 C68 102 87 69 196 53 C305 69 324 102 330 221 Q340 318 378 346';
 path(edge+' C350 420 42 420 14 346Z',4,'#ffc044',metal);line(edge,7);
 for(let i of [0,14,32])line('M'+(18+i)+' '+(346-i)+' C69 '+(410-i)+' 323 '+(410-i)+' '+(374-i)+' '+(346-i),i===14?3:5);
 path('M16 345C49 296 343 296 376 345',3,'#ffda7782');
 for(let i of [0,11,121,131])line('M'+(88-i*.22)+' '+(117+i)+' Q196 '+(153+i)+' '+(304+i*.22)+' '+(117+i),3);
 for(let d of [-1,1]){
 c.save();c.translate(196,0);c.scale(d,1);
 line('M16 57Q60 79 66 126M68 152L76 245M78 276L105 344',3);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){c.beginPath();c.arc(82+i*14,163+j*23,4.5,0,TAU);c.fillStyle='#ffe89c';c.fill()}
 line('M0 326Q40 299 26 283Q4 270 0 291M30 308Q64 275 62 291Q64 303 30 308',3);c.restore()
 }
});
const fireArrow=paint(332,70,c=>{
 function shape(d,col){let p=new Path2D(d);c.lineWidth=3;c.strokeStyle='#52270f';c.stroke(p);c.fillStyle=col;c.fill(p)}
 shape('M9 31H288V39H9Z','#bd7827');c.fillStyle='#fff1be';c.fillRect(12,32,263,2);
 shape('M262 9L328 35L262 61L275 35Z','#887468');c.fillStyle='#fff8db';c.fill(new Path2D('M264 11L325 35H275Z'));
 for(let d of [-1,1]){c.save();c.translate(0,35);c.scale(1,d);shape('M6 29L71 24L104 5H26Z','#bf381a');c.lineWidth=3;c.strokeStyle='#ffcf77';for(let x=14;x<68;x+=11)c.stroke(new Path2D('M'+x+' 25l23 -19'));c.restore()}
 for(let i=0;i<6;i++){c.fillStyle=i%2?'#ffd768':'#96290b';c.fillRect(242+5*i,28,5,14)}
});
const weave=paint(260,260,c=>{
 c.translate(130,130);
 const rim=(r,w,col)=>{c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
 const g=c.createRadialGradient(-35,-40,5,0,0,125);g.addColorStop(0,'#ffdf92');g.addColorStop(.45,'#b67a40');g.addColorStop(1,'#492e1b');
 c.beginPath();c.arc(0,0,122,0,TAU);c.fillStyle=g;c.fill();c.save();c.clip();
 for(let j=-120;j<121;j+=9)for(let i=-120;i<121;i+=9){
 c.fillStyle=((i+j+240)/9)%2?'#ffe4a568':'#50271069';c.fillRect(i,j,9,8)}
 c.restore();
 for(let i=33;i<120;i+=7)rim(i,2,'#67331977');
 for(let i of [32,88,113,121]){rim(i,7,'#3a210d');rim(i-2,3,'#e1b669')}
 for(let i=0;i<48;i++){c.rotate(TAU/48);c.fillStyle='#e6bb7c';c.fillRect(-2,111,4,13);if(i%6===0){c.fillStyle='#553721';c.fillRect(-5,32,10,82);c.fillStyle='#f7d38b';c.fillRect(-1,32,2,82)}}
 c.fillStyle='#583119';c.beginPath();c.arc(0,0,27,0,TAU);c.fill();rim(21,5,'#cb8741');rim(9,9,'#f2ca83')
});
const plume=paint(420,100,c=>{
 for(let i=0;i<54;i++){
 const h=sin(i*3.1)*36+i%9;
 c.globalAlpha=.24+.49*(1-i/56);c.strokeStyle=i%4?'#fff4da':'#8cb8b5';c.lineWidth=i%5?1.8:3.5;
 c.beginPath();c.moveTo(407,50+h*.14);c.quadraticCurveTo(305,46+h*1.7,8+154*(.5+.5*sin(i*13)),40+h);c.stroke()
 }
});
const spearTip=paint(352,68,c=>{
 const path=(d,col)=>{c.fillStyle=col;c.fill(new Path2D(d))};
 path('M0 31L233 28L238 39L0 39Z','#6d4222');path('M0 31L230 28L240 32L0 34Z','#e4b060');
 for(let j=0;j<10;j++){const y=4+6*j;path('M248 34Q212 '+y+' 155 '+(y+sin(j)*10)+'L206 '+(y*.7+11)+'Z',j%2?'#b43f1b':'#f3a83a')}
 path('M232 34L262 15L350 34L262 55Z','#54351e');path('M237 34L262 19L347 34Z','#fff3c9');path('M237 34L262 50L347 34Z','#809095')
});
const rush=paint(300,86,c=>{
 for(let i=0;i<29;i++){
 c.lineWidth=1+i%3;c.strokeStyle=['#c73815','#ff7140','#ffbe68','#952214'][i%4];c.globalAlpha=.43+.27*cos(i);
 c.beginPath();c.moveTo(292,44+sin(i)*21);c.bezierCurveTo(208,50+cos(i)*42,143,22+sin(i)*20,3+100*(.5+cos(i)*.5),34+cos(i)*32);c.stroke()
 }
});
// Xung Khiên dùng cùng atlas với Khiên Trận. Nét vàng nằm trong bitmap.
// Chỉ cắt lớp ngoài nhân vật ở hai khung hạ khiên, dùng thế thủ sạch
// của chính clip cho phần giữ khiên. Không ghi lên atlas dùng chung.
const shieldFrames = new WeakMap();
function shieldPose(tex, n, frames) {
  if (n < 21 || n === 31) return tex;
  if (n > 22) return frames[31] || tex;
  if (shieldFrames.has(tex)) return shieldFrames.get(tex);
  const image = tex.source.resource;
  if (!image) return tex;
  const path = n === 21
    ? 'M0 256H235L269 237L271 225L293 235L299 267L334 264L335 250Q289 224 277 197Q271 168 345 192Q434 222 419 257L411 268L352 259L344 299V512H0Z'
    : 'M0 204L281 240L307 262L310 309Q337 255 370 302Q396 346 370 441Q352 491 323 465L310 440L300 512H0Z';
  const clean = paint(512,512,c=>{
    c.clip(new Path2D(path));
    c.drawImage(image,tex.frame.x,tex.frame.y,512,512,0,0,512,512);
  });
  clean.label=tex.label;
  shieldFrames.set(tex,clean);
  return clean;
}

// Các nhánh riêng không bật lvOn của Loạn Vũ. Dùng các tư thế chém
// trong clip dual-2, không tạo nhịp trúng, không thay thời gian đòn.
const swordCast = new WeakMap();
const cutsA=[17,22,26,31,26,22,17,22,27];
const cutsB=[17,26,31,26,22,17,22,26,31,26,31];
function swordPose(u,vis,cast){
  const t=G.t-cast.at,seq=cast.B?cutsB:cutsA,period=cast.B?.2:1.2/9;
  const i=cast.index;
  let frame;
  if(i<0)frame=lerp(12,17,C(t/(cast.B?.10:.133)));
  else if(i<seq.length-1)frame=lerp(seq[i],seq[i+1],C((G.t-cast.last)/period));
  else frame=lerp(seq.at(-1),63,C((G.t-cast.last)/.36));
  // BQTipRig đọc chỉ số từ nhãn dual-2; để rig nội suy cả hai đầu kiếm.
  const tex=BQMotion.dual.frames[2][Math.round(frame)];
  if(tex){
    vis.phase='branch';
    for(const o of [u.spr,u.sfl,u.sp2])o.texture=tex;
  }
}
const previousFrame=sprFrame;
sprFrame=function(u,dt){
  previousFrame(u,dt);
  if(u.ghost||u.st!=='ult'||u.stun>0)return;
  if(u.key==='khienmay'&&u.thU==='B'&&BQMotion.km?.ready){
    const seq=BQMotion.km.frames[2],n=seq.indexOf(u.spr.texture);
    if(n>=21){
      const clean=shieldPose(u.spr.texture,n,seq);
      for(const o of [u.spr,u.sfl,u.sp2])o.texture=clean;
    }
  }
  if(u.key==='songkiem'&&u.thU&&!u.lvOn&&u.an==='ultVisual'&&BQMotion.dual?.ready){
    const vis=window.BQSongKiemUltArt?.states.get(u),cast=swordCast.get(u);
    if(vis?.phase!=='opening')return;
    if(cast?.game===G&&G.t-cast.at<(cast.B?2.4:1.6))swordPose(u,vis,cast);
    else if(u.t>.42&&u.t<.56){
      const tex=BQMotion.dual.frames[2][Math.round(lerp(8,12,C((u.t-.42)/.11)))];
      if(tex){
        vis.phase='branch';
        for(const o of [u.spr,u.sfl,u.sp2])o.texture=tex;
      }
    }
  }
};

const active=new Set(),casts=new WeakMap();
const emitOriginal=window.fxEvent;
window.fxEvent=function(key,caster,bolt,dt,target){
 const cast=casts.get(caster);
 if(key==='lienchau'&&bolt&&cast?.game===G)cast.arrows.push({bolt,dt,t:G.t});
 return emitOriginal.apply(this,arguments)
};
const origLine=catThang;
catThang=function(x0,y0,x1,y1,color,o){
 if(o?.bac==='tuyet'&&Math.abs(x1-x0)>500&&Array.from(active).some(c=>c.game===G&&c.k==='giaodai'&&G.t-c.at<.6)){
 const m=fxs.length;const value=origLine(x0,y0,x1,y1,0xcd9350,{...o,w:.48,loi:0xffdb93});
 for(const v of fxs.slice(m))if(v.o?.children?.length===4)v.o.alpha=.42;
 return value
 }
 return origLine.apply(this,arguments)
};
const dart=paint(230,44,c=>{
 c.lineWidth=6;c.strokeStyle='#5e2d14';c.stroke(new Path2D('M8 22H200'));c.strokeStyle='#ffd667';c.lineWidth=3;c.stroke(new Path2D('M8 20H200'));c.fillStyle='#fff7ce';c.fill(new Path2D('M226 22L175 5L187 22L175 39ZM3 3L44 6L74 22L44 38L3 41L21 22Z'))
});
HOOK.on('trung',(src,target,amt)=>{
 const cast=casts.get(src);
 if(!cast||cast.game!==G||!target||target.side===src.side||!(amt>0))return;
 if(cast.k==='songkiem'){
   const move=swordCast.get(src);
   if(move&&src.st==='ult'){move.index++;move.last=G.t}
 }
 if(cast.contact)cast.impacts.push(target)
});
const durations={nongbinh:[3.7,4.9],khienmay:[5.9,1.02],cungthu:[0,7.06],phuthuyen:[0,1.5],giaodai:[1,0],lienchau:[4.35,1.9],songkiem:[1.8,2.65],trongtran:[1.65,3.4],thaythuoc:[2.94,6.35],codong:[2.5,0],tangnhan:[3.55,6],thanhdong:[2.2,6.35]};
function begin(u,B){
 if(u.key==='songkiem')swordCast.set(u,{at:G.t,game:G,index:-1,B});
 if(hatTat()&&u.key!=='songkiem')return;
 const k=u.key,x=u.x,y=u.y,D=durations[k][+B];
 const friends=G.units.filter(q=>q.side===u.side&&!q.ghost&&q!==u);
 const live=friends.filter(q=>q.st!=='dead'),enemies=foes(u).filter(q=>q.st!=='dead');
 const hero=live.slice().sort((a,b)=>b.d.dmg-a.d.dmg)[0]||u;
 const soft=live.slice().sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]||u;
 const dead=friends.find(q=>q.st==='dead')||soft;
 const pos={x:soft.x,y:soft.y};
 let anchor=k==='thaythuoc'?soft:hero;
 const reach=(a,b)=>hypot(a.x-b.x,(a.y-b.y)*2);
 if(B&&k==='thaythuoc')anchor=[u,...live].sort((a,b)=>score(b)-score(a))[0];
 function score(m){return [u,...live].reduce((s,v)=>s+(reach(m,v)<=350?1-v.hp/v.max:0),0)}
 if(B&&['cungthu','thanhdong'].includes(k)){
 const r=k==='cungthu'?320:380;
 const count=a=>enemies.filter(v=>reach(v,a)<=r).length;
 anchor=enemies.filter(e=>k!=='cungthu'||reach(u,e)<=980).slice().sort((a,b)=>count(b)-count(a))[0]
 }
 if(!anchor)return;const land={x:anchor.x,y:anchor.y};
 const layers=[L.under,L.fx].map(root=>{const c=new PIXI.Container();root.addChild(c);return {c,pool:[],n:0}});
 const lotus=k==='codong'&&BQSpellArt.sprite('lotus',.5,.91);if(lotus)layers[0].c.addChild(lotus);
 const wave=k==='phuthuyen'&&BQSpellArt.sprite('wave',.8,.78);if(wave)layers[1].c.addChild(wave);
 const wind=k==='tangnhan'&&!B&&window.BQWind?.();if(wind)layers[0].c.addChild(wind);
 const hits=[];let step=0,beat=-1;
 const impacts=[],arrows=[];
 const at=G.t,game=G,side=u.face;
 function put(z,tex,X,Y,w,h,col,a,angle=0,add=false){
 if(!tex||a<.012)return;
 const l=layers[z];let s=l.pool[l.n++];if(!s){s=new PIXI.Sprite(tex);s.anchor.set(.5);l.pool.push(s);l.c.addChild(s)}
 s.visible=true;s.texture=tex;s.position.set(X,Y);s.scale.set(w/tex.width,h/tex.height);s.tint=col;s.rotation=angle;s.alpha=C(a)*(add&&BQVfxOpt.lowFlash?.45:1);s.blendMode=add?'add':'normal'
 }
 const glow=(X,Y,w,h,col,a,z=1)=>put(z,TEX.soft,X,Y,w,h,col,a,0,true);
 function tail(X,Y,w,h,col,a,angle=0,z=1){
 put(z,VTEX.cut,X,Y,w,h,col,a*.9,angle);put(z,VTEX.cutCore,X,Y,w,h*.48,cream,a,angle,true)
 }
 function arc(X,Y,w,h,col,a,r=0,z=1){
 put(z,brush,X,Y,w,h,col,a,r);put(z,brush,X,Y,w,h*.9,cream,a*.54,r,true)
 }
 function spray(X,Y,q,col,size=1,n=9){
 for(let i=0;i<n;i++){
 const p=C((q-i*.013)*1.16),a=i*2.399,r=(32+102*(1-(1-p)**2))*size,dx=cos(a)*r,dy=sin(a)*r*.71-p*48;
 tail(X+dx,Y+dy,16+45*(1-p),6,i%4?col:cream,bell(p),atan2(dy,dx))
 }}
 function flow(a,b,p,col,amp=86){
 for(let i=0;i<11;i++){
 const q=C(p*1.48-i*.043),X=lerp(a.x,b.x,q),Y=lerp(a.y,b.y,q)-90-amp*sin(q*PI);
 tail(X,Y,66-i*3,18-i,col,bell(q)*(1-.06*i),atan2(b.y-a.y-PI*amp*cos(q*PI),b.x-a.x));
 if(i===0)glow(X,Y,85,85,col,bell(q))
 }}
 function seal(m,r,a,tex=VTEX.drum){
 put(0,VTEX.dim,m.x,m.y,r*1.28,r*.55,0x43200a,.77*a);
 put(0,tex,m.x,m.y,r,r*.44,B?0xe8b35e:0xffc664,a);
 if(tex===VTEX.drum)put(0,VTEX.drumG,m.x,m.y,r,r*.44,0xff9932,a*(B?.26:.54),0,true)
 }
 function spike(m,p,col){
 const a=bell(p);glow(m.x,m.y-102,181,304,col,a*.62,0);
 for(let i=-1;i<=1;i++)tail(m.x+i*55,m.y-34-p*122,219-abs(i)*64,34,col,a*.81,-PI/2,0)
 }
 function draw(){
 const t=G.t-at;
 if(G!==game||t>D||layers.some(l=>l.c.destroyed||!l.c.parent)||u.st==='dead'){for(let l of layers)if(!l.c.destroyed)l.c.destroy({children:true});return false}
 for(let l of layers){l.n=0;l.c.visible=!hatTat()}
 if(hatTat()){impacts.length=0;return true}
 const p=C(t/D),a=env(p,.86),f=u.face,c=chest(u),X=c.x,Y=c.y;
 if(step++===0){
 if(k==='nongbinh')fxEvent('nongbinh',u);
 if(k==='tangnhan'&&!B)fxEvent('tangnhan',u,3.5);

 }
 for(const e of impacts.splice(0)){
 const b=chest(e);hits.push({x:b.x,y:b.y,start:t,n:hits.length});
 }

 switch(k){

 case 'nongbinh':{
 const q=t%.84,pulse=(C(1-abs(q-.09)*8)**2+.63*C(1-abs(q-.28)*10)**2);
 if(B){
  const h=bell(t/.63);
  glow(X,Y+7,177,179,0xf24f22,(.14+.63*pulse)*a);
  put(1,VTEX.core,X,Y+7,50+34*pulse,62+33*pulse,0xff8956,.66*pulse*a);
  for(let i=0;i<10;i++){
   const d=(i*.618+t*.72)%1,dx=sin(i*2.37+1.7*d)*65*(1-d*.52);
   put(i%2,TEX.star,X+dx,u.y-188*d,14+17*(i%2),6,i%3?red:cream,bell(d)*a*(.55+.4*pulse),-1.47+dx*.005)
  }
  if(h>0)spray(X,Y,t/.6,red,.61,6);
 }else{
  const punch=C(t/.43);
  spray(X+side*45,Y+33,punch,red,1.14,12);
  for(let j of [-1,1]){
    put(1,rush,X-side*(16+111*punch),Y+34*j-12,side*(123+207*punch),62,0xffd791,bell(punch),j*.26*side);
    tail(X+45*side,Y+50*j,160,16,gold,bell(punch),-.35*side*j)
  }
  const h=sm(0,.18,t)*(1-sm(1.35,2.9,t));
  for(let i=0;i<3;i++){
   const d=(.31*i+1.05*t)%1;
   put(0,rush,X-f*(70+62*d),Y+40-43*i+11*sin(t*6+i),f*(167+108*d),43+23*d,0xffffff,bell(d)*h*.93,f*(.36-i*.22))
  }
  for(let i=0;i<11;i++){
   const v=(i*.637+t*1.22)%1;
   tail(X-f*(25+v*(80+100*abs(sin(i)))),Y+52*cos(i*4)-28*v,25+32*bell(v),6,i%4?0xed5821:cream,bell(v)*a*.84,.18*f*cos(i*4),0)
  }
  glow(X-f*20,Y,156,197,red,a*(.22+.23*pulse),0);
 }break}
 case 'cungthu':{
 const zone=G.comboZones?.find(z=>z.owner===u&&z.end>=at+6.9);
 const cx=zone?.x??land.x,cy=zone?.y??land.y;
 const clock=zone?G.t-zone.end+6:t-1;
 for(let j=0;j<12;j++){
  const dt=clock-.5*j;if(dt<-.36||dt>.53)continue;

  for(let i=0;i<(j?3:5);i++){
   const az=i*2.4+j*1.73,rad=82+((j*61+i*83)%211),dx=cx+cos(az)*rad,dy=cy+sin(az)*rad*.5;
   const h=.29+.024*i, q=C(1+dt/h),ang=atan2(1,side*(.36+.046*i)),cs=cos(ang),sn=sin(ang);
   const tx=dx-cs*440*(1-q),ty=dy-sn*440*(1-q),al=sm(0,.18,q)*(1-sm(.1,.42,dt));
   const len=148+13*(i%2);
   put(1,rush,tx-162*cs,ty-162*sn,153,39,0xffaf65,al*(1-sm(-.08,.11,dt)),ang);
   put(1,fireArrow,tx-cs*len*.5,ty-sn*len*.5,len,32,0xffffff,al,ang);
   glow(tx,ty,78,64,red,al*.52);
   if(dt>=0){spray(dx,dy,dt/.33,gold,.53,5);glow(dx,dy,148,71,red,bell(dt/.5)*.86,0)}
  }
 }
 for(let i=0;i<13;i++){
  const r=(i*.34+t*1.8)%1,ang=i*2.4,d=118+141*sin(i*9)**2;
  const xx=cx+cos(ang)*d,yy=cy+sin(ang)*d*.47,al=sm(0,.14,clock)*a;
  glow(xx,yy,127,66,red,.44*al,0);
  tail(xx+sin(i+t*4)*12,yy-59*r,56,13,i%3?red:gold,al*bell(r),-1.37)
 }
 break}
 case 'khienmay':{
 if(B){
  // Chỉ để vệt chuyển động phía sau, không vẽ lại cung chém trước mặt khiên.
  const h=sm(0,.09,t)*(1-sm(.4,.6,t));
  for(let i=-1;i<=1;i++)tail(X-side*124,Y+i*52,330-66*abs(i),20,gold,h,-side*i*.15,0);
  for(const hit of hits)spray(hit.x,hit.y,(t-hit.start)/.38,gold,.9)
  break
 }
 const rise=sm(.05,.36,t);
 for(let i of [-2,-1,1,2]){
  const d=abs(i),q=t-d*.055,v=sm(0,.22,q),h=bell(q/.48),xx=X+side*(99-d*d*16),yy=u.y+80*i;
  const W=101-7*d,H=177-11*d;
  put(0,VTEX.dim,xx+6,yy,141,49,0x56351c,.74*v*a);
  put(i>0?1:0,weave,xx,yy-H*.445*v,W*side,H*v,0xffe8ba,sm(0,.08,q)*(.91-.099*d+.07*h)*a,.11*side+.026*i);
  put(1,VTEX.dim,xx,yy+1,132,26,0x391d0e,v*a*.79);
  tail(xx,yy,120,9,gold,v*a*.62,0,1);
  glow(xx-side*40,yy-69,79,189,0xffb636,(h*.64+.18)*a,0);
  for(let j=0;j<6;j++){
   const r=(q-.1-j*.015)/.46;
   put(0,VTEX.dim,xx+sin(j*21)*82*C(r),yy-38*bell(r)+j*3,39+65*C(r),21+38*C(r),0xb2804a,.72*bell(r))
  }
 }
 glow(X+side*58,u.y-12,304,103,gold,rise*a*.38,0);break}
 case 'phuthuyen':{
 const v=soft,q=C(t/1.24),dx=v.x-pos.x,dir=Math.sign(x-pos.x)||side;
 if(wave){
  wave.pose(C(q*1.1));wave.position.set(v.x+dir*(65+90*q),v.y+24);
  wave.scale.set(dir*(241+113*q)/wave.texture.width,(185+62*bell(q))/wave.texture.height);
  wave.alpha=.93*env(q,.62)
 }
 for(let i=0;i<19;i++){
  const h=C((t-.018*i)/.84),r=i*2.58;
  const xx=v.x+dir*(74-h*174+89*sin(r)*h),yy=v.y+16+16*cos(r)-bell(h)*(48+54*sin(4*r)**2);
  put(i%2,TEX.soft,xx,yy,33,18,0x40c8c9,.66*bell(h));
  put(1,TEX.star,xx,yy,15+12*sin(r)**2,9,0xe1ffef,bell(h),r)
 }
 for(let j=0;j<3;j++){
  const h=C((t-j*.16)/.98);
  put(0,plume,v.x-dir*77*h,v.y+19*j-14,dir*(148+286*h),24+27*h,0x62c5cc,bell(h),-.07*dir)
 }
 glow(v.x,v.y-43,258,105,0x50dad4,.34*bell(q),0);
 break}
 case 'giaodai':{
 const d=C((t-.14)/.24),j=sm(.11,.21,t)*(1-sm(.37,.56,t));
 const xx=X+side*(117+573*d),yy=Y+42-31*d,span=abs(xx-X)-67;
 put(1,plume,xx-side*span*.48,yy,side*span,61,0x9dc8bd,j*.95);
 const l=min(199,span);
 put(1,spearTip,xx-side*l*.5,yy,l*side,43,0xffedce,j*.91,-.057*side);
 tail(xx-side*span*.5,yy+span*.028,span,10,gold,j*.84,-.057*side,0);
 tail(xx-side*45,yy-3,123,12,0xffc66a,j);
 for(const hit of hits){
  const z=C((t-hit.start)/.48);
  for(let i=0;i<6;i++){
   put(1,plume,hit.x+side*62*z,hit.y+sin(i*2.3)*70*z,side*(52+58*z),11,i%2?0xfda742:0xc3dfd6,bell(z)*.75,sin(i*2.3)*.6)
  }
 }break}
 case 'lienchau':{
 for(const b of arrows){
  const v=b.bolt;if(!v?.parent||v.destroyed||!v.x||t+at-b.t>b.dt)continue;
  const r=v.rotation,cs=cos(r),sn=sin(r),w=B?84:68;
  put(1,plume,v.x-cs*74,v.y-sn*74,w*1.4,17,B?0xff7331:0xe4973c,.78,r);
  put(1,dart,v.x-cs*w*.5,v.y-sn*w*.5,w,14,0xebc088,.87,r);
 }
 for(const h of hits){
  const q=C((t-h.start)/(B?.34:.22)),r=atan2(h.y-Y,h.x-X);
  if(q>=1)continue;
  const b=bell(q);
  if(B){
   const z=((h.n%3)-1)*.19;
   put(1,dart,h.x-30*cos(r),h.y-30*sin(r)+z*100,82,16,0xd39757,.99*(1-q*q),r+z);
   put(1,plume,h.x-46*side,h.y+z*99,87,24,0xf77a2c,b,r+z);
   if(h.n===5){
     spray(h.x,h.y,q,0xe79332,1.32,13);
     tail(h.x-36*side,h.y,298,29,0xff7325,b,r);
     glow(h.x,h.y,191,126,0xffaa34,b*.91);
     put(1,dart,h.x-55*cos(r),h.y-55*sin(r),139,23,0xffeda9,1-q*q,r)
   }
  }else{
   put(1,plume,h.x-48*cos(r),h.y-48*sin(r),116,22,0xfcb24b,.95*b,r);
   tail(h.x-34*cos(r),h.y-34*sin(r),77,7,0xffca6f,b,r)
  }
  glow(h.x,h.y,B?88:57,B?77:48,B?0xff6328:gold,b*.76);spray(h.x,h.y,q,gold,B?.41:.3,3)
 }break}
 case 'songkiem':{
 if(!B){
 for(const h of hits){
   const q=(t-h.start)/.23;if(q<0||q>1)continue;
   const r=h.n%2?-.71:.63,b=bell(q)**.55,col=h.n%2?0xffb037:0xff436d,end=h.n>=8;
   for(const z of (end?[-1,1]:[1])){
    const ang=z*r;
    tail(h.x,h.y,(end?432:310)*(1+.16*q),32,z===1?col:gold,b,ang);
    arc(h.x,h.y+4,315,74*z,z===1?col:gold,b,ang);
   }
   glow(h.x,h.y,185,98,col,b*.82);
   spray(h.x,h.y,q,col,.72,6)
 }
 break
 }
 const pose=window.BQTipRig?.read(u),tips=[];
 if(pose)for(let j=0;j<2;j++){
    const n=4+j*4,scale=u.sk*swordKeys.rel,tip=L.fx.toLocal(new PIXI.Point((pose[n]-512*swordKeys.anchor[0])*scale,(pose[n+1]-512*swordKeys.anchor[1])*scale),u.c);
    if(pose[10+j]>.08){tips[j]=tip;glow(tip.x,tip.y,62,48,j?0xff9826:0xff2051,.57*a)}
 }
 for(const h of hits){
  const q=(t-h.start)/.185;if(q<0||q>=1)continue;
  if(!h.tip){
   h.j=h.n%2;
   if(tips[0]&&tips[1]){
    const dist=p=>hypot(p.x-h.x,p.y-h.y);
    if(dist(tips[h.j])>dist(tips[1-h.j])+56)h.j=1-h.j;
   }else if(!tips[h.j])h.j=1-h.j;
   h.tip=tips[h.j];
  }
  if(!h.tip)continue;
  const tip=tips[h.j]||h.tip,dx=h.x-tip.x,dy=h.y-tip.y,w=hypot(dx,dy),r=atan2(dy,dx),col=h.j?0xffb037:0xff436d;
  const b=(1-sm(.26,.91,q)),sign=h.j?1:-1,H=sign*min(119,64+w*.31);
  const midX=tip.x+.5*dx,midY=tip.y+.5*dy;
  arc(midX+sin(r)*H*.36,midY-cos(r)*H*.36,max(32,w),H,col,b,r);
  put(1,brush,midX+sin(r)*H*.36,midY-cos(r)*H*.36,max(32,w),H*1.08,col,b*.86,r);
  tail(h.x,h.y,203,18,cream,b*.75,sign*.68);
  spray(h.x,h.y,q,col,.65,6)
 }
 break}
 case 'trongtran':{
 if(!B){
 const q=t/1.2;
 seal(u,332+56*C(q),a*.96);
 flow(u,hero,t/.68,gold,139);seal(hero,236,env((t-.39)/1.2));spike(hero,(t-.44)/.94,gold);spray(hero.x,hero.y-126,(t-.51)/.65,gold);
 break
 }
 const q=(t%.6)/.6,b=bell(q)**2;
 seal(u,336+36*sm(0,.47,q),a*(.68+.16*b));
 for(const m of live){
  const h=bell((q-.13)/.82);
  glow(m.x,m.y-44,123,131,0xffab4f,h*.35*a,0);
  const dx=m.x-X,dy=m.y-u.y,r=atan2(dy,dx),len=hypot(dx,dy);
  for(let j=0;j<3;j++){
   const v=C((q-.075*j)*1.36);
   tail(X+dx*v,u.y+dy*v-32*bell(v),min(66,len*.33),8,0xe9a447,bell(v)*.83*a,r,0)
  }
 }
 for(let j=0;j<18;j++){
  const r=TAU*j/18+.09*sin(j),radius=155+198*q;
  put(0,plume,X+cos(r)*radius,u.y+sin(r)*radius*.42,88+66*q,15,0xffcc77,a*bell(q)*.64,atan2(.42*cos(r),-sin(r)))
 }
 break}
 case 'thaythuoc':{
 if(!B){
 const m=soft;
 if(t>.33&&beat<0){beat=1;fxEvent('thaythuoc',soft)}
 const h=sm(.22,.58,t)*a;
 flow(u,m,t/.63,teal);spike(m,(t-.33)/1.25,0xa9ff86);spray(m.x,m.y-110,(t-.4)/.68,teal);
 for(let i=0;i<7;i++){
  const r=i*TAU/7+t*1.45,q=(t*.75+i*.619)%1,dx=cos(r),dy=sin(r);
  const X1=m.x+dx*89,Y1=m.y+dy*34-q*184;
  put(dy>0?1:0,leaf,X1,Y1,61+18*q,36,0xffffff,h*bell(q),r+.69);
  glow(X1,Y1,88,57,0x8ee852,h*bell(q)*.51,0)
 }
 for(let i of [-1,1])arc(m.x,m.y-7,223,i*88,0x91e491,h*.78,0,0);
 break
 }
 const h=sm(.17,.54,t)*a;
 const pulse=bell((t%.5)*2);
 glow(land.x,land.y,840,420,0x62c351,h*(.21+.12*pulse),0);
 for(let j=0;j<24;j++){
  const r=TAU*j/24,dx=cos(r),dy=sin(r);
  put(0,plume,land.x+415*dx,land.y+207*dy,138*hypot(dy,.5*dx),18+9*pulse,0x81db67,h*.86,atan2(.5*dx,-dy))
 }
 if(t>.39&&beat<0){beat=1;fxEvent('thaythuoc',soft)}
 for(let i=0;i<13;i++){
  const r=i*2.41+.22*sin(i*7),q=(t*(.39+.14*cos(i))+i*.62)%1,v=bell(q),d=142+216*(.5+.5*sin(31*i));
  const xx=land.x+cos(r)*d+27*sin(q*5+i),yy=land.y+sin(r)*.41*d-q*(54+62*sin(i)**2);
  const size=34+34*sin(i*1.77)**2;
  put(i%2,leaf,xx,yy,size,size*(.28+.33*abs(cos(q*6+i))),i%2?0xdfffaa:0xffffff,h*v,r-.85+1.3*q);
  glow(xx,yy,74,46,0xa7de88,v*h*.29,0)
 }
 for(const m of [u,...live])if(reach(m,land)<420){
  const z=bell((t% .5)*2);glow(m.x,m.y-35,169,128,0x96ef82,(.23+.21*z)*h,0);
  for(let i=0;i<3;i++){const q=(t+i*.32)%1;put(1,TEX.star,m.x+47*cos(i*8+q),m.y-132*q,10,19,0xd6ffaf,bell(q)*h)}
 }
 break}
 case 'codong':{
 const m=dead,v=env(t/1.65,.55);
 if(lotus){lotus.pose(C(t/1.8));lotus.position.set(m.x,m.y+4);lotus.width=lotus.height=217*(.55+.45*sm(0,.62,t));lotus.alpha=.67*v}
 for(let j of [-1,1]){
 const col=j<0?0xe28aff:0x8cfff9;
 for(let i=0;i<24;i++){
 const q=C((t-.017*i)/1.48),r=6.4*q+j*.45,xx=m.x+j*cos(r)*(23+35*q),yy=m.y-221*q;
 put(1,VTEX.cut,xx,yy,22,10,col,bell(q)*(.99-i*.018),atan2(-221,j*(-6.4*sin(r)*(23+35*q)+35*cos(r))));
 if(!i)glow(xx,yy,55,76,col,bell(q)*.62)
 }
 }
 flow(u,m,t/1.08,0xba71ff,89);
 for(let i=0;i<8;i++){const q=C((t-.106*i)/1.36);put(1,TEX.star,m.x+83*sin(i*2.4+q),m.y-172*q,12,9,0xe7c7ff,bell(q),q*PI)}
 break}
case 'tangnhan':{
 if(!B){
  const j=BQMotion.spin?.frames?.indexOf(u.spr.texture)??-1,pt=dauCon[j-7];
  let tip;
  if(pt){
   const z=u.spr.texture.width/144;
   tip=L.fx.toLocal(new PIXI.Point((pt[0]-u.spr.anchor.x*144)*z,(pt[1]-u.spr.anchor.y*144)*z),u.spr);
   put(1,plume,tip.x-29*f,tip.y,101*f,32,0xe9ffff,a*.9,-.08);
   glow(tip.x,tip.y,66,43,cream,a*.58)
  }
  if(wind){
   wind.texture=wind.windFrames[Math.floor(t*23)%30];
   wind.position.set(X-side*15,u.y-18);wind.width=456+46*sin(t*7);wind.height=wind.width*.94;wind.alpha=.87*a
  }
  for(let i=0;i<3;i++){
   const r=i*TAU/3+t*6.5,z=sin(r),q=(i*.38+t*.91)%1;
   put(z>0?1:0,plume,X+149*cos(r),Y+46*z+19*q-119*q,265*(z>0?-1:1),56,i%2?0x8bd3d2:0xe5f0df,a*bell(q),atan2(.31*cos(r),-z))
  }
 }else{
  const pulse=.5+.5*cos(t*TAU),h=sm(0,.4,t),H=338+5*pulse;
  glow(X,Y,281,349,0xffb144,a*(.28+.13*pulse),0);
  put(1,chung,X,u.y-H*.859+H*.47-57*(1-h),328+6*pulse,H,0xffffff,a*.94);
  for(let j=0;j<10;j++){
    const q=(j*.37+t*.65)%1;
    put(1,TEX.star,X+cos(j*2.4)*146,u.y-q*257,14,17,cream,bell(q)*a,j)
  }
  }break}
 case 'thanhdong':{
 const m=B?land:hero,h=sm(.35,.66,t)*a;
 const q=B?((t+.1)%.5)*2:C((t-.5)/1.12),pulse=bell(q);
 const W=B?681*(.57+.43*sm(.34,.76,t)+.038*pulse):343;
 const opacity=B?h*(.73+.15*pulse):sm(.3,.76,t)*a;
 put(0,VTEX.dim,m.x,m.y,W*1.28,W*.55,0x43200a,.77*opacity);
 put(0,bagua,m.x,m.y,W,W*.44,0xffffff,opacity);
 if(B){
  if(t>.4&&beat<0){beat=1;fxEvent('thanhdong',null,m.x,m.y,gold)}
  for(let j=0;j<8;j++){
    const r=j*PI/4,v=(t*1.1+j/8)%1;
    tail(m.x+.459*W*cos(r),m.y+.195*W*sin(r)-92*v,144,29,gold,bell(v)*h,-PI/2,0)
  }
  for(let i=0;i<8;i++){
   const r=i*PI/4,dx=cos(r),dy=sin(r),v=bell((t*.8+i*.125)%1);
   put(0,plume,m.x+dx*288,m.y+dy*121,117,18,0xf3c16e,h*v*.56,atan2(.42*dx,-dy));
   glow(m.x+dx*216,m.y+dy*91,54,32,0xffc049,h*v*.53,0)
  }
 }else{
  const v=C(t/.76);
  if(tdClips[1])put(1,tdClips[1][min(19,Math.floor(v*20))],lerp(X,m.x,v),lerp(Y,m.y-87,v)-97*bell(v),m.x<X?-131:131,128,0xffffff,bell(v));
  flow(u,m,t/.78,0xffbb54,101);
  spike(m,(t-.51)/1.18,gold);
  if(t>.6&&beat<0){beat=1;fxEvent('thanhdong',null,m.x,m.y,gold)}
 }
 break}

 }
 for(let l of layers){for(let j=l.n;j<l.pool.length;j++)l.pool[j].visible=false}
 return true
 }
 const cast={draw,game,k,at,u,arrows,impacts,contact:['songkiem','giaodai','lienchau','khienmay'].includes(k)};
 casts.set(u,cast);active.add(cast)
}
for(const [k,ds] of Object.entries(durations))for(const [i,b] of ['A','B'].entries()){
 if(!ds[i])continue;
 const def=TuyetHoc.N.U[k][b],name=def.chet?'chet':'run',run=def[name];
 def[name]=function(u,...args){
   if(name==='chet'){
     const saved=run.call(this,u,...args);
     if(saved)begin(u,true);
     return saved
   }
   begin(u,i===1);
   return run.call(this,u,...args)
 }
}
const previousDraw=drawAll;
drawAll=function(dt){
 const result=previousDraw.apply(this,arguments);
 for(const cast of active){
  if(!cast.draw()){
   active.delete(cast);
   if(casts.get(cast.u)===cast)casts.delete(cast.u)
  }
 }
 return result
};
})();

// Hỏa Hổ · lửa sát mặt sân. Dùng đồng hồ vùng, không tạo thêm vùng sát thương.
const LuaMatSan = (() => {
  const {sin,cos,PI,min,max} = Math;
  let frames;
  // Tạo một dải hình dùng chung. Chân lửa đứng yên, ngọn và lõi cuộn lệch nhịp.
  function tongues() {
    if (frames) return frames;
    const sheet = document.createElement('canvas');
    sheet.width=6*96; sheet.height=4*128;
    const ctx=sheet.getContext('2d');
    for(let n=0;n<24;n++){
      const a=n*PI/12;
      ctx.save();
      ctx.translate(n%6*96+48,Math.floor(n/6)*128+113);
      // Nhiều dải mảnh chung gốc, phần ngọn trễ pha theo chiều cao.
      function ribbon(base,width,height,phase,color){
        const t=a+phase, h=height*(.71+.21*sin(t)+.12*cos(2*t+.8));
        ctx.beginPath();
        for(const side of [-1,1])for(let j=0;j<=22;j++){
          const v=side===-1?j/22:1-j/22;
          const drift=v*(10+13*sin(4*v-2*a+phase)+9*cos(8*v-3*a+phase));
          const edge=width*(1-v)**.81*(.81+.19*sin(v*10-a+phase)+.09*cos(v*15-2*a));
          ctx.lineTo(base*(1-.36*v)+drift+side*edge,3-v*h);
        }
        ctx.closePath();ctx.fillStyle=color;ctx.fill();
      }
      for(let j=0;j<7;j++){
        const base=(j-3)*10, h=96-12*Math.abs(j-3)+11*cos(j*3.8);
        ribbon(base,15,h,2.4*j,'#ac260b75');
        ribbon(base,10,h*.94,2.4*j,'#f4520fbf');
        ribbon(base,7,h*.73,2.4*j+.24,'#ffad28d4');
        ribbon(base,4,h*.44,2.4*j+.34,'#ffe895d9');
      }
      ctx.restore();
    }
    const source=PIXI.Texture.from(sheet).source;
    frames=Array.from({length:24},(_,i)=>new PIXI.Texture({source,
      frame:new PIXI.Rectangle(i%6*96,Math.floor(i/6)*128,96,128)}));
    return frames;
  }
  function field(x,y,r,life,oil=false,wall=false,owner=null) {
    if(hatTat() || !window.fire4?.[13])return;
    const tex=tongues(),z=new PIXI.Container(),spots=[];
    z.label='hoaho-ground';
    z.position.set(x,y);
    let seed=Math.floor(157*x+211*y);
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function sprite(texture,x,y,w,h,color=0xffffff,anchor=.5){
      const s=new PIXI.Sprite(texture);
      s.anchor.set(.5,anchor);s.position.set(x,y);s.width=w;s.height=h;s.tint=color;
      z.addChild(s);
      return s;
    }
    const count=wall?Math.ceil(2*r/38):Math.max(6,Math.round(2*r/(oil?26:34)));
    for(let i=0;i<count;i++){
      const u=2*(i+.2+.6*rand())/count-1;
      const dx=wall?(rand()-.5)*95:r*u;
      const dy=wall?r*u:(rand()-.5)*r*VT.elip*1.45*(oil?Math.sqrt(1-u*u):1);
      const h=(wall?144:oil?111:85)*(.42+.82*rand());
      const w=(wall?125:oil?126:101)*(.78+.4*rand());
      const stain=sprite(TEX.soft,dx,dy,w*1.45,w*.7,0x421a0b);
      const coal=sprite(TEX.soft,dx,dy-3,w*1.16,w*.36,0xc34711);
      spots.push({dx,dy,h,w,stain,coal,phase:rand(),speed:.92+rand()*.64,
        wait:wall?.34+.12*rand():.025+.18*Math.abs(u)+.07*rand()});
    }
    spots.sort((a,b)=>a.dy-b.dy);
    for(const [i,q] of spots.entries()){
      q.lick=sprite(tex[0],q.dx,q.dy,q.w*.94,q.h,0xffffff,.88);
      q.fringe=sprite(fire4[[2,13,3,12][i%4]],q.dx,q.dy+3,q.w*1.22,q.h*.64,0xffdfa4,.86);
      q.ember=sprite(TEX.star,q.dx,q.dy,5,11,0xffbe51);
    }
    addFx(z,L.under,life,(c,p)=>{
      const t=p*life,left=life-t,low=VFXOPT.lowFlash;
      const visible=!hatTat()&&!owner?.luaNhuong;
      c.visible=visible;
      if(!visible)return;
      c.alpha=(low?.72:1)*sm(0,.32,left);
      const wind=sin(t*3+x*.011)*.11+.12;
      for(const q of spots){
        const phase=t*q.speed+q.phase, a=phase*PI*2;
        const rise=sm(q.wait,q.wait+.16,t), fuel=sm(.04,.54+q.phase*.4,left);
        const heat=rise*fuel, height=heat*(.88+.25*sin(a*.52)+.13*cos(a*1.13));
        q.stain.alpha=.46*sm(q.wait,q.wait+.27,t);
        q.coal.alpha=heat*(.58+.16*sin(a));
        q.lick.texture=tex[Math.floor(phase*24)%24];
        q.lick.height=q.h*height;
        q.lick.skew.x=wind+.24*sin(a*.65);
        q.lick.alpha=heat*(.68+.18*cos(.53*a));
        q.lick.x=q.dx+8*sin(a*.81);
        q.fringe.x=q.dx-9*cos(a*.67);
        q.fringe.height=q.h*(.54+.28*cos(a*.81))*heat;
        q.fringe.skew.x=wind+.18*cos(a);
        q.fringe.alpha=heat*(.62+.2*cos(a));
        const v=(phase*.62)%1;
        q.ember.position.set(q.dx+v*(12+sin(a*.62)*19),q.dy-v*q.h*1.32);
        q.ember.alpha=heat*sin(PI*v)*(low?.27:.76);
      }
      if(oil)Anh4.lamp(c,x,y-35,r+60,c.alpha*(.27+.055*sin(t*10)));
    });
  }
  return field;
})();

// Bình Dầu Rái có lớp than riêng. Phun Lửa và Gầm đi qua lớp vết cháy
// của engine. Giữ sổ vùng gốc để các tâm trùng nhau không cộng sáng.
if(typeof document!=='undefined' && typeof Anh4!=='undefined' && typeof vungLuaHinh==='function'){
  const oldGround=vungLuaHinh;
  vungLuaHinh=function(x,y,r,dur,oil=false){
    const zone=oldGround.apply(this,arguments);
    if(!oil) LuaMatSan(x,y,r,dur,false,false,zone);
    return zone;
  };
  Anh4.oil=(x,y,r,dur)=>LuaMatSan(x,y,r,dur,true);
}
