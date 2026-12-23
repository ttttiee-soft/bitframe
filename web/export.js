'use strict';
async function* frames(signal){
 if(!video){
  for(let i=0;i<Math.ceil(duration*30);i++)yield {timestamp:i/30,duration:1/30};
  return
 }
 const {Input,BlobSource,ALL_FORMATS,CanvasSink}=Mediabunny;
 const input=new Input({source:new BlobSource(inputFile),formats:ALL_FORMATS});
 try{
  const track=await input.getPrimaryVideoTrack();
  if(!track||!await track.canDecode())throw Error(tr('Не удалось декодировать исходное видео'));
  const sink=new CanvasSink(track,{poolSize:1});
  let start;
  for await(const frame of sink.canvases()){
   signal.throwIfAborted();start??=frame.timestamp;
   yield {canvas:frame.canvas,timestamp:frame.timestamp-start,duration:frame.duration}
  }
 }finally{input.dispose?.()}
}
async function encoderConfig(width,height,framerate){
 if(!window.VideoEncoder)throw Error(tr('Нужен браузер с WebCodecs'));
 const bitrate=Math.min(80000000,Math.max(3000000,Math.round(width*height*framerate*.18)));
 const codecs=['avc1.420034','avc1.640034','avc1.42001f'];
 for(const codec of codecs){
  const config={width,height,framerate,bitrate,codec,latencyMode:'quality'};
  config.avc={format:'avc'};
  if((await VideoEncoder.isConfigSupported(config)).supported)return config
 }
 throw Error(tr('Кодек недоступен. Попробуйте меньшее разрешение.'))
}
function outputSize(ext){
 if(ext==='mp4')return [view.width+view.width%2,view.height+view.height%2];
 return [+$('width').value,+$('height').value]
}
function maskMode(){
 const grid=layers[0];
 return grid.on&&!grid.colorDither&&grid.method!==11
}
const formats={png:$('still'),mp4:$('export'),svg:$('svg')};
$('formats').onbeforetoggle=e=>{
 if(e.newState!=='open')return;
 for(const [ext,button] of Object.entries(formats)){
  const size=outputSize(ext).join(' × ');
  button.replaceChildren(ext.toUpperCase());
  element(button,'span',size);
  const note=[];
  if(size===$('native').dataset.size)note.push(tr('Исходное разрешение'));
  if(ext==='svg'&&maskMode())note.push(tr('Чёрно-белая маска'));
  if(video&&ext!=='mp4')note.push(tr('Кадры в папку'));
  if(ext==='mp4')note.push(tr('Без звука'));
  if(note.length)element(button,'small',note.join(' · '))
 }
};
for(const [ext,button] of Object.entries(formats))button.onclick=()=>saveMedia(ext);

function maskSVG({cells,w,h},width,height){
 const stride=w+1,steps=[1,stride,-1,-stride];
 const edges=new Uint8Array(stride*(h+1));
 const parts=[`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" shape-rendering="crispEdges">`];
 for(const value of [1,2]){
  // Each boundary edge points clockwise around its filled cell. Shared sides disappear.
  for(let i=0;i<cells.length;i++){
   if(cells[i]!==value)continue;
   const x=i%w,v=i+Math.floor(i/w);
   if(cells[i-w]!==value)edges[v]|=1;
   if(x===w-1||cells[i+1]!==value)edges[v+1]|=2;
   if(cells[i+w]!==value)edges[v+stride+1]|=4;
   if(!x||cells[i-1]!==value)edges[v+stride]|=8
  }
  const paths=[];
  for(let start=0;start<edges.length;start++)while(edges[start]){
   let v=start,dir=31-Math.clz32(edges[v]);
   let path='M'+v%stride+' '+Math.floor(v/stride);
   do{
    edges[v]&=~(1<<dir);
    v+=steps[dir];
    if(v===start)break;
    // At a diagonal contact turn right, keeping the two islands separate.
    const right=(dir+1)%4;
    if(edges[v]&(1<<dir))continue;
    path+=dir%2?'V'+Math.floor(v/stride):'H'+v%stride;
    dir=edges[v]&(1<<right)?right:(dir+3)%4
   }while(v!==start);
   paths.push(path+'Z')
  }
  if(paths.length){
   const id=value===1?'black':'white';
   parts.push(`<path id="${id}" fill="${id}" fill-rule="evenodd" d="${paths.join('')}"/>`)
  }
 }
 parts.push('</svg>');
 return new Blob(parts,{type:'image/svg+xml'})
}

