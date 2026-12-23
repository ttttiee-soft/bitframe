const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync(__dirname+'/../web/studio.js','utf8');
const view={style:{}},stage={
 getBoundingClientRect:()=>({left:0,top:0,width:400,height:200}),
 addEventListener(name,handler){this[name]=handler},
 setPointerCapture(){}
};
const controls={stage,zoomLabel:{},fit:{},zoomIn:{},zoomOut:{}};
new Function('$','view',src.slice(src.indexOf("const stage=$('stage')"),src.indexOf('function openFile(')))(id=>controls[id],view);
const position=()=>view.style.transform.match(/-?[\d.]+/g).map(Number);
const pointer=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,button:0});

controls.zoomIn.onclick();
assert.deepEqual(position(),[0,0,1.25]);
stage.onpointerdown(pointer(1,200,100));
stage.onpointermove(pointer(1,220,110));
assert.deepEqual(position(),[20,10,1.25]);
stage.onlostpointercapture(pointer(1));
stage.onpointermove(pointer(1,200,100));
assert.deepEqual(position(),[20,10,1.25]);
controls.fit.onclick();
assert.equal(view.style.transform,'');

stage.onpointerdown(pointer(2,150,100));
stage.onpointerdown(pointer(3,250,100));
stage.onpointermove(pointer(3,350,100));
assert.deepEqual(position(),[50,0,2]);
stage.onlostpointercapture(pointer(2));
stage.onpointermove(pointer(3,350,120));
assert.deepEqual(position(),[50,20,2]);
controls.fit.onclick();

let prevented=false;
stage.wheel({clientX:100,clientY:100,deltaY:-100,deltaMode:0,preventDefault(){prevented=true}});
const [x,y,scale]=position();
assert(prevented&&scale>1&&y===0);
assert(Math.abs(200+x-100*scale-100)<1e-8);
controls.zoomOut.onclick();
assert(position()[2]<1);
for(let i=0;i<10;i++)controls.zoomOut.onclick();
assert.equal(position()[2],.25);
controls.fit.onclick();
controls.zoomOut.onclick();
assert.deepEqual(position(),[0,0,.8]);
controls.fit.onclick();
assert.equal(view.style.transform,'');
