'use strict';
const {read,pin}=require('./maps.cjs'),{select}=require('../rco06/rv4-select.cjs'),assert=require('node:assert/strict');
const [file,side]=process.argv.slice(2),input=pin(file,side),{prefix,suffix}=select(input).cuts;
const api=new Function(prefix+';return {yardClearance,createPlacementSpace};'+suffix)();
const {yardClearance:direct}=api;
const space=(outer,kind='terrainBand',enabled=true)=>api.createPlacementSpace({areas:[{kind,polygons:[{outer,holes:[]}]}],roads:[],paths:[]},[],enabled);
let seed=524322,tests=0,rings=0;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function compare(points){
 rings++;
 const context=space(points),m=context.m.snapshot();
 const check=(p,r,closed=true,inside=null)=>{
  assert.equal(context.clear(p,points,r,closed,inside),direct(p,points,r,closed,inside));
  tests++;
 };
 const xs=points.map(v=>v.x),ys=points.map(v=>v.y);
 const l=Math.min(...xs),b=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-b;
 for(const [i,v] of points.entries()){
  const a=points[i?i-1:points.length-1];
  check(v,0);check({x:(v.x+a.x)/2,y:(v.y+a.y)/2},1e-9);
  for(const delta of [0,1e-12,-1e-12])check({x:v.x+.5+delta,y:v.y},.5);
 }
 for(let i=0;i<400;i++){
  const p={x:l+rand()*(w+12)-6,y:b+rand()*(h+12)-6},r=rand()*10;
  check(p,r);check(p,r,false);check(p,r,true,true);check(p,r,true,false);
 }
 assert.deepEqual(m,context.m.snapshot());
 assert.equal(space(points,'waterBody').clear,direct);
 assert.equal(space(points,'terrainBand',false).clear,direct);
}
for(const map of ['Trails','Aurelis']){
 const w=JSON.parse(read(map)).project.world;
 for(const e of w.entities)if(e.kind==='terrainBand')compare(e.geometry.polygons[0].outer);
}
for(const n of [3,8,15,16,17,23,24,25,129,256]){
 const points=Array.from({length:n},(_,i)=>({x:Math.round(100*Math.cos(i*2*Math.PI/n)),y:Math.round(100*Math.sin(i*2*Math.PI/n))}));
 compare(points);
 points.reverse();compare(points);
 const previous=space(points);previous.clear(points[0],points,1,true,null);
 for(const p of points)p.x+=500;
 compare(points);
}
// Count coordinate reads, including construction. This exact reference case
// must exercise the previous full scan and skip it on the new placement path.
let reads=0;
const contour=Array.from({length:64},(_,i)=>({get x(){reads++;return Math.cos(i*Math.PI/32)*80},get y(){reads++;return Math.sin(i*Math.PI/32)*80}}));
const c=space(contour),p={x:0,y:0};
reads=0;
for(let i=0;i<120;i++)assert(c.clear(p,contour,1,true,null));
const indexed=reads;reads=0;
for(let i=0;i<120;i++)assert(direct(p,contour,1,true,null));
if(side==='B')assert(indexed<reads/10);else assert.equal(indexed,reads);
console.log(JSON.stringify({pin:input.sha256,side,rings,tests,indexed,reference:reads,pass:true}));