// Consecutive identical scanlines share one set of vector runs.
function vectorFrame(canvas){
 const {width:w,height:h}=canvas;
 const pixels=new Uint32Array(canvas.getContext('2d').getImageData(0,0,w,h).data.buffer);
 const parts=[`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">`];
 for(let y=0;y<h;){
  const row=pixels.subarray(y*w,(y+1)*w);
  let end=y+1;
  while(end<h&&row.every((p,x)=>p===pixels[end*w+x]))end++;
  let line='';
  for(let x=0;x<w;){
   const pixel=row[x],start=x++;
   while(x<w&&row[x]===pixel)x++;
   const alpha=pixel>>>24;
   if(!alpha)continue;
   const color=((pixel&255)<<16)|(pixel&65280)|((pixel>>>16)&255);
   line+='<path fill="#'+color.toString(16).padStart(6,'0')+'"'+(alpha===255?'':' fill-opacity="'+alpha/255+'"')+
    ' d="M'+start+' '+y+'H'+x+'V'+end+'H'+start+'Z"/>';
  }
  parts.push(new Blob([line]));y=end
 }
 parts.push('</svg>');
 return new Blob(parts,{type:'image/svg+xml'})
}
async function imageFrame(canvas,ext){
 if(ext==='svg')return frameMask?maskSVG(frameMask,canvas.width,canvas.height):vectorFrame(canvas);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
 if(!blob)throw Error(tr('Не удалось создать PNG'));
 return blob
}

