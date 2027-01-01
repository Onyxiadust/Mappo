// node --expose-internals tests/batch03/history.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2);
assert(file&&pin&&process.argv.length===4);
const input=opened(file);
assert.equal(input.sha256,pin,'Unverified editor');
const {prefix,suffix}=select(input).cuts;
const {nwCreateEditorHost,nwCreatePublicApi,nwCreateScatterSource,nwCreateScatterDraft}=new Function(prefix+
 'return {nwCreateEditorHost,nwCreatePublicApi,nwCreateScatterSource,nwCreateScatterDraft};'+suffix)();
function create(){
 let n=0;
 const host=nwCreateEditorHost({now:()=> '2026-12-25T00:00:00.000Z',entropy:()=>String(++n).padStart(32,'0')});
 const {api}=nwCreatePublicApi({
  view:()=>host.view(),getHistory:()=>host.history(),getWork:()=>host.attemptWork(),
  requestGenerate:q=>host.generate(q),requestOpen:bytes=>host.open(bytes),requestSave:workspace=>host.save(workspace),
  requestReview:({operation,...request})=>{assert.equal(operation,'scatter-edit');return host.previewScatter(request);},
  isReviewCurrent:r=>host.isReviewCurrent(r),requestApply:(r,ids)=>host.applyMove(r,ids),requestHistory:step=>host[step]()
 });
 api.world.generate({preset:'small',name:'UItest',seed:42,replace:true});
 return {host,...api};
}
function source(radius=35,kind='pine',x=-32,y=45){
 const s=nwCreateScatterSource('grove-1','Grove 1');
 s.variants[1].appearance.key=kind;
 if(radius)s.operations.push({key:'op-1',mode:'paint',shape:{kind:'stroke',points:[{x,y}],radius}});
 return s;
}
function preview(h,...sources){
 const text=JSON.stringify({format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],sources});
 return h.edit.previewScatter({text,expectedRevision:h.host.view().revision});
}
function apply(h,...sources){
 const r=preview(h,...sources);
 h.edit.apply(r.reviewId,[]);
 return r.scatter;
}

// Keep the same seed and fixed save time throughout so a full archive
// comparison detects any change to a saved field, including the preset.
const brushes=[
 // Batch 09 stores zero turns for new spruces. This fixture saves 34 bytes.
 {name:'plants',brush:source(24,'pine',40,35),plants:16,rocks:0,bytes:1978},
 {name:'mixed',brush:source(35,'rock'),plants:23,rocks:11,bytes:4077}
];
const unchanged=/leave the map unchanged/;
function refused(h,reason,...sources){
 const owner=h.host.view(),history=h.edit.history(),archive=h.world.exportArchive();
 assert.equal(history.redo,1);
 assert.throws(()=>preview(h,...sources),e=>e.diagnostic?.code==='INVALID_INPUT'&&reason.test(e.message));
 assert.equal(h.host.view(),owner);
 assert.deepEqual(h.edit.history(),history);
 assert.equal(h.world.exportArchive(),archive);
}
for(const {name,brush} of brushes){
 test('UI-02 '+name+' empty, tiny, invalid and duplicate requests preserve real Redo',()=>{
  const h=create(),initial=h.world.exportArchive();
  apply(h,brush);
  const first=h.world.exportArchive();
  assert.notEqual(first,initial);
  h.edit.undo();
  assert.equal(h.world.exportArchive(),initial);
  refused(h,unchanged);
  refused(h,unchanged,source(.01));
  refused(h,/brush radius/,source(-1));
  h.edit.redo();
  assert.equal(h.world.exportArchive(),first);
  // Undo the second paint so the first stroke is now an exact repeat.
  const extra={...source(25,'pine',-160,45),key:'grove-2',name:'Grove 2'};
  const prior=h.host.view().document.scatter?.sources??[];
  assert(apply(h,...prior,extra).planted>0);
  const second=h.world.exportArchive();
  assert.notEqual(second,first);
  h.edit.undo();
  assert.equal(h.world.exportArchive(),first);
  refused(h,unchanged,brush);
  h.edit.redo();
  assert.equal(h.world.exportArchive(),second);
 });
}

