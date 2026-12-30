'use strict'
// V6B presentation only. The stock HUD keeps its own hit targets, shortcuts,
// portrait masks, shake, glow, status drawings and feedback for spending rage.
;(()=>{
 if(typeof HOOK==='undefined'||window.v6HudMounted)return
 window.v6HudMounted=true
 // Tab và X cùng đi qua bộ xử lý phím của HUD để giữ phản hồi âm thanh.
 window.v6SpeedTab=e=>{
  if(e.key!=='Tab'||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing)return
  if(e.target.closest?.('input,textarea,select,[contenteditable="true"]')||document.querySelector('dialog[open]'))return
  const frame=window.frameElement,arena=frame?.closest('#combat')
  if(!arena||arena.hidden||arena.classList.contains('arriving')||frame.v6Fast||arena.ownerDocument.querySelector('dialog[open]'))return
  if(!window.BQ60Bridge?.startedToken||!G||G.menu||G.paused||G.over||G.endPh||G.skip||G.intro>0)return
  e.preventDefault()
  if(!e.repeat)window.uiKey({code:'KeyX'})
 }
 window.addEventListener('keydown',window.v6SpeedTab,true)

 const marks=new WeakMap()
 function mount(k){
  const halo=new PIXI.Graphics(),ink=new PIXI.Graphics(),rim=new PIXI.Graphics()
  k.c.addChildAt(halo,k.c.getChildIndex(k.base))
  k.c.addChildAt(rim,k.c.getChildIndex(k.base))
  k.c.addChildAt(ink,k.c.getChildIndex(k.base))
  k.base.visible=false
  let keys
  if(k.me){
   const cap=k.c.children.at(-1)
   if(cap?.children?.[1]?.text){
    keys=cap
    cap.children[0].visible=false
    cap.addChildAt(new PIXI.Graphics().poly([-16,-10,-10,-16,10,-16,16,-10,16,10,10,16,-10,16,-16,10])
     .fill(0x0d2124).stroke({color:0xe6bd77,width:2}),0)
    cap.children[2].style.fill=0xffedcb
   }
  }
  const m={halo,ink,rim,keys,lift:0}
  marks.set(k,m)
  return m
 }
 HOOK.on('hud',()=>{
  if(!HUD.cards?.length)return
  const now=performance.now()
  for(const k of HUD.cards){
   if(!k.base)continue
   const mark=marks.get(k)||mount(k),{halo,ink,rim,keys}=mark,u=k.u,dead=u.st==='dead',manual=k.me&&!G.auto
   const cost=u.d.cost||100,full=!dead&&u.rage>=cost,R=k.R
   if(keys)keys.visible=manual&&!dead
   if(k.glow)k.glow.visible=false
   k.c.alpha=dead?.48:1
   const readyManual=manual&&full
   const targetLift=readyManual?-8:0
   mark.lift+=(targetLift-mark.lift)*.22
   if(Math.abs(targetLift-mark.lift)<.15)mark.lift=targetLift
   k.c.y=k.y+mark.lift
   if(readyManual){
    const pulse=.55+.45*Math.sin(now*.0085)
    k.c.scale.set(1.03+.025*pulse)
    halo.visible=true
    halo.clear()
     .circle(0,0,R+13+3*pulse).stroke({color:0xffd866,width:5,alpha:.22+.24*pulse})
     .circle(0,0,R+9).stroke({color:0xfff1b8,width:2.4,alpha:.62+.35*pulse})
   }else{
    halo.visible=false
    if(!manual)k.c.scale.set(k.me?.94:.9)
    else k.c.scale.set(1)
   }

   // Invalidate only when the visible fill moves, even during gradual regeneration.
   const w=k.bw-6,y=R+8,hp=Math.round(w*cl(u.hp/u.max))
   const rage=Math.round(w*cl(u.rage/cost)),extra=manual?Math.round(w*cl(u.rage/cost-1)):0
   // Máu và nộ đổi liên tục. Viền tròn chỉ đổi khi đầy nộ, đổi điều khiển hoặc gục.
   const redraw=mark.full!==full||mark.dead!==dead||mark.manual!==manual
   if(!redraw&&mark.hp===hp&&mark.rage===rage&&mark.extra===extra)continue
   Object.assign(mark,{hp,rage,extra,full,dead,manual})
   const side=k.me?0x54dcb9:0xf57455,edge=dead?0x887b68:full?0xffdb71:0xc69755
   if(redraw){
    rim.clear().circle(0,0,R+3).stroke({color:0x09171a,width:10})
     .circle(0,0,R+2).stroke({color:dead?edge:full?0xffc54c:side,width:4})
     .circle(0,0,R+6).stroke({color:edge,width:2})
    if(full){
     rim.poly([-15,-R-5,0,-R-17,15,-R-5,0,-R+1]).fill(edge)
     rim.poly([-6,-R-7,0,-R-13,6,-R-7,0,-R-3]).fill(0x993317)
     if(manual)rim.circle(0,0,R+9).stroke({color:0xffebaf,width:2})
    }
   }
   ink.clear()
   if(dead)continue
   const x=-w/2
   ink.rect(x-3,y-3,w+6,26).fill(0x0a1518).stroke({width:1.6,color:edge})
   ink.rect(x,y,w,10).fill(0x3f2b25).rect(x,y+13,w,7).fill(0x463c29)
   if(hp)ink.rect(x,y,hp,10).fill(hp<w*.25?0xff5036:side).rect(x,y,hp,3).fill({color:0xffffff,alpha:.42})
   if(rage)ink.rect(x,y+13,rage,7).fill(full?0xffdd66:0xd5a556)
   if(extra)ink.rect(x,y+17,extra,3).fill(0xfffbe1)
  }
 })
})()

