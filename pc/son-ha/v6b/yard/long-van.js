(()=>{
'use strict';
const assets=new URL('./',document.currentScript.src);
let cv;
const W=1672,H=941,CAO=1280,PH=CAO*H/1080,LE=(PH-H)/2,TO=1.2,{sin,cos,PI,exp,max,min,abs,floor,sqrt}=Math,tau=2*PI
const clamp=v=>min(1,max(0,v)),ramp=(a,b,u)=>.5-.5*cos(PI*clamp((u-a)/(b-a))),mix=(a,b,f)=>a+(b-a)*f,fract=n=>n-floor(n),rnd=i=>fract(43758.5453*sin(i*12.9898+.81))
let count=16,follow='',hover=''
const roster={
songkiem:'Song Kiếm',khienmay:'Khiên Mây',cungthu:'Cung Thủ',thaythuoc:'Thầy Thuốc',trongtran:'Trống Trận',
nongbinh:'Nông Binh',tangnhan:'Tăng Nhân',phuthuyen:'Phu Chèo Thuyền',giaodai:'Giáo Dài',hoaho:'Hỏa Hổ',
codong:'Cô Đồng',nguoinhai:'Người Nhái',thanhdong:'Thầy Địa Lý',dovat:'Đô Vật',lienchau:'Liên Châu',thanco:'Thần Cơ Sang'}
// Each combatant is drawn once, in the courtyard or on the training ground.
const order=Object.keys(roster),enabled=new Set(order),present=id=>enabled.has(id)
const melee=['songkiem','khienmay','giaodai','dovat','tangnhan','nongbinh','phuthuyen','nguoinhai']
const ranks=[...melee,...order.filter(id=>!melee.includes(id))]
let pair=[],waiting=null,roundStart=0,swapAt=0,revision=0,phase=0,roleChange=new Map(),moveFrom=new Map()
const same=(a,b)=>a.length===b.length&&a.every((k,i)=>k===b[i])
function choices(){
let ids=melee.filter(present),out=[]
if(ids.length<2)return [ids]
for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)
out.push(ids[i]==='khienmay'?[ids[j],ids[i]]:[ids[i],ids[j]])
return out}
function commit(ids,now=t){
let last=pair;pair=ids.slice();waiting=null;roundStart=now;swapAt=0;revision++
roleChange.clear();moveFrom.clear()
if(!halt&&last.length){
for(let id of enabled)if(last.indexOf(id)!==pair.indexOf(id)){
roleChange.set(id,now)
let a=actors.find(a=>a.name===id)
if(a)moveFrom.set(id,a)
}}
status()}
function arrange(ids,force=false){
if(same(pair,ids)){waiting=null;status();return}
let elapsed=t-roundStart
if(!force&&!halt&&pair.length===2&&pair.every(present)&&elapsed>.04&&elapsed%2<1.92){
waiting=ids.slice();swapAt=t+2-elapsed%2;status()
}else commit(ids)}
function status(){}
function beginRound(){
if(waiting&&(t>=swapAt||halt))commit(waiting,halt?t:swapAt)
phase=((t-roundStart)%4+4)%4
if(roleChange.size&&(halt||t-roundStart>.36)){roleChange.clear();moveFrom.clear()}
}
function settlePlayers(){
if(!roleChange.size)return
for(let i=0;i<actors.length;i++){
let a=actors[i],id=a.name
if(!roleChange.has(id))continue
let u=clamp((t-roleChange.get(id))/.32),b=moveFrom.get(id)
if(b&&u<.42)actors[i]={...b,near:points.filter(l=>(l.pos[0]-b.pos[0])**2+(l.pos[2]-b.pos[2])**2<(l.r+1.2)**2),fade:1-.92*ramp(0,.42,u)}
else a.fade=b?.08+.92*ramp(.42,1,u):.18+.82*ramp(0,.83,u)
}}
function soundAt(){}
const poses=[[836,470.5,1.015],[358,524,2.13],[833,588,2.95],[1266,693,2.06],[422,746,2.11]]
let festival=false,t=0,clock=3,auto=false,halt=false,vol=false,trigger=0,current=0,wanted=3,tm=0,lag=0,moving=false,fx=[],cam=poses[0].slice(),dest=poses[0],B=[],dawn,day,dusk,night,wet,sun,pointer=[0,0],tour=false
function buf(w,h){let el=document.createElement('canvas');el.width=w;el.height=h;return el}
// One WebGL surface. Batch ground lights, contact shadows, moving particles and sparks.
let gl=null,g=null,atlas,normalMap,board,vignette,mask,labels={},pending=false,hiddenAt=0,pausedKey='',lastAuto=-1
const graph=()=>null
function engine(){
const ctx=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false})
if(!ctx)return graph()
gl=ctx
if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<max(pack.width,pack.height))throw Error('Kích thước ảnh vượt giới hạn GPU')
const program=(vert,frag)=>{
let pr=gl.createProgram()
for(let [type,s] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
let shader=gl.createShader(type);gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(shader)
if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
gl.attachShader(pr,shader);gl.deleteShader(shader)}
gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr))
gl.useProgram(pr)
return new Proxy({pr},{get:(o,k)=>k in o?o[k]:o[k]=gl.getUniformLocation(pr,k)})}
const flat=program(`
layout(location=0) in vec2 coord;
layout(location=1) in vec2 local;
layout(location=2) in vec4 tint;
layout(location=3) in float mode;
uniform vec4 view;
out vec2 uv,plane;
out vec4 color;
flat out int kind;
void main(){
 gl_Position=vec4(coord.x/960.-1.,1.-coord.y/640.,0.,1.);
 uv=local;plane=(coord-view.zw)/view.xy; color=tint;kind=int(mode);
}`,`
in vec2 uv,plane;
in vec4 color;
flat in int kind;
uniform sampler2D image,groundMask; uniform vec4 depthStyle;
out vec4 result;
void main(){
 if(kind==7){
 float depth=(uv.y-.078125)*1.185185+.025*cos(uv.x*9.);
 float top=1.-smoothstep(.02,.46,depth);
 float sides=smoothstep(.31,.54,abs(uv.x-.5))*(1.-smoothstep(.35,.66,depth));
 float corners=smoothstep(.69,.98,depth)*smoothstep(.17,.46,abs(uv.x-.5));
 float outOfFocus=smoothstep(.115,.58,abs(depth-depthStyle.x));
 float lod=min(2.12, .09+.84*top+.36*corners+.225*sides+.34*outOfFocus);
 lod*=mix(.4,1.,smoothstep(.1,.49,abs(depth-depthStyle.x))+sides*.08);
 vec3 b=textureLod(image,uv,lod).rgb;
 float value=dot(b,vec3(.24,.66,.10));
 float field=smoothstep(.23,.49,depth)*(1.-smoothstep(.82,1.,depth));
 float faint=.07*depthStyle.y*field+.023*depthStyle.y;
 float paper=mix(.654,.18,depthStyle.z);
 b=mix(b,vec3(value),.12*field*depthStyle.y);
 b=mix(b,vec3(paper*.985,paper,paper*1.02),faint);
 result=vec4(b*color.a,color.a);return;
 }
 if(kind==1){result=texture(image,uv)*color.a;return;}
 if(kind==2){result=color*texture(image,uv).a;return;}
 float v=1.;
 if(kind==3||kind==4){
 float d=length(uv);
 v=d<.19?1.-1.63*d:(d<.5?.69-(d-.19)*1.41935:max(0.,.5-.5*d));
 if(kind==4)v*=texture(groundMask,plane).a*smoothstep(.49,.542,plane.y);
 }else if(kind==5){
 float d=length(uv);v=clamp((1.-d)/max(fwidth(d),.001)+.5,0.,1.);
 }else if(kind==6){v=clamp((1.-abs(uv.y))/max(fwidth(uv.y),.001)+.5,0.,1.);}
 result=color*v;
}`)
gl.uniform1i(flat.image,0);gl.uniform1i(flat.groundMask,2)
const lit=program(`
uniform vec4 frame,shape,origin,view,scale;
uniform vec3 center;
uniform vec2 size;
out vec2 uv;
out vec3 world;
void main(){
 vec2 u=vec2(gl_VertexID&1,gl_VertexID>>1);
 uv=(frame.xy+u*frame.zw)/size;
 vec2 offset=shape.xy+(shape.zw+u*frame.zw)*scale.x;
 offset.x*=scale.y;
 vec2 p=(origin.xy+offset)*view.xy+view.zw;
 gl_Position=vec4(p.x/960.-1.,1.-p.y/640.,0.,1.);
 world=center+vec3(offset.x,-offset.y,0.)*scale.z;
}`,`
in vec2 uv;in vec3 world;
uniform sampler2D image,normalTex;uniform vec4 highlight;
uniform vec3 sky,key,mainLight;
uniform vec4 scale,origin;
uniform int n;
uniform vec4 loc[8],light[8];
out vec4 result;
void main(){
 vec4 texel=texture(image,uv);
 if(texel.a<.002)discard;
 vec3 field=texture(normalTex,uv).rgb;
 vec2 xy=(field.rg*255.-128.)/127.;
 xy.x*=scale.y;
 vec3 N=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));
 vec3 P=world+vec3(0.,0.,field.b*(255./1920.)*scale.w);
 float nd=max(0.,dot(N,key)),edge=(1.-N.z)*(1.-N.z);
 vec3 rgb=sky*(origin.z+.09*N.y)+mainLight*nd;
 vec3 spec=mainLight*(edge*nd*nd*.17);
 for(int i=0;i<8;i++){
  if(i>=n)break;
  vec3 d=loc[i].xyz-P;
  float D=dot(d,d),fall=1.-D*loc[i].w;
  if(fall<=0.)continue;
  float q=dot(d,N)*inversesqrt(D+.001);
  float energy=light[i].w*fall*fall/(D+.32)*max(0.,(q+.16)*.862);
  float k=max(0.,q);k*=k;k*=k;k*=k;
  rgb+=light[i].rgb*energy;
  spec+=light[i].rgb*energy*(edge*.126+.029*k);
 }
 vec3 base=pow(clamp(texel.rgb/texel.a,0.,1.),vec3(2.2));
 float punch=highlight.x;
 float moon=highlight.y;
 float height=smoothstep(.05,1.54,P.y);
 vec3 diffuse=base*rgb;
 // Rim light follows the actual silhouette, in the direction of the key light.
 vec2 stride=vec2(1.)/vec2(textureSize(image,0));
 vec2 dir=vec2(scale.y*key.x,-key.y);
 float gap=texture(image,uv+dir*stride*2.3).a;
 float inner=max(0.,texel.a-gap);
 float slope=clamp(.73*inner+.31*edge*nd,0.,1.);
 float bounce=(.065+.26*moon+.13*highlight.z+.07*highlight.w)*(.45+.66*height);
 diffuse+=base*bounce*punch;
 float y=dot(diffuse,vec3(.23,.68,.09));
 diffuse=mix(vec3(y),diffuse,1.+.19*punch);
 vec3 trim=mix(vec3(1.,.78,.51),vec3(.64,.83,1.),moon);
 float occlude=.38+.62*height;
 spec+=trim*(.23+.09*moon)*slope*occlude*punch;
 vec3 c=(diffuse+spec)*(.82+.18*clamp(P.y*6.,0.,1.));
 c=mix(c,1.-.32*exp(-3.125*(c-.68)),greaterThan(c,vec3(.68)));
 float a=origin.w*texel.a;
 vec3 outputColor=pow(max(c,vec3(0.)),vec3(1./2.2));
 outputColor=clamp((outputColor-.27)*(1.+.116*punch)+.27,0.,1.);
 result=vec4(outputColor*a,a);
}`)
gl.uniform1i(lit.image,0);gl.uniform1i(lit.normalTex,1)
gl.uniform2f(lit.size,pack.width,pack.height)
gl.enable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE)
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
const texMap=new WeakMap(),rgba={},pile=[],verts=new Float32Array(9*6*2048),mats=new Float32Array(4),coords=new Float32Array(32),intens=new Float32Array(32)
function texture(b){
let tex=texMap.get(b);if(tex)return tex
tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
for(let a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE)
for(let a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.LINEAR)
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b)
if(b.layered){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D)}
texMap.set(b,tex);return tex}
function bind(b,unit=0){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture(b))}
const vao=gl.createVertexArray();gl.bindVertexArray(vao)
const bufV=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bufV);gl.bufferData(gl.ARRAY_BUFFER,verts.byteLength,gl.DYNAMIC_DRAW)
for(let [i,n,o] of [[0,2,0],[1,2,2],[2,4,4],[3,1,8]]){
gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,o*4)}
let A=1,B=0,C=0,D=1,E=0,F=0,alpha=1,blend='source-over',used=0,source=null,mixMode='',path=[],oval=null,clipped=false
let red,green,blue,opacity,mode
function flush(){
if(!used)return
gl.useProgram(flat.pr);gl.bindVertexArray(vao)
gl.uniform4fv(flat.view,mats)
gl.uniform4f(flat.depthStyle,cam[2]<1.2?.655:(cam[1]+45)/H,clarity,night,cam[2])
if(source)bind(source)
gl.blendFunc(gl.ONE,mixMode==='lighter'?gl.ONE:mixMode==='screen'?gl.ONE_MINUS_SRC_COLOR:gl.ONE_MINUS_SRC_ALPHA)
gl.bufferSubData(gl.ARRAY_BUFFER,0,verts,0,used);gl.drawArrays(gl.TRIANGLES,0,used/9);used=0}
function colorize(c,kind,img=null,f=1){
if((img&&source!==img)||mixMode!==blend||used+54>verts.length)flush()
if(img)source=img
mixMode=blend;mode=kind
let q=rgba[c]||(rgba[c]=[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255,c.length>7?parseInt(c.slice(7,9),16)/255:1])
opacity=alpha*q[3]*f;red=q[0]*opacity;green=q[1]*opacity;blue=q[2]*opacity}
function vertex(x,y,u=0,v=0){
verts[used++]=x;verts[used++]=y;verts[used++]=u;verts[used++]=v;verts[used++]=red;verts[used++]=green;verts[used++]=blue;verts[used++]=opacity;verts[used++]=mode}
function quad(x,y,w,h,u=-1,v=-1,s=1,r=1){
let X=x*A+y*C+E,Y=x*B+y*D+F,dx=w*A,dy=w*B,ex=h*C,ey=h*D
if(X+min(0,dx)+min(0,ex)>1920||X+max(0,dx)+max(0,ex)<0||Y+min(0,dy)+min(0,ey)>CAO||Y+max(0,dy)+max(0,ey)<0)return
vertex(X,Y,u,v);vertex(X+dx,Y+dy,s,v);vertex(X+ex,Y+ey,u,r)
vertex(X+dx,Y+dy,s,v);vertex(X+ex+dx,Y+ey+dy,s,r);vertex(X+ex,Y+ey,u,r)}
function line(x,y,a,b,w,c){
let X=x*A+y*C+E,Y=x*B+y*D+F,U=a*A+b*C+E,V=a*B+b*D+F
let dx=U-X,dy=V-Y,d=Math.hypot(dx,dy)
if(d<.001)return
let half=max(.12,w*.5*abs(A*D-B*C)*Math.hypot(a-x,b-y)/d),l=(half+.55)/d,nx=-dy*l,ny=dx*l,t=(half+.55)/half
colorize(c,6)
vertex(X+nx,Y+ny,0,t);vertex(X-nx,Y-ny,0,-t);vertex(U+nx,V+ny,0,t)
vertex(U+nx,V+ny,0,t);vertex(X-nx,Y-ny,0,-t);vertex(U-nx,V-ny,0,-t)}
function discQuad(x,y,r,c,v){
colorize(c,5);let pad=.5/max(1,abs(A),abs(D)),sx=1+pad/r,sy=1+pad/v
quad(x-r-pad,y-v-pad,2*(r+pad),2*(v+pad),-sx,-sy,sx,sy)}
function point(p){vertex(p[0]*A+p[1]*C+E,p[0]*B+p[1]*D+F)}
return {
load(){bind(mask,2);bind(normalMap,1);bind(atlas);bind(vignette);if(gl.getError()!==gl.NO_ERROR)throw Error('GPU không đủ bộ nhớ')},
get globalAlpha(){return alpha},set globalAlpha(a){alpha=a},set globalCompositeOperation(v){blend=v},
save(){pile.push([A,B,C,D,E,F,alpha,blend,clipped,this.lineWidth,this.strokeStyle,this.fillStyle])},
restore(){[A,B,C,D,E,F,alpha,blend,clipped,this.lineWidth,this.strokeStyle,this.fillStyle]=pile.pop()},
getTransform(){return new DOMMatrix([A,B,C,D,E,F])},
setTransform(a,b,c,d,e,f){A=a;B=b;C=c;D=d;E=e;F=f},
begin(){mats.set([A*W,D*H,E,F]);source=null},
transform(a,b,c,d,e,f){this.setTransform(A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,E+A*e+C*f,F+B*e+D*f)},
translate(x,y){E+=A*x+C*y;F+=B*x+D*y},rotate(q){this.transform(cos(q),sin(q),-sin(q),cos(q),0,0)},
scale(x,y){A*=x;B*=x;C*=y;D*=y},
beginPath(){path=[];oval=null},closePath(){},clip(){clipped=true},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},
quadraticCurveTo(cx,cy,x,y){let [u,v]=path.at(-1);for(let i=1;i<=5;i++){let s=i*.2,h=1-s;path.push([u*h*h+cx*2*h*s+x*s*s,v*h*h+cy*2*h*s+y*s*s])}},
ellipse(...a){oval=a},
fill(){if(oval){let [x,y,r,v]=oval;discQuad(x,y,r,this.fillStyle,v);return}
for(let i=2;i<path.length;i++){colorize(this.fillStyle,0);point(path[0]);point(path[i-1]);point(path[i])}},
stroke(){if(oval){let [x,y,r,v,z,lo,hi]=oval,k=cos(z),j=sin(z),n=Math.ceil(max(14,(hi-lo)*max(r,v)*.22))
for(let i=0;i<=n;i++){let u=mix(lo,hi,i/n),a=r*cos(u),b=v*sin(u);path.push([x+a*k-b*j,y+b*k+a*j])}}
for(let i=1;i<path.length;i++)line(...path[i-1],...path[i],this.lineWidth,this.strokeStyle)},
disc:discQuad,line,
glow(x,y,r,c,f,v){colorize(c,clipped?4:3,null,clamp(f));quad(x-r,y-r*v,2*r,2*r*v)},
drawImage(b,...args){let [u,v,s,r,x,y,w,h]=args.length===4?[0,0,b.width,b.height,...args]:args
let shade=b===shadeToken;if(shade)b=atlas
colorize(shade?'#1d1121':'#ffffff',shade?2:b.layered?7:1,b)
quad(x,y,w,h,u/b.width,v/b.height,(u+s)/b.width,(v+r)/b.height)},
people(){
flush();gl.bindVertexArray(null);gl.useProgram(lit.pr);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
bind(atlas);source=null
gl.uniform4f(lit.view,A,D,E,F);gl.uniform4f(lit.highlight,clarity,night,dusk,dawn);gl.uniform3fv(lit.sky,ambient);gl.uniform3f(lit.key,key[0],key[1],key[2]);gl.uniform3f(lit.mainLight,key[3],key[4],key[5])
for(let actor of actors){
let {im,w,f,x,y,a,b,S,face,fade,m,near,pos}=actor
let [tx,ty,tw,th,l,h]=im.frames[f],unit=S/w
let left=(x+(b+l*unit)*face)*A+E,top=(y+a+h*unit)*D+F,right=left+face*tw*unit*A
if(max(left,right)<0||min(left,right)>1920||top>CAO||top+th*unit*D<0)continue
gl.uniform4f(lit.frame,tx,ty,tw,th);gl.uniform4f(lit.shape,b,a,l,h)
gl.uniform4f(lit.origin,x,y,.94+night*.36*max(0,1-((x-835)/485)**2-((y-647)/316)**2),fade)
gl.uniform4f(lit.scale,unit,face,1/m,S/m);gl.uniform3fv(lit.center,pos)
gl.uniform1i(lit.n,near.length)
if(near.length){
for(let i=0;i<near.length;i++){let L=near[i];coords.set(L.pos,4*i);coords[4*i+3]=1/(L.r*L.r);intens.set(L.c,4*i);intens[4*i+3]=L.power}
gl.uniform4fv(lit['loc[0]'],coords,0,near.length*4);gl.uniform4fv(lit['light[0]'],intens,0,near.length*4)}
gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
},flush}}
const Bgs=()=>B,shadeToken={}


