// Exercise the emitted painter, using the previous verified editor as pixel oracle.
// Run with node --expose-internals tests/rviv07e/tiles.cjs PRIOR CURRENT
'use strict';
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const {createCanvas}=require('@napi-rs/canvas');
const assert=require('node:assert/strict');
const [prior,current]=process.argv.slice(2);
function load(file,pin){
 const src=opened(file);assert.equal(src.sha256,pin.sha256);
 const {prefix,suffix}=select(src).cuts;
 return new Function(prefix+'return {r20Stain,r20Field,r20Paint};'+suffix)();
}
const A=load(prior,require('../rviv06/reference.json')),B=load(current,require('./reference.json'));
let seed=362994;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let made=0,created=0;
const fakeDoc={createElement(name){
 assert.equal(name,'canvas');made++;
 const surface={lost:false};
 const ctx={createImageData(w,h){created++;return {data:new Uint8ClampedArray(4*w*h)}},
  putImageData(im){surface.bytes=Buffer.from(im.data)},isContextLost(){return surface.lost}};
 surface.getContext=()=>ctx;return surface;
}};
const ctx={canvas:{ownerDocument:fakeDoc}},scratch={};
let empty=0,painted=0,previous;
for(let n=0;n<256;n++){
 const i=n%9-5,j=Math.floor(n/9)-17;
 const a=A.r20Stain(ctx,i,j),b=B.r20Stain(ctx,i,j,scratch);
 const count=n%11===0?0:n%9===0?210:1+n%16;
 for(let k=0;k<count;k++){
  const x=32*i-16+random()*64,y=32*j-16+random()*64;
  const ink=['stony','grass','marsh','edge','sand','dust'][k%6];
  const dot=[x,y,.25+9*random(),.1+8*random(),6.283*random(),ink,k%9===0?.003:random()];
  a.dab(...dot);b.dab(...dot);
 }
 const control=a.finish(),image=b.finish();
 assert.equal(!!image,!!control);
 if(!image){empty++;continue}
 painted++;
 assert(image.bytes.equals(control.bytes),'painted bytes changed on tile '+n);
 if(previous)assert.equal(image===previous,!previous.lost);
 if(painted%19===0)image.lost=true;
 scratch.spare=previous=image;
}
assert(empty>0&&painted>100);assert.equal(created,painted+1);
assert.equal(made,painted+1+Math.floor((painted-1)/19));
const plan={areas:[],roads:[{points:[{x:-8000,y:9},{x:32000,y:9}],width:2}],paths:[]};
const a=A.r20Field(plan,null,null),b=B.r20Field(plan,null,null);
let lookups=0;
function pass(x0,x1,fine,background=false){
 const work=b.begin(x0,0,x1,0,fine,background),before=new Map(b.tiles);
 let kept=0;
 for(let i=x0;i<=x1;i++){
  const key=i+',0';
  const x=a.tile(i,0,fine,background),y=b.tile(i,0,fine,background,work);
  // A finer entry also contains the exact coarse samples. The coarse pass
  // ignores the minor points, so compare exactly what will be painted.
  assert.deepEqual(fine?x:x.filter(p=>p.major),fine?y:y.filter(p=>p.major));
  assert(b.tiles.size<=288);
  if(y===before.get(key)?.rows)kept++;
  lookups++;
 }
 if(background)assert.deepEqual([...b.tiles],[...before]);
 return kept;
}
pass(0,750,false);assert.equal(b.tiles.size,288);
assert.equal(pass(0,750,false),288);
assert.equal(pass(-20,730,false),268);
pass(-4,12,true,true);pass(725,760,true);pass(722,775,false);
pass(645,812,false,true);pass(1,8,true);pass(-130,230,false);pass(-2,98,true);pass(44,331,true);
assert.notEqual(B.r20Field(plan,{},null),b);
const old=B.r20Field(plan,null,null);
assert.notEqual(B.r20Field(plan,null,{plots:new Map()}),old);
assert.notEqual(B.r20Field({...plan},null,null),old);
// A dense grid crosses the 288-entry bound. Sample edges, fractional zoom,
// changed cliff depths, repeated camera poses, fine/coarse and overview passes.
const rim={id:'rim',kind:'terrainBand',riseMm:2400,polygons:[{outer:[{x:-300,y:-144},{x:120,y:230},{x:320,y:-220}],holes:[]}]};
const terrain={areas:[rim],roads:Array.from({length:24},(_,j)=>({points:[{x:-600,y:j*32-384},{x:600,y:j*32-384}],width:3})),paths:[]};
const frames=[];
function draw(api,z,x,y,depth,backgroundTile,amount){
 const w=720,h=460,surface=createCanvas(w,h),c=surface.getContext('2d');
 surface.ownerDocument={createElement:()=>createCanvas(1,1)};
 c.fillStyle='#ccaa91';c.fillRect(0,0,w,h);
 const view={camera:{x,y,zoom:z},width:w,height:h,backgroundTile};
 api.r20Paint(c,terrain,view,null,null,amount,new Map([['rim',depth]]));
 return sha(c.getImageData(0,0,w,h).data);
}
for(const spec of [[.55,0,0,2,false,100],[.64,0,0,2,false,100],[.8,0,0,2,false,100],
 [.8,44.5,-12.25,2,false,100],[.8,0,0,4,true,100],[.8,0,0,2,false,100],
 [1.23,66,80,4,false,74],[2.03,15,65,5,false,81],[3.4,15,65,5,true,81],
 [1.25,21,65,7,false,73],[1.25,21,65,4,false,73],[.64,0,0,2,false,100]]){
 const ref=draw(A,...spec),actual=draw(B,...spec);
 assert.equal(actual,ref,JSON.stringify(spec));frames.push(actual);
}
assert(new Set(frames).size>=8);assert.equal(frames[1],frames.at(-1));
console.log(JSON.stringify({pin:require('./reference.json').sha256,empty,painted,made,created,lookups,frames}));
