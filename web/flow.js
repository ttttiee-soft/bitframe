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
function correct(w,h){
 const radius=Math.floor(base.blur);
 if(radius){
  tmp.width=w;tmp.height=h;
  t.filter='blur('+(.3*radius+.5)+'px)';t.drawImage(view,0,0);
  ctx.drawImage(tmp,0,0)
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
