// Isolate the bank pass in a trusted, hash-verified standalone.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{join}=require('node:path');
const {createCanvas}=require('@napi-rs/canvas');
const {script}=require('../rco01/common.cjs');
const file=fs.readFileSync(join(__dirname,'../../artifacts/preview/MappoStudio-RHC-01A.html'));
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(file),require('./reference.json').sha256);
const {source}=script(file.toString());
const main='const __unit0=(function(){';
const start=source.indexOf(main),end=source.lastIndexOf('return {nwCaptureClipboard,');
assert(start>0&&end>start);
const banks=new Function('document',source.slice(start+main.length,end)+'return r17Banks;')({createElement:()=>createCanvas(1,1)});
const p=(x,y)=>({x,y}),ring=[p(0,-30),p(40,-30),p(40,30),p(0,30)];
const road={id:'r',points:[p(-20,0),p(20,0)],width:5,incline:'ramp',grade:16};
function paint({r=road,finish='gravel',reverse=false,outer=ring,paths=[],cache,urban=false,styled=false,probe=false}={}){
 const c=createCanvas(512,320),ctx=c.getContext('2d');
 const view={camera:{zoom:10},width:512,height:320};
 const terraces=[{riseMm:4000,slopePercent:100,polygons:[{outer,holes:[]}]}];
 const network=cache??{survey:()=>({inside:()=>urban,urban:'cobbles',rural:'gravel'})};
 const a=JSON.stringify({r,terraces,paths});
 const segment=reverse?{...r,points:[...r.points].reverse()}:r;
 const light=banks(ctx,[segment],terraces,paths,network,view,t=>p(256+t.x*10,160-t.y*10),()=>false,()=>({surface:finish}),()=>styled);
 light();
 if(probe){
  const px=ctx.getImageData(0,0,512,320).data;
  const alpha=(x,y)=>px[4*(y*512+x)+3];
  // A 50 px road has a 25 px radius. No shoulder beyond 6.25 px plus antialiasing.
  for(let y=0;y<320;y++)for(let x=0;x<512;x++){
   if(y<128||y>=192)assert.equal(alpha(x,y),0);
  }
  assert(alpha(256,133)>0);
  assert(alpha(227,160)>0&&alpha(227,160)<=31);
  assert(alpha(294,160)>0&&alpha(294,160)<=43);
 }
 assert.equal(JSON.stringify({r,terraces,paths}),a);
 assert.equal(ctx.globalAlpha,1);
 const {a:ax,b,c:cx,d,e,f}=ctx.getTransform();
 assert.deepEqual([ax,b,cx,d,e,f],[1,0,0,1,0,0]);
 return hash(c.toBuffer('image/png'));
}
const empty=hash(createCanvas(512,320).toBuffer('image/png'));
const earth=paint(),stone=paint({finish:'dressed'});
assert.notEqual(earth,empty);assert.notEqual(stone,earth);
assert.equal(paint({reverse:true}),earth);
assert.equal(paint({outer:[...ring].reverse()}),earth);
assert.equal(paint({finish:'auto',urban:true}),stone);
assert.equal(paint({finish:'auto'}),earth);
assert.equal(paint({finish:'classic'}),stone);
assert.equal(paint({finish:'cobbles',styled:true}),earth);
const cache={survey:()=>({inside:()=>false,rural:'gravel'})};
assert.equal(paint({cache,finish:'dressed'}),stone);
assert.equal(paint({cache,finish:'track'}),earth);
assert.equal(paint({r:{...road,incline:'footRamp'},finish:'dressed'}),earth);
for(const grade of [0,11.99,12,20]){
 const r={...road,grade};
 assert.equal(paint({r,finish:'cobbles'})!==paint({r}),grade>=12);
}
assert.equal(paint({r:{...road,points:[p(-20,0),p(-5,0)]}}),empty);
assert.equal(paint({r:{...road,points:[p(0,-15),p(0,15)]}}),empty);
assert.equal(paint({paths:[{kind:'bridgeSpan',points:[p(-8,0),p(8,0)],width:5}]}),empty);
const diagonal={...road,points:[p(-15,12),p(15,-12)]};
assert.notEqual(paint({r:diagonal}),empty);
assert.equal(paint({r:diagonal}),paint({r:diagonal,reverse:true}));
console.log('PASS earth, masonry threshold, footpaths, auto, finish preview, reversal, diagonal, tangency, bridge exclusion and state isolation');
for(const finish of ['gravel','dressed'])paint({probe:true,finish,r:{...road,grade:28}});
console.log('PASS compact shoulder footprint, directional light and opacity limits');
