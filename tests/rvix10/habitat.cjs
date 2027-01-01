'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {createCanvas,Canvas}=require('@napi-rs/canvas');
const {sha,script}=require('../rco01/common.cjs');
function load(file,release){
 const bytes=fs.readFileSync(file);assert.equal(sha(bytes),require('../'+release+'/reference.json').sha256);
 const {source}=script(bytes.toString()),tag='const __unit0=(function(){';
 return new Function('document','OffscreenCanvas',source.slice(source.indexOf(tag)+tag.length,source.lastIndexOf('return {nwCaptureClipboard,'))+`
  return (plan,poses,mutate=false)=>{
   const reused=document.createElement('canvas');
   let hits=0;
   const out=poses.map((camera,n)=>{
   if(mutate){
    plan=structuredClone(plan);
    if(n===2)plan.areas[9].polygons[0].outer[1].x+=5;
    if(n===3)plan.roads[0].width+=4;
    if(n===4)plan.areas[12].polygons[0].holes.push(plan.areas[12].polygons[0].outer.slice(0,3));
   }
   const width=580,height=320,c=mutate?reused:document.createElement('canvas');
   c.width=width;c.height=height;
   r20Paint(c.getContext('2d'),plan,{camera,width,height},null,null,100,new Map(),{begin(){},end(){},count(k,n){if(k==='habitatShared')hits+=n}});
   return c.toBuffer('image/png');
  });
  return {out,hits};
 }`)({createElement:()=>createCanvas(1,1)},Canvas);
}
const [a,b]=process.argv.slice(2);
const prev=load(a,'rvviii10'),next=load(b,'rvix10');
for(let step=0;step<4;step++){
 const u=7+step*13;
 const plan={areas:Array.from({length:40},(_,i)=>{
  const x=i%8*12+u-38,y=(i>>3)*17-27;
  return {kind:'building',id:i,polygons:[{outer:[{x,y},{x:x+7,y},{x:x+7,y:y+10},{x,y:y+10}],holes:[]}]};
 }),roads:[{width:5,points:[{x:-200,y:21},{x:200,y:26}]}],paths:[]};
 const poses=[1,2.6,4.76,7,18,33,33,4.76].map((zoom,i)=>({x:u+10+(i===6?2:0),y:4,zoom}));
 const expected=prev(plan,poses).out.map(sha),actual=next(plan,poses).out.map(sha);
 const check=next(plan,poses,true);
 assert(check.hits>0);assert.deepEqual(check.out.map(sha),prev(plan,poses,true).out.map(sha));
 assert.deepEqual(actual,expected);assert(new Set(actual).size>=6);
}
console.log('PASS 64 habitat image comparisons, dense housing, rural verges, zoom, pan, reuse');