// V6B display layer. All hit tests and callbacks belong to the engine.
// Positions are read from its existing 1920 x 1080 stage and button rectangles.
;(()=>{
 const tr=window.parent.gsLocale?.text||(s=>s)
 if(!window.v6HudMounted)return
 // Translate before PIXI measures the floating skill label.
 const english=()=>window.parent.document.documentElement.lang==='en'
 const teamName=sd=>sd&&/^(Phủ |Võ đường )/.test(PHU[sd])?tr(PHU[sd]):PHU[sd]
 const statusLabels=new Map(Object.entries({
  'CHOÁNG':'STUN','KHIÊN':'SHIELD','CHÁY':'BURN','CHẬM':'SLOW','YẾU':'WEAKEN',
  'PHÁ GIÁP −30':'ARMOR −30','HĂNG':'FURY','HỒI':'REGEN','KHIÊU KHÍCH':'TAUNT',
  'ĐÁNH DẤU':'MARKED','GHIM':'PINNED','LỘC':'BLESSING','ĐỠ GẠT':'PARRY',
  'CHẮN TÊN':'ARROW BLOCK','BÙA YẾU':'HEX','CẢN BƯỚC':'HINDERED',
  'DẤU SÓNG':'WAVE MARK','GIỮ CHÂN':'ROOTED','QUYẾT TỬ':'LAST STAND'
 }))
 const drawNumber=num
 num=(x,y,value,options)=>drawNumber(x,y,statusLabels.has(value)&&english()?statusLabels.get(value):value,options)
 const exhaustion=sdBanner
 sdBanner=()=>{
  exhaustion()
  if(english()){
   const caption=HUD.top.children.at(-1)?.children?.find(t=>t.text==='KIỆT SỨC')
   if(caption)caption.text='EXHAUSTION'
  }
 }
 const drawCast=tenChan
 tenChan=(u,name,color)=>drawCast(u,tr(name),color)
 const pine=0x0e2426,ink=0x302419,brass=0xc99c59,pale=0xffdf9e,paper=0xf8eacd
 const colors=[0x58d9b6,0xff8970]
 const center=W/2
 let current,hover=null
 const serif='V6HudSerif',sans='Be Vietnam Pro'
 const source=document.currentScript.src
 let ready=false
 async function face(name,path,weight){
  const font=new FontFace(name,'url("'+new URL(path,source).href+'")',{weight})
  document.fonts.add(font)
  await font.load()
 }
 // Measure names only after the fonts load. Keep the engine fallback if offline.
 Promise.allSettled([face(serif,'../NotoSerif-var.woff2','100 900'),face(sans,'fonts/BeVietnamPro-SemiBold.ttf','600')]).then(()=>{ready=true})
 function type(t,numeric){
  t.style.fontFamily=numeric?sans:serif
  t.style.fontWeight=numeric?'600':'700'
 }
 function fieldText(){
  for(const t of L.txt.children){
   if(t instanceof PIXI.Text&&t.style.fontFamily===FONT){
    type(t,/\d/.test(t.text))
   }
  }
 }
 function label(parent,title,size,x,y,color=pale,max=Infinity,numeric=/\d/.test(title)){
  const t=ptxt(max===188?title:tr(title),size,color)
  type(t,numeric)
  t.position.set(x,y)
  if(t.width>max)t.scale.set(max/t.width)
  parent.addChild(t)
  return t
 }
 function tile(g,x,y,w,h,bg,edge=brass,r=12){
  const l=x+w,b=y+h
  return g.poly([x+r,y,l-r,y,l,y+r,l,b-r,l-r,b,x+r,b,x,b-r,x,y+r])
   .fill(bg).stroke({color:edge,width:2})
 }
 function diamond(g,x,y,r,c){g.poly([x,y-r,x+r,y,x,y+r,x-r,y]).fill(c)}
 function filigree(g,x,y,w){
  g.rect(x-w,y-1,w*2,2).fill(brass)
  for(const dx of [-w,0,w])diamond(g,x+dx,y,dx?4:8,brass)
 }
 function layer(parent){
  for(const item of parent.children)item.renderable=false
  const c=new PIXI.Container()
  c.label='v6-surface'
  parent.addChild(c)
  return c
 }
 function graphics(parent){
  const g=new PIXI.Graphics()
  parent.addChild(g)
  return g
 }
 function button(c,box,title,key){
  const {x,y,w,h}=box,mid=x+w/2,cy=y+h/2
  const g=graphics(c),t=label(c,title,key==='continue'?35:27,mid+(key==='auto'?14:0),cy,pale)
  let previous
  return active=>{
   const hot=hover===box,state=Number(active)+2*Number(hot)
   if(previous===state)return
   previous=state
   const strong=key==='continue',text=strong?paper:active?ink:pale
   tile(g.clear(),x,y,w,h,strong?(hot?0xb64129:0x922d20):active?(hot?0xffe5ab:0xeec57c):hot?0x30625a:0x183f39,hot?0xffefbe:brass,6)
   g.rect(x+7,y+3,w-14,2).fill({color:0xffefbc,alpha:.38})
   g.rect(x+7,y+h-6,w-14,3).fill({color:0x270f0c,alpha:.38})
   t.style.fill=text
   if(key==='auto'){
    t.text=tr(active?'Tự động':'Thủ công')
    g.circle(x+31,cy,10).fill(active?0x136e55:0x714036).stroke({width:2,color:text})
    if(active)g.circle(x+31,cy,4).fill(0xdfefbc)
   }
   if(key==='pause')for(const dx of [-9,3])g.rect(mid+dx,cy-11,6,22).fill(text)
   if(key==='skip')for(const dx of [-12,1])g.poly([mid+dx,cy-11,mid+dx+12,cy,mid+dx,cy+11]).fill(text)
   if(strong){diamond(g,x+30,cy,6,pale);diamond(g,x+w-30,cy,6,pale)}
  }
 }
 function team(c,sd){
  const x=sd?W-318:318,mirror=sd?-1:1,side=colors[sd]
  const crest=graphics(c),cx=x-258*mirror
  // The name plate carries the team colour. Bright strips are reserved for actual health.
  const wing=graphics(c),start=sd?W:0
  const path=(...points)=>points.map((v,i)=>i%2?v:start+v*mirror)
  wing.poly(path(15,12,276,12,314,46,276,81,15,81)).fill(sd?0x60261e:0x11453e)
  wing.poly(path(101,22,102.5,46,101,71,99.5,46)).fill(brass)
  wing.poly(path(278,12,315,46,278,81,288,81,325,46,288,12)).fill(brass)
  diamond(wing,start+320*mirror,46,6,pale)
  c.setChildIndex(wing,c.getChildIndex(crest))
  crest.circle(cx,47,26).fill(pine).stroke({color:brass,width:2})
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   diamond(crest,cx+Math.sin(a)*17,47+Math.cos(a)*17,3,side)
  }
  diamond(crest,cx,47,10,pale)
  const badge=frameElement.v6Badges?.[sd]
  if(badge?.src){
   const img=new Image()
   img.onload=()=>{
    if(c.destroyed)return
    const base=PIXI.Texture.from(img)
    const texture=badge.pair?new PIXI.Texture({source:base.source,frame:new PIXI.Rectangle(badge.right?base.width/2:0,0,base.width/2,base.height)}):base
    const icon=new PIXI.Sprite(texture)
    icon.anchor.set(.5);icon.position.set(cx,47)
    icon.scale.set(65/Math.max(texture.width,texture.height))
    crest.visible=false;c.addChild(icon)
   }
   img.src=badge.src
  }
  label(c,teamName(sd),31,x-114*mirror,46,paper,188)
  const gauge=graphics(c),status=label(c,'',24,x+147*mirror,30,paper,Infinity,true)
  const left=x+147*mirror-122
  let prev
  return ()=>{
   const value=HUD.teamReadout[sd].text,v=cl(hpFrac(sd)||0)
   if(v===prev&&status.text===value)return
   prev=v
   status.text=value
   status.style.fill=v<.3?0xffaf8d:paper
   tile(gauge.clear(),left,53,244,17,0x081d1a,brass,4)
   const len=238*v
   if(len>0){
    const start=left+3+(sd?238-len:0)
    gauge.rect(start,56,len,11).fill(side).rect(start,56,len,3).fill({color:0xffffff,alpha:.34})
   }
   for(let i=1;i<4;i++)gauge.rect(left+3+238*i/4,56,2,11).fill({color:pine,alpha:.72})
  }
 }
 // Training cues use the same stage coordinates as the V6B gauges.
 // Read the cast counter rather than inferring an ultimate from spending rage.
 function lesson(){
  const opt=window.frameElement?.v6Lesson
  if(!opt||opt.token!==BQ60Bridge.startedToken)return
  const box=new PIXI.Container(),pen=graphics(box)
  box.label='v6-lesson'
  box.eventMode='none'
  HUD.topbar.addChild(box)
  const title=label(box,'',29,0,0,paper),body=label(box,'',25,0,0,paper)
  const seen=new WeakMap()
  let elapsed=0,last=0,cast=null,until=0,finished=false
  return ()=>{
   box.visible=false
   if(finished||G.intro>0||G.menu||G.paused||G.over||G.skip||window.frameElement?.v6Lesson!==opt){last=0;return}
   const now=performance.now()
   if(last)elapsed+=Math.min(200,now-last)
   last=now
   const own=HUD.cards.filter(k=>k.me)
   for(const k of own){
    const count=k.u.ultN||0
    if(!cast&&count>(seen.get(k.u)||0)){
     cast=k;until=elapsed+3300
    }
    seen.set(k.u,count)
   }
   if(cast&&elapsed>=until){finished=true;return}
   const hp=!cast&&elapsed<3400
   if(!cast&&(!opt.basics||elapsed>11600))return
   const preview=!cast&&elapsed>=7600
   if(cast&&cast.u.st==='dead')return
   const k=cast||own.find(k=>k.u.st!=='dead')
   if(!k)return
   const color=hp?colors[0]:0xffd276
   const pulse=opt.motion?Math.sin(elapsed*.006)*.5+.5:0
   const scale=k.c.scale.x
   const barY=k.c.y+(k.R+24)*scale
   const x=hp?465:k.c.x,y=hp?61:cast?k.c.y:barY
   const w=hp?258:(cast?k.R*2+15:k.bw+6)*scale
   const height=hp?30:cast?w:21
   const caption=hp?'Máu đội ta':(cast||preview)?'Tuyệt kỹ · '+k.u.d.ult:'Nộ'
   const text=hp?'Thanh xanh ngắn lại khi đội mất máu.':cast?'Đấu sĩ vừa tung tuyệt kỹ và tiêu hao Nộ.':
    preview?'Cần '+(k.u.d.cost||100)+' Nộ để dùng tuyệt kỹ này.':
    G.auto?'Đủ Nộ, đấu sĩ chờ thời cơ tung chiêu.':'Đủ Nộ, bấm chân dung để tung tuyệt kỹ.'
   const left=hp?180:Math.max(20,x-120),top=hp?111:k.c.y-195,width=570
   const anchor=hp?top:top+100
   const end=hp?y+height/2:k.c.y-k.R*scale-8
   box.visible=true
   pen.clear()
   const ring=()=>cast?pen.circle(x,y,w/2):pen.roundRect(x-w/2,y-height/2,w,height,7)
   ring().stroke({color,width:9+5*pulse,alpha:.2})
   ring().stroke({color,width:3+1.5*pulse})
   pen.moveTo(x,anchor).lineTo(x,end).stroke({color,width:3})
   diamond(pen,x,end,6,color)
   pen.roundRect(left,top,width,100,9).fill({color:pine,alpha:.96}).stroke({color:brass,width:2})
   title.text=tr(caption);title.scale.set(1);if(title.width>width-30)title.scale.set((width-30)/title.width);if(title.style.fill!==color)title.style.fill=color;title.position.set(left+width/2,top+30)
   body.text=tr(text);body.scale.set(1);if(body.width>width-30)body.scale.set((width-30)/body.width);body.position.set(left+width/2,top+70)
  }
 }

 // Dùng chung đường nhận lệnh chuột và phím số. Không gửi lệnh lần hai.
 const press=ultPress
 let notice
 ultPress=function(u){
  const card=HUD.cards?.find(k=>k.me&&k.u===u)
  if(!card||G.paused||G.over||G.intro>0)return press.apply(this,arguments)
  const cost=u.d.cost||100,need=Math.ceil(cost-u.rage)
  const reason=u.st==='dead'?'Đã gục':need>0?'Thiếu '+need+' Nộ':u.want?'Đang chờ tung chiêu':''
  const result=press.apply(this,arguments)
  if(!reason&&!u.want)return result
  if(notice&&!notice.destroyed)notice.visible=false
  const c=notice=new PIXI.Container(),g=graphics(c)
  const t=label(c,reason||'Đã nhận lệnh',26,0,0,reason?pale:0xa4ffe3,300,true)
  const w=t.width+42,x=Math.max(32+w/2,card.x)
  c.position.set(x,card.y-card.R-56)
  const col=reason?brass:0x65d4b0
  tile(g,-w/2,-26,w,52,0x102426,col,9)
  diamond(g,card.x-x,26,7,col)
  uiFx(c,1.05,(_,p)=>{c.alpha=1-cl((p-.75)*4)})
  return result
 }

 function portraitRails(){
  for(const me of [true,false]){
   const cards=HUD.cards.filter(k=>k.me===me)
   if(!cards.length)continue
   const first=cards[0].c,last=cards.at(-1),rail=new PIXI.Graphics()
   first.parent.addChildAt(rail,first.parent.getChildIndex(first))
   const end=(me?last.x:W-last.x)+last.bw/2+17,y=me?952:966
   const path=(...points)=>points.map((v,i)=>!me&&i%2===0?W-v:v)
   // Chừa mép cho hồi văn, giữ nguyên tọa độ thẻ và vùng bấm chiêu.
   const x=14,bottom=1043,mid=(y+bottom)/2
   const plaque=(inset)=>path(x+16,y+inset,end-inset,y+inset,end+32-inset,mid,
    end-inset,bottom-inset,x+16,bottom-inset,x+inset,bottom-16,x+inset,y+16)
   rail.poly(plaque(0)).fill(0x081614).stroke({color:0x402812,width:5})
   rail.poly(plaque(1)).stroke({color:brass,width:3})
   rail.poly(plaque(4)).fill(me?0x103832:0x461e1a)
   for(const dir of [1,-1]){
    const from=dir===1?y:bottom
    const line=path(x+10,mid-5*dir,x+10,from+dir*22,x+20,from+dir*22,x+20,from+dir*11,x+33,from+dir*11)
    rail.poly(line,false).stroke({color:brass,width:1.7})
   }
   diamond(rail,me?end+9:W-end-9,mid,8,brass)
   diamond(rail,me?end+9:W-end-9,mid-1,4,pale)
  }
 }
 function mount(){
  // Tô nền sân, giữ nguyên màu quân và chiêu.
  const floor=world.children[0]
  if(floor instanceof PIXI.Sprite&&floor.texture.source.resource===window.BQSanThi?.anh())floor.tint=0xcedce3
  portraitRails()
  // Remove only the fighter role plates, keeping team power and countdown.
  if(english())for(const item of HUD.bangDau||[]){
   const tag=item.o
   if(/^Lực [0-9]/.test(tag.text))tag.text=tag.text.replace('Lực ','Power ')
   else if(tag.x>center&&tag.text===PHU[1]){
    tag.text=teamName(1)
    item.sx=Math.min(1,370/Math.max(1,tag.getLocalBounds().width))
   }
  }
  const roles=new Set(Object.values(VAI))
  for(const tag of [...(HUD.intro?.children||[])]){
   if(tag.children?.some(child=>roles.has(child.text)))HUD.intro.removeChild(tag)
  }
  const c=layer(HUD.topbar),g=graphics(c)
  tile(g,5,3,W-10,88,0x081416,0x57371f,9)
  tile(g,11,7,W-22,79,pine,brass,6)
  g.rect(23,9,W-46,26).fill({color:0x7ca39b,alpha:.08})
  for(const x of [617,1315]){
   g.rect(x,14,2,64).fill(brass)
   for(const y of [19,47,75])diamond(g,x+1,y,y===47?6:4,brass)
  }
  // A twelve-point sun on the timekeeper, flanked by the two control groups.
  const face=graphics(c)
  face.poly([897,47,897,16,909,4,1011,4,1023,16,1023,47]).fill(0x091717).stroke({color:brass,width:2})
  face.moveTo(897,47).arc(center,47,63,Math.PI,0,true).fill(0x091717).stroke({color:brass,width:2})
  for(let i=-6;i<6;i++){
   const a=i*Math.PI/12,b=a+Math.PI/24,d=a+Math.PI/12
   face.poly([center+45*Math.sin(a),47+45*Math.cos(a),
    center+(i%2?53:60)*Math.sin(b),47+(i%2?53:60)*Math.cos(b),
    center+45*Math.sin(d),47+45*Math.cos(d)]).fill(i%2?0x8f603a:brass)
  }
  face.circle(center,47,43).fill(0x74281c).stroke({color:brass,width:2})
  filigree(face,center,12,48)
  tile(face,893,19,134,56,0x71251b,0xecc178,16)
  const clock=label(c,'0:00',38,center,46,pale)
  const auto=UI.btns.find(b=>b.grp==='hud'&&b.x===HUD.auto.x)
  const buttons=UI.top.map((box,i)=>button(c,box,['','×1','×2',''][i],['pause','one','two','skip'][i]))
  const toggle=button(c,auto,'Tự động','auto'),teams=[team(c,0),team(c,1)]
  const resume=UI.btns.find(b=>b.grp==='menu'&&b.t?.text==='TIẾP TỤC')
  let resumeBtn,summary
  if(resume){
   const menu=layer(HUD.menu),panel=graphics(menu)
   // Phủ cả phần cửa sổ rộng hơn khung 16:9.
   panel.rect(-W,0,3*W,H).fill({color:0x061714,alpha:.7})
   HUD.flash.clear().rect(-W,0,3*W,H).fill(0xffffff)

   tile(panel,center-440,210,880,456,0x081719,brass,24)
   tile(panel,center-432,218,864,440,pine,0x90673a,21)
   filigree(panel,center,323,210)
   for(const sign of [-1,1]){
    const x=center+sign*392
    for(const y of [258,616])diamond(panel,x,y,9,brass)
   }
   label(menu,'Tạm dừng',49,center,273,pale)
   summary=label(menu,'',30,center,366,paper)
   resumeBtn=button(menu,resume,'TIẾP TỤC','continue')
   label(menu,'Esc   /   Enter',23,center,548,0xdcc297)
   panel.rect(center-345,578,690,1.5).fill({color:brass,alpha:.45})
   label(menu,'1–5 Tuyệt chiêu   ·   A Tự động/Thủ công   ·   X / Tab ×1–×2   ·   Space / P Tạm dừng',20,center,616,0xedd9b2,720,false)

  }
  HUD.hint.renderable=false
  if(HUD.skipO)HUD.skipO.renderable=false
  return {teach:lesson(),top:HUD.topbar,clock,toggle,teams,buttons,summary,resumeBtn}
 }
 function outcome(){
  const parent=HUD.end
  if(!G.over||G.endPh!==1||!parent?.children.length||current.plate===parent)return
  current.plate=parent
  // A skipped simulation can retain several unplayed cut-ins behind the verdict.
  if(HUD.top)HUD.top.renderable=false
  const subtitle=parent.children.find(t=>typeof t.text==='string'&&t.text.includes(' · '))
  const c=layer(parent),g=graphics(c),win=G.over==='win',draw=G.over==='draw'
  const tone=draw?pine:win?0x134b40:0x722c23

  tile(g,center-425,110,850,263,pine)
  tile(g,center-419,116,838,251,paper)
  for(const sign of [-1,1])filigree(g,center+sign*301,260,68)
  const artKey=win?'c_thang':'c_thua'
  if(english())label(c,draw?'DRAW':win?'VICTORY':'DEFEAT',98,center,205,tone,540)
  else if(!draw&&UIT[artKey])c.addChild(art(artKey,center,206,win?397:355))
  else label(c,draw?'HÒA':win?'THẮNG':'THUA',108,center,205,tone)
  if(UIT.c_an)c.addChild(art('c_an',center+310,201,70))
  tile(g,center-419,294,838,73,tone)
  const result=english()?(draw?'Draw':teamName(win?0:1)+' wins')+' · '+mmss(G.clock)+(G.timeUp?' · Time up':''):subtitle?.text
  label(c,result||mmss(G.clock),32,center,330,pale,755)

 }
 addEventListener('pointermove',e=>{
  if(!current||!root.scale.x)return
  hover=uiHit((e.clientX-root.x)/root.scale.x,(e.clientY-root.y)/root.scale.x)
 })
 addEventListener('pointerleave',()=>{hover=null})
 HOOK.on('hud',()=>{
  if(!ready||!HUD.topbar||!HUD.menu||!UI.top||!window.BQ60Bridge?.input)return
  // Không để số mờ mất ở khung cuối trước khi đổi nhịp.
  if(G.intro>0&&HUD.cnt)HUD.cnt.alpha=1
  if(current?.top!==HUD.topbar)current=mount()
  fieldText()
  const s=current
  s.clock.text=HUD.clock.text
  s.clock.style.fill=G.clock>=SD_T?0xff9073:pale
  s.teams.forEach(update=>update())
  s.toggle(!!G.auto)
  s.buttons.forEach((paint,i)=>paint(i===1?G.speed===1:i===2&&G.speed===2))
  if(G.menu&&s.resumeBtn){
   s.summary.text=HUD.clock.text+'　 ·　 ×'+G.speed+'　 ·　 '+tr(G.auto?'Tự động':'Thủ công')
   s.resumeBtn(false)
  }
  s.teach?.()
  outcome()
 })
})()

