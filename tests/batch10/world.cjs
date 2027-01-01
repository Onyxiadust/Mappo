// node --expose-internals tests/batch10/world.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const {nwCheckJunctionSites:check,nwCreateStructureMeter:meter}=new Function(prefix+
 'return {nwCheckJunctionSites,nwCreateStructureMeter};'+suffix)();
const pt=(x,y)=>({x,y});
const key=id=>'e:40a550eb0b31e5d55c277b3cf084db28:'+id.charCodeAt(0);
const node=(id,x,y)=>({id:key(id),kind:'junction',geometry:{position:pt(x,y)}});
const box=(x,y,w,h)=>[pt(x,y),pt(x+w,y),pt(x+w,y+h),pt(x,y+h)];
const house={id:key('h'),kind:'building',geometry:{kind:'localArea',
 transform:{x:20,y:10,rotation:Math.PI/2,z:0},polygons:[
  {outer:box(0,0,10,6),holes:[box(2,2,4,2).reverse()]},
  {outer:box(12,0,3,3),holes:[]},
 ]}};
const a=node('a',0,0),b=node('b',20,0);
const road={id:key('r'),kind:'road',payload:{startId:key('a'),endId:key('b')},geometry:{interior:[pt(10,10)]}};
let count=0;
function probe(before,after,changed,code){
 const effects=changed.map(({kind,id})=>({kind,id,action:before.some(e=>e.id===id)?'reshape':'create'}));
 const run=()=>check({entities:before},{entities:after},effects,meter());
 if(code)assert.throws(run,e=>e.diagnostic?.code===code);
 else assert.doesNotThrow(run);
 count++;
}
const geo='GEOMETRIC_CONFLICT',split='RELATIONSHIP_CONFLICT';
for(const [x,y,expected] of [[19,11,geo],[17,14,null],[16,14,geo],[14,10,geo],[19,23,geo],[15,23,null],[20.001,11,null]]){
 const j=node('j',x,y);
 probe([house],[house,j],[j],expected);
 probe([j],[j,house],[house],expected);
}
const old=node('j',5,6);
for(const [x,y,expected] of [[5,5,split],[10,10,split],[15,5,split],[5,5.001,null],[0,0,geo]]){
 const j=node('j',x,y);
 probe([a,b,road,old],[a,b,road,j],[j],expected);
}
const j=node('j',5,5);
probe([a,b,j],[a,b,j,road],[road],split);
probe([a,b,j,road],[a,b,j,road,house],[house]); // unrelated legacy collision
probe([a,b,road,old],[a,b,road,j],[j,road],split);
// Moving one incident endpoint can sweep the final road through a stationary point.
const end=node('b',20,10),fixed=node('k',15,10);
probe([a,b,road,fixed],[a,end,road,fixed],[end],split);
const left=node('a',1,1),right=node('b',1,1);
probe([a,b],[left,right],[left,right],geo);
probe([a,b],[b,a],[a,b]);
console.log('PASS',count,'junction cases including rotated footprints, courtyards and grouped moves',pin);
