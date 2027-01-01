// node --expose-internals tests/rdg10/brush.cjs HTML SHA256 wild|harvest
// Reproduce the RDG-09 field measurements on the editor shipped in this HTML.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');

// Batch 09 rounds derived grove poses to eight decimals and faces new spruces north.
// Archive digests use the fixture's original timestamp. Wildmere's mixed and
// pure transactions exceeded Review in RDG-08, so their expected results were
// computed with that build's placement and native writer individually.
const fixtures={
 wild:{
  path:'../rw15/Wildmere-RW-14.mappo.json',
  sha256:'81380593cc49229a814db825fd8a045666b44cb5a40df427d2947da3eea715e5',
  normalized:'e47f38cc0ae7c23610d3af5b18c7eba929328f50029b4f8bdbd63ebea45b0156',
  stored:5416,records:5755,capacity:9305,live:89,
  centers:[[-70,160],[-160,160]],branch:[-250,160],
  mixed:{plants:[9,20],slots:[20,23],rocks:[7,12],
   end:'8d6e4f14bc63db571d7ea8f30f2df7999f93627b7a5ac52a651ef74517f827c7'},
  plants:{plants:[15,31],
   end:'c908b112d1d506e19fadc93fc46e1e1aa9e468111ae058dd6de99d81b8a89e10'},
  rock:{rocks:[26,35],history:23790,
   end:'d300f2192c5298d60f8bd4dee5753903d77a9383dec84a63dae4af6ea22bb171'}
 },
 harvest:{
  path:'../rrs/fixtures/Harvest-Lanes-RDA-12E.mappo.json',
  sha256:'a68587aea3dec5b55c70557c3f68c22ab48eb0d149408cfa68a9054a86d2e7b2',
  normalized:'a6db89375aea4930e7a1a947853e34123f27b7ebe69f8f518630b1fc505f2046',
  stored:416,records:813,capacity:9323,live:0,
  centers:[[70,-237],[148,-237],[226,-237],[304,-237],[304,-157],[226,-157]],branch:[148,-157],
  mixed:{plants:[12,16,19,21,20,21],slots:[20,20,22,23,20,25],rocks:[5,11,12,5,15,11],
   history:1078083,end:'27959b332413742a4692dd21ffaa6b253e4eaba9f340045a184a954d550e2a42'},
  plants:{plants:[15,25,27,25,29,28],
   history:1077450,end:'0cce33e11200b3026b4c38d9c7cdb4ab46b67b7fac62757d2889abb90544d1c3'},
  rock:{rocks:[21,29,36,28,37,38],
   history:9899,end:'bbd6811c96a4dcc3584cb92ae8ad51457eecbd957c157d5daa22040d24a420c2'}
 }
};

function load(file,pin,name){
 const input=opened(file),fixture=fixtures[name];
 assert.equal(input.sha256,pin,'Unverified editor');
 const {prefix,suffix}=select(input).cuts;
 const api=new Function(prefix+`return {
  nwCreateEditorHost,nwCreateStructureMeter,nwCreateScatterSource,nwEvaluateScatter,nwScatterPresetSummary,
  nwEmptyProject,nwEmptyCanvas,nwEncodeNativeDocument,nwAppearanceDocumentCapabilities,nwHistoryStorage,nwPackFluentHistoryBytes
 };`+suffix)();
 const map=opened(join(__dirname,fixture.path));
 assert.equal(map.sha256,fixture.sha256);
 const stamp=JSON.parse(map.bytes).savedAt;
 function open(bytes){
  const host=api.nwCreateEditorHost({now:()=>stamp});
  host.open(bytes);
  return host;
 }
 const normalized=Buffer.from(open(map.bytes).save());
 assert.equal(sha(normalized),fixture.normalized,'Opening the historical fixture changed');
 return {api,fixture,open,normalized};
}