function disc(x,y,r,c,v=r){if(g.disc)return g.disc(x,y,r,c,v);g.beginPath();g.ellipse(x,y,r,v,0,0,tau);g.fillStyle=c;g.fill()}
function beam(x,y,X,Y,w,c){if(g.line)return g.line(x,y,X,Y,w,c);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
let cache={}
function glow(x,y,r,c,a=1,ry=1){
if(a<.001)return;if(g.glow)return g.glow(x,y,r,c,a,ry)
if(!cache[c]){let el=buf(128,128),b=el.getContext('2d'),q=b.createRadialGradient(64,64,0,64,64,64)
for(let [n,v] of [[0,'ff'],[.19,'b0'],[.5,'40'],[1,'00']])q.addColorStop(n,c+v)
b.fillStyle=q;b.fillRect(0,0,128,128);cache[c]=el}
let al=g.globalAlpha;g.globalAlpha=clamp(a)*al;g.drawImage(cache[c],x-r,y-r*ry,r*2,r*2*ry);g.globalAlpha=al}
function artTime(k){
let v=(k+4)%4,l=floor(v),f=v-l,a=[0,0,0,0]
a[l]=1-f;a[(l+1)%4]=f;[dawn,day,dusk,night]=a
wet=dawn*.045;sun=dusk+.6*dawn+.22*day;setupLights()
g.drawImage(artFrame(l),0,-LE,W,PH)
if(f>.001){g.globalAlpha=f;g.drawImage(artFrame((l+1)%4),0,-LE,W,PH);g.globalAlpha=1}
}
function wind(){
g.save()
g.globalCompositeOperation='screen'
for(let [x,y] of hybrid?[[100,134],[220,189],[134,267],[396,143],[636,317],[720,317],[798,316],[887,316],[970,315],[1055,316],[87,459],[210,471]]:water?inkLamps:[[110,140],[236,189],[460,229],[544,166],[589,162],[645,324],[707,323],[792,323],[907,323],[994,324],[1056,323],[90,457],[221,466]])glow(x,y,48,'#ffb947',lightClock*.25*(.95+.05*cos(t*3+x)))
for(let i=0;i<10;i++)glow(500+(i*153+19*t)%1020,154+44*sin(i*21+t*.26),247,'#bbdbec',.11*dawn+.052*night,.079+.13*rnd(i))
glow(91,86,221,'#fffaf5',.092*dawn)
for(let i=0;i<18;i++){let q=fract(i*.417+t*.042),x=218+i*11+sin(i+t*2.2)*7,y=825+q*103
glow(x,y,4+8*rnd(i),'#e1e6e7',(.12+.23*sin(t*2.6+i)**2)*(.25+wet),.18)}
g.restore()
for(let j=0;j<7;j++){
let x=1570-((t*85+406+j*32)%1810),y=100+21*sin(.62*t+j*.19)+abs(j-3)*9-28*cos(.38*t)
if(x<937||x>1424)continue
let v=7*sin(t*7+j*.85),k=clamp(min((x-937)/68,(1424-x)/66))*(1-night)
g.save();g.translate(x,y);g.rotate(.14*sin(t+j));g.globalAlpha=k;g.fillStyle='#2b3437';g.beginPath();g.moveTo(-12,v)
g.quadraticCurveTo(-5,v-2,0,1);g.quadraticCurveTo(6,v-3,12,v);g.quadraticCurveTo(6,v,0,4);g.closePath();g.fill();g.restore()}
}
// Camera-space coordinates in metres. X right, Y up, Z towards camera.
const horizon=55,eye=7.75/TO,focus=1260,cx=W/2,ppm=y=>(y-horizon)/eye
const lift=(x,y,h=0)=>[(x-cx)/ppm(y),h,-focus/ppm(y)]
const project=(X,Y,Z)=>[cx-focus*X/Z,horizon-focus*(eye-Y)/Z]
const measure={thanco:[1.67,.886],phuthuyen:[1.7,.753],dovat:[1.81,.846],hoaho:[1.74,.91],lienchau:[1.72,.755],nguoinhai:[1.74,.846],songkiem:[1.69,.733],khienmay:[1.78,.927],giaodai:[1.76,.648],cungthu:[1.73,.94],nongbinh:[1.68,.835],thaythuoc:[1.67,.815],codong:[1.64,.9],tangnhan:[1.72,.86],thanhdong:[1.59,.943],trongtran:[1.72,.85]}
let key,ambient,points=[],test=false,testX=834,testY=552,level=1,lamps=true,drag=false,viewMatrix,lightClock=0
const actors=[],fxQueue=[],front=[]

function setupLights(){
points.length=actors.length=fxQueue.length=front.length=0
let L=[-.78*dawn-.33*day-.84*dusk+.43*night,.62*dawn+.89*day+.5*dusk+.78*night,-.23*dawn+.28*day-.21*dusk-.28*night],norm=Math.hypot(...L)
key=L.map(v=>v/norm)
ambient=[.54*dawn+.68*day+.49*dusk+.23*night,.58*dawn+.7*day+.48*dusk+.249*night,.635*dawn+.734*day+.49*dusk+.265*night]
key.push(.68*dawn+.75*day+1.04*dusk+.38*night,.60*dawn+.73*day+.73*dusk+.448*night,.56*dawn+.68*day+.51*dusk+.482*night)
lightClock=(.04*dawn+.29*dusk+night)*(lamps?1:0)
const lamp=(x,y,h,f,r,c,shadow=false)=>{if(f>.003)points.push({x,y,h,pos:lift(x,y,h),power:f,r,c,shadow})}
// Warm spill originates at the existing eaves and stall, with broad moonlight across the sparring circle.
for(let x of (water?[610,795,891,1071]:[647,795,910,1058]))lamp(x,450,2.52,lightClock*4,6.4,[1,.62,.33])
lamp(213,591,1.93,lightClock*3.56,5.25,[1,.61,.32])
lamp(456,555,4.8,lightClock*8.4,7.4,[1,.71,.43])

if(test)lamp(testX,testY,2.45,level*7.2,7,[1,.724,.415],true)
contactLight()
}

let vong=false
const trongVong=(x,y)=>[836+(x-836)*TO,654+(y-654)*TO]
function sprite(id,u,x,y,S,face=1,fade=1,shadow=true){
let name=id.split('_')[0];if(!present(name)||(atHome&&pair.includes(name)))return;if(vong)[x,y]=trongVong(x,y);let [im,col,n,px,py,d,w]=sheets[id],f=min(n-1,floor(clamp(u)*n)),[ht,span]=measure[id.split('_')[0]],m=ppm(y),pos=lift(x,y)
let scale=id==='cungthu_attack'?.94*384/480:id.endsWith('_attack')&&moves[name]?moves[name][3]:id==='tangnhan_idle'||id==='tangnhan_active'?.832:id==='thanhdong_move'?.944:id.startsWith('thanhdong_')?.969:span
S=ht*m/scale
let near=points.filter(L=>(L.pos[0]-pos[0])**2+(L.pos[2]-pos[2])**2<(L.r+1.2)**2)
actors.push({id,name,ht,im,col,w,f,x,y,S,b:-px*S,a:-(py-.005)*S,face,fade,m,near,pos})
}
function ground(){
g.save()
g.beginPath();g.moveTo(58,620);g.lineTo(327,500);g.lineTo(518,472);g.lineTo(1160,455);g.lineTo(1190,570);g.lineTo(1372,614);g.lineTo(1630,608);g.lineTo(1424,944);g.lineTo(891,944);g.lineTo(272,793);g.lineTo(92,715);g.closePath();g.clip()
g.globalCompositeOperation='screen'
glow(825,647,524,'#d0deeb',.058*night,.421)
for(let L of points){let {x,y,h,power,c,r}=L,m=ppm(y),a=min(.66,power/(h*h+.55)*.196)
let hue=L.h===2.45?'#ffcd88':'#ffba59'
glow(x,y,min(r*m,2.7*h*m),hue,a,(y-horizon)/focus)
glow(x,y,h*m*.92,hue,a*.48,(y-horizon)/focus)
}
g.restore()
}
function shadows(A){
let {im,col,w,f,x,y,b,a,S,m,face,fade,near,pos}=A,[srcX,srcY,sw,sh,ox,oy]=im.frames[f],unit=S/w
let [X,,Z]=pos
function cast(dx,dz,opacity,h){
if(opacity<.019)return
let sy=-a/m,ea=sy/(h?1-sy/h:1),ze=min(-2,Z+ea*dz)
let [xx,yy]=project(X+ea*dx,0,ze)
let ax=(xx-x)/a,ay=(yy-y)/a
if(abs(ay)<.014||abs(ax)>8||abs(ay)>5)return;let strength=min(1,1.45/Math.hypot(ax,ay));ax*=strength;ay*=strength
g.save();g.globalAlpha=opacity*fade;g.translate(x,y)
g.transform(face,0,ax,ay,0,0);g.drawImage(im.shade,srcX,srcY,sw,sh,b+ox*unit,a+oy*unit,sw*unit,sh*unit);g.restore()}
cast(-key[0]/key[1],-key[2]/key[1],.25*dawn+.36*day+.37*dusk+.15*night,0)
for(let L of near){if(!L.shadow)continue
let dx=X-L.pos[0],dz=Z-L.pos[2],D=dx*dx+dz*dz
let k=min(.37,.82*L.power/(D+L.h*L.h))*(1-min(1,D/(L.r*L.r)))**2
if(L.h>2.3)cast(dx/L.h,dz/L.h,k,L.h)
else cast(dx*.72,dz*.72,k*.71,0)}
if(wet>.01){
g.save();g.translate(x,y);g.scale(face,-.74);g.globalAlpha=fade*wet*.15
for(let j=0;j<11;j++){let hh=w*.05,v=-(a/S)*w-hh*(j+1),top=max(v,oy),end=min(v+hh,oy+sh)
if(end>top)g.drawImage(atlas,srcX,srcY+top-oy,sw,end-top,b+ox*unit+sin(j*4+t)*.95,-S*.05*(j+1)+(top-v)*unit,sw*unit,(end-top)*unit+1)}
g.restore()}
glow(x,y,m*.68,'#1b1517',(.61+.12*clarity)*fade,.205);glow(x,y,m*.41,'#160f0b',.62*fade,.093)
}

let hybrid=true,hybridPlates=[],clarity=1,skyImages=[],straw=[],crescents=[]
function landscape(i){
let CH=floor(PH),dest=buf(W,CH),p=dest.getContext('2d',{willReadFrequently:true})
let ve=dem=>{p.drawImage(skyImages[dem],0,0,W,CH);veCap(p,dem)}
dest.layered=true;ve(i===3?1:0)
if(i===3)return dest
let dusk=i===2,morning=i===0
let pixels=p.getImageData(0,0,W,CH),rgb=pixels.data
if(dusk)ve(1)
let nights=dusk?p.getImageData(0,0,W,CH).data:null
for(let hang=0;hang<CH;hang++){let y=hang-LE
let sky=clamp((280-y)/168),mist=morning?.26*exp(-(((y-161)/102)**2)):0
for(let x=0;x<W;x++){
let k=(hang*W+x)*4,r=rgb[k],v=rgb[k+1],b=rgb[k+2],l=.232*r+.661*v+.107*b
let plane=clamp((y-455)/75),disk=clamp(1.57-((x-838)/335)**2-((y-636)/123)**2)
let w=(1-.15*plane-.17*disk)*.89
let R=l+(r-l)*w,G=l+(v-l)*w,B=l+(b-l)*w
if(morning){
let fog=.063+mist*clamp((x-250)/535),blue=sky*clamp((b-r)/63)
R=mix(R*.88+8,229,fog)+12*blue;G=mix(G*.915+6,238,fog);B=mix(B*.98+8,241,fog)-6*blue
}else if(dusk){
let cloud=clamp((b-r+6)/72)*sky*clamp((l-98)/72)
let sun=clamp(1-((x-952)/932)**2-((y-118)/522)**2)
let f=.39+.11*plane-.22*cloud
let L=clamp((nights[k]-nights[k+2]-27)/65)*clamp((nights[k]-100)/95)
f+=L*(.86-f)
R=mix(R*1.02+sun*17,nights[k],f)+cloud*58;G=mix(G*.91,nights[k+1],f)+cloud*2;B=mix(B*.935+8,nights[k+2],f)-cloud*36
}else{R*=.957;G*=.963;B*=.966}
let f2=disk*.27,lum=dusk?108:morning?153:163
rgb[k]=mix(R,lum,f2);rgb[k+1]=mix(G,lum+1,f2);rgb[k+2]=mix(B,lum+2,f2)}}
p.putImageData(pixels,0,0)
if(i!==1){
p.translate(0,LE)
p.globalCompositeOperation='screen'
let q=p.createRadialGradient(377,62,1,437,84,553)
q.addColorStop(0,morning?'#ffeecc72':'#f4926575');q.addColorStop(1,'#ffd7c800')
p.fillStyle=q;p.fillRect(0,-LE,W,CH)
p.globalCompositeOperation='source-over'
let a=p.createLinearGradient(0,0,0,720)
a.addColorStop(0,dusk?'#f2895d40':'#def4fa13');a.addColorStop(1,'#ffbef000')
p.fillStyle=a;p.fillRect(0,-LE,W,720+LE)}
return dest}
// Bốn công trình trong sân đổi hình theo cấp. yard/cap.webp: 10 hàng (ngày cấp 1-5, đêm cấp 1-5), mỗi hàng 4 ô.
const VUNG=[["kb",490,80,725,400,0],["cho",0,290,326,345,725],["vd",1160,385,508,242,1051],["tb",1362,40,250,395,1559]],HANG=400,capPhu=()=>VUNG.map(v=>min(5,game.facilities[v[0]]||1))
let capVe=''
function veCap(p,dem){let cap=capPhu()
VUNG.forEach(([k,x,y,cw,ch,ax],i)=>p.drawImage(skyImages[3],ax,(dem*5+cap[i]-1)*HANG,cw,ch,x,y+LE,cw,ch))}
function frontLayer(){
if(!hybrid)return
g.save();g.globalCompositeOperation='screen'
for(let i=0;i<14;i++){
let a=i*.95+t*.84,d=2+4*rnd(i)
glow(307+sin(i*55)*42+cos(a)*6,848+i*3.1+sin(a)*3,d*2,'#ffcf86',(.09+.4*night+.2*dusk)*(.5+.45*sin(a)),.11)}
g.restore()}
// Two separate articulated parts. Source geometry uses the coordinates of the approved illustration.
function createButt(img,i,head){
let layer=buf(320,410),p=layer.getContext('2d')
p.scale(2.5,2.5);p.translate(-1411,-572)
let edge=new Path2D(head?
'M1444 656 Q1436 637 1446 611 Q1454 586 1472 586 L1474 577 L1488 578 L1493 586 Q1519 592 1518 630 Q1516 663 1495 670 L1472 671 Q1455 670 1444 656Z':
'M1455 651 L1476 651 L1469 675 L1490 675 L1483 649 L1499 649 L1530 751 L1516 753 L1498 693 L1463 691 L1443 751 L1427 748 L1451 682 L1447 681Z')
p.clip(edge)
p.filter=['brightness(1.20) saturate(.88)','brightness(1.34) saturate(.9)','brightness(1.08) saturate(1.07)','brightness(.98)'][i]
p.drawImage(img,1411,572,128,164)
return layer}
function trainingRig(k){
let a=floor(clock)%4,b=(a+1)%4,u=fract(clock)
function part(i,j){g.drawImage(straw[i][j],1411,572,128,164)}
function drawPart(j){part(a,j);if(u>.002){g.globalAlpha=u;part(b,j);g.globalAlpha=1}}
g.save();drawPart(0);g.translate(1475+k*4,627);g.rotate(k*.046);g.translate(-1475,-627);drawPart(1);g.restore()}


let water=true;function artFrame(i){return B[i]||(B[i]=landscape(i))}
const inkLamps=[[640,319],[723,319],[799,319],[885,319],[970,319],[1051,319],[99,460],[219,471]]


function idle(id,x,y,S,dir=1,offset=0,fade=1){sprite(id,fract(t/sheets[id][5]+offset),x,y,S,dir,fade)}
let atHome=false
// Pauses and gestures have independent clocks. Running a duel always supersedes a home activity.
const workLabels={
giaodai_attack:'Luyện đâm giáo',hoaho_ult:'Tập ngắm',nongbinh_ult:'Chỉnh cán cuốc',thaythuoc_ult:'Xem thuốc',
codong_attack:'Múa quạt',codong_ult:'Múa quạt',dovat_ult:'Tập đẩy',phuthuyen_ult:'Tập chèo',
nguoinhai_active:'Luyện dao',thanco_attack:'Chỉnh nòng',lienchau_attack:'Lên nỏ',thanhdong_ult:'Xem la bàn',
thanhdong_move:'Đi trên hiên',thanhdong_settle:'Dừng bước',tangnhan_active:'Múa gậy',tangnhan_move:'Tuần sân',
trongtran_attack:'Đánh trống',cungthu_attack:'Tập bắn',songkiem_attack:'Luyện kiếm',khienmay_ult:'Luyện đỡ'}
function courtyard(){
function cycle(name,x,y,dir,clip,period,offset){
if(!present(name)||pair.includes(name))return
let u=(t+offset)%(period*2),a=Array.isArray(clip)?clip[+(u>=period)]:clip,s=name+'_'+a
u%=period
let dt=sheets[s][5]
if(u<dt)sprite(s,u/dt,x,y,0,dir)
else{
let rest=name+'_idle',cycles=max(1,Math.round((period-dt)/sheets[rest][5]))
sprite(rest,fract((u-dt)*cycles/(period-dt)),x,y,0,dir)}
}
cycle('songkiem',722,824,1,'attack',6.7,2.66)
cycle('khienmay',921,813,-1,'ult',6.2,2.32)
cycle('giaodai',551,490,1,'attack',6.9,5.1)
cycle('hoaho',1128,491,1,'ult',5.9,.37)
cycle('nongbinh',149,633,1,'ult',7.3,1.28)
cycle('thaythuoc',283,612,-1,'ult',5.64,3.81)
cycle('codong',410,608,1,['attack','ult'],6.21,6.34)
cycle('dovat',1051,609,-1,'ult',4.57,3.38)
cycle('phuthuyen',415,760,-1,'ult',5.66,4.56)
cycle('nguoinhai',599,800,-1,'active',5.19,4.68)
cycle('thanco',1037,833,1,'attack',6.49,.28)
cycle('lienchau',1294,840,1,'attack',5.78,3.68)
if(present('trongtran')){
let beat=sheets.trongtran_attack[5]
soundAt('drum',(t+beat-.264)%beat,97,.044,.31)
sprite('trongtran_attack',fract((t+.13)/beat),548,630,0)}
// At the altar, the two inner pillars leave an open bay from x=808 to x=896.
// Leave clearance for the full silhouette in both directions, including the outstretched compass hand.
if(present('thanhdong')){
let walk=sheets.thanhdong_move[5]/2,stop=sheets.thanhdong_settle[5],read=sheets.thanhdong_ult[5]
let half=walk+stop+read+1.27,u=(t+.28)%(half*2),dir=u<half?1:-1;u%=half
let f=clamp(u/walk),x=mix(835,868,dir===1?f:1-f),y=393
if(u<walk)sprite('thanhdong_move',f*.5,x,y,0,dir)
else if(u<walk+stop)sprite('thanhdong_settle',(u-walk)/stop,x,y,0,dir)
else if(u<walk+stop+read)sprite('thanhdong_ult',(u-walk-stop)/read,x,y,0,dir)
else sprite('thanhdong_idle',(u-walk-stop-read)/1.27,x,y,0,dir)
}
if(present('tangnhan')&&!pair.includes('tangnhan')){
let walk=sheets.tangnhan_move[5]*4,drill=sheets.tangnhan_active[5],half=walk+drill+.68,u=(t+.6)%(2*half),dir=u<half?1:-1
u%=half
let f=clamp(u/walk),x=mix(732,954,dir===1?f:1-f)
if(u<walk)sprite('tangnhan_move',fract(f*4),x,504,0,dir)
else if(u-walk<drill)sprite('tangnhan_active',(u-walk)/drill,x,504,0,-dir)
else sprite('tangnhan_idle',(u-walk-drill)/.68,x,504,0,-dir)
}
}

function hit(x,y,dt,amp){
if(dt<0||dt>.48)return
g.save();g.globalCompositeOperation='lighter';let k=dt/.48
glow(x,y,96*amp,'#ff7828',exp(-14*dt)*.97)
glow(x,y,18*amp,'#fffad5',exp(-9*dt))
g.globalAlpha=exp(-k*5);glow(x,y,83*amp,'#fff59c',.96,.037)
g.globalAlpha=(1-k)**2
for(let i=0;i<29;i++){let a=rnd(i+33)*tau,s=amp*(.36+.95*rnd(i))*360
let X=cos(a)*s,Y=sin(a)*s-40,j=max(0,dt-.036)
beam(x+j*X,y+j*Y+290*j*j,x+dt*X,y+dt*Y+290*dt*dt,1.2+1.4*rnd(i+2),'#ffbd4d')}
g.restore()}
// Contact phase, attack reach, weapon height, fraction of the frame occupied by the fighter.
const moves={
 songkiem:[.378,100,79,.733],giaodai:[.354,165,99,.648*274/352],
 dovat:[.399,56,90,.846],tangnhan:[.423,122,99,.538],nongbinh:[.423,70,56,.704],
 phuthuyen:[.51,133,81,.587],nguoinhai:[.305,87,96,.587]}
function exchange(){
let second=phase>=2,beat=phase%2,guard=pair[1]==='khienmay',swing=guard||!second?0:1
let attacker=pair[swing],defender=pair[1-swing],sgn=swing?-1:1
if(pair.length<2||!moves[attacker])return null
let [strike,reach,height]=moves[attacker],progress=clamp((beat-.18)/1.55),dt=beat-.18-strike*1.55
let step=ramp(-.45,-.012,dt)*ramp(.61,.21,dt)
let x=guard?(attacker==='giaodai'?860:851):828
return {second,beat,guard,attacker,defender,sgn,progress,reach,step,dt,x,y:654-height}}
function contactLight(){
if(pair.length!==2||pair[1]!=='khienmay')return
let f=0,x=866,y=651
if(pair[0]==='songkiem'){
let beat=phase%2,l=phase>=2?.57:.378
for(let strike of phase<2?[l,.56]:[l]){
let dt=beat-.05-strike*1.86
f=max(f,dt<0?1+dt*24:exp(-dt*14))}
}else{
let q=exchange();x=q.x;f=q.dt<0?1+q.dt*24:exp(-q.dt*14)
if(q.attacker==='dovat')f*=.26}
if(f>.003)[x,y]=trongVong(x,y);if(f>.003)points.push({x,y,h:1.19,pos:lift(x,y,1.19),power:f*1.28,r:2.25,c:[1,.58,.29],shadow:false})}
function arena(){
if(!pair.length)return
if(pair.length===1){
let id=pair[0],u=phase%2
if(id==='khienmay'){
sprite('khienmay_ult',clamp((u-.14)/1.6),835+8*sin(u*PI)**2,656,0,-1)
}else{
let step=ramp(.08,.69,u)*ramp(1.85,1.17,u)
sprite(id==='songkiem'&&phase>2?'songkiem_ult':id+'_attack',clamp((u-.14)/1.6),796+step*30,656,0)}
return}
if(pair[0]==='songkiem'&&pair[1]==='khienmay'){originalDuel();return}
let {second,beat,guard,attacker,defender,sgn,progress,reach,step,dt,x,y}=exchange()
function base(id){return id==='songkiem'?110:id==='giaodai'?129:94}
let gap=defender==='songkiem'?81:defender==='giaodai'?78:50
let range=guard?reach-3:reach+gap-base(defender)
let ax=x-sgn*mix(guard?reach+28:base(attacker),range,step),ay=654-2*step
if(guard){
let p=dt<0?.435*ramp(-.63,-.016,dt):.435+.565*ramp(.12,.76,dt)
let recoil=dt>=0?9*sin(min(PI,dt*PI/.27))*exp(-dt*4):0
sprite('khienmay_ult',p,919-16*step+recoil,651,0,-1)
fxQueue.push(()=>{let bare=attacker==='dovat'
if(!bare)hit(x,y,dt,attacker==='giaodai'?.57:.41)
else if(dt>=0&&dt<.19)glow(x,y,25,'#e0b88c',.6*exp(-dt*22))
soundAt('shield',dt,bare?102:313,bare?.064:.096,.32)})
}else{
let dodge=ramp(-.32,.01,dt)*ramp(.51,.09,dt)
let dx=x+sgn*(base(defender)+12*dodge)
let idle=defender+'_idle'
sprite(idle,fract(t/sheets[idle][5]),dx,654-4*dodge,0,-sgn)
}
sprite(attacker+'_attack',progress,ax,ay,0,sgn)
fxQueue.push(()=>{if(step>.01)glow(ax-32*sgn,655,37,'#c0b9b0',step*.18,.23)})
}

function originalDuel(){
let u=phase,second=u>=2,q=fract(u/2),p=clamp((q-.025)/.93),atk=second?'songkiem_ult':'songkiem_attack'
let l=second?.57:.378,h=second?.68:.56
let step=ramp(l-.28,l,p)*ramp(.91,h,p),stop=exp(-120*(p-l)**2),x=710+55*step,y=659-5*step
let xx=927-18*step+6*exp(-300*(p-l-.04)**2)
let defense=second?p<.58?p*.82:.475+1.25*(p-.58):p
sprite('khienmay_ult',defense,xx,651,219,-1)
sprite(atk,p,x,y,266,1)
fxQueue.push(()=>{if(step>.01){glow(x-44,656,46,'#c0b9b0',step*.22,.24)}
if(second&&p>.4&&p<.75){
g.save();g.globalCompositeOperation='screen'
let a=(p-.4)/.35;g.globalAlpha=sin(a*PI)*.7
for(let i=0;i<4;i++){
g.beginPath();g.ellipse(x,578,103-i*5,28+i*1.25,-.28,6*a-2.4,6*a-.12)
g.strokeStyle=['#fffdf2','#cfdbea','#c3e3ee','#c0ced9'][i];g.lineWidth=i==1?4:1.4;g.stroke()}
g.restore()}
soundAt('strike',(p-l)*1.86,336,.097,.36)
if(!second)soundAt('strike2',(p-h)*1.86,416,.066,.28)
hit(861,second?567:583,(p-l)*1.86,second?.79:.67)
if(!second)hit(865,558,(p-h)*1.86,.46)})
}
let solids
function bake(){
board=buf(1,1)
mask=buf(W,H);g=mask.getContext('2d');g.beginPath();g.moveTo(58,620);g.lineTo(327,500);g.lineTo(518,472);g.lineTo(1160,455);g.lineTo(1190,570);g.lineTo(1372,614);g.lineTo(1630,608);g.lineTo(1424,944);g.lineTo(891,944);g.lineTo(272,793);g.lineTo(92,715);g.closePath();g.fill()
vignette=buf(960,540);g=vignette.getContext('2d');g.scale(.5,.5)
let q=g.createRadialGradient(962,484,344,960,540,1170);q.addColorStop(0,'#090a1500');q.addColorStop(.67,'#0c13160e');q.addColorStop(1,'#060a114f')
g.fillStyle=q;g.fillRect(0,0,1920,1080)

}
function archery(){
let z=t%4,phase=clamp((z-.15)/2.875),flight=(z-2.03672)/.27328,K=!present('cungthu')||flight<1?0:sin(32*(z-2.31))*exp(-7*(z-2.31))
let X=1475,Y=627
glow(X,735,85,'#29151a',.61,.19);g.save();g.translate(X,735);g.transform(1,0,(key[0]+.5*key[2])/key[1],.54*key[2]/key[1],0,0);g.globalAlpha=.29;disc(0,-115,32,"#1d1121",45);for(let k of [-30,27,44])beam(0,-110,k,0,9,"#1d1121");g.restore()
glow(1476,746,65,'#170d0a',.46,.145)
trainingRig(K)
if(!present('cungthu'))return
soundAt('arrow',z-2.31,154,.054,.16)
sprite('cungthu_attack',phase,1160,733,169)
fxQueue.push(()=>{if(flight>0&&z<3.87){let f=clamp(flight),x=mix(1160+91*TO,X,f),y=mix(733-131*TO,Y,f)-8*sin(PI*f),dy=-9+9*cos(PI*f)-K*7
g.save();g.globalAlpha=ramp(3.87,3.52,z);beam(x-78,y+dy,x,y,2.1,'#362316');beam(x-79,y+dy-1,x,y-1,1,'#ffdb95')
beam(x-79,y+dy,x-64,y+dy*.84,4,'#b32314');g.restore()
hit(X,Y,z-2.31,.31)}})
}
function garden(){
g.save();g.globalCompositeOperation='screen'
for(let j=0;j<5;j++){let x=253+20*j,y=850+6*j
let u=fract(.33*t+j*.426);g.lineWidth=1.35;g.strokeStyle='#ffedba'
g.globalAlpha=.6*sin(PI*u);g.beginPath();g.ellipse(x,y,65*u,16*u,0,0,tau);g.stroke()}
g.restore()
if(night>.64)return;for(let j=0;j<2;j++){
let x=248+cos(t*.84+j*3.4)*106,y=803+sin(t*1.38+j)*32-22*j
g.save();g.translate(x,y);g.rotate(.25*cos(t+j));g.globalAlpha=.83
for(let k of [-1,1]){g.save();g.scale(k*(.09+.91*abs(cos(t*16+j))),1);g.rotate(.2*sin(t*21));disc(5,-4,5,'#722912',7);disc(5,-5,4,j?'#ffad24':'#eb9951',5);disc(3,2,3,j?'#a23417':'#f8cfa0',3.5);g.restore()}
beam(0,-3,0,7,1.6,'#422619');g.restore()}
}
function motes(){
g.save()
for(let i=0;i<85;i++){
let d=rnd(i+163),u=fract(rnd(i+33)+t*(.028+.051*d)),x=rnd(i)*1760-140+u*174+31*sin(t*1.7+i),y=940*u
g.globalAlpha=(1-.93*night)*min(1,7*u,9-9*u)*.85
g.save();g.translate(x,y);g.rotate(t*2+i)
if(i%7==0){g.scale(.32+.68*abs(sin(t*2+i)),1);g.fillStyle=i%2?'#d58931':'#e7b544';g.beginPath();g.moveTo(-8,0);g.quadraticCurveTo(0,-8,9,0);g.quadraticCurveTo(0,7,-8,0);g.fill()}
else disc(0,0,.5+1.72*d,'#ffefae')
g.restore()}
g.globalAlpha=1
if(night+dusk>.08){
g.globalCompositeOperation='lighter'
for(let i=0;i<55;i++){let x=37+rnd(i)*1590+33*sin(t*.83+i),y=402+493*rnd(i+75)+28*cos(t*1.32+i)
let f=(.1+.85*sin(t*1.7+i)**2)*(night+.11*dusk)
glow(x,y,11,'#c0d48e',f*.5);glow(x,y,3,'#eaf1bc',f*.8)}
}
g.restore()
}

function scene(){
beginRound();artTime(clock);wind();ground();atHome=true;courtyard();atHome=false;vong=true;let dau=fxQueue.length;arena();vong=false
for(let i=dau;i<fxQueue.length;i++){let F=fxQueue[i];fxQueue[i]=()=>{g.save();g.translate(836*(1-TO),654*(1-TO));g.scale(TO,TO);F();g.restore()}}
archery();settlePlayers()
actors.sort((a,b)=>a.y-b.y);for(let A of actors){
if(clarity>0){let h=A.ht*A.m
glow(A.x,A.y-h*.58,h*.78,'#faf4e9',.095*(1-night)*clarity*A.fade,1.15)
glow(A.x,A.y-h*.58,h*.78,'#0e1618',.18*night*clarity*A.fade,1.15)}
shadows(A)}
g.people()
for(let F of fxQueue)F()
garden();motes();frontLayer();
}

function draw(){

let [x,y,z]=cam
x=min(W-W/(2*z),max(W/(2*z),x));y=min(H-H/(2*z),max(H/(2*z),y))
g.setTransform(1920/W*z,0,0,1080/H*z,960-1920/W*z*x,CAO/2-1080/H*z*y)
if(gl)g.begin();viewMatrix=g.getTransform().inverse();scene()
g.setTransform(1,0,0,1,0,0)
g.drawImage(vignette,0,0,1920,CAO);if(gl)g.flush()
}

// The season shell replaces #game on navigation. Keep one canvas/atlas per tab.
const host=document.getElementById('game')
const hourControl=document.createElement('button')
hourControl.type='button'
hourControl.className='yard-hour'
let stage,prev=0,frame=0,loading=false,loaded=false,running=false,manual=false,visible=true
const buttons=new Map()
const periodNames=['Bình minh','Chính ngọ','Hoàng hôn','Đêm trăng']
function localTime(){let h=new Date().getHours();return h>=5&&h<9?0:h>=9&&h<16?1:h>=16&&h<19?2:3}
function refreshTime(){
  hourControl.title=periodNames[wanted]+' · Đổi thời điểm'
  hourControl.setAttribute('aria-label',hourControl.title)
  hourControl.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round">'+[
    '<path fill="currentColor" d="M5 17a7 7 0 0 1 14 0Z"/><path d="M2 17h20M6 21h12M12 2v4M3 6l3 3M21 6l-3 3"/>',
    '<circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    '<path fill="currentColor" d="M6 17q6-9 12 0Z"/><path d="M2 17h20M6 21h12M12 2v7M8 5l4 4 4-4"/>',
    '<path fill="currentColor" stroke="none" d="M22 14A10 10 0 1 1 10 2a9 9 0 0 0 12 12ZM17 1l1.5 4L22 7l-3.5 1.5L17 13l-2-4.5L11 7l4-2Z"/>'
  ][wanted]+'</svg>'
}

