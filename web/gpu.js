'use strict';
let renderGL;
function disableGL(e){
 console.warn(e);renderGL=null;$('gpu').checked=false;$('gpu').disabled=true;$('engine').textContent='CPU'
}
$('gpu').onchange=()=>{clearHistory();invalidate()};
function gpuPass(l,w,h,time){
 if(!$('gpu').checked||l?.type==='grid')return false;
 if(!l&&base.contrast*base.brightness===1&&correctionOffset()===0&&base.saturation===1)return true;
 try{return renderGL(l,w,h,time)}catch(e){disableGL(e);return false}
}
function setupGL(){
 const surface=document.createElement('canvas'),g=surface.getContext('webgl2',{premultipliedAlpha:false,antialias:false});
 if(!g)throw Error('WebGL 2 unavailable');
 const p=g.createProgram();
 function shader(type,code){
  const s=g.createShader(type);g.shaderSource(s,code);g.compileShader(s);
  if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
  g.attachShader(p,s)
 }
 shader(g.VERTEX_SHADER,`#version 300 es
 void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`);
 shader(g.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform highp sampler2D src,other,noiseTex;
 uniform int mode,mask,blend;
 uniform vec4 param;
 uniform float strength;
 out vec4 result;
 float field(ivec2 q){return texelFetch(noiseTex,q,0).r;}
 void main(){
  ivec2 size=textureSize(src,0),q=ivec2(gl_FragCoord.xy);q.y=size.y-1-q.y;
  vec4 pixel=texelFetch(src,q,0);
  vec3 a=pixel.rgb,b=a;
  if(mode==0){
   b=clamp(a*param.x+param.z,0.,1.);
   float hi=max(b.r,max(b.g,b.b)),lo=min(b.r,min(b.g,b.b));
   if(hi>lo)b=mix(vec3(hi),b,min(param.y,hi/(hi-lo)));
  }else if(mode==1){
   int v=int(floor(dot(round(a*255.),vec3(54.,183.,19.))/256.+.5));
   b=texelFetch(other,ivec2(v,0),0).rgb;
  }else if(mode==2)b=round(a*param.x)/param.x;
  
  if(blend==1)b*=a;else if(blend==2)b=a+b-a*b;else if(blend==3)b=abs(a-b);
  result=vec4(mix(a,b,strength),pixel.a);
 }`);
 g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
 g.useProgram(p);g.disable(g.DITHER);
 const u=name=>g.getUniformLocation(p,name);
 for(const [i,name] of ['src','other','noiseTex'].entries()){
  g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());
  for(const key of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,key,g.NEAREST);
  g.uniform1i(u(name),i);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,null)
 }
 return (l,w,h,time)=>{
  const mode=l?['','map','poster'].indexOf(l.type):0;
  if(mode<0)return false;
  if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;g.viewport(0,0,w,h)}
  let args=[base.contrast*base.brightness,base.saturation,correctionOffset()/255,0];
  g.activeTexture(g.TEXTURE1);
  if(mode===1)g.texImage2D(g.TEXTURE_2D,0,g.RGB,256,1,0,g.RGB,g.UNSIGNED_BYTE,new Uint8Array(gradient(l.colors,l.positions).buffer));
  if(mode===2)args[0]=l.levels-1;
  g.activeTexture(g.TEXTURE0);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,view);
  g.uniform1i(u('mode'),mode);g.uniform1i(u('mask'),l?.mask||0);g.uniform1i(u('blend'),l?.blend||0);
  g.uniform4fv(u('param'),args);g.uniform1f(u('strength'),1);
  g.drawArrays(g.TRIANGLES,0,3);
  if(g.isContextLost()||g.getError())throw Error('WebGL failure');
  ctx.save();ctx.globalCompositeOperation='copy';ctx.drawImage(surface,0,0);ctx.restore();
  
  return true
 }
}
try{renderGL=setupGL()}catch(e){disableGL(e)}
