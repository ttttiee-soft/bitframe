'use strict';
const defaults=()=>({blur:0,contrast:1,brightness:1,independentBrightness:true,saturation:1});
let base=defaults(),historyFrames=new WeakMap(),source,branch;
function clearHistory(){historyFrames=new WeakMap()}
function baseUI(){
 const box=$('base');box.replaceChildren();
 for(const [key,label,min,max,step] of [
  ['blur',tr('Размытие'),0,100,.5],['contrast',tr('Контраст'),.2,3,.05],
  ['brightness',tr('Яркость'),.2,2,.05],['saturation',tr('Насыщенность'),0,3,.05]
 ]){
  const r=row(box),a=element(r,'input'),o=element(r,'output',base[key]);
  r.prepend(label);a.className='space';a.setAttribute('aria-label',label);
  Object.assign(a,{type:'range',min,max,step,value:base[key]});
  a.oninput=()=>{if(key==='brightness')base.independentBrightness=true;o.value=base[key]=+a.value;invalidate()};
  a.ondblclick=()=>{a.value=defaults()[key];a.dispatchEvent(new Event('input',{bubbles:true}))}
 }
 button(box,tr('Сбросить коррекцию'),()=>base=defaults());
}
// Old presets used brightness as a second contrast multiplier.
function correctionOffset(){
 return base.independentBrightness?128*(1-base.contrast)*base.brightness:128*(1-base.contrast*base.brightness)
}
// Check the pixels: an unsupported filter may still accept property assignments.
let canvasBlurWorks;
const blurBuffers=[];
function hasCanvasBlur(){
 if(canvasBlurWorks!==undefined)return canvasBlurWorks;
 const c=document.createElement('canvas');c.width=9;c.height=1;
 const g=c.getContext('2d');g.filter='blur(1px)';g.fillRect(4,0,1,1);
 return canvasBlurWorks=g.getImageData(3,0,1,1).data[3]>0
}
// Reusable scaled canvases and a separable binomial kernel, including alpha.
function portableBlur(w,h,sigma){
 const scale=Math.max(1,sigma),sw=Math.max(1,Math.round(w/scale)),sh=Math.max(1,Math.round(h/scale));
 for(let i=0;i<2;i++){
  const g=blurBuffers[i]||(blurBuffers[i]=document.createElement('canvas').getContext('2d'));
  if(g.canvas.width!==sw)g.canvas.width=sw;
  if(g.canvas.height!==sh)g.canvas.height=sh;
 }
 const [a,b]=blurBuffers;
 a.globalAlpha=1;a.globalCompositeOperation='copy';a.imageSmoothingEnabled=true;
 a.imageSmoothingQuality='high';a.drawImage(view,0,0,sw,sh);
 function pass(dst,src,dx,dy){
  dst.clearRect(0,0,sw,sh);dst.globalCompositeOperation='lighter';
  for(let i=-2;i<=2;i++){
   dst.globalAlpha=[1,4,6,4,1][i+2]/16;
   dst.drawImage(src.canvas,i*dx,i*dy)
  }
  dst.globalAlpha=1
 }
 pass(b,a,sigma*sw/w,0);pass(a,b,0,sigma*sh/h);
 ctx.save();ctx.imageSmoothingEnabled=true;
 ctx.drawImage(a.canvas,0,0,w,h);ctx.restore()
}
function correct(w,h){
 const radius=Math.floor(base.blur);
 if(radius){
  const sigma=.3*radius+.5;
  if(hasCanvasBlur()){
   tmp.width=w;tmp.height=h;
   t.filter='blur('+sigma+'px)';t.drawImage(view,0,0);
   ctx.drawImage(tmp,0,0)
  }else portableBlur(w,h,sigma)
 }
 const gain=base.contrast*base.brightness,offset=correctionOffset(),s=base.saturation;
 if(gain===1&&offset===0&&s===1)return;
 const frame=ctx.getImageData(0,0,w,h),d=frame.data;
 for(let i=0;i<d.length;i+=4){
  for(let j=i;j<i+3;j++)d[j]=d[j]*gain+offset;
  const hi=Math.max(d[i],d[i+1],d[i+2]),delta=hi-Math.min(d[i],d[i+1],d[i+2]);
  if(delta&&s!==1){
   const ratio=Math.min(s,hi/delta);
   for(let j=i;j<i+3;j++)d[j]=hi+(d[j]-hi)*ratio
  }
 }
 ctx.putImageData(frame,0,0)
}
