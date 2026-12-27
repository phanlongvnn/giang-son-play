/* Per-frame bone weights for the existing AutoSprite attack. Atlas local units.
   Feet, knees and pelvis have zero rotation. Shoulder keyframes drive the hands;
   the head has a separate neck joint. Angles are in screen coordinates. */
window.GD=(()=>{
const frames=[5,6,7,8,9,10,11,12,14,17,19,20,21,22,23,24,25];
const shoulderX=[132,122,121,122,122,134,143,152,149,150,148,141,133,123,120,125,132];
const shoulderY=[151,157,155,151,149,149,145,141,143,142,142,145,146,152,155,152,151];
const extent=[0,.04,.09,.16,.32,.72,.96,1,1,1,.98,.83,.6,.29,.11,.04,0];
const clamp=t=>Math.max(0,Math.min(t,1)),ease=t=>clamp(t)**2*(3-2*clamp(t));
function position(x,y,j,angle){
 const a=angle*Math.PI/180*extent[j],cx=shoulderX[j],cy=shoulderY[j];
 const dx=x-cx,dy=y-cy;
 const arms=Math.max(ease((cy+72-y)/53),ease((dx-43)/48)*ease((235-y)/60));
 const neck=ease((cy-y-3)/14)*ease((48-Math.abs(dx-16))/20);
 const rot=a*arms*(1-.46*neck),cs=Math.cos(rot),sn=Math.sin(rot);
 const lift=Math.sin(a)*15*arms;
 return [cx+cs*dx-sn*dy,cy+sn*dx+cs*dy+lift]
}
// Each output is a posed mesh, drawn with a fixed camera and transparent surround.
function rig(sheet,atlas,custom){
 const cv=document.createElement('canvas');cv.width=544;cv.height=480;
 const gl=cv.getContext('webgl2',{alpha:true,preserveDrawingBuffer:true,antialias:false});
 if(!gl)throw Error('Cần WebGL 2 để xem diễn hoạt');
 const pg=gl.createProgram();
 function shader(type,src){
 const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\n'+src);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
 gl.attachShader(pg,sh)
 }
 shader(gl.VERTEX_SHADER,'layout(location=0) in vec4 data;out vec2 uv;void main(){gl_Position=vec4(data.x/272.-1.,1.-data.y/240.,0.,1.);uv=data.zw;}');
 shader(gl.FRAGMENT_SHADER,'precision highp float;in vec2 uv;uniform sampler2D src;out vec4 color;void main(){color=texture(src,uv);if(color.a<0.003)discard;}');
 gl.linkProgram(pg);gl.useProgram(pg);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
 const nx=83,ny=64,idx=[],vertices=new Float32Array((nx+1)*(ny+1)*4);
 for(let y=ny-1;y>=0;y--)for(let x=0;x<nx;x++){const a=y*(nx+1)+x,b=a+nx+1;idx.push(a,a+1,b,b,a+1,b+1)}
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
 const cache=new Map();
 return function pose(j,angle){
   const key=j+':'+angle;if(cache.has(key))return cache.get(key);
   const f=atlas.frames[custom?j:frames[j]];let q=0;
   for(let i=0;i<=ny;i++)for(let k=0;k<=nx;k++){
     const x=k*f.w/nx,y=i*f.h/ny,[px,py]=(custom||position)(x,y,j,angle);
     vertices[q++]=px+20;vertices[q++]=py+60;vertices[q++]=(f.x+x)/sheet.width;vertices[q++]=(f.y+y)/sheet.height;
   }
   gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
   const out=document.createElement('canvas');out.width=cv.width;out.height=cv.height;out.getContext('2d').drawImage(cv,0,0);
   cache.set(key,out);return out;
 };
}
return {frames,position,rig}
})();


/* Directional normal attacks, in the H sandbox only. Aim is sampled before
   contact and held through recovery. No game coordinates, clocks or damage change. */
(()=>{
const angles=[-24,-17,-10,11,17,23,29];
const frames=new Map(),motions=new WeakMap(),report=window.GDtest={ready:false,enabled:true,events:[],count:0};
function prepare(){
 const A=SPR.giaodai.attack;
 const sheet=A.tex[0].source.resource;
  const atlas={frames:[]};
 A.tex.forEach((t,j)=>{
   const {x,y,width:w,height:h}=t.frame;
   if(!Number.isFinite(x+y+w+h)||w!==494||h!==384)throw Error('Khung Giáo Dài không khớp');
   atlas.frames[GD.frames[j]]={x,y,w,h};
 });
 const check=document.createElement('canvas');check.width=check.height=64;
 const ctx=check.getContext('2d',{willReadFrequently:true});
 report.checked=0;report.rejected=[];
 const pose=GD.rig(sheet,atlas);
 for(const angle of angles){
      const textures=A.tex.map((tex,j)=>{
     const c=pose(j,angle);
     ctx.clearRect(0,0,64,64);ctx.drawImage(c,0,0,64,64);
     const data=ctx.getImageData(0,0,64,64).data;
     let visible=0;
     for(let i=3;i<data.length;i+=4)if(data[i]>80)visible++;
     report.checked++;
     if(visible<90){report.rejected.push({angle,j,visible});return null}
     return PIXI.Texture.from(c);
   });
   if(textures.some(t=>!t)){for(const t of textures)t?.destroy(true);continue}
   frames.set(angle,textures);
 }
 report.ready=true;
}
const timer=setInterval(()=>{
 if(!SPR.giaodai?.attack?.tex?.length)return;
 clearInterval(timer);try{prepare()}catch(e){report.error=e.message;report.ready=true;report.enabled=false;console.warn(e)}
},30);
const base=sprFrame;
sprFrame=function(u,dt){
 base(u,dt);
 if(!report.ready||u.key!=='giaodai'||u.an!=='attack'||u.actAnim||!u.tgt||u.ghost)return;
 const A=u.S.attack;
 const j=A.tex.indexOf(u.spr.texture);
 if(j<0)return;
 const t=u.tgt;
 let m=motions.get(u);
 if(!m||m.target!==t||j<m.j){
   m={target:t,j,angle:0,recorded:false};motions.set(u,m)
 }
 m.j=j;
 if(!m.recorded){
   const dy=t.y-t.jump-u.y+u.jump,dx=Math.abs(t.x-u.x);
   const delta=dy/(scaleAt(u.y)*u.sk*.86);
   const degrees=Math.atan2(delta,Math.max(155,Math.min(292,dx/(scaleAt(u.y)*u.sk*.86)-46)))*180/Math.PI;
   m.angle=!frames.size||Math.abs(dy)<32?0:angles.reduce((a,b)=>Math.abs(b-degrees)<Math.abs(a-degrees)?b:a);
   if(u.st==='strike'){
     m.recorded=true;
     report.events.push({at:G.t,dy,dx,direction:u.face,angle:m.angle,target:t.key,frame:j});
   }
 }
 if(!report.enabled||!m.angle||!frames.has(m.angle))return;
 const textures=frames.get(m.angle);
 for(const q of [u.spr,u.sfl,u.sp2]){
   const i=A.tex.indexOf(q.texture);if(i<0)continue;
   const px=q.anchor.x*494,py=q.anchor.y*384;
   q.texture=textures[i];q.anchor.set((px+20)/544,(py+60)/480);
 }
 report.count++;
};

})();
{
 const memory=new WeakMap();
 const lanes={
  bar:{cols:[0,-16,16,-32,32,-48,48],rows:[0,-20,-40,-60,16,-80]},
  skill:{cols:[0,-24,24,-48,48],rows:[0,-38,-76]},
  compact:{cols:[0,-24,24,-48,48],rows:[0,-34,-68,-102]},
  float:{cols:[0,-40,40,-84,84,-130,130],rows:[0,-34,-68,34,-102,68,-136]}
 };
 // Bar, skill and number rectangles share a world-space layout pass.
 BQMotion.arrange=(live,set)=>{
  const occupied=[],bodies=[],bars=new Map();
  const top=world.pivot.y+(100-H/2)/world.scale.y;
  const left=world.pivot.x-(W/2-18)/world.scale.x,right=2*world.pivot.x-left;
  for(const u of live)if(u.c.visible&&!u.ghost){
   const s=scaleAt(u.y),x=u.c.x,y=u.c.y;
   bodies.push({u,x,y:y-170*s,w:72*s,h:163*s});
   bodies.push({u,x,y:y-323*s,w:46*s,h:45*s,face:true});
  }
  function place(o,owner,x,y,w,h,kind){
   const last=memory.get(o),bar=kind==='bar',skill=kind==='skill'||kind==='compact';
   const {cols,rows}=lanes[kind]||lanes.float;
   const bounded=bar||skill;
   const fits=(X,Y)=>!occupied.some(a=>Math.abs(X-a.x)<a.w+w+3&&Math.abs(Y-a.y)<a.h+h+2);
   let best=Infinity,box;
   function consider(dx,dy){
    const X=cl(x+dx,left+w,right-w),Y=Math.max(top+h,y+dy);
    let cost=Math.abs(X-x)*1.12+Math.abs(Y-y);
    if(last)cost+=(bounded ? .82 : .55)*(Math.abs(X-x-last.dx)+Math.abs(Y-y-last.dy));
    if(cost>=best)return;
    if(!fits(X,Y)){
     if(!bar)return;
     cost+=5000;
    }
    for(const b of bodies){
     if(b.u===owner&&bar)continue;
     if(Math.abs(X-b.x)<b.w+w&&Math.abs(Y-b.y)<b.h+h)cost+=b.face?900:skill?650:165;
    }
    if(cost<best){best=cost;box={x:X,y:Y,w,h}}
   }
   if(last)consider(last.dx,last.dy);
   outer:for(const dy of rows)for(const dx of cols){
    consider(dx,dy);
    if(!best)break outer;
   }
   if(!box)return null;
   // Smooth the layout offset only. Dashes still track the fighter exactly.
   if(last&&bounded){
    const X=x+last.dx,Y=y+last.dy;
    const step=Math.min(1,9/Math.max(1,Math.hypot(box.x-X,box.y-Y)));
    const nx=cl(X+(box.x-X)*step,left+w,right-w),ny=Math.max(top+h,Y+(box.y-Y)*step);
    if(fits(nx,ny)){box.x=nx;box.y=ny}
   }
   memory.set(o,{dx:box.x-x,dy:box.y-y});
   occupied.push(box);return box;
  }
  // Người dưới 25% máu xếp trước, nên thanh của họ luôn được chỗ sát đầu mình; thanh khác phải dạt ra.
  const canMau=u=>{const k=u.hp/u.max;return k<.25?k:1};
  for(const u of [...live].sort((a,b)=>canMau(a)-canMau(b))){
   const b=u.bar;
   if(!b.visible||u.ghost)continue;
   const r=b.getLocalBounds(),x=b.x+(r.x+r.width/2)*b.scale.x,y=b.y+(r.y+r.height/2)*b.scale.y;
   const a=place(b,u,x,y,Math.max(46,r.width*.41),Math.max(9,r.height*.42),'bar');
   set(b,'x',b.x+a.x-x);set(b,'y',b.y+a.y-y);bars.set(u,a);
  }
  // Mỗi người một chữ một lúc: đang hiện tên chiêu thì chữ trạng thái nhường.
  const dangHo=new Set;for(const o of L.txt.children)if(o.visible&&o.castOwner&&o.alpha>.2)dangHo.add(o.castOwner);
  for(const o of L.txt.children)if(o.nguoi&&o.visible&&dangHo.has(o.nguoi))set(o,'visible',false);
  for(const o of L.txt.children){
   if(!o.visible||!o.castOwner)continue;
   const u=o.castOwner,b=bars.get(u),ux=u.x+BQMotion.lech(u);
   if(!b){set(o,'visible',false);continue}
   const k=Math.min(1,204/o.castWidth);
   set(o.scale,'x',k);set(o.scale,'y',k);
   const y=b.y-b.h-31-o.rise;
   let a=place(o,u,ux,y,o.castWidth*k/2+3,21,'skill');
   if(!a){
    set(o.scale,'x',k*.85);set(o.scale,'y',k*.85);
    a=place(o,u,ux,y,o.castWidth*k*.425+3,17,'compact');
   }
   if(!a){set(o,'visible',false);continue}
   set(o,'x',a.x);set(o,'y',a.y);
  }
  // Existing status labels (slow, mark, stun) also reserve space.
  for(const o of L.txt.children){
   if(!o.visible||!o.text||o.numberOwner||o.alpha<.08)continue;
   const a=place(o,null,o.x+(o.nguoi?BQMotion.lech(o.nguoi):0),o.y,o.width/2,o.height/2,'status');
   if(!a){set(o,'visible',false);continue}
   set(o,'x',a.x);set(o,'y',a.y);
  }
  for(const o of L.txt.children){
   if(!o.visible||!o.text)continue;
   const target=o.numberOwner,heal=/^\+\d/.test(o.text);
   if(!target&&!heal)continue;
   set(o,'tint',heal?0xbaffde:Number(o.text)/target.max>=.12?0xffd471:0xffffff);
   const sign=(target?.side?1:-1)*(heal?-1:1);
   const a=place(o,target,o.x+(target?BQMotion.lech(target):0)+sign*54,o.y,Math.max(22,o.width/2),Math.max(13,o.height/2), 'number');
   if(!a){set(o,'visible',false);continue}
   set(o,'x',a.x);set(o,'y',a.y);
  }
 };
}
// 100×12 px trên khung 1920 ở sân 5v5 (đo trên màn, tính cả viền tối 2 px). Dưới 25% máu có thêm nẹp ngà và mũi chỉ; còn sống thì luôn chừa một vệt máu.
const MAU_W=138.5,MAU_H=11.6,MAU_V=2.7;
BQMotion.drawBar=(u,x,y,w)=>{
 x+=w/2-MAU_W/2;y-=7;w=MAU_W;
 const g=u.bar.clear(),k=cl(u.hp/u.max),hp=u.hp>0?Math.max(6,k*w):0,tail=cl(u.hpShow/u.max)*w,V=MAU_V;
 if(k<.25){
  // mũi ngà chỉ xuống đầu chủ, để không lẫn với người đứng sau
  const m=x+w/2,d=y+MAU_H+V;g.poly([m-17,d,m+17,d,m,d+22]).fill(0x17100b).poly([m-11,d,m+11,d,m,d+16]).fill(0xfff1cf);
  g.rect(x-V-2.7,y-V-2.7,w+2*V+5.4,MAU_H+2*V+5.4).fill(0xfff1cf);
 }
 g.rect(x-V,y-V,w+2*V,MAU_H+2*V).fill(0x17100b);
 if(tail>hp)g.rect(x+hp,y,tail-hp,MAU_H).fill(0xf6dfae);
 if(hp>0){
   g.rect(x,y,hp,MAU_H).fill(u.side?0xdc382e:C.ta);
   g.rect(x,y,hp,3.6).fill(u.side?0xff7960:0x62dec3);
 }
 if(u.shield>0)g.rect(x,y+MAU_H-4,w*cl(u.shield/u.max),4).fill(0xffde83);
};
// Giãn hình người cùng phe đang chồng nhau: cách ít nhất nửa thân theo chiều ngang. Chỉ cộng vào hình lúc vẽ rồi trả lại; u.x, u.y và luật không biết.
{
 const NUA_THAN=68,CAO=205,KIN=140,TRAN=90,lech=new WeakMap(),phia=new WeakMap();let luc=0;
 BQMotion.lech=u=>lech.get(u)||0;
 BQMotion.gian=(live,set)=>{
  const dt=cl(G.vt-luc,0,.1);luc=G.vt;
  const ds=live.filter(u=>!u.ghost&&u.c.visible&&u.c.alpha>.05).map((u,i)=>({u,i,x0:u.c.x,x:u.c.x,y:u.y,
   // Người đang bay, bị ôm, tách sân hay tung tuyệt chiêu giữ đúng chỗ để khớp với hiệu ứng; người kia nhường.
   co:!!(u.jump||u.air||u.lao||u.apart||u.khoa||u.st==='ult'||u.dm?.vat||u.dm?.bay||u.dm?.sink)}));
  for(let v=0;v<6;v++)for(let i=0;i<ds.length;i++)for(let j=i+1;j<ds.length;j++){
   const a=ds[i],b=ds[j];if(a.u.side!==b.u.side||a.co&&b.co)continue;
   const can=NUA_THAN*(1-sm(KIN,CAO,Math.abs(a.y-b.y)));if(can<=0)continue;
   const d0=b.x0-a.x0;let nho=phia.get(a.u);if(!nho)phia.set(a.u,nho=new Map());
   // Giữ bên đã chọn khi hai người gần thẳng hàng, để hình không đảo qua lại.
   let ben=nho.get(b.u);if(!ben||Math.abs(d0)>24)nho.set(b.u,ben=d0?Math.sign(d0):((a.u.combatId??a.i)<(b.u.combatId??b.i)?-1:1));
   const thieu=can-(b.x-a.x)*ben;if(thieu<=0)continue;
   const pa=a.co?0:b.co?1:.5;a.x-=ben*thieu*pa;b.x+=ben*thieu*(1-pa);
  }
  const k=1-Math.exp(-9*dt);
  for(const q of ds){const cu=lech.get(q.u)||0,moi=lerp(cu,cl(q.x-q.x0,-TRAN,TRAN),k);lech.set(q.u,Math.abs(moi)<.05?0:moi)}
  for(const {u} of ds){const dx=lech.get(u);if(!dx)continue;
   for(const o of [u.c,u.rg,u.sh,u.mark,u.bar,u.stg,u.ov,u.stunC,u.st3,u.bqLop,...Object.values(u.vbFx||{})])if(o&&!o.destroyed)set(o,'x',o.x+dx);
  }
 };
}


