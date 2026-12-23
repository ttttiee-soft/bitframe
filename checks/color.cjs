const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const studio=fs.readFileSync(__dirname+'/../web/studio.js','utf8');
const palette=fs.readFileSync(__dirname+'/../web/palette.js','utf8');
let seed=72;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const math=Object.create(Math);math.random=random;
const build=new Function('Math','t','tmp','ctx','view','paletteMapper',
 palette.slice(palette.indexOf('function nearest('),palette.indexOf('function asHex('))+
 studio.slice(studio.indexOf('function bayerRank'),studio.indexOf('function gradient('))+';return bitmap');
const hash=crypto.createHash('sha256');
for(const count of [1,8,32]){
 const centers=Array.from({length:count},()=>[random()*255,random()*255,random()*255]);
 if(count===32)centers[31]=centers[0].slice();
 const colors=centers.map(()=>Math.floor(random()*2**24));
 const canvas={drawImage(){},clearRect(){},getImageData(){return {data}},putImageData(){}};
 const bitmap=build(math,canvas,{},canvas,{},()=>({centers,colors}));
 let data;
 for(const width of [1,3,111,384])for(let method=2;method<=10;method++){
  for(const [factor,intensity] of [[1,100],[2,100],[.65,37],[0,0]]){
   const h=width===384?180:9;
   data=Uint8ClampedArray.from({length:width*h*4},(_,i)=>i%37===0?0:random()*256);
   bitmap({width,method,factor,intensity,colorDither:true},width,h);
   hash.update(data)
  }
 }
}
// Byte-for-byte reference from v0.18, including seeded Random.
assert.equal(hash.digest('hex'),'828c7097baee91e2b51633150ae36d5f9140738e10c5b513981c31cfa44c2414');
