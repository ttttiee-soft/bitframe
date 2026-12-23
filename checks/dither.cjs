const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../web/studio.js','utf8');
const bitmap=new Function('Math','t','tmp','ctx','view','const paletteMapper=()=>null;'+src.slice(src.indexOf('function bayerRank'),src.indexOf('function gradient('))+';return bitmap');
function mask(m,v,threshold=128,factor=1,w=64,h=64){
 const data=Uint8ClampedArray.from({length:4*w*h},(_,i)=>i%4===3?255:typeof v==='function'?v(i>>2):v);
 const t={clearRect(){},drawImage(){},getImageData(){return {data}},putImageData(){}};
 bitmap(Math,t,{},t,{})({method:m,threshold,width:w,factor,bw:true},w,h);
 return Array.from(data.filter((_,i)=>!(i%4)));
}
// Independent construction by quadrant expansion
let ranks=[[0]];
for(const m of [6,7,8]){
 const row=offset=>ranks.map(r=>offset.flatMap(n=>r.map(x=>4*x+n)));
 ranks=[...row([0,2]),...row([3,1])];
 const n=ranks.length;
 for(let v=0;v<=255;v++)assert.deepEqual(mask(m,v,128,1,n,n),ranks.flat().map(r=>v>=r*255/(n*n)+.25?255:0));
}
// Gather errors from preceding cells, unlike the renderer's forward propagation.
for(const [m,den,rows] of [[2,16,[[7],[3,5,1]]],[3,8,[[1,1],[1,1,1],[1]]],[4,48,[[7,5],[3,5,7,5,3],[1,3,5,3,1]]],[5,42,[[8,4],[2,4,8,4,2],[1,2,4,2,1]]]]){
 const input=i=>(i*73+19)%256,errors=[],out=[];
 for(let i=0;i<256;i++){
  let v=input(i);
  rows.forEach((row,y)=>row.forEach((weight,j)=>{
   const dx=y?j-(row.length-1)/2:j+1;
   if(i%16-dx>=0&&i%16-dx<16)v+=(errors[i-y*16-dx]||0)*weight/den
  }));
  out.push(v>=128?255:0);errors.push(v-out[i]);
 }
 let k=mask(m,input,128,1,16,16).findIndex((v,i)=>out[i]!==v);assert.equal(k,-1);
}
for(const [m,t,f] of [[6,93,1],[3,61,.65],[8,128,1],[6,220,1],[3,200,1]]){
 console.log(m,t,f,mask(m,215,t,f).filter(x=>!x).length/4096*100)
}

// Bitframe 0.21 reference. Fix the noise sequence and compare all RGBA channels.
const hash=require('node:crypto').createHash('sha256');
let seed=21,data;
const math=Object.create(Math);
math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const canvas={drawImage(){},clearRect(){},getImageData(){return {data}},putImageData(){}};
const render=bitmap(math,canvas,{},canvas,{});
for(const [method,expected] of [
 [0,[255,255,255,80,55,30,35,170]],
 [11,[245,235,225,80,55,30,35,170]]
]){
 data=Uint8ClampedArray.of(10,20,30,80,200,225,220,170);
 render({method,threshold:128,width:2,invert:true},2,1);
 assert.deepEqual([...data],expected);
}
for(const [w,h] of [[1,13],[17,1],[37,29],[156,88],[800,3]]){
 const frame=Uint8ClampedArray.from({length:4*w*h},()=>Math.floor(math.random()*256));
 for(let method=0;method<12;method++)for(const bw of [false,true]){
  for(const [threshold,factor] of [[0,0],[61,.65],[127.5,.975],[128,1],[142.25,1.025],[205,1.55],[255,2]]){
   data=frame.slice();
   if(method===1)continue;
   render({method,bw,threshold,factor,width:w},w,h);
   hash.update(data)
  }
 }
}
assert.equal(hash.digest('hex'),'41680252faada2b73238290276d55b540efd7f03d32553e11431aa911d056158');