if(BQMotion.v==='P'){
 const state=BQMotion.autoMonk={ready:false,checked:0,frames:[],count:0};
 const {atlas,png,keys,pivot,rel}=BQMotion.monkData;
 const img=new Image();
 img.onload=()=>{
   try{
     const source=PIXI.Texture.from(mongCon4(img,atlas.frames,4)).source;
     const c=document.createElement('canvas');c.width=c.height=48;
     const ctx=c.getContext('2d',{willReadFrequently:true});
     for(const [id,{x,y,w,h}] of Object.entries(atlas.frames)){
       ctx.clearRect(0,0,48,48);
       ctx.drawImage(img,x,y,w,h,0,0,48,48);
       const pixels=ctx.getImageData(0,0,48,48).data;
       let sum=0;
       for(let k=3;k<pixels.length;k+=4)sum+=pixels[k]/255;
       if(!Number.isFinite(x+y+w+h)||sum<32||sum>2100)throw Error('Ảnh lỗi ở khung '+id);
       state.frames[id]=new PIXI.Texture({source,frame:new PIXI.Rectangle(x,y,w,h),label:'autosp-'+id});
       state.checked++;
     }
     state.ready=true;
   }catch(e){state.error=e.message;console.error(e)}
 };
 img.onerror=()=>{state.error='Không nạp được hình Tăng Nhân'};
 img.src='data:image/png;base64,'+png;
 BQMotion.down={keys,point:(u,t)=>({x:t.x-u.face*34,y:chest(t).y-30*scaleAt(t.y)}),paint(){}};
 BQMotion.autoPose={pivot,rel};
}
if(BQMotion.v==='P'){
 BQMotion.autoMonk.played=0;
 BQMotion.loadMonkSound=async ctx=>{
   try{
     const bytes=Uint8Array.from(atob(BQMotion.monkData.sound),c=>c.charCodeAt(0));
     BQMotion.autoMonk.sound=await ctx.decodeAudioData(bytes.buffer);BQAmThanh.mixer.measure('monkPro',BQMotion.autoMonk.sound);
   }catch(e){BQMotion.autoMonk.soundError=e.message}
 };
}

// One grounded sweep, built from the original project's unused transitions
// and turning poses. The skill clips, attack timer and contact callback stay intact.
if(BQMotion.v==='N'||BQMotion.v==='O'||BQMotion.v==='P'){
 const down=BQMotion.down;
 const poses=new WeakMap(),hits=new WeakMap(),hidden=new WeakSet(),sheets=new WeakMap();
 const normal=u=>u?.key==='tangnhan'&&u.S?.nativeKey==='tangnhan'&&!u.actAnim&&!u.ghost&&['wind','strike','recover'].includes(u.st);
 function drawings(A){
   const src=A.tex[0].source;
   if(!sheets.has(src)){
     if(src.width!==2304||src.height<1920)return;
     const frames=[];
     for(let j=4;j<=24;j++)frames[j]=new PIXI.Texture({source:src,frame:new PIXI.Rectangle(j%6*384,Math.floor(j/6)*384,384,384),label:(down?'down-':'sweep-')+j});
     sheets.set(src,frames);
   }
   return sheets.get(src);
 }
 const base=sprFrame;
 sprFrame=function(u,dt){
   base(u,dt);
   if(!normal(u)||u.an!=='attack'||u.holdFrame)return;
   const A=BQMotion.autoPose??(down?u.S.active:u.S.ult),F=BQMotion.autoPose?(BQMotion.autoMonk.ready?BQMotion.autoMonk.frames:null):drawings(A);if(!F)return;
   const T=atkLen(u.S,u),h=hitOf(u.S,u);
   const phase=u.st==='wind'?u.t/(T*h):1+(u.t/T+(u.st==='recover'?.1:0))/(1-h);
   const keys=down?down.keys:[[0,4],[.22,6],[.48,8],[.71,9],[.84,10],[.93,11],[1,12],[1.065,12],[1.13,14],[1.19,15],[1.29,17],[1.4,18],[1.58,20],[1.79,22],[2,24]];
   let i=1;while(i<keys.length-1&&phase>keys[i][0])i++;
   const [a,f]=keys[i-1],[b,l]=keys[i],j=Math.round(lerp(f,l,cl((phase-a)/(b-a))));
   for(const o of [u.spr,u.sfl,u.sp2]){
     o.texture=F[j];o.anchor.set(A.pivot.x,A.pivot.y);o.scale.set(u.sk*A.rel);
   }
   if(BQMotion.autoPose)BQMotion.autoMonk.count++;u.sp2.alpha=0;
   poses.set(u,{phase,j,at:G.vt});
 };
 const point=down?down.point:(u,t)=>({x:t.x-u.face*35,y:chest(t).y-32*scaleAt(t.y)});
 BQMotion.sweepPoint=(u,t,p)=>normal(u)&&poses.has(u)?point(u,t):p;
 const arc=SK.tangnhan.hinh.con;
 SK.tangnhan.hinh.con=function(u,t,p){
   const n=L.fx.children.length;
   arc(u,t,p);
   if(normal(u)&&poses.has(u))for(const q of L.fx.children.slice(n))hidden.add(q);
 };
 const baseNum=num;
 num=function(x,y,v,...rest){
   const e=window.NUMC;
   if(normal(e?.src)&&e.src.st==='strike'&&!e.ult&&e.t&&typeof v==='number'&&v>0){
     const u=e.src,t=e.t;
     hits.set(u,{time:G.vt,...point(u,t),t,dir:u.face});
   }
   return baseNum(x,y,v,...rest);
 };
 let g=new PIXI.Graphics();
 const before=BQMotion.arrange;
 BQMotion.arrange=(live,set)=>{
   before(live,set);
   if(g.destroyed)g=new PIXI.Graphics();
   if(g.parent!==L.fx)L.fx.addChild(g);
   g.clear();
   for(const o of L.fx.children)if(hidden.has(o))set(o,'visible',false);
   for(const u of live){
     if(u.key!=='tangnhan')continue;
     const a=poses.get(u),hit=hits.get(u);
     if(normal(u)&&a?.at===G.vt&&!u.air&&!u.jump&&!u.apart){
     if(down)down.paint(u,a,g,set);else{
       const q=a.phase,dir=u.face;
       const load=sm(0,.68,q)*(1-sm(.74,1,q)),release=sm(.8,1,q)*(1-sm(1.07,1.42,q));
       set(u.c,'rotation',u.c.rotation+dir*(release*.073-load*.052));
       set(u.c.scale,'y',u.c.scale.y*(1-load*.056));
       if(q>.77&&q<1.34){
         const P=hit&&G.vt-hit.time<.24?hit:null;
         const X=P?.x??(u.tgt?u.tgt.x-dir*35:u.x+dir*210);
         const Y=P?.y??(u.tgt?point(u,u.tgt).y:chest(u).y);
         const r=cl((X-u.x)*dir,120,300);
         const head=cl((q-.77)/.23)*.60+sm(1,1.22,q)*.40,tail=sm(.94,1.34,q);
         const opacity=sm(.77,.89,q)*(1-sm(1.12,1.34,q));
         // Tapered crescent with a dark underside and a single bright edge.
         for(const [w,dy,col,alpha] of [[15,5,0x773009,.62],[11,0,0xf99019,.92],[5,-3,0xffdd63,1],[2,-6,0xfffae3,1]]){
           const pts=[],back=[];
           for(let j=0;j<=26;j++){
             const f=j/26,s=lerp(tail,head,f),angle=(s-.60)*3.35;
             const x=u.x+dir*r*Math.cos(angle),y=lerp(u.y-213*scaleAt(u.y),Y,Math.max(0,Math.cos(angle)))+Math.sin(angle)*58+dy;
             const z=w*Math.sin(Math.PI*f)**.68;
             pts.push(x,y-z);back.unshift(x,y+z);
           }
           g.poly(pts.concat(back)).fill({color:col,alpha:opacity*alpha});
         }
       }
     }
     }
     if(!hit)continue;
     const p=(G.vt-hit.time)/.21;if(p<0||p>=1)continue;
     const {x,y,t,dir}=hit,k=(1-p)**2;
     if(!t.air&&!t.ghost&&!t.jump&&!t.apart&&t.st!=='dead'&&t.st!=='ult')
       set(t.c,'rotation',t.c.rotation+dir*.04*(1-sm(.18,.93,p)));
     for(const angle of [-1.1,-.46,.12,.64]){
       const dx=dir*Math.cos(angle),dy=Math.sin(angle),d=9+p*60,len=66*(1-p);
       const X=x+dx*d,Y=y+dy*d;
       g.poly([X-6*dy,Y+6*dx,X+len*dx,Y+len*dy,X+6*dy,Y-6*dx]).fill({color:0xffb227,alpha:k});
     }
     g.circle(x,y,22*k).fill({color:0xff9e15,alpha:.62*k});
     g.circle(x,y,11*k).fill({color:0xfffbe5,alpha:k});
   }
 };
}

