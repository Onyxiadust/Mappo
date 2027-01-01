// node --expose-internals tests/rdg07/storage.cjs HTML SHA256
// Exercise the actual editor reader, writer and history with dormant edits.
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
const api=new Function(prefix+`return {
 nwCreateEditorHost,nwCreateStructureMeter,nwEmptyProject,nwAppearanceDocumentCapabilities,
 nwEncodeNativeDocument,nwEmptyCanvas,nwValidateCanvas,nwWorldCapacity
};`+suffix)();
const now=()=> '2026-12-25T00:00:00.000Z';
const project=api.nwEmptyProject('a'.repeat(32),'b'.repeat(32),'Decoration storage');
const base={...api.nwEmptyCanvas(),decorationDensity:0};
const well={kind:'townwell',x:10,y:20,variant:0,size:2.98,turn:0,scale:1,points:[]};
const shrub={kind:'shrub',x:40,y:20,size:1,turn:0,scale:1,points:[]};
const slot=i=>({source:'v1:square:'+i+':0:0:townwell',origin:i.toString(16).padStart(32,'0')});
const changed={...slot(1),replacement:well};
const hidden=slot(2);
const densityOff={...base,decorationEdits:[changed,hidden],decorations:[{...well,independent:true}]};
const utf8=value=>new TextEncoder().encode(JSON.stringify(value));
function archive(canvas){
 const doc={format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',
  createdAt:now(),savedAt:now(),project,canvas};
 return api.nwEncodeNativeDocument(api.nwAppearanceDocumentCapabilities(doc,api.nwCreateStructureMeter()));
}
function open(bytes){
 const h=api.nwCreateEditorHost({now});
 h.open(bytes);
 return h;
}
function preview(h,canvas){
 return h.previewCanvasAppearance({expectedRevision:h.view().revision,text:JSON.stringify(canvas)});
}
function count(canvas){
 return api.nwValidateCanvas(canvas,project).summary.combinedRecords;
}
const initial=archive(base);

test('each removal, replacement and independent addition costs one slot even at density zero',()=>{
 assert.equal(count(base),1);
 assert.equal(count({...base,decorationEdits:[hidden]}),2);
 assert.equal(count({...base,decorationEdits:[changed]}),2);
 assert.equal(count(densityOff),4);
 const h=open(initial),before=h.view(),r=preview(h,densityOff);
 assert.deepEqual(r.appearance.changedScopes,['decorations']);
 assert.equal(h.view(),before);
 assert.equal(h.history().bytes,0);
 h.applyMove(r,[]);
 const doc=h.view().document,saved=h.save();
 assert.deepEqual(doc.canvas,densityOff);
 assert.deepEqual(doc.project,before.document.project);
 assert.equal(r.appearance.archiveDeltaBytes,saved.length-initial.length);
 assert.equal(r.appearance.canonicalBytes,utf8(doc.canvas).length);
 assert.equal(h.history().bytes,utf8(base).length+utf8(doc.canvas).length);
 assert.equal(h.history().undo,1);
 assert.equal(sha(open(saved).save()),sha(saved));
 h.undo();assert.equal(sha(h.save()),sha(initial));
 h.redo();assert.equal(sha(h.save()),sha(saved));
});

test('editing a dormant source twice charges one slot and reuses the shared history snapshot',()=>{
 const h=open(initial);
 const a={...base,decorationEdits:[changed]},b={...base,decorationEdits:[slot(1)]};
 h.applyMove(preview(h,a),[]);
 const prior=h.save();
 const r=preview(h,b);
 assert.deepEqual(r.appearance.changedScopes,['decorations']);
 h.applyMove(r,[]);
 assert.equal(count(h.view().document.canvas),2);
 assert.equal(h.history().bytes,utf8(base).length+utf8(a).length+utf8(b).length);
 h.undo();assert.equal(sha(h.save()),sha(prior));
 assert.throws(()=>preview(h,a),/No appearance change/);
 h.redo();assert.deepEqual(h.view().document.canvas,b);
});

