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
uniform sampler2D image,groundMask,nightImage; uniform vec4 depthStyle,timeWeights;
out vec4 result;
float radGrad(vec2 p){
 vec2 c0=vec2(377.,62.),dc=vec2(60.,22.),dp=p-c0;
 float dr=552.,a=dot(dc,dc)-dr*dr,b=-(dot(dp,dc)+dr),c=dot(dp,dp)-1.;
 float d=b*b-a*c;
 if(d<0.)return 1.;
 float t=(-b-sqrt(d))/a;
 return clamp(t,0.,1.);
}
vec3 gradeDay(vec3 d,vec3 base,float f2){
 return mix(base*vec3(.917,.958,.98),vec3(163.,164.,165.)/255.,f2);
}
vec3 gradeDawn(vec3 d,vec3 base,float x,float y,float sky,float f2){
 float mist=.26*exp(-pow((y-161.)/102.,2.));
 float fog=.063+mist*clamp((x-250.)/535.,0.,1.);
 float blue=sky*clamp((d.b-d.r)/(63./255.),0.,1.);
 vec3 c=vec3(
  mix(base.r*.88+8./255.,229./255.,fog)+(12./255.)*blue,
  mix(base.g*.915+6./255.,238./255.,fog),
  mix(base.b*.98+8./255.,241./255.,fog)-(6./255.)*blue
 );
 c=clamp(mix(c,vec3(153.,154.,155.)/255.,f2),0.,1.);
 float rt=radGrad(vec2(x,y));
 vec3 sr=mix(vec3(1.,223./255.,171./255.)*(131./255.),vec3(0.),rt);
 c=1.-(1.-c)*(1.-sr);
 if(y<=720.){float lt=clamp(y/720.,0.,1.),la=(19./255.)*(1.-lt);c=mix(c,vec3(222.,244.,250.)/255.,la);}
 return c;
}
vec3 gradeDusk(vec3 d,vec3 n,vec3 base,float l,float x,float y,float sky,float plane,float f2){
 float cloud=clamp((d.b-d.r+6./255.)/(72./255.),0.,1.)*sky*clamp((l-98./255.)/(72./255.),0.,1.);
 float s=clamp(1.-pow((x-952.)/932.,2.)-pow((y-118.)/522.,2.),0.,1.);
 float f=.39+.11*plane-.22*cloud;
 float L=clamp((n.r-n.b-27./255.)/(65./255.),0.,1.)*clamp((n.r-100./255.)/(95./255.),0.,1.);
 f+=L*(.86-f);
 vec3 c=vec3(
  mix(base.r*1.02+s*(17./255.),n.r,f)+cloud*(58./255.),
  mix(base.g*.91,n.g,f)+cloud*(2./255.),
  mix(base.b*.935+8./255.,n.b,f)-cloud*(36./255.)
 );
 c=clamp(mix(c,vec3(108.,109.,110.)/255.,f2),0.,1.);
 float rt=radGrad(vec2(x,y));
 vec3 sr=mix(vec3(250./255.,137./255.,81./255.)*(118./255.),vec3(0.),rt);
 c=1.-(1.-c)*(1.-sr);
 if(y<=720.){float lt=clamp(y/720.,0.,1.),la=(64./255.)*(1.-lt);c=mix(c,vec3(242.,137.,93.)/255.,la);}
 return c;
}
void main(){
 if(kind==7){
 float depth=(uv.y-.078125)*1.185185+.025*cos(uv.x*9.);
 float top=1.-smoothstep(.02,.46,depth);
 float sides=smoothstep(.31,.54,abs(uv.x-.5))*(1.-smoothstep(.35,.66,depth));
 float corners=smoothstep(.69,.98,depth)*smoothstep(.17,.46,abs(uv.x-.5));
 float outOfFocus=smoothstep(.115,.58,abs(depth-depthStyle.x));
 float lod=min(2.12, .08+1.1*top+.39*corners+.24*sides+.34*outOfFocus);
 lod*=mix(.4,1.,smoothstep(.1,.49,abs(depth-depthStyle.x))+sides*.08);
 vec3 b=vec3(0.);
 float needDay=timeWeights.x+timeWeights.y+timeWeights.z;
 float needNight=timeWeights.z+timeWeights.w;
 vec3 d=needDay>.001?textureLod(image,uv,lod).rgb:vec3(0.);
 vec3 n=needNight>.001?textureLod(nightImage,uv,lod).rgb:vec3(0.);
 if(needDay>.001){
  float x=uv.x*1672.,y=uv.y*1115.-87.12963;
  float l=dot(d,vec3(.232,.661,.107));
  float sky=clamp((280.-y)/168.,0.,1.);
  float plane=clamp((y-455.)/75.,0.,1.);
  float disk=clamp(1.57-pow((x-838.)/335.,2.)-pow((y-636.)/123.,2.),0.,1.);
  float w=(1.-.15*plane-.17*disk)*.89;
  vec3 base=mix(vec3(l),d,w);
  float f2=disk*.27;
  if(timeWeights.x>.001)b+=timeWeights.x*gradeDawn(d,base,x,y,sky,f2);
  if(timeWeights.y>.001)b+=timeWeights.y*gradeDay(d,base,f2);
  if(timeWeights.z>.001)b+=timeWeights.z*gradeDusk(d,n,base,l,x,y,sky,plane,f2);
 }
 if(timeWeights.w>.001)b+=timeWeights.w*n;
 float value=dot(b,vec3(.24,.66,.10));
 float field=smoothstep(.23,.49,depth)*(1.-smoothstep(.82,1.,depth));
 float faint=.1*depthStyle.y*field+.05*depthStyle.y;
 float paper=mix(.58,.22,depthStyle.z);
 b=mix(b,vec3(value),.12*field*depthStyle.y);
 b=mix(b,vec3(paper*.65,paper,paper*1.21),faint);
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
gl.uniform1i(flat.image,0);gl.uniform1i(flat.groundMask,2);gl.uniform1i(flat.nightImage,3)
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
 float gap=texture(image,uv+dir*stride*1.38).a;
 float inner=max(0.,texel.a-gap);
 float slope=clamp(.73*inner+.31*edge*nd,0.,1.);
 float bounce=(.11+.43*moon+.16*highlight.z+.09*highlight.w)*(.45+.66*height);
 diffuse+=base*bounce*punch;
 float y=dot(diffuse,vec3(.23,.68,.09));
 diffuse=mix(vec3(y),diffuse,1.+.28*punch);
 vec3 trim=mix(vec3(1.,.78,.51),vec3(.64,.83,1.),moon);
 float occlude=.38+.62*height;
 spec+=trim*(.29+.16*moon)*slope*occlude*punch;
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
gl.uniform4f(flat.depthStyle,cam[2]<1.2?.655:(cam[1]+45)/H,clarity,night,cam[2]);gl.uniform4f(flat.timeWeights,dawn,day,dusk,night)
const _plates=Bgs();if(source&&source===_plates[0]&&_plates[1])bind(_plates[1],3)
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
begin(){mats.set([A*W,D*H,E,F]);source=null},drop(b){const t=texMap.get(b);if(t){gl.deleteTexture(t);texMap.delete(b)}},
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
artFrame(1);g.drawImage(artFrame(0),0,-LE,W,PH)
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
// Đèn mái hiên và quầy hàng.
for(let x of (water?[610,795,891,1071]:[647,795,910,1058]))lamp(x,450,2.52,lightClock*6,6.4,[1,.55,.24])
lamp(213,591,1.93,lightClock*5.25,5.25,[1,.61,.32])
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
glow(825,647,524,'#9cddff',.125*night,.421)
for(let L of points){let {x,y,h,power,c,r}=L,m=ppm(y),a=min(.66,power/(h*h+.55)*.247)
let hue=L.h===2.45?'#ffcd88':'#ffac47'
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
glow(x,y,m*.68,'#1b1517',(.66+.15*clarity)*fade,.205);glow(x,y,m*.41,'#160f0b',.62*fade,.093)
}

let hybrid=true,hybridPlates=[],clarity=1,skyImages=[],straw=[],crescents=[]
function landscape(dem){
let CH=floor(PH),dest=buf(W,CH),p=dest.getContext('2d')
dest.layered=true
p.drawImage(skyImages[dem?1:0],0,0,W,CH);veCap(p,dem?1:0)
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
let q=g.createRadialGradient(962,484,344,960,540,1170);q.addColorStop(0,'#090a1500');q.addColorStop(.67,'#03253324');q.addColorStop(1,'#01162298')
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
glow(A.x,A.y-h*.58,h*.78,'#faf4e9',.075*(1-night)*clarity*A.fade,1.15)
glow(A.x,A.y-h*.58,h*.78,'#04131c',.26*night*clarity*A.fade,1.15)}
shadows(A)}
g.people()
for(let F of fxQueue)F()
garden();motes();frontLayer();
}