const key='audit';
const source=doc=>doc.scatter?.sources.find(s=>s.key===key);
const empty=()=>({format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],sources:[]});
function brush(api,doc,mode,i,[x,y]){
 const state=structuredClone(doc.scatter??empty());
 let s=source(doc);
 if(!s){
  s=api.nwCreateScatterSource(key,'Audit brush');
  const rock={key:'rock',weight:2,appearance:{kind:'builtin',key:'rock'},
   scale:{min:.8,max:1.2},rotationDegrees:{min:0,max:360}};
  if(mode==='rock')s.variants=[rock];
  if(mode==='mixed')s.variants.push(rock);
  state.sources.push(s);
 }else s=state.sources.find(row=>row.key===key);
 s.operations.push({key:'paint-'+(i+1),mode:'paint',shape:{kind:'stroke',points:[{x,y}],radius:34}});
 return state;
}
module.exports={load,brush};

function exercise({api,fixture:f,open,normalized},mode){
 const host=open(normalized),reference=f[mode],n=f.centers.length;
 const review=state=>host.previewScatter({text:JSON.stringify(state),expectedRevision:host.view().revision});
 const evaluate=(doc,state=doc.scatter,slots)=>state?
  api.nwEvaluateScatter(state,doc.project,api.nwCreateStructureMeter(),doc.palette??null,slots).instances:[];
 const records=doc=>api.nwScatterPresetSummary(doc,api.nwCreateStructureMeter()).combinedRecords;
 const blank={undo:0,redo:0,limit:32,bytes:0,byteLimit:16*1024*1024};
 assert.deepEqual(host.history(),blank);
 assert.equal(sha(host.save()),f.normalized);
 const initial=host.view().document;
 assert.equal(initial.canvas.decorations.length,f.stored);
 assert.equal(records(initial),f.records);
 assert.equal(evaluate(initial).length,f.live);
 const peaks={review:0,apply:0,undo:0,redo:0};
 function work(stage){
  const replay=stage==='undo'||stage==='redo';
  const report=replay?host.historyWork():host.attemptWork()[stage];
  assert.equal(report.success,true,stage);
  if(replay)assert.equal(report.direction,stage);
  assert.equal(report.limit,stage==='review'?2000000:4000000);
  assert(Number.isSafeInteger(report.spent)&&report.spent>0&&report.spent<=report.limit);
  peaks[stage]=Math.max(peaks[stage],report.spent);
 }
 const states=[f.normalized],charges=[0],lengths=[normalized.length];
 let live=f.live,count=f.records;
 function stroke(i){
  const prior=host.view(),doc=prior.document,before=host.history();
  const state=brush(api,doc,mode,i,f.centers[i]);
  const r=review(state),metrics=r.scatter;
  assert.equal(host.view(),prior);
  assert.deepEqual(host.history(),before);
  assert(Object.isFrozen(r.grove)&&Object.isFrozen(r.grove.canvas.decorations));
  assert.deepEqual(r.scatterState,state);
  const cells=new Map(),raw=evaluate(doc,state,cells);
  const trees=raw.filter(t=>t.sourceKey===key&&t.appearance.key!=='rock');
  const priorSlots=new Set(source(doc)?.suppressed??[]);
  const fresh=[...(cells.get(key)??[])].filter(id=>!priorSlots.has(id));
  assert.equal(fresh.length,reference.slots?.[i]??0);
  assert.equal(trees.length,reference.plants?.[i]??0);
  if(mode==='mixed')assert(trees.every(t=>fresh.includes(t.id)));
  host.applyScatter(r,[]);
  work('review');work('apply');
  const next=host.view().document,after=host.history(),saved=host.save();
  const rows=next.canvas.decorations.slice(doc.canvas.decorations.length);
  const liveRows=evaluate(next);
  assert.deepEqual(r.grove.canvas,next.canvas);
  assert.deepEqual(r.grove.scatter,next.scatter);
  assert.deepEqual(next.project,initial.project);
  assert.deepEqual(next.canvas.decorations.slice(0,doc.canvas.decorations.length),doc.canvas.decorations);
  assert.deepEqual(rows.map(t=>[t.x,t.y,t.kind]),trees.map(t=>[t.x,t.y,t.appearance.key==='pine'?'spruce':'oak']));
  assert.deepEqual(liveRows,raw.filter(t=>!trees.includes(t)),'A prop moved or a live tree escaped conversion');
  if(mode==='plants')assert.deepEqual(next.scatter,doc.scatter);
  else assert.deepEqual(source(next).suppressed,[...priorSlots,...fresh]);
  live+=reference.rocks?.[i]??0;
  // One state if absent, one source, the original variants and one operation
  // per stroke. Every consumed mixed slot remains charged, even if blocked.
  const overhead=mode==='plants'?0:1+(i===0?1+(mode==='mixed'?3:1)+Number(!doc.scatter):0);
  count+=rows.length+fresh.length+overhead;
  assert.equal(liveRows.length,live);
  assert.equal(records(next),count);
  assert.equal(metrics.instances,live);
  assert.equal(metrics.planted,rows.length);
  assert.equal(metrics.jointSummary.combinedRecords,count);
  assert.equal(metrics.capacity,f.capacity);
  assert.equal(metrics.archiveDeltaBytes,saved.length-lengths[i]);
  assert(metrics.historyBytes>0);
  assert.deepEqual(after,{...blank,undo:i+1,bytes:charges[i]+metrics.historyBytes});
  assert(after.bytes<=after.byteLimit);
  states.push(sha(saved));charges.push(after.bytes);lengths.push(saved.length);
 }
 for(let i=0;i<n;i++)stroke(i);
 assert.equal(states[n],reference.end,'Changed brush placement or archive');
 if(mode==='rock')assert.equal(charges[n],reference.history);
 else if(reference.history)assert(charges[n]*5<reference.history,mode+' retained '+charges[n]+' of '+reference.history);
 const reopen=open(host.save());
 assert.deepEqual(reopen.history(),blank);
 assert.equal(sha(reopen.save()),states[n]);
 const invalid=e=>e.diagnostic?.code==='INVALID_INPUT';
 function replay(direction,index){
  host[direction]();work(direction);
  assert.equal(sha(host.save()),states[index],direction+' archive at '+index);
  assert.deepEqual(host.history(),{...blank,undo:index,redo:n-index,bytes:charges[n]});
 }
 function reject(){
  const view=host.view(),history=host.history();
  function intact(){
   assert.equal(host.view(),view);
   assert.deepEqual(host.history(),history);
  }
  assert.throws(()=>review(view.document.scatter??empty()),e=>invalid(e)&&e.message.includes('unchanged'));
  intact();
  const state=brush(api,view.document,mode,n-1,f.centers[n-1]);
  const canceled=review(state);
  host.cancelMove();intact();
  assert.throws(()=>host.applyScatter(canceled,[]),e=>e.diagnostic?.code==='STALE_REVIEW');
  intact();
  const denied=review(state);
  assert.throws(()=>host.applyScatter(denied,['unauthorized']),invalid);
  intact();
 }
 for(let i=n-1;i>=0;i--){
  replay('undo',i);
  if(i===n-1)reject();
 }
 assert.throws(()=>host.undo(),invalid);
 for(let i=1;i<=n;i++)replay('redo',i);
 assert.throws(()=>host.redo(),invalid);
 const report={mode,history:charges[n],previous:reference.history,charges:charges.slice(),stored:host.view().document.canvas.decorations.length,
  records:count,live,archiveGrowth:lengths[n]-lengths[0],replayed:n,peaks};
 if(mode==='mixed'){
  replay('undo',n-1);
  const state=brush(api,host.view().document,mode,n-1,f.branch);
  const r=review(state);
  assert.equal(host.history().redo,1);
  host.applyScatter(r,[]);
  work('review');work('apply');
  // Redo's private bytes are no longer retained. The quote is incremental
  // against the surviving Undo stack, without any abandoned-branch credit.
  const bytes=charges[n-1]+r.scatter.historyBytes;
  assert.deepEqual(host.history(),{...blank,undo:n,bytes});
  const fork=host.save();
  assert.notEqual(sha(fork),states[n]);
  assert.equal(fork.length-lengths[n-1],r.scatter.archiveDeltaBytes);
  assert.throws(()=>host.redo(),invalid);
  states[n]=sha(fork);charges[n]=bytes;
  replay('undo',n-1);replay('redo',n);
  assert.equal(sha(open(fork).save()),states[n]);
  report.branchBytes=bytes;
 }
 return report;
}

