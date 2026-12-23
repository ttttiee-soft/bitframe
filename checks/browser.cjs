const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {spawn}=require('node:child_process');
const root=path.join(__dirname,'../web');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const scripts=new Set([...html.matchAll(/<script src="([^"]+)"/g)].map(m=>'/'+m[1].split('?',1)[0]));

async function checkEditor(){
 const assert=(ok,label)=>{if(!ok)throw Error(label)};
 run(false);
 const play=$('play'),stage=$('stage');
 invalidate();
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 assert(stage.contains($('previewMs'))&&/\d/.test($('previewMs').textContent),'preview timing is populated inside the stage');
 const switchLanguage=lang=>{
  $('language').value=lang;
  $('language').dispatchEvent(new Event('change'));
  draw()
 };
 const settings=layers,dimensions=$('native').dataset.size;
 switchLanguage('ru');
 assert($('compare').textContent==='Показать оригинал'&&$('play').ariaLabel==='Воспроизвести','Russian UI');
 switchLanguage('en');
 assert(layers===settings&&!playing&&$('native').title==='Original '+dimensions,'preserve editor state');
 assert(!/[а-яё]/i.test(document.body.innerText)&&$('play').ariaLabel==='Play','English UI');
 assert(document.querySelector('#stack select').ariaLabel==='Bitmap method','English labels');
 $('compare').click();
 assert(original&&$('compare').textContent==='Show result','original toggle');
 $('compare').click();
 $('info').click();
 assert($('sizes').matches(':popover-open'),'size menu');
 $('width').value=640;$('width').onchange();
 assert($('info').textContent==='640 × 360','linked dimensions');
 $('width').value=641;$('width').onchange();
 $('outputMenu').click();
 assert($('still').textContent.includes('641 × 361')&&$('svg').textContent.includes('641 × 361'),'odd image size');
 assert($('export').textContent.includes('642 × 362')&&!$('export').textContent.includes('Original resolution'),'MP4 padding');
 $('formats').hidePopover();$('native').click();
 $('zoomLabel').click();$('zoomIn').click();
 assert($('zoomLabel').textContent==='125%','zoom readout');
 $('fit').click();$('zoom').hidePopover();
 assert($('zoomLabel').textContent==='100%','fit');
 document.querySelector('#stack input[type=checkbox]').click();
 const saved=structuredClone({layers,base});
 $('reset').click();importSettings({format:'bitframe',version:1,kind:'preset',data:saved});
 assert(!layers[0].on,'disabled bitmap round trip');
 $('reset').click();
 for(const [i,row] of [...document.querySelectorAll('.effect')].entries()){
  const toggle=row.querySelector('input'),fold=row.querySelector('button');
  toggle.click();assert(layers[i+1].on&&fold.ariaExpanded==='true','enable effect');
  fold.click();assert(layers[i+1].on&&fold.ariaExpanded==='false','collapse active effect');
  toggle.click();assert(!layers[i+1].on,'disable effect')
 }
 $('palettes').click();
 assert(!layers[0].km.enabled&&!$('library').hidden,'browse without applying');
 document.querySelector('#profileList button').click();
 $('palette').open=false;
 assert(layers[0].km.enabled&&!$('kmPanel').checkVisibility(),'collapse active palette');
 $('palette').open=true;
 $('reset').click();
 const previewHeight=stage.getBoundingClientRect().height;
 play.click();
 assert(playing&&!play.classList.contains('paused')&&stage.getBoundingClientRect().height===previewHeight,'play shifts preview');
 play.click();
 assert(!playing&&play.classList.contains('paused')&&stage.getBoundingClientRect().height===previewHeight,'pause shifts preview');
 assert(!$('libraryError').hidden&&$('savePalette').disabled,'broken library');
 assert(localStorage.bitframePalettes==='{}','original data preserved');
 const entry=name=>({name,colors:['#ffffff','#000000']});
 const set=names=>localStorage.bitframePalettes=JSON.stringify(names.map(entry));
 set(['A','B']);
 const km=layers[0].km;
 km.enabled=true;km.count=2;km.centers=[[0,0,0],[255,255,255]];
 km.colors=['#000000','#ffffff'];km.profile=entry('A');paletteUI();
 set(['A','B','C']);
 $('profileName').value='D';await $('savePalette').onclick();
 assert(readLibrary().map(p=>p.name).join()==='A,B,C,D','stale save');
 const list=$('profileList'),remove=i=>list.querySelectorAll('button+button')[i].onclick();
 $('palettes').click();
 window.confirm=()=>false;await remove(0);
 assert(readLibrary().length===4,'cancel');
 window.confirm=()=>true;
 const changed=readLibrary();changed[1].colors.reverse();
 localStorage.bitframePalettes=JSON.stringify(changed);
 await remove(1);assert(readLibrary().length===4,'changed entry');
 await remove(1);assert(km.profile.name==='A','keep active');
 await remove(0);await remove(0);
 assert(!$('library').hidden&&!km.profile&&readLibrary()[0].name==='D','bulk delete');
 $('palettes').click();
 $('reset').click();$('width').value=320;$('width').onchange();
 layers[0].method=10;draw();
 const before=view.toDataURL();let png;
 window.showSaveFilePicker=null;download=b=>png=b;
 await $('still').onclick();
 const reader=new FileReader();reader.readAsDataURL(png);
 await new Promise(resolve=>reader.onload=resolve);
 assert(reader.result===before,'paused PNG');
 const bad=structuredClone({layers,base});bad.layers[1].positions=false;
 let rejected=false;
 try{importSettings({format:'bitframe',version:1,kind:'preset',data:bad})}catch{rejected=true}
 assert(rejected&&layers!==bad.layers,'invalid positions');
 const old=structuredClone({layers,base});delete old.base.independentBrightness;
 old.base.brightness=1.5;
 importSettings({format:'bitframe',version:1,kind:'preset',data:old});
 assert(correctionOffset()===-64,'legacy correction');
 document.querySelectorAll('#base input')[2].oninput();
 assert(correctionOffset()===0,'independent brightness');
 $('reset').click();
 const oldStretch=structuredClone({layers,base});
 Object.assign(oldStretch.layers[0],{method:1,factor:.65,stretch:-7});
 importSettings({format:'bitframe',version:1,kind:'preset',data:oldStretch});
 assert(layers[0].method===0&&!('stretch' in layers[0]),'retired stretch preset');
 assert(!document.querySelector('#stack').textContent.includes('Stretch'),'no stretch controls');
 $('reset').click();
 const grid=layers[0];
 const legacy=structuredClone({layers,base});
 legacy.layers[0].width=1280;validateSettings(legacy);
 assert(legacy.layers[0].width===MAX_GRID_WIDTH&&+document.querySelector('#stack input[type=range]').max===MAX_GRID_WIDTH,'grid limit');
 grid.method=2;grid.width=MAX_GRID_WIDTH;grid.colorDither=grid.km.enabled=true;
 grid.km.count=32;
 grid.km.centers=Array.from({length:32},(_,i)=>[i*8,i*8,i*8]);
 grid.km.colors=grid.km.centers.map(asHex);
 $('width').value=1280;$('width').onchange();
 let output;
 download=b=>output=b;
 $('outputMenu').click();
 assert($('formats').matches(':popover-open'),'export menu');
 const job=$('export').onclick();
 while(exportJob&&!$('progress').value)await new Promise(r=>setTimeout(r,10));
 assert(exportJob&&$('progress').value>0,'dense export running');
 assert(!$('formats').matches(':popover-open')&&$('outputMenu').textContent==='Cancel','cancel is visible');
 $('outputMenu').click();await job;
 assert(!exportJob&&!output&&!document.querySelector('main').inert,'cancel dense export');
 $('width').value=320;$('width').onchange();duration=.4;
 await $('export').onclick();
 assert(output?.size>0,'retry MP4');
 $('reset').click();
 const left=$('info').getBoundingClientRect().left;
 assert($('outputMenu').querySelector('svg')?.getBoundingClientRect().width>0,'export arrow');
 const create=document.createElement;
 document.createElement=function(tag,...args){
  const el=create.call(this,tag,...args);
  if(tag==='video')el.addEventListener('loadeddata',e=>e.stopImmediatePropagation());
  return el
 };
 try{openFile(new File([output],'long-name-'.repeat(20)+'.mp4',{type:'video/mp4'}))}
 finally{document.createElement=create}
 while(!video)await new Promise(r=>setTimeout(r,10));
 assert(media.readyState>=2&&media.playsInline&&media.muted,'inline video frame');
 run(false);
 assert($('info').getBoundingClientRect().left===left&&document.body.scrollWidth<=innerWidth,'stable size button');
 $('loop').click();assert(!media.loop,'repeat off');
 $('loop').click();assert(media.loop,'repeat on');
 $('seek').value=.1;$('seek').dispatchEvent(new Event('input',{bubbles:true}));
 assert(Math.abs(media.currentTime-.1)<.01,'seek video');
 output=null;await $('export').onclick();
 assert(output?.size>0,'video round trip');
 $('outputMenu').click();
 assert($('svg').textContent.includes('Original resolution')&&$('still').textContent.includes('Frames to folder'),'sequence labels');
 const root=await navigator.storage.getDirectory();
 window.showDirectoryPicker=async({mode})=>{
  assert(mode==='readwrite','directory permissions');
  return root
 };
 const existing=await root.getFileHandle('bitframe_000002.png',{create:true});
 for(const [id,ext] of [['still','png'],['svg','svg']]){
  output=null;await $(id).onclick();
  assert(!output&&!exportJob,'sequence written directly');
  const prefix=ext==='png'?'bitframe_2_':'bitframe_';
  const names=[];
  for await(const name of root.keys())if(name.startsWith(prefix)&&name.endsWith('.'+ext))names.push(name);
  assert(names.length===12,'sequence frame count '+ext+' '+$('msg').textContent);
  names.sort();
  for(let i=0;i<names.length;i++){
   const name=names[i];
   assert(name===prefix+String(i+1).padStart(6,'0')+'.'+ext,'frame order');
   const frame=await (await root.getFileHandle(name)).getFile();
   if(ext==='png')assert((await createImageBitmap(frame)).width===320,'PNG frame');
   else{
    const doc=new DOMParser().parseFromString(await frame.text(),'image/svg+xml');
    assert(doc.querySelectorAll('path').length===2&&doc.getElementById('black')&&doc.getElementById('white'),'two mask shapes')
   }
  }
 }
 assert((await existing.getFile()).size===0,'keep existing file');
 const w=128,h=64,cells=new Uint8Array(w*h);
 // Exercise all 3×3 patterns, including holes and diagonally touching islands.
 for(let n=0;n<512;n++)for(let i=0;i<9;i++){
  const x=(n%32)*4+i%3,y=Math.floor(n/32)*4+Math.floor(i/3);
  cells[y*w+x]=1+((n>>i)&1)
 }
 const img=new Image();
 img.src=URL.createObjectURL(maskSVG({cells,w,h},w,h));
 await img.decode();URL.revokeObjectURL(img.src);
 const raster=new OffscreenCanvas(w,h).getContext('2d');raster.drawImage(img,0,0);
 const pixels=raster.getImageData(0,0,w,h).data;
 assert(cells.every((v,i)=>pixels[i*4+3]===(v?255:0)&&pixels[i*4]===(v===2?255:0)),'mask geometry');
 const solid=await maskSVG({w:3,h:2,cells:[1,1,1,1,1,1]},3,2).text();
 assert(solid.includes('M0 0H3V2H0Z'),'no internal seams');
 const c=document.createElement('canvas');c.width=4;c.height=2;
 c.getContext('2d').fillRect(0,0,1,2);
 openFile(new File([await new Promise(r=>c.toBlob(r))],'alpha.png',{type:'image/png'}));
 while(video||!media)await new Promise(r=>setTimeout(r,10));
 switchLanguage('ru');
 assert($('outputMenu').textContent==='Экспорт'&&$('name').textContent==='alpha.png','language after export and import');
 switchLanguage('en');
 assert($('outputMenu').textContent==='Export'&&$('name').textContent==='alpha.png','English after import');
 layers[0].width=2;layers[0].method=11;draw();
 const d=ctx.getImageData(0,0,2,1).data;
 assert(d[3]>0&&d[3]<255&&d[3]===d[7],'alpha');
 await $('svg').onclick();
 assert(output.type==='image/svg+xml'&&(await output.text()).includes('fill-opacity'),'SVG transparency');
 const gridLayer=layers[0];
 Object.assign(gridLayer,{method:2,colorDither:true});
 Object.assign(gridLayer.km,{enabled:true,centers:[[0,0,0],[255,255,255]],colors:['#ff2200','#00ff11']});
 draw();await $('svg').onclick();
 assert((await output.text()).includes('#ff2200'),'retain color SVG');
}

const test='<script>('+checkEditor+')().then(()=>fetch("/pass"),e=>fetch("/fail?"+encodeURIComponent(e.stack)))</script>';
const page=html.replace('<script src=',"<script>localStorage.bitframePalettes='{}'</script><script src=").replace('</html>',test+'</html>');
let browser,timer;
function finish(result){
 clearTimeout(timer);console.log(result);process.exitCode=result==='PASS'?0:1;
 browser?.kill();server.close();server.closeAllConnections()
}
const server=http.createServer((req,res)=>{
 if(req.url==='/')return res.end(page);
 const pathname=req.url.split('?',1)[0];
 if(scripts.has(pathname))return res.end(fs.readFileSync(path.join(root,pathname)));
 if(req.url==='/pass'||req.url.startsWith('/fail?')){
  res.end();finish(req.url==='/pass'?'PASS':decodeURIComponent(req.url));return
 }
 res.writeHead(404);res.end()
}).listen(0,'127.0.0.1',()=>{
 const profile=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'bf-check-'));
 browser=spawn(process.argv[2]||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless','--no-first-run','--disable-webgl','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port],{stdio:'ignore',windowsHide:true});
 browser.on('error',finish);
 timer=setTimeout(()=>finish('Browser timeout'),30000)
});
