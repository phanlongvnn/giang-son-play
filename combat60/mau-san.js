// One pass on load, at the native PNG resolution. Both the gallery and the
// arena use the same grade. Edge values are measured from the 941px originals.
window.BQGround=(()=>{
 const tones={lang:[197,194,183],huyen:[193,194,186],tran:[184,192,190],'quoc-tuyen':[196,203,200]};
 const samples={
  'lang-1':[202,178,161,338],'lang-2':[196,175,158,341],'lang-3':[199,178,162,342],
  'huyen-1':[201,179,161,330],'huyen-2':[205,183,166,334],'huyen-3':[201,182,167,333],
  'tran-1':[195,175,159,331],'tran-2':[204,183,166,319],'tran-3':[194,173,158,345],
  'quoc-tuyen-1':[206,187,171,350],'quoc-tuyen-2':[203,183,168,336],'quoc-tuyen-3':[202,177,157,344]
 };
 let gpu;
 function init(){
  const gl=document.createElement('canvas').getContext('webgl2',{alpha:false,antialias:false,depth:false});
  if(!gl)return null;
  const prog=gl.createProgram();
  function shader(type,code){
   const sh=gl.createShader(type);
   gl.shaderSource(sh,'#version 300 es\n'+code);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(prog,sh);gl.deleteShader(sh);
  }
  shader(gl.VERTEX_SHADER,`void main(){
   vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
   gl_Position=vec4(p*2.-1.,0.,1.);
  }`);
  shader(gl.FRAGMENT_SHADER,`precision highp float;
   uniform highp sampler2D original;
   uniform vec3 base,tone;
   uniform float edge;
   out vec4 color;
   void main(){
    ivec2 xy=ivec2(gl_FragCoord.xy);
    xy.y=textureSize(original,0).y-1-xy.y;
    vec3 src=texelFetch(original,xy,0).rgb;
    vec3 diff=src-base;
    float textureValue=dot(diff,vec3(.2126,.7152,.0722));
    vec3 graded=tone+mix(vec3(textureValue),diff,.22);
    color=vec4(mix(src,graded,smoothstep(edge,edge+56.,float(xy.y))),1.);
   }`);
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);gl.disable(gl.DITHER);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  return {gl,prog};
 }
 function paint(image,id){
  if(!samples[id]||!image.naturalWidth)return image;
  const w=image.naturalWidth,h=image.naturalHeight,base=samples[id],tone=tones[id.slice(0,-2)];
  const edge=Math.ceil(base[3]*h/941);
  try{
   gpu??=init();
   if(!gpu||gpu.gl.isContextLost())return image;
   const {gl,prog}=gpu;
   gl.canvas.width=w;gl.canvas.height=h;gl.viewport(0,0,w,h);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   for(const [key,rgb] of [['base',base],['tone',tone]])gl.uniform3f(gl.getUniformLocation(prog,key),rgb[0]/255,rgb[1]/255,rgb[2]/255);
   gl.uniform1f(gl.getUniformLocation(prog,'edge'),edge);
   gl.drawArrays(gl.TRIANGLES,0,3);
   if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)return image;
   const result=document.createElement('canvas');result.width=w;result.height=h;
   result.getContext('2d').drawImage(gl.canvas,0,0);
   return result;
  }catch(e){console.warn('Giữ nền gốc',e);return image}
 }
 return {paint,samples,tones};
})();