function setTime(next){
  wanted=next
  refreshTime()
  if(!running){clock=wanted;redraw()}
}
hourControl.addEventListener('click',()=>{manual=true;setTime((wanted+1)%4)})
function members(){
  // One representative per class. Prefer fighters fielded in this week's lineup.
  const reps=new Map()
  for(const p of [...lineup().map(id=>me(id)),...s.roster]){
    if(p&&order.includes(p.key)&&!reps.has(p.key))reps.set(p.key,p)
  }
  enabled.clear()
  for(const id of reps.keys())enabled.add(id)
  count=enabled.size
  arrange(choices()[0],true)
  roleChange.clear();moveFrom.clear()
  buttons.clear()
  for(const [key,p] of reps){
    const btn=document.createElement('button')
    btn.className='yard-unit'
    btn.type='button'
    btn.dataset.unit=key
    btn.dataset.id=p.id
    btn.dataset.tip=p.name+' · '+p.type+' · '+p.power+' lực · Phong độ '+fitness(p)+'%'
    btn.setAttribute('aria-label',p.name+' · '+p.type)
    btn.onclick=()=>showUnit(p.id)
    if(fitness(p)<40){
      const em=document.createElement('em')
      em.className='fatigue';em.textContent='Phong độ '+fitness(p)+'%';btn.append(em)
    }
    buttons.set(key,btn)
  }
}
function placeActors(){
  for(const a of actors){
    const button=buttons.get(a.name)
    if(!button)continue
    const [cx,cy,z]=cam,h=a.ht*a.m
    const x=(.5+(a.x-cx)*z/W)*100,y=(.5+(a.y-cy)*z/H)*100
    const height=h*z/H*100,width=max(3,h*.63*z/W*100)
    if(button.poseX===a.x&&button.poseY===a.y&&button.poseH===h)continue
    button.poseX=a.x;button.poseY=a.y;button.poseH=h
    button.style.left=(x-width/2).toFixed(2)+'%'
    button.style.top=(y-height).toFixed(2)+'%'
    button.style.width=width.toFixed(2)+'%'
    button.style.height=height.toFixed(2)+'%'
  }
}
function redraw(){
  if(!stage||!loaded||gl.isContextLost())return
  draw();placeActors()
}
function active(){
  return loaded&&stage?.isConnected&&visible&&!document.hidden&&!host.inert&&
    !document.querySelector('dialog[open],#combat:not([hidden])')&&!gl.isContextLost()
}
function wake(){
  const next=!!active()&&s.motion!==false
  if(running===next)return
  running=next
  if(!running){cancelAnimationFrame(frame);frame=0;return}
  prev=performance.now()
  frame=requestAnimationFrame(animate)
}
function animate(now){
  if(!running)return
  const dt=min(.085,max(0,(now-prev)/1000))
  if(dt>=.029){
    prev=now;t+=dt
    let d=wanted-clock
    if(d>2)d-=4
    if(d< -2)d+=4
    clock=abs(d)<.002?wanted:(clock+4+Math.sign(d)*min(abs(d),dt*.87))%4
    draw()
    if(floor((t-dt)*12)!==floor(t*12))placeActors()
  }
  frame=requestAnimationFrame(animate)
}
function showScene(show){
  if(!stage)return
  stage.classList.toggle('live-yard',show)
  for(const unit of stage.querySelectorAll('.villager')){
    unit.hidden=show
    const art=unit.querySelector('.actor')
    if(art)art.hidden=show
  }
}
function attach(){
  if(!loaded||!stage||gl.isContextLost())return
  stage.append(cv,hourControl,...buttons.values())
  if(capVe!==(capVe=capPhu().join()))B.length=0
  if(!manual)clock=wanted=localTime()
  if(s.motion===false)clock=wanted
  refreshTime();redraw();showScene(true);wake()
}
async function loadImage(name){
  const img=new Image()
  img.decoding='async'
  if(name==='colors'&&window.isSecureContext&&location.protocol!=='file:'){
    try{
      const {yardAtlas}=await import(new URL('atlas.js',assets).href)
      const blob=await yardAtlas(false)
      if(blob){
        const src=URL.createObjectURL(blob)
        try{img.src=src;await img.decode();return img}
        finally{URL.revokeObjectURL(src)}
      }
    }catch(error){console.warn('Nạp lại ảnh sân từ nguồn',error)}
  }
  img.src=new URL(name+'.webp',assets).href;await img.decode()
  return img
}
async function start(){
  loading=true
  cv=buf(1920,CAO);cv.className='yard-scene';cv.setAttribute('aria-hidden','true')
  const context=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false})
  if(!context||context.getParameter(context.MAX_TEXTURE_SIZE)<max(pack.width,pack.height))return
  const source=await Promise.all(['colors','normals','midday','moon','target','cap'].map(loadImage))
  atlas=source[0];normalMap=source[1];skyImages=source.slice(2)
  straw=Array.from({length:4},(_,i)=>[createButt(skyImages[2],i,false),createButt(skyImages[2],i,true)])
  for(const e of Object.values(sheets))e[0]={frames:e[7],shade:shadeToken}
  B=hybridPlates;water=hybrid=true
  bake();g=engine();g.load()
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();showScene(false);wake()})
  cv.addEventListener('webglcontextrestored',()=>{g=engine();g.load();attach()})
  loaded=true
  attach()
}
const visibility=new IntersectionObserver(items=>{
  for(const entry of items)if(entry.target===stage)visible=entry.isIntersecting
  wake()
})
function update(){
  const next=host.classList.contains('manor')?host.querySelector('.village'):null
  if(stage!==next){
    visibility.disconnect()
    stage=next
    visible=true
    if(stage){
      members()
      visibility.observe(stage)
      if(!loading)start().catch(error=>{showScene(false);console.warn('Phủ dùng tranh tĩnh',error.message)})
      else attach()
    }else buttons.clear()
  }
  wake()
}
function install(){
  const changes=new MutationObserver(update)
  changes.observe(host,{childList:true,attributes:true,attributeFilter:['inert','class']})
  for(const overlay of document.querySelectorAll('#popup,#combat')){
    changes.observe(overlay,{attributes:true,attributeFilter:['hidden','open']})
  }
  document.addEventListener('visibilitychange',wake)
  document.addEventListener('close',wake,true)
  window.addEventListener('pageshow',()=>{visible=true;wake()})
  window.addEventListener('pagehide',()=>{visible=false;wake()})
  setInterval(()=>{if(stage&&!manual&&localTime()!==wanted)setTime(localTime())},60000)
  update()
}
window.GSLongVan={snapshot(){return {loaded,running,seconds:t,period:periodNames[wanted],clock,units:stage?actors.map(a=>a.name):[],pair:pair.slice()}}}