test('legacy frozen lists, active independent rows and automatic plateau shrubs remain distinct',()=>{
 const plateau={...hidden,source:'v1:plateau:e:1:1:0:-4:8:0:shrub',replacement:shrub};
 for(const c of [
  {...base,landscapeEdited:true,decorations:[well,shrub]},
  {...base,decorationDensity:100,decorations:[shrub,{...well,independent:true}]},
  {...base,decorationEdits:[plateau]},
  {...api.nwEmptyCanvas(),decorationEdits:[hidden]}
 ]){
  const bytes=archive(c),h=open(bytes);
  assert.deepEqual(h.view().document.canvas,c);
  assert.equal(sha(h.save()),sha(bytes));
 }
});

test('malformed opens and reviews leave the accepted map, history and Redo intact',()=>{
 const h=open(initial);
 h.applyMove(preview(h,densityOff),[]);
 const next=h.save();
 h.undo();
 const before=h.view(),history=h.history();
 const edits=(...decorationEdits)=>({...base,decorationEdits});
 const replace=replacement=>edits({...changed,replacement});
 for(const [label,canvas] of Object.entries({
  empty:edits(),missingOrigin:edits({source:hidden.source}),missingSource:edits({origin:hidden.origin}),
  unknown:edits({...hidden,action:'delete'}),duplicate:edits(hidden,hidden),
  conflicting:edits(changed,{...hidden,source:changed.source}),
  short:edits({...hidden,origin:'0'}),upper:edits({...hidden,origin:'A'.repeat(32)}),
  unversioned:edits({...hidden,source:'square:0:townwell'}),
  control:edits({...hidden,source:'v1:square:\n:townwell'}),
  long:edits({...hidden,source:'v1:square:'+'0'.repeat(512)+':townwell'}),
  unknownKind:edits({...hidden,source:'v1:square:0:missing'}),
  planted:edits({...hidden,source:'v1:woods:0:shrub'}),
  mismatched:replace(shrub),nullReplacement:replace(null),unknownField:replace({...well,typo:true}),
  invalidSize:replace({...well,size:1}),invalidStyle:replace({...well,variant:3}),
  invalidPoint:replace({...well,x:100001}),invalidShape:replace({...well,points:[{x:0,y:0}]}),
  independentReplacement:replace({...well,independent:true}),
  independentPlant:{...base,decorations:[{...shrub,independent:true}]},
  falseMarker:{...base,decorations:[{...well,independent:false}]},
  frozen:{...base,landscapeEdited:true,decorationEdits:[hidden]}
 })){
  // Bypass the writer to send invalid input through the import boundary.
  const document=JSON.parse(new TextDecoder().decode(initial));
  document.canvas=canvas;
  const invalid=e=>['INVALID_INPUT','UNSUPPORTED_CAPABILITY'].includes(e.diagnostic?.code);
  assert.throws(()=>h.open(utf8(document)),invalid,label+' open');
  assert.throws(()=>preview(h,canvas),invalid,label+' review');
  assert.equal(h.view(),before,label);
  assert.deepEqual(h.history(),history,label);
 }
 h.redo();assert.equal(sha(h.save()),sha(next));
});

test('the sparse list respects shared capacity and the existing per-array maximum',()=>{
 const limit=api.nwWorldCapacity(project.world).entities;
 assert.equal(limit,9216);
 const decorationEdits=Array.from({length:limit-2},(_,i)=>slot(i));
 const canvas={...base,decorations:[well],decorationEdits};
 assert.equal(count(canvas),limit);
 decorationEdits.push(slot(limit-2));
 assert.throws(()=>count(canvas),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED'&&/combined appearance/.test(e.message));
 decorationEdits.push(slot(limit-1),slot(limit));
 assert.throws(()=>count(canvas),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED'&&/array allowance/.test(e.message));
});
