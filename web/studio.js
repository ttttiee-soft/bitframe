'use strict';
const $=id=>document.getElementById(id), view=$('view'), ctx=view.getContext('2d',{willReadFrequently:true});
const tmp=document.createElement('canvas'), t=tmp.getContext('2d',{willReadFrequently:true});
const palettes={
 'Магма':['#110e23','#592c95','#fa5336','#ffce71','#fffbdc'],
 'Кислота':['#061415','#006961','#b8ff32','#fffde3'],
 'Кобальт':['#08091c','#173de9','#62ccff','#ffffff'],
 'Дуотон':['#200523','#ff8bb7'],
 'Моно':['#000000','#ffffff']
};
const types={grid:'Битмап',map:'Карта градиента',poster:'Постеризация'};
const methods=['Bitmap',null,'Floyd–Steinberg','Atkinson','Jarvis–Judice–Ninke','Stucki','Bayer 2×2','Bayer 4×4','Bayer 8×8','Clustered 4×4','Random','Только пикселизация'];
const MAX_GRID_WIDTH=800;
function initial(){return [{type:'grid',on:true,method:2,width:156,threshold:128,factor:1,bw:false},{type:'map',on:false,colors:[...palettes.Магма]},{type:'poster',on:false,levels:5}]}
let layers=initial(),dirty=true,original=false,inputFile;
const invalidate=()=>dirty=true;
function element(parent,tag,text){let e=document.createElement(tag);if(text!=null)e.textContent=text;parent.append(e);return e}
function row(parent){let r=element(parent,'div');r.className='row';return r}
function button(p,text,fn){let b=element(p,'button',text);b.onclick=()=>{fn();editor()};return b}
function select(p,list,index,fn){let s=element(p,'select');s.setAttribute('aria-label',p.closest('#stack')?tr('Метод битмапа'):tr('Палитра градиента'));list.forEach(x=>element(s,'option',x));s.selectedIndex=index;s.onchange=()=>{fn(s.selectedIndex);invalidate()};return s}
function editor(){
 const panel=document.querySelector('aside');
 const scroller=window.matchMedia('(max-width: 940px)').matches?document.scrollingElement:panel;
 const before=scroller.scrollTop;
 renderControls();
 for(const slider of panel.querySelectorAll('input[type=range]'))paintRange(slider);
 scroller.scrollTop=before
}
function renderControls(){
 clearHistory();baseUI();paletteUI();
 const expanded=[...document.querySelectorAll('.effect button')].map(b=>b.ariaExpanded==='true');
 invalidate();$('stack').replaceChildren();$('extras').replaceChildren();
 layers.forEach((l,i)=>{
 const card=element(i?$('extras'):$('stack'),'article'),head=row(card);
 const box=element(card,'div');
 function check(parent,key,title){
  const label=element(parent,'label');
  const input=element(label,'input');
  input.type='checkbox';
  input.checked=l[key];
  label.append(' '+title);
  input.onchange=()=>{
   l[key]=input.checked;
   if(key==='on')box.hidden=!input.checked;
   invalidate()
  }
 }
 box.hidden=!l.on;
 if(!i)check(head,'on',tr(types[l.type]));
 else{
  head.className='effect';
  const title=tr(types[l.type]),fold=element(head,'button',title),enabled=element(head,'input');
  enabled.type='checkbox';enabled.checked=l.on;enabled.ariaLabel=title;
  box.id=l.type+'Controls';
  fold.setAttribute('aria-controls',box.id);
  function expand(show){fold.ariaExpanded=String(show);box.hidden=!show}
  expand(expanded[i-1]??l.on);
  fold.onclick=()=>expand(box.hidden);
  enabled.onchange=()=>{l.on=enabled.checked;if(l.on)expand(true);invalidate()}
 }
 function range(key,label,min,max,step=1){
  const r=row(box),a=element(box,'input');
  element(r,'span',label).className='space';
  const out=element(r,'output',l[key].toFixed(step<1?2:0));
  Object.assign(a,{type:'range',min,max,step,value:l[key]});
  a.setAttribute('aria-label',label);
  a.oninput=()=>{l[key]=+a.value;out.value=l[key].toFixed(step<1?2:0);invalidate()}
 }
 if(l.type==='map'){
 let r=row(box);
 select(r,[tr('Палитры…'),...Object.keys(palettes).map(tr)],0,j=>{if(j){l.colors=[...Object.values(palettes)[j-1]];delete l.positions;editor()}}).className='space';
 l.positions??=l.colors.map((_,i)=>i/(l.colors.length-1));
 button(r,tr('Развернуть'),()=>{l.colors.reverse();l.positions=l.positions.reverse().map(x=>1-x)});
 const bar=element(box,'div');bar.className='ramp';
 const points=l.colors.map((color,i)=>({color,x:l.positions[i]}));
 function paint(){
  points.sort((a,b)=>a.x-b.x);
  l.colors=points.map(p=>p.color);l.positions=points.map(p=>p.x);
  bar.style.background='linear-gradient(90deg,'+points.map(p=>p.color+' '+p.x*100+'%').join(',')+')';
  for(const p of points){
   p.pin.style.left=p.x*100+'%';p.pin.style.background=p.color;
   p.pin.title=p.color+' · '+Math.round(p.x*100)+'%'
  }
  invalidate()
 }
 let selected=points.at(-1);
 for(const p of points){
  const pin=p.pin=element(bar,'button'),picker=element(box,'input');
  pin.className='pin';picker.type='color';picker.hidden=true;picker.value=p.color;
  picker.oninput=()=>{p.color=picker.value;paint()};
  let start,drag=false;
  pin.onpointerdown=e=>{
   selected=p;start=e.clientX;drag=false;pin.setPointerCapture(e.pointerId);
   for(const other of points)other.pin.style.zIndex=other===p?2:1
  };
  pin.onpointermove=e=>{
   if(!pin.hasPointerCapture(e.pointerId)||(!drag&&Math.abs(e.clientX-start)<3))return;
   drag=true;
   const rect=bar.getBoundingClientRect();
   p.x=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));paint()
  };
  pin.onclick=e=>{if(!drag||!e.detail)openSwatchPicker(pin,picker);drag=false};
  pin.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();selected=p;p.x=Math.max(0,Math.min(1,p.x+(e.key==='ArrowLeft'?-.01:.01)));paint()
   }
  }
 }
 paint();r=row(box);
 button(r,'+',()=>{
  let best=-1,x=.5,prev=0;
  for(const end of [...l.positions,1]){if(end-prev>best){best=end-prev;x=(end+prev)/2}prev=end}
  l.positions.push(x);l.colors.push('#ffffff')
 }).disabled=points.length>=12;
 button(r,'−',()=>{const i=points.indexOf(selected);l.colors.splice(i,1);l.positions.splice(i,1)}).disabled=points.length<=2;
 element(box,'small',tr('Перетащите точку для смещения цвета. Нажмите, чтобы изменить цвет.'));
 let line=row(box),inp=element(line,'input');inp.type='text';inp.placeholder=tr('HEX или ссылка Coolors');inp.className='space';
 button(line,tr('Применить'),()=>{let a=inp.value.match(/(?<![a-f0-9])[a-f0-9]{6}(?![a-f0-9])/gi);if(a&&a.length>=2&&a.length<=12){l.colors=a.map(x=>'#'+x);delete l.positions}else alert(tr('Введите от 2 до 12 цветов, например #001133 #ff8800'))})
 }
 if(l.type==='grid'){
 const modes=row(box);modes.classList.add('modes');
 for(const color of [false,true]){
  const toggle=button(modes,color?tr('Цветной'):tr('Маска'),()=>{
   if(color===!!l.colorDither)return;
   if(color){
    l.maskSettings={bw:l.bw,enabled:l.km.enabled,method:l.method};
    l.km.enabled=true;l.bw=false;
    if(l.method<2||l.method===11)l.method=l.lastColorMethod??2
   }else{
    l.lastColorMethod=l.method;
    const saved=l.maskSettings;
    l.bw=saved.bw;l.km.enabled=saved.enabled;
    if(saved.method===0||saved.method===11)l.method=saved.method;
    if(!l.km.enabled)cancelPalette()
   }
   l.colorDither=color
  });
  toggle.setAttribute('aria-pressed',String(color===!!l.colorDither))
 }
 const r=row(box);
 // Keep the numeric method IDs used by existing presets. ID 1 was Stretch.
 const ids=methods.map((_,i)=>i).filter(i=>methods[i]&&(!l.colorDither||i>=2&&i<=10));
 element(r,'span',tr('Метод')).className='method';
 select(r,ids.map(i=>tr(methods[i])),ids.indexOf(l.method),j=>{l.method=ids[j];editor()}).className='space';
 if(!l.colorDither){
  const flags=row(box);flags.classList.add('flags');
  check(flags,'bw',tr('Чёрно-белый'));
  check(flags,'invert',tr('Инверсия'))
 }
 else element(box,'small',tr('Цвета из K-Means без чёрной маски.'));
 range('width',tr('Ячеек по ширине'),2,MAX_GRID_WIDTH);
 if(!l.colorDither&&l.method!==11)range('threshold',tr('Порог'),0,255);
 if(l.colorDither){
  l.intensity??=100;
  range('intensity',tr('Интенсивность дизеринга, %'),0,100);
  element(box,'small',tr('0% — ближайший цвет палитры. 100% — исходный рисунок.'))
 }
 if(l.method>=2&&l.method<=5)range('factor',tr('Коэффициент'),0,2,.05)}
 if(l.type==='poster')range('levels',tr('Уровни'),2,32);
 })
}
function bayerRank(x,y,n){
 let rank=0;
 for(;n>1;n>>=1,x>>=1,y>>=1)rank=4*rank+[0,2,3,1][(y&1)*2+(x&1)];
 return rank
}
// Squared distance differences are affine. Keep any color that can beat
// the midpoint winner anywhere in this 32-wide RGB cube, including ties.
function candidateMask(centers,x,y,z){
 const best=nearest(centers,x,y,z),c=centers[best];
 const distance=(x-c[0])**2+(y-c[1])**2+(z-c[2])**2;
 let mask=0;
 for(let j=0;j<centers.length;j++){
  const p=centers[j],d=(x-p[0])**2+(y-p[1])**2+(z-p[2])**2;
  const span=32*(Math.abs(c[0]-p[0])+Math.abs(c[1]-p[1])+Math.abs(c[2]-p[2]));
  if(d-distance<=span+1e-8)mask|=1<<j
 }
 return mask
}
function gridNearest(centers,cache,r,g,b){
 if(!cache||r< -128||g< -128||b< -128||r>=384||g>=384||b>=384)return nearest(centers,r,g,b);
 const x=(r+128)>>5,y=(g+128)>>5,z=(b+128)>>5,key=(x<<8)|(y<<4)|z;
 let bits=cache[key]|| (cache[key]=candidateMask(centers,x*32-112,y*32-112,z*32-112));
 let index=31-Math.clz32(bits&-bits);
 if(!(bits&(bits-1)))return index;
 let best=Infinity;
 for(;bits;bits&=bits-1){
  const j=31-Math.clz32(bits&-bits),c=centers[j];
  const d=(r-c[0])**2+(g-c[1])**2+(b-c[2])**2;
  if(d<best){best=d;index=j}
 }
 return index
}
// Quantize in the original palette space so that manual swaps remain literal recolorings.
function colorCells(d,w,h,l,{centers,colors},kernel){
 const strength=(l.intensity??100)/100;
 const cache=centers.length>=8&&w*h>=32768?new Int32Array(4096):null;
 const stride=(w+4)*3;
 const errors=kernel?new Float32Array(stride*3):null;
 const offsets=[],weights=[];
 function spread(dest,weight,r,g,b){
  errors[dest]+=r*weight;
  errors[dest+1]+=g*weight;
  errors[dest+2]+=b*weight
 }
 if(kernel)for(let row=1;row<kernel.length;row++){
  for(let j=0;j<kernel[row].length;j++){
   const weight=kernel[row][j]*l.factor*strength/kernel[0];
   if(weight){offsets.push((row-1)*stride+(j-2)*3);weights.push(weight)}
  }
 }
 const m=l.method,n=m===9?4:2**(m-5);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=y*w+x,i=k*4,e=(y%3)*stride+(x+2)*3;
  const r=d[i]+(errors?errors[e]:0),g=d[i+1]+(errors?errors[e+1]:0),b=d[i+2]+(errors?errors[e+2]:0);
  if(errors)errors[e]=errors[e+1]=errors[e+2]=0;
  if(!d[i+3])continue;
  let index=gridNearest(centers,cache,r,g,b);
  const c=centers[index],dr=r-c[0],dg=g-c[1],db=b-c[2];
  if(kernel){
   // Two padding cells on either side absorb off-grid diffusion.
   const er=Math.max(-255,Math.min(255,dr)),eg=Math.max(-255,Math.min(255,dg)),eb=Math.max(-255,Math.min(255,db));
   if(m===2&&weights.length){
    const below=e+stride<errors.length?e+stride:e-2*stride;
    spread(e+3,weights[0],er,eg,eb);
    spread(below-3,weights[1],er,eg,eb);
    spread(below,weights[2],er,eg,eb);
    spread(below+3,weights[3],er,eg,eb)
   }else for(let j=0;j<offsets.length;j++){
    const dest=e+offsets[j];
    spread(dest<errors.length?dest:dest-errors.length,weights[j],er,eg,eb)
   }
  }else{
   // Find a second color whose mixture best approximates this cell.
   let score=dr*dr+dg*dg+db*db,ratio=0,second=index;
   for(let j=0;j<centers.length;j++){
    const v=centers[j],a=v[0]-c[0],u=v[1]-c[1],z=v[2]-c[2];
    const length=a*a+u*u+z*z,dot=dr*a+dg*u+db*z;
    if(dot<=0||!length)continue;
    const t=Math.min(1,dot/length);
    const cost=(dr-t*a)**2+(dg-t*u)**2+(db-t*z)**2+.08*t*(1-t)*length;
    if(cost<score){score=cost;ratio=t;second=j}
   }
   const rank=m===9?clusterRanks[(y%4)*4+x%4]:bayerRank(x,y,n);
   const threshold=m===10?Math.random():(rank+.5)/(n*n);
   ratio*=strength;
   if(index<second?threshold<ratio:threshold>=1-ratio)index=second
  }
  const rgb=colors[index];
  d[i]=rgb>>16;d[i+1]=(rgb>>8)&255;d[i+2]=rgb&255
 }
}
// Standard diffusion weights and ordered ranks. Sources and compatibility notes in AUDIT-0.21.md.
const diffusion={
 2:[16,[0,0,0,7],[0,3,5,1]],
 3:[8,[0,0,0,1,1],[0,1,1,1],[0,0,1]],
 4:[48,[0,0,0,7,5],[3,5,7,5,3],[1,3,5,3,1]],
 5:[42,[0,0,0,8,4],[2,4,8,4,2],[1,2,4,2,1]]
};
const clusterRanks=[12,5,6,13,4,0,1,7,11,3,2,8,15,10,9,14];