const pack={"width":5760,"height":6782,"meta":{"songkiem_attack":[null,6,32,0.3867,0.9115,2.333,288,[[585,3,280,283,3,5],[1159,3,280,281,3,7],[871,3,281,283,3,5],[3,3,281,287,3,1],[3603,297,283,264,3,0],[3893,297,285,264,3,0],[4185,297,281,264,2,0],[4473,297,286,264,2,0],[5323,297,287,262,1,0],[291,3,288,288,0,0],[1445,3,277,279,0,9],[1459,1105,276,257,2,5],[1741,1105,276,257,2,5],[4589,571,229,260,9,2],[4825,571,220,260,16,2],[3,571,211,262,21,0],[4765,297,199,264,22,0],[4999,2805,263,214,20,50],[5269,2805,269,214,17,50],[3403,1371,274,250,11,14],[3683,1371,274,250,11,14],[2893,1105,272,256,12,8],[5051,571,269,259,14,5],[5327,571,266,259,17,5],[3,839,273,259,11,5],[283,839,272,259,11,5],[561,839,277,259,6,5],[845,839,278,259,5,5],[1129,839,280,259,3,5],[1415,839,281,259,3,5],[1703,839,280,259,3,5],[1989,839,281,259,3,5]]],"songkiem_ult":[null,6,32,0.3867,0.9115,2.333,288,[[2277,839,281,259,3,5],[2565,839,280,259,3,5],[2851,839,280,259,3,5],[2023,1105,278,257,5,7],[3171,1105,279,256,5,8],[4661,1371,278,247,5,17],[1507,2353,255,219,11,43],[4029,3027,241,206,11,56],[3739,3027,283,208,5,54],[3111,2581,288,215,0,47],[975,3459,287,200,1,62],[443,3247,255,203,0,59],[705,3247,287,204,1,58],[4277,3027,288,206,0,56],[439,1883,234,230,0,32],[2185,3027,194,212,44,50],[5545,2805,194,213,47,50],[2385,3027,235,212,39,50],[3,3027,268,214,0,50],[4277,1629,253,246,32,18],[3457,1105,253,255,35,9],[3137,839,288,259,0,5],[2307,1105,286,258,0,6],[3431,839,267,259,18,5],[3705,839,288,259,0,5],[2599,1105,288,257,0,7],[3999,839,288,259,0,5],[4293,839,284,259,0,5],[4583,839,281,259,2,5],[4871,839,282,259,2,5],[5159,839,281,259,3,5],[5447,839,279,259,5,5]]],"khienmay_ult":[null,6,32,0.4076,0.9661,2.333,288,[[2355,3,119,271,89,9],[2481,3,119,271,89,9],[1729,3,119,279,89,9],[1855,3,119,279,89,9],[2607,3,116,272,89,8],[2729,3,116,271,86,9],[2851,3,145,272,80,8],[3003,3,157,272,77,8],[1981,3,178,280,71,0],[2165,3,184,280,69,0],[4971,297,196,263,54,17],[4739,1629,255,237,29,44],[5001,1629,255,237,26,50],[221,1883,212,232,23,47],[3,1883,212,233,23,47],[5263,1629,208,236,27,44],[5477,1629,206,236,29,44],[4537,1629,195,241,39,39],[3963,1371,177,250,52,30],[5599,571,151,260,69,20],[5173,297,143,263,71,17],[4401,3,133,268,75,12],[3167,3,116,272,83,8],[3289,3,110,272,86,8],[3405,3,116,271,89,9],[3527,3,116,272,89,8],[3649,3,119,271,89,9],[3775,3,119,271,89,9],[3901,3,117,271,89,9],[4025,3,117,271,89,9],[4149,3,119,271,89,9],[4275,3,119,271,89,9]]],"giaodai_idle":[null,6,32,0.3477,0.849,2.333,156,[[5369,5943,130,106,13,28],[5505,5943,130,106,13,28],[3,6073,130,106,13,28],[139,6073,130,106,13,28],[275,6073,132,106,11,28],[413,6073,132,106,11,28],[551,6073,130,106,13,28],[687,6073,131,106,13,28],[825,6073,132,106,12,28],[963,6073,134,106,10,28],[1103,6073,134,106,10,28],[1243,6073,134,106,10,28],[1383,6073,134,106,10,28],[1523,6073,132,106,12,28],[1661,6073,132,106,12,28],[1799,6073,132,106,12,28],[1937,6073,132,106,12,28],[2075,6073,132,106,12,28],[2213,6073,134,106,10,28],[2353,6073,134,106,10,28],[2493,6073,134,106,10,28],[2633,6073,132,106,12,28],[2771,6073,132,106,12,28],[2909,6073,131,106,13,28],[3047,6073,132,106,11,28],[3185,6073,132,106,11,28],[3323,6073,132,106,11,28],[3461,6073,130,106,13,28],[3597,6073,130,106,13,28],[3733,6073,130,106,13,28],[3869,6073,130,106,13,28],[4005,6073,130,106,13,28]]],"cungthu_attack":[null,16,32,0.45519999999999994,0.9375333333333332,2.333,292,[[4,6186,292,292,0,0],[304,6186,292,292,0,0],[604,6186,292,292,0,0],[904,6186,292,292,0,0],[1204,6186,292,292,0,0],[1504,6186,292,292,0,0],[1804,6186,292,292,0,0],[2104,6186,292,292,0,0],[2404,6186,292,292,0,0],[2704,6186,292,292,0,0],[3004,6186,292,292,0,0],[3304,6186,292,292,0,0],[3604,6186,292,292,0,0],[3904,6186,292,292,0,0],[4204,6186,292,292,0,0],[4504,6186,292,292,0,0],[4,6486,292,292,0,0],[304,6486,292,292,0,0],[604,6486,292,292,0,0],[904,6486,292,292,0,0],[1204,6486,292,292,0,0],[1504,6486,292,292,0,0],[1804,6486,292,292,0,0],[2104,6486,292,292,0,0],[2404,6486,292,292,0,0],[2704,6486,292,292,0,0],[3004,6486,292,292,0,0],[3304,6486,292,292,0,0],[3604,6486,292,292,0,0],[3904,6486,292,292,0,0],[4204,6486,292,292,0,0],[4504,6486,292,292,0,0]]],"thaythuoc_idle":[null,6,32,0.5352,0.9609,2.3330417031204433,156,[[1503,5665,71,133,39,19],[1581,5665,71,133,39,19],[1659,5665,71,133,39,19],[1737,5665,71,133,39,19],[1815,5665,71,133,39,19],[5687,4451,70,133,40,19],[1893,5665,70,133,40,19],[1969,5665,70,133,40,19],[2045,5665,71,133,39,19],[2123,5665,71,133,39,19],[2201,5665,71,133,39,19],[2279,5665,71,133,39,19],[2357,5665,71,133,39,19],[2435,5665,71,133,39,19],[2513,5665,71,133,39,19],[2591,5665,71,133,39,19],[2669,5665,71,133,39,19],[2747,5665,71,133,39,19],[2825,5665,71,133,39,19],[2903,5665,71,133,39,19],[2981,5665,71,133,39,19],[3059,5665,71,133,39,19],[3137,5665,71,133,39,19],[3215,5665,71,133,39,19],[3293,5665,71,133,39,19],[3371,5665,71,133,39,19],[3449,5665,71,133,39,19],[3527,5665,71,133,39,19],[3605,5665,71,133,39,19],[3683,5665,71,133,39,19],[3761,5665,71,133,39,19],[3839,5665,71,133,39,19]]],"nongbinh_idle":[null,6,32,0.4948,0.9323,2.333,156,[[3995,5511,85,137,44,11],[4087,5511,85,137,44,11],[4179,5511,85,137,44,11],[4271,5511,85,137,44,11],[4363,5511,85,137,44,11],[4455,5511,85,137,44,11],[4547,5511,85,137,44,11],[4639,5511,85,137,44,11],[4731,5511,85,137,44,11],[4823,5511,85,137,44,11],[4915,5511,85,137,44,11],[5007,5511,85,137,44,11],[5099,5511,85,137,44,11],[5191,5511,85,137,44,11],[5283,5511,85,137,44,11],[5375,5511,85,137,44,11],[5467,5511,85,137,44,11],[5559,5511,85,137,44,11],[5651,5511,85,137,44,11],[3,5665,85,137,44,11],[95,5665,85,137,44,11],[187,5665,85,137,44,11],[279,5665,85,137,44,11],[371,5665,85,137,44,11],[463,5665,85,137,44,11],[555,5665,85,137,44,11],[647,5665,85,137,44,11],[739,5665,85,137,44,11],[831,5665,85,137,44,11],[923,5665,85,137,44,11],[1015,5665,85,137,44,11],[1107,5665,85,137,44,11]]],"tangnhan_move":[null,6,15,0.2589654639510672,0.9479166666666666,1.0936132983377078,156,[[2939,5511,99,139,37,11],[3045,5511,104,139,32,11],[3155,5511,102,140,32,10],[3263,5511,100,140,35,10],[2343,5511,94,142,41,8],[2443,5511,94,141,43,8],[1553,5511,90,144,47,6],[2543,5511,91,142,46,8],[2641,5511,92,142,44,9],[2739,5511,99,141,39,10],[1649,5511,98,143,40,9],[1753,5511,92,143,44,9],[1153,5511,90,145,46,7],[1851,5511,89,144,46,7],[1947,5511,88,144,47,6]]],"codong_idle":[null,6,32,0.4492,0.9505,1.75,216,[[1269,3459,131,200,34,7],[1407,3459,131,200,34,7],[1545,3459,131,200,34,7],[1683,3459,131,200,34,7],[1821,3459,131,200,34,7],[1959,3459,130,200,34,7],[2095,3459,130,200,34,7],[2231,3459,130,200,34,7],[2367,3459,130,200,34,7],[2503,3459,131,200,34,7],[2641,3459,133,200,33,7],[2781,3459,133,200,33,7],[3733,3247,138,201,32,6],[3877,3247,138,201,32,6],[4021,3247,139,201,31,6],[4167,3247,135,201,31,6],[4309,3247,135,201,31,6],[4451,3247,136,201,30,6],[4593,3247,141,201,30,6],[4741,3247,142,201,29,6],[4889,3247,142,201,29,6],[2921,3459,142,200,29,7],[3069,3459,142,200,29,7],[3217,3459,142,200,29,7],[3365,3459,142,200,29,7],[3513,3459,135,200,30,7],[3655,3459,135,200,30,7],[3797,3459,135,200,30,7],[3939,3459,137,200,31,7],[4083,3459,137,200,32,7],[4227,3459,136,200,32,7],[4369,3459,132,200,33,7]]],"trongtran_attack":[null,6,18,0.5052,0.9270999999999999,1.3123359580052494,196,[[5671,4637,76,171,60,13],[2923,4817,79,171,60,13],[3009,4817,78,171,60,13],[3093,4817,77,171,60,13],[3587,4451,78,173,60,11],[3503,4451,77,175,60,9],[3177,4817,78,172,58,12],[3261,4817,81,172,56,12],[3349,4817,81,172,55,12],[3437,4817,81,172,53,12],[3525,4817,81,172,53,12],[3613,4817,81,171,54,13],[3701,4817,80,171,54,13],[3787,4817,79,171,56,13],[3873,4817,77,171,59,13],[3957,4817,77,171,60,13],[4041,4817,77,171,60,13],[4125,4817,77,171,60,13]]],"thanhdong_move":[null,6,32,0.4818,0.9635416666666666,2.3330417031204433,174,[[459,4997,86,170,47,0],[551,4997,86,169,47,0],[643,4997,86,169,47,1],[735,4997,86,169,47,1],[827,4997,85,170,47,1],[4209,4817,86,172,47,2],[4301,4817,86,172,47,2],[4393,4817,86,172,47,2],[4485,4817,86,171,47,1],[3671,4451,85,173,47,0],[3763,4451,86,173,47,0],[4577,4817,86,171,47,1],[4669,4817,86,171,47,1],[4761,4817,86,172,47,0],[4853,4817,86,172,47,0],[4945,4817,86,172,47,0],[919,4997,86,170,47,1],[1011,4997,86,170,47,1],[1103,4997,88,169,46,2],[1197,4997,89,169,45,2],[1293,4997,89,169,45,2],[1389,4997,90,170,44,1],[1485,4997,89,170,45,1],[5037,4817,89,171,45,0],[5133,4817,88,171,46,0],[5227,4817,87,171,47,0],[1581,4997,87,170,46,0],[1675,4997,86,170,47,0],[1767,4997,86,170,47,0],[1859,4997,86,170,47,0],[1951,4997,86,170,47,0],[2043,4997,86,170,47,0]]],"thanco_idle":[null,6,32,0.46880000000000005,0.9479000000000001,2.3330417031204433,288,[[221,571,176,261,65,14],[403,571,176,261,65,14],[585,571,176,261,65,14],[3,1105,176,260,65,14],[185,1105,176,260,65,14],[767,571,176,261,65,14],[949,571,176,261,65,14],[367,1105,176,260,65,14],[549,1105,176,260,65,14],[731,1105,176,260,65,14],[1131,571,176,261,65,14],[1313,571,176,261,65,14],[1495,571,176,261,65,14],[1677,571,176,261,65,14],[1859,571,176,261,65,14],[913,1105,176,260,65,14],[2041,571,176,261,65,14],[2223,571,176,261,65,14],[2405,571,176,261,65,14],[2587,571,176,261,65,14],[2769,571,176,261,65,14],[2951,571,176,261,65,14],[1095,1105,176,260,65,14],[3133,571,176,261,65,14],[3315,571,176,261,65,14],[3497,571,176,261,65,14],[3679,571,176,261,65,14],[1277,1105,176,260,65,14],[3861,571,176,261,65,14],[4043,571,176,261,65,14],[4225,571,176,261,65,14],[4407,571,176,261,65,14]]],"phuthuyen_idle":[null,6,32,0.452,0.9297,2.3330417031204433,288,[[1769,2353,215,218,44,50],[1991,2353,215,218,44,50],[2213,2353,215,218,44,50],[2435,2353,215,218,44,50],[2657,2353,215,218,44,50],[2879,2353,214,218,45,50],[3099,2353,215,218,44,50],[3321,2353,215,218,44,50],[3543,2353,215,218,44,50],[3765,2353,215,218,44,50],[3987,2353,215,218,44,50],[4209,2353,215,218,44,50],[4431,2353,215,218,44,50],[4653,2353,215,218,44,50],[4875,2353,215,218,44,50],[5097,2353,215,218,44,50],[5319,2353,215,218,44,50],[5541,2353,215,218,44,50],[3,2581,215,218,44,50],[225,2581,215,218,44,50],[447,2581,215,218,44,50],[669,2581,215,218,44,50],[891,2581,215,218,44,50],[1113,2581,215,218,44,50],[1335,2581,215,218,44,50],[1557,2581,215,218,44,50],[1779,2581,215,218,44,50],[2001,2581,215,218,44,50],[2223,2581,215,218,44,50],[2445,2581,215,218,44,50],[2667,2581,215,218,44,50],[2889,2581,215,218,44,50]]],"dovat_idle":[null,6,32,0.5078,0.9245,2.3330417031204433,288,[[3717,1105,164,251,62,17],[3887,1105,164,251,62,17],[4057,1105,164,251,62,17],[4227,1105,164,251,62,17],[4397,1105,164,251,62,17],[4567,1105,164,251,62,17],[4737,1105,164,251,62,17],[4907,1105,164,251,62,17],[5077,1105,164,251,62,17],[5247,1105,164,251,62,17],[5417,1105,164,251,62,17],[5587,1105,164,251,62,17],[3,1371,164,251,62,17],[173,1371,164,251,62,17],[343,1371,164,251,62,17],[513,1371,164,251,62,17],[683,1371,164,251,62,17],[853,1371,164,251,62,17],[1023,1371,164,251,62,17],[1193,1371,164,251,62,17],[1363,1371,164,251,62,17],[1533,1371,164,251,62,17],[1703,1371,164,251,62,17],[1873,1371,164,251,62,17],[2043,1371,164,251,62,17],[2213,1371,164,251,62,17],[2383,1371,164,251,62,17],[2553,1371,164,251,62,17],[2723,1371,164,251,62,17],[2893,1371,164,251,62,17],[3063,1371,164,251,62,17],[3233,1371,164,251,62,17]]],"hoaho_idle":[null,6,32,0.5065,0.9635000000000001,2.3330417031204433,288,[[4541,3,143,268,86,11],[4691,3,143,267,86,12],[4841,3,143,267,86,12],[4991,3,143,267,86,12],[5141,3,143,267,86,12],[5291,3,143,267,86,12],[5441,3,143,267,86,12],[5591,3,143,268,86,11],[3,297,143,268,86,11],[153,297,143,268,86,11],[303,297,143,268,86,11],[453,297,143,268,86,11],[603,297,143,268,86,11],[753,297,143,268,86,11],[903,297,143,267,86,12],[1053,297,143,267,86,12],[1203,297,143,267,86,12],[1353,297,143,267,86,12],[1503,297,143,267,86,12],[1653,297,143,267,86,12],[1803,297,143,267,86,12],[1953,297,143,267,86,12],[2103,297,143,267,86,12],[2253,297,143,267,86,12],[2403,297,143,268,86,11],[2553,297,143,268,86,11],[2703,297,143,268,86,11],[2853,297,143,268,86,11],[3003,297,143,268,86,11],[3153,297,143,268,86,11],[3303,297,143,268,86,11],[3453,297,143,268,86,11]]],"lienchau_idle":[null,6,32,0.4948,0.8854,2.333,288,[[5563,1883,130,221,93,35],[4591,2123,129,221,94,35],[4727,2123,129,221,94,35],[4863,2123,129,221,94,35],[4999,2123,129,221,94,35],[5135,2123,129,222,94,34],[5271,2123,129,222,94,34],[5617,297,131,224,94,32],[5625,1371,132,224,93,32],[1951,1883,132,224,93,32],[2089,1883,130,224,94,32],[2225,1883,130,224,94,32],[2361,1883,130,224,94,32],[2497,1883,130,224,94,32],[2633,1883,130,224,94,32],[2769,1883,131,224,93,32],[2907,1883,131,224,93,32],[3045,1883,130,224,93,32],[3181,1883,129,224,94,32],[5407,2123,131,222,94,34],[5545,2123,131,222,94,34],[3,2353,129,222,94,34],[139,2353,129,221,94,35],[275,2353,131,221,94,35],[413,2353,131,221,94,35],[551,2353,129,221,94,35],[687,2353,129,221,94,35],[823,2353,129,221,94,35],[959,2353,129,221,94,35],[1095,2353,129,221,94,35],[1231,2353,131,221,94,35],[1369,2353,131,221,94,35]]],"nguoinhai_idle":[null,6,32,0.5104,0.9349,2.3330417031204433,288,[[4945,1371,163,247,57,24],[5115,1371,163,248,57,23],[5285,1371,163,248,57,23],[5455,1371,163,248,57,23],[3,1629,164,248,56,23],[173,1629,164,248,56,23],[343,1629,164,248,56,23],[513,1629,164,248,56,23],[683,1629,164,248,56,23],[853,1629,167,248,53,23],[1027,1629,167,248,53,23],[4147,1371,167,249,53,23],[1201,1629,167,248,53,23],[1375,1629,167,248,53,23],[1549,1629,167,248,53,23],[1723,1629,165,248,55,23],[1895,1629,166,248,54,23],[2067,1629,164,248,56,23],[2237,1629,164,248,56,23],[2407,1629,164,247,56,24],[2577,1629,164,247,56,24],[2747,1629,163,247,57,24],[2917,1629,163,247,57,24],[3087,1629,163,247,57,24],[4321,1371,163,249,57,23],[3257,1629,163,248,57,23],[3427,1629,163,248,57,23],[4491,1371,163,249,57,23],[3597,1629,163,248,57,23],[3767,1629,163,248,57,23],[3937,1629,163,248,57,23],[4107,1629,163,248,57,23]]],"giaodai_attack":[null,6,32,0.27028,0.8824602272727272,2.333,352,[[5379,3871,226,185,24,126],[3,4069,226,185,24,126],[235,4069,226,185,24,126],[467,4069,229,185,23,126],[3,4261,229,183,19,128],[239,4261,233,184,13,127],[2053,4261,237,182,6,129],[3053,4261,351,180,1,131],[3411,4261,247,179,0,132],[3243,4451,253,177,2,134],[5321,4817,298,171,21,140],[4981,4997,319,167,0,144],[311,5175,283,165,36,146],[1191,5175,237,162,31,149],[1435,5175,257,162,29,149],[1699,5175,290,162,29,149],[1995,5175,292,162,27,149],[2293,5175,292,162,27,149],[2591,5175,290,162,29,149],[601,5175,290,164,29,147],[897,5175,288,164,31,147],[2135,4997,283,170,36,141],[3855,4451,257,174,29,137],[3665,4261,248,180,19,131],[2297,4261,235,181,19,130],[2539,4261,234,182,18,129],[703,4069,228,185,22,126],[937,4069,231,185,21,126],[1175,4069,227,185,23,126],[1409,4069,227,185,23,126],[1643,4069,227,185,23,126],[1877,4069,227,185,23,126]]],"dovat_attack":[null,6,17,0.5083659131205674,0.9245000633232016,1.2394284047827355,212,[[5611,3871,123,185,44,13],[2111,4069,123,185,46,13],[479,4261,122,184,47,14],[607,4261,112,184,50,14],[725,4261,115,183,51,15],[847,4261,131,183,53,15],[985,4261,130,184,54,14],[1121,4261,130,184,54,14],[1257,4261,128,183,56,15],[1391,4261,126,183,56,15],[1523,4261,119,183,55,15],[1649,4261,108,184,52,14],[5645,3667,111,185,51,13],[4795,3871,117,187,49,11],[4919,3871,121,187,46,11],[2241,4069,122,186,45,12],[2369,4069,122,186,45,12]]],"tangnhan_attack":[null,8,28,0.4505,0.8672,1.1665208515602217,212,[[1533,5943,114,117,50,69],[1653,5943,115,117,50,69],[3193,5943,114,116,50,69],[3313,5943,114,116,50,69],[3433,5943,119,116,50,70],[3559,5943,123,116,50,70],[3689,5943,128,116,50,70],[3823,5943,135,116,50,70],[3965,5943,146,116,50,70],[4117,5943,150,116,50,70],[4273,5943,156,116,50,70],[5205,5943,158,114,50,72],[4435,5943,160,115,50,71],[4601,5943,150,116,50,70],[4757,5943,146,116,50,70],[4909,5943,143,116,50,70],[5059,5943,140,116,50,70],[1775,5943,135,117,50,69],[1917,5943,128,117,50,69],[2051,5943,128,117,50,69],[2185,5943,126,118,50,68],[2317,5943,122,118,50,68],[2445,5943,119,118,50,68],[2571,5943,117,118,50,68],[2695,5943,119,118,50,68],[2821,5943,117,118,50,68],[2945,5943,118,118,50,68],[3069,5943,118,118,50,68]]],"nongbinh_attack":[null,6,32,0.48716979805725974,0.8724027351738242,2.333,212,[[2849,5349,91,153,69,34],[2947,5349,93,153,67,34],[3047,5349,87,153,67,34],[3141,5349,82,153,69,34],[3545,5175,71,158,69,29],[5691,3247,60,174,70,13],[5689,1629,59,177,71,10],[4119,4451,69,173,63,14],[3835,5175,78,156,57,31],[3919,5175,80,156,59,31],[4195,4451,76,173,73,14],[5683,2123,73,177,76,10],[5307,4997,83,167,76,20],[3369,5511,112,139,76,48],[1293,5665,106,136,76,51],[3487,5511,106,139,76,48],[3599,5511,105,140,76,47],[2041,5511,107,143,76,44],[1249,5511,107,145,76,42],[4549,5349,108,150,74,37],[4321,5349,109,151,71,36],[4437,5349,106,152,69,35],[3229,5349,94,153,70,34],[3329,5349,93,153,67,34],[3429,5349,93,153,67,34],[3529,5349,93,153,67,34],[3629,5349,93,153,67,34],[3729,5349,93,153,67,34],[3829,5349,93,153,67,34],[3929,5349,93,153,67,34],[4029,5349,93,153,67,34],[4129,5349,93,153,67,34]]],"phuthuyen_attack":[null,8,39,0.3906,0.8802,1.6247969003874516,212,[[5617,5665,112,127,4,61],[3,5809,107,127,1,61],[1719,5809,98,126,2,62],[1823,5809,93,126,5,62],[117,5809,94,127,7,62],[1923,5809,92,126,10,63],[217,5809,85,127,18,60],[4411,5665,90,129,14,58],[4507,5665,98,130,8,57],[4611,5665,102,129,5,58],[309,5809,103,128,5,59],[4719,5665,99,130,11,58],[419,5809,86,128,23,60],[1449,5943,78,122,31,66],[5073,5809,113,123,20,65],[5193,5809,146,124,24,64],[5345,5809,164,124,30,64],[5515,5809,176,124,30,64],[3,5943,182,124,30,64],[191,5943,212,124,0,64],[409,5943,212,124,0,64],[627,5943,212,124,0,64],[845,5943,212,124,0,64],[2021,5809,180,125,32,63],[2207,5809,177,125,33,63],[2391,5809,176,125,33,63],[2573,5809,172,125,31,63],[2751,5809,168,125,31,63],[2925,5809,163,125,31,63],[3095,5809,158,125,31,63],[3259,5809,149,126,27,62],[511,5809,149,127,21,61],[667,5809,146,127,18,61],[819,5809,142,128,17,60],[4825,5665,135,129,16,59],[4967,5665,133,129,15,59],[5107,5665,132,129,13,59],[5245,5665,128,129,15,59],[5379,5665,125,129,14,59]]],"nguoinhai_attack":[null,8,32,0.4544,0.8255,1.3331666874973962,212,[[3415,5809,89,126,52,51],[967,5809,92,127,49,50],[3511,5809,96,125,45,52],[3613,5809,110,126,42,51],[3917,5665,100,133,51,44],[3711,5511,88,139,53,38],[1199,5665,88,138,52,39],[2845,5511,88,142,52,35],[3729,5809,108,126,49,51],[1063,5943,131,123,49,54],[3843,5809,131,125,49,52],[3981,5809,116,125,51,52],[1201,5943,95,124,53,53],[4103,5809,91,126,52,51],[1303,5943,140,124,12,53],[4201,5809,137,126,14,51],[4345,5809,131,126,18,51],[5511,5665,100,129,41,48],[4023,5665,89,134,52,43],[3805,5511,90,140,51,37],[2155,5511,89,143,50,34],[1065,5809,130,127,49,50],[4483,5809,128,125,51,52],[4617,5809,126,125,51,52],[4749,5809,125,125,50,52],[1201,5809,111,127,52,50],[1319,5809,103,127,52,50],[1429,5809,91,127,52,50],[1527,5809,89,127,52,50],[4881,5809,89,126,52,51],[4977,5809,89,126,52,51],[1623,5809,89,128,52,49]]],"khienmay_idle":[null,6,32,0.4076,0.9688000000000001,2.125,212,[[5037,3247,87,202,65,5],[5131,3247,87,202,65,5],[5225,3247,87,202,65,5],[5319,3247,87,202,65,5],[5413,3247,87,202,65,5],[5507,3247,87,201,65,6],[999,3247,86,203,65,4],[1091,3247,86,203,65,4],[1183,3247,86,203,65,4],[1275,3247,85,203,66,4],[1367,3247,85,203,65,4],[1459,3247,85,203,64,4],[1551,3247,85,203,63,4],[1643,3247,84,203,63,4],[1733,3247,84,203,62,4],[1823,3247,83,203,62,4],[5601,3247,83,202,61,5],[3,3459,84,202,61,5],[93,3459,84,202,61,5],[183,3459,83,202,62,5],[273,3459,84,202,61,5],[363,3459,83,202,62,5],[453,3459,83,202,62,5],[1913,3247,83,203,61,4],[2003,3247,83,203,61,4],[2093,3247,82,203,62,4],[2181,3247,82,203,62,4],[2269,3247,83,203,63,4],[2359,3247,85,203,63,4],[2451,3247,85,203,64,4],[2543,3247,85,203,65,4],[2635,3247,84,203,66,4]]],"tangnhan_idle":[null,6,32,0.5,0.9375,2.3330417031204433,212,[[3919,4261,142,179,43,22],[4067,4261,142,179,43,22],[4215,4261,142,179,43,22],[4363,4261,142,179,43,22],[4511,4261,142,179,43,22],[4659,4261,142,179,43,22],[4807,4261,142,179,43,22],[4955,4261,142,179,43,22],[5103,4261,142,179,43,22],[5251,4261,142,179,43,22],[5399,4261,142,179,43,22],[5547,4261,142,179,43,22],[3,4451,142,179,43,22],[151,4451,142,179,43,22],[299,4451,142,179,43,22],[447,4451,142,179,43,22],[595,4451,142,179,43,22],[743,4451,142,179,43,22],[891,4451,142,179,43,22],[1039,4451,142,179,43,22],[1187,4451,142,179,43,22],[1335,4451,142,179,43,22],[1483,4451,142,179,43,22],[1631,4451,142,179,43,22],[1779,4451,142,179,43,22],[1927,4451,142,179,43,22],[2075,4451,142,179,43,22],[2223,4451,142,179,43,22],[2371,4451,142,179,43,22],[2519,4451,142,179,43,22],[2667,4451,142,179,43,22],[2815,4451,142,179,43,22]]],"songkiem_idle":[null,6,32,0.3867,0.9115,1.917,250,[[3317,1883,246,223,2,6],[3569,1883,246,223,2,6],[3821,1883,242,223,4,6],[4069,1883,242,223,4,6],[4317,1883,242,224,4,5],[4565,1883,242,224,4,5],[4813,1883,244,224,4,5],[5063,1883,244,224,2,5],[5313,1883,244,224,2,5],[3,2123,244,224,2,5],[253,2123,250,224,0,5],[509,2123,248,224,0,5],[679,1883,250,225,0,5],[763,2123,250,224,0,5],[1019,2123,250,224,0,5],[1275,2123,250,224,0,5],[1531,2123,250,224,0,5],[1787,2123,248,224,0,5],[2041,2123,250,224,0,5],[935,1883,250,225,0,5],[1191,1883,250,225,0,5],[2297,2123,250,224,0,5],[2553,2123,250,224,0,5],[2809,2123,246,224,0,5],[3061,2123,250,224,0,5],[3317,2123,250,223,0,6],[3573,2123,250,223,0,6],[3829,2123,249,223,0,6],[1447,1883,246,225,0,4],[4085,2123,246,223,0,6],[4337,2123,248,223,0,6],[1699,1883,246,225,2,4]]],"thanhdong_idle":[null,6,32,0.4818,0.9818000000000001,2.3330417031204433,174,[[4277,4451,87,173,44,0],[4371,4451,87,173,44,0],[4465,4451,87,173,44,0],[4559,4451,87,173,44,0],[4653,4451,87,173,44,0],[4747,4451,87,173,44,0],[4841,4451,87,173,44,0],[4935,4451,87,173,44,0],[5029,4451,87,173,44,0],[5123,4451,87,173,44,0],[5217,4451,87,173,44,0],[5311,4451,87,173,44,0],[5405,4451,87,173,44,0],[5499,4451,87,173,44,0],[5593,4451,87,173,44,0],[3,4637,87,173,44,0],[97,4637,87,173,44,0],[191,4637,87,173,44,0],[285,4637,87,173,44,0],[379,4637,87,173,44,0],[473,4637,87,173,44,0],[567,4637,87,173,44,0],[661,4637,87,173,44,0],[755,4637,87,173,44,0],[849,4637,87,173,44,0],[943,4637,87,173,44,0],[1037,4637,87,173,44,0],[1131,4637,87,173,44,0],[1225,4637,87,173,44,0],[1319,4637,87,173,44,0],[1413,4637,87,173,44,0],[1507,4637,87,173,44,0]]],"thanhdong_settle":[null,6,13,0.4818,0.9818,0.9477981918926801,174,[[2425,4997,86,170,47,0],[2517,4997,86,170,47,0],[2609,4997,87,170,47,0],[2703,4997,88,170,46,0],[2797,4997,88,170,46,0],[5625,4817,88,172,46,1],[3,4997,87,172,46,1],[97,4997,87,172,45,1],[191,4997,87,172,44,1],[1601,4637,87,173,44,0],[1695,4637,87,173,44,0],[1789,4637,87,173,44,0],[1883,4637,87,173,44,0]]],"thanhdong_ult":[null,6,27,0.4831020833333333,0.9818000000000001,1.968503937007874,174,[[1977,4637,87,173,44,0],[2071,4637,88,173,44,0],[2165,4637,91,173,44,0],[2263,4637,92,173,44,0],[2361,4637,95,173,43,0],[2463,4637,95,173,43,0],[2565,4637,95,173,42,0],[2667,4637,93,173,42,0],[2767,4637,88,173,41,0],[2861,4637,84,173,41,0],[2951,4637,83,173,41,0],[3041,4637,82,173,41,0],[3129,4637,82,173,40,0],[3217,4637,81,173,40,0],[3305,4637,81,173,40,0],[3393,4637,80,173,41,0],[3479,4637,80,173,41,0],[3565,4637,80,173,41,0],[3651,4637,81,173,41,0],[3739,4637,82,173,41,0],[3827,4637,83,173,41,0],[3917,4637,84,173,42,0],[4007,4637,85,173,42,0],[4099,4637,85,173,43,0],[4191,4637,86,173,43,0],[4283,4637,87,173,43,0],[4377,4637,86,173,44,0]]],"hoaho_ult":[null,6,28,0.5065,0.9635000000000001,2.041411490230388,168,[[2887,5175,87,159,49,5],[2981,5175,88,159,49,5],[3075,5175,88,159,49,5],[3623,5175,96,158,50,5],[3725,5175,103,157,50,5],[4005,5175,114,156,45,5],[4125,5175,115,155,44,6],[4247,5175,112,155,42,6],[4365,5175,111,155,42,6],[4483,5175,110,155,42,6],[4599,5175,108,155,42,6],[4713,5175,108,155,42,6],[4827,5175,108,155,42,6],[4941,5175,108,155,42,6],[5055,5175,148,155,0,6],[5209,5175,108,155,42,6],[5323,5175,108,155,42,6],[5437,5175,108,155,42,6],[5551,5175,108,155,42,6],[3,5349,110,155,42,6],[119,5349,111,155,43,6],[237,5349,108,155,45,6],[351,5349,103,155,46,6],[461,5349,94,156,47,5],[3169,5175,90,159,48,5],[3265,5175,87,159,49,5],[3359,5175,87,159,49,5],[3453,5175,86,159,49,5]]],"nongbinh_ult":[null,6,32,0.4948,0.9323,2.333,168,[[4757,5349,88,147,50,12],[4851,5349,88,147,50,12],[4945,5349,89,147,50,12],[5041,5349,90,147,50,12],[5137,5349,91,147,50,12],[5235,5349,94,147,49,12],[1363,5511,92,146,50,13],[5335,5349,91,148,50,11],[4229,5349,86,153,51,6],[4663,5349,87,150,51,9],[4119,5665,90,132,51,27],[4215,5665,92,132,50,27],[4313,5665,92,132,50,27],[1405,5665,91,135,51,24],[3901,5511,88,140,51,19],[2251,5511,86,144,51,15],[1461,5511,86,145,51,14],[5433,5349,88,147,49,12],[5527,5349,87,147,50,12],[5621,5349,90,147,48,12],[3,5511,90,147,48,12],[99,5511,90,147,48,12],[195,5511,90,147,48,12],[291,5511,88,147,50,12],[385,5511,90,147,48,12],[481,5511,90,147,48,12],[577,5511,90,147,48,12],[673,5511,90,147,48,12],[769,5511,90,147,48,12],[865,5511,90,147,48,12],[961,5511,90,147,48,12],[1057,5511,90,147,48,12]]],"thaythuoc_ult":[null,6,27,0.5365020833333333,0.9609,1.968503937007874,182,[[5665,5175,82,155,46,22],[561,5349,82,155,46,22],[649,5349,82,155,46,22],[737,5349,82,155,46,22],[825,5349,82,155,46,22],[913,5349,82,155,46,22],[1001,5349,82,155,46,22],[1089,5349,82,155,46,22],[1177,5349,82,155,46,22],[1265,5349,82,155,46,22],[1353,5349,82,155,46,22],[1441,5349,82,155,46,22],[1529,5349,82,155,46,22],[1617,5349,82,155,46,22],[1705,5349,82,155,46,22],[1793,5349,82,155,46,22],[1881,5349,82,155,46,22],[1969,5349,82,155,46,22],[2057,5349,82,155,46,22],[2145,5349,82,155,46,22],[2233,5349,82,155,46,22],[2321,5349,82,155,46,22],[2409,5349,82,155,46,22],[2497,5349,82,155,46,22],[2585,5349,82,155,46,22],[2673,5349,82,155,46,22],[2761,5349,82,155,46,22]]],"codong_attack":[null,6,32,0.4492,0.9505,2.333,206,[[2997,3667,124,191,32,7],[3127,3667,124,191,32,7],[3257,3667,124,192,32,6],[3387,3667,126,192,32,6],[3519,3667,137,192,21,6],[3663,3667,150,192,9,6],[3819,3667,143,192,15,6],[3969,3667,132,192,26,6],[4107,3667,122,192,36,6],[4235,3667,126,192,33,6],[4367,3667,132,192,32,6],[4505,3667,132,192,31,6],[4643,3667,130,192,31,6],[4779,3667,121,192,32,6],[4907,3667,119,192,35,6],[5033,3667,117,192,37,6],[5157,3667,115,192,38,6],[5279,3667,114,192,40,6],[5399,3667,115,192,40,6],[5521,3667,118,192,40,6],[3,3871,116,192,42,6],[125,3871,118,191,41,7],[249,3871,118,191,39,7],[373,3871,119,191,38,7],[499,3871,120,191,38,7],[625,3871,121,191,37,7],[753,3871,122,191,34,7],[881,3871,123,191,33,7],[1011,3871,124,191,32,7],[1141,3871,124,191,32,7],[1271,3871,124,191,32,7],[1401,3871,124,191,32,7]]],"codong_ult":[null,6,32,0.4492,0.9505,2.333,206,[[1531,3871,124,192,32,6],[1661,3871,124,192,32,6],[1791,3871,124,192,32,6],[1921,3871,124,192,32,6],[4507,3459,137,199,20,7],[5141,3459,150,197,13,9],[1223,3667,156,195,16,11],[1839,3667,160,194,14,12],[2005,3667,150,194,35,12],[4651,3459,163,199,21,7],[4571,3027,179,206,25,0],[5297,3459,160,197,37,0],[5463,3459,153,197,35,0],[3,3667,195,197,11,0],[205,3667,164,197,0,0],[375,3667,166,198,3,0],[547,3667,202,198,4,0],[2161,3667,164,193,0,5],[2051,3871,180,192,0,6],[2237,3871,185,192,8,6],[2429,3871,183,192,14,6],[2619,3871,187,192,13,6],[2813,3871,190,192,14,6],[3009,3871,187,192,18,6],[3203,3871,182,192,24,6],[3391,3871,181,191,25,7],[3579,3871,178,192,28,6],[3763,3871,176,192,30,6],[3945,3871,124,191,32,7],[4075,3871,124,191,32,7],[4205,3871,124,192,32,6],[4335,3871,124,191,32,7]]],"dovat_ult":[null,6,20,0.5078,0.9245,1.458151064450277,236,[[4757,3027,135,206,49,14],[4899,3027,135,206,49,14],[5041,3027,135,206,49,14],[2725,3247,138,203,53,17],[2869,3247,140,203,55,17],[4821,3459,147,200,61,20],[1385,3667,155,195,65,25],[2331,3667,160,193,65,27],[2497,3667,160,194,65,26],[2663,3667,160,194,65,26],[1547,3667,157,195,65,25],[755,3667,146,198,65,22],[543,3459,137,201,64,19],[3015,3247,132,204,63,16],[5183,3027,123,206,64,14],[5313,3027,124,206,60,14],[5443,3027,128,206,56,14],[5577,3027,130,206,54,14],[3,3247,133,206,51,14],[143,3247,135,206,49,14]]],"phuthuyen_ult":[null,6,24,0.452,0.9297,1.7497812773403325,242,[[2497,4069,180,186,36,41],[2683,4069,176,186,35,41],[2865,4069,175,186,34,41],[3047,4069,167,186,33,41],[4465,3871,156,190,37,37],[907,3667,150,198,40,29],[3153,3247,150,204,47,23],[285,3247,152,206,49,21],[4975,3459,160,200,58,27],[2829,3667,161,193,61,34],[5047,3871,161,187,61,40],[3221,4069,161,186,61,43],[3389,4069,162,185,60,44],[3557,4069,163,186,58,42],[3727,4069,164,185,56,42],[3897,4069,170,186,47,41],[4073,4069,174,186,44,41],[4253,4069,180,186,38,41],[4439,4069,180,186,38,41],[4625,4069,180,186,38,41],[4811,4069,182,186,36,41],[4999,4069,182,186,36,41],[5187,4069,182,186,36,41],[5375,4069,182,186,36,41]]],"nguoinhai_active":[null,6,19,0.5090979166666666,0.9349,1.3852435112277632,234,[[687,3459,147,202,33,19],[1063,3667,154,198,24,23],[4627,3871,161,190,18,31],[5215,3871,158,188,21,33],[2963,4451,130,179,51,42],[4469,4637,122,174,59,47],[2891,4997,163,170,57,51],[3061,4997,177,170,57,51],[3245,4997,175,170,57,51],[285,4997,167,172,57,49],[4597,4637,158,174,59,47],[2779,4261,122,181,59,40],[5563,4069,121,186,60,35],[1711,3667,121,195,58,26],[5623,3459,121,197,58,24],[841,3459,127,201,51,20],[3309,3247,135,203,45,18],[3451,3247,135,204,45,17],[3593,3247,134,204,46,17]]],"thanco_attack":[null,6,31,0.4674979166666667,0.9479000000000001,2.2601341498979295,238,[[225,2805,148,216,52,11],[379,2805,148,216,52,11],[533,2805,148,216,52,11],[687,2805,148,216,52,11],[841,2805,148,216,52,11],[995,2805,148,216,52,11],[1149,2805,148,216,52,11],[1303,2805,148,216,52,11],[1457,2805,148,216,52,11],[1611,2805,148,216,52,11],[1765,2805,148,216,52,11],[1919,2805,148,216,52,11],[2073,2805,148,216,52,11],[2227,2805,148,216,52,11],[2381,2805,193,216,0,11],[2581,2805,139,216,52,11],[2727,2805,137,216,52,11],[2871,2805,138,216,52,11],[3015,2805,141,216,52,11],[3163,2805,141,216,52,11],[3311,2805,144,216,52,11],[3461,2805,146,216,52,11],[3613,2805,147,216,52,11],[3767,2805,148,216,52,11],[3921,2805,148,216,52,11],[4075,2805,148,216,52,11],[4229,2805,148,216,52,11],[4383,2805,148,216,52,11],[4537,2805,148,216,52,11],[4691,2805,148,216,52,11],[4845,2805,148,216,52,11]]],"lienchau_attack":[null,6,32,0.4948,0.8854,2.333,222,[[4761,4637,103,174,71,25],[4871,4637,103,174,71,25],[4981,4637,102,174,71,25],[5089,4637,102,174,71,25],[5197,4637,104,174,71,25],[5307,4637,108,174,71,25],[5421,4637,118,174,71,25],[5545,4637,120,174,71,25],[3,4817,120,174,71,25],[129,4817,120,174,71,25],[255,4817,120,174,71,25],[381,4817,120,174,71,25],[507,4817,120,174,71,25],[633,4817,120,174,71,25],[759,4817,121,174,71,25],[887,4817,121,174,71,25],[1015,4817,121,174,71,25],[1143,4817,151,174,71,25],[1301,4817,125,174,59,25],[1433,4817,113,174,70,25],[1553,4817,115,174,70,25],[1675,4817,116,174,70,25],[1797,4817,114,174,71,25],[1917,4817,112,174,71,25],[2035,4817,109,174,71,25],[2151,4817,106,174,71,25],[2263,4817,103,174,71,25],[2373,4817,103,174,71,25],[2483,4817,103,174,71,25],[2593,4817,103,174,71,25],[2703,4817,103,174,71,25],[2813,4817,103,174,71,25]]],"tangnhan_active":[null,6,18,0.49609375,0.9348958333333334,1.3123359580052494,202,[[3427,4997,134,170,42,21],[3567,4997,134,170,40,21],[3707,4997,144,170,29,21],[3857,4997,150,169,21,22],[4013,4997,166,169,4,22],[5397,4997,174,168,0,23],[5577,4997,167,168,10,23],[3,5175,153,168,28,23],[163,5175,142,168,41,23],[3099,4451,137,179,48,12],[1763,4261,138,183,48,8],[1907,4261,140,184,48,7],[2907,4261,140,181,48,10],[4185,4997,152,169,48,22],[4343,4997,196,170,0,21],[4545,4997,143,170,39,21],[4695,4997,139,170,40,21],[4841,4997,133,170,43,21]]]}},sheets=pack.meta
install()
})();