async function frameWriter(dir,name){
 try{
  await dir.getFileHandle(name);
  throw Error(tr('Файл уже существует: ')+name)
 }catch(e){if(e.name!=='NotFoundError')throw e}
 const entry=await dir.getFileHandle(name,{create:true});
 return entry.createWritable()
}
async function saveMedia(ext){
 if(exportJob){exportJob.abort();return}
 const movie=ext==='mp4',sequence=video&&!movie;
 const mime={png:'image/png',svg:'image/svg+xml',mp4:'video/mp4'}[ext];
 const [width,height]=outputSize(ext);
 let total=0;
 const old={pos,original,playing,historyFrames};
 const job=exportJob=new AbortController(),signal=job.signal;
 let encoder,file,error,rendered=false;
 run(false);
 document.querySelector('main').inert=true;
 for(const el of document.querySelectorAll('header > :not(#outputMenu)'))el.inert=true;
 $('formats').hidePopover();
 $('outputMenu').removeAttribute('popovertarget');
 $('outputMenu').onclick=()=>job.abort();
 $('outputMenu').firstChild.data=tr('Отменить');
 const bar=$('progress');bar.hidden=false;bar.max=duration;bar.value=0;
 try{
  if(sequence&&!window.showDirectoryPicker)throw Error(tr('Для выбора папки откройте Bitframe в Chrome или Edge на компьютере'));
  const dir=sequence?await window.showDirectoryPicker({mode:'readwrite'}):null;
  const handle=!sequence&&window.showSaveFilePicker?await window.showSaveFilePicker({
   suggestedName:'bitframe.'+ext,
   types:[{description:ext.toUpperCase(),accept:{[mime]:['.'+ext]}}]
  }):null;
  signal.throwIfAborted();
  if(handle)file=await handle.createWritable();
  if(!movie){
   if(sequence){
    let prefix='bitframe_';
    const used=new Set();
    for await(const name of dir.keys()){
     signal.throwIfAborted();
     const match=/^(bitframe_(?:[0-9]+_)?)[0-9]{6,}[.](png|svg)$/i.exec(name);
     if(match&&match[2].toLowerCase()===ext)used.add(match[1].toLowerCase())
    }
    for(let i=2;used.has(prefix);i++)prefix='bitframe_'+i+'_';
    lastPalette=null;clearHistory();original=false;rendered=true;
    for await(const sample of frames(signal)){
     signal.throwIfAborted();
     pos=sample.timestamp;draw(sample.canvas);
     const blob=await imageFrame(view,ext);
     signal.throwIfAborted();
     file=await frameWriter(dir,prefix+String(total+1).padStart(6,'0')+'.'+ext);
     await file.write(blob);
     await file.close();file=null;total++;
     signal.throwIfAborted();
     bar.value=pos+sample.duration;
     message(tr('Экспорт · ')+Math.round(bar.value/duration*100)+tr('% · кадр ')+total)
    }
    if(!total)throw Error(tr('Не все кадры закодированы'));
   }else{
    if(ext==='svg'&&maskMode()&&original){original=false;rendered=true}
    if(dirty||rendered)draw();
    let output=view;
    if(ext==='svg'&&frameMask)output={width,height};
    else if(width!==view.width||height!==view.height){
     output=document.createElement('canvas');
     output.width=width;output.height=height;
     const context=output.getContext('2d');
     if(!context||context.isContextLost())throw Error(tr('Недостаточно памяти. Уменьшите размер.'));
     context.imageSmoothingEnabled=original;
     context.drawImage(original?media:view,0,0,width,height)
    }
    const blob=await imageFrame(output,ext);
    signal.throwIfAborted();
    if(file)await file.write(blob);
    else download(blob,ext)
   }
   signal.throwIfAborted();
   if(file){await file.close();file=null}
   message(tr('Готово · ')+(sequence?total+tr(' кадров · '):'')+width+' × '+height);
   return
  }
  const config=await encoderConfig(width,height,30);
  signal.throwIfAborted();
  const lib=Mp4Muxer;
  // The muxer patches the MP4 header at the end. Replace only the affected chunk.
  const chunks=[],chunkSize=4*1024*1024;
  const target=file?new lib.FileSystemWritableFileStreamTarget(file):new lib.StreamTarget({
   chunked:true,chunkSize,
   onData(data,position){
    const index=Math.floor(position/chunkSize),offset=position%chunkSize;
    const old=chunks[index];
    chunks[index]=old?new Blob([old.slice(0,offset),data,old.slice(offset+data.length)]):new Blob([data])
   }
  });
  const mux=new lib.Muxer({target,video:{codec:'avc',width,height},fastStart:false});
  let written=0;
  encoder=new VideoEncoder({output:(chunk,meta)=>{
   try{mux.addVideoChunk(chunk,meta);written++}catch(e){error=e}
  },error:e=>error=e});
  encoder.configure(config);
  const padded=width!==view.width||height!==view.height;
  const pad=padded?document.createElement('canvas'):null;
  if(pad){pad.width=width;pad.height=height}
  const dense=layers[0].colorDither&&layers[0].width>=320;
  lastPalette=null;clearHistory();original=false;rendered=true;
  for await(const sample of frames(signal)){
   const i=total++;
   signal.throwIfAborted();
   if(error)throw error;
   pos=sample.timestamp;draw(sample.canvas);
   if(padded)pad.getContext('2d').drawImage(view,0,0);
   const frame=new VideoFrame(padded?pad:view,{timestamp:Math.round(pos*1e6),duration:Math.max(1,Math.round(sample.duration*1e6)),alpha:'discard'});
   try{encoder.encode(frame,{keyFrame:i%60===0})}finally{frame.close()}
   bar.value=pos+sample.duration;message(tr('Экспорт · ')+Math.round(bar.value/duration*100)+tr('% · кадр ')+total);
   if(dense||i%4===0||encoder.encodeQueueSize>=3){
    do{
     await new Promise(resolve=>setTimeout(resolve,0));
     signal.throwIfAborted()
    }while(encoder.encodeQueueSize>=3&&!error);
   }
  }
  await encoder.flush();signal.throwIfAborted();
  if(error)throw error;
  if(!total||written!==total)throw Error(tr('Не все кадры закодированы'));
  mux.finalize();
  if(file){await file.close();file=null}
  else download(new Blob(chunks,{type:'video/'+ext}),ext);
  message(tr('Готово · ')+total+tr(' кадров · ')+width+' × '+height+tr(' · без звука'))
 }catch(e){
  const reason=signal.aborted||e.name==='AbortError'?tr('Экспорт отменён'):tr('Ошибка экспорта · ')+e.message;
  message(reason+(sequence&&total?tr(' · сохранено кадров: ')+total:''))
 }finally{
  if(encoder&&encoder.state!=='closed')encoder.close();
  if(file)await file.abort().catch(()=>{});
  if(rendered){
   lastPalette=null;
   original=old.original;historyFrames=old.historyFrames;pos=old.pos;
   if(video)media.currentTime=pos;
   invalidate()
  }
  document.querySelector('main').inert=false;
  for(const el of document.querySelectorAll('header > *'))el.inert=false;
  $('outputMenu').onclick=null;
  $('outputMenu').setAttribute('popovertarget','formats');
  $('outputMenu').firstChild.data=tr('Экспорт');
  bar.hidden=true;exportJob=null;run(old.playing)
 }
}
