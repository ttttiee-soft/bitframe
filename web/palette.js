'use strict';
// Cluster assignments stay fixed when the user replaces a swatch.
function paletteMapper(grid,pixels){
 const km=grid.km;
 if(!km?.enabled||grid.bw)return null;
 const adaptive=video&&km.adaptive;
 const centers=adaptive?framePalette(pixels,km.count):km.centers;
 if(adaptive&&km.profile)centers.sort((a,b)=>a[0]+2*a[1]+a[2]-b[0]-2*b[1]-b[2]);
 if(!centers)return null;
 const shades=adaptive?adaptiveColors(km,centers):km.colors;
 const colors=shades.map(c=>parseInt(c.slice(1),16));
 if(adaptive&&!exportJob)showFrameColors(km,centers,shades);
 if(grid.colorDither)return {centers,colors};
 return (data,i)=>{
  const j=nearest(centers,data[i],data[i+1],data[i+2]),rgb=colors[j];
  data[i]=rgb>>16;data[i+1]=(rgb>>8)&255;data[i+2]=rgb&255
 }
}
function nearest(centers,r,g,b){
 let best=Infinity,index=0;
 for(let j=0;j<centers.length;j++){
  const c=centers[j],d=(r-c[0])**2+(g-c[1])**2+(b-c[2])**2;
  if(d<best){best=d;index=j}
 }
 return index
}
function asHex(c){return '#'+c.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('')}
let paletteTask=null,samples=null;
function cancelPalette(){
 paletteTask?.abort();paletteTask=null;
 for(const id of ['export','still','svg'])$(id).disabled=false
}
function newPaletteSource(){
 cancelPalette();samples=null;
 const km=layers[0].km;
 if(km){delete km.centers;delete km.colors;delete km.saved;delete km.edits;delete km.rules}
 paletteUI()
}
// Match replacements by the original RGB center, never by the replacement hue.
function applyEdits(km){
 const available=km.centers.map((_,i)=>i),matches=[];
 km.colors=km.centers.map(asHex);
 if(km.profile){km.colors=profileColors(km,km.centers);return matches}
 for(const edit of km.edits){
  if(!available.length)break;
  const slot=nearest(available.map(i=>km.centers[i]),...edit.from);
  const j=available.splice(slot,1)[0];
  matches[j]=edit;km.colors[j]=edit.to
 }
 return matches
}
function paletteUI(){
 lastPalette=null;
 const grid=layers[0],km=grid.km??={enabled:false,count:8,adaptive:true};
 const mode=$('colorMode'),count=$('count'),status=$('kmStatus'),swatches=$('swatches');
 if(!km.edits)km.edits=(km.centers||[]).flatMap((from,i)=>km.colors[i]===asHex(from)?[]:[{from,to:km.colors[i]}]);
 mode.disabled=!!grid.colorDither;
 $('maskNote').hidden=!!grid.colorDither;
 mode.selectedIndex=km.enabled?1:0;
 $('kmPanel').hidden=!km.enabled;
 mode.onchange=()=>{
  km.enabled=!!mode.selectedIndex;
  if(!km.enabled)cancelPalette();
  else if(grid.bw){grid.bw=false;editor();return}
  paletteUI();invalidate()
 };
 count.value=km.count;paintRange(count);$('countLabel').value=km.count;
 count.oninput=()=>$('countLabel').value=count.value;
 count.onchange=()=>{
  if(+count.value===km.count)return;
  cancelPalette();
  const saved=km.saved??={};
  if(km.centers)saved[km.count]={centers:km.centers,colors:km.colors};
  km.profile=null;km.count=+count.value;
  km.colors=saved[km.count]?.colors;km.centers=saved[km.count]?.centers;
  paletteUI();invalidate()
 };
 $('analyze').onclick=()=>{samples=null;computePalette(km)};
 $('restoreColors').onclick=()=>{
  km.profile=null;
  if(video&&km.adaptive)km.rules=[];
  else km.edits=[];
  paletteUI();invalidate()
 };
 const scope=$('scope');
 scope.hidden=!video;scope.value=km.adaptive?'frame':'video';
 scope.onchange=()=>{cancelPalette();km.adaptive=scope.value==='frame';paletteUI();invalidate()};
 const adaptive=video&&km.adaptive;
 $('analyze').hidden=adaptive;
 $('restoreColors').disabled=false;
 $('rules').replaceChildren();
 profileUI(km,adaptive);
 if(!km.enabled)return;
 if(adaptive){
  swatches.replaceChildren();
  ruleUI(km);
  status.textContent=grid.bw?tr('Отключите Ч/Б, чтобы увидеть цвета.'):km.profile?tr('Профиль по яркости кадра'):tr('Заменённые оттенки применяются ко всему ролику.');
  return
 }
 if(!km.centers&&!paletteTask){computePalette(km);return}
 swatches.replaceChildren();
 $('restoreColors').disabled=!km.centers||!!paletteTask;
 $('analyze').disabled=!!paletteTask;
 if(paletteTask)return;
 status.textContent=grid.bw?tr('Отключите Ч/Б, чтобы увидеть цвета.'):(video?tr('Единая палитра видео'):tr('Палитра кадра'))+(km.colors.length<km.count?tr(' · найдено цветов: ')+km.colors.length:'');
 const matches=applyEdits(km);
 if(km.profile)status.textContent=tr('Профиль по яркости');
 else if(!grid.bw)status.textContent+=tr(' · замены переносятся по близости исходных оттенков');
 km.colors.forEach((hex,j)=>{
  const chip=element(swatches,'button'),c=element(swatches,'input');chip.picker=c;
  chip.className='km-chip';chip.setAttribute('aria-label',tr('Цвет ')+(j+1));
  c.type='color';c.hidden=true;c.value=hex;c.onclick=e=>e.stopPropagation();
  enableSwap(chip,c);
  c.setAttribute('aria-label',tr('Цвет ')+(j+1));
  const mark=()=>{
   chip.style.background=c.value;chip.title=c.value;
   chip.style.outline=matches[j]?'1px solid #d2fc67':''
  };
  mark();
  c.oninput=()=>{
   if(km.profile){
    km.profile.colors[profileIndex(km,j,km.centers.length)]=km.colors[j]=c.value;
    mark();invalidate();return
   }
   const old=matches[j];
   if(old)km.edits.splice(km.edits.indexOf(old),1);
   km.colors[j]=c.title=c.value;
   if(c.value===asHex(km.centers[j]))matches[j]=null;
   else{
    matches[j]={from:km.centers[j],to:c.value};
    km.edits.unshift(matches[j])
   }
   mark();invalidate()
  }
 })
}
async function collectSamples(signal){
 const sample=document.createElement('canvas'),s=sample.getContext('2d',{willReadFrequently:true});
 const sourceVideo=video?document.createElement('video'):null;
 const n=video?Math.min(32,Math.max(2,Math.ceil(duration*3))):1;
 const size=video?40:128;
 sample.width=sample.height=size;
 const pixels=new Uint8ClampedArray(n*size*size*4);
 function wait(event){
  return new Promise((ok,no)=>{
   const timer=setTimeout(()=>finish(false),15000);
   function finish(success){
    clearTimeout(timer);sourceVideo.onerror=sourceVideo['on'+event]=null;
    signal.removeEventListener('abort',fail);success?ok():no(Error(tr('Не удалось прочитать видео')))
   }
   const fail=()=>finish(false);
   signal.addEventListener('abort',fail);
   sourceVideo.onerror=fail;sourceVideo['on'+event]=()=>finish(true)
  })
 }
 try{
  if(video){
   const ready=wait('loadedmetadata');sourceVideo.muted=true;sourceVideo.playsInline=true;sourceVideo.preload='auto';sourceVideo.src=url;await ready
  }
  for(let i=0;i<n;i++){
   signal.throwIfAborted();
   if(sourceVideo){
    $('kmStatus').textContent=tr('Анализ ролика · ')+(i+1)+' / '+n;
    const ready=wait('seeked');sourceVideo.currentTime=duration*(i+.5)/n;await ready
   }else if(!media){demo(view.width,view.height);invalidate()}
   s.drawImage(sourceVideo||media||view,0,0,size,size);
   pixels.set(s.getImageData(0,0,size,size).data,i*size*size*4)
  }
  return pixels
 }finally{if(sourceVideo){sourceVideo.removeAttribute('src');sourceVideo.load()}}
}
async function cluster(pixels,count,signal){
 // Deterministic farthest-point seeding followed by Lloyd iterations.
 const centers=[],distances=new Float64Array(pixels.length/4).fill(Infinity);
 let seed=0;
 for(let k=0;k<count;k++){
  const c=Array.from(pixels.subarray(seed,seed+3));centers.push(c);
  let max=0;
  for(let i=0;i<pixels.length;i+=4){
   const d=(pixels[i]-c[0])**2+(pixels[i+1]-c[1])**2+(pixels[i+2]-c[2])**2;
   distances[i/4]=Math.min(distances[i/4],d);
   if(distances[i/4]>max){max=distances[i/4];seed=i}
  }
  if(!max)break
 }
 for(let iteration=0;iteration<20;iteration++){
  await new Promise(resolve=>setTimeout(resolve,0));signal.throwIfAborted();
  const sums=centers.map(()=>[0,0,0,0]);
  for(let i=0;i<pixels.length;i+=4){
   const sum=sums[nearest(centers,pixels[i],pixels[i+1],pixels[i+2])];
   for(let j=0;j<3;j++)sum[j]+=pixels[i+j];
   sum[3]++
  }
  let delta=0;
  sums.forEach((sum,k)=>{
   if(sum[3])for(let j=0;j<3;j++){
    const v=sum[j]/sum[3];delta=Math.max(delta,Math.abs(centers[k][j]-v));centers[k][j]=v
   }
  });
  if(delta<.25)break
 }
 return centers.sort((a,b)=>a[0]+2*a[1]+a[2]-b[0]-2*b[1]-b[2])
}
async function computePalette(km){
 const task=paletteTask=new AbortController(),signal=task.signal;
 paletteUI();
 for(const id of ['export','still','svg'])$(id).disabled=true;
 try{
  const data=samples||await collectSamples(signal);signal.throwIfAborted();samples=data;
  $('kmStatus').textContent=tr('Подбираю цвета…');
  const centers=await cluster(data,km.count,signal);signal.throwIfAborted();
  km.centers=centers;km.colors=centers.map(asHex)
 }catch(e){
  if(!signal.aborted){km.enabled=false;layers[0].colorDither=false;editor();message('K-Means · '+e.message)}
 }finally{
  if(task===paletteTask){cancelPalette();paletteUI();invalidate()}
 }
}