if(BQMotion.v==='P' && BQMotion.spinData){
 const D=BQMotion.spinData,S=BQMotion.spin={frames:[],played:0,ready:false};
 const image=new Image();
 image.onload=()=>{
  try{
   const source=PIXI.Texture.from(image).source;
   for(let i=0;i<64;i++){
    const {x,y,w,h}=D.atlas.frames[i];
    if(!(w>0&&h>0&&x>=0&&y>=0&&x+w<=image.width&&y+h<=image.height))throw Error('Sai atlas '+i);
    S.frames.push(new PIXI.Texture({source,frame:new PIXI.Rectangle(x,y,w,h),label:'conloc-'+i}));
   }
   S.ready=true;
  }catch(e){S.error=e.message}
 };
 image.onerror=()=>S.error='Lỗi ảnh Côn Lốc';
 image.src='data:image/png;base64,'+D.png;
 const before=BQMotion.loadMonkSound;
 BQMotion.loadMonkSound=async ctx=>{
  before(ctx);
  try{S.sound=await ctx.decodeAudioData(Uint8Array.from(atob(D.sound),v=>v.charCodeAt(0)).buffer);BQAmThanh.mixer.measure('conLocPro',S.sound)}
  catch(e){S.audioError=e.message}
 };
 BQAmThanh.AM.conLocPro={cach:0,g:.75,f:(B,opt)=>{
   const ctx=BQAmThanh.ctx,src=ctx.createBufferSource();
   B.src=src;src.buffer=S.sound;src.connect(B.out);
   const speed=B.modern?1:Math.max(.25,G.speed||1);
   src.playbackRate.value=speed;src.start(B.t0);B.end=B.t0+src.buffer.duration/speed;
   S.played++;
   const who=opt.unit,end=who.clEnd;
   let done=false;src.onended=()=>done=true;
   function check(){
    if(done)return;
    if(G.over||G.skip||who.st==='dead'||who.clEnd!==end||G.t>=end||!G.units.includes(who)){src.stop();return}
    src.playbackRate.value=G.paused?0:B.modern?1:Math.max(.25,G.speed||1);
    requestAnimationFrame(check);
   }
   requestAnimationFrame(check);
 }};
 const original=sprFrame;
 sprFrame=function(u,dt){
   original(u,dt);
   if(u.key!=='tangnhan'||u.st==='dead'||u.ghost||!S.ready||u.holdFrame||u.dm?.vat||u.dm?.sink||u.dm?.bay)return;
   if(u.an==='attack'||u.an==='active'){
    const T=atkLen(u.S,u),h=hitOf(u.S,u),A=u.S.active;
    if(A?.tex?.length>=18){
     const q=u.st==='wind'?u.t/(T*h):1+cl((u.t/T+(u.st==='recover'?.1:0))/(1-h));
     // Từ thế chống gậy về thế ngang và ngược lại, ngoài khoảng tiếp xúc.
     if(q<.29||q>1.85){
      const j=q<.29?Math.round(4*sm(.08,.29,q)):Math.round(14+3*sm(1.85,1.98,q));
      for(const o of [u.spr,u.sfl,u.sp2]){o.texture=A.tex[j];o.anchor.set(A.pivot.x,A.pivot.y);o.scale.set(u.sk*A.rel)}
      u.sp2.alpha=u.sp3.alpha=0
     }
    }
    return
   }
   if(u.st!=='ult'&&!(u.clEnd>G.t)&&!(u.thKC>G.t))return;
   let i;
   // Tuyệt Học (tuyet-hoc.js) không đặt clEnd vì clEnd còn mang luật Côn Lốc; hình đọc mốc riêng thMua, thVung.
   const mua=G.t-u.thMua;
   if(u.thKC>G.t){
    // Kim Cang: mở bằng một vòng múa côn, sau đó quật côn mỗi lần phản đòn, còn lại đứng thủ.
    if(u.st!=='idle'||u.stun>0)return;
    const q=G.t-u.thVung,M=BQMotion.autoMonk,P=BQMotion.autoPose;
    if(mua<1.6)i=7+Math.min(45,Math.floor(mua/1.6*46));
    else if(q<.55&&M?.ready&&P){
     const j=Math.round(q<.08?lerp(33,37,q/.08):q<.2?lerp(37,42,(q-.08)/.12):lerp(42,63,(q-.2)/.35)),k=u.sk*P.rel;
     for(const o of [u.spr,u.sfl,u.sp2]){o.texture=M.frames[j];o.anchor.set(P.pivot.x,P.pivot.y);o.scale.set(k*u.thHuong*u.face,k)}
     u.sp2.alpha=0;return
    }else return
   }
   // Cuồng Phong: 66 bước trong 3,5 giây, khung 16–35 là một vòng xoay nên đi hai lượt.
   else if(u.st==='ult'&&u.thU==='A'&&mua<3.5){const n=Math.min(65,Math.floor(mua/3.5*66));i=n<29?7+n:n-13}
   else if(u.clEnd>G.t)i=7+Math.min(45,Math.floor(cl(1-(u.clEnd-G.t)/2.5)*46));
   else if(u.clEnd>0&&G.t-u.clEnd>=0&&G.t-u.clEnd<.26)i=53+Math.round(10*sm(0,.25,G.t-u.clEnd));
   else if(u.t>=.18&&u.t<.5)i=Math.round(6*sm(.18,.5,u.t));
   else return;
   for(const o of [u.spr,u.sfl,u.sp2]){
     o.texture=S.frames[i];o.anchor.set(D.x[i],D.y[i]);o.scale.set(u.sk*D.rel);
   }
   u.sp2.alpha=0;
 };
}


if(BQMotion.v==='P'&&BQMotion.hatData){
 const D=BQMotion.hatData,H=BQMotion.hat={played:0,seen:[0,0],frames:[]};
 const img=new Image();
 img.onload=()=>{
  try{
   const source=PIXI.Texture.from(mongCon4(img,D.atlas.frames,0)).source;
   for(const {x,y,w,h} of Object.values(D.atlas.frames)){
    if(!(w>0&&h>0&&x>=0&&y>=0&&x+w<=img.width&&y+h<=img.height))throw Error('Sai atlas Côn Hất');
    H.frames.push(new PIXI.Texture({source,frame:new PIXI.Rectangle(x,y,w,h),label:'hat-'+H.frames.length}));
   }
   H.ready=H.frames.length>D.keys.at(-1)[1];
  }catch(e){H.error=e.message}
 };
 img.src='data:image/png;base64,'+D.png;
 const load=BQMotion.loadMonkSound;
 BQMotion.loadMonkSound=async ctx=>{
  load(ctx);
  try{H.sound=await ctx.decodeAudioData(Uint8Array.from(atob(D.sound),v=>v.charCodeAt(0)).buffer);BQAmThanh.mixer.measure('hatTurbo',H.sound)}
  catch(e){H.error=e.message}
 };
 BQAmThanh.AM.hatTurbo={cach:.03,g:.78,f:B=>{
   const src=BQAmThanh.ctx.createBufferSource();B.src=src;src.buffer=H.sound;
   src.connect(B.out);src.start(B.t0);B.end=B.t0+src.buffer.duration;H.played++;
 }};
 H.paint=(u,p)=>{
  if(!H.ready||u.holdFrame||u.ghost||!u.actAnim||u.key!=='tangnhan'||!Number.isFinite(p))return;
  const hit=hitOf(u.S,u),phase=p<hit?p/hit:1+(p-hit)/(1-hit);
  let i=1;while(i<D.keys.length-1&&phase>D.keys[i][0])i++;
  const [a,f]=D.keys[i-1],[b,l]=D.keys[i];
  // Hạ gậy qua thế ngang trước khi chuyển sang đoạn khép tay.
  const j=phase>1.5?Math.round(lerp(26,36,cl((phase-1.5)/.35))):Math.round(lerp(f,l,cl((phase-a)/(b-a))));
  for(const o of [u.spr,u.sfl,u.sp2]){
    o.texture=H.frames[j];o.anchor.set(D.x,D.y);o.scale.set(u.sk*D.rel);
  }
  u.sp2.alpha=0;H.seen[u.side]++;
 };
}

if(BQMotion.oarData){
 const states=BQMotion.oars={};
 for(const [name,D] of Object.entries(BQMotion.oarData)){
  const s=states[name]={frames:[],seen:[0,0],played:0};
  const img=new Image();
  img.onload=()=>{
   try{
    const source=PIXI.Texture.from(img).source;
    for(const {x,y,w,h} of Object.values(D.atlas.frames)){
     if(!(x>=0&&y>=0&&w>0&&h>0&&x+w<=img.width&&y+h<=img.height))throw Error('Sai atlas '+name);
     s.frames.push(new PIXI.Texture({source,frame:new PIXI.Rectangle(x,y,w,h),label:'oar-'+name+'-'+s.frames.length}));
    }
    s.ready=s.frames.length>D.keys.at(-1)[1];
   }catch(e){s.error=e.message}
  };
  img.src='data:image/png;base64,'+D.png;
  BQAmThanh.AM['oar'+name]={cach:.03,g:D.volume,f:B=>{
    const src=BQAmThanh.ctx.createBufferSource();B.src=src;src.buffer=s.sound;
    src.connect(B.out);src.start(B.t0);B.end=B.t0+src.buffer.duration;s.played++;
  }};
 }
 const before=BQMotion.loadMonkSound;
 BQMotion.loadMonkSound=async ctx=>{
  before(ctx);
  for(const [name,D] of Object.entries(BQMotion.oarData)){
   try{states[name].sound=await ctx.decodeAudioData(Uint8Array.from(atob(D.sound),v=>v.charCodeAt(0)).buffer);BQAmThanh.mixer.measure('oar'+name,states[name].sound)}
   catch(e){states[name].error=e.message}
  }
 };
 BQMotion.oarPaint=(u,name,p)=>{
  const s=states[name];
  if(!s?.ready||u.holdFrame||u.ghost||!Number.isFinite(p))return;
  const D=BQMotion.oarData[name],h=hitOf(u.S,u),q=p<h?p/h:1+(p-h)/(1-h);
  let i=1;while(i<D.keys.length-1&&q>D.keys[i][0])i++;
  const [a,f]=D.keys[i-1],[b,l]=D.keys[i],j=Math.round(lerp(f,l,cl((q-a)/(b-a))));
  for(const o of [u.spr,u.sfl,u.sp2]){
    o.texture=s.frames[j];o.anchor.set(D.x,D.y);o.scale.set(u.sk*D.rel);
  }
  u.sp2.alpha=0;s.seen[u.side]++;
 };
 BQMotion.oarSound=u=>{
  if(u.key!=='phuthuyen')return;
  const k=u.actPending?'active':'attack';
  if(states[k].ready&&states[k].sound)return 'oar'+k;
 };
}

