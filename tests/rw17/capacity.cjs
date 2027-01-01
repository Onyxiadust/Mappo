// node --expose-internals tests/rw17/capacity.cjs HTML SHA256
// Real imagery, camera and canonical save bytes. No synthetic length overrides.
'use strict';
const assert=require('node:assert/strict');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2);
assert(file&&pin&&process.argv.length===4);
const input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const {nwCreateEditorHost,nwEmptyCanvas,NW_ARCHIVE_LIMITS}=new Function(prefix+
 'return {nwCreateEditorHost,nwEmptyCanvas,NW_ARCHIVE_LIMITS};'+suffix)();
const max=20*1024*1024;
assert.equal(NW_ARCHIVE_LIMITS.bytes,max);
const now=()=>'2026-12-25T00:00:00.000Z';
const workspace=x=>({schemaVersion:2,view:{camera:{x,y:0,zoom:1},fitOnLoad:false}});
const pixels=(width,height)=>({format:'rgba8',width,height,
 rgba:Buffer.alloc(width*height*4,255).toString('base64').match(/.{1,4092}/g)});
function fixture(headroom){
 const h=nwCreateEditorHost({now});
 const d=structuredClone(h.generate({preset:'small',seed:42,name:'I'}).document);
 d.formatVersion=2;d.requiredDomains=['mappo.imagery/1'];
 const buildings=d.project.world.entities.filter(e=>e.kind==='building');
 for(let i=0;i<3;i++)buildings[i].payload.imagery=pixels(1024,1024);
 const free=max-Buffer.byteLength(JSON.stringify(d));
 let best;
 for(let width=1;width<=2048;width++){
  const h=Math.floor(free*3/16/width);
  for(let height=h-8;height<=Math.min(h+1,2048);height++){
   if(width*height>1048576)continue;
   const bytes=4*Math.ceil(width*height*4/3);
   const overhead=Buffer.byteLength(',"imagery":'+JSON.stringify({format:'rgba8',width,height,rgba:[]}));
   const remaining=free-overhead-bytes-3*Math.ceil(bytes/4092)+1;
   if(remaining>=headroom&&(!best||remaining<best.remaining))best={width,height,remaining};
  }
 }
 assert(best);
 buildings[3].payload.imagery=pixels(best.width,best.height);
 d.project.world.name+='X'.repeat(best.remaining-headroom);
 const bytes=Buffer.from(JSON.stringify(d));
 assert.equal(bytes.length,max-headroom);
 return {bytes,targetId:buildings[4].id};
}
function trial(boundary){
 const {bytes,targetId}=fixture(boundary?363:313);
 let x=0;
 const create=()=>nwCreateEditorHost({now,saveWorkspace:()=>workspace(x)});
 const h=create();
 h.open(bytes);
 const save=()=>Buffer.from(h.save(workspace(x)));
 const preview=change=>h.previewCanvasAppearance({expectedRevision:h.view().revision,
  text:JSON.stringify({...nwEmptyCanvas(),...change})});
 const change={objects:[{targetId,settings:{roof:{visualHeightMetres:5}}}]};
 const plain=Buffer.from(h.save());
 assert.equal(plain.length,bytes.length);
 assert.equal(save().length,plain.length+91);
 // Keep a real Redo branch while attempting an edit that will not fit.
 const small=preview({defaults:{lighting:{intensity:0.25}}});
 h.applyMove(small,[]);
 h.undo();
 const before=h.view(),history=h.history();
 assert.equal(history.redo,1);
 const review=preview(change);
 assert.equal(review.appearance.archiveDeltaBytes,272);
 assert.equal(max-plain.length-review.appearance.archiveDeltaBytes,boundary?91:41);
 // A camera change after Review must be measured at Apply.
 if(boundary)x=-1;
 const savedBefore=save(),wouldWrite=savedBefore.length+review.appearance.archiveDeltaBytes;
 assert.equal(wouldWrite,max+(boundary?1:50));
 assert.throws(()=>h.applyMove(review,[]),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED'&&/archive|output/i.test(e.message));
 assert.equal(h.view(),before);
 assert.deepEqual(h.history(),history);
 assert(savedBefore.equals(save()));
 h.redo();h.undo();
 assert(savedBefore.equals(save()));
 if(!boundary){
  // An unmounted caller can still explicitly use the plain document.
  const control=nwCreateEditorHost({now});
  const initial=control.open(bytes);
  const r=control.previewCanvasAppearance({expectedRevision:initial.revision,
   text:JSON.stringify({...nwEmptyCanvas(),...change})});
  control.applyMove(r,[]);
  assert.equal(control.save().length,max-41);
  assert.throws(()=>control.save(workspace(0)),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
  return {wouldWrite,refused:true,redoPreserved:true,plainHeadroom:41};
 }
 x=0;
 h.applyMove(preview(change),[]);
 assert.equal(h.history().undo,1);
 assert.equal(h.history().redo,0);
 const saved=save();
 assert.equal(saved.length,max);
 assert.equal(h.save().length,max-91);
 assert.equal(h.view().document.workspace,undefined);
 h.undo();
 assert(plain.equals(h.save()));
 const reverted=h.view(),retained=h.history();
 x=-1;
 assert.throws(()=>h.redo(),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
 assert.equal(h.view(),reverted);
 assert.deepEqual(h.history(),retained);
 x=0;
 h.redo();
 assert(saved.equals(save()));
 const reopened=create();
 reopened.open(saved);
 assert.deepEqual(reopened.view().document.workspace,workspace(0));
 assert.equal(reopened.view().document.canvas.objects[0].settings.roof.visualHeightMetres,5);
 assert(saved.equals(reopened.save(workspace(0))));
 return {wouldWrite,refused:true,exactFit:saved.length,redoPreserved:true,reopened:sha(saved)};
}
function physical(){
 // A plain move already has canonical physical bytes. Its combined bounds
 // must still validate the same export camera before a revision is visible.
 let zoom=0;
 const h=nwCreateEditorHost({now,saveWorkspace:()=>({...workspace(0),
  view:{camera:{x:0,y:0,zoom},fitOnLoad:false}})});
 const old=h.generate({preset:'small',name:'Move',seed:42});
 const b=old.document.project.world.entities.find(e=>e.kind==='building');
 const commit=()=>{
  const r=h.previewMove({targetId:b.id,dx:0,dy:1});
  h.applyMove(r,r.effects.map(e=>e.id));
 };
 assert.throws(commit,e=>e.diagnostic?.code==='INVALID_INPUT'&&/camera/.test(e.message));
 assert.equal(h.view(),old);
 assert.equal(h.history().undo,0);
 zoom=1;
 commit();
 const moved=h.view().document.project;
 h.undo();
 assert.deepEqual(h.view().document.project,old.document.project);
 h.redo();
 assert.deepEqual(h.view().document.project,moved);
 return {rejectedInvalidCamera:true,replayed:true};
}
const incident=trial(false),boundary=trial(true),move=physical();
assert.equal(opened(file).sha256,pin);
console.log(JSON.stringify({sha256:pin,max,incident,boundary,move}));
