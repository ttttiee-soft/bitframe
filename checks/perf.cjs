const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn}=require('node:child_process'),http=require('node:http');
const root=path.join(__dirname,'../web');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const scripts=new Set([...html.matchAll(/<script src="([^"]+)"/g)].map(m=>'/'+m[1]));
async function benchmark(long,disk){
 run(false);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const log=async data=>{await fetch('/log',{method:'POST',body:JSON.stringify(data)})};
 const phase=name=>log({phase:name});
 const now=()=>performance.now();
 const stats=a=>{
  a.sort((a,b)=>a-b);
  return [a.length,...[.5,.95,1].map(p=>Math.round(a[Math.ceil(p*a.length)-1]))]
 };
 const setWidth=w=>{$('width').value=w;$('width').onchange()};
 const dir=disk?await navigator.storage.getDirectory():null;
 let handle;
 window.showSaveFilePicker=disk?async()=>handle:null;
 let result;
 download=b=>result=b;
 async function encode(name){
  await phase(name);
  result=null;
  if(disk)handle=await dir.getFileHandle(name+".mp4",{create:true});
  const gaps=[];let last=now();
  const timer=setInterval(()=>{gaps.push(now()-last);last=now()},20);
  const start=now();await $('export').onclick();const elapsed=now()-start;
  await wait(50);clearInterval(timer);
  if(disk&&$('msg').textContent.startsWith('Готово'))result=await handle.getFile();
  if(!result?.size)throw Error($('msg').textContent);
  await log({name,ms:Math.round(elapsed),mb:+(result.size/1e6).toFixed(2),timer:stats(gaps),status:$('msg').textContent});
 }
 await phase('idle');await wait(1500);
 setWidth(3840);duration=disk?120:long?30:5;layers[0].on=false;
 const tile=document.createElement('canvas');tile.width=1024;tile.height=1024;
 const t=tile.getContext('2d');let seed=17;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<18000;i++){
  t.fillStyle='hsl('+Math.floor(rand()*360)+' 65% 50%)';
  t.fillRect(rand()*1024,rand()*1024,3+rand()*40,3+rand()*40)
 }
 demo=(w,h)=>{
  const offset=Math.round(pos*160)%1024;
  for(let y=0;y<h;y+=1024)for(let x=offset-1024;x<w;x+=1024)ctx.drawImage(tile,x,y);
  ctx.fillStyle='white';ctx.fillRect(400+(pos%5)*600,500+350*Math.sin(pos*4),320,320)
 };
 await encode('generate');
 const file=disk?result:new File([result],'motion.mp4',{type:'video/mp4'});
 result=null;layers[0].on=true;openFile(file);
 for(let i=0;!video&&i<200;i++)await wait(50);
 if(!video||media.videoWidth!==3840||media.videoHeight!==2160)throw Error('4K input failed');
 run(false);await log({source:[media.videoWidth,media.videoHeight,duration],browser:navigator.userAgent});
 const grid=layers[0],km=grid.km;
 for(const width of long?[3840]:[1920,3840]){
  setWidth(width);
  for(const [cells,colors] of long?[]:[[156,0],[156,8],[156,32],[MAX_GRID_WIDTH,8],[MAX_GRID_WIDTH,32]]){
   const name='preview-'+width+'-'+cells+'-'+colors;
   await phase(name);
   grid.width=cells;grid.colorDither=km.enabled=!!colors;km.count=colors||8;
   editor();draw();
   const times=[],gaps=[];let last=now();
   const timer=setInterval(()=>{gaps.push(now()-last);last=now()},20);
   const originalDraw=draw;
   draw=(...args)=>{const a=now();originalDraw(...args);times.push(now()-a)};
   const start=now();run(true);await wait(4200);run(false);
   const elapsed=now()-start;draw=originalDraw;await wait(50);clearInterval(timer);
   const slider=document.querySelector('#stack input[type=range]');
   const delay=[];
   for(let j=0;j<12;j++){
    const start=now();
    slider.value=cells-(j%2?0:1);
    slider.dispatchEvent(new Event('input'));
    await new Promise(requestAnimationFrame);
    if(dirty||grid.width!==+slider.value)throw Error('slider');
    delay.push(now()-start)
   }
   await log({name,slider:stats(delay),fps:+(times.length*1000/elapsed).toFixed(1),draw:stats(times),timer:stats(gaps)});
  }

  for(let i=1;i<=(long?1:width===3840?3:1);i++){
   if(i===1){grid.width=156;grid.colorDither=km.enabled=false;km.count=8}
   if(i===3){grid.width=MAX_GRID_WIDTH;grid.colorDither=km.enabled=true;km.count=32}
   editor();draw();
   const name='export-'+width+'-'+(i===3?'dense':i);
   await encode(name);
   await phase('verify-'+name);
   const input=new Mediabunny.Input({source:new Mediabunny.BlobSource(result),formats:Mediabunny.ALL_FORMATS});
   try{
    const track=await input.getPrimaryVideoTrack();
    let count=0;
    for await(const f of new Mediabunny.CanvasSink(track,{poolSize:2}).canvases()){
     if(f.canvas.width!==width||f.canvas.height!==width*9/16||Math.abs(f.timestamp-count/30)>.0001)throw Error('frame '+count);
     count++
    }
    if(count!==(disk?3600:long?900:150))throw Error('count '+count);
    await log({verified:name,count})
   }finally{input.dispose();result=null}
   await phase('rest-'+name);await wait(2500)
   if(disk)await dir.removeEntry(name+'.mp4')
  }
 }
 if(disk){
  media.removeAttribute('src');media.load();URL.revokeObjectURL(url);
  await dir.removeEntry('generate.mp4')
 }
}
const page=html.replace('</html>','<script>('+benchmark+')('+(process.argv.includes('--long')||process.argv.includes('--disk'))+','+process.argv.includes('--disk')+').then(()=>fetch("/pass"),e=>fetch("/fail?"+encodeURIComponent(e.stack)))</script></html>');
let browser,monitor,timer,phase='startup',done=false;
const memory={};
function finish(msg){
 if(done)return;done=true;
 clearTimeout(timer);monitor?.kill();browser.kill();server.close();server.closeAllConnections();
 if(msg==='PASS'&&!memory['export-3840-1'])msg='Memory sampling failed';console.log(JSON.stringify(memory));console.log(msg);process.exitCode=msg==='PASS'?0:1
}
const server=http.createServer((req,res)=>{
 if(req.url==='/')return res.end(page);
 if(scripts.has(req.url))return res.end(fs.readFileSync(path.join(root,req.url)));
 if(req.url==='/log'){
  let data='';req.on('data',d=>data+=d);req.on('end',()=>{
   phase=JSON.parse(data).phase||phase;console.log(data);res.end()
  });return
 }
 if(req.url==='/pass'||req.url.startsWith('/fail?')){
  res.end();finish(req.url==='/pass'?'PASS':decodeURIComponent(req.url));return
 }
 res.writeHead(404);res.end()
}).listen(0,'127.0.0.1',()=>{
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'bf-perf-'));
 browser=spawn(process.argv.slice(2).find(a=>!a.startsWith('--'))||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless','--no-first-run','--disable-webgl','--window-size=1440,900','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port],{stdio:'ignore',windowsHide:true});
 browser.on('error',finish);
 const sample='while($true){$all=Get-CimInstance Win32_Process -Filter "Name=\'chrome.exe\' OR Name=\'msedge.exe\'";$ids=@('+browser.pid+');for($i=0;$i -lt $ids.Count;$i++){foreach($p in $all){if($p.ParentProcessId -eq $ids[$i]){$ids+=$p.ProcessId}}};$sum=0;foreach($p in $all){if($p.ProcessId -in $ids){$sum+=$p.PrivatePageCount}};[math]::Round($sum/1MB);Start-Sleep -Milliseconds 400}';
 monitor=spawn('powershell.exe',['-NoProfile','-Command',sample],{windowsHide:true});
 monitor.stderr.pipe(process.stderr);
 require('node:readline').createInterface({input:monitor.stdout}).on('line',line=>{
  if(!(+line))return;
  const sample=memory[phase]??={peak:0,n:0};
  sample.last=+line;sample.peak=Math.max(sample.peak,+line);sample.n++;
  if(os.freemem()<768*1024**2)finish('low memory')
 });
 timer=setTimeout(()=>finish('timeout'),600000)
});
