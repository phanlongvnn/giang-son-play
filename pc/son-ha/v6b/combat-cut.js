'use strict'
// V6B · Cảnh cắt mặt V3. Chỉ thay hình của hai đối tượng do combat tạo.
// Giữ bộ đếm của từng đấu sĩ, nhịp làm chậm, hoạt ảnh thân, âm thanh và vòng đời gốc.
;(()=>{
 if(!window.v6HudMounted||window.v6CutsMounted||typeof cutIn!=='function')return
 const P=PIXI, reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const fontURL=new URL('../NotoSerif-var.woff2',document.currentScript.src)
 const family='V6CutSerif'
 const font=new FontFace(family,'url("'+fontURL.href+'")',{weight:'100 900'})
 document.fonts.add(font)
 font.load().catch(error=>console.warn('Chữ tuyệt chiêu dùng phông dự phòng',error))

 // Điểm giữa hai mắt trên ảnh vuông quy về 320 px. Cột cuối là chiều rộng tranh trên sân 1920.
 const framing={
  nongbinh:[218,116,1080], khienmay:[208,121,1140], cungthu:[205,124,1110], phuthuyen:[208,115,1100],
  giaodai:[207,125,1130], lienchau:[186,75,1050], nguoinhai:[218,134,1060], songkiem:[204,128,1110],
  trongtran:[213,108,1070], thaythuoc:[205,111,1050], codong:[218,126,1080], tangnhan:[203,103,1110],
  hoaho:[210,120,1100], dovat:[220,154,1030], thanco:[204,125,1120], thanhdong:[210,118,1060]
 }
 // Chân dung riêng từng người, cùng ảnh với Phủ: v6b/portraits/512. Điểm giữa hai mắt của mặt 1..34, khung 320 px.
 const eyeAt=Object.fromEntries(Object.entries({
  nongbinh:'186,104 198,111 196,97 180,108 197,105 200,100 187,101 184,110 200,102 185,100 188,105 193,100 194,89 197,98 179,102 194,97 202,110 200,104 162,108 176,112 204,108 134,102 210,104 168,116 208,104 120,116 162,116 212,118 116,116 160,108 208,102 110,114 182,94 218,112',
  khienmay:'195,96 191,99 195,87 189,97 198,93 197,89 190,100 174,105 198,98 197,98 190,100 200,87 200,88 186,95 194,108 196,93 204,112 176,112 208,112 196,120 172,108 210,96 164,116 198,100 226,106 120,126 164,124 202,126 120,130 162,118 192,124 108,124 162,122 226,124',
  cungthu:'199,107 204,94 201,94 176,109 201,97 192,101 192,111 202,105 204,100 191,103 198,119 201,94 200,84 190,98 190,113 208,105 206,128 170,134 232,120 102,144 222,118 178,130 172,138 218,110 96,124 220,128 172,114 232,124 188,136 228,114 236,112 236,120 236,102 192,120',
  phuthuyen:'204,91 201,78 201,84 180,87 201,84 205,91 193,94 188,94 202,93 202,91 193,86 197,80 201,91 190,95 187,93 209,94 132,124 168,120 236,100 232,118 166,116 232,104 178,124 204,98 236,96 248,98 122,102 172,118 234,98 104,96 178,110 236,92 172,120 214,88',
  giaodai:'191,94 193,77 196,80 185,87 186,94 186,90 189,92 187,96 189,90 195,100 201,94 191,86 193,96 173,90 171,105 197,91 216,100 212,114 192,106 208,124 210,98 192,102 198,104 218,94 208,104 214,108 172,118 166,150 216,104 210,100 170,96 214,106 204,102 206,94',
  lienchau:'189,79 190,75 178,67 175,80 182,72 185,68 186,80 176,80 187,80 195,76 184,87 166,64 190,71 189,80 186,91 192,72 214,98 208,90 180,98 216,92 216,90 174,96 224,104 168,98 208,104 128,92 166,100 208,96 124,100 194,92 218,88 116,94 128,90 196,96',
  nguoinhai:'207,102 209,97 218,80 201,105 210,99 216,88 193,108 206,100 195,94 207,101 214,107 209,78 216,90 191,88 204,89 214,104 228,110 182,116 234,112 182,128 226,108 234,108 240,110 230,110 186,110 92,116 196,104 178,112 98,108 190,128 232,118 80,106 164,138 234,108',
  songkiem:'187,113 196,116 183,87 213,82 198,85 203,79 200,80 184,97 188,122 193,108 191,96 198,115 208,108 180,64 206,91 186,99 212,126 160,124 210,98 222,96 166,118 218,94 180,96 198,100 120,102 232,100 128,96 158,120 222,94 116,86 166,122 238,86 164,116 210,86',
  trongtran:'200,90 200,93 207,83 192,83 200,86 200,83 204,96 193,96 206,85 207,95 192,94 201,82 204,94 193,86 203,97 198,84 210,122 222,104 232,110 222,106 172,108 222,140 186,114 202,120 220,106 236,116 216,148 206,148 234,114 98,102 190,132 226,110 166,118 212,108',
  thaythuoc:'187,89 196,86 195,99 192,81 196,84 193,86 174,98 204,85 193,78 192,95 192,88 196,93 190,84 184,94 196,81 196,94 220,98 202,116 182,120 224,136 202,100 172,114 168,106 208,118 206,106 220,144 194,148 202,110 194,130 220,102 100,108 220,102 172,116 226,104',
  codong:'202,97 196,99 201,98 200,105 209,95 209,80 203,94 200,96 203,100 198,110 211,95 207,97 196,100 207,86 205,83 204,106 230,110 214,106 224,92 234,102 208,94 218,128 244,96 242,124 196,110 198,136 180,156 212,98 236,102 176,96 230,106 234,120 212,102 242,114',
  tangnhan:'187,83 187,82 191,75 164,80 186,91 192,78 183,94 184,90 186,80 188,87 186,80 190,86 196,83 176,87 187,86 193,82 192,98 160,98 198,76 216,94 158,96 200,82 160,92 196,80 126,84 208,88 122,96 164,106 216,88 198,84 160,98 120,84 158,108 190,76',
  hoaho:'205,85 203,94 202,85 184,104 209,89 197,93 195,99 198,108 209,96 204,100 200,104 191,94 209,92 175,102 189,97 210,97 232,118 204,114 222,98 230,108 214,98 202,136 230,108 228,126 204,120 144,128 170,122 152,126 118,120 172,112 114,106 178,130 220,110 122,112',
  dovat:'209,125 213,119 224,117 204,115 210,113 224,109 198,121 209,114 211,121 229,116 202,97 201,118 220,109 190,119 187,119 225,125 222,128 228,108 232,146 218,102 222,138 226,120 234,140 196,128 232,124 200,174 240,120 176,144 184,124 240,130 228,128 218,106 238,124 230,124',
  thanco:'204,95 196,95 183,89 191,96 199,108 205,80 203,89 198,92 201,110 202,107 198,114 194,94 197,100 203,90 192,86 204,108 210,132 172,132 212,100 220,118 172,122 218,106 176,124 216,114 94,120 208,100 106,100 170,124 220,114 102,100 170,124 220,100 166,124 212,96',
  thanhdong:'210,107 192,116 204,92 204,110 198,96 205,111 208,98 201,91 202,108 190,112 210,102 209,97 208,104 203,108 199,109 196,105 222,126 208,132 204,128 192,124 208,154 218,126 190,120 216,128 226,120 214,164 234,130 222,160 254,124 204,132 238,128 226,116 190,138 242,132',
 }).map(([key,list])=>[key,list.split(' ').map(p=>p.split(',').map(Number))]))
 const base=document.currentScript.src,faces=new Map()
 // Vân Du dùng chung sprite với binh chủng. Mốc mắt đo trên chân dung riêng, khung 320.
 const vdEyes={
  dovat:[217,109],thaythuoc:[194,111],phuthuyen:[214,96],nongbinh:[210,102],
  thanco:[206,101],songkiem:[207,111],khienmay:[201,105],giaodai:[184,116],
  hoaho:[210,91],trongtran:[192,106],nguoinhai:[199,95],cungthu:[205,110],
  lienchau:[188,113],codong:[198,111],tangnhan:[195,94],thanhdong:[188,101]
 }
 const faceOf=u=>u.vdPortrait||(u.bt?.bo16&&eyeAt[u.key]?.[u.bt.face-1]?u.key+(u.bt.face>1?'_'+u.bt.face:''):'')
 function loadFace(u){
  const id=faceOf(u)
  if(!id)return
  // HUD có sẵn 16 mặt đầu. Dùng lại ảnh cắt cảnh cho các mặt mới, dành ô sau dải mặt thường cho Vân Du.
  const texture=faces.get(id)
  if(texture&&u.bt?.bo16&&(u.vdPortrait||u.bt.face>16)){
   const n=u.vdPortrait?eyeAt[u.key].length+1:u.bt.face,slot='pb16_'+u.key+'_'+n
   if(u.bt.face!==n||TEX[slot]!==texture){
    TEX[slot]=texture
    u.bt.face=n
    for(const k of HUD.cards||[])if(k.u===u)k.btf=null
   }
  }
  if(faces.has(id))return
  faces.set(id,null)
  const image=new Image()
  image.src=new URL('portraits/512/'+id+'.webp',base).href
  // Giải mã ngoài luồng rồi đưa lên GPU ngay. Để tới lúc cắt mặt mới làm thì khựng 10–18 ms mỗi tuyệt chiêu.
  image.decode().catch(()=>{
   const url=new URL(image.src)
   if(!/^https?:$/.test(url.protocol))throw Error('portrait')
   url.searchParams.set('gsRetry','1')
   image.src=url.href
   return image.decode()
  }).then(()=>{
   const texture=P.Texture.from(image)
   texture.source.autoGarbageCollect=false
   faces.set(id,texture)
   if(app.renderer.gl&&!app.renderer.gl.isContextLost())app.renderer.texture.bind(texture,0)
  }).catch(()=>faces.delete(id))
  // Giữ mặt của trận này, bỏ bớt mặt của các trận trước.
  const now=new Set((HUD.cards||[]).map(k=>k.u&&faceOf(k.u)))
  for(const [old,texture] of faces)if(faces.size>20&&texture&&!old.startsWith('vd-')&&!now.has(old)){
   const slot='pb16_'+old
   if(TEX[slot]===texture)delete TEX[slot]
   faces.delete(old)
   texture.destroy(true)
  }
 }
 // Nạp ngay khi có đội hình, trước tuyệt chiêu đầu tiên. Chưa kịp nạp thì dùng tranh chung của loại quân.
 HOOK.on('hud',()=>{for(const k of HUD.cards||[])if(k.u)loadFace(k.u)})
 const gold='#f9cf80',ivory='#fff5ce'
 const ease=t=>1-(1-Math.min(1,Math.max(0,t)))**3
 function smooth(a,b,t){
  const x=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return x*x*(3-2*x)
 }
 function paint(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  return P.Texture.from(c,true)
 }
 function blend(g,x,y,X,Y,...colors){
  const grad=g.createLinearGradient(x,y,X,Y)
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
  return grad
 }
 function fill(g,color,...points){
  g.beginPath();g.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
  g.closePath();g.fillStyle=color;g.fill()
 }
 function diamond(g,x,y,r,color){fill(g,color,x-r,y,x,y-r,x+r,y,x,y+r)}
 function sprite(parent,texture,x=0,y=0){
  const s=new P.Sprite(texture)
  s.position.set(x,y);parent.addChild(s)
  return s
 }
 function group(parent){
  const c=new P.Container()
  parent.addChild(c)
  return c
 }
 function mask(parent,points){
  const m=new P.Graphics().poly(points).fill(0xffffff)
  parent.addChild(m);parent.mask=m
  return m
 }
 // Các họa tiết dùng chung trong iframe. Chỉ đổi tọa độ, tỉ lệ và alpha khi chạy.
 const strip=(...colors)=>paint(512,2,(g,w,h)=>{
  g.fillStyle=blend(g,0,0,w,0,...colors);g.fillRect(0,0,w,h)
 })
 const shades=['#0c202100','#0c20218e','#0c2021be','#0c20218e','#0c202100']
 const field=[strip('#153737','#0e2223','#081618','#0a181a','#122e30'),
              strip('#63261b','#301918','#161011','#211615','#49201c')]
 const dim=paint(2,128,(g,w,h)=>{
  g.fillStyle=blend(g,0,0,0,h,'#08171d00','#051316','#06111a','#08171d00');g.fillRect(0,0,w,h)
 })
 const rail=paint(1024,22,(g,w)=>{
  g.fillStyle='#21170f';g.fillRect(0,0,w,22)
  g.fillStyle='#09181b';g.fillRect(0,0,w,15)
  g.fillStyle=blend(g,0,0,w,0,'#aa5c24','#fff3b8','#de963d','#ffde98','#ac6b2d','#fff4be','#c78a42')
  g.fillRect(0,3,w,2);g.fillRect(0,11,w,8)
  g.fillStyle=ivory;g.fillRect(0,12,w,2)
 })
 const beam=paint(340,10,(g,w,h)=>{
  const m=g.createLinearGradient(0,0,w,0)
  for(const [x,c] of [[0,'#ffffff00'],[.11,'#fff'],[.23,'#f6ffffcf'],[.65,'#f5ffff55'],[1,'#ffffff00']])m.addColorStop(x,c)
  fill(g,m,0,h/2,w*.14,0,w,h/2,w*.11,h)
 })
 const shine=paint(128,48,g=>{
  g.translate(64,24);g.scale(64,24)
  const m=g.createRadialGradient(0,0,0,0,0,1)
  m.addColorStop(0,'#fff8d2');m.addColorStop(.15,'#ffbf5abb');m.addColorStop(1,'#ff8a2100')
  g.fillStyle=m;g.fillRect(-1,-1,2,2)
 })
 // Lưỡi tên nối với cán ở mép chân dung Cung Thủ.
 const point=paint(90,44,g=>{
  g.translate(13,22)
  g.fillStyle=blend(g,0,-9,0,9,'#fff2c9','#c5823f','#4e250c','#af6431')
  g.fillRect(-11,-9,20,18)
  for(let i=-10;i<6;i+=4)fill(g,'#4d260e',i,-8,i+1,-8,i+3,8,i+2,8)
  fill(g,blend(g,0,-14,0,12,ivory,'#f9c769','#a06728','#553218'),0,-8,15,-8,8,-19,72,0,8,19,15,8,0,8)
  g.strokeStyle='#2f1809';g.lineWidth=1.8;g.stroke()
  fill(g,ivory,6,0,13,-3,65,0,12,3)
 })
 function glint(c,x,y,w,h){
  const s=sprite(c,shine,x,y)
  s.anchor.set(.5);s.width=w;s.height=h;s.blendMode='add'
  return s
 }
 const tracks=[-139,-126,-111,-100,-89,-76,-60,-46,-25,-8,13,29,44,62,79,91,103,117,128,140]
 function runners(c,small,width){
  if(reduced.matches)return ()=>{}
  const lines=(small?[-39,-24,-14,8,27,41]:tracks).map((y,i)=>{
   const s=sprite(c,beam,0,y),seed=(61*i+17)%103,strong=i%4===1
   s.anchor.y=.5
   s.width=small?80+seed*1.22:205+seed*3.05
   s.height=small?(strong?2.1:1.36):(strong?5.3:2.2+i%3*.6)
   s.alpha=(strong?.8:.38+seed*.002)*(small?.74:1)*(window.BQVfxOpt?.lowFlash?.45:1)
   const period=width+s.width+50,phase=((i*.61803399+.18)%1)*period
   return {s,period,phase,velocity:small?640+seed*6:2130+seed*22}
  })
  return seconds=>{
   for(const {s,period,phase,velocity} of lines)s.x=(small?0:-35)+width-((seconds*velocity+phase)%period)
  }
 }

 // Đo trước để thu cả cỡ chữ cho tên dài, giữ đúng tỉ lệ dấu tiếng Việt. Cache lại texture để lần tung chiêu sau không vẽ canvas + upload GPU lại.
 const measure=document.createElement('canvas').getContext('2d')
 const letterCache=new Map()
 app.canvas?.addEventListener('webglcontextrestored',()=>{for(const v of letterCache.values())v.texture.destroy(true);letterCache.clear()})
 function lettering(u,small){
  const tr=window.parent.gsLocale?.text||(s=>s),skill=tr(u.d.ult),role=tr(u.cutName||u.d.n).toLocaleUpperCase('vi')
  const key=(small?'1|':'0|')+skill+'|'+role
  const hit=letterCache.get(key)
  if(hit&&!hit.texture.destroyed)return hit
  const max=small?408:722,base=small?47:117,space=small?'0px':'-3px'
  const face=size=>'900 '+size+'px '+family+', Georgia, serif'
  measure.font=face(base);measure.letterSpacing=space
  const size=Math.min(base,Math.floor(base*max/Math.max(1,measure.measureText(skill).width)))
  measure.font=face(size)
  const width=Math.min(max,Math.ceil(measure.measureText(skill).width))
  const span=small?Math.max(218,width):Math.max(575,width)
  const texture=paint(small?span+40:830,small?104:260,(g,w,h)=>{
   g.translate(w/2,h/2+(small?10:44))
   g.textAlign='center';g.textBaseline='alphabetic'
   if(!small){
    g.save();g.translate(0,-110)
    g.font='750 29px '+family+', Georgia, serif';g.letterSpacing='9px'
    const edge=g.measureText(role).width/2+17
    for(const sign of [-1,1]){
     const a=sign*edge,b=sign*(edge+89)
     g.fillStyle=blend(g,a,0,b,0,gold,'#f0bb5200');g.fillRect(a,-11,b-a,1.7)
     diamond(g,a,-10,4,gold);diamond(g,a+sign*15,-10,2,gold)
    }
    g.fillStyle='#ffe0a1';g.fillText(role,4,0);g.restore()
   }
   g.save();g.translate(0,(size-base)*.34)
   g.font=face(size);g.letterSpacing=space;g.transform(1,0,-.075,1,0,0)
   g.lineJoin='round';g.strokeStyle='#241405';g.lineWidth=small?3:6
   g.shadowColor='#050c0c';g.shadowBlur=10;g.shadowOffsetY=4
   g.strokeText(skill,0,0,max);g.shadowColor='transparent'
   g.fillStyle='#864521';g.fillText(skill,0,small?2:4,max)
   g.fillStyle=blend(g,0,-size*.92,0,size*.1,'#ffdb88','#ffffe4','#fff0bf','#f7bd5c','#ffdf98')
   g.fillText(skill,0,0,max);g.restore()
   // Dùng cùng họa tiết dưới tên chiêu, thu gọn ở lần kích hoạt lại.
   const y=small?21:41,r=small?6:10,half=small?1.25:2
   diamond(g,0,y,r,gold);diamond(g,0,y,r/2,'#843116')
   for(const sign of [-1,1]){
    const a=sign*(small?10:16),b=sign*(small?span:width)*.4
    if(!small)diamond(g,sign*19,y,3.6,gold)
    fill(g,blend(g,a,0,b,0,gold,'#f6be6300'),a,y-half,b,y,a,y+half)
   }
  })
  if(letterCache.size>=48){const first=letterCache.keys().next().value;letterCache.get(first)?.texture?.destroy(true);letterCache.delete(first)}
  const entry={texture,span}
  letterCache.set(key,entry)
  return entry
 }
 function title(parent,label,dir){
  const s=sprite(parent,label.texture)
  s.anchor.set(.5);s.scale.x=dir
  return s
 }
 function portrait(parent,u){
  const own=!u.cutTexture&&faces.get(faceOf(u)),general=u.cutFrame||framing[u.key]
  const [x,y]=own?(u.vdPortrait?vdEyes[u.key]:eyeAt[u.key][u.bt.face-1]):general,w=general[2]
  const face=sprite(parent,u.cutTexture||own||TEX['ult_portrait_'+u.key])
  face.anchor.set(x/320,y/320)
  return {face,w}
 }

 const shade=strip(...shades)
 // Che mép ngoài của tranh chân dung khi dải nới quá khung 16:9.
 const veil=strip('#ffffff','#ffffff00'),veils=[0x12302f,0x56231a]
 // Cửa sổ rộng hơn 16:9: phần dư mỗi bên theo đơn vị khung 1920. Dải nới ra chừng đó, chân dung và chữ giữ chỗ.
 const margin=()=>root.scale.x>0?Math.max(0,(innerWidth/root.scale.x-W)/2):0
 function full(c,u,dir,le){
  const rise=le*44/1968
  const fog=sprite(c,dim,-le,105)
  fog.width=W+2*le;fog.height=745
  const box=group(c)
  box.position.set(W/2,324);box.pivot.x=W/2;box.rotation=-.069
  const body=group(box),image=sprite(body,field[u.side],-24-le,-190)
  image.width=1968+2*le;image.height=380
  const streaks=group(body)
  streaks.x=-le
  const run=runners(streaks,false,1990+2*le)
  const dark=sprite(body,shade,941,-190)
  dark.width=821;dark.height=380
  const {face,w}=portrait(body,u)
  face.rotation=.069
  const hem=le?sprite(body,veil,0,-190):null
  if(hem){hem.width=170;hem.height=380;hem.tint=veils[u.side]}
  const heads=group(body)
  if(u.key==='cungthu'){
   sprite(heads,point,-13,-22)
   glint(heads,69,0,106,20).alpha=.58
   glint(heads,69,0,16,50).alpha=.46
   heads.rotation=.069-.164
  }
  const label=lettering(u,false),name=title(body,label,dir)
  const cx=1350+Math.max(0,label.span-560)*.36
  const star=glint(body,cx,85,128,26)
  // Chỉ mở mặt nạ. Chân dung luôn giữ tỉ lệ gốc.
  const aperture=mask(body,[-24-le,-184-rise,1944+le,-140+rise,1944+le,140-rise,-24-le,184+rise])
  const rims=[-1,1].map(j=>{
   const s=sprite(box,rail,-24-le,0)
   s.anchor.y=15/22;s.width=1970+2*le;s.scale.y=j
   return s
  })
  const reveal=mask(box,[-24,-260,1944+2*le,-260,1944+2*le,260,-24,260])
  reveal.x=-le
  return (p,seconds,still)=>{
   const open=ease((p-.023)/.16)*(1-smooth(.823,1,p))
   const m=Math.max(.001,open)
   fog.alpha=.16*open
   box.alpha=Math.min(1,open*6)
   aperture.scale.y=m
   reveal.scale.x=Math.max(.001,Math.min(1,((2180+2*le)*ease(p/.205)-31)/(1944+2*le)))
   for(let i=0;i<2;i++){
    const j=i?1:-1
    rims[i].y=j*(184+rise)*m
    rims[i].rotation=-j*Math.atan(44*m/1968)
   }
   const out=smooth(.823,1,p),z=w+32*p
   face.scale.set(z/face.texture.width)
   face.position.set(594-129*(1-ease(p/.265))+22*p+50*out,-37)
   if(hem)hem.x=face.x-face.anchor.x*z-30
   if(u.key==='cungthu'){
    const x=.36*z,y=.085*z
    heads.position.set(face.x+x*Math.cos(.069)-y*Math.sin(.069),face.y+x*Math.sin(.069)+y*Math.cos(.069))
    heads.alpha=window.BQVfxOpt?.lowFlash?.8:1
   }
   const k=ease((p-.075)/.225)
   name.x=cx+138*(1-k)+38*out
   name.alpha=k*(1-smooth(.85,1,p))
   star.alpha=still||window.BQVfxOpt?.lowFlash?0:Math.max(0,1-Math.abs(p-.385)*10)*.7
   run(seconds)
  }
 }
 const smallField=[strip('#121f1d','#0b211f','#0c2022','#173437'),
                   strip('#281a19','#261916','#311717','#582520')]
 function compact(c,u,dir,le){
  const label=lettering(u,true),delta=label.span-218
  const cx=358+delta/2,tip=526+delta
  const frame=[-5,-52,tip-45,-52,tip,0,tip-45,52,-5,52]
  const body=group(c)
  const bg=sprite(body,smallField[u.side],-5,-52)
  bg.width=tip+6;bg.height=104
  const run=runners(body,true,tip+9)
  const dark=sprite(body,shade,155,-52)
  dark.width=tip-155;dark.height=104
  const eyes=group(body)
  eyes.addChild(new P.Graphics().rect(-5,-52,235,104).fill(u.side?0x62241e:0x133336))
  const {face}=portrait(eyes,u)
  mask(eyes,[-5,-52,190,-52,227,0,190,52,-5,52])
  body.addChild(new P.Graphics().poly([190,-52,225,0,190,52,194,52,229,0,194,-52]).fill(0xf9cf80))
  const name=title(body,label,dir)
  name.x=cx
  mask(body,frame)
  c.addChild(new P.Graphics().poly(frame).stroke({color:0x26180f,width:7}).poly(frame).stroke({color:0xf3c678,width:3}))
  return (p,seconds)=>{
   const k=ease(p/.135),out=smooth(.81,1,p)
   c.position.set(-le-(tip+9)*(1-k)-102*out,159)
   c.alpha=k*(1-out)
   face.scale.set((452+9*p)/face.texture.width);face.position.set(111+5*p,0)
   name.alpha=ease((p-.015)/.14)
   run(seconds)
  }
 }

 // Engine vẫn khởi tạo chiêu, điều khiển đồng hồ và hủy các lớp khi hết thời gian.
 function mount(u,entry,small){
  const slot=small?entry.o:entry.c
  const dir=u.side?-1:1,stage=new P.Container()
  stage.label=small?'v6-repeat':'v6-cut'
  stage.eventMode='none'
  stage.position.x=u.side?W:0;stage.scale.x=dir
  const le=margin()
  // Mỗi phe một dải gọn, giữ nhịp chiêu và thời lượng do engine cấp.
  const art=group(stage),update=compact(art,u,dir,0)
  slot.v6Side=u.side
  for(const other of HUD.top.children)if(other!==slot&&other.v6Side===u.side)other.visible=false
  mask(stage,[-le,0,W+le,0,W+le,H,-le,H])
  const still=reduced.matches
  function animate(p){
   const time=still?0:p*(small?entry.life:entry.dur)
   update(still?.48:p,time,still)
   if(still)stage.alpha=smooth(0,.08,p)*(1-smooth(.88,1,p))
  }
  animate(0)
  for(const child of slot.children)child.renderable=false
  slot.position.set(0,0);slot.rotation=0;slot.alpha=1
  slot.addChild(stage)
  entry.upd=small?(_,p)=>animate(p):animate
 }
 // Bùi Khê tự gọi tenNho sau khi lắp actor, bỏ qua cutIn chung.
 // Chỉ thay phần trình bày. Giữ nguyên lượt tung chiêu và đồng hồ của actor.
 const kheFace=new Image()
 let kheTexture
 kheFace.onload=()=>{kheTexture=P.Texture.from(kheFace)}
 kheFace.src=new URL('portraits/512/bui-khe.webp',document.currentScript.src).href
 const isKhe=u=>u.key==='songkiem'&&kheTitles.includes(u.d.ult)
 const kheTitles=['Hồng Ảnh Xuyên Trận','Nhất Kiếm Định Mệnh']
 window.v6CutFont=font.loaded.catch(()=>{})
 // Dùng cùng hàm chọn nhánh với mkUnit trên bản sao, không sửa DEF hay đội thật.
 function previewUnit(f){
  const key=f.unitTypeId,u={key,d:{...DEF[key]},skillUpgrades:f.skillUpgrades}
  if(key==='songkiem'&&f.heroId==='bui-khe'){
   u.d.ult=kheTitles[f.skillUpgrades?.khe_th_ub?1:0]
  }else window.TuyetHoc?.doc(u)
  return u
 }
 window.v6CutTextures=function*(team){
  yield* smallField
  yield shade
  yield beam
  if(font.status!=='loaded')return
  for(const u of team?team.map(previewUnit):G.units){
   if(!framing[u.key]||!u.d?.ult||u.ghost)continue
   yield lettering(isKhe(u)?{d:u.d,cutName:'Bùi Khê'}:u,true).texture
  }
 }
 const engineSmall=tenNho
 tenNho=function(u){
  if(!isKhe(u)||
     !kheTexture||window.BQ_VFX_TAT||window.BQ60Bridge?.skipping||window.frameElement?.v6Fast||G.skip)
   return engineSmall.apply(this,arguments)
  const hero={key:u.key,side:u.side,d:u.d,cutName:'Bùi Khê',cutFrame:[211,112,1100],cutTexture:kheTexture}
  const c=new P.Container()
  try{
   const entry={c,t:0,dur:.95}
   mount(hero,entry,false)
   HUD.top.addChild(c)
   cuts.push(entry)
  }catch(error){
   c.destroy({children:true})
   console.warn('Giữ tên chiêu gốc Bùi Khê',error)
   return engineSmall.apply(this,arguments)
  }
 }
 const engineCut=cutIn
 cutIn=function(u){
  const count=cuts.length,fxCount=fxs.length
  const result=engineCut.apply(this,arguments)
  if(!framing[u.key]||!TEX['ult_portrait_'+u.key]||window.BQ_VFX_TAT||
    window.BQ60Bridge?.skipping||window.frameElement?.v6Fast||G.skip)return result
  try{
   if(cuts.length>count)mount(u,cuts[count],false)
   else for(let i=fxCount;i<fxs.length;i++){
    if(fxs[i].o?.bieuNgu&&fxs[i].o.parent===HUD.top){mount(u,fxs[i],true);break}
   }
  }catch(error){console.warn('Giữ cảnh tuyệt chiêu gốc',u.key,error)}
  return result
 }
 window.v6CutsMounted=true
})()