if(BQMotion.vfx6){
 const wave=BQMotion.oars.turbo;
 BQMotion.wavePose=(u,action)=>{
  if(!wave?.ready)return false;
  const {body,start,launch,release}=action;
  const time=G.t;
  const j=release!==null?18+Math.round(14*cl((time-release)/.64)):
    launch!==null?13+Math.round(4*cl((time-launch)/(.2*action.rate))):
    2+Math.round(11*cl((time-start)/(.5*action.rate)));
  body.texture=wave.frames[j];
  body.anchor.set(.322,.878);body.scale.set(u.sk*.95);
  body.rotation=0;body.x=0;body.tint=u.spr.tint;
  for(const node of [u.spr,u.sp2,u.sp3,u.sfl])node.renderable=false;
  wave.seen[u.side]++;wave.frame=j;
  return true;
 };
 BQMotion.waveImpact=u=>{
  if(wave.ready&&wave.sound)BQAmThanh.phat('oarturbo',{unit:u,uuTien:1,pan:cl(u.x/W*2-1,-1,1)*.55,g:u.side?.82:1});
 };
}

if(BQMotion.force){
 const F=BQMotion.force,AM=BQAmThanh.AM;
 const play=(name,u,g=1)=>BQAmThanh.phat(name,{unit:u,g,pan:cl(u.x/W*2-1,-1,1)*.5});
 AM.prepare={g:.34,cach:.18,f:B=>B.noise({f:260,f1:990,a:.065,dur:.09,q:.9,g:.2})};
 AM.resonate={g:.52,cach:.22,f:B=>{
  B.tone({f:129,f1:58,t:.04,a:.012,dur:.24,g:.19});
  B.noise({loc:'lowpass',f:850,f1:190,t:.06,dur:.22,g:.12})
 }};
 const epoch=()=>{if(F.game!==G)Object.assign(F,{game:G,wait:0,drain:false,pulse:null,last:-9,hold:0,wind:null})};
 F.contact=(src,t,o,amt)=>{
  epoch();if(!src||src===t||G.skip||!t||!(amt>0))return;
  const fin=t.hp<=0,hard=fin||o.heavy||o.ult||src.actAnim||amt>=t.max*.12;
  if(!hard)return;
  const hold=fin?.09:o.heavy?.07:o.ult?.06:.045;
  if(G.vt-F.last<.28&&(!fin||F.pulse?.hold===.09))return;
  F.last=G.vt;F.pulse={t:G.vt,hold,size:fin?6:o.ult?4.5:0,dir:Math.sign(t.x-src.x)||1};
  F.hold=hold;play('resonate',t,fin?1:.68);
 };
 F.windup=u=>{
  epoch();if(u.ghost||G.skip||!u.actAnim)return;
  play('prepare',u);F.wind={u,t:G.vt,d:cl(leg(u),.16,.76)};
 };
 function leg(u){return u.S?atkLen(u.S,u)*hitOf(u.S,u)/.8:.38}
 const ultZoom=BQMotion.zoomCue;
 BQMotion.zoomCue=()=>{
  epoch();if(G.ultBusy)return Math.min(.065,ultZoom());
  if(!F.wind)return 0;
  const {u,t,d}=F.wind,q=(G.vt-t)/d;
  return u.st==='wind'||u.st==='strike'||u.st==='recover'?.052*sm(0,.65,q)*(1-sm(.9,1.55,q)):0
 };
 F.ramp=(p,h)=>{
  if(!(p>0&&p<1&&h>0&&h<1))return p;
  if(p<h){const q=p/h;return h*q*(.64+.36*q)}
  const q=(p-h)/(1-h);return h+(1-h)*q*(1+.32*(1-q))
 };
 const prev=BQMotion.arrange;
 BQMotion.arrange=(live,set)=>{
  prev(live,set);epoch();
  const a=F.pulse,t=a?G.vt-a.t:1;
  const r=t>=0&&t<.16?a.size*cl(VFXOPT.shake)*(1-t/.16)**2:0;
  set(world,'rotation',0);
  set(world,'x',W/2+(r?a.dir*r*Math.cos(t*113):0));
  set(world,'y',H/2+(r?.56*r*Math.sin(t*113):0));
  for(const u of live){
   if(!u.sh?.visible||u.ghost||u.apart||u.lao||u.dm?.sink?.depth>0)continue;
   set(u.sh,'y',u.y);if(!u.jump&&BQMotion.spear?.clean&&u.key==='giaodai'){const k=1-.12*BQMotion.spear.reach(u);set(u.sh.scale,'x',u.sh.scale.x*k);set(u.sh.scale,'y',u.sh.scale.y*k)}
   if(u.jump>0){
    const lift=cl(u.jump/400),s=scaleAt(u.y)*.795*(1-.58*lift);
    set(u.sh.scale,'x',s);set(u.sh.scale,'y',s*.7);
    set(u.sh,'alpha',.52*(1-.6*lift));
   }
  }
 };
}


if(BQMotion.kmData){
 const D=BQMotion.kmData,K=BQMotion.km={ready:false,soundReady:false,played:[0,0,0],seen:[0,0,0],frames:[[],[],[]]};
 let loaded=0;
 for(const [i,d] of D.entries()){
  const img=new Image();
  img.onload=()=>{
   const source=PIXI.Texture.from(img).source;
   for(const {x,y,w,h} of Object.values(d.atlas.frames)){
    if(!(x>=0&&y>=0&&w>0&&h>0&&x+w<=img.width&&y+h<=img.height)){K.error='Atlas '+i;return}
    K.frames[i].push(new PIXI.Texture({source,frame:new PIXI.Rectangle(x,y,w,h),label:'km-'+i+'-'+K.frames[i].length}));
   }
   if(++loaded===3)K.ready=true;
  };
  img.onerror=()=>K.error='Ảnh '+i;
  img.src='data:image/png;base64,'+d.image;
  BQAmThanh.AM['km'+i]={cach:.025,g:[.57,.65,.86][i],f:B=>{
   const src=BQAmThanh.ctx.createBufferSource();B.src=src;src.buffer=d.buffer;
   // Húc khiên chạm ở +30 ms sau strike. Mẫu tiếng bắt đầu ngay bằng tiếng va.
   const at=B.t0+(i===0?.03/Math.max(.25,G.speed||1):0);
   src.connect(B.out);src.start(at);B.end=at+src.buffer.duration;K.played[i]++
  }};
 }
 const load=BQMotion.loadMonkSound;
 BQMotion.loadMonkSound=async ctx=>{
  load(ctx);
  try{await Promise.all(D.map(async d=>d.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(d.audio),c=>c.charCodeAt(0)).buffer)));D.forEach((x,i)=>BQAmThanh.mixer.measure('km'+i,x.buffer));K.soundReady=true}
  catch(e){K.error=e.message}
 };
 const strikes=new WeakMap(),starts=new WeakMap(),oldCut=cutIn;cutIn=function(u){if(u.key==="khienmay"){starts.set(u,G.t);strikes.delete(u)}return oldCut(u)};K.slam=u=>{strikes.set(u,G.t);if(K.soundReady&&K.ready&&u.st!=='dead')BQAmThanh.phat('km2',{unit:u,uuTien:1,pan:cl(u.x/W*2-1,-1,1)*.55})};
 // Chỉ dịch hình và bóng chân, không thay vị trí chiến đấu hoặc đẩy đối thủ.
 const bash=new WeakMap();
 K.step=u=>u.an==='attack'&&!u.actAnim&&bash.get(u);
 K.contact=(u,t)=>{
  const k=u.sk*D[0].rel*scaleAt(u.y)*.795;
  const reach=(313-170)*k,aim=t.x-u.face*40*scaleAt(t.y);
  // Cả hai trục chia sẻ một giới hạn. Không đuổi theo khi địch rút khỏi tầm.
  let dx=u.face*cl((aim-u.x)*u.face-reach,-22,68);
  let dy=cl((t.y-u.y)*.75,-65,65);
  const ratio=Math.min(1,78/Math.max(1,Math.hypot(dx,dy)));
  dx*=ratio;dy*=ratio;
  return {dx,dy,x:u.x+dx+u.face*reach,y:u.y+dy-143*k}
 };
 const prior=sprFrame;
 sprFrame=function(u,dt){
  prior(u,dt);
  if(u.key==='khienmay'&&bash.has(u)&&!['wind','strike','recover'].includes(u.st)){
   bash.delete(u);
   if(u.an==='idle')u.xf=u.sp3.alpha=0
  }
  if(u.key!=='khienmay'||!K.ready||u.ghost||u.st==='dead'||u.dm?.bay||u.dm?.vat||u.dm?.sink)return;
  let i,q;
  if(u.guard>0&&u.dm?.giu){
   i=1;q=1+Math.min(.24,u.dm.giu.t*1.5)+.76*sm(0,1,1-u.guard/.29);
  }else if(u.st==='ult'&&u.an==='ult'){
   i=2;const since=G.t-(strikes.get(u)??-99);q=since<2?1+cl(since/1.31):Math.min(.98,(G.t-(starts.get(u)??G.t))/1.005)
  }else if(u.an==='attack'&&['wind','strike','recover'].includes(u.st)){
   i=u.actAnim?1:0;
   const T=atkLen(u.S,u),h=hitOf(u.S,u);
   q=u.st==='wind'?cl(u.t/(T*h)):1+cl((u.t/T+(u.st==='recover'?.1:0))/(1-h));
  }else return;
  if(i===0&&u.tgt){
   const old=bash.get(u);
   const goal=q<=1.12||!old?K.contact(u,u.tgt):old.goal;
   const travel=sm(.53,1.075,q)*(1-sm(1.22,1.85,q));
   bash.set(u,{goal,x:goal.dx*travel,y:goal.dy*travel})
  }else bash.delete(u);
  const d=D[i];let z=1;while(z<d.keys.length-1&&q>d.keys[z][0])z++;
  const [a,x]=d.keys[z-1],[b,y]=d.keys[z],j=Math.round(lerp(x,y,cl((q-a)/(b-a))));
  for(const o of [u.spr,u.sfl,u.sp2]){o.texture=K.frames[i][j];o.anchor.set(d.x,d.y);o.scale.set(u.sk*d.rel)}
  u.sp2.alpha=0;u.sp3.alpha=0;K.seen[i]++;
 };
}

