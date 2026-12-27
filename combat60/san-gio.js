'use strict';
/* GIỜ CỦA SÂN THI (chủ máy chốt 23/12/2026): mỗi sân một giờ cố định, không có sân tối. Bảng giờ: docs/ART_DIRECTION_BAT_QUOC.md.
   Tranh ở san-gio/<khóa>.webp (nền dựng bằng docs/cong-cu/san_gio.py, họa tiết mặt sân từng bậc phủ bằng combat/tools/mat_san.py). Ở đây: màu người theo giờ, bóng nắng, cảnh sống.
   Chỉ hình: không gọi rnd/hrnd/VR, không đổi vị trí, máu, giờ trận. VFXOPT.canh=false thì tắt cảnh sống. */
(()=>{
 const {sin,PI}=Math;
 /* bong: [dài ngang, dài dọc, màu, hệ số đậm] của bóng nắng (gốc: .52, .18). tren/duoi: nhân màu đầu vai và thân dưới; hat: cộng màu đất.
    nang: màu mép hứng nắng và độ đậm viền tối phía khuất. */
 const GIO={
  sang:{bong:[.70,.17,0x24303a,1.05],tren:[1.01,1.02,1.035],duoi:[.87,.865,.865],hat:[.008,.010,.012],nang:[.44,.43,.40,.8]},
  trua:{bong:[.20,.12,0x2b2622,1.75],tren:[1.05,1.045,1.02],duoi:[.90,.86,.82],hat:[.014,.012,.008],nang:[.50,.44,.30,.8]},
  chieu:{bong:[.86,.21,0x2a1d24,1.35],tren:[1.06,1.015,.975],duoi:[.875,.81,.775],hat:[.016,.008,.004],nang:[.60,.36,.15,.8]}
 };
 // cay: bóng tán [x, rộng (âm là lật), đậm] ở hai góc. nuoc: vùng nước trống [trái, phải, trên, dưới]. suong: [x, y, rộng, cao, đậm, tốc độ]. may: bóng mây trôi.
 const SAN={
  'lang-1':{gio:'chieu',day:316,cay:[[-20,1.15,.26],[1692,-.72,.18]],nuoc:[[175,345,212,274],[345,755,212,216],[755,845,212,274],[845,1140,212,244],[1320,1355,212,274]]},
  'lang-2':{gio:'trua',day:318,cay:[[-20,.95,.30],[1692,-.66,.22]]},
  'lang-3':{gio:'sang',day:340,cay:[[-20,.95,.17],[1692,-.5,.10]],nuoc:[[300,690,250,262],[560,640,262,318],[910,1080,268,318],[1200,1218,290,322],[1305,1372,290,322]],
   suong:[[420,232,760,58,.34,7],[1010,214,900,66,.38,-5],[1380,286,620,44,.26,6],[640,300,820,40,.24,-8]]},
  'huyen-1':{gio:'trua',day:321,cay:[[-20,.8,.20],[1692,-.8,.20]]},
  'huyen-2':{gio:'chieu',day:312,cay:[[-20,1.05,.24],[1692,-.8,.20]],nuoc:[[670,890,242,290],[1050,1165,246,290]]},
  'huyen-3':{gio:'sang',day:325,cay:[[-20,.8,.14],[1692,-.85,.16]],suong:[[250,190,760,54,.26,6],[1420,196,780,54,.28,-5]]},
  'tran-1':{gio:'trua',day:323,cay:[[-20,.85,.20],[1692,-.85,.20]],may:1},
  'tran-2':{gio:'chieu',day:310,cay:[[-20,.8,.20],[1692,-.75,.18]],nuoc:[[550,700,234,254],[780,905,222,254],[1195,1440,224,254]]},
  'tran-3':{gio:'sang',day:327,cay:[[-20,.8,.15],[1692,-.8,.15]],suong:[[620,196,980,64,.42,6],[1080,232,900,50,.40,-7],[420,248,620,40,.26,5]]},
  'quoc-tuyen-1':{gio:'trua',day:345,cay:[[-20,.75,.18],[1692,-.75,.18]],may:1},
  'quoc-tuyen-2':{gio:'sang',day:328,cay:[[-20,.7,.13],[1692,-.7,.13]],suong:[[190,176,620,52,.24,6],[1500,170,640,52,.26,-5]]},
  'quoc-tuyen-3':{gio:'chieu',day:317,cay:[[-20,.8,.21],[1692,-.8,.21]],may:1}
 };
 // Trận thử V6B xem được đúng một sân: season.html?demo=combat&san=huyen-2
 try{const q=new URLSearchParams(parent.location.search),k=q.get('san');if(q.get('demo')==='combat'&&SAN[k])BQSanThi.cua=()=>k}catch{}

 // Màu người: các mảng này là uniform dùng chung của mọi bộ lọc đấu sĩ (vfx.js), sửa tại chỗ là đủ.
 const GOC={tren:[...BQGioMau.tren],duoi:[...BQGioMau.duoi],hat:[...BQGioMau.hat],nang:[...BQGioMau.nang]};
 let dang,S,gio;
 function doiSan(){
  const k=BQSanThi.anh()?BQSanThi.key:null;if(k===dang)return;
  dang=k;S=SAN[k];gio=S&&GIO[S.gio];
  for(const n in GOC)BQGioMau[n].set((gio||GOC)[n]);
 }

 // Cảnh sống là con của tấm nền nên theo máy quay.
 let bongTex;
 const bongCay=()=>bongTex||=mkCanvas(640,300,ctx=>{
  let n=1;const R=()=>(n=n*16807%2147483647)/2147483647;
  ctx.filter='blur(5px)';ctx.fillStyle='#000';
  for(let i=0;i<150;i++){
   const x=R()*600,y=R()*250,k=1-Math.hypot(x/640,y/300);if(k<.12)continue;
   ctx.globalAlpha=.35+.5*k;ctx.beginPath();ctx.ellipse(x,y,16+R()*30,6+R()*10,R()*.7-.35,0,PI*2);ctx.fill();
  }
 });
 function canhSong(nen){
  const lop=new PIXI.Container(),bong=[],nuoc=[],troi=[],toi=gio.bong[2],mem=(x,y,w,h,a,tint)=>{
   const s=new PIXI.Sprite(TEX.soft);s.anchor.set(.5);s.position.set(x,y);s.width=w;s.height=h;s.tint=tint;s.alpha=a;lop.addChild(s);return s};
  for(const [x,sx,a] of S.cay||[]){
   const s=new PIXI.Sprite(bongCay());s.position.set(x,S.day+2);s.scale.set(sx,.92);s.tint=toi;s.alpha=a;lop.addChild(s);bong.push(s);
  }
  (S.nuoc||[]).forEach(([l,p,t,d],v)=>{for(let i=0,n=Math.max(2,Math.round((p-l)/55));i<n;i++){
   const s=new PIXI.Sprite(VTEX.cutCore),y=t+(i*.381966+.4)%1*(d-t);
   s.anchor.set(.5);s.position.set(l+(i*.618034+.21)%1*(p-l),y);s.height=5+(y-t)*.05;s.blendMode='add';s.pha=i*2.4+v*1.7;s.dai=Math.min(p-l,26+(y-t)*.6);
   lop.addChild(s);nuoc.push(s);
  }});
  for(const [x,y,w,h,a,v] of S.suong||[])troi.push(Object.assign(mem(x,y,w,h,a,0xf1f4f3),{x0:x,a0:a,v,xa:70}));
  if(S.may)for(const [x,y,w,h,v] of [[420,560,1150,300,3],[1240,740,1300,320,-2.4]])troi.push(Object.assign(mem(x,y,w,h,.17,toi),{x0:x,a0:.17,v,xa:260}));
  let t=0,cu=performance.now();const loe=S.gio==='sang'?.4:.62;
  lop.onRender=()=>{
   const nay=performance.now(),dt=Math.min(.05,(nay-cu)/1000);cu=nay;if(G.paused||!lop.visible)return;t+=dt;
   bong.forEach((s,i)=>{s.skew.x=.055*sin(t*.8+i*2)+.02*sin(t*2.1+i);s.skew.y=.012*sin(t*1.1+i)});
   for(const s of nuoc){const k=Math.max(0,sin(t*1.25+s.pha));s.alpha=loe*k*k;s.width=s.dai*(.6+.5*k)}
   troi.forEach((s,i)=>{s.x=s.x0+s.xa*sin(t*s.v*.02+i);s.alpha=s.a0*(.8+.2*sin(t*.35+i*2))});
  };
  nen.addChild(lop);return lop;
 }

 // Vùng tối tuyệt chiêu: nâu trầm thay đen, nhẹ hơn, để không giống vết bẩn trên sân sáng.
 const toiCu=toiSan;
 toiSan=function(x,y,rx,ry,dur,a,...r){if(!S)return toiCu(x,y,rx,ry,dur,a,...r);const s=toiCu(x,y,rx*1.12,ry*1.12,dur,a*.74,...r);s.tint=0x2c1b1c;return s};

 // Bóng nắng: kéo dài hoặc thu ngắn quanh đường chân, giữ nguyên phép chiếu của castShadow (dien-hoat.js).
 const phep=new PIXI.Matrix();
 function bongNang(u){
  const b=u.sunShadow,g=b?.lastProjection?.ground,it=VFXOPT.gon;if(g===undefined||b.gioG===g&&b.gio===gio&&b.it===it)return;
  const [bx,by,mau,dam]=gio.bong,n=(bx-.52)/.18,m=by/.18;
  // Mức Giảm chỉ vẽ lớp bóng giữa, đậm bù cho sáu lớp mép mờ.
  if(b.gio!==gio||b.it!==it)b.children.forEach((q,i)=>{q.goc??=q.alpha;q.tint=mau;q.visible=!it||!i;q.alpha=(it?.3:q.goc)*dam});
  b.gio=gio;b.it=it;b.gioG=g;b.setFromMatrix(phep.set(1,0,n,m,-n*g,g*(1-m)));
 }
 const veCu=drawAll;
 drawAll=function(dt){
  veCu(dt);doiSan();if(!S)return;
  const nen=world.children[0];
  if(nen?.texture?.source.resource===BQSanThi.anh()){
   if(!nen.canhSong&&VFXOPT.canh)nen.canhSong=canhSong(nen);
   if(nen.canhSong)nen.canhSong.visible=VFXOPT.canh;
  }
  for(const u of G.units)bongNang(u);
 };
 window.BQSanGio={SAN,get gio(){return S?.gio}};
})();
