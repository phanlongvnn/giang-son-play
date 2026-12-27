// Weather is a child of the floor, behind combatants, telegraphs and text.
// No combat random numbers or fixed-step state are consumed.
window.BQAir=(()=>{
 const modes=['off','sun','leaves','rain','breeze'];
 let mode=modes.includes(QS.get('fx'))?QS.get('fx'):'off',active,atlas;
 function textures(){
  if(atlas)return atlas;
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const g=c.getContext('2d');
  const beam=g.createLinearGradient(0,0,256,0);
  for(const [x,a] of [[0,0],[.09,.08],[.15,.52],[.21,.18],[.31,.28],[.39,.95],[.53,.91],[.68,.43],[.74,.12],[.82,.36],[1,0]])beam.addColorStop(x,'rgba(255,235,155,'+a+')');
  g.fillStyle=beam;g.fillRect(0,0,256,256);g.globalCompositeOperation='destination-in';
  const fade=g.createLinearGradient(0,0,0,256);fade.addColorStop(0,'white');fade.addColorStop(.32,'rgba(255,255,255,.85)');fade.addColorStop(1,'transparent');
  g.fillStyle=fade;g.fillRect(0,0,256,256);g.globalCompositeOperation='source-over';
  g.translate(262,4);g.fillStyle='#fff';g.beginPath();g.moveTo(1,15);g.bezierCurveTo(15,-3,39,2,46,3);g.bezierCurveTo(35,19,14,23,1,15);g.fill();
  g.strokeStyle='#806139';g.lineWidth=1.4;g.stroke();g.strokeStyle='#ffe7aa';g.lineWidth=1.8;g.beginPath();g.moveTo(0,16);g.lineTo(38,6);g.stroke();g.resetTransform();
  const streak=g.createLinearGradient(0,8,0,98);streak.addColorStop(0,'transparent');streak.addColorStop(1,'#f3faff');
  const edge=g.createLinearGradient(0,8,0,98);
  edge.addColorStop(0,'transparent');edge.addColorStop(1,'rgba(38,66,89,.65)');
  g.fillStyle=edge;g.fillRect(324,8,2,90);g.fillStyle=streak;g.fillRect(326,8,3,90);
  g.fillStyle='white';g.fillRect(475,10,12,12);
  g.strokeStyle='#eef9ff';g.lineWidth=3;g.beginPath();g.ellipse(375,18,26,7,0,0,7);g.stroke();
  const dot=g.createRadialGradient(436,18,1,436,18,13);dot.addColorStop(0,'white');dot.addColorStop(1,'transparent');
  g.fillStyle=dot;g.fillRect(422,4,28,28);
  const source=PIXI.Texture.from(c).source;
  const part=(x,y,w,h)=>new PIXI.Texture({source,frame:new PIXI.Rectangle(x,y,w,h)});
  return atlas={veil:part(477,12,8,8),beam:part(0,0,256,256),leaf:part(260,3,50,24),rain:part(323,6,7,94),ring:part(346,7,58,22),dust:part(422,4,28,28)};
 }
 function attach(floor){
  const layer=new PIXI.Container(),w=floor.texture.width,h=floor.texture.height;
  floor.addChild(layer);
  let time=0,prev=performance.now();
  const items=[];
  // Reserve a quieter lane around the teams. Position is normalized to the arena.
  function strength(x,y){
   const side=Math.max(0,Math.min(1,(Math.abs(x/w-.5)-.21)*5));
   const top=Math.max(0,Math.min(1,(.46-y/h)*5));
   return .44+.56*Math.max(side,top);
  }
  function add(kind,n){
   for(let i=0;i<n;i++){
    const s=new PIXI.Sprite(textures()[kind]);
    const a=(i*.618034+.313)%1,b=(i*.381966+i*i*.1581+.57)%1;
    s.anchor.set(.5);
    if(kind==='veil'){s.tint=0x294967;s.alpha=.20;s.position.set(w/2,h/2);s.width=w;s.height=h}
    if(kind==='leaf')s.tint=[0xc76a21,0x838339,0xeda134,0x748539,0xbe5820][i%5];
    if(kind==='beam'){s.anchor.y=0;s.width=[370,132,215,310,94][i];s.height=h*[1.12,.91,.66,.88,.7][i];s.x=w*[-.02,.105,.22,.665,.753][i]}
    if(kind==='dust'){s.width=s.height=8+10*b;s.tint=0xffe493}
    if(kind==='rain'){s.width=2.6+1.6*b;s.height=23+30*a;s.rotation=.23}
    items.push({s,kind,a,b,i});layer.addChild(s);
   }
  }
  function paint(){
   const now=performance.now(),dt=Math.min(.05,(now-prev)/1000);prev=now;
   if(!G.paused&&!G.over)time+=dt;
   for(const {s,kind,a,b,i} of items){
    const t=time;
    if(kind==='beam'){s.skew.x=.44+.032*Math.sin(t*.5+i*.2);s.alpha=.5+.105*Math.sin(t*.72+i)}
    if(kind==='dust'){s.x=w*(.02+.67*a)+24*Math.sin(t+b*6);s.y=h*(.7-((t*.043+b)%1)*.68);s.alpha=strength(s.x,s.y)*(.64+.34*Math.sin(t*2+i))}
    if(kind==='leaf'){
     const p=(a+t*(.086+.063*b))%1;
     const lane=i%3===0?b*.84+.08:i%3===1?.04+.19*b:.74+.19*b;
     s.y=h*(p*1.04-.04);s.x=w*(lane+.115*(p-.5))+45*Math.sin(8*p+i);
     s.rotation=t*(.8+b)+i+.5*Math.sin(t*2+i);
     const k=strength(s.x,s.y);
     s.scale.set((.35+.42*a)*(.63+.37*k),(.38+.32*a)*Math.cos(t*2.7+i));
     s.alpha=k*Math.min(1,p*12,(1-p)*7);
    }
    if(kind==='rain'){
     const p=(b+t*(.9+.58*a))%1;
     s.y=h*(p*1.1-.05);s.x=w*((a+.16-.14*p)%1);s.alpha=(.66+.32*b)*strength(s.x,s.y);
    }
    if(kind==='ring'){
     const p=(a+t*(1.1+b))%1;
     s.x=b*w;s.y=h*(.39+.53*a);s.scale.set(.13+.58*p);s.alpha=.9*(1-p)*strength(s.x,s.y);
    }
   }
  }
  function change(next){
   if(!modes.includes(next)||layer.destroyed)return;
   mode=next;
   for(const child of layer.removeChildren())child.destroy();
   items.length=0;
   if(mode==='sun'||mode==='breeze'){add('beam',5);add('dust',32)}
   if(mode==='leaves'||mode==='breeze')add('leaf',28);
   if(mode==='rain'){add('veil',1);add('rain',174);add('ring',38)}
   layer.visible=mode!=='off';layer.onRender=layer.visible?paint:null;
   if(layer.visible)paint();
  }
  active=change;change(mode);
  floor.once('destroyed',()=>{if(active===change)active=null});
 }
 return {attach,set:m=>active?.(m),get mode(){return mode},modes};
})();
