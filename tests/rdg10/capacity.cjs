// node --expose-internals tests/rdg10/capacity.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2);
assert(file&&pin&&process.argv.length===4,'Expected HTML and its reviewed SHA-256');
const input=opened(file);
assert.equal(input.sha256,pin,'Unverified editor');
const {prefix,suffix}=select(input).cuts;
const editor=new Function(prefix+`return {
 nwCreateEditorHost,nwAppearanceDocumentCapabilities,nwEncodeNativeDocument,nwCreateStructureMeter,
 nwWorldCapacity,nwEmptyProject,nwEmptyCanvas,nwValidateCanvas,nwCreateScatterSource,nwValidateScatterState,
 nwPlacementReason,nwDiagnosticExplanation,nwDiagnosticAdvice
};`+suffix)();
const ns='b'.repeat(32),id=n=>'e:'+ns+':'+n;
const now=()=> '2026-12-25T00:00:00.000Z';
const empty=()=>editor.nwEmptyProject('a'.repeat(32),ns,'Copy at capacity');
const square=x=>[{outer:[{x,y:0},{x:x+1,y:0},{x:x+1,y:1},{x,y:1}],holes:[]}];
function boundary(){
 const project=empty(),w=project.world;
 // Two parcels, one decorative building, no room except the extra slot
 // earned by copying that building. The next copy earns no further credit.
 for(const x of [0,10])w.entities.push({id:id(w.entities.length+1),origin:'authored',kind:'parcel',
  geometry:{kind:'area',polygons:square(x),z:0},payload:{role:'independent'}});
 w.entities.push({id:id(3),origin:'authored',kind:'building',
  geometry:{kind:'localArea',polygons:square(0),transform:{x:0,y:10,z:0,rotation:0}},
  payload:{functionalClass:'decorative',height:1,ports:[]}});
 for(let i=3;i<9219;i++)w.entities.push({id:id(i+1),origin:'authored',kind:'junction',
  geometry:{kind:'point',position:{x:i,y:1,z:0}},payload:{}});
 w.allocation.namespaces[0].highWater=w.entities.length;
 return editor.nwEncodeNativeDocument(editor.nwAppearanceDocumentCapabilities({
  format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',
  createdAt:now(),savedAt:now(),project},editor.nwCreateStructureMeter()));
}
function explain(message,pattern,code='RESOURCE_EXHAUSTED'){
 const diagnostic={message,code};
 assert.match(editor.nwPlacementReason(message,code),pattern);
 assert.match(editor.nwDiagnosticExplanation(diagnostic).title,pattern);
 assert.match(editor.nwDiagnosticAdvice(diagnostic),pattern);
}
test('RDG-09 exact-fit copy gains the projected credit once, with atomic refusal one over',()=>{
 const h=editor.nwCreateEditorHost({now});
 h.open(boundary());
 const world=()=>h.view().document.project.world,before=structuredClone(world());
 assert.equal(world().entities.length,9219);
 assert.deepEqual(editor.nwWorldCapacity(world()),{entities:9219,relations:10243});
 const drawn=editor.nwCreateEditorHost({now});
 drawn.open(h.save());
 const add=drawn.previewLand({operation:'building-create',minX:10,minY:10,maxX:11,maxY:11,height:1});
 drawn.applyMove(add,add.effects.map(e=>e.id));
 const control=drawn.view().document.project.world;
 assert.equal(control.entities.length,9220);
 assert.equal(control.entities.find(e=>e.id===id(9220)).payload.functionalClass,'decorative');
 const req={operation:'replicate',targetIds:[id(3)],mode:'copy',dx:10,dy:0};
 const review=h.previewReplication(req);
 assert(h.isReviewCurrent(review));
 h.applyMove(review,review.effects.map(e=>e.id));
 assert.equal(world().entities.length,9220);
 assert.deepEqual(editor.nwWorldCapacity(world()),editor.nwWorldCapacity(control));
 assert.deepEqual(editor.nwWorldCapacity(world()),{entities:9220,relations:10244});
 const wing=structuredClone(world().entities.find(e=>e.id===id(3)));
 wing.id=id(9220);wing.geometry.transform.x+=10;
 assert.deepEqual(world().entities.find(e=>e.id===wing.id),wing);
 const bytes=h.save(),after=sha(bytes),view=h.view(),history=h.history();
 assert.equal(history.undo,1);
 assert.throws(()=>h.previewReplication({...req,dx:20}),e=>{
  assert.equal(e.diagnostic?.code,'RESOURCE_EXHAUSTED');
  assert.match(e.message,/entity capacity/);
  explain(e.message,/record limit/,e.diagnostic.code);
  return true;
 });
 assert.equal(h.view(),view);
 assert.deepEqual(h.history(),history);
 assert.equal(sha(h.save()),after);
 // Undo restores geometry and relations but never recycles an allocated id.
 h.undo();
 before.allocation.namespaces[0].highWater=9220;
 assert.deepEqual(world(),before);
 h.redo();assert.equal(sha(h.save()),after);
 h.open(bytes);assert.equal(sha(h.save()),after);
});
test('Real scatter and standalone decoration array failures identify the exhausted list',()=>{
 const s=editor.nwCreateScatterSource('forest-west','Western grove');
 s.suppressed=Array.from({length:4097},(_,i)=>s.key+':'+s.seed+':'+i+':1000');
 const state={format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],sources:[s]};
 const canvas={...editor.nwEmptyCanvas(),decorations:Array(9217).fill({})};
 for(const [action,pattern] of [
  [()=>editor.nwValidateScatterState(state,empty()),/4,096 hidden and reserved cells/],
  [()=>editor.nwValidateCanvas(canvas,empty()),/entries in decorations/]
 ])assert.throws(action,e=>{explain(e.message,pattern,e.diagnostic?.code);return true;});
});
test('Review, placement and error advice distinguish limits sharing a diagnostic code',()=>{
 for(const [message,pattern] of [
  ['Artwork catalogue: combined record allowance',/record limit/],
  ['Artwork catalogue: combined decoded pixel allowance',/pixel limit/],
  ['work exhausted',/Too much to check/],
  ['history capacity exceeded',/Undo limit/],
  ['archive exceeds byte limit',/archive limit/],
  ['Native replication: copy exceeds native world relation capacity',/too many links/],
  ['Canvas appearance: combined appearance record allowance',/record limit/],
  ['Scatter: combined source allowance (operations)',/512 paint/],
  ['Scatter: array allowance (sources)',/64 forest sources/],
  ['Scatter: combined candidate allowance',/too many cells/],
  ['Scatter: derived instance allowance (source)',/4,096 brush items/],
  ['Scatter: derived instance allowance (map)',/8,192 brush items/]
 ])explain(message,pattern);
});