if(BQMotion.dualData){
 const D=BQMotion.dualData,K=BQMotion.dual={ready:false,soundReady:false,played:[0,0,0],seen:[0,0,0],frames:[[],[],[]]};
 let loaded=0;
 for(const [i,d] of D.entries()){
  const img=new Image();
  img.onload=()=>{
   const source=PIXI.Texture.from(i===2?img:mongCon4(img,d.atlas.frames,2+i)).source;
   for(const {x,y,w,h} of Object.values(d.atlas.frames)){
    if(!(x>=0&&y>=0&&w>0&&h>0&&x+w<=img.width&&y+h<=img.height)){K.error='Atlas '+i;return}
    K.frames[i].push(new PIXI.Texture({source,frame:new PIXI.Rectangle(x,y,w,h),label:'dual-'+i+'-'+K.frames[i].length}));
   }
   if(++loaded===3)K.ready=true;
  };
  img.onerror=()=>K.error='Ảnh '+i;
  img.src='data:image/png;base64,'+d.image;
  BQAmThanh.AM['dual'+i]={cach:.025,g:[.62,.62,1.1][i],f:(B,o)=>{
   const src=BQAmThanh.ctx.createBufferSource();B.src=src;src.buffer=d.buffer;
   const ctx=BQAmThanh.ctx,g=ctx.createGain();
   src.connect(g);g.connect(B.out);src.playbackRate.value=B.modern?1:G.speed||1;
   src.start(B.t0,o.offset||0);B.end=B.t0+src.buffer.duration-(B.modern?o.offset||0:0);K.played[i]++;
   if(i===2){
    let ended=false;src.onended=()=>ended=true;
    function sync(){
     if(ended)return;
     const u=o.unit;
     if(G.over||!G.units.includes(u)||u.ghost||u.st==='dead'||(!u.lvOn&&!o.final)||K.dances.get(u)!==o.dance||o.dance.part!==o.part){
      g.gain.setTargetAtTime(0,ctx.currentTime,.009);src.stop(ctx.currentTime+.04);return
     }
     src.playbackRate.value=G.paused?0:B.modern?1:(G.speed||1);requestAnimationFrame(sync)
    }
    requestAnimationFrame(sync)
   }
  }};
 }
 const load=BQMotion.loadMonkSound;
 BQMotion.loadMonkSound=async ctx=>{
  load(ctx);
  try{await Promise.all(D.map(async d=>d.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(d.audio),c=>c.charCodeAt(0)).buffer)));D.forEach((x,i)=>BQAmThanh.mixer.measure('dual'+i,x.buffer));K.soundReady=true}
  catch(e){K.error=e.message}
 };
 K.dances=new WeakMap();
 const prior=sprFrame;
 sprFrame=function(u,dt){
  prior(u,dt);
  if(u.key!=='songkiem'||!K.ready||u.ghost||u.st==='dead'||u.dm?.bay||u.dm?.vat||u.dm?.sink)return;
  const v=window.BQSongKiemUltArt?.states.get(u),dance=K.dances.get(u);
  let i,q;
  if(u.an==='ultVisual'&&v){
   i=2;
   if(v.phase==='opening')q=cl(u.t/.53);
   else if(v.phase==='flurry'&&dance){
    const t=G.t-v.start,left=dance.state.left,final=left<=.56;
    const part=final?-1:t<.94?0:1+Math.floor((t-.94)/.6);
    const pos=final?1.5-left:t<.94?t:.34+(t-.94)%.6;
    q=1+pos/1.5;
    if(dance.part!==part&&K.soundReady){
     dance.part=part;
     BQAmThanh.phat('dual2',{unit:u,dance,part,final,offset:pos,uuTien:1,pan:cl(u.x/W*2-1,-1,1)*.55})
    }
   }else q=v.phase==='release'?2:0;
  }else if(u.an==='attack'&&['wind','strike','recover'].includes(u.st)){
   i=u.actAnim?1:0;
   const T=atkLen(u.S,u),h=hitOf(u.S,u);
   const t=u.t+(u.st==='recover'?.1*T:0);
   q=u.st==='wind'?cl(u.t/(T*h)):1+cl(t/(i===1?.41:T*(1-h)));
  }else return;
  const d=D[i];let z=1;while(z<d.keys.length-1&&q>d.keys[z][0])z++;
  const [a,x]=d.keys[z-1],[b,y]=d.keys[z];
  let j=Math.round(lerp(x,y,cl((q-a)/(b-a))));
  if(q<.35)j=Math.round(sm(.1,.35,q)*d.keys[1][1]*.35/d.keys[1][0]);
  if(i===2&&v.phase==='release')j=55+Math.round(8*sm(0,.15,G.t-v.release));
  if(i!==2&&q>1.74)j=Math.round(lerp(i?28:23,40,sm(1.74,1.96,q)));
  for(const o of [u.spr,u.sfl,u.sp2]){o.texture=K.frames[i][j];o.anchor.set(d.x,d.y);o.scale.set(u.sk*d.rel)}
  u.sp2.alpha=0;u.sp3.alpha=0;K.seen[i]++;
 };
}

if(BQMotion.spearData){
 const D=BQMotion.spearData,K=BQMotion.spear={ready:false,soundReady:false,played:[0,0,0],seen:[0,0,0],frames:[[],[],[]]};
 const enabled=true;
 Object.defineProperty(K,'clean',{get:()=>enabled&&K.ready});
 const recent=new WeakMap(),aim=new WeakMap(),angles=new Map();
 K.contact=(u,t,shield,o)=>{
  if(G.t-(recent.get(u)??-1)<.115)return;
  recent.set(u,G.t);
  BQAmThanh.phat(shield?'do_khien':o.heavy?'trung_nang':'trung',{g:o.ult?.37:.52,pan:cl(t.x/W*2-1,-1,1)*.55})
 };
 BQAmThanh.AM.spearRise={cach:.3,g:.63,f:B=>B.noise({f:230,f1:1850,a:.28,dur:.39,g:.32,q:1.6})};
 K.reach=u=>u.an==='attack'&&['wind','strike','recover'].includes(u.st)?
   (u.st==='wind'?sm(.35,1,u.t/(atkLen(u.S,u)*hitOf(u.S,u))):u.st==='strike'?1:1-sm(0,.34,u.t)):0;
 K.ray=(u,t)=>{
  const c=chest(u),p=chest(t),dx=Math.max(100,Math.abs(p.x-c.x)-45),dy=p.y-c.y;
  const a=cl(Math.round(Math.atan2(dy,dx)*180/Math.PI/8)*8,-24,24);
  const m=Math.tan(a*Math.PI/180),x=c.x+u.face*45,y=c.y-12;
  const ray={m,a,x,y,ex:x+u.face*dx,ey:y+m*dx};aim.set(u,ray);return ray
 };
 function tilt(x,y,j,deg){
  const a=deg*Math.PI/180*sm(3,8,j)*(1-sm(21,27,j));
  const dx=x-200,dy=y-225;
  const r=a*Math.max(1-sm(250,328,y),sm(50,140,dx)*(1-sm(290,382,y)));
  return [200+dx*Math.cos(r)-dy*Math.sin(r)-4,225+dx*Math.sin(r)+dy*Math.cos(r)-80]
 }
 let pose;
 function angled(j,a){
  const key=j+':'+a;
  if(!angles.has(key)){
   pose??=GD.rig(K.frames[1][0].source.resource,{frames:Object.values(D[1].atlas.frames)},tilt);
   const tex=PIXI.Texture.from(pose(j,a));tex.label='spear-1-'+j+'@'+a;angles.set(key,tex)
  }
  return angles.get(key)
 }
 let loaded=0;
 for(const [i,d] of D.entries()){
  if(i){const img=new Image();
  img.onload=()=>{
   const source=PIXI.Texture.from(i===1?mongCon4(img,d.atlas.frames,1):img).source;
   for(const {x,y,w,h} of Object.values(d.atlas.frames)){
    if(!(x>=0&&y>=0&&w>0&&h>0&&x+w<=img.width&&y+h<=img.height)){K.error='Atlas '+i;return}
    K.frames[i].push(new PIXI.Texture({source,frame:new PIXI.Rectangle(x,y,w,h),label:'spear-'+i+'-'+K.frames[i].length}));
   }
   if(++loaded===2)K.ready=true;
  };
  img.onerror=()=>K.error='Ảnh '+i;
  img.src='data:image/png;base64,'+d.image;}
  BQAmThanh.AM['spear'+i]={cach:.025,g:[.56,.77,.86][i],f:B=>{
   const src=BQAmThanh.ctx.createBufferSource();B.src=src;src.buffer=d.buffer;
   src.connect(B.out);src.start(B.t0);B.end=B.t0+src.buffer.duration;K.played[i]++
  }};
 }
 const load=BQMotion.loadMonkSound;
 BQMotion.loadMonkSound=async ctx=>{
  load(ctx);
  try{await Promise.all(D.map(async d=>d.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(d.audio),c=>c.charCodeAt(0)).buffer)));D.forEach((x,i)=>BQAmThanh.mixer.measure('spear'+i,x.buffer));K.soundReady=true}
  catch(e){K.error=e.message}
 };
 const strikes=new WeakMap(),starts=new WeakMap(),oldCut=cutIn;cutIn=function(u){if(u.key==="giaodai"){starts.set(u,G.t);strikes.delete(u);if(K.clean)BQAmThanh.phat("spearRise",{unit:u,pan:cl(u.x/W*2-1,-1,1)*.55})}return oldCut(u)};K.slams=strikes;K.slam=u=>{strikes.set(u,G.t);if(K.soundReady&&K.ready&&u.st!=='dead')BQAmThanh.phat('spear2',{unit:u,uuTien:1,pan:cl(u.x/W*2-1,-1,1)*.55})};
 const prior=sprFrame;
 sprFrame=function(u,dt){
  prior(u,dt);
  if(u.key!=='giaodai'||!K.ready||u.ghost||u.st==='dead'||u.dm?.bay||u.dm?.vat||u.dm?.sink)return;
  let i,q;
  if(u.st==='ult'&&u.an==='ult'){
   i=2;const since=G.t-(strikes.get(u)??-99);
   q=since<1.4?1+cl(since/.88):Math.min(.98,(G.t-(starts.get(u)??G.t))/.72)
  }else if(u.an==='attack'&&u.actAnim&&['wind','strike','recover'].includes(u.st)){
   i=1;
   const T=atkLen(u.S,u),h=hitOf(u.S,u);
   q=u.st==='wind'?cl(u.t/(T*h)):1+cl((u.t/T+(u.st==='recover'?.1:0))/(1-h));
  }else return;
  const d=D[i];let z=1;while(z<d.keys.length-1&&q>d.keys[z][0])z++;
  const [a,x]=d.keys[z-1],[b,y]=d.keys[z],j=Math.round(lerp(x,y,cl((q-a)/(b-a))));
  let tex=K.frames[i][j],ax=d.x,ay=d.y;
  if(i===1&&K.clean&&u.tgt){
   const a=(u.st==='wind'?K.ray(u,u.tgt):aim.get(u))?.a;
   if(a&&j>3&&j<27&&!K.rigError){
    try{tex=angled(j,a);ax=(512*d.x+16)/544;ay=(512*d.y-20)/480}
    catch(e){K.rigError=e.message;console.warn(e)}
   }
  }
  for(const o of [u.spr,u.sfl,u.sp2]){o.texture=tex;o.anchor.set(ax,ay);o.scale.set(u.sk*d.rel)}
  u.sp2.alpha=0;u.sp3.alpha=0;K.seen[i]++;
 };
}

if(BQMotion.farmData){
 const D=BQMotion.farmData,K=BQMotion.farm={ready:false,soundReady:false,played:[0,0,0],seen:[0,0,0],frames:[[],[],[]]};
 let loaded=0;
 for(const [i,d] of D.entries()){
  const img=new Image();
  img.onload=()=>{
   const source=PIXI.Texture.from(img).source;
   for(const {x,y,w,h} of Object.values(d.atlas.frames)){
    if(!(x>=0&&y>=0&&w>0&&h>0&&x+w<=img.width&&y+h<=img.height)){K.error='Atlas '+i;return}
    K.frames[i].push(new PIXI.Texture({source,frame:new PIXI.Rectangle(x,y,w,h),label:'farm-'+i+'-'+K.frames[i].length}));
   }
   if(++loaded===3)K.ready=true;
  };
  img.onerror=()=>K.error='Ảnh '+i;
  img.src='data:image/png;base64,'+d.image;
  BQAmThanh.AM['farm'+i]={cach:.025,g:[.57,.65,.86][i],f:B=>{
   const src=BQAmThanh.ctx.createBufferSource();B.src=src;src.buffer=d.buffer;
   src.connect(B.out);src.start(B.t0);B.end=B.t0+src.buffer.duration;K.played[i]++
  }};
 }
 const load=BQMotion.loadMonkSound;
 BQMotion.loadMonkSound=async ctx=>{
  load(ctx);
  try{await Promise.all(D.map(async d=>d.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(d.audio),c=>c.charCodeAt(0)).buffer)));D.forEach((x,i)=>BQAmThanh.mixer.measure('farm'+i,x.buffer));K.soundReady=true}
  catch(e){K.error=e.message}
 };
 const strikes=new WeakMap(),starts=new WeakMap(),oldCut=cutIn;cutIn=function(u){if(u.key==="nongbinh"){starts.set(u,G.t);strikes.delete(u)}return oldCut(u)};K.buff=u=>{strikes.set(u,G.t);if(K.soundReady&&K.ready&&u.st!=='dead')BQAmThanh.phat('farm2',{unit:u,uuTien:1,pan:cl(u.x/W*2-1,-1,1)*.55})};
 const prior=sprFrame;
 sprFrame=function(u,dt){
  prior(u,dt);
  if(u.key!=='nongbinh'||!K.ready||u.ghost||u.st==='dead'||u.dm?.bay||u.dm?.vat||u.dm?.sink)return;
  let i,q;
  if(u.st==='ult'&&u.an==='ult'){
   i=2;const since=G.t-(strikes.get(u)??-99);q=since<2?1+cl(since/.94):Math.min(.98,(G.t-(starts.get(u)??G.t))/.52)
  }else if(u.an==='attack'&&['wind','strike','recover'].includes(u.st)){
   i=u.actAnim?1:0;
   const T=atkLen(u.S,u),h=hitOf(u.S,u);
   q=u.st==='wind'?cl(u.t/(T*h)):1+cl((u.t/T+(u.st==='recover'?.1:0))/(1-h));
  }else return;
  const d=D[i];let z=1;while(z<d.keys.length-1&&q>d.keys[z][0])z++;
  const [a,x]=d.keys[z-1],[b,y]=d.keys[z],j=Math.round(lerp(x,y,cl((q-a)/(b-a))));
  for(const o of [u.spr,u.sfl,u.sp2]){o.texture=K.frames[i][j];o.anchor.set(d.x,d.y);o.scale.set(u.sk*d.rel)}
  u.sp2.alpha=0;u.sp3.alpha=0;K.seen[i]++;
 };
}