// Exercise the real 32-entry cutoff on a small map. Reconstruct the two raw
// sections independently and count every chunk with the exhaustive walker.
function eviction({api,open,normalized}){
 const meter=()=>api.nwCreateStructureMeter();
 const spent=entries=>api.nwHistoryStorage(entries,meter(),true).bytes;
 const project=api.nwEmptyProject('a'.repeat(32),'b'.repeat(32),'Wooded lanes');
 const canvas={...api.nwEmptyCanvas(),decorations:Array.from({length:200},(_,i)=>({
  kind:'shrub',x:i*3,y:300,points:[],size:1,turn:0,scale:1
 }))};
 const stamp=JSON.parse(normalized).savedAt;
 const doc={format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),
  appVersion:'0.4.0-dev',createdAt:stamp,savedAt:stamp,project,canvas};
 const host=open(api.nwEncodeNativeDocument(api.nwAppearanceDocumentCapabilities(doc,meter())));
 const opening=host.save(),endpoints=[sha(opening)],entries=[];
 function sections(saved){
  const {canvas,scatter}=JSON.parse(Buffer.from(saved));
  return new TextEncoder().encode(JSON.stringify({canvas,scatter:scatter??null}));
 }
 let before=sections(opening);
 let retained=0,removed=0;
 for(let i=0;i<33;i++){
  const prior=host.view(),state=brush(api,prior.document,'mixed',i,[50*i,0]);
  state.sources[0].operations[i].shape.radius=21;
  const r=host.previewScatter({text:JSON.stringify(state),expectedRevision:prior.revision});
  assert(r.scatter.planted>0,'Expected plant rows at stroke '+i);
  host.applyScatter(r,[]);
  const saved=host.save(),after=sections(saved),previous=entries.at(-1)?.packedBrush;
  const pair=api.nwPackFluentHistoryBytes(before,after,previous?[previous]:[],meter());
  before=after;
  entries.push({themeEdit:true,packedBrush:pair,bytes:0});
  const full=spent(entries);
  assert.equal(r.scatter.historyBytes,full-retained,'Incorrect incremental quote at '+i);
  if(entries.length>32)entries.shift();
  retained=spent(entries);
  assert.equal(host.history().bytes,retained);
  assert.equal(host.history().undo,entries.length);
  assert.equal(host.history().redo,0);
  endpoints.push(sha(saved));
  removed=full-retained;
 }
 assert(removed>0);
 function replay(direction,index){
  host[direction]();
  assert.equal(sha(host.save()),endpoints[index]);
  assert.equal(host.history().bytes,retained);
  assert.equal(host.history().undo,index-1);
  assert.equal(host.history().redo,33-index);
 }
 for(let i=32;i>=1;i--)replay('undo',i);
 assert.throws(()=>host.undo(),e=>e.diagnostic?.code==='INVALID_INPUT');
 for(let i=2;i<=33;i++)replay('redo',i);
 assert.throws(()=>host.redo(),e=>e.diagnostic?.code==='INVALID_INPUT');
 return {mode:'eviction',retained,removed,replayed:32};
}

if(require.main===module){
 const [file,pin,name]=process.argv.slice(2);
 assert(process.argv.length===5&&['wild','harvest'].includes(name));
 const setup=load(file,pin,name);
 for(const mode of ['mixed','plants','rock']){
  console.log(JSON.stringify({name,sha256:pin,...exercise(setup,mode)}));
 }
 if(name==='harvest')console.log(JSON.stringify({name,sha256:pin,...eviction(setup)}));
 assert.equal(opened(file).sha256,pin);
}
