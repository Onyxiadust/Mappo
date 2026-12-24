// Supplement the historical probes with real, uncached paints and the ground
// tile limit. Everything here runs on the supplied editor, never the archive.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {Canvas,Path2D,DOMMatrix,ImageData,createCanvas}=require('@napi-rs/canvas');
const {opened,sha}=require('../rco01/common.cjs');

function fallback({prefix,suffix}){
 const doc={hidden:true,createElement:()=>Object.assign(createCanvas(1,1),{setAttribute(){},ownerDocument:doc})};
 const pending=new Set();
 const schedule=(fn,delay)=>{const job={fn,delay};pending.add(job);return job};
 const expose='return {nwCreateEditorHost,nwPngScene,nwComposePresentation,nwRenderPresentation,'+
  'nwCameraPresentation,nwAtlases,nwGroundJobs,nwCameraImages,nwCameraStill,'+
  'settings(){countryCoverage=90;vergeDensity=100}};';
 const api=new Function('document','Path2D','DOMMatrix','ImageData','OffscreenCanvas','setTimeout','clearTimeout',
   prefix+expose+suffix)(doc,Path2D,DOMMatrix,ImageData,Canvas,schedule,job=>pending.delete(job));
 const file=opened(join(__dirname,'../rrs/fixtures/Hearthwick-RDA-19.mappo.json'));
 assert.equal(file.sha256,'4947cc75531c0c30804f388b19f8c8f072a5275ddf23142683893558ee88929d');
 const host=api.nwCreateEditorHost();
 host.open(new Uint8Array(file.bytes));
 const scene=api.nwPngScene(host.view());
 api.settings();
 const width=396,height=274,camera={x:102.1,y:56.3,zoom:15.65};
 const frame=(options={})=>api.nwComposePresentation(scene,{width,height,camera,...options});
 const context=()=>Object.assign(createCanvas(width,height),{ownerDocument:doc}).getContext('2d');
 const ctx=context(),rgba=c=>sha(c.getImageData(0,0,width,height).data);
 function paint(data,options={}){
  ctx.reset();
  api.nwCameraPresentation(ctx,data,options);
  return rgba(ctx);
 }
 const full=frame(),first=paint(full);
 const atlas=api.nwAtlases.get(ctx);
 assert.equal(atlas.captures,1);
 assert.equal(paint(full),first);
 assert.equal(atlas.hits,1);
 const images={};
 for(const [name,data,options] of [
  ['disabled',full,{allowPreview:false}],
  ['noGround',frame({groundDetail:false}),{allowPreview:false}],
  ['physical',frame({mode:'physical'}),{}],
  ['busy',full,{yardUI:{busy:()=>true,frame:model=>model.items}}]
 ]){
  const fresh=context();
  api.nwRenderPresentation(fresh,data,options);
  images[name]=paint(data,options);
  assert.equal(images[name],rgba(fresh),name+' fallback differs from the full render');
  assert.equal(atlas.hits,1);
  assert.equal(atlas.captures,1);
  assert(!api.nwCameraImages.has(ctx)&&!api.nwCameraStill.has(ctx));
 }
 assert.notEqual(images.disabled,images.noGround);
 assert.notEqual(images.disabled,images.physical);
 // Warming is deferred until the preview is visible. A newer off-map pan
 // supersedes the pending job and a full redraw cancels it entirely.
 const move=x=>paint(frame({camera:{...camera,x}}),{motion:true});
 move(220);
 const task=api.nwGroundJobs.get(ctx);
 assert.equal(task.delay,64);
 assert(pending.has(task));
 move(255);
 assert(!pending.has(task)&&pending.has(api.nwGroundJobs.get(ctx)));
 assert.equal(paint(full,{allowPreview:false}),images.disabled);
 assert(!api.nwGroundJobs.has(ctx)&&!pending.size);
 assert.equal(opened(file.path).sha256,file.sha256);
 return {fixture:file.sha256,width,height,atlas:first,images,delay:task.delay};
}

// Exercise the actual worker function at its capacity boundary. Observe only
// messages so no cache implementation or eviction order is injected.
function eviction({country}){
 const jobs=[],queue=[];
 class Worker{
  constructor(source){
   const scope={postMessage:(data,transfer)=>this.onmessage({data:structuredClone(data,{transfer})})};
   new Function('self',source)(scope);
   this.scope=scope;
  }
  postMessage(data,transfer){
   jobs.push(...data.jobs.map(row=>row[0]));
   const copy=structuredClone(data,{transfer});
   queue.push(()=>this.scope.onmessage({data:copy}));
  }
 }
 const url={createObjectURL:blob=>blob.source,revokeObjectURL(){}};
 const Blob=class{constructor(parts){this.source=parts.join('')}};
 const sampler=new Function('Worker','OffscreenCanvas','URL','Blob','setTimeout','clearTimeout',
  country+';return countryPaint;')(Worker,Canvas,url,Blob,()=>{},()=>{});
 const plan={roads:[],areas:[]};
 function warm(x){
  const start=jobs.length;
  sampler.warm(plan,{camera:{x,y:0,zoom:1},width:1024,height:1024});
  while(queue.length)queue.shift()();
  return jobs.slice(start);
 }
 const first=warm(0);
 warm(1024);warm(2048);
 const requested=jobs.length;
 assert.equal(requested,192);
 assert.equal(new Set(jobs).size,requested);
 assert.equal(warm(2048).length,0);
 const missing=warm(0);
 assert.deepEqual(missing,first.slice(0,32));
 assert.equal(warm(1024).length,0);
 return {requested,evicted:missing.length,retained:requested-missing.length};
}
module.exports={fallback,eviction};