// Apply the same depth and body scale through the entire fall, restoring after render.
(()=>{
 // Đô Vật Pro. Tách cẳng tay gần máy khỏi thân bằng mặt nạ bám khuỷu và bàn tay.
 // Tọa độ theo ô 232 px của bảng đối chiếu, trước khi lật hướng.
 const armLayers=new WeakMap();
 const armKeys=[
  [9,103,86,138,68],[11,110,80,156,72],[14,112,79,159,76],[17,115,92,160,83],
  [20,117,105,161,97],[23,116,106,161,102],[25,114,88,159,80],[27,114,66,148,41],
  [29,101,46,120,12],[31,90,43,98,7],[33,91,46,93,14],[35,105,50,113,17],
  [36,111,61,130,30],[37,130,72,160,44],[38,140,86,173,69],[39,137,121,173,129],
  [40,133,144,165,149],[41,128,143,153,166]
 ];
 function frontArm(u,set,undo){
  const v=window.BQSkillUltArt?.state(u),target=v?.target;
  if(!target||!u.dm?.vat?.chu||target.heldBy!==u||v.impact!=null||!u.c.visible||!target.c.visible)return;
  const src=u.spr,clip=window.BQClips?.dovat?.[2],j=clip?.frames?.indexOf(src.texture);
  if(!(j>=9&&j<=41&&clip.cell===512))return;
  let layer=armLayers.get(u);
  if(!layer){
   const root=new PIXI.Container(),hand=new PIXI.Sprite(src.texture),mask=new PIXI.Graphics();
   root.addChild(hand,mask);hand.mask=mask;
   layer={root,hand,mask};armLayers.set(u,layer)
  }
  const {root,hand,mask}=layer;
  const i=Math.max(1,armKeys.findIndex(a=>a[0]>=j)),a=armKeys[i-1],b=armKeys[i],q=(j-a[0])/(b[0]-a[0]);
  const at=n=>lerp(a[n],b[n],q),ex=at(1),ey=at(2),hx=at(3),hy=at(4);
  mask.clear().moveTo(ex,ey).lineTo(hx,hy).stroke({width:14,cap:'round',color:0xffffff})
    .circle(hx,hy,11).fill(0xffffff);
  hand.texture=src.texture;hand.anchor.copyFrom(src.anchor);hand.scale.copyFrom(src.scale);
  hand.position.copyFrom(src.position);hand.tint=src.tint;
  mask.position.set(src.x-src.anchor.x*src.width,src.y-src.anchor.y*src.height);
  mask.scale.set(src.width/232,src.height/232);
  root.position.copyFrom(u.c.position);root.scale.copyFrom(u.c.scale);root.rotation=u.c.rotation;
  root.alpha=u.c.alpha*src.alpha;
  set(target.c,'zIndex',u.c.zIndex+.01);root.zIndex=u.c.zIndex+.02;
  u.c.parent.addChild(root);undo.push(()=>root.removeFromParent())
 }

 const original=drawAll,baseHurt=hurt;
 hurt=function(src,t,amt,o={}){
  const hp=t?.hp,result=baseHurt.apply(this,arguments);
  if(t&&t.hp>0&&hp>t.hp)BQMotion.force.contact(src,t,o||{},hp-t.hp);
  return result
 };
 // Per-frame anchors are authoritative for hand-keyed clips. For older
 // atlases search near the rig pivot, excluding thin tips and remote props.
 const feet=new WeakMap(),sample=document.createElement('canvas');
 sample.width=96;sample.height=112;
 const ctx=sample.getContext('2d',{willReadFrequently:true});
 function sole(u,s){
  const tex=s.texture,A=u.S?.[u.an],f=A?.tex?.indexOf(tex)??-1;
  if(f>=0&&Number.isFinite(A.by?.[f]))return A.by[f];
  if(f<0||u.jump||u.air||u.dm?.bay||u.dm?.vat)return s.anchor.y;
  if(feet.has(tex))return feet.get(tex);
  // Điểm chân tính sẵn (chan-bong.js, sinh bằng docs/cong-cu/sinh_chan_bong.cjs): đọc ảnh giữa trận khựng tới 130 ms mỗi khung mới.
  const pre=window.BQChanBong?.[u.key]?.[u.an]?.[f];
  const y=Number.isFinite(pre)?pre:scanFoot(tex,s.anchor.x,s.anchor.y,u.an==='move'?33:25);
  feet.set(tex,y);return y;
 }
 function scanFoot(tex,ax,ay,span){
  const r=tex.frame,img=tex.source.resource;
  let y=ay;
  if(img&&!tex.rotate&&!tex.trim&&img.width){
   try{
    ctx.clearRect(0,0,96,112);
    ctx.drawImage(img,r.x,r.y,r.width,r.height,0,0,96,112);
    const data=ctx.getImageData(0,0,96,112).data;
    const cx=Math.round(96*ax),cy=Math.round(112*ay);
    scan:for(let j=Math.min(111,cy+4);j>=Math.max(3,cy-6);j--){
     let run=0;
     for(let i=Math.max(0,cx-span);i<Math.min(96,cx+span);i++){
      const k=4*(96*j+i)+3;
      run=data[k]>92&&data[k-768]>92?run+1:0;
      if(run>=3){y=(j+1)/112;break scan}
     }
    }
   }catch{ /* Keep the authored pivot for inaccessible textures. */ }
  }
  return y;
 }
 BQMotion.scanFoot=scanFoot;   // để công cụ sinh chan-bong.js dùng đúng cách dò này
 // The same contact point for all samples, a widening penumbra towards the tip.
 const rays=[[0,0,.107],[-.022,0,.05],[.022,0,.05],[0,-.014,.05],[0,.014,.05],[-.034,-.01,.032],[.034,.01,.032]];
 const matrix=new PIXI.Matrix(),pose=new PIXI.Matrix();
 function castShadow(u){
  const c=u.c,s=u.spr;
  let shade=u.sunShadow;
  if(!BQNenSan.lit||!u.sh?.visible||!s?.visible||!c.visible||u.st==='dead'||u.ghost||u.apart||u.dm?.sink?.depth>0||s.parent!==c){
   if(shade)shade.visible=false;
   return;
  }
  if(!shade){
   shade=u.sunShadow=new PIXI.Container();
   if(!L.sunShadows||L.sunShadows.parent!==L.under){
    L.sunShadows=new PIXI.Container();
    L.under.addChildAt(L.sunShadows,L.under.getChildIndex(u.sh));
   }
   L.sunShadows.addChild(shade);
   for(const [,,alpha] of rays){
    const ray=new PIXI.Sprite(s.texture);ray.tint=0x142e42;ray.alpha=alpha;shade.addChild(ray);
   }
  }
  shade.visible=true;
  c.updateLocalTransform();s.updateLocalTransform();
  pose.copyFrom(c.localTransform).append(s.localTransform);
  const lift=Math.max(0,u.sh.y-c.y),edge=sole(u,s);
  const offset=cl(pose.ty-c.y+(edge-s.anchor.y)*s.texture.height*pose.d,-14,12);
  // On airborne frames stay on the ground, never follow the lifted sprite.
  const ground=u.sh.y+offset*(1-cl(lift/32));
  shade.alpha=c.alpha*s.alpha*(1-.6*cl(lift/380));
  // A 30 Hz pose can be painted twice. Keep the seven shadow projections
  // until their inputs change, even when just the opacity is animated.
  const prev=shade.lastProjection;
  if(prev&&prev.texture===s.texture&&prev.x===s.anchor.x&&prev.y===s.anchor.y&&
     prev.ground===ground&&prev.pose.a===pose.a&&prev.pose.b===pose.b&&prev.pose.c===pose.c&&
     prev.pose.d===pose.d&&prev.pose.tx===pose.tx&&prev.pose.ty===pose.ty)return;
  const cache=prev||(shade.lastProjection={pose:new PIXI.Matrix()});
  cache.pose.copyFrom(pose);cache.ground=ground;cache.texture=s.texture;
  cache.x=s.anchor.x;cache.y=s.anchor.y;
  for(let i=0;i<rays.length;i++){
   const ray=shade.children[i],dx=.52+rays[i][0],dy=.18+rays[i][1];
   ray.texture=s.texture;ray.anchor.copyFrom(s.anchor);
   matrix.set(1,0,-dx,-dy,dx*ground,(1+dy)*ground).append(pose);
   ray.setFromMatrix(matrix);
  }
 }
 // Inspection only. Clicking a fighter never changes the AI's target.
 let inspected=null;
 function inspect(e){
  if(e.button!==0||G.menu||G.over||!BQNenSan.lit)return;
  const rect=app.canvas.getBoundingClientRect();
  const p=world.toLocal({x:e.clientX-rect.left,y:e.clientY-rect.top});
  const y=(e.clientY-rect.top-root.y)/root.scale.y;
  if(y<90||y>H-190)return;
  const hit=G.units.filter(u=>u.st!=='dead'&&!u.ghost&&u.c.visible&&
    Math.abs(p.x-u.c.x)<95*scaleAt(u.y)&&p.y<u.c.y+12&&p.y>u.c.y-370*scaleAt(u.y))
    .sort((a,b)=>b.y-a.y)[0];
  inspected=hit===inspected?null:hit;
 }
 let installed=false;
 drawAll=function(dt){
  original(dt);
  if(installed||!app?.renderer)return;
  installed=true;
  app.canvas.addEventListener("pointerdown",inspect);
  const renderer=app.renderer,render=renderer.render;
  let painting=false;
  const changes=[];
  renderer.render=function(...args){
   if(painting||!G?.units?.length||G.menu||!L.txt||!world)return render.apply(this,args);
   painting=true;
   const undo=[],live=[];
   function set(o,k,v){const old=o[k];if(old===v)return;changes.push(o,k,old);o[k]=v}
   try{
    for(const u of G.units){
     if(!u.c||u.c.destroyed)continue;
     for(const o of [u.c,u.rg,u.sh,u.mark,...Object.values(u.vbFx||{}).filter(o=>o.parent&&!o.destroyed)]){
      if(!o||o.destroyed)continue;
      set(o.scale,'x',o.scale.x*.795);set(o.scale,'y',o.scale.y*.795)
     }
     if(u.st==='dead')continue;
     live.push(u);
     const s=scaleAt(u.y),lunge=u.face*u.lunge*50;
     if(!(u.st==='ult'||u.jump||u.air||u.lao||u.apart))for(const o of [u.c,u.rg,u.sh])set(o,'x',o.x-lunge);
     set(u.rg,'visible',!u.ghost&&u.c.visible&&!u.apart&&!u.dm?.sink?.depth);
     set(u.rg,'alpha',u===inspected ? 1 : (u.mark.visible||u.tele) ? .38 : .78);
     if(u.shd)set(u.shd,'visible',false);
     if(u.bar.visible){
      const by=u.y-u.jump-VT.viTri.thanhMau*s-VT.viTri.thanhMauDoi;
      set(u.bar.scale,'x',.82);set(u.bar.scale,'y',.84);
      set(u.bar,'x',u.x-(u.x+lunge)*.82);set(u.bar,'y',by*.16+111*s)
     }
    }
    if(BQMotion.between)for(const u of live)BQMotion.between(u,set);
    BQMotion.gian(live,set);
    BQMotion.arrange(live,set);
    for(const u of live){
     if(u.ghost||u.dm?.vat||u.dm?.bay||u.dm?.sink)continue;
     const step=u.key==='khienmay'&&BQMotion.km?.step(u);
     if(!step)continue;
     for(const o of [u.c,u.sh,u.rg]){set(o,'x',o.x+step.x);set(o,'y',o.y+step.y)}
    }
    for(const u of live)if(u.key==="dovat")frontArm(u,set,undo);
    for(const u of G.units)if(u.c&&!u.c.destroyed)castShadow(u);
    window.BQKhe?.render(set);
    window.GSCon4?.draw();
    return render.apply(this,args)
   }finally{
    for(let i=undo.length-1;i>=0;i--)undo[i]();
    for(let i=changes.length-3;i>=0;i-=3)changes[i][changes[i+1]]=changes[i+2];
    changes.length=0;painting=false
   }
  }
 };
 if(BQAmThanh.ctx)BQMotion.loadMonkSound(BQAmThanh.ctx);
})();