;(()=>{
 const skip=document.getElementById('bq-skip-bg')
 if(!skip)return
 const status=skip.querySelector('[role=status]')
 if(status)status.textContent='Đang tính kết quả…'
 const link=document.createElement('link')
 link.rel='stylesheet'
 link.href=new URL('cho-tran.css',document.currentScript.src).href
 document.head.append(link)
})()

// Chỉ hiệu chỉnh lúc Pixi vẽ. set() của BQMotion khôi phục sau mỗi khung.
;(()=>{
 if(!window.v6HudMounted||!window.BQMotion?.arrange)return
 const arrange=BQMotion.arrange
 // Không chỉnh cỡ sân theo chỗ đứng của quân: khung 5v5 của engine đã chứa đủ mọi làn. Bám theo người
 // thì mỗi lần ai đó tản ra hay bị hất lên, hai đội lại co giãn và trượt trên nền.

 // Kiểm lại kích thước thực sau bước xếp của engine, kể cả dấu tiếng Việt
 // và biểu tượng trạng thái vẽ chung vào thanh máu.
 function separate(live,set){
  const z=world.scale.x,px=world.pivot.x,py=world.pivot.y,used=[]
  const minY=py+(124-world.y)/z,maxY=py+(882-world.y)/z
  const minX=px+(32-world.x)/z,maxX=px+(W-32-world.x)/z
  const reserve=(x,y,w,h)=>used.push({x,y,w,h})
  for(const u of live){
   const b=u.bar
   if(!b?.visible||u.ghost)continue
   const r=b.getLocalBounds()
   reserve(b.x+(r.x+r.width/2)*b.scale.x,b.y+(r.y+r.height/2)*b.scale.y,r.width*b.scale.x/2,r.height*b.scale.y/2)
  }
  for(const side of [0,1])if(HUD.top?.children.some(c=>c.v6Side===side&&c.visible)){
   reserve(px+((side?W-368:368)-world.x)/z,py+(159-world.y)/z,368/z,60/z)
  }
  // Dành chỗ cho tên chiêu và trạng thái trước số sát thương.
  for(const numbers of [false,true])for(const o of L.txt.children){
   if(!o.visible||o.alpha<.08||(!o.castOwner&&!o.text)||!!o.numberOwner!==numbers)continue
   const w=o.width/2+4,h=o.height/2+3
   const x=cl(o.x,minX+w,maxX-w),y=cl(o.y,minY+h,maxY-h)
   let found=false
   for(let ring=0;ring<=6&&!found;ring++){
    for(let col=-Math.min(2,ring);col<=Math.min(2,ring)&&!found;col++){
     const row=ring-Math.abs(col)
     const xx=cl(x+col*(w+24),minX+w,maxX-w)
     for(let r=-row;r<=row;r+=2*row||1){
      const yy=y+r*(h*2+3)
      if(yy<minY+h||yy>maxY-h)continue
      if(used.some(b=>Math.abs(b.x-xx)<w+b.w&&Math.abs(b.y-yy)<h+b.h))continue
      reserve(xx,yy,w,h);set(o,'x',xx);set(o,'y',yy);found=true;break
     }
    }
   }
   if(!found&&numbers)set(o,'visible',false)
  }
 }
 BQMotion.arrange=function(live,set){
  arrange(live,set)
  separate(live,set)
 }
})()
