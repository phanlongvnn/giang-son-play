// Chỉ thay lớp hiển thị và âm thanh, dùng đồng hồ của trận.
(()=>{
'use strict';
const sets=window.BQClips, starts=new WeakMap();
const name=(k,i)=>'bq13_'+k+i;
// Nới riêng ô có VFX. Giữ orig 384 để điểm neo, VFX game và bóng chân không đổi.
// Gọi Hồn: vệt quạt đi từ phải qua đỉnh đầu sang trái trong hệ tọa độ của clip.
function veQuatHon(d,j){
 const a=[.72,.98,1,1,.98,.92,.77,.55,.3,.14][j-10];
 d.save();d.globalCompositeOperation='destination-over';
 if(j===10||j===13){
  // Bo phần vải và nan quạt giao với cạnh trên.
  for(const [x,y,w,h,col] of (j===10?[[280,1,36,16,'#ead2af'],[299,-4,16,11,'#b48058']]:[[33,3,28,17,'#eed4b5'],[125,6,39,17,'#f2dfc9']])){
   d.fillStyle=col;d.beginPath();d.ellipse(x,y,w,h,0,0,Math.PI*2);d.fill()
  }
 }
 if(j===11||j===12){
  const x=j===11?229:155;
  d.save();d.translate(x,-24);d.rotate(j===11?.52:-.52);
  // Quạt giấy xòe, nan đồng và ngón tay ôm cán.
  d.lineWidth=1.3;d.strokeStyle='#9d633e';d.lineCap='round';
  d.fillStyle='#edbc8c';d.beginPath();d.ellipse(0,5,10,14,-.4,0,Math.PI*2);d.fill();d.stroke();
  for(let i=0;i<3;i++){d.beginPath();d.moveTo(-6,1+i*4);d.lineTo(2,3+i*4);d.stroke()}
  for(let i=0;i<18;i++){
   const t=-1.04+i*.116;
   d.save();d.rotate(t);d.fillStyle=i%2?'#f6e4cd':'#dfbd9a';
   d.beginPath();d.moveTo(0,-14);d.lineTo(0,-58);d.lineTo(6.9,-58);d.lineTo(1.7,-14);d.closePath();d.fill();
   d.strokeStyle='#8d5636';d.beginPath();d.moveTo(0,2);d.lineTo(0,-16);d.stroke();d.restore()
  }
  d.restore();
  const g=d.createLinearGradient(0,-37,0,6);g.addColorStop(0,'#f3dfc6');g.addColorStop(.57,'#e5bf9d');g.addColorStop(.61,'#a73722');g.addColorStop(1,'#b74730');
  d.fillStyle=g;d.beginPath();d.moveTo(j===11?131:112,4);d.quadraticCurveTo(x-45,-25,x,-26);
  d.quadraticCurveTo(x+30,-22,259,5);d.fill();
 }
 if(j>=11){
  const p=j===11?.34:j===12?.66:1;
  d.globalAlpha=a;d.lineCap='round';
  const point=t=>[184+181*Math.cos(.843+1.456*t),139-185*Math.sin(.843+1.456*t)];
  for(const [w,col] of [[3,'#fff7c9'],[10,'#ffcc73'],[19,'#ffb24e55'],[31,'#ffce7733']]){
   for(let i=0;i<36;i++){
    const t=p*i/36;d.lineWidth=w*(.97-.55*Math.pow(t/p,4));d.strokeStyle=col;
    d.beginPath();d.moveTo(...point(t));d.lineTo(...point(p*(i+1)/36));d.stroke()
   }
  }
 }
 d.restore()
}

function effectFrame(img,source,c,k,j,label){
 const x=j%6*384,y=Math.floor(j/6)*384,R=PIXI.Rectangle;
 if(k.startsWith("thanco")||k==="hoaho0"||!c.edges.includes(j))return new PIXI.Texture({source,frame:new R(x,y,384,384),label});
 const canvas=document.createElement('canvas');
 const quat=k==='codong2'&&j>=10&&j<=19;
 const pad=quat?104:k.startsWith('thanco')||k.startsWith('lienchau')?112:44;
 canvas.width=canvas.height=384+pad*2;
 const d=canvas.getContext('2d',{willReadFrequently:true});
 d.translate(pad,pad);d.drawImage(img,x,y,384,384,0,0,384,384);
 // Vẽ chớp lửa bằng các lớp màu riêng, từ đúng điểm trên từng hình.
 function flare(px,py,angle,len,r,alpha){
  d.save();d.translate(px,py);d.rotate(angle);d.globalAlpha=alpha;
  const g=d.createRadialGradient(r*.65,0,0,r*.65,0,2*r);
  g.addColorStop(0,'#fff9b7');g.addColorStop(.4,'#ffae2288');g.addColorStop(1,'#ff961000');
  d.fillStyle=g;d.fillRect(-r*1.35,-2*r,4*r,4*r);
  function ray(a,l,w,color){
   d.save();d.rotate(a);d.fillStyle=color;d.beginPath();d.moveTo(0,0);
   d.lineTo(l*.25,-w);d.lineTo(l,0);d.lineTo(l*.32,w*.78);d.closePath();d.fill();d.restore()
  }
  ray(-.26,len*.69,r*.45,'#ff9e22');ray(.31,len*.51,r*.4,'#ffbd32');
  ray(0,len,r*.7,'#ffc040');ray(-1.22,r*1.6,r*.15,'#ffe881');ray(1.15,r*1.35,r*.19,'#fff7bc');
  ray(.04,len*.82,r*.39,'#fff3a3');ray(0,len*.67,r*.24,'#fffffa');
  for(const [a,t] of [[-.45,.72],[.29,.85],[-.12,1.04]]){
   d.save();d.rotate(a);d.translate(t*len,0);ray(0,len*.08,1.6,'#ffe48b');d.restore()
  }
  d.restore()
 }
 if(k==='lienchau2'||k==='lienchau0'){
  const bx=k==='lienchau0'?295:300,by=k==='lienchau0'?112:({5:164,6:149,7:142,11:135,12:134,13:131,15:135,16:133,17:136})[j];
  d.clearRect(bx-4,by-92,388-bx,184);
  if(k==='lienchau2'){
   d.clearRect(255,by-90,45,70);d.clearRect(255,by+15,45,80);
  }
  flare(bx-5,by,j===5?.09:0,[7,13,17].includes(j)?78:129,15,[7,13,17].includes(j)?.44:.9)
 }else{
  // Nối phần VFX chạm biên bằng nét vuốt, không lấy màu từ ô kế bên.
  for(let side=0;side<4;side++){
   if(quat&&side===2)continue;
   const vertical=side<2,edge=side%2?383:0;
   const strip=d.getImageData(pad+(vertical?edge:0),pad+(vertical?0:edge),vertical?1:384,vertical?384:1).data;
   for(let a=0;a<384;a++){
    if(strip[a*4+3]<64)continue;
    let b=a;while(b<383&&strip[(b+1)*4+3]>=64)b++;
    const width=b-a+1,mid=(a+b+1)/2; a=b;
    if(width<2)continue;
    const wide=width>23;
    const r=Math.min(36,wide?width*.29:width*1.4+3);
    d.save();
    if(vertical){d.translate(side?384:0,mid);d.scale(side?1:-1,1)}
    else{d.translate(mid,side===2?0:384);d.rotate(side===2?-Math.PI/2:Math.PI/2)}
    const p=Math.floor(mid)*4,alpha=strip[p+3]/255;
    const color='rgba('+strip[p]+','+strip[p+1]+','+strip[p+2]+',';
    const g=d.createLinearGradient(0,0,r,0);
    g.addColorStop(0,color+alpha+')');g.addColorStop(1,color+(wide?.03:.32)+')');
    d.fillStyle=g;d.beginPath();d.moveTo(-.5,-width/2);
    const drift=k==='cungthu2'&&side===2?-r*.32:k==='thanco2'&&side===2?r*.75:0;
    if(wide){
     // Kéo tiếp từng dải màu của vệt quét rồi vuốt mảnh ra ngoài.
     const dist=k==='hoaho2'?38:Math.min(r,18);
     const slice=document.createElement('canvas');slice.width=1;slice.height=width;
     const dc=slice.getContext('2d'),pixels=dc.createImageData(1,width);
     pixels.data.set(strip.subarray((b+1-width)*4,(b+1)*4));
     if(side===2)for(let h=0;h<width;h++)pixels.data.set(strip.subarray((b-h)*4,(b-h+1)*4),4*h);
     dc.putImageData(pixels,0,0);
     for(let m=0;m<dist;m++){
      const q=m/dist,taper=Math.sqrt(1-q*q);
      d.globalAlpha=1-q*q;
      d.drawImage(slice,m,-width*taper/2-(k==='hoaho2'?q*q*32:0),1,width*taper)
     }
     d.restore();continue
    }
    else{d.lineTo(r,drift);d.lineTo(-.5,width/2)}
    d.closePath();d.fill();d.restore()
   }
  }
  if(quat)veQuatHon(d,j);

 }
 if(quat)return new PIXI.Texture({source:PIXI.Texture.from(canvas).source,label});
 return new PIXI.Texture({source:PIXI.Texture.from(canvas).source,orig:new R(0,0,384,384),trim:new R(-pad,-pad,canvas.width,canvas.height),label})
}


async function loadFrames(k){
 const clips=sets[k];
 // Các hướng của Phun Lửa dùng chung tiếng và cùng ô kỹ năng 0.
 const sheets=k==='hoaho'?[...clips,clips[0].up,clips[0].down,clips[0].join].filter(Boolean):clips;
 return clips.loading??=Promise.all(sheets.map(async (c,i)=>{
  const img=new Image();
  if(c.image.startsWith('clips/')&&typeof combatPacks!=='undefined')await combatPacks.assign(c.image,img);
  else img.src=c.image.startsWith('clips/')?c.image:'data:image/png;base64,'+c.image;
  await img.decode();
  // Dây cung nằm sau lớp nhân vật để bàn tay và ống tay áo vẫn che dây.
  let sheet=img;
  // Loại vật bay vẽ sẵn trong clip. Game tự vẽ đường bay theo người nhận.
  if((k==='trongtran'&&i===0)||(k==='thaythuoc'&&i===1)){
   sheet=document.createElement('canvas');sheet.width=img.width;sheet.height=img.height;
   const ctx=sheet.getContext('2d');ctx.drawImage(img,0,0);
   if(k==='trongtran'){
    // Viền tay áo và dùi thay đổi qua từng khung.
    const borders=[
     [276,97,259,107,247,123,233,134],
     [270,85,260,95,249,111,243,128,240,148],
     [274,65,263,81,258,103,240,124,240,153],
     [276,60,271,90,272,116,261,130,250,153],
     [247,80,246,125,263,154],
     [242,82,242,143,267,168],
     [248,80,250,145,270,169]
    ];
    for(let j=6;j<=18;j++){
     const b=borders[j-6]||[273,50,273,185];
     ctx.save();ctx.translate(j%6*384,Math.floor(j/6)*384);ctx.beginPath();
     ctx.moveTo(b[0],0);for(let m=0;m<b.length;m+=2)ctx.lineTo(b[m],b[m+1]);
     ctx.lineTo(384,b.at(-1));ctx.lineTo(384,0);ctx.closePath();ctx.clip();ctx.clearRect(0,0,384,210);ctx.restore()
    }
   }else{
    for(let j=17;j<=24;j++){
     const x=j%6*384,y=Math.floor(j/6)*384;
     if(j>=19)ctx.clearRect(x+266,y,118,120);
     else{
      ctx.clearRect(x+236,y,148,90);
      const r=ctx.getImageData(x+234,y+90,92,45);
      for(let p=0;p<r.data.length;p+=4)if(r.data[p+1]<r.data[p]*.5)r.data[p+3]=0;
      ctx.putImageData(r,x+234,y+90);
      // Giữ đầu gậy cùng dáng từ khung kế tiếp, phía sau dải vải.
      ctx.clearRect(x+240,y+85,29,52);
      ctx.drawImage(img,384+240,3*384+85,29,52,x+240,y+85,29,52)
     }
    }
   }
  }


  // Tách ánh lửa và tia rơi khỏi tư thế gốc.
  if(k==='thanco'){
   sheet=document.createElement('canvas');sheet.width=img.width;sheet.height=img.height;
   const ctx=sheet.getContext('2d');ctx.drawImage(img,0,0);
   const cell=(j,src=j)=>{
    ctx.setTransform(1,0,0,1,j%6*384,Math.floor(j/6)*384);
    if(src!==j){ctx.clearRect(0,0,384,384);ctx.drawImage(img,src%6*384,Math.floor(src/6)*384,384,384,0,0,384,384)}
   };
   if(i===0){
    for(const j of [8,9]){cell(j);ctx.clearRect(j===8?300:298,0,84,170);ctx.clearRect(290,0,16,34);ctx.clearRect(294,90,90,65)}
   }else if(i===1){
    // Một lượt phóng, không lặp chớp thứ hai lúc thu thế.
    for(const [j,src] of [[9,8],[10,8],[11,13],[12,13],[17,16],[18,16],[19,21],[20,21]])cell(j,src)
   }else{
    for(let j=6;j<=19;j++){
     cell(j,j<=13?7:j);
     const edge=j<14?274:j===14?289:j===15?309:328;
     ctx.clearRect(edge,0,384-edge,384);
     ctx.clearRect(247,110,137,274);
     if(j===14)ctx.clearRect(254,58,130,56);
     if(j===15)ctx.clearRect(279,63,105,50);
     if(j>=14){ctx.clearRect(216,264,168,120);ctx.drawImage(img,384+216,1152+264,168,120,216,264,168,120)}
     if(j>=14)ctx.clearRect(230,275,154,109)
    }
   }
  }

  // Ô số 7 có sẵn một mũi tên bay trước nhịp bắn thật.
  if(k==='lienchau'&&i===1){
   sheet=document.createElement('canvas');sheet.width=img.width;sheet.height=img.height;
   const ctx=sheet.getContext('2d');ctx.drawImage(img,0,0);
   ctx.clearRect(384,384,384,384);ctx.drawImage(img,768,384,384,384,384,384,384,384)
  }
  if(k==='lienchau'&&i===2){
   // Dùng phần đầu nỏ sạch cho cả loạt. Chớp duy nhất do tenBay vẽ.
   sheet=document.createElement('canvas');sheet.width=img.width;sheet.height=img.height;
   const ctx=sheet.getContext('2d');ctx.drawImage(img,0,0);
   for(let j=5;j<=19;j++){
    const x=j%6*384,y=Math.floor(j/6)*384;
    ctx.clearRect(x+228,y,156,384);ctx.drawImage(img,3*384+228,384,156,384,x+228,y,156,384)
   }
   c.edges=[]
  }
  if(c.strings){
   sheet=document.createElement('canvas');sheet.width=img.width;sheet.height=img.height;
   const ctx=sheet.getContext('2d');ctx.drawImage(img,0,0);
   ctx.globalCompositeOperation='destination-over';ctx.strokeStyle='rgba(63,42,28,.78)';
   ctx.lineWidth=1.25;ctx.lineJoin='round';ctx.lineCap='round';
   c.strings.forEach((points,n)=>{
    if(!points)return;
    const x=n%6*384,y=Math.floor(n/6)*384;
    ctx.beginPath();ctx.moveTo(x+points[0],y+points[1]);
    for(let m=2;m<points.length;m+=2)ctx.lineTo(x+points[m],y+points[m+1]);
    ctx.stroke()
   })
  }
  if(k==='dovat'&&i===1)sheet=xoaVetVat(sheet);
  const source=PIXI.Texture.from(sheet).source;
  c.frames=c.cell?Array.from({length:c.count},(_,j)=>new PIXI.Texture({source,
   frame:new PIXI.Rectangle(j%c.cols*c.cell,Math.floor(j/c.cols)*c.cell,c.cell,c.cell),label:name(k,i)+'_'+j})):
   Array.from({length:32},(_,j)=>effectFrame(sheet,source,c,k+i,j,name(k,i)+'_'+j));
  delete c.image;
 })).catch(e=>console.warn('Dùng hình dự phòng',k,e));
}
const oldLoad=BQArt.load;
// Clip chưa nạp (không có trong ?can) thì nạp tệp dong-tac-<loại>.js khi trận cần.
const clipScripts={};
const clipScript=k=>clipScripts[k]??=new Promise((ok,no)=>{
 const s=document.createElement('script');s.src='dong-tac-'+k+'.js';s.onload=ok;
 s.onerror=()=>{delete clipScripts[k];no(Error('Không tải được dong-tac-'+k+'.js'))};document.head.append(s)
});
let soundCtx=null;
BQArt.load=async function(k){
 const base=oldLoad.call(this,k);
 if(!sets[k]&&window.BQClipFiles?.includes(k)){
  await clipScript(k).catch(e=>console.warn('Dùng hình dự phòng',k,e));
  if(sets[k]&&soundCtx)clipSound(soundCtx,k,sets[k])
 }
 if(sets[k])await loadFrames(k);
 return base
};
BQMotion.tenReady=Promise.all(Object.keys(sets).filter(BQArt.wants).map(loadFrames));
const oldSound=BQMotion.loadMonkSound;
BQMotion.loadMonkSound=async function(ctx){
 const old=oldSound.call(this,ctx);
 soundCtx=ctx;
 for(const [k,clips] of Object.entries(sets))clipSound(ctx,k,clips);
 await old;
};
function clipSound(ctx,k,clips){
 clips.forEach((c,i)=>{
  c.sound??=ctx.decodeAudioData(Uint8Array.from(atob(c.audio),x=>x.charCodeAt(0)).buffer).then(buf=>{
   c.played=0;
   BQAmThanh.AM[name(k,i)]={cach:.03,g:[.56,.62,.78][i],f:B=>{
    const s=ctx.createBufferSource();B.src=s;s.buffer=buf;s.connect(B.out);s.start(B.t0);
    B.end=B.t0+buf.duration;c.played++
   }};
   if(i===2&&(k==='thanhdong'||k==='thaythuoc')){
    // Hai Thầy: clip ult mềm -> to hơn 1,6 lần; lúc cast phát trước 0,32 s đầu clip làm tiếng báo (clip đầy đủ vẫn phát ở điểm phát lực).
    BQAmThanh.AM[name(k,i)].g=1.25;
    const len=Math.min(.32,buf.duration);
    BQAmThanh.AM['bq13_'+k+'Cast']={cach:.3,g:1.1,f:B=>{
     const s=ctx.createBufferSource(),g=ctx.createGain();B.src=s;s.buffer=buf;s.connect(g);g.connect(B.out);
     B.end=B.t0+len;g.gain.setValueAtTime(1,B.t0);g.gain.setValueAtTime(1,B.end-.1);g.gain.linearRampToValueAtTime(0,B.end);
     s.start(B.t0,0,len)
    }}
   }
   if(k==='hoaho'&&i===0){
    // Đoạn gió lửa bắt đầu khi cúi xong. Cắt tiếng khi chiêu bị ngắt.
    BQAmThanh.AM[name(k,i)]={cach:.03,g:2.6,f:B=>{
     const u=c.owner,s=ctx.createBufferSource(),g=ctx.createGain();
     c.owner=null;const speed=B.modern?1:Math.max(.25,G.speed||1),len=3/speed;
     B.src=s;s.buffer=buf;s.playbackRate.value=speed;s.connect(g);g.connect(B.out);
     B.end=B.t0+len;g.gain.setValueAtTime(0,B.t0);g.gain.linearRampToValueAtTime(1,B.t0+.018);
     g.gain.setValueAtTime(1,B.end-.06);g.gain.linearRampToValueAtTime(0,B.end);
     s.start(B.t0,.67,3);c.played++;
     if(u){
      const cut=()=>{const now=ctx.currentTime;g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(0,now,.01);s.stop(now+.055)};
      u.hhCut=cut;s.onended=()=>{if(u.hhCut===cut)u.hhCut=null}
     }
    }}
   }
   if(k==='dovat'&&i===2){
    // Bỏ tiếng đá mở màn. Hai đoạn còn lại bắt theo sự kiện giữ và quật.
    const cue=(start,duration)=>({cach:.03,g:.82,f:B=>{
     const s=ctx.createBufferSource(),g=ctx.createGain();B.src=s;s.buffer=buf;s.connect(g);g.connect(B.out);
     B.end=B.t0+duration;g.gain.setValueAtTime(0,B.t0);g.gain.linearRampToValueAtTime(1,B.t0+.005);
     g.gain.setValueAtTime(1,B.end-.04);g.gain.linearRampToValueAtTime(0,B.end);
     s.start(B.t0,start,duration);c.played++
    }});
    BQAmThanh.AM[name(k,i)]=cue(.405,.62);BQAmThanh.AM.vatImpact=cue(2.47,1.04)
   }
   if(k==='nguoinhai'&&i===0){
    // Hai âm cắt có sẵn trong WAV, đặt lại theo nhịp mô phỏng thay vì phát liền.
    const slice=(from,to)=>{const a=Math.round(from*buf.sampleRate),n=Math.round((to-from)*buf.sampleRate);
     const clip=ctx.createBuffer(1,n,buf.sampleRate),y=clip.getChannelData(0),x=buf.getChannelData(0);
     for(let j=0;j<n;j++)y[j]=x[a+j]*Math.min(1,j/(buf.sampleRate*.002),(n-1-j)/(buf.sampleRate*.011));
     return clip};
    const back=slice(.105,buf.duration);
    buf=slice(0,.105);
    const id='bq13_nguoinhaiReturn';BQAmThanh.mixer.measure(id,back);
    BQAmThanh.AM[id]={cach:.03,g:.63,f:B=>{
     const s=ctx.createBufferSource();B.src=s;s.buffer=back;s.connect(B.out);s.start(B.t0);
     B.end=B.t0+back.duration;c.played++
    }};
    BQMotion.diverReturn=u=>BQAmThanh.phat(id,{unit:u,pan:cl(u.x/W*2-1,-1,1)*.55,g:u.side?.8:1})
   }
   const measure=BQAmThanh.mixer.measure;
   if(k==='dovat'&&i===2){measure(name(k,i),buf,.405,.62);measure('vatImpact',buf,2.47,1.04)}
   else if(k==='hoaho'&&i===0)measure(name(k,i),buf,.67,3);
   else measure(name(k,i),buf);
   if(i===2&&(k==='thanhdong'||k==='thaythuoc'))measure('bq13_'+k+'Cast',buf,0,.32);
   c.buffer=buf;delete c.audio
  }).catch(e=>console.warn('Dùng tiếng dự phòng',k,i,e))
 });
}
if(BQAmThanh.ctx)BQMotion.loadMonkSound(BQAmThanh.ctx);
BQMotion.tenSound=u=>{
 const i=u.actPending?1:0,c=sets[u.key]?.[i];
 if(c?.frames&&c.buffer){if(u.key==='hoaho'&&!i)c.owner=u;return name(u.key,i)}
};
const oldCut=cutIn;
cutIn=function(u){
 if(sets[u.key]){
  const A=u.S?.ult,K=u.S?.K||{},kp=KULT[u.key]?.every(q=>K[q[1]]);
  const rate=A?.fps&&!A.cx&&!kp?clipLen(A)/(ULTDUR[u.key]||1.5):1;
  starts.set(u,{t:G.t,rate,beat:-1});
  if((u.key==='thanhdong'||u.key==='thaythuoc')&&sets[u.key][2]?.buffer)BQAmThanh.phat('bq13_'+u.key+'Cast',{unit:u,uuTien:1,pan:cl(u.x/W*2-1,-1,1)*.55})
 }
 return oldCut(u)
};
// Thời điểm phát lực và thu thế, tính từ đầu cut-in.
const times={thanhdong:[.65,2.45],thaythuoc:[1,2.05],trongtran:[1,1.8],
 dovat:[1.5,2.4],hoaho:[.55,2.9],thanco:[2,2.9],nguoinhai:[.43,.55],
 lienchau:[.5,3.5],codong:[1.3,1.75],cungthu:[.68,1.72]};
function ultimate(u,c){
 const k=u.key,a=starts.get(u);
 if(!a)return 0;
 const t=(G.t-a.t)/a.rate,[peak,end]=times[k];
 function sound(beat=0){
  if(a.beat>=beat)return;
  a.beat=beat;
  if(c.buffer)BQAmThanh.phat(k==='dovat'&&beat===1?'vatImpact':name(k,2),{unit:u,uuTien:1,pan:cl(u.x/W*2-1,-1,1)*.55})
 }
 const v=window.BQSkillUltArt?.state(u);
 if(k==='dovat'){
  if(!v||v.start<a.t)return 6+3*cl(t);
  if(v.impact!=null){sound(1);return 41+11*cl((G.t-v.impact)/.22)}
  sound();
  return BQSkillUltArt.gripFrame(v)
 }
 if(k==='lienchau'&&v&&v.start>=a.t){
  if(v.end!=null)return 18+9*sm(0,.145,G.t-v.end);
  const e=G.t-v.start;sound(Math.floor(e/.8));return 6+(e%.8)*15
 }
 if(k==='cungthu'){
  // Dây bật ở ô 11. Thu hết đến ô 31 trước khi hết 1,75 giây.
  if(t>=peak)sound();
  return t<peak?Math.min(10,10*t/peak):11+20*sm(peak,end,t)
 }
 if(t>=peak-.025)sound();
 if(k==='hoaho'&&t>=peak)return t<2.5?12+3*cl((t-peak)/1.95):15+6*cl((t-2.5)/.4);
 return pose(c,t<peak?cl(t/peak):1+cl((t-peak)/(end-peak)))
}
function pose(c,q){
 const [wind,hit,end]=c.keys;
 if(q<.65)return wind*q/.65;
 if(q<1)return wind+(hit-wind)*(q-.65)/.35;
 return hit+(end-hit)*(q-1)
}
// Đoạn cuối chỉ thay hình. Khi có lệnh mới, nhường ngay cho hành động đó.
const rest=new WeakMap();
function paintRest(u,clip,j){
 const tex=(clip.tex||clip.frames)?.[j];
 if(!tex)return false;
 const p=clip.pivot||clip;
 for(const o of [u.spr,u.sfl,u.sp2]){
  o.texture=tex;o.anchor.set(p.x,p.y);o.scale.set(u.sk*clip.rel)
 }
 u.sp2.alpha=u.sp3.alpha=u.xf=0;
 return true
}
function finishPose(u,clips){
 const last=rest.get(u);
 if(!last)return false;
 const dive=last.ult&&u.key==='nguoinhai'&&u.dm?.sink&&!u.dm.sink.nguoc&&u.apart==='solo';
 const elapsed=G.t-last.t;
 if(u.st!=='idle'||u.an!=='idle'||u.stun>0||u.ghost||u.holdFrame||u.dm?.bay||u.dm?.vat||
    (u.dm?.sink&&!dive)||elapsed<0||elapsed>.32){
  rest.delete(u);return false
 }
 u.sp3.alpha=u.xf=0;
 if(u.key==='nguoinhai'){
  // Kéo Xuống Nước trả trạng thái idle ngay khi bắt đầu chìm.
  // Chỉ nối hình của người tung. Mặt nạ và đồng hồ của vũng vẫn do sink quản lý.
  const start=last.ult ? .14 : 0;
  if(elapsed<start){
   const j=Math.round(lerp(last.frame,22,elapsed/start));
   return paintRest(u,clips[2],j)
  }
  const j=Math.floor((elapsed-start)/.035);
  if(j<5&&u.S.active?.tex?.[18])return paintRest(u,u.S.active,14+j)
 }else if(last.ult&&elapsed<.09){
  return paintRest(u,clips[0],17)
 }
 rest.delete(u);return false
}
// Người Nhái với tới địch bằng bước chân có sẵn trong clip, không kéo hình (kéo hình làm trượt cả hai chân).
// Chọn một lần lúc lấy đà: địch ngoài tầm tay thì chùng chân bước tới, địch sát thì chém tại chỗ.
const lunges=new WeakMap();
function diverLunge(u,c){
 const last=lunges.get(u);
 if(last&&!(u.st==='wind'&&(last.st!=='wind'||u.t<last.t))){last.st=u.st;last.t=u.t;return last.far}
 // 105: từ chân neo tới tay trước ở ô 8 của clip 0. 28: nửa thân địch.
 const reach=105*u.sk*c.rel*viewScale(u.y)*.795+28*scaleAt(u.tgt?.y??u.y);
 const far=!!u.tgt&&(u.tgt.x-u.x)*u.face>reach;
 lunges.set(u,{far,st:u.st,t:u.t});
 return far
}
// Cung Thủ dùng trọn một thế từ nâng cung đến hạ cung, kể cả Tên Chỉ Điểm.
// Bộ attack nạp từ ô 5 đến 29, mũi tên rời dây ở ô gốc 21. Mưa Tên dùng ô 18
// của bộ ult. Đổi hình theo mốc phát tên của trận, không đổi đồng hồ hay VFX.
// Tấm gốc cắt cánh trên và dây ở y=0. Mỗi hàng ghi điểm dây, gỗ,
// hoành độ tai cung và độ cao cần bù (px), theo số ô gốc 384, trước FIX.
const bowEdges=[
 {9:[317,328,326,5],10:[291,317,297,16],11:[274,316,284,23],12:[267,315,279,27],
  13:[256,313,271,28],14:[246,312,264,29],15:[239,309,260,29],16:[236,308,258,30],
  17:[233,306,257,30],18:[232,306,257,30],19:[232,306,257,30],20:[242,308,263,30],
  21:[284,313,286,29],22:[284,313,286,29],23:[285,313,288,28],24:[288,307,291,21],25:[294,306,297,12]},
 {6:[310,316,315,4],7:[272,296,276,17],8:[247,288,252,37],9:[231,285,232,55],
  10:[216,283,219,69],11:[204,281,212,78],12:[204,281,212,78],13:[192,281,207,82],
  14:[184,280,204,85],15:[179,279,203,86],16:[178,279,203,86],17:[178,279,203,86],
  18:[233,279,192,87],19:[233,280,192,87],20:[233,280,192,87],21:[233,280,192,87],
  22:[233,280,192,87],23:[236,281,210,71],24:[246,283,235,42],25:[279,284,280,11]}
];
const bowTips=new WeakMap(),bowLayers=new WeakMap();
function bowTip(tex,ult){
 if(!tex||bowTips.has(tex)||tex.width!==384||tex.height!==384)return;
 const f=tex.frame,n=f.y/384*6+f.x/384,edge=bowEdges[+ult][n];
 if(!edge)return;
 const [string,wood,x,h]=edge,y=-h,sy=ult&&n>=18&&n<=21?5:n===9&&!ult?9:2;
 // Chỉ vẽ phần bên ngoài ô một lần, dùng lại cho hai phe. Không chép cả tấm nhân vật.
 const canvas=document.createElement('canvas'),left=Math.min(string,x)-9,top=y-8;
 canvas.width=(ult&&n>=9&&n<=17?424:wood+15)-left;canvas.height=sy+6-top;
 const d=canvas.getContext('2d');
 d.translate(-left,-top);d.lineCap='round';d.lineJoin='round';
 function ink(c,w){d.lineWidth=w;d.strokeStyle=c;d.stroke()}
 d.beginPath();d.moveTo(string+(string-x)*sy/h,sy);d.lineTo(x,y);
 ink('#472e20',2.1);
 const dx=wood-x,bulge=ult ? .19 : .035;
 d.beginPath();d.moveTo(wood+1,2);
 d.bezierCurveTo(wood+bulge*dx,y*.56,x+dx*.16,y*.65,x,y);
 const w=ult&&h>50?10:6.5;
 ink('#462615',w);
 const g=d.createLinearGradient(x,y,wood,0);
 g.addColorStop(0,'#764524');g.addColorStop(.38,'#c1894f');g.addColorStop(1,ult?'#704728':'#623923');
 ink(g,w*.64);ink('#e0ad72',1.15);
 d.beginPath();d.moveTo(x+1,y+1);d.lineTo(x-1,y-3);ink('#462918',3.6);
 // Khi giương lên cao, cán tên cũng vượt qua mép trên trước lúc nhả dây.
 if(ult&&n>=9&&n<=17){
  const [ax,angle,len]=[[383,.31,25],[298,.41,92],[282,.47,105],[282,.47,105],
   [272,.56,108],[270,.59,100],[268,.63,94],[268,.63,94],[268,.63,94]][n-9];
  d.save();d.translate(ax,0);d.rotate(-angle);d.beginPath();d.moveTo(-3,0);d.lineTo(len,0);
  ink('#53321e',4.5);ink('#ab7041',2.3);
  d.beginPath();d.moveTo(len+11,0);d.lineTo(len-3,-4);d.lineTo(len-1,0);d.lineTo(len-3,4);
  d.closePath();d.fillStyle='#514234';d.fill();d.restore()
 }
 const texture=PIXI.Texture.from(canvas);texture.label='cungthu-noicung';
 bowTips.set(tex,{texture,left,top})
}
// Vẽ dưới tranh gốc và đi theo hàng đỉnh trên cùng của lưới khi vai ngả.
// Chỉ hiện trong đúng lượt render đang dùng ô cung bị cắt.
const arrangeBow=BQMotion.arrange;
BQMotion.arrange=function(live,set){
 // Chừa khe nhỏ cố định trên đầu cung. Nâng thêm khi giương Mưa Tên trước bước xếp HUD.
 if(!G.skip)for(const u of live){
  if(u.key!=='cungthu'||u.ghost||!u.bar?.visible||!u.sk)continue;
  const cast=u.st==='ult'&&starts.get(u);
  const t=cast?(G.t-cast.t)/cast.rate:0,lift=sm(.09,.42,t)*(1-sm(1.24,1.62,t));
  set(u.bar,'y',u.bar.y-(16+76*lift)*u.sk*Math.abs(u.c.scale.y))
 }
 arrangeBow(live,set);
 if(G.skip)return;
 for(const u of live){
  if(u.key!=='cungthu'||u.ghost||!u.c.visible)continue;
  const sp=u.spr,tip=sp?.visible&&bowTips.get(sp.texture);
  if(!tip||sp.parent!==u.c)continue;
  let layer=bowLayers.get(u);
  if(!layer||layer.destroyed){
   layer=new PIXI.Sprite(tip.texture);layer.visible=false;u.c.addChildAt(layer,0);bowLayers.set(u,layer)
  }
  const mesh=!sp.renderable&&u.c.children[u.c.getChildIndex(sp)-1];
  // Lưới 26 × 31 của legs. Lấy cao độ tại cột 18, gần chỗ nối gỗ nhất.
  const v=mesh?.geometry?.positions;
  if(!sp.renderable&&(!mesh?.visible||mesh.texture!==sp.texture||!v||v.length<38))continue;
  const dx=v?v[0]:-384*sp.anchor.x,dy=v?v[37]:-384*sp.anchor.y;
  layer.texture=tip.texture;layer.tint=sp.tint;layer.alpha=sp.alpha;
  layer.position.copyFrom(sp.position);layer.scale.copyFrom(sp.scale);
  layer.pivot.set(-dx-tip.left,-dy-tip.top);
  layer.rotation=sp.rotation;
  set(layer,'visible',true)
 }
};

function archerPose(u,q,ult){
 const A=ult?u.S.ult:u.S.attack,release=ult?18:16;
 if(!A?.tex?.[release])return false;
 const j=q<1?Math.round((release-1)*q):release+Math.round((A.tex.length-1-release)*sm(1,2,q));
 bowTip(A.tex[j],ult);
 return paintRest(u,A,j)
}
const joined=new Set(["cungthu","lienchau","tangnhan","songkiem"]);
const actionPose=new Set(["attack","active","ult","ultVisual"]);
const prior=sprFrame;
sprFrame=function(u,dt){
 const previous=u.an,previousTex=u.spr?.texture;
 prior(u,dt);
 // Khung nối đã khép chân. Không giữ thêm dáng cũ trên nền idle.
 if(u.hhReturn){
  if(u.an==='idle')u.xf=u.sp3.alpha=0;
  u.hhReturn=false
 }
 const clips=sets[u.key];
 // Không hòa thêm bóng của đòn cũ lên những khung đã nối về thế nghỉ.
 // Liên Châu hạ tay khi trạng thái đã là recover, vì vậy cần kiểm cả ảnh trước.
 const lowered=u.key==='lienchau'&&clips?.[2]?.frames?.includes(previousTex);
 if(joined.has(u.key)&&(actionPose.has(u.an)||u.an==='idle'&&(actionPose.has(previous)||lowered))){
  u.xf=u.sp3.alpha=0
 }
 if(rest.has(u)){
  const slam=u.key==='dovat'&&window.BQSkillUltArt?.state(u)?.impact;
  if(!(typeof slam==='number'&&G.t-slam<=.3)&&finishPose(u,clips))return
 }
 if(!clips||u.ghost||u.st==='dead'||u.holdFrame||u.dm?.bay||u.dm?.sink||u.dm?.vat&&u.key!=='dovat')return;
 const state=window.BQSkillUltArt?.state(u);
 const release=state&&(state.impact!=null&&G.t-state.impact<=.3||state.end!=null&&G.t-state.end<.15);
 const ult=u.st==='ult'||u.dm?.vat?.chu&&state||release;
 if(u.dm?.vat&&!u.dm.vat.chu)return;
 if(!ult&&!['wind','strike','recover'].includes(u.st))return;
 // Đòn thường Đô Vật giữ hình gốc của sprFrame, tránh vòng sáng in sẵn ở clip 0.
 if(u.key==='dovat'&&!ult&&!u.actAnim&&u.an==='attack')return;
 let c=clips[ult?2:u.actAnim?1:0];
 if(!c.frames)return;
 let frame;
 if(ult){
  frame=ultimate(u,c);
  if(u.key==='cungthu'&&archerPose(u,frame<11?frame/11:1+(frame-11)/20,true))return
 }
 else{
  const T=atkLen(u.S,u),h=hitOf(u.S,u);
  const q=u.st==='wind'?cl(u.t/(T*h)):1+cl((u.t/T+(u.st==='recover'?.1:0))/(1-h));
  if(u.key==='cungthu'&&archerPose(u,q,false))return;
  frame=pose(c,q);
  if(u.key==='lienchau'){
   if(q<.35)frame=c.keys[0]*.35/.65*sm(.12,.35,q);
   if(q>1.57)frame=lerp(pose(c,1.57),u.actAnim?23:24,sm(1.57,1.95,q))
  }
  if(u.key==='hoaho'&&!u.actAnim){
   const dir=u.st==='wind'?SK.hoaho.noi.huong(u,u.tgt):u.hhHuong;
   if(c[dir]?.frames)c=c[dir];
   // Ba hướng Turbo dùng chung idle A ở đầu và cuối, bỏ các ô đứng lặp.
   const [start,end,last]=c.channel;
   u.hhReturn=true;
   if(u.st==='strike'){
    const t=u.hhPhun?cl((G.t-u.hhPhun.start)/3):0;
    frame=lerp(start,end,t)
   }else if(u.st==='wind'){
    frame=lerp(c.begin,start,sm(.03,.48,u.t))
   }else{
    frame=lerp(end,last,sm(.015,.46,u.t))
   }
  }
  if(u.key==='nguoinhai'&&!u.actAnim&&clips[1].frames){
   const A=u.S.attack,second=(A.hitFrames?.[1]??21)/(A.n-1);
   const p=h+(q-1)*(1-h);
   const progress=cl((p-second)/(1-second));
   if(diverLunge(u,c)){
    // Chân sau trụ, chân trước bước. Chém tới ở ô 10, vung ngược ở ô 17 rồi rút chân về.
    c=clips[1];
    if(q<=1)frame=10*q;
    else if(p<second)frame=10+6*cl((p-h)/(second-h));
    else frame=17+6*sm(.12,1,progress)
   }else{
    // Hai chân đứng yên. Chém ngang ở ô 8, hất ngược ở ô 11. Bỏ ô 7, 9, 10 vì có chớp vẽ sẵn.
    if(q<=1)frame=q>.93?8:Math.min(6,Math.round(q*7));
    else frame=p<second?8:11+7*sm(.12,1,progress)
   }
  }
 }
 if(!Number.isFinite(frame))return;
 if(u.key==='nguoinhai'){
  if(!ult&&u.actAnim&&frame>16)frame=16+(frame-16)*1.5;
  if((ult&&frame>=10)||(!ult&&u.st==='recover'&&frame>=18))rest.set(u,{t:G.t,ult,frame:Math.round(frame)})
 }else if(u.key==='dovat'){
  // Giữ mốc ghì và quật. Khi hai chân còn mở, thu hai tay trước khi đứng thẳng.
  if(ult&&state?.impact!=null){
   const e=G.t-state.impact;
   if(e>.22){
    c=clips[1];
    frame=e<.26?4:1
   }
  }
  if(u.st==='recover'||state?.impact!=null)rest.set(u,{t:G.t,ult:ult&&state?.impact!=null})
 }
 const tex=c.frames[Math.round(frame)];
 for(const o of [u.spr,u.sfl,u.sp2]){
  o.texture=tex;
  if(u.key==="codong"&&ult&&tex.width===592)o.anchor.set((384*c.x+104)/592,(384*c.y+104)/592);
  else o.anchor.set(c.x,c.y);
  o.scale.set(u.sk*c.rel)
 }
 u.sp2.alpha=u.sp3.alpha=0
};
})();

// Bắt Bò: xóa vệt chém vẽ sẵn trong ảnh động tác khi nạp, giữ nguyên ô và nhãn.
function xoaVetVat(img){
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
 const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
 for(let j=5;j<=16;j++){
 const x=j%6*384,y=Math.floor(j/6)*384,pix=g.getImageData(x,y,384,384),d=pix.data;
 for(let p=0;p<d.length;p+=4){
 if(!d[p+3])continue;
 const r=d[p],a=d[p+1],b=d[p+2],u=p/4%384,v=(p/1536)|0;
 if(j<12&&v<168)continue; if((j===13&&u>286&&v>58)||(j===14&&u>280&&v>47)||(j===15&&u<84)||(j===16&&u<86)){d[p+3]=0;continue}
 if(j>11&&u<190&&j<14&&v>50&&v<218)continue;
 if((r-a<41&&a>121&&b>102&&r-b<121)||(r>237&&a>211&&b>135)){
 d[p+3]*=j>=12?.004:.055
 }
 }
 g.putImageData(pix,x,y)
 }
 return c
}
