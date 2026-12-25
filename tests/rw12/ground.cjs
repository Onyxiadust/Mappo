// Exercise the compiled worker with an actual structured clone and real Canvas2D surfaces.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {createCanvas,Path2D,DOMMatrix,ImageData}=require('@napi-rs/canvas');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const {transitions}=require('../rco05/habitat-render.cjs');
const archived=process.argv[3];
assert([undefined,'--rw12','--rw13','--rw14'].includes(archived));
assert.equal(process.argv.length,archived?4:3);
const ref=archived==='--rw12'?require('./reference.json'):
 archived==='--rw13'?require('../rw13/reference.json'):
 archived==='--rw14'?require('../rw14/reference.json'):require('../../scripts/development/current-preview.cjs').currentPreview().reference;
const input=opened(process.argv[2]);
if(archived)assert.equal(ref.milestone,'RW-'+archived.slice(4));
assert.equal(input.sha256,ref.sha256);
assert.equal(input.bytes.length,ref.bytes);
const {prefix,suffix}=select(input).cuts;
const doc={createElement(){return createCanvas(1,1)}};
function Canvas(w,h){
 const c=createCanvas(w,h);
 c.transferToImageBitmap=()=>({width:c.width,height:c.height,rgba:sha(c.getContext('2d').getImageData(0,0,c.width,c.height).data)});
 return c;
}
const worker={postMessage(msg){this.result=msg}};
const api=new Function('document','self','Path2D','DOMMatrix','ImageData','OffscreenCanvas',
 prefix+'return {nwCreateEditorHost,nwPngScene,nwComposePresentation,nwMountPreview,nwScatterPresentation,nwWoodSets,r20Field,r20Paint,settings(a,d){countryCoverage=a;vergeDensity=d}};'+suffix
)(doc,worker,Path2D,DOMMatrix,ImageData,Canvas);
// Fernford now contains only planted vegetation. Wildmere retains rock
// scatter and exercises the worker's immutable-source cache as well.
function checkWorker(fixture){
 const file=opened(join(__dirname,'../rrs/fixtures',fixture));
 assert.equal(file.sha256,require('../rrs/maps.json').find(m=>m.file===fixture).sha256);
 const host=api.nwCreateEditorHost();
 host.open(new Uint8Array(file.bytes));
 const scene=api.nwPngScene(host.view());
 const {view}=api.nwComposePresentation(scene,{width:640,height:480,camera:{x:0,y:0,zoom:4}});
 const job=structuredClone({scene,view,coverage:75,verge:100,contours:true});
 const forest=()=>api.nwScatterPresentation(job.scene.scatter,job.scene.project,job.scene.palette,job.scene.appearance?.decorations);
 const plantedOnly=!archived&&fixture.startsWith('Fernford');
 assert(!Object.isFrozen(job.scene.project));
 if(plantedOnly){
  assert.equal(job.scene.scatter??null,null);
  assert(job.scene.appearance.decorations.some(r=>r.kind==='shrub'));
 }else assert(job.scene.scatter&&!Object.isFrozen(job.scene.scatter));
 api.nwMountPreview.mapWorker();
 function draw(id,initial){
  worker.result=null;
  worker.onmessage({data:{job:initial,restore:{id,view:job.view,w:640,h:480,a:1,d:1,shadows:[]}}});
  assert(!worker.result.error,worker.result.error);
  assert.equal(worker.result.id,id);
  return worker.result.bitmap.rgba;
 }
 const before=draw(1,job);
 assert(Object.isFrozen(job.scene.project));
 if(!plantedOnly)assert(Object.isFrozen(job.scene.scatter));
 const instance=forest();
 if(plantedOnly)assert.equal(instance.instances.length,0);
 else assert(instance.instances.length>0);
 const woods=api.nwWoodSets.get(instance.instances);
 assert(woods);
 if(!archived){
  assert(!instance.instances.some(i=>i.appearance.kind==='builtin'&&['oak','pine','shrub'].includes(i.appearance.key)));
  assert.strictEqual(woods.decorations,job.scene.appearance.decorations);
  assert([...woods.plots.values()].some(p=>p.trees.length));
 }
 assert.equal(draw(2),before);
 assert.strictEqual(forest(),instance);
 assert.strictEqual(api.nwWoodSets.get(forest().instances),woods);
 const replacement=structuredClone(job);
 assert.equal(draw(3,replacement),before);
 assert.notStrictEqual(api.nwScatterPresentation(replacement.scene.scatter,replacement.scene.project,replacement.scene.palette,replacement.scene.appearance?.decorations),instance);
 console.log('PASS worker snapshot reuse and replacement',fixture);
 return woods;
}
const woods=checkWorker('Fernford-RDA-20.mappo.json');
if(!archived)checkWorker('Wildmere-RDA-20.mappo.json');
// A long verge spans more cells than the entire field budget.
const plan={areas:[],roads:[{points:[{x:0,y:8},{x:20000,y:8}],width:2}],paths:[]};
const field=api.r20Field(plan),rows=field.tile(0,0,false);
assert(rows.length);
assert.notEqual(field.tile(0,0,true,true),rows);
assert.equal(field.tile(0,0,false),rows);
for(let i=1;i<355;i++)field.tile(i,0,false,true);
assert.equal(field.tiles.size,288);
assert.equal(field.tile(0,0,false),rows);
assert(field.tile(350,0,true));
assert.equal(field.tiles.size,288);
assert.equal(field.tile(0,0,false),rows);
assert.notEqual(field.tile(0,0,true),rows);
assert.equal(field.tiles.size,288);
assert.notEqual(api.r20Field(plan,undefined,woods),field);
const ctx=doc.createElement().getContext('2d');
const sample=api.r20Field(plan,undefined,null);
function paint(z,backgroundTile){
 api.r20Paint(ctx,plan,{width:120,height:120,camera:{x:16,y:8,zoom:z},backgroundTile},null,null,75,new Map());
 return sample.ink.get(sample.tile(0,0,true));
}
const ink=paint(5,false);
assert(ink?.tile);
assert.equal(paint(1,true),ink);
assert.equal(paint(5,false),ink);
assert.notEqual(paint(1,false),ink);
console.log('PASS visible rows and paint protected during overview, including size and detail changes');
const checks=transitions({api,digest:a=>sha(JSON.stringify(a)),paint(label,w,h,draw){
 const c=createCanvas(w,h);c.ownerDocument=doc;
 const pen=c.getContext('2d');draw(pen);
 return sha(pen.getImageData(0,0,w,h).data);
}});
assert.equal(checks.edits.length,5);
console.log('PASS fresh vs reused detail across zoom, cliff depths and edits to',checks.edits.join(', '));