let frameMask=null;
function maskCells(data,w,h,{method,threshold,factor,bw,invert},palette,kernel){
 // Round each channel average and each propagated error to the original Float32 precision.
 const gray=new Float32Array(w*h);
 for(let i=0;i<data.length;i+=4)gray[i/4]=(data[i]+data[i+1]+data[i+2])/3;
 const size=method===9?4:method>=6&&method<=8?2**(method-5):0;
 const tile=new Float64Array(size*size);
 for(let j=0;j<tile.length;j++){
  const rank=method===9?clusterRanks[j]:bayerRank(j%size,Math.floor(j/size),size);
  tile[j]=rank*(255/tile.length)+(threshold-127.5)/2
 }
 const taps=[];
 if(kernel)for(let row=1;row<kernel.length;row++){
  kernel[row].forEach((weight,col)=>{
   if(weight)taps.push({dx:col-2,offset:(row-1)*w+col-2,weight})
  })
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=y*w+x,i=4*k,value=gray[k];
  let cutoff=threshold;
  if(size)cutoff=tile[(y%size)*size+x%size];
  if(method===10)cutoff=(threshold+255*Math.random())*.5;
  const keep=value>=cutoff;
  if(kernel){
   const residual=(value-(keep?255:0))*factor/kernel[0];
   for(let j=0;j<taps.length;j++){
    const {dx,offset,weight}=taps[j];
    if(x+dx>=0&&x+dx<w&&k+offset<gray.length)gray[k+offset]+=residual*weight
   }
  }
  // Diffusion only visits future cells, so the finished row can hold the binary mask.
  gray[k]=data[i+3]?(keep!==Boolean(invert)?2:1):0;
  if(method!==11&&!keep)data[i]=data[i+1]=data[i+2]=0;
  else{
   if(bw)data[i]=data[i+1]=data[i+2]=method===11?value:255;
   if(palette)palette(data,i)
  }
 }
 if(method!==11)frameMask={cells:gray,w,h};
 if(invert)for(let i=0;i<data.length;i+=4){
  data[i]=255-data[i];data[i+1]=255-data[i+1];data[i+2]=255-data[i+2]
 }
}
function bitmap(l,w,h){
 const a=Math.min(w,l.width),b=Math.max(1,Math.round(h*a/w));
 if(tmp.width!==a||tmp.height!==b){tmp.width=a;tmp.height=b}
 else{t.filter='none';t.clearRect(0,0,a,b)}
 t.imageSmoothingQuality='high';t.drawImage(view,0,0,a,b);
 const frame=t.getImageData(0,0,a,b),d=frame.data,m=l.method;
 const palette=paletteMapper(l,d);
 const kernel=diffusion[m];
 if(l.colorDither){
  if(palette)colorCells(d,a,b,l,palette,kernel)
 }else maskCells(d,a,b,l,palette,kernel);
 t.putImageData(frame,0,0);ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,w,h);ctx.drawImage(tmp,0,0,w,h)
}
function gradient(colors,positions=colors.map((_,i)=>i/(colors.length-1))){
 let stops=colors.map(c=>[1,3,5].map(j=>parseInt(c.slice(j,j+2),16))),lut=new Uint8ClampedArray(768);
 for(let n=0;n<256;n++){let j=0;
 while(j<stops.length-2&&positions[j+1]<=n/255)j++;
 const span=positions[j+1]-positions[j];
 const p=j+(span?Math.min(1,Math.max(0,(n/255-positions[j])/span)):Number(n/255>=positions[j]));
 for(let k=0;k<3;k++)lut[n*3+k]=stops[j][k]+(p-j)*(stops[j+1][k]-stops[j][k])}
 return lut
}
function processLayer(l,w,h,seconds){
 if(!l.on)return;
 if(l.type==='grid')return bitmap(l,w,h);
 if(gpuPass(l,w,h,seconds))return;
 const frame=ctx.getImageData(0,0,w,h),d=frame.data;
 let lut=l.type==='map'?gradient(l.colors,l.positions):null,step=255/(l.levels-1);
 for(let i=0;i<d.length;i+=4){
 let v=(54*d[i]+183*d[i+1]+19*d[i+2]+128)>>8;
 for(let j=0;j<3;j++){
 let n=d[i+j];
 d[i+j]=lut?lut[3*v+j]:Math.round(n/step)*step
 }}
 ctx.putImageData(frame,0,0)
}
let media=null,video=false,playing=true,pos=0,duration=12,last=performance.now(),exportJob=null,url,request=0;
function demo(w,h){
 ctx.fillStyle='#080808';ctx.fillRect(0,0,w,h);
 for(let j=0;j<85;j++){
 ctx.beginPath();let phase=2*Math.PI*pos/12;
 for(let x=0;x<=w+4;x+=4){
 let u=x/w-.5,v=j/85;
 let ridge=Math.exp(-9*u*u)*(.32+.1*Math.sin(13*u+phase+4*v)+.06*Math.cos(23*u-2*phase+5*v)+.03*Math.sin(43*u+7*v+phase));
 ctx.lineTo(x,h*(.48+.85*v-ridge))
 }
 ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();
 let n=18+210*(1-j/85)**2;ctx.fillStyle='rgb('+n+','+n+','+n+')';ctx.fill();
 ctx.strokeStyle='#fafafa';ctx.lineWidth=w/620;ctx.stroke()
 }
}
function resize(){
 clearHistory();
 let a=video?media.videoWidth:media?.naturalWidth||1280,b=video?media.videoHeight:media?.naturalHeight||720;
 const photo=media&&!video;
 const width=$('width'),height=$('height');
 width.max=photo?Math.max(8192,a):8192;height.max=photo?Math.max(8192,b):8192;
 width.value=a;height.value=b;
 let accepted=[a,b];
 function apply(key){
  if(key&&$('link').checked){
   if(key==='height')width.value=Math.max(1,Math.round(height.value*a/b));
   else height.value=Math.max(1,Math.round(width.value*b/a))
  }
  let w=+width.value,h=+height.value;
  const limit=photo?Math.max(33554432,a*b):33554432;
  if(!w||!h||!width.checkValidity()||!height.checkValidity()||w*h>limit){
   if(key){[width.value,height.value]=accepted;message(tr('Недопустимый размер'));return}
   const fit=Math.min(8192/a,8192/b,Math.sqrt(limit/(a*b)));
   w=width.value=Math.max(1,Math.floor(a*fit));h=height.value=Math.max(1,Math.floor(b*fit))
  }
  accepted=[w,h];
  const scale=photo?Math.min(1,8192/w,8192/h,Math.sqrt(4194304/(w*h))):1;
  view.width=Math.max(1,Math.floor(w*scale));view.height=Math.max(1,Math.floor(h*scale));
  $('info').textContent=w+' × '+h;
  $('native').dataset.size=a+' × '+b;
  $('native').title=tr('Оригинал ')+$('native').dataset.size;
  if(scale<1)message(tr('Уменьшенный просмотр · PNG ')+w+' × '+h+' · MP4 '+view.width+' × '+view.height);
  else if(!key&&(w!==a||h!==b))message(tr('Размер уменьшен пропорционально'));
  else message(tr('Обработка на устройстве · без звука'));
  invalidate()
 }
 for(const key of ['width','height','link'])$(key).onchange=()=>apply(key);
 $('native').onclick=resize;apply()
}
function draw(decoded){
 frameMask=null;
 let w=view.width,h=view.height;ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=true;
 if(media)ctx.drawImage(decoded||media,0,0,w,h);else demo(w,h);
 if(!original){
 if(Math.floor(base.blur)||!gpuPass(null,w,h,pos))correct(w,h);
 for(let l of layers)processLayer(l,w,h,pos)
 }
 $('seek').value=pos;paintRange($('seek'));
 $('time').textContent=clockText(pos);
 $('duration').textContent=clockText(duration);
 dirty=false
}
function paintRange(input){
 const percent=100*(input.value-input.min)/(input.max-input.min);
 input.style.setProperty('--fill',percent+'%')
}
document.addEventListener('input',e=>{
 if(e.target.type==='range')paintRange(e.target)
});
function clockText(seconds){
 const ticks=Math.round(seconds*100);
 return String(Math.floor(ticks/6000)).padStart(2,'0')+':'+(ticks%6000/100).toFixed(2).padStart(5,'0')
}
let noticeTimer;
function message(s){
 $('msg').textContent=s;$('status').hidden=false;
 clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>$('status').hidden=true,6000)
}
message($('msg').textContent);
function updatePlayLabel(){
 $('play').title=tr('Воспроизведение / пауза (пробел)');
 $('play').setAttribute('aria-label',playing?tr('Пауза'):tr('Воспроизвести'));
}
function run(on){
 playing=on;last=performance.now();$('play').classList.toggle('paused',!on);
 updatePlayLabel();
 if(video){
  const clip=media;
  if(on)clip.play().catch(e=>{
   if(clip!==media||e.name==='AbortError')return;
   run(false);message(tr(e.name==='NotAllowedError'?'Нажмите «Воспроизвести», чтобы запустить видео':'Ошибка воспроизведения'))
  });else clip.pause()
 }
}
let previewTiming=null,showPreviewTimingAt=0;
function renderPreviewTiming(){
 const label=$('previewMs');
 if(!label)return;
 let value=previewTiming===null?'—':previewTiming.toFixed(1);
 if(language.value==='ru')value=value.replace('.',',');
 const caption=value+' '+tr('мс/кадр');
 if(label.textContent!==caption)label.textContent=caption
}
function tick(now){
 if(exportJob){requestAnimationFrame(tick);return}
 if(playing&&duration&&now-last>=32){
 pos=video?media.currentTime:pos+(now-last)/1000;last=now;
 if(!video&&pos>=duration){if(!$('loop').checked){pos=duration;run(false)}else pos%=duration}
 invalidate()
 }
 if(dirty){
  try{
   const start=performance.now();
   draw();
   const sample=performance.now()-start;
   previewTiming=previewTiming===null||!playing?sample:previewTiming*.75+sample*.25;
   if(!playing||now>=showPreviewTimingAt){
    showPreviewTimingAt=now+250;
    renderPreviewTiming()
   }
  }catch(error){
   dirty=false;run(false);console.error(error);
   message(tr('Ошибка отрисовки. Измените настройки или откройте другой файл.'))
  }
 }
 requestAnimationFrame(tick)
}
const stage=$('stage'),previewPointers=new Map();
let previewScale=1,previewX=0,previewY=0;
function transformPreview(){
 $('zoomLabel').textContent=Math.round(previewScale*100)+'%';
 view.style.transform=previewScale===1&&!previewX&&!previewY?'':`translate(${previewX}px,${previewY}px) scale(${previewScale})`
}
function fitPreview(){
 previewScale=1;previewX=previewY=0;transformPreview()
}
function zoomPreview(factor,fromX,fromY,toX=fromX,toY=fromY){
 const next=Math.max(.25,Math.min(16,previewScale*factor));
 const rect=stage.getBoundingClientRect();
 const centerX=rect.left+rect.width/2,centerY=rect.top+rect.height/2;
 const x=fromX??centerX,y=fromY??centerY;
 const ratio=next/previewScale;
 previewX=(previewX+centerX-x)*ratio+(toX??x)-centerX;
 previewY=(previewY+centerY-y)*ratio+(toY??y)-centerY;
 previewScale=next;transformPreview()
}
function previewGesture(){
 const [a,b]=previewPointers.values();
 if(!b)return [a.clientX,a.clientY,1];
 return [(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))]
}
stage.addEventListener('wheel',e=>{
 e.preventDefault();
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1);
 zoomPreview(Math.exp(-delta*.002),e.clientX,e.clientY)
},{passive:false});
stage.onpointerdown=e=>{
 if(e.button!==0||previewPointers.size===2)return;
 stage.setPointerCapture(e.pointerId);
 previewPointers.set(e.pointerId,e)
};
stage.onpointermove=e=>{
 if(!previewPointers.has(e.pointerId))return;
 const [x,y,distance]=previewGesture();
 previewPointers.set(e.pointerId,e);
 const [nextX,nextY,nextDistance]=previewGesture();
 zoomPreview(nextDistance/distance,x,y,nextX,nextY)
};
stage.onlostpointercapture=e=>previewPointers.delete(e.pointerId);
stage.onkeydown=e=>{
 const shift={ArrowLeft:[-32,0],ArrowRight:[32,0],ArrowUp:[0,-32],ArrowDown:[0,32]}[e.key];
 if(!shift)return;
 e.preventDefault();
 previewX+=shift[0];previewY+=shift[1];transformPreview()
};
$('zoomIn').onclick=()=>zoomPreview(1.25);
$('zoomOut').onclick=()=>zoomPreview(1/1.25);
$('fit').onclick=fitPreview;
function openFile(f){
 if(!f||exportJob)return;
 message(tr('Загрузка · ')+f.name);
 clearTimeout(noticeTimer);
 let id=++request,isVid=f.type.startsWith('video/')||/\.(webm|mov|mp4|m4v)$/i.test(f.name);
 let m=document.createElement(isVid?'video':'img'),next=URL.createObjectURL(f);
 const timer=setTimeout(()=>fail(true),30000);
 function cleanup(){
  clearTimeout(timer);
  m.onerror=m.onload=m.onloadedmetadata=m.onloadeddata=m.oncanplay=m.onplaying=m.onseeked=null
 }
 function fail(timeout=false){
  cleanup();
  if(isVid)m.pause();
  URL.revokeObjectURL(next);
  if(id===request)message(tr(timeout?'Файл не открылся за 30 секунд. Попробуйте выбрать его из «Файлов».':isVid?'Не удалось прочитать видео. Попробуйте MP4 с кодеком H.264.':'Не удалось открыть файл. Попробуйте MP4, WebM, JPG или PNG.'))
 }
 function ready(){
 if(isVid&&(m.readyState<2||!m.videoWidth||!m.videoHeight))return;
 if(id!==request||exportJob||isVid&&!Number.isFinite(m.duration))return fail();
 cleanup();
 run(false);if(url)URL.revokeObjectURL(url);url=next;media=m;video=isVid;inputFile=f;
 pos=0;duration=isVid?m.duration:12;$('seek').max=duration;
 newPaletteSource();
 $('name').title=$('name').textContent=f.name;message(tr('Обработка на устройстве · без звука'));
 if(video){m.loop=$('loop').checked;m.onseeked=invalidate;m.onended=()=>{if(media===m&&!exportJob){pos=duration;run(false);invalidate()}}}
 fitPreview();resize();run(isVid)
 }
 m.onerror=()=>fail();
 if(!isVid){m.decoding='async';m.onload=ready;m.src=next;return}
 // Safari may preload only metadata until playback or a seek requests a frame.
 m.preload='auto';m.muted=true;m.playsInline=true;
 m.onloadeddata=m.oncanplay=m.onplaying=m.onseeked=ready;
 m.onloadedmetadata=()=>{
  if(m.paused&&m.readyState<2&&m.duration>0)m.currentTime=Math.min(.001,m.duration/2)
 };
 m.src=next;
 m.play().catch(()=>{ /* A paused first frame still allows manual playback. */ })
}
function download(blob,name){
 if(!blob||!blob.size)return message(tr('Пустой файл. Уменьшите разрешение.'));
 let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='bitframe.'+name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('play').onclick=()=>{if(!playing&&pos>=duration)pos=0;run(!playing)};
updatePlayLabel();
document.addEventListener('keydown',e=>{
 if(e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||exportJob)return;
 if(e.target.isContentEditable||e.target.matches?.('summary,textarea,input:not([type=range]),select,button'))return;
 e.preventDefault();
 if(!e.repeat)$('play').click()
});
$('seek').oninput=e=>{lastPalette=null;clearHistory();pos=+e.target.value;if(video)media.currentTime=pos;invalidate()};
$('loop').onchange=()=>{if(video)media.loop=$('loop').checked};

$('open').onclick=()=>$('file').click();
for(const trigger of document.querySelectorAll('[popovertarget]')){
 const menu=trigger.popoverTargetElement;

 menu.ontoggle=e=>{
  if(e.newState!=='open')return;
  const r=trigger.getBoundingClientRect();
  menu.style.left=Math.max(6,Math.min(r.left,innerWidth-menu.offsetWidth-6))+'px';
  const below=r.bottom+6,above=r.top-menu.offsetHeight-6;
  menu.style.top=(below+menu.offsetHeight<=innerHeight-6?below:Math.max(6,above))+'px'
 }
}
function updateViewLabels(){
 $('compare').textContent=tr(original?'Показать результат':'Показать оригинал');
}
$('file').onchange=e=>{openFile(e.target.files[0]);e.target.value=''};
window.ondragover=e=>e.preventDefault();window.ondrop=e=>{e.preventDefault();openFile(e.dataTransfer.files[0])};
$('compare').onclick=()=>{
 original=!original;updateViewLabels();
 $('compare').classList.toggle('active',original);
 $('compare').setAttribute('aria-pressed',String(original));
 invalidate()
};
$('reset').onclick=()=>{cancelPalette();base=defaults();layers=initial();editor()};
