'use strict';
// Compare the survey renderer inside each verified editor. No replacements
// for the model, geometry, fitting, shading or contour implementations.
const {createCanvas,Canvas}=require('@napi-rs/canvas');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {sha,script}=require('../rco01/common.cjs');
function load(file,release){
 const bytes=fs.readFileSync(file);assert.equal(sha(bytes),require('../'+release+'/reference.json').sha256);
 const {source}=script(bytes.toString()),tag='const __unit0=(function(){';
 const module=source.slice(source.indexOf(tag)+tag.length,source.lastIndexOf('return {nwCaptureClipboard,'));
 return new Function('document','OffscreenCanvas',module+'return {rel10dSurface,rel10dPrefix};')({createElement:()=>createCanvas(1,1)},Canvas);
}
const old=load(process.argv[2],'rvxi10'),now=load(process.argv[3],'rvxii10');
assert.equal(now.rel10dPrefix,old.rel10dPrefix);
const counts={},timer={begin(){},end(){},step(){},count(k,n=1){counts[k]=(counts[k]??0)+n}};
function band(n,rise,points,slopePercent=100){
 return {id:now.rel10dPrefix+n,riseMm:rise,slopePercent,polygons:[{outer:points.map(([x,y])=>({x,y}))}]};
}
const a=band(1,4000,[[-105.25,-73.25],[58,-72.75],[91,4],[58,45],[55,98],[-93,84]]);
const b=band(2,3125,[[-31.75,-21.25],[15.25,-21.25],[15.25,18.75],[-31.75,18.75]]);
const c=band(3,-2000,[[112,104],[130,103],[148,130],[121,144]]);
const shifted=(b,x,y)=>band(+b.id.split(':').at(-1),b.riseMm,b.polygons[0].outer.map(p=>[p.x+x,p.y+y]),b.slopePercent);
const move=shifted(b,.01,-.01),slope={...b,slopePercent:58};
const initial=[a,b,c],changed=[a,move,c];
const cases=[
 ['original',initial,false],['tiny',changed,true],['cancel',initial,false],
 ['review-again',changed,true],['promote',changed,false],['undo',initial,false],
 ['slopes',[a,slope,c],true],['slope change',[a,{...slope,slopePercent:82},c],true],
 ['sloped move',[a,shifted(slope,-3.25,.25),c],true],
 ['subtree',[shifted(a,5,-8),shifted(b,5,-8),c],false],
 ['reordered',[c,a,b],false],['remove',[c,a],true],['new rim',[c,a,shifted(b,310,249)],false],
 ['cut',[{...c,riseMm:-7250},a],false],['restore',initial,false]
];
function fingerprint(r){
 const {img,heights,grades,lines,faces,model}=r;
 const pixels=img.getContext('2d').getImageData(0,0,img.width,img.height).data;
 const samples=[];
 for(let j=-269;j<=269;j+=12)for(let i=-359;i<=359;i+=12)samples.push(model.sample(i+.25,j+.75));
 return [heights,grades,pixels].map(x=>sha(Buffer.from(x.buffer,x.byteOffset,x.byteLength)))
  .concat([faces,lines,samples].map(x=>sha(JSON.stringify(x))));
}
let base,preview;
for(const [name,bands,draft] of cases){
 const before=fingerprint(old.rel10dSurface(bands));
 const field=now.rel10dSurface(bands,draft,timer);
 assert.deepEqual(fingerprint(field),before,name);
 if(name==='original')base=field;
 if(name==='tiny')preview=field;
 if(name==='cancel'||name==='undo')assert.equal(field,base);
 if(name==='promote'||name==='review-again')assert.equal(field,preview);
 console.log('PASS',name);
}
assert.equal(now.rel10dSurface([]),null);
assert(counts.elevationHit>=4&&counts.elevationReused>0&&counts.elevationPromoted>=2);
console.log('PASS exact heights, grades, relief, faces, contours, point samples, reuse and promotion',counts);
// The relief display can consume a mesh without a bitmap. An identical
// request in a raster display must still materialize all numeric planes.
for(let n=0;n<5;n++){
 const q=[shifted(a,.01*(n+1),-.25*n),b,c];
 const geometry=now.rel10dSurface(q,true,timer,true);
 assert.equal(geometry.img,null);
 const before=old.rel10dSurface(q);
 assert.equal(sha(JSON.stringify(geometry.faces)),sha(JSON.stringify(before.faces)));
 assert.equal(sha(JSON.stringify(geometry.lines)),sha(JSON.stringify(before.lines)));
 const rendered=now.rel10dSurface(q,true,timer);
 assert.deepEqual(fingerprint(rendered),fingerprint(before));
 assert.equal(now.rel10dSurface(q,false,timer,true),rendered);
}
assert(counts.reliefSkipped>=5&&counts.reliefShared>0);
assert.deepEqual(fingerprint(now.rel10dSurface([a,slope,c],true,timer,true)),fingerprint(old.rel10dSurface([a,slope,c])));
console.log('PASS geometry-only review, mode switches, full resolution, sloped relief and promotion');
assert(counts.gridNodeFit>0&&counts.gridNodeReuse>0);
// Isolate the actual capture and replay guard. Use real canvas pixels and
// replace the editor feedback pass with a spy. Browser tests cover the UI.
{
 const {source}=script(fs.readFileSync(process.argv[3],'utf8'));
 const start=source.indexOf('function presentDraft('),end=source.indexOf('\n}',start);
 assert(start>0&&end>start);
 const run=new Function('createCanvas','assert',`
 const keyboardMotion={current:()=>null},rel10dPrefix='shelf',el=()=>({checked:true});
 const nwRenderBuffer=()=>createCanvas(1,1),countryCoverage=80,vergeDensity=100,rel10dContours=true;
 const id='shelf-1',intent={operation:'terrain-height',targetId:id};
 let cardDraft={id,request:intent},review=null,painted=0,feedback=0;
 const counts={},royalWatch={begin(){},end(){},route(){},count(k){counts[k]=(counts[k]||0)+1}};
 function nwRenderPresentation(_,frame,options){assert(options.feedbackOnly);feedback++}
 ${source.slice(start,end+2)}
 const ctx=createCanvas(64,40).getContext('2d');
 const view={mode:'artistic',width:64,height:40,dpr:1,camera:{x:2,y:2,zoom:3}};
 const plan={areas:[{kind:'terrainBand',id,riseMm:4000}],roads:[],junctions:[{x:2,y:1}]};
 const scene={plan,draft:true,revision:1,project:{},entities:[],worldId:'A'};
 function draw(scene,v=view){
  presentDraft(ctx,{view:v,scene},{selected:[id],yardUI:{busy:()=>false,model:()=>null}},false,{},options=>{
   painted++;ctx.fillStyle='#dd0000';ctx.fillRect(0,0,64,40);options.captureDraft();
  },()=>{});
 }
 for(const action of ['same','junction','pose','setting','revision']){
  review=null;presentDraft.image=null;draw(scene);ctx.clearRect(0,0,64,40);
  const next={...scene,plan:structuredClone(plan)},v=structuredClone(view);
  review={intent,plan:next.plan};
  if(action==='junction')next.plan.junctions[0].x+=.001;
  if(action==='pose')v.camera.x+=.01;
  if(action==='setting')v.groundDetail=false;
  if(action==='revision')next.revision++;
  draw(next,v);
  assert.equal(ctx.getImageData(20,20,1,1).data[0],221);
 }
 assert.equal(painted,9);assert.equal(feedback,1);
 assert.equal(counts.heightReviewReuse,1);assert.equal(counts.heightReviewMismatch,2);
 assert.equal(counts.heightReviewDisplay,1);assert.equal(counts.heightReviewPose,1);
 `);
 run(createCanvas,assert);
 console.log('PASS exact clean height replay and four independent invalidations');
}
