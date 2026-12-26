// node --expose-internals tests/batch15/world.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const e=new Function(prefix+'return {nwInsertionRequest,nwPlacementFootprint,nwLandBounds,nwPlacementAngle,NW_LIMITS};'+suffix)();
const {coordinate:limit}=e.NW_LIMITS;
for(const kind of ['building','building-functional']){
 for(const x of [0,1,10,50,75,-273.59724349157733,limit-.005,-limit+.005]){
  const center={x,y:-x},pad=Number.EPSILON*Math.max(1,Math.abs(x))*2;
  for(const [width,depth] of [[.01,.01],[.009999,.01],[.01,.009999]]){
   const footprint=e.nwPlacementFootprint(kind,center,{width,depth});
   if(width<.01||depth<.01){assert.equal(footprint,null);continue}
   const {minX,minY,maxX,maxY}=e.nwLandBounds(footprint.request);
   assert(Math.abs(maxX-minX-width)<=pad&&Math.abs(maxY-minY-depth)<=pad);
   assert(Math.abs((minX+maxX)/2-x)<=pad&&Math.abs((minY+maxY)/2+x)<=pad);
  }
 }
 assert.equal(e.nwInsertionRequest(kind,{x:limit,y:0},{width:.01}),null);
}
assert.throws(()=>e.nwLandBounds({minX:0,minY:0,maxX:.009999,maxY:10}));
console.log('PASS GEN-26 strict local dimensions, engine bounds and world edges');
for(const kind of ['building','building-functional']){
 const pose=angleDegrees=>e.nwPlacementFootprint(kind,{x:10,y:10},{angleDegrees,width:8,depth:12});
 assert.deepEqual(pose(-90),pose(270));assert.deepEqual(pose(360),pose(0));
 assert.deepEqual(pose(-89),pose(271));assert.equal(pose(-89).request.angleDegrees,-89);
 assert.equal(pose(360.0002),null);
 const [a,b]=pose(-89).outer;
 assert(Math.abs(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+89)<1e-10);
}
console.log('PASS GEN-24 GEN-25 signed orientations, equivalent corners and invalid requests');
