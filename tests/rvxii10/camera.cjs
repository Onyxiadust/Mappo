'use strict';
const {createCanvas,Canvas}=require('@napi-rs/canvas');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {sha,script}=require('../rco01/common.cjs');
function load(file,release){
 const bytes=fs.readFileSync(file);assert.equal(sha(bytes),require('../'+release+'/reference.json').sha256);
 const {source}=script(bytes.toString()),tag='const __unit0=(function(){';
 const module=source.slice(source.indexOf(tag)+tag.length,source.lastIndexOf('return {nwCaptureClipboard,'));
 return new Function('document','OffscreenCanvas',module+'return {countryPaint,nwTravelPyramid};')(doc,Canvas);
}
const doc={createElement:()=>createCanvas(1,1),getElementById:()=>null,defaultView:{navigator:{},clearTimeout}};
const prior=load(process.argv[2],'rvxi10'),current=load(process.argv[3],'rvxii10');
const plan={bounds:{minX:-40,maxX:40,minY:-40,maxY:40},roads:[{width:9,points:[{x:-220,y:-100},{x:420,y:10}]}],areas:[]};
const counts={},watch={count(k,n=1){counts[k]=(counts[k]??0)+n},begin(){},end(){}};
const cache=new Map();
for(const zoom of [.33,1.13,3.08,6.4]){
 for(const x of [0,21,0,300,0]){
  const draw=({countryPaint},motion)=>{
   const c=createCanvas(512,288);
   countryPaint(c.getContext('2d'),plan,{zoom,x,y:-.012},512,288,88,512,0,watch,false,motion);
   return sha(c.toBuffer('image/png'));
  };
  assert.equal(draw(current,cache),draw(prior));
  assert(cache.size<=121);
 }
}
assert(counts.motionGroundHit&&counts.motionGroundMiss);
const view={width:480,height:300,dpr:1,groundDetail:true,camera:{x:0,y:0,zoom:3.08}};
function cycle(lib){
 const canvas=createCanvas(480,300);
 Object.assign(canvas,{ownerDocument:doc,dataset:{},isConnected:true});
 const world={surface:createCanvas(128,128),w:128,h:128,camera:{x:0,y:0,zoom:1}};
 const camera=lib.nwTravelPyramid(canvas.getContext('2d'),{scene:{plan},view},{zoomWatch:watch},world);
 try{
  const frames=[];
  for(const x of [0,145,0,145,0,-185,0,-185]){
   const {image}=camera.motion({...view,camera:{...view.camera,x}});
   frames.push(sha(image.surface.toBuffer('image/png')));
  }
  return frames;
 }finally{camera.dispose()}
}
assert.deepEqual(cycle(current),cycle(prior));assert.equal(counts.panReturn,8);
console.log('PASS 20 countryside frames, eight camera buffers, four exact reversals per build and disposal',counts);
const pending=new Map();let next=0;
Object.assign(doc.defaultView,{performance,navigator:{scheduling:{isInputPending:()=>true}},requestIdleCallback(f){pending.set(++next,f);return next},cancelIdleCallback(i){pending.delete(i)}});
function tick(){
 const [id,fn]=pending.entries().next().value;
 pending.delete(id);fn();
}
const pane=createCanvas(480,300);
Object.assign(pane,{ownerDocument:doc,dataset:{},isConnected:true});
const world={surface:createCanvas(128,128),w:128,h:128,camera:{x:0,y:0,zoom:1}};
const travel=current.nwTravelPyramid(pane.getContext('2d'),{scene:{plan},view},{zoomWatch:watch},world);
const still={camera:view.camera,surface:createCanvas(480,300),w:480,h:300};
travel.remember(still,view);
tick();assert.equal(pane.dataset.rwPrimed,'false');
const stale=pending.values().next().value;
travel.motion(view);stale();assert.equal(counts.warmCancel,1);assert.equal(pending.size,0);
travel.remember(still,view);
while(pending.size)tick();
assert.equal(pane.dataset.rwPrimed,'true');assert.equal(counts.warmReady,1);
for(let i=1;i<=14;i++){
 const camera={...view.camera,x:i*120};
 travel.remember({...still,camera},{...view,camera});
}
assert(counts.warmSurfaceReuse>=2);
travel.dispose();assert.equal(pending.size,0);
view.camera.zoom=2;
assert.deepEqual(cycle(current),cycle(prior));assert(counts.panStrip>=1);
console.log('PASS cancelled bands, stale callback, completed warm, history recycling, aligned strips',counts);
