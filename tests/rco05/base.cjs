// Check the exact-pose opaque layer separately from motion and navigation.
// These are the real cache lookup, capture and invalidation functions.
const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const {inspect}=require('./maps-api.cjs');
const {reference,sha,opened,writeNew}=require('../rco01/common.cjs');
const [file,preview,expected,out]=process.argv.slice(2);
const original=opened(file),direct=opened(preview);
assert.equal(original.sha256,reference);
assert.equal(direct.sha256,expected);
assert.notEqual(expected,reference);
function exercise(api){
 const owner=createCanvas(100,80).getContext('2d');
 const scene=Object.freeze({}),source=createCanvas(100,80);
 const c=source.getContext('2d');
 const camera={x:0,y:7,zoom:4};
 const view={camera,width:100,height:80,dpr:1,mode:'artistic',quality:'balanced',
  groundDetail:true,waterDetail:true,scatterDetail:true,roadDetail:true};
 const lookup=(patch={},model=scene,span=90,contrast=false,detail=80)=>
   api.nwStillBase(owner,model,{...view,...patch},span,contrast,detail);
 const pixels=ctx=>sha(ctx.getImageData(0,0,100,80).data);
 api.setCoverage(61);
 c.fillStyle='#ab8f79';c.fillRect(0,0,100,80);
 const expected=pixels(c);
 const first=lookup(),depths=new Map([['test',5]]);
 assert.equal(first.frame,undefined);
 first.capture(source,depths);
 const warm=lookup();
 assert.strictEqual(warm.frame.depths,depths);
 assert.equal(warm.frame.includesWater,true);
 assert.strictEqual(lookup({camera:{...camera}}),warm);
 assert.equal(pixels(warm.buffer),expected);
 c.fillStyle='#ffffff';c.fillRect(0,0,100,80);
 assert.notEqual(expected,pixels(c));
 assert.equal(expected,pixels(warm.buffer),'Shadows must leave the captured surface untouched');
 const invalid=[];
 function miss(name,value){
  assert.equal(typeof value.capture,'function',name);
  assert.equal(value.frame,undefined,name);
  invalid.push(name);
 }
 for(const k of ['groundDetail','waterDetail','scatterDetail','roadDetail'])miss(k,lookup({[k]:false}));
 for(const k of ['x','y','zoom'])miss(k,lookup({camera:{...camera,[k]:camera[k]+1}}));
 for(const [key,value] of Object.entries({dpr:2,width:101,height:81,mode:'hybrid',quality:'maximum'}))
   miss(key,lookup({[key]:value}));
 miss('new scene',lookup({},{}));
 miss('detail span',lookup({},scene,88));
 miss('outlines',lookup({},scene,90,true));
 miss('verge',lookup({},scene,90,false,81));
 api.setCoverage(0);
 const next=lookup();
 miss('coverage',next);
 next.capture(source,new Map());
 const latest=lookup();
 assert.equal(pixels(latest.buffer),pixels(c));
 api.setCoverage(61);
 miss('reversion',lookup());
 assert.equal(lookup({width:100.25}),null);
 assert.equal(lookup({width:8193}),null);
 miss('invalidated surface',lookup());
 return {invalid,opaque:expected,replacement:pixels(c)};
}
const a=exercise(inspect(original,false)),b=exercise(inspect(direct,true));
assert.deepEqual(a,b);
writeNew(out,{passed:true,reference,candidate:expected,...a});
console.log('PASS opaque terrain, independent snapshot and',a.invalid.length,'cache misses in both builds');
