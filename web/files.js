'use strict';

async function writeSettings(kind,name,data){
 const filename=name.replace(/[^\p{L}\p{N}_. -]/gu,'_')+'.'+kind+'.json';
 const blob=new Blob([JSON.stringify({format:'bitframe',version:1,kind,data},null,2)],{type:'application/json'});
 let stream;
 try{
  if(!window.showSaveFilePicker){
   const link=document.createElement('a');
   link.href=URL.createObjectURL(blob);
   link.download=filename;
   link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),60000);
   return
  }
  const handle=await window.showSaveFilePicker({
   suggestedName:filename,types:[{description:'Bitframe JSON',accept:{'application/json':['.json']}}]
  });
  stream=await handle.createWritable();
  await stream.write(blob);
  await stream.close();
  message(tr('Сохранено · ')+handle.name)
 }catch(error){
  if(stream)await stream.abort().catch(()=>{});
  if(error.name!=='AbortError')message(tr('Не удалось сохранить файл · ')+error.message)
 }
}

$('paletteOut').onclick=()=>{
 const name=$('profileName').value.trim()||layers[0].km.profile?.name||'Bitframe';
 const palette=currentPalette(name);
 if(palette)return writeSettings('palette',name,palette)
};
$('presetOut').onclick=()=>{
 if(paletteTask)return message(tr('Дождитесь расчёта палитры'));
 const snapshot=structuredClone(layers);
 delete snapshot[0].km.saved;
 return writeSettings('preset','Bitframe',{layers:snapshot,base})
};

function checkFile(ok){
 if(!ok)throw Error(tr('Проверьте формат файла Bitframe'))
}
function inRange(v,min,max){return Number.isFinite(v)&&v>=min&&v<=max}
function integer(v,min,max){return Number.isInteger(v)&&inRange(v,min,max)}
function hex(v){return typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)}
function rgb(v){return Array.isArray(v)&&v.length===3&&v.every(n=>inRange(n,0,255))}
function colorsValid(colors,min,max){
 return Array.isArray(colors)&&integer(colors.length,min,max)&&colors.every(hex)
}
function validatePalette(p){
 checkFile(typeof p?.name==='string'&&p.name.trim()&&p.name.length<=48&&colorsValid(p.colors,2,32))
}
function validateSettings(data){
 const [grid,map,poster]=data.layers,b=data.base;
 checkFile(Array.isArray(data.layers)&&data.layers.every(l=>typeof l.on==='boolean'));
 checkFile(typeof grid.bw==='boolean');
 checkFile(data.layers.length===3&&grid.type==='grid'&&map.type==='map'&&poster.type==='poster');
 checkFile(integer(grid.method,0,11)&&integer(grid.width,2,1280)&&inRange(grid.factor,0,2));
 checkFile(inRange(grid.threshold,0,255)&&inRange(grid.intensity===undefined?100:grid.intensity,0,100));
 checkFile(inRange(b.blur,0,100)&&inRange(b.contrast,.2,3)&&inRange(b.brightness,.2,2)&&inRange(b.saturation,0,3));
 checkFile(colorsValid(map.colors,2,12)&&integer(poster.levels,2,32));
 if(map.positions!==undefined)checkFile(Array.isArray(map.positions)&&map.positions.length===map.colors.length&&
  map.positions.every((v,i,a)=>inRange(v,0,1)&&(!i||v>=a[i-1])));
 const km=grid.km;
 checkFile(integer(km.count,2,32)&&typeof km.enabled==='boolean');
 for(const flag of [grid.colorDither,grid.invert,km.adaptive,b.independentBrightness]){
  checkFile(flag===undefined||typeof flag==='boolean')
 }
 if(grid.lastColorMethod!==undefined)checkFile(integer(grid.lastColorMethod,2,10));
 if(grid.maskSettings!==undefined){
  const mask=grid.maskSettings;
  checkFile(integer(mask?.method,0,11)&&typeof mask.bw==='boolean'&&typeof mask.enabled==='boolean')
 }
 if(grid.colorDither)checkFile(!grid.bw);
 if(grid.colorDither)checkFile(km.enabled&&integer(grid.method,2,10)&&integer(grid.maskSettings?.method,0,11));
 if(km.profile!=null)validatePalette(km.profile);
 if(km.centers!==undefined||km.colors!==undefined)checkFile(Array.isArray(km.centers)&&km.centers.every(rgb)&&colorsValid(km.colors,1,32)&&km.centers.length===km.colors.length);
 for(const edits of [km.rules,km.edits]){
  if(edits!==undefined)checkFile(Array.isArray(edits)&&edits.every(e=>rgb(e.from)&&hex(e.to)))
 }
 // Retired Stretch presets use the original threshold without elongation.
 delete grid.stretch;
 if(grid.method===1){grid.method=0;grid.factor=1}
 if(grid.maskSettings?.method===1)grid.maskSettings.method=0;
 grid.width=Math.min(grid.width,MAX_GRID_WIDTH);
 delete km.saved
}
function importSettings(file){
 checkFile(file?.format==='bitframe'&&file.version===1);
 const data=file.data;
 if(file.kind==='palette'){
  validatePalette(data);
  cancelPalette();
  const grid=layers[0],km=grid.km;
  grid.bw=false;
  km.enabled=true;
  if(km.count!==data.colors.length){
   km.count=data.colors.length;
   delete km.saved;
   delete km.centers;
   delete km.colors
  }
  km.profile=data;
  $('profileName').value=data.name
 }else{
  checkFile(file.kind==='preset');
  validateSettings(data);
  cancelPalette();
  layers=data.layers;
  base=data.base;
  $('profileName').value=''
 }
 editor();
 message(file.kind==='palette'?tr('Палитра загружена · ')+data.name:tr('Пресет загружен'))
}
const jsonInput=$('jsonFile');
for(const kind of ['palette','preset']){
 $(kind+'In').onclick=()=>{
  jsonInput.dataset.kind=kind;
  jsonInput.click()
 }
}
jsonInput.onchange=async()=>{
 const file=jsonInput.files[0];
 jsonInput.value='';
 if(!file)return;
 try{
  checkFile(file.size<=2*1024*1024);
  const parsed=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
  if(parsed?.kind!==jsonInput.dataset.kind)return message(jsonInput.dataset.kind==='palette'?tr('Выберите файл палитры .palette.json'):tr('Выберите файл настроек .preset.json'));
  if(!exportJob)importSettings(parsed)
 }catch{message(tr('Не удалось загрузить файл. Выберите JSON палитры или пресета Bitframe.'))}
};
