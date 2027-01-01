'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {createCanvas,Canvas}=require('@napi-rs/canvas');
const {sha,script}=require('../rco01/common.cjs');
function load(file,release){
 const bytes=fs.readFileSync(file);assert.equal(sha(bytes),require('../'+release+'/reference.json').sha256);
 const {source}=script(bytes.toString()),tag='const __unit0=(function(){';
 return new Function('document','OffscreenCanvas',source.slice(source.indexOf(tag)+tag.length,source.lastIndexOf('return {nwCaptureClipboard,'))+`
  return (plan,poses)=>poses.map(camera=>{
   const width=580,height=320,c=document.createElement('canvas');
   c.width=width;c.height=height;
   r20Paint(c.getContext('2d'),plan,{camera,width,height},null,null,100,new Map());
   return c.toBuffer('image/png');
  })`)({createElement:()=>createCanvas(1,1)},Canvas);
}
const [a,b]=process.argv.slice(2);
const prev=load(a,'rwatch04'),next=load(b,'rvv08');
for(let step=0;step<4;step++){
 const u=7+step*13;
 const plan={areas:Array.from({length:40},(_,i)=>{
  const x=i%8*12+u-38,y=(i>>3)*17-27;
  return {kind:'building',id:i,polygons:[{outer:[{x,y},{x:x+7,y},{x:x+7,y:y+10},{x,y:y+10}],holes:[]}]};
 }),roads:[{width:5,points:[{x:-200,y:21},{x:200,y:26}]}],paths:[]};
 const poses=[1,2.6,4.76,7,18,33,33,4.76].map((zoom,i)=>({x:u+10+(i===6?2:0),y:4,zoom}));
 const expected=prev(plan,poses).map(sha),actual=next(plan,poses).map(sha);
 assert.deepEqual(actual,expected);assert(new Set(actual).size>=6);
}
console.log('PASS 32 habitat image comparisons, dense housing, rural verges, zoom, pan, reuse');
