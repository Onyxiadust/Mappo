'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {createCanvas,Canvas}=require('@napi-rs/canvas');
const {sha,script}=require('../rco01/common.cjs');
function load(file,release){
 const bytes=fs.readFileSync(file);assert.equal(sha(bytes),require('../'+release+'/reference.json').sha256);
 const {source}=script(bytes.toString()),tag='const __unit0=(function(){';
 return new Function('document','OffscreenCanvas',source.slice(source.indexOf(tag)+tag.length,source.lastIndexOf('return {nwCaptureClipboard,'))+`
  return ()=>{
   const width=640,height=360,canvas=document.createElement('canvas');
   canvas.width=width;canvas.height=height;
   const c=canvas.getContext('2d'),out=[],stats={countryHit:0,countryMiss:0};
   const timer={count(k,n){stats[k]+=n}};
   const rectangle=(id,x,y,w,h,kind='building')=>({id,kind,polygons:[{
    outer:[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}],holes:[]}]});
   let plan={areas:[rectangle('p',-40,-21,53,42,'parcel'),rectangle('a',-11,1,10,11),rectangle('b',48,24,8,12)],
    roads:[{id:'r',width:3,points:[{x:-150,y:-8},{x:40,y:-13},{x:145,y:64}]}]};
   for(let i=0;i<16;i++){
    plan=structuredClone(plan);
    if(i===1)plan.areas[1]=rectangle('a',93,-30,10,11);
    if(i===2)plan.roads[0].width=9;
    if(i===3)plan.areas.pop();
    if(i===4)plan.areas.push(rectangle('c',-66,-7,5,8));
    if(i===5)plan.areas[0].polygons[0].holes.push(rectangle('hole',-5,-5,4,4).polygons[0].outer);
    if(i===9)plan.roads=[];
    if(i===10)plan.areas[1]=rectangle('a',-71,-24,10,11);
    if(i===12)plan.areas[0]=rectangle('p',-28,-18,32,44,'parcel');
    const zoom=[4,4,4,4,4,4,7.6,7.6,2.1,2.1,1.2,1.2,3,3,3.1,3.1][i];
    const camera={x:i<6?0:-16,y:1,zoom};
    c.clearRect(0,0,width,height);
    countryPaint(c,plan,camera,width,height,88,0,0,timer,true);
    out.push(canvas.toBuffer('image/png'));
    const lot=plan.areas[0],outer=lot.polygons[0].outer;
    const yard={lot,type:i<8?'cottage':'farm',seed:455,custom:false,b:nwPaletteRenderBounds(outer),beds:[r19Bed(outer)]};
    const pens=r19Pens(c,{camera,width,height});
    pens.enter();try{r19Soil(c,yard,pens,.88,.91)}finally{c.restore()}
    out.push(canvas.toBuffer('image/png'));
   }
   return {out,stats};
  }`)({createElement:()=>createCanvas(1,1)},Canvas);
}
const prev=load(process.argv[2],'rvvi09')(),now=load(process.argv[3],'rvvii10')();
assert.deepEqual(now.out.map(sha),prev.out.map(sha));
assert(now.stats.countryHit>0&&now.stats.countryMiss>0);
console.log('PASS 32 identical ground and settlement images across movement, road width, removal, new geometry, clip holes, zoom and land use',now.stats);