function savedSources(h){
 // The editor's source selector is populated by this draft after Reload.
 const draft=nwCreateScatterDraft({view:()=>h.host.view()});
 draft.load();
 return draft.state.sources;
}
test('UI-02 a reusable unpainted source is a visible, undoable change',()=>{
 const h=create(),initial=h.world.exportArchive(),preset=source(0);
 apply(h,brushes[0].brush);
 h.edit.undo();
 refused(h,unchanged);
 refused(h,unchanged,source(.01));
 const review=apply(h,preset),archive=h.world.exportArchive();
 assert.equal(review.sources,1);
 assert.equal(review.planted,0);
 assert.equal(review.instances,0);
 assert.equal(review.historyBytes,710);
 const {undo,redo,bytes}=h.edit.history();
 assert.deepEqual({undo,redo,bytes},{undo:1,redo:0,bytes:710});
 assert.deepEqual(savedSources(h),[preset]);
 assert.deepEqual(JSON.parse(archive).scatter.sources,[preset]);
 h.edit.undo();
 assert.deepEqual(savedSources(h),[]);
 assert.equal(h.world.exportArchive(),initial);
 h.edit.redo();
 assert.equal(h.world.exportArchive(),archive);
 h.world.importArchive({text:archive,replace:true});
 assert.deepEqual(savedSources(h),[preset]);
 assert.equal(h.world.exportArchive(),archive);
});
test('UI-02 an empty saved grove can be inspected without spending a zero work charge',()=>{
 const h=create(),preset=source(0);
 apply(h,brushes[0].brush);
 h.edit.undo();
 apply(h,preset);
 const inspect=()=>{
  const before=h.host.view(),history=h.edit.history();
  const inspection=h.world.inspectScatter({sourceKey:preset.key});
  assert.deepEqual(inspection.instances,[]);
  assert.equal(inspection.summary.sources,1);
  assert.equal(inspection.summary.instances,0);
  assert(inspection.work.success&&inspection.work.spent>0);
  assert.equal(h.host.view(),before);
  assert.deepEqual(h.edit.history(),history);
 };
 inspect();
 h.edit.undo();
 assert.throws(()=>h.world.inspectScatter({sourceKey:preset.key}),/Unknown distribution source/);
 h.edit.redo();
 inspect();
 h.world.importArchive({text:h.world.exportArchive(),replace:true});
 inspect();
});

// Add then remove distinct unpainted sources. The full window now ends at
// the identical empty map. Measure the oldest entry before any eviction.
function fillWindow(h){
 const {limit}=h.edit.history(),initial=h.world.exportArchive();
 assert.equal(limit,32);
 let oldest;
 for(let i=0;i<limit;i+=2){
  const preset={...source(0),name:'Grove '+String.fromCharCode(65+i/2)};
  apply(h,preset);
  if(i===0)oldest={bytes:h.edit.history().bytes,preset};
  apply(h);
 }
 assert.equal(h.world.exportArchive(),initial);
 assert.equal(h.edit.history().undo,limit);
 assert.equal(h.edit.history().bytes,limit*oldest.bytes);
 return oldest;
}
for(const {name,brush,plants,rocks,bytes} of brushes){
 test('UI-03 '+name+' review charges the complete edit before history eviction',()=>{
  for(const full of [false,true]){
   const h=create(),oldest=full?fillWindow(h):null;
   const initial=h.world.exportArchive(),before=h.edit.history();
   const r=preview(h,brush);
   assert.deepEqual(h.edit.history(),before);
   assert.equal(h.world.exportArchive(),initial);
   h.edit.apply(r.reviewId,[]);
   const archive=h.world.exportArchive(),after=h.edit.history(),doc=JSON.parse(archive);
   assert.equal(r.scatter.planted,plants);
   assert.equal(r.scatter.instances,rocks);
   const rows=doc.canvas.decorations;
   assert.equal(rows.length,plants);
   const props=doc.scatter?h.world.inspectScatter({sourceKey:brush.key}).instances:[];
   assert.equal(props.length,rocks);
   assert(props.every(p=>p.appearance.key==='rock'));
   assert.equal(new Set([...rows,...props].map(p=>p.x+','+p.y)).size,plants+rocks);
   const net=after.bytes-before.bytes,evicted=oldest?.bytes??0;
   console.log(JSON.stringify({name,plants,rocks,window:before.undo,review:r.scatter.historyBytes,
    before:before.bytes,after:after.bytes,net,evicted,charged:net+evicted}));
   assert.equal(after.undo,full?before.limit:1);
   assert.equal(after.redo,0);
   assert.equal(net+evicted,bytes);
   assert.equal(r.scatter.historyBytes,net+evicted);
   h.edit.undo();
   assert.equal(h.world.exportArchive(),initial);
   h.edit.redo();
   assert.equal(h.world.exportArchive(),archive);
   if(full){
    // A full rewind must stop immediately after the single evicted add.
    for(let i=0;i<before.limit;i++)h.edit.undo();
    assert.equal(h.edit.history().undo,0);
    assert.deepEqual(savedSources(h),[oldest.preset]);
   }
  }
 });
}