let stageW=0
const stageResize=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
 for(const e of entries)if(e.target===stage&&e.contentRect.width>=32){stageW=e.contentRect.width;syncCanvasSize()}
}):null
function syncCanvasSize(){
if(!cv||!gl||!stage)return
const w=stageW||stage.getBoundingClientRect().width
if(w<32)return
stageW=w
const dpr=min(window.devicePixelRatio||1,1.5)
const tw=max(960,min(1920,Math.round(w*dpr)))
const th=Math.round(tw*CAO/1920)
if(cv.width!==tw||cv.height!==th){cv.width=tw;cv.height=th;gl.viewport(0,0,tw,th)}
}
function draw(){
syncCanvasSize()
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
    btn.dataset.tip=p.name+' · '+p.type+' · '+p.power+' lực · Phong độ '+fitness(p)+'%'+(fitness(p)<40?' · Nghỉ 1 tuần hoặc nâng Y Quán để hồi':'')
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
  if(show)requestAnimationFrame(()=>{if(stage?.classList.contains('live-yard'))stage.classList.add('yard-ready')})
  else stage.classList.remove('yard-ready')
  for(const unit of stage.querySelectorAll('.villager')){
    unit.hidden=show
    const art=unit.querySelector('.actor')
    if(art)art.hidden=show
  }
}
function attach(){
  if(!loaded||!stage||gl.isContextLost())return
  stage.append(cv,hourControl,...buttons.values())
  if(capVe!==(capVe=capPhu().join())){if(g?.drop)for(const b of B)if(b)g.drop(b);B.length=0}
  if(!manual)clock=wanted=localTime()
  if(s.motion===false)clock=wanted
  refreshTime();redraw();showScene(true);wake()
}
async function loadImage(name){
  const img=new Image()
  img.decoding='async'
  if(name==='colors'&&window.isSecureContext&&location.protocol!=='file:'){
    try{
      const {yardAtlas}=await import(new URL('atlas.js?v=w4',assets).href)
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
    stageResize?.disconnect()
    stage=next
    stageW=0
    visible=true
    if(stage){
      if(localTime()===3)stage.style.backgroundImage='url('+new URL('preview-night.webp',assets).href+')'
      members()
      visibility.observe(stage)
      stageResize?.observe(stage)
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

const pack={"width":3456,"height":4069,"meta":{"songkiem_attack":[null,6,32,0.3867,0.9115,2.333,172.8,[[351,1.8,168,169.79,1.8,3],[695.4,1.8,168,168.59,1.8,4.2],[522.6,1.8,168.6,169.79,1.8,3],[1.8,1.8,168.6,172.19,1.8,0.6],[2161.8,178.19,169.8,158.39,1.8,0],[2335.8,178.19,171,158.39,1.8,0],[2511,178.19,168.6,158.39,1.2,0],[2683.8,178.19,171.6,158.39,1.2,0],[3193.8,178.19,172.2,157.19,0.6,0],[174.6,1.8,172.8,172.79,0,0],[867,1.8,166.2,167.39,0,5.4],[875.4,662.97,165.6,154.19,1.2,3],[1044.6,662.97,165.6,154.19,1.2,3],[2753.4,342.58,137.4,155.99,5.4,1.2],[2895,342.58,132,155.99,9.6,1.2],[1.8,342.58,126.6,157.19,12.6,0],[2859,178.19,119.4,158.39,13.2,0],[2999.4,1682.92,157.8,128.39,12,30],[3161.4,1682.92,161.4,128.39,10.2,30],[2041.8,822.56,164.4,149.99,6.6,8.4],[2209.8,822.56,164.4,149.99,6.6,8.4],[1735.8,662.97,163.2,153.59,7.2,4.8],[3030.6,342.58,161.4,155.39,8.4,3],[3196.2,342.58,159.6,155.39,10.2,3],[1.8,503.38,163.8,155.39,6.6,3],[169.8,503.38,163.2,155.39,6.6,3],[336.6,503.38,166.2,155.39,3.6,3],[507,503.38,166.8,155.39,3,3],[677.4,503.38,168,155.39,1.8,3],[849,503.38,168.6,155.39,1.8,3],[1021.8,503.38,168,155.39,1.8,3],[1193.4,503.38,168.6,155.39,1.8,3]]],"songkiem_ult":[null,6,32,0.3867,0.9115,2.333,172.8,[[1366.2,503.38,168.6,155.39,1.8,3],[1539,503.38,168,155.39,1.8,3],[1710.6,503.38,168,155.39,1.8,3],[1213.8,662.97,166.8,154.19,3,4.2],[1902.6,662.97,167.4,153.59,3,4.8],[2796.6,822.56,166.8,148.19,3,10.2],[904.2,1411.73,153,131.39,6.6,25.8],[2417.4,1816.11,144.6,123.59,6.6,33.6],[2243.4,1816.11,169.8,124.79,3,32.4],[1866.6,1548.52,172.8,128.99,0,28.2],[585,2075.3,172.2,119.99,0.6,37.2],[265.8,1948.1,153,121.79,0,35.4],[423,1948.1,172.2,122.39,0.6,34.8],[2566.2,1816.11,172.8,123.59,0,33.6],[263.4,1129.74,140.4,137.99,0,19.2],[1311,1816.11,116.4,127.19,26.4,30],[3327,1682.92,116.4,127.79,28.2,30],[1431,1816.11,141,127.19,23.4,30],[1.8,1816.11,160.8,128.39,0,30],[2566.2,977.35,151.8,147.59,19.2,10.8],[2074.2,662.97,151.8,152.99,21,5.4],[1882.2,503.38,172.8,155.39,0,3],[1384.2,662.97,171.6,154.79,0,3.6],[2058.6,503.38,160.2,155.39,10.8,3],[2223,503.38,172.8,155.39,0,3],[1559.4,662.97,172.8,154.19,0,4.2],[2399.4,503.38,172.8,155.39,0,3],[2575.8,503.38,170.4,155.39,0,3],[2749.8,503.38,168.6,155.39,1.2,3],[2922.6,503.38,169.2,155.39,1.2,3],[3095.4,503.38,168.6,155.39,1.8,3],[3268.2,503.38,167.4,155.39,3,3]]],"khienmay_ult":[null,6,32,0.4076,0.9661,2.333,172.8,[[1413,1.8,71.4,162.59,53.4,5.4],[1488.6,1.8,71.4,162.59,53.4,5.4],[1037.4,1.8,71.4,167.39,53.4,5.4],[1113,1.8,71.4,167.39,53.4,5.4],[1564.2,1.8,69.6,163.19,53.4,4.8],[1637.4,1.8,69.6,162.59,51.6,5.4],[1710.6,1.8,87,163.19,48,4.8],[1801.8,1.8,94.2,163.19,46.2,4.8],[1188.6,1.8,106.8,167.99,42.6,0],[1299,1.8,110.4,167.99,41.4,0],[2982.6,178.19,117.6,157.79,32.4,10.2],[2843.4,977.35,153,142.19,17.4,26.4],[3000.6,977.35,153,142.19,15.6,30],[132.6,1129.74,127.2,139.19,13.8,28.2],[1.8,1129.74,127.2,139.79,13.8,28.2],[3157.8,977.35,124.8,141.59,16.2,26.4],[3286.2,977.35,123.6,141.59,17.4,26.4],[2722.2,977.35,117,144.59,23.4,23.4],[2377.8,822.56,106.2,149.99,31.2,18],[3359.4,342.58,90.6,155.99,41.4,12],[3103.8,178.19,85.8,157.79,42.6,10.2],[2640.6,1.8,79.8,160.79,45,7.2],[1900.2,1.8,69.6,163.19,49.8,4.8],[1973.4,1.8,66,163.19,51.6,4.8],[2043,1.8,69.6,162.59,53.4,5.4],[2116.2,1.8,69.6,163.19,53.4,4.8],[2189.4,1.8,71.4,162.59,53.4,5.4],[2265,1.8,71.4,162.59,53.4,5.4],[2340.6,1.8,70.2,162.59,53.4,5.4],[2415,1.8,70.2,162.59,53.4,5.4],[2489.4,1.8,71.4,162.59,53.4,5.4],[2565,1.8,71.4,162.59,53.4,5.4]]],"giaodai_idle":[null,6,32,0.3477,0.849,2.333,93.6,[[3221.4,3565.62,78,63.6,7.8,16.8],[3303,3565.62,78,63.6,7.8,16.8],[1.8,3643.62,78,63.6,7.8,16.8],[83.4,3643.62,78,63.6,7.8,16.8],[165,3643.62,79.2,63.6,6.6,16.8],[247.8,3643.62,79.2,63.6,6.6,16.8],[330.6,3643.62,78,63.6,7.8,16.8],[412.2,3643.62,78.6,63.6,7.8,16.8],[495,3643.62,79.2,63.6,7.2,16.8],[577.8,3643.62,80.4,63.6,6,16.8],[661.8,3643.62,80.4,63.6,6,16.8],[745.8,3643.62,80.4,63.6,6,16.8],[829.8,3643.62,80.4,63.6,6,16.8],[913.8,3643.62,79.2,63.6,7.2,16.8],[996.6,3643.62,79.2,63.6,7.2,16.8],[1079.4,3643.62,79.2,63.6,7.2,16.8],[1162.2,3643.62,79.2,63.6,7.2,16.8],[1245,3643.62,79.2,63.6,7.2,16.8],[1327.8,3643.62,80.4,63.6,6,16.8],[1411.8,3643.62,80.4,63.6,6,16.8],[1495.8,3643.62,80.4,63.6,6,16.8],[1579.8,3643.62,79.2,63.6,7.2,16.8],[1662.6,3643.62,79.2,63.6,7.2,16.8],[1745.4,3643.62,78.6,63.6,7.8,16.8],[1828.2,3643.62,79.2,63.6,6.6,16.8],[1911,3643.62,79.2,63.6,6.6,16.8],[1993.8,3643.62,79.2,63.6,6.6,16.8],[2076.6,3643.62,78,63.6,7.8,16.8],[2158.2,3643.62,78,63.6,7.8,16.8],[2239.8,3643.62,78,63.6,7.8,16.8],[2321.4,3643.62,78,63.6,7.8,16.8],[2403,3643.62,78,63.6,7.8,16.8]]],"cungthu_attack":[null,16,32,0.45519999999999994,0.9375333333333332,2.333,175.2,[[2.4,3711.42,175.2,175.19,0,0],[182.4,3711.42,175.2,175.19,0,0],[362.4,3711.42,175.2,175.19,0,0],[542.4,3711.42,175.2,175.19,0,0],[722.4,3711.42,175.2,175.19,0,0],[902.4,3711.42,175.2,175.19,0,0],[1082.4,3711.42,175.2,175.19,0,0],[1262.4,3711.42,175.2,175.19,0,0],[1442.4,3711.42,175.2,175.19,0,0],[1622.4,3711.42,175.2,175.19,0,0],[1802.4,3711.42,175.2,175.19,0,0],[1982.4,3711.42,175.2,175.19,0,0],[2162.4,3711.42,175.2,175.19,0,0],[2342.4,3711.42,175.2,175.19,0,0],[2522.4,3711.42,175.2,175.19,0,0],[2702.4,3711.42,175.2,175.19,0,0],[2.4,3891.41,175.2,175.19,0,0],[182.4,3891.41,175.2,175.19,0,0],[362.4,3891.41,175.2,175.19,0,0],[542.4,3891.41,175.2,175.19,0,0],[722.4,3891.41,175.2,175.19,0,0],[902.4,3891.41,175.2,175.19,0,0],[1082.4,3891.41,175.2,175.19,0,0],[1262.4,3891.41,175.2,175.19,0,0],[1442.4,3891.41,175.2,175.19,0,0],[1622.4,3891.41,175.2,175.19,0,0],[1802.4,3891.41,175.2,175.19,0,0],[1982.4,3891.41,175.2,175.19,0,0],[2162.4,3891.41,175.2,175.19,0,0],[2342.4,3891.41,175.2,175.19,0,0],[2522.4,3891.41,175.2,175.19,0,0],[2702.4,3891.41,175.2,175.19,0,0]]],"thaythuoc_idle":[null,6,32,0.5352,0.9609,2.3330417031204433,93.6,[[901.8,3398.83,42.6,79.8,23.4,11.4],[948.6,3398.83,42.6,79.8,23.4,11.4],[995.4,3398.83,42.6,79.8,23.4,11.4],[1042.2,3398.83,42.6,79.8,23.4,11.4],[1089,3398.83,42.6,79.8,23.4,11.4],[3412.2,2670.47,42,79.8,24,11.4],[1135.8,3398.83,42,79.8,24,11.4],[1181.4,3398.83,42,79.8,24,11.4],[1227,3398.83,42.6,79.8,23.4,11.4],[1273.8,3398.83,42.6,79.8,23.4,11.4],[1320.6,3398.83,42.6,79.8,23.4,11.4],[1367.4,3398.83,42.6,79.8,23.4,11.4],[1414.2,3398.83,42.6,79.8,23.4,11.4],[1461,3398.83,42.6,79.8,23.4,11.4],[1507.8,3398.83,42.6,79.8,23.4,11.4],[1554.6,3398.83,42.6,79.8,23.4,11.4],[1601.4,3398.83,42.6,79.8,23.4,11.4],[1648.2,3398.83,42.6,79.8,23.4,11.4],[1695,3398.83,42.6,79.8,23.4,11.4],[1741.8,3398.83,42.6,79.8,23.4,11.4],[1788.6,3398.83,42.6,79.8,23.4,11.4],[1835.4,3398.83,42.6,79.8,23.4,11.4],[1882.2,3398.83,42.6,79.8,23.4,11.4],[1929,3398.83,42.6,79.8,23.4,11.4],[1975.8,3398.83,42.6,79.8,23.4,11.4],[2022.6,3398.83,42.6,79.8,23.4,11.4],[2069.4,3398.83,42.6,79.8,23.4,11.4],[2116.2,3398.83,42.6,79.8,23.4,11.4],[2163,3398.83,42.6,79.8,23.4,11.4],[2209.8,3398.83,42.6,79.8,23.4,11.4],[2256.6,3398.83,42.6,79.8,23.4,11.4],[2303.4,3398.83,42.6,79.8,23.4,11.4]]],"nongbinh_idle":[null,6,32,0.4948,0.9323,2.333,93.6,[[2397,3306.44,51,82.2,26.4,6.6],[2452.2,3306.44,51,82.2,26.4,6.6],[2507.4,3306.44,51,82.2,26.4,6.6],[2562.6,3306.44,51,82.2,26.4,6.6],[2617.8,3306.44,51,82.2,26.4,6.6],[2673,3306.44,51,82.2,26.4,6.6],[2728.2,3306.44,51,82.2,26.4,6.6],[2783.4,3306.44,51,82.2,26.4,6.6],[2838.6,3306.44,51,82.2,26.4,6.6],[2893.8,3306.44,51,82.2,26.4,6.6],[2949,3306.44,51,82.2,26.4,6.6],[3004.2,3306.44,51,82.2,26.4,6.6],[3059.4,3306.44,51,82.2,26.4,6.6],[3114.6,3306.44,51,82.2,26.4,6.6],[3169.8,3306.44,51,82.2,26.4,6.6],[3225,3306.44,51,82.2,26.4,6.6],[3280.2,3306.44,51,82.2,26.4,6.6],[3335.4,3306.44,51,82.2,26.4,6.6],[3390.6,3306.44,51,82.2,26.4,6.6],[1.8,3398.83,51,82.2,26.4,6.6],[57,3398.83,51,82.2,26.4,6.6],[112.2,3398.83,51,82.2,26.4,6.6],[167.4,3398.83,51,82.2,26.4,6.6],[222.6,3398.83,51,82.2,26.4,6.6],[277.8,3398.83,51,82.2,26.4,6.6],[333,3398.83,51,82.2,26.4,6.6],[388.2,3398.83,51,82.2,26.4,6.6],[443.4,3398.83,51,82.2,26.4,6.6],[498.6,3398.83,51,82.2,26.4,6.6],[553.8,3398.83,51,82.2,26.4,6.6],[609,3398.83,51,82.2,26.4,6.6],[664.2,3398.83,51,82.2,26.4,6.6]]],"tangnhan_move":[null,6,15,0.2589654639510672,0.9479166666666666,1.0936132983377078,93.6,[[1763.4,3306.44,59.4,83.4,22.2,6.6],[1827,3306.44,62.4,83.4,19.2,6.6],[1893,3306.44,61.2,84,19.2,6],[1957.8,3306.44,60,84,21,6],[1405.8,3306.44,56.4,85.2,24.6,4.8],[1465.8,3306.44,56.4,84.6,25.8,4.8],[931.8,3306.44,54,86.4,28.2,3.6],[1525.8,3306.44,54.6,85.2,27.6,4.8],[1584.6,3306.44,55.2,85.2,26.4,5.4],[1643.4,3306.44,59.4,84.6,23.4,6],[989.4,3306.44,58.8,85.8,24,5.4],[1051.8,3306.44,55.2,85.8,26.4,5.4],[691.8,3306.44,54,87,27.6,4.2],[1110.6,3306.44,53.4,86.4,27.6,4.2],[1168.2,3306.44,52.8,86.4,28.2,3.6]]],"codong_idle":[null,6,32,0.4492,0.9505,1.75,129.6,[[761.4,2075.3,78.6,119.99,20.4,4.2],[844.2,2075.3,78.6,119.99,20.4,4.2],[927,2075.3,78.6,119.99,20.4,4.2],[1009.8,2075.3,78.6,119.99,20.4,4.2],[1092.6,2075.3,78.6,119.99,20.4,4.2],[1175.4,2075.3,78,119.99,20.4,4.2],[1257,2075.3,78,119.99,20.4,4.2],[1338.6,2075.3,78,119.99,20.4,4.2],[1420.2,2075.3,78,119.99,20.4,4.2],[1501.8,2075.3,78.6,119.99,20.4,4.2],[1584.6,2075.3,79.8,119.99,19.8,4.2],[1668.6,2075.3,79.8,119.99,19.8,4.2],[2239.8,1948.1,82.8,120.59,19.2,3.6],[2326.2,1948.1,82.8,120.59,19.2,3.6],[2412.6,1948.1,83.4,120.59,18.6,3.6],[2500.2,1948.1,81,120.59,18.6,3.6],[2585.4,1948.1,81,120.59,18.6,3.6],[2670.6,1948.1,81.6,120.59,18,3.6],[2755.8,1948.1,84.6,120.59,18,3.6],[2844.6,1948.1,85.2,120.59,17.4,3.6],[2933.4,1948.1,85.2,120.59,17.4,3.6],[1752.6,2075.3,85.2,119.99,17.4,4.2],[1841.4,2075.3,85.2,119.99,17.4,4.2],[1930.2,2075.3,85.2,119.99,17.4,4.2],[2019,2075.3,85.2,119.99,17.4,4.2],[2107.8,2075.3,81,119.99,18,4.2],[2193,2075.3,81,119.99,18,4.2],[2278.2,2075.3,81,119.99,18,4.2],[2363.4,2075.3,82.2,119.99,18.6,4.2],[2449.8,2075.3,82.2,119.99,19.2,4.2],[2536.2,2075.3,81.6,119.99,19.2,4.2],[2621.4,2075.3,79.2,119.99,19.8,4.2]]],"trongtran_attack":[null,6,18,0.5052,0.9270999999999999,1.3123359580052494,117.6,[[3402.6,2782.06,45.6,102.59,36,7.8],[1753.8,2890.06,47.4,102.59,36,7.8],[1805.4,2890.06,46.8,102.59,36,7.8],[1855.8,2890.06,46.2,102.59,36,7.8],[2152.2,2670.47,46.8,103.79,36,6.6],[2101.8,2670.47,46.2,104.99,36,5.4],[1906.2,2890.06,46.8,103.19,34.8,7.2],[1956.6,2890.06,48.6,103.19,33.6,7.2],[2009.4,2890.06,48.6,103.19,33,7.2],[2062.2,2890.06,48.6,103.19,31.8,7.2],[2115,2890.06,48.6,103.19,31.8,7.2],[2167.8,2890.06,48.6,102.59,32.4,7.8],[2220.6,2890.06,48,102.59,32.4,7.8],[2272.2,2890.06,47.4,102.59,33.6,7.8],[2323.8,2890.06,46.2,102.59,35.4,7.8],[2374.2,2890.06,46.2,102.59,36,7.8],[2424.6,2890.06,46.2,102.59,36,7.8],[2475,2890.06,46.2,102.59,36,7.8]]],"thanhdong_move":[null,6,32,0.4818,0.9635416666666666,2.3330417031204433,104.4,[[275.4,2998.05,51.6,101.99,28.2,0],[330.6,2998.05,51.6,101.4,28.2,0],[385.8,2998.05,51.6,101.4,28.2,0.6],[441,2998.05,51.6,101.4,28.2,0.6],[496.2,2998.05,51,101.99,28.2,0.6],[2525.4,2890.06,51.6,103.19,28.2,1.2],[2580.6,2890.06,51.6,103.19,28.2,1.2],[2635.8,2890.06,51.6,103.19,28.2,1.2],[2691,2890.06,51.6,102.59,28.2,0.6],[2202.6,2670.47,51,103.79,28.2,0],[2257.8,2670.47,51.6,103.79,28.2,0],[2746.2,2890.06,51.6,102.59,28.2,0.6],[2801.4,2890.06,51.6,102.59,28.2,0.6],[2856.6,2890.06,51.6,103.19,28.2,0],[2911.8,2890.06,51.6,103.19,28.2,0],[2967,2890.06,51.6,103.19,28.2,0],[551.4,2998.05,51.6,101.99,28.2,0.6],[606.6,2998.05,51.6,101.99,28.2,0.6],[661.8,2998.05,52.8,101.4,27.6,1.2],[718.2,2998.05,53.4,101.4,27,1.2],[775.8,2998.05,53.4,101.4,27,1.2],[833.4,2998.05,54,101.99,26.4,0.6],[891,2998.05,53.4,101.99,27,0.6],[3022.2,2890.06,53.4,102.59,27,0],[3079.8,2890.06,52.8,102.59,27.6,0],[3136.2,2890.06,52.2,102.59,28.2,0],[948.6,2998.05,52.2,101.99,27.6,0],[1005,2998.05,51.6,101.99,28.2,0],[1060.2,2998.05,51.6,101.99,28.2,0],[1115.4,2998.05,51.6,101.99,28.2,0],[1170.6,2998.05,51.6,101.99,28.2,0],[1225.8,2998.05,51.6,101.99,28.2,0]]],"thanco_idle":[null,6,32,0.46880000000000005,0.9479000000000001,2.3330417031204433,172.8,[[132.6,342.58,105.6,156.59,39,8.4],[241.8,342.58,105.6,156.59,39,8.4],[351,342.58,105.6,156.59,39,8.4],[1.8,662.97,105.6,155.99,39,8.4],[111,662.97,105.6,155.99,39,8.4],[460.2,342.58,105.6,156.59,39,8.4],[569.4,342.58,105.6,156.59,39,8.4],[220.2,662.97,105.6,155.99,39,8.4],[329.4,662.97,105.6,155.99,39,8.4],[438.6,662.97,105.6,155.99,39,8.4],[678.6,342.58,105.6,156.59,39,8.4],[787.8,342.58,105.6,156.59,39,8.4],[897,342.58,105.6,156.59,39,8.4],[1006.2,342.58,105.6,156.59,39,8.4],[1115.4,342.58,105.6,156.59,39,8.4],[547.8,662.97,105.6,155.99,39,8.4],[1224.6,342.58,105.6,156.59,39,8.4],[1333.8,342.58,105.6,156.59,39,8.4],[1443,342.58,105.6,156.59,39,8.4],[1552.2,342.58,105.6,156.59,39,8.4],[1661.4,342.58,105.6,156.59,39,8.4],[1770.6,342.58,105.6,156.59,39,8.4],[657,662.97,105.6,155.99,39,8.4],[1879.8,342.58,105.6,156.59,39,8.4],[1989,342.58,105.6,156.59,39,8.4],[2098.2,342.58,105.6,156.59,39,8.4],[2207.4,342.58,105.6,156.59,39,8.4],[766.2,662.97,105.6,155.99,39,8.4],[2316.6,342.58,105.6,156.59,39,8.4],[2425.8,342.58,105.6,156.59,39,8.4],[2535,342.58,105.6,156.59,39,8.4],[2644.2,342.58,105.6,156.59,39,8.4]]],"phuthuyen_idle":[null,6,32,0.452,0.9297,2.3330417031204433,172.8,[[1061.4,1411.73,129,130.79,26.4,30],[1194.6,1411.73,129,130.79,26.4,30],[1327.8,1411.73,129,130.79,26.4,30],[1461,1411.73,129,130.79,26.4,30],[1594.2,1411.73,129,130.79,26.4,30],[1727.4,1411.73,128.4,130.79,27,30],[1859.4,1411.73,129,130.79,26.4,30],[1992.6,1411.73,129,130.79,26.4,30],[2125.8,1411.73,129,130.79,26.4,30],[2259,1411.73,129,130.79,26.4,30],[2392.2,1411.73,129,130.79,26.4,30],[2525.4,1411.73,129,130.79,26.4,30],[2658.6,1411.73,129,130.79,26.4,30],[2791.8,1411.73,129,130.79,26.4,30],[2925,1411.73,129,130.79,26.4,30],[3058.2,1411.73,129,130.79,26.4,30],[3191.4,1411.73,129,130.79,26.4,30],[3324.6,1411.73,129,130.79,26.4,30],[1.8,1548.52,129,130.79,26.4,30],[135,1548.52,129,130.79,26.4,30],[268.2,1548.52,129,130.79,26.4,30],[401.4,1548.52,129,130.79,26.4,30],[534.6,1548.52,129,130.79,26.4,30],[667.8,1548.52,129,130.79,26.4,30],[801,1548.52,129,130.79,26.4,30],[934.2,1548.52,129,130.79,26.4,30],[1067.4,1548.52,129,130.79,26.4,30],[1200.6,1548.52,129,130.79,26.4,30],[1333.8,1548.52,129,130.79,26.4,30],[1467,1548.52,129,130.79,26.4,30],[1600.2,1548.52,129,130.79,26.4,30],[1733.4,1548.52,129,130.79,26.4,30]]],"dovat_idle":[null,6,32,0.5078,0.9245,2.3330417031204433,172.8,[[2230.2,662.97,98.4,150.59,37.2,10.2],[2332.2,662.97,98.4,150.59,37.2,10.2],[2434.2,662.97,98.4,150.59,37.2,10.2],[2536.2,662.97,98.4,150.59,37.2,10.2],[2638.2,662.97,98.4,150.59,37.2,10.2],[2740.2,662.97,98.4,150.59,37.2,10.2],[2842.2,662.97,98.4,150.59,37.2,10.2],[2944.2,662.97,98.4,150.59,37.2,10.2],[3046.2,662.97,98.4,150.59,37.2,10.2],[3148.2,662.97,98.4,150.59,37.2,10.2],[3250.2,662.97,98.4,150.59,37.2,10.2],[3352.2,662.97,98.4,150.59,37.2,10.2],[1.8,822.56,98.4,150.59,37.2,10.2],[103.8,822.56,98.4,150.59,37.2,10.2],[205.8,822.56,98.4,150.59,37.2,10.2],[307.8,822.56,98.4,150.59,37.2,10.2],[409.8,822.56,98.4,150.59,37.2,10.2],[511.8,822.56,98.4,150.59,37.2,10.2],[613.8,822.56,98.4,150.59,37.2,10.2],[715.8,822.56,98.4,150.59,37.2,10.2],[817.8,822.56,98.4,150.59,37.2,10.2],[919.8,822.56,98.4,150.59,37.2,10.2],[1021.8,822.56,98.4,150.59,37.2,10.2],[1123.8,822.56,98.4,150.59,37.2,10.2],[1225.8,822.56,98.4,150.59,37.2,10.2],[1327.8,822.56,98.4,150.59,37.2,10.2],[1429.8,822.56,98.4,150.59,37.2,10.2],[1531.8,822.56,98.4,150.59,37.2,10.2],[1633.8,822.56,98.4,150.59,37.2,10.2],[1735.8,822.56,98.4,150.59,37.2,10.2],[1837.8,822.56,98.4,150.59,37.2,10.2],[1939.8,822.56,98.4,150.59,37.2,10.2]]],"hoaho_idle":[null,6,32,0.5065,0.9635000000000001,2.3330417031204433,172.8,[[2724.6,1.8,85.8,160.79,51.6,6.6],[2814.6,1.8,85.8,160.19,51.6,7.2],[2904.6,1.8,85.8,160.19,51.6,7.2],[2994.6,1.8,85.8,160.19,51.6,7.2],[3084.6,1.8,85.8,160.19,51.6,7.2],[3174.6,1.8,85.8,160.19,51.6,7.2],[3264.6,1.8,85.8,160.19,51.6,7.2],[3354.6,1.8,85.8,160.79,51.6,6.6],[1.8,178.19,85.8,160.79,51.6,6.6],[91.8,178.19,85.8,160.79,51.6,6.6],[181.8,178.19,85.8,160.79,51.6,6.6],[271.8,178.19,85.8,160.79,51.6,6.6],[361.8,178.19,85.8,160.79,51.6,6.6],[451.8,178.19,85.8,160.79,51.6,6.6],[541.8,178.19,85.8,160.19,51.6,7.2],[631.8,178.19,85.8,160.19,51.6,7.2],[721.8,178.19,85.8,160.19,51.6,7.2],[811.8,178.19,85.8,160.19,51.6,7.2],[901.8,178.19,85.8,160.19,51.6,7.2],[991.8,178.19,85.8,160.19,51.6,7.2],[1081.8,178.19,85.8,160.19,51.6,7.2],[1171.8,178.19,85.8,160.19,51.6,7.2],[1261.8,178.19,85.8,160.19,51.6,7.2],[1351.8,178.19,85.8,160.19,51.6,7.2],[1441.8,178.19,85.8,160.79,51.6,6.6],[1531.8,178.19,85.8,160.79,51.6,6.6],[1621.8,178.19,85.8,160.79,51.6,6.6],[1711.8,178.19,85.8,160.79,51.6,6.6],[1801.8,178.19,85.8,160.79,51.6,6.6],[1891.8,178.19,85.8,160.79,51.6,6.6],[1981.8,178.19,85.8,160.79,51.6,6.6],[2071.8,178.19,85.8,160.79,51.6,6.6]]],"lienchau_idle":[null,6,32,0.4948,0.8854,2.333,172.8,[[3337.8,1129.74,78,132.59,55.8,21],[2754.6,1273.74,77.4,132.59,56.4,21],[2836.2,1273.74,77.4,132.59,56.4,21],[2917.8,1273.74,77.4,132.59,56.4,21],[2999.4,1273.74,77.4,132.59,56.4,21],[3081,1273.74,77.4,133.19,56.4,20.4],[3162.6,1273.74,77.4,133.19,56.4,20.4],[3370.2,178.19,78.6,134.39,56.4,19.2],[3375,822.56,79.2,134.39,55.8,19.2],[1170.6,1129.74,79.2,134.39,55.8,19.2],[1253.4,1129.74,78,134.39,56.4,19.2],[1335,1129.74,78,134.39,56.4,19.2],[1416.6,1129.74,78,134.39,56.4,19.2],[1498.2,1129.74,78,134.39,56.4,19.2],[1579.8,1129.74,78,134.39,56.4,19.2],[1661.4,1129.74,78.6,134.39,55.8,19.2],[1744.2,1129.74,78.6,134.39,55.8,19.2],[1827,1129.74,78,134.39,55.8,19.2],[1908.6,1129.74,77.4,134.39,56.4,19.2],[3244.2,1273.74,78.6,133.19,56.4,20.4],[3327,1273.74,78.6,133.19,56.4,20.4],[1.8,1411.73,77.4,133.19,56.4,20.4],[83.4,1411.73,77.4,132.59,56.4,21],[165,1411.73,78.6,132.59,56.4,21],[247.8,1411.73,78.6,132.59,56.4,21],[330.6,1411.73,77.4,132.59,56.4,21],[412.2,1411.73,77.4,132.59,56.4,21],[493.8,1411.73,77.4,132.59,56.4,21],[575.4,1411.73,77.4,132.59,56.4,21],[657,1411.73,77.4,132.59,56.4,21],[738.6,1411.73,78.6,132.59,56.4,21],[821.4,1411.73,78.6,132.59,56.4,21]]],"nguoinhai_idle":[null,6,32,0.5104,0.9349,2.3330417031204433,172.8,[[2967,822.56,97.8,148.19,34.2,14.4],[3069,822.56,97.8,148.79,34.2,13.8],[3171,822.56,97.8,148.79,34.2,13.8],[3273,822.56,97.8,148.79,34.2,13.8],[1.8,977.35,98.4,148.79,33.6,13.8],[103.8,977.35,98.4,148.79,33.6,13.8],[205.8,977.35,98.4,148.79,33.6,13.8],[307.8,977.35,98.4,148.79,33.6,13.8],[409.8,977.35,98.4,148.79,33.6,13.8],[511.8,977.35,100.2,148.79,31.8,13.8],[616.2,977.35,100.2,148.79,31.8,13.8],[2488.2,822.56,100.2,149.39,31.8,13.8],[720.6,977.35,100.2,148.79,31.8,13.8],[825,977.35,100.2,148.79,31.8,13.8],[929.4,977.35,100.2,148.79,31.8,13.8],[1033.8,977.35,99,148.79,33,13.8],[1137,977.35,99.6,148.79,32.4,13.8],[1240.2,977.35,98.4,148.79,33.6,13.8],[1342.2,977.35,98.4,148.79,33.6,13.8],[1444.2,977.35,98.4,148.19,33.6,14.4],[1546.2,977.35,98.4,148.19,33.6,14.4],[1648.2,977.35,97.8,148.19,34.2,14.4],[1750.2,977.35,97.8,148.19,34.2,14.4],[1852.2,977.35,97.8,148.19,34.2,14.4],[2592.6,822.56,97.8,149.39,34.2,13.8],[1954.2,977.35,97.8,148.79,34.2,13.8],[2056.2,977.35,97.8,148.79,34.2,13.8],[2694.6,822.56,97.8,149.39,34.2,13.8],[2158.2,977.35,97.8,148.79,34.2,13.8],[2260.2,977.35,97.8,148.79,34.2,13.8],[2362.2,977.35,97.8,148.79,34.2,13.8],[2464.2,977.35,97.8,148.79,34.2,13.8]]],"giaodai_attack":[null,6,32,0.27028,0.8824602272727272,2.333,211.2,[[3227.4,2322.49,135.6,110.99,14.4,75.6],[1.8,2441.28,135.6,110.99,14.4,75.6],[141,2441.28,135.6,110.99,14.4,75.6],[280.2,2441.28,137.4,110.99,13.8,75.6],[1.8,2556.47,137.4,109.79,11.4,76.8],[143.4,2556.47,139.8,110.39,7.8,76.2],[1231.8,2556.47,142.2,109.19,3.6,77.4],[1831.8,2556.47,210.6,107.99,0.6,78.6],[2046.6,2556.47,148.2,107.39,0,79.2],[1945.8,2670.47,151.8,106.19,1.2,80.4],[3192.6,2890.06,178.8,102.59,12.6,84],[2988.6,2998.05,191.4,100.2,0,86.4],[186.6,3104.85,169.8,99,21.6,87.6],[714.6,3104.85,142.2,97.2,18.6,89.4],[861,3104.85,154.2,97.2,17.4,89.4],[1019.4,3104.85,174,97.2,17.4,89.4],[1197,3104.85,175.2,97.2,16.2,89.4],[1375.8,3104.85,175.2,97.2,16.2,89.4],[1554.6,3104.85,174,97.2,17.4,89.4],[360.6,3104.85,174,98.4,17.4,88.2],[538.2,3104.85,172.8,98.4,18.6,88.2],[1281,2998.05,169.8,101.99,21.6,84.6],[2313,2670.47,154.2,104.39,17.4,82.2],[2199,2556.47,148.8,107.99,11.4,78.6],[1378.2,2556.47,141,108.59,11.4,78],[1523.4,2556.47,140.4,109.19,10.8,77.4],[421.8,2441.28,136.8,110.99,13.2,75.6],[562.2,2441.28,138.6,110.99,12.6,75.6],[705,2441.28,136.2,110.99,13.8,75.6],[845.4,2441.28,136.2,110.99,13.8,75.6],[985.8,2441.28,136.2,110.99,13.8,75.6],[1126.2,2441.28,136.2,110.99,13.8,75.6]]],"dovat_attack":[null,6,17,0.5083659131205674,0.9245000633232016,1.2394284047827355,127.2,[[3366.6,2322.49,73.8,110.99,26.4,7.8],[1266.6,2441.28,73.8,110.99,27.6,7.8],[287.4,2556.47,73.2,110.39,28.2,8.4],[364.2,2556.47,67.2,110.39,30,8.4],[435,2556.47,69,109.79,30.6,9],[508.2,2556.47,78.6,109.79,31.8,9],[591,2556.47,78,110.39,32.4,8.4],[672.6,2556.47,78,110.39,32.4,8.4],[754.2,2556.47,76.8,109.79,33.6,9],[834.6,2556.47,75.6,109.79,33.6,9],[913.8,2556.47,71.4,109.79,33,9],[989.4,2556.47,64.8,110.39,31.2,8.4],[3387,2200.09,66.6,110.99,30.6,7.8],[2877,2322.49,70.2,112.19,29.4,6.6],[2951.4,2322.49,72.6,112.19,27.6,6.6],[1344.6,2441.28,73.2,111.59,27,7.2],[1421.4,2441.28,73.2,111.59,27,7.2]]],"tangnhan_attack":[null,8,28,0.4505,0.8672,1.1665208515602217,127.2,[[919.8,3565.62,68.4,70.2,30,41.4],[991.8,3565.62,69,70.2,30,41.4],[1915.8,3565.62,68.4,69.6,30,41.4],[1987.8,3565.62,68.4,69.6,30,41.4],[2059.8,3565.62,71.4,69.6,30,42],[2135.4,3565.62,73.8,69.6,30,42],[2213.4,3565.62,76.8,69.6,30,42],[2293.8,3565.62,81,69.6,30,42],[2379,3565.62,87.6,69.6,30,42],[2470.2,3565.62,90,69.6,30,42],[2563.8,3565.62,93.6,69.6,30,42],[3123,3565.62,94.8,68.4,30,43.2],[2661,3565.62,96,69,30,42.6],[2760.6,3565.62,90,69.6,30,42],[2854.2,3565.62,87.6,69.6,30,42],[2945.4,3565.62,85.8,69.6,30,42],[3035.4,3565.62,84,69.6,30,42],[1065,3565.62,81,70.2,30,41.4],[1150.2,3565.62,76.8,70.2,30,41.4],[1230.6,3565.62,76.8,70.2,30,41.4],[1311,3565.62,75.6,70.8,30,40.8],[1390.2,3565.62,73.2,70.8,30,40.8],[1467,3565.62,71.4,70.8,30,40.8],[1542.6,3565.62,70.2,70.8,30,40.8],[1617,3565.62,71.4,70.8,30,40.8],[1692.6,3565.62,70.2,70.8,30,40.8],[1767,3565.62,70.8,70.8,30,40.8],[1841.4,3565.62,70.8,70.8,30,40.8]]],"nongbinh_attack":[null,6,32,0.48716979805725974,0.8724027351738242,2.333,127.2,[[1709.4,3209.24,54.6,91.8,41.4,20.4],[1768.2,3209.24,55.8,91.8,40.2,20.4],[1828.2,3209.24,52.2,91.8,40.2,20.4],[1884.6,3209.24,49.2,91.8,41.4,20.4],[2127,3104.85,42.6,94.8,41.4,17.4],[3414.6,1948.1,36,104.39,42,7.8],[3413.4,977.35,35.4,106.19,42.6,6],[2471.4,2670.47,41.4,103.79,37.8,8.4],[2301,3104.85,46.8,93.6,34.2,18.6],[2351.4,3104.85,48,93.6,35.4,18.6],[2517,2670.47,45.6,103.79,43.8,8.4],[3409.8,1273.74,43.8,106.19,45.6,6],[3184.2,2998.05,49.8,100.2,45.6,12],[2021.4,3306.44,67.2,83.4,45.6,28.8],[775.8,3398.83,63.6,81.6,45.6,30.6],[2092.2,3306.44,63.6,83.4,45.6,28.8],[2159.4,3306.44,63,84,45.6,28.2],[1224.6,3306.44,64.2,85.8,45.6,26.4],[749.4,3306.44,64.2,87,45.6,25.2],[2729.4,3209.24,64.8,90,44.4,22.2],[2592.6,3209.24,65.4,90.6,42.6,21.6],[2662.2,3209.24,63.6,91.2,41.4,21],[1937.4,3209.24,56.4,91.8,42,20.4],[1997.4,3209.24,55.8,91.8,40.2,20.4],[2057.4,3209.24,55.8,91.8,40.2,20.4],[2117.4,3209.24,55.8,91.8,40.2,20.4],[2177.4,3209.24,55.8,91.8,40.2,20.4],[2237.4,3209.24,55.8,91.8,40.2,20.4],[2297.4,3209.24,55.8,91.8,40.2,20.4],[2357.4,3209.24,55.8,91.8,40.2,20.4],[2417.4,3209.24,55.8,91.8,40.2,20.4],[2477.4,3209.24,55.8,91.8,40.2,20.4]]],"phuthuyen_attack":[null,8,39,0.3906,0.8802,1.6247969003874516,127.2,[[3370.2,3398.83,67.2,76.2,2.4,36.6],[1.8,3485.23,64.2,76.2,0.6,36.6],[1031.4,3485.23,58.8,75.6,1.2,37.2],[1093.8,3485.23,55.8,75.6,3,37.2],[70.2,3485.23,56.4,76.2,4.2,37.2],[1153.8,3485.23,55.2,75.6,6,37.8],[130.2,3485.23,51,76.2,10.8,36],[2646.6,3398.83,54,77.4,8.4,34.8],[2704.2,3398.83,58.8,78,4.8,34.2],[2766.6,3398.83,61.2,77.4,3,34.8],[185.4,3485.23,61.8,76.8,3,35.4],[2831.4,3398.83,59.4,78,6.6,34.8],[251.4,3485.23,51.6,76.8,13.8,36],[869.4,3565.62,46.8,73.2,18.6,39.6],[3043.8,3485.23,67.8,73.8,12,39],[3115.8,3485.23,87.6,74.4,14.4,38.4],[3207,3485.23,98.4,74.4,18,38.4],[3309,3485.23,105.6,74.4,18,38.4],[1.8,3565.62,109.2,74.4,18,38.4],[114.6,3565.62,127.2,74.4,0,38.4],[245.4,3565.62,127.2,74.4,0,38.4],[376.2,3565.62,127.2,74.4,0,38.4],[507,3565.62,127.2,74.4,0,38.4],[1212.6,3485.23,108,75,19.2,37.8],[1324.2,3485.23,106.2,75,19.8,37.8],[1434.6,3485.23,105.6,75,19.8,37.8],[1543.8,3485.23,103.2,75,18.6,37.8],[1650.6,3485.23,100.8,75,18.6,37.8],[1755,3485.23,97.8,75,18.6,37.8],[1857,3485.23,94.8,75,18.6,37.8],[1955.4,3485.23,89.4,75.6,16.2,37.2],[306.6,3485.23,89.4,76.2,12.6,36.6],[400.2,3485.23,87.6,76.2,10.8,36.6],[491.4,3485.23,85.2,76.8,10.2,36],[2895,3398.83,81,77.4,9.6,35.4],[2980.2,3398.83,79.8,77.4,9,35.4],[3064.2,3398.83,79.2,77.4,7.8,35.4],[3147,3398.83,76.8,77.4,9,35.4],[3227.4,3398.83,75,77.4,8.4,35.4]]],"nguoinhai_attack":[null,8,32,0.4544,0.8255,1.3331666874973962,127.2,[[2049,3485.23,53.4,75.6,31.2,30.6],[580.2,3485.23,55.2,76.2,29.4,30],[2106.6,3485.23,57.6,75,27,31.2],[2167.8,3485.23,66,75.6,25.2,30.6],[2350.2,3398.83,60,79.8,30.6,26.4],[2226.6,3306.44,52.8,83.4,31.8,22.8],[719.4,3398.83,52.8,82.8,31.2,23.4],[1707,3306.44,52.8,85.2,31.2,21],[2237.4,3485.23,64.8,75.6,29.4,30.6],[637.8,3565.62,78.6,73.8,29.4,32.4],[2305.8,3485.23,78.6,75,29.4,31.2],[2388.6,3485.23,69.6,75,30.6,31.2],[720.6,3565.62,57,74.4,31.8,31.8],[2461.8,3485.23,54.6,75.6,31.2,30.6],[781.8,3565.62,84,74.4,7.2,31.8],[2520.6,3485.23,82.2,75.6,8.4,30.6],[2607,3485.23,78.6,75.6,10.8,30.6],[3306.6,3398.83,60,77.4,24.6,28.8],[2413.8,3398.83,53.4,80.4,31.2,25.8],[2283,3306.44,54,84,30.6,22.2],[1293,3306.44,53.4,85.8,30,20.4],[639,3485.23,78,76.2,29.4,30],[2689.8,3485.23,76.8,75,30.6,31.2],[2770.2,3485.23,75.6,75,30.6,31.2],[2849.4,3485.23,75,75,30,31.2],[720.6,3485.23,66.6,76.2,31.2,30],[791.4,3485.23,61.8,76.2,31.2,30],[857.4,3485.23,54.6,76.2,31.2,30],[916.2,3485.23,53.4,76.2,31.2,30],[2928.6,3485.23,53.4,75.6,31.2,30.6],[2986.2,3485.23,53.4,75.6,31.2,30.6],[973.8,3485.23,53.4,76.8,31.2,29.4]]],"khienmay_idle":[null,6,32,0.4076,0.9688000000000001,2.125,127.2,[[3022.2,1948.1,52.2,121.19,39,3],[3078.6,1948.1,52.2,121.19,39,3],[3135,1948.1,52.2,121.19,39,3],[3191.4,1948.1,52.2,121.19,39,3],[3247.8,1948.1,52.2,121.19,39,3],[3304.2,1948.1,52.2,120.59,39,3.6],[599.4,1948.1,51.6,121.79,39,2.4],[654.6,1948.1,51.6,121.79,39,2.4],[709.8,1948.1,51.6,121.79,39,2.4],[765,1948.1,51,121.79,39.6,2.4],[820.2,1948.1,51,121.79,39,2.4],[875.4,1948.1,51,121.79,38.4,2.4],[930.6,1948.1,51,121.79,37.8,2.4],[985.8,1948.1,50.4,121.79,37.8,2.4],[1039.8,1948.1,50.4,121.79,37.2,2.4],[1093.8,1948.1,49.8,121.79,37.2,2.4],[3360.6,1948.1,49.8,121.19,36.6,3],[1.8,2075.3,50.4,121.19,36.6,3],[55.8,2075.3,50.4,121.19,36.6,3],[109.8,2075.3,49.8,121.19,37.2,3],[163.8,2075.3,50.4,121.19,36.6,3],[217.8,2075.3,49.8,121.19,37.2,3],[271.8,2075.3,49.8,121.19,37.2,3],[1147.8,1948.1,49.8,121.79,36.6,2.4],[1201.8,1948.1,49.8,121.79,36.6,2.4],[1255.8,1948.1,49.2,121.79,37.2,2.4],[1308.6,1948.1,49.2,121.79,37.2,2.4],[1361.4,1948.1,49.8,121.79,37.8,2.4],[1415.4,1948.1,51,121.79,37.8,2.4],[1470.6,1948.1,51,121.79,38.4,2.4],[1525.8,1948.1,51,121.79,39,2.4],[1581,1948.1,50.4,121.79,39.6,2.4]]],"tangnhan_idle":[null,6,32,0.5,0.9375,2.3330417031204433,127.2,[[2351.4,2556.47,85.2,107.39,25.8,13.2],[2440.2,2556.47,85.2,107.39,25.8,13.2],[2529,2556.47,85.2,107.39,25.8,13.2],[2617.8,2556.47,85.2,107.39,25.8,13.2],[2706.6,2556.47,85.2,107.39,25.8,13.2],[2795.4,2556.47,85.2,107.39,25.8,13.2],[2884.2,2556.47,85.2,107.39,25.8,13.2],[2973,2556.47,85.2,107.39,25.8,13.2],[3061.8,2556.47,85.2,107.39,25.8,13.2],[3150.6,2556.47,85.2,107.39,25.8,13.2],[3239.4,2556.47,85.2,107.39,25.8,13.2],[3328.2,2556.47,85.2,107.39,25.8,13.2],[1.8,2670.47,85.2,107.39,25.8,13.2],[90.6,2670.47,85.2,107.39,25.8,13.2],[179.4,2670.47,85.2,107.39,25.8,13.2],[268.2,2670.47,85.2,107.39,25.8,13.2],[357,2670.47,85.2,107.39,25.8,13.2],[445.8,2670.47,85.2,107.39,25.8,13.2],[534.6,2670.47,85.2,107.39,25.8,13.2],[623.4,2670.47,85.2,107.39,25.8,13.2],[712.2,2670.47,85.2,107.39,25.8,13.2],[801,2670.47,85.2,107.39,25.8,13.2],[889.8,2670.47,85.2,107.39,25.8,13.2],[978.6,2670.47,85.2,107.39,25.8,13.2],[1067.4,2670.47,85.2,107.39,25.8,13.2],[1156.2,2670.47,85.2,107.39,25.8,13.2],[1245,2670.47,85.2,107.39,25.8,13.2],[1333.8,2670.47,85.2,107.39,25.8,13.2],[1422.6,2670.47,85.2,107.39,25.8,13.2],[1511.4,2670.47,85.2,107.39,25.8,13.2],[1600.2,2670.47,85.2,107.39,25.8,13.2],[1689,2670.47,85.2,107.39,25.8,13.2]]],"songkiem_idle":[null,6,32,0.3867,0.9115,1.917,150,[[1990.2,1129.74,147.6,133.79,1.2,3.6],[2141.4,1129.74,147.6,133.79,1.2,3.6],[2292.6,1129.74,145.2,133.79,2.4,3.6],[2441.4,1129.74,145.2,133.79,2.4,3.6],[2590.2,1129.74,145.2,134.39,2.4,3],[2739,1129.74,145.2,134.39,2.4,3],[2887.8,1129.74,146.4,134.39,2.4,3],[3037.8,1129.74,146.4,134.39,1.2,3],[3187.8,1129.74,146.4,134.39,1.2,3],[1.8,1273.74,146.4,134.39,1.2,3],[151.8,1273.74,150,134.39,0,3],[305.4,1273.74,148.8,134.39,0,3],[407.4,1129.74,150,134.99,0,3],[457.8,1273.74,150,134.39,0,3],[611.4,1273.74,150,134.39,0,3],[765,1273.74,150,134.39,0,3],[918.6,1273.74,150,134.39,0,3],[1072.2,1273.74,148.8,134.39,0,3],[1224.6,1273.74,150,134.39,0,3],[561,1129.74,150,134.99,0,3],[714.6,1129.74,150,134.99,0,3],[1378.2,1273.74,150,134.39,0,3],[1531.8,1273.74,150,134.39,0,3],[1685.4,1273.74,147.6,134.39,0,3],[1836.6,1273.74,150,134.39,0,3],[1990.2,1273.74,150,133.79,0,3.6],[2143.8,1273.74,150,133.79,0,3.6],[2297.4,1273.74,149.4,133.79,0,3.6],[868.2,1129.74,147.6,134.99,0,2.4],[2451,1273.74,147.6,133.79,0,3.6],[2602.2,1273.74,148.8,133.79,0,3.6],[1019.4,1129.74,147.6,134.99,1.2,2.4]]],"thanhdong_idle":[null,6,32,0.4818,0.9818000000000001,2.3330417031204433,104.4,[[2566.2,2670.47,52.2,103.79,26.4,0],[2622.6,2670.47,52.2,103.79,26.4,0],[2679,2670.47,52.2,103.79,26.4,0],[2735.4,2670.47,52.2,103.79,26.4,0],[2791.8,2670.47,52.2,103.79,26.4,0],[2848.2,2670.47,52.2,103.79,26.4,0],[2904.6,2670.47,52.2,103.79,26.4,0],[2961,2670.47,52.2,103.79,26.4,0],[3017.4,2670.47,52.2,103.79,26.4,0],[3073.8,2670.47,52.2,103.79,26.4,0],[3130.2,2670.47,52.2,103.79,26.4,0],[3186.6,2670.47,52.2,103.79,26.4,0],[3243,2670.47,52.2,103.79,26.4,0],[3299.4,2670.47,52.2,103.79,26.4,0],[3355.8,2670.47,52.2,103.79,26.4,0],[1.8,2782.06,52.2,103.79,26.4,0],[58.2,2782.06,52.2,103.79,26.4,0],[114.6,2782.06,52.2,103.79,26.4,0],[171,2782.06,52.2,103.79,26.4,0],[227.4,2782.06,52.2,103.79,26.4,0],[283.8,2782.06,52.2,103.79,26.4,0],[340.2,2782.06,52.2,103.79,26.4,0],[396.6,2782.06,52.2,103.79,26.4,0],[453,2782.06,52.2,103.79,26.4,0],[509.4,2782.06,52.2,103.79,26.4,0],[565.8,2782.06,52.2,103.79,26.4,0],[622.2,2782.06,52.2,103.79,26.4,0],[678.6,2782.06,52.2,103.79,26.4,0],[735,2782.06,52.2,103.79,26.4,0],[791.4,2782.06,52.2,103.79,26.4,0],[847.8,2782.06,52.2,103.79,26.4,0],[904.2,2782.06,52.2,103.79,26.4,0]]],"thanhdong_settle":[null,6,13,0.4818,0.9818,0.9477981918926801,104.4,[[1455,2998.05,51.6,101.99,28.2,0],[1510.2,2998.05,51.6,101.99,28.2,0],[1565.4,2998.05,52.2,101.99,28.2,0],[1621.8,2998.05,52.8,101.99,27.6,0],[1678.2,2998.05,52.8,101.99,27.6,0],[3375,2890.06,52.8,103.19,27.6,0.6],[1.8,2998.05,52.2,103.19,27.6,0.6],[58.2,2998.05,52.2,103.19,27,0.6],[114.6,2998.05,52.2,103.19,26.4,0.6],[960.6,2782.06,52.2,103.79,26.4,0],[1017,2782.06,52.2,103.79,26.4,0],[1073.4,2782.06,52.2,103.79,26.4,0],[1129.8,2782.06,52.2,103.79,26.4,0]]],"thanhdong_ult":[null,6,27,0.4831020833333333,0.9818000000000001,1.968503937007874,104.4,[[1186.2,2782.06,52.2,103.79,26.4,0],[1242.6,2782.06,52.8,103.79,26.4,0],[1299,2782.06,54.6,103.79,26.4,0],[1357.8,2782.06,55.2,103.79,26.4,0],[1416.6,2782.06,57,103.79,25.8,0],[1477.8,2782.06,57,103.79,25.8,0],[1539,2782.06,57,103.79,25.2,0],[1600.2,2782.06,55.8,103.79,25.2,0],[1660.2,2782.06,52.8,103.79,24.6,0],[1716.6,2782.06,50.4,103.79,24.6,0],[1770.6,2782.06,49.8,103.79,24.6,0],[1824.6,2782.06,49.2,103.79,24.6,0],[1877.4,2782.06,49.2,103.79,24,0],[1930.2,2782.06,48.6,103.79,24,0],[1983,2782.06,48.6,103.79,24,0],[2035.8,2782.06,48,103.79,24.6,0],[2087.4,2782.06,48,103.79,24.6,0],[2139,2782.06,48,103.79,24.6,0],[2190.6,2782.06,48.6,103.79,24.6,0],[2243.4,2782.06,49.2,103.79,24.6,0],[2296.2,2782.06,49.8,103.79,24.6,0],[2350.2,2782.06,50.4,103.79,25.2,0],[2404.2,2782.06,51,103.79,25.2,0],[2459.4,2782.06,51,103.79,25.8,0],[2514.6,2782.06,51.6,103.79,25.8,0],[2569.8,2782.06,52.2,103.79,25.8,0],[2626.2,2782.06,51.6,103.79,26.4,0]]],"hoaho_ult":[null,6,28,0.5065,0.9635000000000001,2.041411490230388,100.8,[[1732.2,3104.85,52.2,95.4,29.4,3],[1788.6,3104.85,52.8,95.4,29.4,3],[1845,3104.85,52.8,95.4,29.4,3],[2173.8,3104.85,57.6,94.8,30,3],[2235,3104.85,61.8,94.2,30,3],[2403,3104.85,68.4,93.6,27,3],[2475,3104.85,69,93,26.4,3.6],[2548.2,3104.85,67.2,93,25.2,3.6],[2619,3104.85,66.6,93,25.2,3.6],[2689.8,3104.85,66,93,25.2,3.6],[2759.4,3104.85,64.8,93,25.2,3.6],[2827.8,3104.85,64.8,93,25.2,3.6],[2896.2,3104.85,64.8,93,25.2,3.6],[2964.6,3104.85,64.8,93,25.2,3.6],[3033,3104.85,88.8,93,0,3.6],[3125.4,3104.85,64.8,93,25.2,3.6],[3193.8,3104.85,64.8,93,25.2,3.6],[3262.2,3104.85,64.8,93,25.2,3.6],[3330.6,3104.85,64.8,93,25.2,3.6],[1.8,3209.24,66,93,25.2,3.6],[71.4,3209.24,66.6,93,25.8,3.6],[142.2,3209.24,64.8,93,27,3.6],[210.6,3209.24,61.8,93,27.6,3.6],[276.6,3209.24,56.4,93.6,28.2,3],[1901.4,3104.85,54,95.4,28.8,3],[1959,3104.85,52.2,95.4,29.4,3],[2015.4,3104.85,52.2,95.4,29.4,3],[2071.8,3104.85,51.6,95.4,29.4,3]]],"nongbinh_ult":[null,6,32,0.4948,0.9323,2.333,100.8,[[2854.2,3209.24,52.8,88.2,30,7.2],[2910.6,3209.24,52.8,88.2,30,7.2],[2967,3209.24,53.4,88.2,30,7.2],[3024.6,3209.24,54,88.2,30,7.2],[3082.2,3209.24,54.6,88.2,30,7.2],[3141,3209.24,56.4,88.2,29.4,7.2],[817.8,3306.44,55.2,87.6,30,7.8],[3201,3209.24,54.6,88.8,30,6.6],[2537.4,3209.24,51.6,91.8,30.6,3.6],[2797.8,3209.24,52.2,90,30.6,5.4],[2471.4,3398.83,54,79.2,30.6,16.2],[2529,3398.83,55.2,79.2,30,16.2],[2587.8,3398.83,55.2,79.2,30,16.2],[843,3398.83,54.6,81,30.6,14.4],[2340.6,3306.44,52.8,84,30.6,11.4],[1350.6,3306.44,51.6,86.4,30.6,9],[876.6,3306.44,51.6,87,30.6,8.4],[3259.8,3209.24,52.8,88.2,29.4,7.2],[3316.2,3209.24,52.2,88.2,30,7.2],[3372.6,3209.24,54,88.2,28.8,7.2],[1.8,3306.44,54,88.2,28.8,7.2],[59.4,3306.44,54,88.2,28.8,7.2],[117,3306.44,54,88.2,28.8,7.2],[174.6,3306.44,52.8,88.2,30,7.2],[231,3306.44,54,88.2,28.8,7.2],[288.6,3306.44,54,88.2,28.8,7.2],[346.2,3306.44,54,88.2,28.8,7.2],[403.8,3306.44,54,88.2,28.8,7.2],[461.4,3306.44,54,88.2,28.8,7.2],[519,3306.44,54,88.2,28.8,7.2],[576.6,3306.44,54,88.2,28.8,7.2],[634.2,3306.44,54,88.2,28.8,7.2]]],"thaythuoc_ult":[null,6,27,0.5365020833333333,0.9609,1.968503937007874,109.2,[[3399,3104.85,49.2,93,27.6,13.2],[336.6,3209.24,49.2,93,27.6,13.2],[389.4,3209.24,49.2,93,27.6,13.2],[442.2,3209.24,49.2,93,27.6,13.2],[495,3209.24,49.2,93,27.6,13.2],[547.8,3209.24,49.2,93,27.6,13.2],[600.6,3209.24,49.2,93,27.6,13.2],[653.4,3209.24,49.2,93,27.6,13.2],[706.2,3209.24,49.2,93,27.6,13.2],[759,3209.24,49.2,93,27.6,13.2],[811.8,3209.24,49.2,93,27.6,13.2],[864.6,3209.24,49.2,93,27.6,13.2],[917.4,3209.24,49.2,93,27.6,13.2],[970.2,3209.24,49.2,93,27.6,13.2],[1023,3209.24,49.2,93,27.6,13.2],[1075.8,3209.24,49.2,93,27.6,13.2],[1128.6,3209.24,49.2,93,27.6,13.2],[1181.4,3209.24,49.2,93,27.6,13.2],[1234.2,3209.24,49.2,93,27.6,13.2],[1287,3209.24,49.2,93,27.6,13.2],[1339.8,3209.24,49.2,93,27.6,13.2],[1392.6,3209.24,49.2,93,27.6,13.2],[1445.4,3209.24,49.2,93,27.6,13.2],[1498.2,3209.24,49.2,93,27.6,13.2],[1551,3209.24,49.2,93,27.6,13.2],[1603.8,3209.24,49.2,93,27.6,13.2],[1656.6,3209.24,49.2,93,27.6,13.2]]],"codong_attack":[null,6,32,0.4492,0.9505,2.333,123.6,[[1798.2,2200.09,74.4,114.59,19.2,4.2],[1876.2,2200.09,74.4,114.59,19.2,4.2],[1954.2,2200.09,74.4,115.19,19.2,3.6],[2032.2,2200.09,75.6,115.19,19.2,3.6],[2111.4,2200.09,82.2,115.19,12.6,3.6],[2197.8,2200.09,90,115.19,5.4,3.6],[2291.4,2200.09,85.8,115.19,9,3.6],[2381.4,2200.09,79.2,115.19,15.6,3.6],[2464.2,2200.09,73.2,115.19,21.6,3.6],[2541,2200.09,75.6,115.19,19.8,3.6],[2620.2,2200.09,79.2,115.19,19.2,3.6],[2703,2200.09,79.2,115.19,18.6,3.6],[2785.8,2200.09,78,115.19,18.6,3.6],[2867.4,2200.09,72.6,115.19,19.2,3.6],[2944.2,2200.09,71.4,115.19,21,3.6],[3019.8,2200.09,70.2,115.19,22.2,3.6],[3094.2,2200.09,69,115.19,22.8,3.6],[3167.4,2200.09,68.4,115.19,24,3.6],[3239.4,2200.09,69,115.19,24,3.6],[3312.6,2200.09,70.8,115.19,24,3.6],[1.8,2322.49,69.6,115.19,25.2,3.6],[75,2322.49,70.8,114.59,24.6,4.2],[149.4,2322.49,70.8,114.59,23.4,4.2],[223.8,2322.49,71.4,114.59,22.8,4.2],[299.4,2322.49,72,114.59,22.8,4.2],[375,2322.49,72.6,114.59,22.2,4.2],[451.8,2322.49,73.2,114.59,20.4,4.2],[528.6,2322.49,73.8,114.59,19.8,4.2],[606.6,2322.49,74.4,114.59,19.2,4.2],[684.6,2322.49,74.4,114.59,19.2,4.2],[762.6,2322.49,74.4,114.59,19.2,4.2],[840.6,2322.49,74.4,114.59,19.2,4.2]]],"codong_ult":[null,6,32,0.4492,0.9505,2.333,123.6,[[918.6,2322.49,74.4,115.19,19.2,3.6],[996.6,2322.49,74.4,115.19,19.2,3.6],[1074.6,2322.49,74.4,115.19,19.2,3.6],[1152.6,2322.49,74.4,115.19,19.2,3.6],[2704.2,2075.3,82.2,119.39,12,4.2],[3084.6,2075.3,90,118.19,7.8,5.4],[733.8,2200.09,93.6,116.99,9.6,6.6],[1103.4,2200.09,96,116.39,8.4,7.2],[1203,2200.09,90,116.39,21,7.2],[2790.6,2075.3,97.8,119.39,12.6,4.2],[2742.6,1816.11,107.4,123.59,15,0],[3178.2,2075.3,96,118.19,22.2,0],[3277.8,2075.3,91.8,118.19,21,0],[1.8,2200.09,117,118.19,6.6,0],[123,2200.09,98.4,118.19,0,0],[225,2200.09,99.6,118.79,1.8,0],[328.2,2200.09,121.2,118.79,2.4,0],[1296.6,2200.09,98.4,115.79,0,3],[1230.6,2322.49,108,115.19,0,3.6],[1342.2,2322.49,111,115.19,4.8,3.6],[1457.4,2322.49,109.8,115.19,8.4,3.6],[1571.4,2322.49,112.2,115.19,7.8,3.6],[1687.8,2322.49,114,115.19,8.4,3.6],[1805.4,2322.49,112.2,115.19,10.8,3.6],[1921.8,2322.49,109.2,115.19,14.4,3.6],[2034.6,2322.49,108.6,114.59,15,4.2],[2147.4,2322.49,106.8,115.19,16.8,3.6],[2257.8,2322.49,105.6,115.19,18,3.6],[2367,2322.49,74.4,114.59,19.2,4.2],[2445,2322.49,74.4,114.59,19.2,4.2],[2523,2322.49,74.4,115.19,19.2,3.6],[2601,2322.49,74.4,114.59,19.2,4.2]]],"dovat_ult":[null,6,20,0.5078,0.9245,1.458151064450277,141.6,[[2854.2,1816.11,81,123.59,29.4,8.4],[2939.4,1816.11,81,123.59,29.4,8.4],[3024.6,1816.11,81,123.59,29.4,8.4],[1635,1948.1,82.8,121.79,31.8,10.2],[1721.4,1948.1,84,121.79,33,10.2],[2892.6,2075.3,88.2,119.99,36.6,12],[831,2200.09,93,116.99,39,15],[1398.6,2200.09,96,115.79,39,16.2],[1498.2,2200.09,96,116.39,39,15.6],[1597.8,2200.09,96,116.39,39,15.6],[928.2,2200.09,94.2,116.99,39,15],[453,2200.09,87.6,118.79,39,13.2],[325.8,2075.3,82.2,120.59,38.4,11.4],[1809,1948.1,79.2,122.39,37.8,9.6],[3109.8,1816.11,73.8,123.59,38.4,8.4],[3187.8,1816.11,74.4,123.59,36,8.4],[3265.8,1816.11,76.8,123.59,33.6,8.4],[3346.2,1816.11,78,123.59,32.4,8.4],[1.8,1948.1,79.8,123.59,30.6,8.4],[85.8,1948.1,81,123.59,29.4,8.4]]],"phuthuyen_ult":[null,6,24,0.452,0.9297,1.7497812773403325,145.2,[[1498.2,2441.28,108,111.59,21.6,24.6],[1609.8,2441.28,105.6,111.59,21,24.6],[1719,2441.28,105,111.59,20.4,24.6],[1828.2,2441.28,100.2,111.59,19.8,24.6],[2679,2322.49,93.6,113.99,22.2,22.2],[544.2,2200.09,90,118.79,24,17.4],[1891.8,1948.1,90,122.39,28.2,13.8],[171,1948.1,91.2,123.59,29.4,12.6],[2985,2075.3,96,119.99,34.8,16.2],[1697.4,2200.09,96.6,115.79,36.6,20.4],[3028.2,2322.49,96.6,112.19,36.6,24],[1932.6,2441.28,96.6,111.59,36.6,25.8],[2033.4,2441.28,97.2,110.99,36,26.4],[2134.2,2441.28,97.8,111.59,34.8,25.2],[2236.2,2441.28,98.4,110.99,33.6,25.2],[2338.2,2441.28,102,111.59,28.2,24.6],[2443.8,2441.28,104.4,111.59,26.4,24.6],[2551.8,2441.28,108,111.59,22.8,24.6],[2663.4,2441.28,108,111.59,22.8,24.6],[2775,2441.28,108,111.59,22.8,24.6],[2886.6,2441.28,109.2,111.59,21.6,24.6],[2999.4,2441.28,109.2,111.59,21.6,24.6],[3112.2,2441.28,109.2,111.59,21.6,24.6],[3225,2441.28,109.2,111.59,21.6,24.6]]],"nguoinhai_active":[null,6,19,0.5090979166666666,0.9349,1.3852435112277632,140.4,[[412.2,2075.3,88.2,121.19,19.8,11.4],[637.8,2200.09,92.4,118.79,14.4,13.8],[2776.2,2322.49,96.6,113.99,10.8,18.6],[3129,2322.49,94.8,112.79,12.6,19.8],[1777.8,2670.47,78,107.39,30.6,25.2],[2681.4,2782.06,73.2,104.39,35.4,28.2],[1734.6,2998.05,97.8,101.99,34.2,30.6],[1836.6,2998.05,106.2,101.99,34.2,30.6],[1947,2998.05,105,101.99,34.2,30.6],[171,2998.05,100.2,103.19,34.2,29.4],[2758.2,2782.06,94.8,104.39,35.4,28.2],[1667.4,2556.47,73.2,108.59,35.4,24],[3337.8,2441.28,72.6,111.59,36,21],[1026.6,2200.09,72.6,116.99,34.8,15.6],[3373.8,2075.3,72.6,118.19,34.8,14.4],[504.6,2075.3,76.2,120.59,30.6,12],[1985.4,1948.1,81,121.79,27,10.8],[2070.6,1948.1,81,122.39,27,10.2],[2155.8,1948.1,80.4,122.39,27.6,10.2]]],"thanco_attack":[null,6,31,0.4674979166666667,0.9479000000000001,2.2601341498979295,142.8,[[135,1682.92,88.8,129.59,31.2,6.6],[227.4,1682.92,88.8,129.59,31.2,6.6],[319.8,1682.92,88.8,129.59,31.2,6.6],[412.2,1682.92,88.8,129.59,31.2,6.6],[504.6,1682.92,88.8,129.59,31.2,6.6],[597,1682.92,88.8,129.59,31.2,6.6],[689.4,1682.92,88.8,129.59,31.2,6.6],[781.8,1682.92,88.8,129.59,31.2,6.6],[874.2,1682.92,88.8,129.59,31.2,6.6],[966.6,1682.92,88.8,129.59,31.2,6.6],[1059,1682.92,88.8,129.59,31.2,6.6],[1151.4,1682.92,88.8,129.59,31.2,6.6],[1243.8,1682.92,88.8,129.59,31.2,6.6],[1336.2,1682.92,88.8,129.59,31.2,6.6],[1428.6,1682.92,115.8,129.59,0,6.6],[1548.6,1682.92,83.4,129.59,31.2,6.6],[1636.2,1682.92,82.2,129.59,31.2,6.6],[1722.6,1682.92,82.8,129.59,31.2,6.6],[1809,1682.92,84.6,129.59,31.2,6.6],[1897.8,1682.92,84.6,129.59,31.2,6.6],[1986.6,1682.92,86.4,129.59,31.2,6.6],[2076.6,1682.92,87.6,129.59,31.2,6.6],[2167.8,1682.92,88.2,129.59,31.2,6.6],[2260.2,1682.92,88.8,129.59,31.2,6.6],[2352.6,1682.92,88.8,129.59,31.2,6.6],[2445,1682.92,88.8,129.59,31.2,6.6],[2537.4,1682.92,88.8,129.59,31.2,6.6],[2629.8,1682.92,88.8,129.59,31.2,6.6],[2722.2,1682.92,88.8,129.59,31.2,6.6],[2814.6,1682.92,88.8,129.59,31.2,6.6],[2907,1682.92,88.8,129.59,31.2,6.6]]],"lienchau_attack":[null,6,32,0.4948,0.8854,2.333,133.2,[[2856.6,2782.06,61.8,104.39,42.6,15],[2922.6,2782.06,61.8,104.39,42.6,15],[2988.6,2782.06,61.2,104.39,42.6,15],[3053.4,2782.06,61.2,104.39,42.6,15],[3118.2,2782.06,62.4,104.39,42.6,15],[3184.2,2782.06,64.8,104.39,42.6,15],[3252.6,2782.06,70.8,104.39,42.6,15],[3327,2782.06,72,104.39,42.6,15],[1.8,2890.06,72,104.39,42.6,15],[77.4,2890.06,72,104.39,42.6,15],[153,2890.06,72,104.39,42.6,15],[228.6,2890.06,72,104.39,42.6,15],[304.2,2890.06,72,104.39,42.6,15],[379.8,2890.06,72,104.39,42.6,15],[455.4,2890.06,72.6,104.39,42.6,15],[532.2,2890.06,72.6,104.39,42.6,15],[609,2890.06,72.6,104.39,42.6,15],[685.8,2890.06,90.6,104.39,42.6,15],[780.6,2890.06,75,104.39,35.4,15],[859.8,2890.06,67.8,104.39,42,15],[931.8,2890.06,69,104.39,42,15],[1005,2890.06,69.6,104.39,42,15],[1078.2,2890.06,68.4,104.39,42.6,15],[1150.2,2890.06,67.2,104.39,42.6,15],[1221,2890.06,65.4,104.39,42.6,15],[1290.6,2890.06,63.6,104.39,42.6,15],[1357.8,2890.06,61.8,104.39,42.6,15],[1423.8,2890.06,61.8,104.39,42.6,15],[1489.8,2890.06,61.8,104.39,42.6,15],[1555.8,2890.06,61.8,104.39,42.6,15],[1621.8,2890.06,61.8,104.39,42.6,15],[1687.8,2890.06,61.8,104.39,42.6,15]]],"tangnhan_active":[null,6,18,0.49609375,0.9348958333333334,1.3123359580052494,121.2,[[2056.2,2998.05,80.4,101.99,25.2,12.6],[2140.2,2998.05,80.4,101.99,24,12.6],[2224.2,2998.05,86.4,101.99,17.4,12.6],[2314.2,2998.05,90,101.4,12.6,13.2],[2407.8,2998.05,99.6,101.4,2.4,13.2],[3238.2,2998.05,104.4,100.8,0,13.8],[3346.2,2998.05,100.2,100.8,6,13.8],[1.8,3104.85,91.8,100.8,16.8,13.8],[97.8,3104.85,85.2,100.8,24.6,13.8],[1859.4,2670.47,82.2,107.39,28.8,7.2],[1057.8,2556.47,82.8,109.79,28.8,4.8],[1144.2,2556.47,84,110.39,28.8,4.2],[1744.2,2556.47,84,108.59,28.8,6],[2511,2998.05,91.2,101.4,28.8,13.2],[2605.8,2998.05,117.6,101.99,0,12.6],[2727,2998.05,85.8,101.99,23.4,12.6],[2817,2998.05,83.4,101.99,24,12.6],[2904.6,2998.05,79.8,101.99,25.8,12.6]]]}},sheets=pack.meta
install()
})();