// Chỉ xử lý pixel vệt có sẵn khi nạp atlas. Giữ nguyên ô, nhãn, anchor, chiều và lịch pose.
// id: 0 Côn Hất, 1 Giáo Dài, 2 và 3 Song Kiếm (đánh thường, Kiếm Lốc), 4 Tăng Nhân đánh thường.
function mongCon4(img,frames,id){
 const sheet=document.createElement('canvas');sheet.width=img.width;sheet.height=img.height;
 const g=sheet.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
 const range=[[16,23],[7,13],[8,12],[10,28],[35,36]][id];
 for(let j=range[0];j<=range[1];j++){
 const {x,y,w,h}=Object.values(frames)[j],pixels=g.getImageData(x,y,w,h),d=pixels.data,alpha=(id===3&&(j===11||j===19||j===20))?d.slice():null;
 for(let v=0;v<h;v++)for(let u=0;u<w;u++){
 const p=4*(v*w+u);if(!d[p+3])continue;
 const r=d[p],a=d[p+1],b=d[p+2];
 if(id===4){if(v<190&&u>230&&r>161&&a>131&&b>109&&r-b<106)d[p+3]*=.036;continue}
 if(id===3&&((j===11&&u>322)||(j>=19&&j<=20&&u<158))&&r>161&&a>127&&b>98&&r-b<121){
 const sign=j===11?1:-1;
 const dist=j===11?Math.hypot(u-253,v-207):Math.hypot(u-223,v-184);
 let edge=0;
 while(edge<28 && (u+edge*sign)>0 && (u+edge*sign)<511 && alpha[p+4*edge*sign+3]>100)edge++;
 const intensity=Math.exp(-edge/6);
 d[p]=255;d[p+1]=84+142*intensity;d[p+2]=55+93*intensity;
 d[p+3]*= .022+.34*intensity+.058*Math.pow(.5+.5*Math.cos(dist*.52),3);
 continue
 }
 if(id===0){
 if(r<148||a<110||b<70||r-b>126||a-b>92)continue;
 if(v>368&&u<300&&u>154)continue;
 if(v>291&&v<372&&u>237&&u<304&&r-b>65)continue;
 const dx=u-286,dy=v-340,rad=Math.hypot(dx,dy);
 const noise=Math.sin(v*.61+Math.sin(u*.11)*3)*.55+Math.cos(u*.27)*.5;
 const ink=.12+.19*Math.pow(.5+.5*Math.sin(rad*.86+noise),2)+.44*Math.pow(.5+.5*Math.cos(rad*.16+Math.atan2(dy,dx)*.74+noise*.16),4);
 d[p]=226;d[p+1]=152;d[p+2]=72;d[p+3]*=.29*ink*(.69+.31*Math.cos(.018*v+.007*u)**2);
 }else if(id===1){
 if(u<245||v<164||v>249||b<138||b<r-3||a<r-3)continue;
 d[p]=234;d[p+1]=210;d[p+2]=161;d[p+3]*=(Math.abs(v-207)<3?.91:.39);
 }else{
 if(v>387||r<131||a<142||b<145||r-b>24||Math.max(r,a,b)-Math.min(r,a,b)>77)continue;
 if(id===2&&(v>220||u<135))continue;
 if(id===3&&j<=12&&u<335&&v>125&&b<193)continue;
 if(id===3&&j>12&&j<21&&v>298&&u>171&&u<273)continue;
 if(id===3&&j>=21&&v>301&&u>160&&u<271&&Math.abs(v-u)>25&&Math.abs(v+u-512)>24)continue;
 const bright=Math.min(1,(a+b)/500),z=Math.cos(u*.022+v*.012);
 d[p]=253;d[p+1]=Math.round(70+55*bright+48*z);d[p+2]=Math.round(42+41*bright);
 d[p+3]*=id===3&&j>=21?.085:.42;
 }
 }
 g.putImageData(pixels,x,y)
 }
 return sheet
}