// Sample the actual grid after correction. Use the same sample locations in every frame.
let lastPalette=null;
function framePalette(data,count){
 const size=Math.min(3072,data.length/4),stride=data.length/(4*size);
 const points=new Float32Array(size*4);
 for(let i=0;i<size;i++){
  const j=4*Math.floor((i+.5)*stride),r=data[j],g=data[j+1],b=data[j+2];
  points[4*i]=r;points[4*i+1]=g;points[4*i+2]=b;
  points[4*i+3]=1+(Math.max(r,g,b)-Math.min(r,g,b))/85
 }
 const centers=[],dist=new Float64Array(size).fill(Infinity);
 let seed=0;
 for(let k=0;k<count;k++){
  const c=[points[seed],points[seed+1],points[seed+2]];
  centers.push(c);
  let max=0;
  for(let i=0;i<size;i++){
   const j=i*4;
   dist[i]=Math.min(dist[i],(points[j]-c[0])**2+(points[j+1]-c[1])**2+(points[j+2]-c[2])**2);
   const score=dist[i]*points[j+3];
   if(score>max){max=score;seed=j}
  }
  if(max<1)break
 }
 for(let step=0;step<6;step++){
  const sums=centers.map(()=>[0,0,0,0]);
  for(let j=0;j<points.length;j+=4){
   const sum=sums[nearest(centers,points[j],points[j+1],points[j+2])],w=points[j+3];
   for(let k=0;k<3;k++)sum[k]+=points[j+k]*w;
   sum[3]+=w
  }
  let change=0;
  sums.forEach((s,i)=>{
   if(s[3])for(let k=0;k<3;k++){
    const v=s[k]/s[3];change=Math.max(change,Math.abs(centers[i][k]-v));centers[i][k]=v
   }
  });
  if(change<.5)break
 }
 // Only smooth nearby colors. Never carry a missing hue across a cut.
 const old=lastPalette;
 const prev=old&&pos===old.time?old.prev:old&&pos>old.time&&pos-old.time<.25?old.centers:null;
 if(prev){
  const pool=prev.slice();
  for(const c of centers){
   if(!pool.length)break;
   const index=nearest(pool,...c),match=pool[index];
   const delta=Math.hypot(...c.map((v,k)=>v-match[k]));
   if(delta<36){
    const weight=.65*(1-delta/36);
    for(let k=0;k<3;k++)c[k]+=(match[k]-c[k])*weight;
    pool.splice(index,1)
   }
  }
 }
 lastPalette={centers,time:pos,prev};
 return centers
}
const builtins=[
 {name:'Термография',colors:['#140b33','#482184','#b42170','#ff5632','#ffb632','#fff5ce']},
 {name:'Газета',colors:['#141519','#545353','#aaa798','#f4f0e2']},
 {name:'Аркада',colors:['#17132f','#393c83','#16899b','#52dda3','#ffe782','#fff7ef']},
 {name:'Ризография',colors:['#201b49','#3455bd','#fa485c','#fff0cb']},
 {name:'Янтарь',colors:['#150f08','#713615','#df6819','#ffc044','#fff2ab']}
];
function profileIndex(km,i,n){
 return Math.round(i*(km.profile.colors.length-1)/Math.max(1,n-1))
}
function profileColors(km,centers){
 return centers.map((_,i)=>km.profile.colors[profileIndex(km,i,centers.length)])
}
function readLibrary(){
 const entries=JSON.parse(localStorage.getItem('bitframePalettes')??'[]');
 checkFile(Array.isArray(entries));
 const names=new Set(builtins.map(p=>p.name));
 for(const p of entries){
  validatePalette(p);
  checkFile(!names.has(p.name));
  names.add(p.name)
 }
 return entries
}
async function updateLibrary(change){
 function write(){
  const entries=change(readLibrary());
  if(!entries)return false;
  localStorage.bitframePalettes=JSON.stringify(entries);
  return true
 }
 try{return navigator.locks?await navigator.locks.request('bitframePalettes',write):write()}
 catch{message(tr('Не удалось изменить библиотеку. Проверьте данные и доступ к хранилищу.'));return false}
}
function showLibrary(open){
 $('library').hidden=!open;
 $('palettes').ariaExpanded=String(open)
}
function profileUI(km,adaptive){
 const trigger=$('palettes'),menu=$('profileList');
 trigger.onclick=()=>showLibrary($('library').hidden);
 let saved=[];
 $('libraryError').hidden=true;
 try{saved=readLibrary()}catch{$('libraryError').hidden=false}
 $('savePalette').disabled=!km.enabled||!$('libraryError').hidden;
 $('paletteOut').disabled=$('profileName').disabled=!km.enabled;
 menu.replaceChildren();
 function choose(selected){
  cancelPalette();
  if(selected&&km.count!==selected.colors.length){
   km.count=selected.colors.length;delete km.centers;delete km.colors;delete km.saved
  }
  km.profile=selected?structuredClone(selected):null;
  if(!km.enabled){
   $('colorMode').selectedIndex=1;
   $('colorMode').onchange()
  }else{paletteUI();invalidate()}
 }
 function option(p,label,canDelete=false){
  const row=element(menu,'div'),button=element(row,'button',label);
  if(p){
   const strip=element(button,'i');button.prepend(strip);
   for(const color of p.colors)element(strip,'span').style.backgroundColor=color;
   button.title=label
  }
  if(km.enabled&&km.profile?.name===p?.name){
   button.setAttribute('aria-current','true')
  }
  button.onclick=()=>{
   showLibrary(false);trigger.focus();
   choose(p)
  };
  if(!canDelete)return;
  const remove=element(row,'button','×');
  remove.title=tr('Удалить палитру «')+p.name+tr('» из браузера');
  remove.setAttribute('aria-label',remove.title);
  remove.onclick=async()=>{
   if(!confirm(remove.title+'?'))return;
   const deleted=await updateLibrary(current=>{
    const latest=current.find(item=>item.name===p.name);
    if(!latest||JSON.stringify(latest.colors)!==JSON.stringify(p.colors)){
     message(tr('Палитра изменилась в другой вкладке. Проверьте список.'));
     return
    }
    return current.filter(item=>item.name!==p.name)
   });
   if(km!==layers[0].km)return;
   if(!deleted||!row.isConnected){profileUI(km,adaptive);return}
   const index=Array.prototype.indexOf.call(menu.children,row);
   const scroll=menu.scrollTop;
   if(km.profile?.name===p.name)choose(null);
   else row.remove();
   menu.scrollTop=scroll;
   (menu.children[index]||menu.lastElementChild).firstElementChild.focus({preventScroll:true});
   message(tr('Удалена палитра «')+p.name+'»')
  }
 }
 option(null,tr('Авто · K-Means'));
 for(const p of builtins)option(p,tr(p.name));
 for(const p of saved)option(p,tr('Мои · ')+p.name,true);
 if(km.profile&&![...builtins,...saved].some(p=>p.name===km.profile.name))
  option(km.profile,tr('Мои · ')+km.profile.name);
 $('savePalette').onclick=async()=>{
  const name=$('profileName').value.trim();
  if(!name)return $('profileName').focus();
  if(builtins.some(p=>p.name===name))return message(tr('Выберите другое имя для своей палитры'));
  const entry=currentPalette(name);
  if(!entry)return;
  const written=await updateLibrary(current=>{
   if(current.some(p=>p.name===name)&&!confirm(tr('Заменить палитру «')+name+'»?'))return;
   return [...current.filter(p=>p.name!==name),entry]
  });
  if(!written||km!==layers[0].km)return;
  $('profileName').value='';profileUI(km,adaptive);message(tr('Сохранена палитра «')+name+'»')
 }
}
function hueInfo(c){
 const [r,g,b]=c;
 const spread=Math.max(...c)-Math.min(...c);
 return {angle:Math.atan2(Math.sqrt(3)*(g-b),2*r-g-b),spread}
}
function colorRule(km,c){
 const hue=hueInfo(c);
 let best=1,match;
 for(const rule of km.rules||[]){
  const ref=hueInfo(rule.from);
  let distance;
  if(ref.spread<32||hue.spread<32){
   distance=Math.hypot(...c.map((v,i)=>v-rule.from[i]))/48
  }else{
   const diff=hue.angle-ref.angle;
   distance=Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))/.37
  }
  if(distance<best){best=distance;match=rule}
 }
 return match
}
function adaptiveColors(km,centers){
 if(km.profile)return profileColors(km,centers);
 return centers.map(c=>colorRule(km,c)?.to||asHex(c))
}
function ruleUI(km){
 const box=$('rules');box.replaceChildren();
 if(km.profile)return;
 for(const rule of km.rules||[]){
  const r=row(box);
  for(const hex of [asHex(rule.from),rule.to]){
   if(r.childNodes.length)r.append(' → ');
   const dot=element(r,'span');dot.title=hex;
   dot.style.cssText='width:25px;height:20px;border:1px solid #888;border-radius:4px;background:'+hex
  }
  const remove=element(r,'button',tr('Убрать'));
  remove.onclick=()=>{km.rules.splice(km.rules.indexOf(rule),1);ruleUI(km);invalidate()}
 }
}
function showFrameColors(km,centers,colors){
 const box=$('swatches');
 if(box.children.length!==2*centers.length)box.replaceChildren();
 centers.forEach((center,i)=>{
  let chip=box.children[i*2];
  if(!chip){
   chip=element(box,'button');chip.className='km-chip';
   const picker=chip.picker=element(box,'input');
   picker.hidden=true;picker.type='color';
   chip.setAttribute('aria-label',tr('Цвет ')+(i+1));
   chip.addEventListener('pointerdown',()=>run(false));
   chip.addEventListener('click',()=>run(false));
   enableSwap(chip,picker);
   picker.oninput=()=>{
    if(km.profile)km.profile.colors[profileIndex(km,i,centers.length)]=picker.value;
    else{
     km.rules??=[];
     const existing=colorRule(km,chip.source);
     if(existing)km.rules.splice(km.rules.indexOf(existing),1);
     if(picker.value!==asHex(chip.source))km.rules.unshift({from:chip.source.slice(),to:picker.value});
     ruleUI(km)
    }
    invalidate()
   }
  }
  chip.source=center;
  chip.style.background=chip.title=colors[i];
  if(chip.picker.value!==colors[i])chip.picker.value=colors[i];
  chip.style.outline=!km.profile&&colorRule(km,center)?'1px solid #d2fc67':''
 })
}

