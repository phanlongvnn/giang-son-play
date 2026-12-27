// Original runtime painting effects. No remote libraries or borrowed video.
export class Painting {
 constructor(canvas, atmosphere){
  this.canvas=canvas;this.atmosphere=atmosphere;this.ctx=atmosphere.getContext('2d');this.images=[];this.textures=[];this.effects=[];this.reduced=false;this.index=0;this.previous=0;this.progress=0;this.mix=1;this.renderCount=0;
  this.gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
  if(this.gl)this.initGL();else{const replacement=document.createElement('canvas');replacement.id=canvas.id;canvas.replaceWith(replacement);this.canvas=replacement;this.fallback=replacement.getContext('2d');}
  this.resize();this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(atmosphere.parentElement);
 }
 initGL(){const gl=this.gl;
  const vertex='attribute vec2 a;varying vec2 v;void main(){v=vec2((a.x+1.0)*.5,(1.0-a.y)*.5);gl_Position=vec4(a,0.,1.);}';
  const fragment=`precision highp float;varying vec2 v;uniform sampler2D imageA;uniform sampler2D imageB;uniform vec2 viewport;uniform vec2 imageSizeA;uniform vec2 imageSizeB;uniform float clock;uniform float fraction;uniform float blend;uniform float shotA;uniform float shotB;uniform float effectA;uniform float effectB;uniform float reduced;
float region(vec2 p,vec2 center,vec2 radius){vec2 q=(p-center)/radius;return 1.0-smoothstep(.62,1.,dot(q,q));}
vec2 coordinates(vec2 p,vec2 size){float ar=viewport.x/viewport.y;float ir=size.x/size.y;vec2 span=ar>ir?vec2(1.,ir/ar):vec2(ar/ir,1.);return (p-.5)*span+.5;}
vec3 paint(sampler2D tex,vec2 size,float shot,float portion,float effect){vec2 p=coordinates(v,size);float moving=1.-reduced;float z=1.+moving*(.015+portion*.035);vec2 pan=vec2(sin(shot*1.7)*portion*.012,-portion*.009)*moving;p=(p-.5)/z+.5+pan;
float canopy=region(p,vec2(.79,.20),vec2(.30,.29));float bamboo=region(p,vec2(.10,.27),vec2(.16,.37));float water=region(p,vec2(.20,.84),vec2(.25,.16));float cloth=0.;
if(effect<.5){canopy=region(p,vec2(.78,.20),vec2(.29,.29));water=region(p,vec2(.26,.81),vec2(.23,.19));cloth=region(p,vec2(.72,.43),vec2(.025,.10));bamboo=0.;water*=smoothstep(.28,.42,p.x);}
else if(effect<1.5){cloth=region(p,vec2(.68,.44),vec2(.022,.10));}
else if(effect<2.5){water=0.;canopy=region(p,vec2(.1,.08),vec2(.3,.16));cloth=region(p,vec2(.57,.23),vec2(.032,.13));}
else if(effect<3.5){water=0.;canopy=0.;cloth=region(p,vec2(.19,.28),vec2(.14,.25));}
else if(effect>6.5){water=0.;canopy=0.;bamboo=0.;cloth=region(p,vec2(.50,.24),vec2(.45,.05));}
else if(effect>5.5){water=0.;canopy=region(p,vec2(.85,.13),vec2(.18,.18));cloth=0.;bamboo=region(p,vec2(.08,.20),vec2(.08,.25));}
else if(effect>4.5){water=max(region(p,vec2(.18,.42),vec2(.24,.08)),region(p,vec2(.04,.83),vec2(.08,.13)));canopy=region(p,vec2(.24,.12),vec2(.32,.20));bamboo=region(p,vec2(.95,.20),vec2(.05,.24));cloth=0.;}
else{water=0.;cloth=max(region(p,vec2(.31,.52),vec2(.023,.10)),region(p,vec2(.82,.51),vec2(.024,.1)));}
vec2 wind=vec2(sin(clock*1.2+p.y*36.)*.0010,cos(clock*.8+p.x*25.)*.0008)*(canopy+bamboo*.6);wind.x+=sin(p.y*94.-clock*2.2)*cloth*.0016;wind.x+=sin(p.y*170.+clock*1.4)*water*.0015;wind.y+=cos(p.x*52.+clock)*water*.0007;
vec3 color=texture2D(tex,clamp(p+wind*moving,vec2(.002),vec2(.998))).rgb;
float streak=pow(max(0.,sin(p.x*23.+p.y*9.+.3*sin(clock*.12))),16.);float ray=streak*(1.-smoothstep(0.,.85,p.y))*smoothstep(.28,.9,p.x)*.055;
float haze=region(p,vec2(.54+.035*sin(clock*.09),.45),vec2(.70,.14))*.025;float glint=water*pow(max(0.,sin(p.x*390.+sin(p.y*220.)-clock*1.6)),22.)*.07;
color+=vec3(.95,1.,.93)*(ray+haze+glint)*moving;return clamp(color,0.,1.);}
void main(){vec3 a=paint(imageA,imageSizeA,shotA,shotA<.5?.25:(blend<1.?1.:fraction),effectA);vec3 b=paint(imageB,imageSizeB,shotB,fraction,effectB);float d=blend;float ink=smoothstep(0.,1.,d);gl_FragColor=vec4(mix(a,b,ink),1.);}`;
  const compile=(type,source)=>{const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;};
  this.program=gl.createProgram();gl.attachShader(this.program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(this.program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw Error('Chưa dựng được hiệu ứng tranh.');gl.useProgram(this.program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(this.program,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);this.uniforms={};for(const n of ['imageA','imageB','viewport','imageSizeA','imageSizeB','clock','fraction','blend','shotA','shotB','effectA','effectB','reduced'])this.uniforms[n]=gl.getUniformLocation(this.program,n);
  this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true;this.onContextLost?.();});
 }
 resize(){const r=this.atmosphere.parentElement.getBoundingClientRect();const dpr=Math.min(devicePixelRatio||1,1.5);for(const c of [this.canvas,this.atmosphere]){c.width=Math.max(1,Math.round(r.width*dpr));c.height=Math.max(1,Math.round(r.height*dpr));}this.width=r.width;this.height=r.height;this.dpr=dpr;if(this.gl)this.gl.viewport(0,0,this.canvas.width,this.canvas.height);}
 add(image,effect=this.images.length){const index=this.images.length;this.images.push(image);this.effects.push(effect);if(this.gl){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);this.textures.push(t);}return index;}
 render(time,{index=0,previous=index,mix=1,progress=0,reduced=false,story=false}={}){if(!this.images[index]||this.lost)return;this.index=index;this.previous=previous;this.mix=mix;this.progress=progress;this.reduced=reduced;this.renderCount++;
  if(this.gl){const gl=this.gl,u=this.uniforms;gl.useProgram(this.program);for(const [unit,n,i] of [[0,'imageA',previous],[1,'imageB',index]]){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,this.textures[i]);gl.uniform1i(u[n],unit);}gl.uniform2f(u.viewport,this.canvas.width,this.canvas.height);gl.uniform2f(u.imageSizeA,this.images[previous].naturalWidth,this.images[previous].naturalHeight);gl.uniform2f(u.imageSizeB,this.images[index].naturalWidth,this.images[index].naturalHeight);for(const [n,val] of Object.entries({clock:time,fraction:progress,blend:mix,shotA:previous,shotB:index,effectA:this.effects[previous],effectB:this.effects[index],reduced:reduced?1:0}))gl.uniform1f(u[n],val);gl.drawArrays(gl.TRIANGLES,0,6);
  }else{const ctx=this.fallback,w=this.canvas.width,h=this.canvas.height;const draw=(im,alpha)=>{const s=Math.max(w/im.width,h/im.height)*(reduced?1:1.02+progress*.035);ctx.globalAlpha=alpha;ctx.drawImage(im,(w-im.width*s)/2,(h-im.height*s)/2,im.width*s,im.height*s);};ctx.globalAlpha=1;ctx.fillStyle='#f7f8f1';ctx.fillRect(0,0,w,h);draw(this.images[previous],1);draw(this.images[index],mix);ctx.globalAlpha=1;}
  this.particles(time,reduced,story);
  if(this.effects[this.index]===4){const c=this.ctx,z=reduced?1:1.015+progress*.035,pan=reduced?0:progress;c.save();c.globalAlpha=mix;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#244632';c.font=`750 ${Math.max(15,this.height*.035*z)}px GS,serif`;c.fillText('LONG VÂN',(.5-Math.sin(6.8)*pan*.012*z)*this.width,(.5+(-.086+pan*.009)*z)*this.height);c.restore();}
 }
 particles(t,reduced,story){const c=this.ctx,w=this.width,h=this.height;c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,w,h);if(reduced)return;
  // Sparse wind-carried leaves and white pollen, independent of the camera.
  for(let i=0;i<36;i++){const speed=4+(i%5)*2.4;const x=((i*.618033%1)*w+t*speed)%(w+80)-40;const y=((i*.381966%1)*h+Math.sin(t*.28+i)*25+t*(1+i%3))%(h+50)-25;const a=.12+.12*Math.sin(t*.7+i);c.save();c.translate(x,y);c.rotate(Math.sin(i+t*.45));c.fillStyle=i%7===0?`rgba(82,111,57,${a+.08})`:`rgba(255,255,236,${a+.12})`;c.beginPath();c.ellipse(0,0,i%7===0?4:1.1,i%7===0?1.5:1.1,0,0,Math.PI*2);c.fill();c.restore();}
  // Traveling thin mist bands. White daylight, never a global yellow overlay.
  for(let i=0;i<3;i++){const x=w*(.2+.32*i)+Math.sin(t*.07+i)*w*.08,y=h*(.40+i*.075);const g=c.createRadialGradient(x,y,1,x,y,w*.34);g.addColorStop(0,`rgba(250,255,252,${story?.07:.035})`);g.addColorStop(1,'rgba(250,255,252,0)');c.fillStyle=g;c.save();c.translate(0,y);c.scale(1,.17);c.fillRect(0,-y/.17,w,h/.17);c.restore();}
 }
 get diagnostics(){return{renderer:this.gl?'WebGL':'Canvas2D',index:this.index,previous:this.previous,blend:this.mix,progress:this.progress,reducedMotion:this.reduced,renderedFrames:this.renderCount,width:this.canvas.width,height:this.canvas.height,contextLost:!!this.lost};}
}