// GS_V1_LUOT — Chuyển trọng tâm và phản lực chỉ trong lượt vẽ. Giữ bụi gốc, thêm vệt khi lướt.
(()=>{
let states,ground,air,arena,under;
const particles=[];
const rangedKeys=new Set(['hoaho','lienchau','cungthu','thanco','trongtran','thaythuoc','codong']);
const {sin,cos,PI,exp,min,max,abs}=Math, sat=x=>min(1,max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x));
let seed=7153;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const state=u=>{if(!states.has(u))states.set(u,{phase:rand()*6.28,hit:-5,step:-1,release:-5,x:u.x,y:u.y,dist:0});return states.get(u)};
// Mỗi lần dựng sân có G và các lớp PIXI mới, kể cả khi dùng lại iframe.
function resetArena(){
 if(arena===G&&under===L.under)return;
 arena=G;under=L.under;states=new WeakMap();particles.length=0;
 seed=7153;grain=1803;last=0;
 ground=new PIXI.Graphics();air=new PIXI.Graphics();
 under.addChild(ground);world.addChildAt(air,world.getChildIndex(L.units)+1);
}
const AM=BQAmThanh.AM;
AM.gsSole={cach:.138,g:.7,f:B=>{B.noise({f:510,f1:118,a:.006,dur:.12,g:.15});B.noise({f:2750,f1:1220,t:.02,dur:.095,g:.054})}};
AM.gsBody={cach:.21,g:.84,f:B=>{B.tone({f:154,f1:49,tf:.11,dur:.29,g:.38});B.noise({f:770,f1:135,dur:.17,g:.29});B.noise({f:3520,f1:1370,dur:.049,g:.16})}};
AM.gsMetal={cach:.19,g:.62,f:B=>{for(const f of [1190,1760,3175])B.tone({f,f1:f*.982,dur:.27,g:107/f});B.noise({f:3780,f1:890,dur:.087,g:.23})}};
AM.gsWind={cach:.24,g:.66,f:B=>B.noise({f:330,f1:2400,a:.095,dur:.135,g:.22,q:.76})};
function play(ten,u,g){BQAmThanh.phat(ten,{unit:u,role:'status',pan:(u.x/W-.5)*.8,g})}
let grain=1803;function grit(x,y,d,power){
 const rand=()=>((grain=Math.imul(grain,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<8*power;i++){
 const dir=rand()<.78?d:-d;
 particles.push({dust:true,t:G.vt,x:x+rand()*30-15,y:y+rand()*13-6,v:dir*(36+rand()*98)*power,h:(7+rand()*33)*power,r:rand()*8+8,l:.16+rand()*.15})
 }}

const original=hurt;
hurt=function(s,u,a,o={}){
 const hp=u?.hp,r=original.apply(this,arguments);
 if(!s||!u||s===u||!(u.hp<hp)||u.ghost||G.skip||o?.dot||o?.burn)return r;
 if(!G.units||!L.under||!s.c||!u.c)return r;
 resetArena();
 const loss=(hp-u.hp)/u.max,fin=u.hp<=0,h=state(u),d=Math.sign(u.x-s.x)||s.face||1;
 if(!fin&&(G.vt-h.hit<.155||loss<.005))return r;
 const k=fin?1.5:min(1.22,.38+loss*7+(o?.heavy||o?.ult||s.actAnim? .29:0));
 const metal=u.key==='khienmay'||s.key==='songkiem'||s.key==='giaodai';
 Object.assign(h,{hit:G.vt,d,k,ult:hitTier(s,o||{})==='ult'});
 if(k>.63||metal)play(k>.88?'gsBody':metal?'gsMetal':'gsBody',u,k);

 if(hatTat())return r;
 const x=u.x-32*d,y=u.y-135-(u.jump||0);
 for(let i=0;i<Math.ceil(8*k);i++){
 const ang=(rand()-.56)*2.6+(rand()<.22?PI:0),v=(68+rand()*151)*k;
 particles.push({t:G.vt,x,y,v:d*cos(ang)*v,h:sin(ang)*v,l:.15+rand()*.25,r:2+rand()*3,metal})
 }
 return r
};
const old=BQMotion.arrange;let last=0;
BQMotion.arrange=function(live,set){
 old(live,set);
 if(G.skip)return;
 resetArena();
 const t=G.vt,dt=min(.05,max(0,t-last));last=t;
 ground.clear();air.clear();
 for(const u of live){
 const s=state(u),c=u.c,d=u.face,q=t*3.9+s.phase,walk=u.st==='move',ranged=rangedKeys.has(u.key);

 const dx=u.x-s.x,dist=Math.hypot(dx,u.y-s.y),prevX=s.x,prevY=s.y;
 s.x=u.x;s.y=u.y;
 // Only fast, grounded skill travel. Exclude knockback, teleports, walking and hit reactions.
 const dash=u.lao,first=dash&&dash!==s.dash;
 s.dash=dash;
 const travel=first?Math.hypot(dash.dx,dash.dy):dist;
 const fast=first?travel>58:((u.st==='ult'||u.actAnim&&u.st==='strike')&&dist>max(5,dt*780)&&dist<180);
 if(fast&&t-(s.lastPuff??-1)>.27&&!u.ghost&&!u.air&&!u.jump&&!u.stun&&!u.dm?.bay&&!u.dm?.vat&&!u.dm?.sink&&!u.apart&&u.key!=='nguoinhai'&&c.visible&&!hatTat()){
   const dir=Math.sign(first?-dash.dx:dx)||d;
   const x=first?u.x+dash.dx:prevX,y=first?u.y+dash.dy:prevY;
   const covered=fxs.some(({o,t})=>o?.bui==="dat"&&o.renderable&&t<.14&&abs(o.x0-x)<52&&abs(o.y0-y)<32);

   if(!covered) grit(x,y,-dir,.48);
   s.trailUntil=t+.14;
   s.trailDir=dir;
   s.traceX=x;s.traceY=y;

   s.lastPuff=t;
 }

 if(t<s.trailUntil&&!hatTat()&&c.visible&&!u.air&&!u.jump&&!u.ghost){
  const tx=first?u.x+dash.dx*.66:c.x,ty=first?u.y+dash.dy*.66:c.y;
  if(Math.hypot(tx-s.traceX,ty-s.traceY)>29){
   grit(tx-s.trailDir*16,ty,-s.trailDir,.64);
   s.traceX=tx;s.traceY=ty;
  }
 }
 if(!c.visible||u.jump||u.air||u.ghost||u.dm?.vat||u.dm?.bay||u.apart||u.lao||u.st==='ult'||u.stun>0)continue;
 if(walk&&dist>0&&dist<50){
 s.dist+=dist;if(s.dist>73&&t-s.step>.158){s.dist%=73;s.step=t;play('gsSole',u,.8)}
 }
 if(u.st!==s.st){
 s.st=u.st;s.start=t;
 if(u.st==='strike')s.release=t;
 if(u.st==='wind'&&!ranged)play('gsWind',u,.88);
 }
 const age=t-s.hit,hit=s.ult&&age<.4?s.k*s.d*(.44+.56*ease(age/.055))*cos(age*13)*exp(-age*7):0;
 const strike=t-s.release,reach=strike<.34?exp(-strike*8)*cos(strike*8):0;
 const wind=u.st==='wind'?ease((t-s.start)/.22):0;
 const breath=sin(q)*.011,low=sat((.35-u.hp/u.max)*4);
 const lean=d*((walk?.063:0)+(ranged?.024:-.064)*wind+(ranged?-.084:.099)*reach+.03*low+.012*sin(q*.56))+.151*hit;
 s.lean=(s.lean||0)+(lean-(s.lean||0))*(1-exp(-dt*(age<.12||strike<.11?48:18)));
 set(c,'rotation',c.rotation+s.lean);
 const drop=abs(hit)*.063+wind*(ranged?.016:.048)+(walk?.018*abs(sin((u.odo||0)*.043)):0);
 set(c.scale,'y',c.scale.y*(1+breath-drop-.036*low));
 set(c.scale,'x',c.scale.x*(1+.44*drop-breath*.4));
 }
 // Lớp này không phóng hay dịch máy quay: khung trận đứng yên từ khai cuộc tới hạ gục cuối.

 for(let i=particles.length-1;i>=0;i--){
 const e=particles[i],p=(t-e.t)/e.l;if(p>=1){particles.splice(i,1);continue}
 const f=p*(1.55-.55*p),x=e.x+e.v*f,y=e.y+(e.dust?-e.h*f:e.h*f+98*p*p),alpha=1-p;
 if(e.dust){
 const r=e.r*(.45+1.62*p);
 ground.ellipse(x,e.y+4,r*1.45,r*.24).fill({color:0x6b432b,alpha:.15*alpha});
 ground.ellipse(x,y,r*1.56,r*.79).fill({color:0xd6af7d,alpha:.27*alpha});
 ground.ellipse(x,y-3,r*1.16,r*.52).fill({color:0xffe4b6,alpha:.42*alpha});
 ground.circle(x,e.y-4*e.h*p*(1-p),2.7*alpha).fill({color:0x79502c,alpha})
 }else{
 const dx=e.v*.22*alpha,dy=(e.h+142*p)*.22*alpha,b=e.r*alpha;
 air.poly([x-dx,y-dy,x+b,y-b,x+dx*.22,y+dy*.22,x-b,y+b]).fill({color:0xa85518,alpha:.86*alpha});
 air.moveTo(x-dx*.83,y-dy*.83).lineTo(x,y).stroke({width:b*1.03,color:e.metal?0xfff5c8:0xffca62,alpha});
 air.circle(x,y,b*.79).fill({color:0xfffae1,alpha})
 }
 }
}
})();


// GS_BO_PHAP_16 · Bộ pháp, chịu đòn và nhấn nhẹ lần hạ gục cuối ván.
(()=>{
 const memory=new WeakMap(),endings=new WeakMap();
 const get=u=>{if(!memory.has(u))memory.set(u,{hit:-10,land:-10,cycle:-1,step:0,pool:[]});return memory.get(u)};
 const ok=u=>u&&u.key&&!u.ghost;
 const profiles={
  songkiem:[22,16,24],nguoinhai:[19,16,23],nongbinh:[15,14,19],giaodai:[16,12,18],tangnhan:[17,13,19],
  dovat:[14,11,16],khienmay:[11,8,14],phuthuyen:[14,10,17],
  thanco:[6,4,7],hoaho:[7,5,8],cungthu:[8,5,9],lienchau:[6,5,7],
  trongtran:[5,3,6],codong:[7,4,6],thaythuoc:[5,4,7],thanhdong:[6,5,8]
 };
 const clamp=x=>Math.max(0,Math.min(1,x)),sm=(a,b,x)=>{const v=clamp((x-a)/(b-a));return v*v*(3-2*v)};
 // Chờ trạng thái thắng/thua sau khi xử lý cả nhóm quân hết máu cùng nhịp.
 const died=kill;
 kill=function(u,src,dir){
 const live=u&&!G.over&&u.st!=='dead',result=died.apply(this,arguments);
 if(live&&u.st==='dead'&&!u.ghost){
  endings.set(G,{u,t:G.vt});
 }
 return result
 };
 function finish(set){
 if(!G.over||hatTat())return;
 const ending=endings.get(G);
 if(!ending)return;
 const age=G.vt-ending.t;
 if(age>.74)return;
 const z=.046*clamp(VFXOPT.shake)*sm(0,.16,age)*(1-sm(.29,.74,age));
 for(const axis of ['x','y']){
 const pos=ending.u[axis]-(axis==='y'?88:0);
 set(world.pivot,axis,world.pivot[axis]+(pos-world.pivot[axis])*z/(1+z));
 set(world.scale,axis,world.scale[axis]*(1+z));
 }
 }
 // Phân biệt theo gói kỹ năng, không theo lượng máu mất. Ulti giữ hitstop riêng.
 const hit=hurt;
 hurt=function(src,u,amt,o={}){
 const hp=u?.hp,kind=hitTier(src,o||{})||'normal',r=hit.apply(this,arguments);
 if(!G.skip&&ok(src)&&ok(u)&&src!==u&&hp>u.hp&&!o?.dot&&!o?.dotDamage&&!o?.burn){
 const s=get(src),d=get(u);
 if(src.d?.kind==='melee'){s.land=G.vt;s.follow=(s.follow||0)+1}
 if(u.hp<=0||kind==='ult'||u.air||u.dm?.vat||u.dm?.bay||u.frz>0){
 d.hit=-10;
 }else if(G.vt-(d.last??-10)>=.35){
 d.hit=d.last=G.vt;d.kind=kind;d.dir=Math.sign(u.x-src.x)||src.face;
 }
 }
 return r
 };
 // Split the support and stepping feet below the hips. Torso follows the hips with a separate shoulder arc.
 function legs(u,s,sp,id,step,lift,body,brace,pitch,twist,set){
  if(!sp?.visible||!sp.renderable||sp.alpha<.025||sp.parent!==u.c)return;
  const tex=sp.texture,w=tex.width,h=tex.height;
  let m=s.pool[id];
  if(!m||m.destroyed){
   m=s.pool[id]=new PIXI.MeshPlane({texture:tex,verticesX:26,verticesY:31});
   m.autoResize=false;m.visible=false;u.c.addChildAt(m,u.c.getChildIndex(sp));
  }
  m.texture=tex;m.position.copyFrom(sp.position);m.rotation=sp.rotation;m.scale.copyFrom(sp.scale);m.skew.copyFrom(sp.skew);
  m.tint=sp.tint;m.alpha=sp.alpha;m.blendMode=sp.blendMode;
  const ax=w*sp.anchor.x,ay=h*sp.anchor.y;
  const sx=Math.abs(sp.scale.x*u.c.scale.x),sy=Math.abs(sp.scale.y*u.c.scale.y);
  if(!sx||!sy)return;
  const v=m.geometry.positions;
  for(let y=0,k=0;y<=30;y++)for(let x=0;x<=25;x++){
   const a=w*x/25-ax,b=h*y/30-ay,X=a*sx,Y=-b*sy;
   const leg=1-sm(10,106,Y),upper=sm(32,170,Y),lead=sm(-26,26,X);
   const plantar=step*(.035+.965*lead);
   const lean=body+pitch*upper;
   const dx=plantar*leg+lean*(1-leg);
   // Rigid torso above the belt. The knee absorbs the change in height.
   const dy=-lift*lead*leg+brace*sm(12,82,Y)+twist*sm(68,124,Y)*X/98;
   v[k++]=a+dx/sx;v[k++]=b+dy/sy;
  }
  m.geometry.getBuffer('aPosition').update();
  set(sp,'renderable',false);set(m,'visible',true)
 }
 const prior=BQMotion.arrange;
 BQMotion.arrange=function(live,set){
 prior(live,set);
 if(G.skip)return;
 finish(set);
 for(const u of live){
  if(!ok(u)||!u.spr||!u.c.visible)continue;
  const s=get(u),heavy=['khienmay','dovat','phuthuyen','thanco'].includes(u.key),range=u.d.kind!=='melee',t=G.vt;
  if(u.ghost||u.jump||u.air||u.lao||u.apart||u.dm?.vat||u.dm?.bay||u.dm?.sink||u.st==='ult'||u.stun>0){s.step=0;s.prev=u.st;continue}
  if(u.st==='wind'&&s.prev!=='wind'){
   s.follow=0;s.active=!!u.actAnim;
   if(!s.active){s.cycle=(s.cycle+1)%3}
   s.wait=Math.max(.2,atkLen(u.S,u)*hitOf(u.S,u))
  }
  s.prev=u.st;
  const v=s.cycle,age=t-s.hit,land=t-s.land;
  const atk=['wind','strike','recover'].includes(u.st);
  if(!Number.isFinite(s.wait))s.wait=.28;const prep=u.st==='wind'?clamp(u.t/s.wait):1;
  const a=s.active?.38:1,loading=atk&&u.st==='wind'?sm(0,.52,prep)*(1-sm(.65,1,prep)):0;
  const drive=atk?(u.st==='wind'?sm(heavy?.52:.66,.98,prep):u.st==='recover'?1-sm(.015,heavy?.39:.28,u.t):1):0;
  const last=s.step,dt=Math.min(.1,Math.max(0,t-(s.draw??t-1/30)));
  s.draw=t;
  const stride=profiles[u.key]||[10,12,9];
  const goal=drive*a*(stride[v]||stride[0]);
  const ease=goal>last?(heavy?.55:.78):(heavy?.32:.49);
  s.step=last+(goal-last)*(1-Math.pow(1-ease,dt*30));
  const lift=Math.min(heavy?3:5,Math.abs(s.step-last)*.72/Math.max(.25,dt*30));
  const active=s.kind==='act',peak=active?.11:.058;
  const impact=age<(active?.35:.21)?sm(0,peak,age)*(1-sm(peak,active?.35:.21,age))*(atk?.4:1):0;
  const recoil=impact*(s.dir||1)*u.face;
  const contact=land<.24?(1-sm(.025,.22,land))*(s.follow>1?.81:1):0;
  if(!atk&&!impact&&!contact&&s.step<.35)continue;
  // Re-time only anticipation / release. Preserve both contact poses.
  const clip=u.key==='songkiem'?BQMotion.dual?.frames?.[0]:u.S?.attack?.tex;
  if(!u.actAnim&&u.an==='attack'&&clip&&atk&&v>0){
   const frame=clip.indexOf(u.spr.texture),offset=v===1?-1:1;
   const next=frame+offset;
   if(frame>1&&next>0&&next<clip.length-1&&((u.st==='wind'&&prep<.72)||(u.st==='recover'&&u.t>.15&&land>.12))){
    for(const sp of [u.spr,u.sfl,u.sp2]){
     if(!sp)continue;const j=clip.indexOf(sp.texture);if(j>=0&&clip[j+offset])set(sp,'texture',clip[j+offset])
    }
   }
  }
  const body=.51*s.step-loading*(range?2:heavy?8:5)+(heavy?3:2)*contact+recoil*(active?(heavy?5:8):(heavy?1:2));
  const pitch=range?(loading*2-drive*(heavy?9:4)+recoil*(active?9:5)):loading*(heavy?-5:-4)+drive*(heavy?4:3)+recoil*(active?(heavy?7:11):(heavy?4:7));
  const bend=loading*(range?1:heavy?6:3)+impact*(active?3:0)+drive*(v===1?3:1)*a;
  const twist=drive*(v===1?2:v===2?-2:0)*a;
  // Counter-rotate V1 at the soles to avoid a double tilt on contact.
  set(u.c,'rotation',u.c.rotation*(1-.82*Math.max(impact,drive,loading)));
  const size=1/(1-.018*loading);
  set(u.c.scale,'y',u.c.scale.y*size);
  [u.spr,u.sp2,u.sp3,u.sfl].forEach((sp,i)=>legs(u,s,sp,i,s.step,lift,body,bend,pitch,twist,set));
 }
 }
})();