function enableSwap(chip,picker){
 let start,ghost,target,moved=false;
 function clean(){
  ghost?.remove();target?.classList.remove('swap-target');
  ghost=target=start=null
 }
 chip.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  moved=false;start=[e.clientX,e.clientY];chip.setPointerCapture(e.pointerId)
 };
 chip.onpointermove=e=>{
  if(!start||!chip.hasPointerCapture(e.pointerId))return;
  if(!ghost){
   if(Math.hypot(e.clientX-start[0],e.clientY-start[1])<5)return;
   moved=true;ghost=element(document.body,'div');ghost.className='km-ghost';
   ghost.style.background=picker.value
  }
  ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
  target?.classList.remove('swap-target');
  target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.km-chip');
  if(target===chip)target=null;
  target?.classList.add('swap-target')
 };
 chip.onpointerup=e=>{
  if(!start)return;
  chip.onpointermove(e);
  if(target){
   const other=target.picker;
   [picker.value,other.value]=[other.value,picker.value];
   picker.oninput();other.oninput()
  }
  clean()
 };
 chip.onlostpointercapture=chip.onpointercancel=clean;
 chip.onclick=e=>{if(!moved||!e.detail)openSwatchPicker(chip,picker);moved=false}
}

// A display:none input has no anchor for Chromium's native color popup.
function openSwatchPicker(anchor,input){
 const rect=anchor.getBoundingClientRect();
 input.hidden=false;
 input.tabIndex=-1;
 input.setAttribute('aria-hidden','true');
 Object.assign(input.style,{
  position:'fixed',opacity:'0',pointerEvents:'none',margin:'0',
  left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'
 });
 input.getBoundingClientRect();
 if(input.showPicker)input.showPicker();else input.click()
}

function currentPalette(name){
 const km=layers[0].km;
 const chips=Array.from($('swatches').querySelectorAll('.km-chip'));
 if(!km.profile&&video&&km.adaptive){
  const light=chip=>chip.source[0]+2*chip.source[1]+chip.source[2];
  chips.sort((a,b)=>light(a)-light(b))
 }
 const colors=km.profile?.colors||chips.map(chip=>chip.picker.value);
 if(colors.length<2||paletteTask){
  message(tr('Дождитесь палитры с двумя или более цветами'));
  return null
 }
 return {name,colors:[...colors]}
}
