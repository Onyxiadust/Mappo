const fs=require('node:fs'),assert=require('node:assert/strict');
const {createCanvas,Canvas}=require('@napi-rs/canvas');
const {sha,script}=require('../rco01/common.cjs');
function load(file,release){
 const bytes=fs.readFileSync(file);assert.equal(sha(bytes),require('../'+release+'/reference.json').sha256);
 const {source}=script(bytes.toString()),tag='const __unit0=(function(){';
 // Count actual submissions of the habitat layer on a scratch canvas.
 return new Function('document','OffscreenCanvas',source.slice(source.indexOf(tag)+tag.length,source.lastIndexOf('return {nwCaptureClipboard,'))+`
  return (plan,camera,detail)=>{
   const marks={},c=document.createElement('canvas');
   const old=r20Mark;
   try{
    r20Mark=(ctx,k,v,r)=>{marks[k]=(marks[k]||0)+1;return old(ctx,k,v,r)};
    vergeDensity=detail;
    r20Paint(c.getContext('2d'),plan,{camera,width:1280,height:440},null,null,100,new Map());
    return marks;
   }finally{r20Mark=old}
  }`)({createElement:()=>createCanvas(1,1)},Canvas);
}
const [before,after]=process.argv.slice(2);
const prev=load(before,'rdm01'),next=load(after,'rwatch04');
let old=0,current=0;
for(let i=0;i<100;i++){
 const u=i*71,v=i*31,camera={x:32+u,y:11+v,zoom:20};
 const plan={areas:[10,25,42,55].map((x,id)=>({id,kind:'building',polygons:[{outer:[[x-4,6],[x+4,6],[x+4,14],[x-4,14]].map(([a,b])=>({x:a+u,y:b+v})),holes:[]}]})),roads:[{width:5,points:[{x:u,y:v+24},{x:u+64,y:v+24}]}],paths:[]};
 const prior=prev(plan,camera,100),now=next(plan,camera,100);
 if(!i){
  console.log('Original four houses',prior,now);
  assert.equal(prior.wildflowers,75);
  assert.deepEqual(next(plan,camera,100),now);
  assert.deepEqual(next(plan,camera,0),{});
 }
 old+=prior.wildflowers||0;current+=now.wildflowers||0;
 assert.deepEqual(Object.values(prior).reduce((a,b)=>a+b,0),Object.values(now).reduce((a,b)=>a+b,0));
 const rural={...plan,areas:[]};assert.deepEqual(prev(rural,camera,100),next(rural,camera,100));
}
console.log({old,current,reduction:1-current/old});
assert(Math.abs(current/old-.15)<.035);
console.log('PASS 100 residential blocks, 100 matched rural controls, repeatability and off');
