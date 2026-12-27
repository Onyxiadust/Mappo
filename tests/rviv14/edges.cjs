// Compare the pinned prior sampler to the complete new module, including
// fractions, overhangs, successive changes in crop, full tiles and navigation.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {createCanvas}=require('@napi-rs/canvas');
global.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h)}};
const rel='src/consolidation/camera/ground/sampler.js';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function read(tree,pin){
 const bytes=fs.readFileSync(path.join(tree,rel));assert.equal(hash(bytes),pin.inputs[rel]);
 return Function(bytes.toString().replace('export const countryPaint','const countryPaint')+';return countryPaint')();
}
const a=read(process.argv[2],require(path.resolve(process.argv[2],'artifacts/preview/receipt.json')));
const b=read(path.resolve(__dirname,'../..'),require('../../artifacts/preview/receipt.json'));
const plan=()=>({roads:[{width:6,points:[{x:-218,y:31},{x:87,y:-45},{x:400,y:110}]}],areas:[{kind:'parcel',polygons:[{outer:[{x:-9,y:15},{x:5,y:30},{x:37,y:9},{x:-20,y:-20}]}]}]});
const A=plan(),B=plan();
for(const [i,z] of [.003,.13,.499,.997,1,1.01,1.805,2.25,3.99,4,4.01,6.25,10,15.23,28,63,150,6.25,4,1.805].entries()){
 const w=[65,263,357,642,719][i%5],h=[173,321,501,314][i%4];
 const camera={x:((i%3)-1)*128+.25*i,y:114-i*12.43,zoom:z};
 for(const mode of ['png','live','motion']){
  const draw=(fn,base)=>{
   const c=createCanvas(w,h);c.id=mode==='png'?'nw-png-preview':'nw-map';
   const ctx=c.getContext('2d');fn(ctx,base,camera,w,h,75,mode==='motion'?w:0);
   return hash(ctx.getImageData(0,0,w,h).data);
  };
  const before=draw(a,A),after=draw(b,B);
  assert.equal(before,after,mode+' '+z);
  console.log(JSON.stringify({w,h,camera,mode,hash:before}));
 }
}
