// node --expose-internals tests/rdg11/crown.cjs HTML SHA256
// Add one bench at a time to the same flat city as the RDG-10 control.
// Both sides of the original record boundary must stay within budget.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2);
assert(file&&pin&&process.argv.length===4);
const input=opened(file);
assert.equal(input.sha256,pin,'Unverified editor');
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+`return {
 nwTownStage,nwCreateEditorHost,nwWorldCapacity,nwScatterPresetSummary,styledDecoration
};`+suffix)();
const fixture=opened(join(__dirname,'../fixtures/crownreach-max.generation.json'));
assert.equal(fixture.sha256,'48248bceeff9f4b838b5457be9d9037ea010f891e929eaa26d67e13160265195');
const recipe=JSON.parse(fixture.bytes);
assert.equal(recipe.settings.target,2048);
const bytes=Buffer.from(api.nwTownStage(recipe).bytes),stamp=JSON.parse(bytes).savedAt;
function open(data){
 const h=api.nwCreateEditorHost({now:()=>stamp});
 h.open(data);
 return h;
}
const host=open(bytes),base=host.view(),history=host.history();
const {project,canvas}=base.document,{world}=project;
const count=h=>api.nwScatterPresetSummary(h.view().document).combinedRecords;
assert.equal(world.name,'Crownreach Max');
assert.equal(world.entities.length,9151);
assert.equal(world.relations.length,10120);
assert.equal(world.entities.filter(e=>e.kind==='parcel').length,2048);
assert.equal(canvas.objects.length,3971);
assert.equal(canvas.decorations,undefined);
assert.deepEqual(api.nwWorldCapacity(world),{entities:13187,relations:14211});
assert.equal(count(host),9152);
assert.deepEqual(history,{undo:0,redo:0,limit:32,bytes:0,byteLimit:16777216});
assert.equal(bytes.length,6822328);
assert(bytes.equals(host.save()));

const bench=(x,y)=>({...api.styledDecoration('bench',x,y,0,0),independent:true});
const benches=Array.from({length:100},(_,i)=>bench(5*(i%10),5*Math.floor(i/10)));
const fork=[...benches.slice(0,99),bench(-10,-10)];
const expected=(n,branch=false)=>({...canvas,decorations:branch?fork:benches.slice(0,n)});
const peaks={review:0,apply:0,undo:0,redo:0},samples={...peaks};
function work(h,stage,n){
 const replay=stage==='undo'||stage==='redo';
 const m=replay?h.historyWork():h.attemptWork()[stage];
 assert(m.success&&Number.isSafeInteger(m.spent)&&m.spent>0&&m.spent<=m.limit,stage);
 if(replay)assert.equal(m.direction,stage);
 assert.equal(m.limit,stage==='review'?2000000:4000000);
 if(stage!=='review'){
  const bound=replay?3200000:3400000;
  assert(m.spent<bound,stage+' at bench count '+n+' used '+m.spent+' work (must be below '+bound+')');
 }
 peaks[stage]=Math.max(peaks[stage],m.spent);
 samples[stage]++;
 return m.spent;
}
function check(h,n,undo,redo,branch=false,retained){
 const {document}=h.view(),cost=h.history();
 if(h===host)assert.equal(document.project,project);
 assert.deepEqual(document,{...base.document,canvas:expected(n,branch)});
 assert.deepEqual(cost,{...history,undo,redo,bytes:retained??cost.bytes});
 assert(cost.bytes>0&&cost.bytes<=history.byteLimit);
 return cost.bytes;
}
function request(h,n,branch=false){
 return h.previewCanvasAppearance({expectedRevision:h.view().revision,text:JSON.stringify(expected(n,branch))});
}
function add(h,n,depth,branch=false){
 const prior=h.view(),before=h.history();
 const r=request(h,n,branch);
 const review=work(h,'review',n);
 assert.deepEqual(r.appearance.changedScopes,['decorations']);
 assert.deepEqual(r.effects,[]);
 assert.deepEqual(r.canvasState,expected(n,branch));
 assert.equal(h.view(),prior);assert.deepEqual(h.history(),before);
 h.applyMove(r,[]);
 const apply=work(h,'apply',n);
 assert.equal(h.view().revision,prior.revision+1);
 const retained=check(h,n,depth,0,branch);
 return {n,review,apply,retained,growth:r.appearance.archiveDeltaBytes};
}
function replay(h,action,n,undo,redo,retained,branch=false){
 const prior=h.view();
 h[action]();
 const spent=work(h,action,n);
 assert.equal(h.view().revision,prior.revision+1);
 check(h,n,undo,redo,branch,retained);
 return spent;
}
function cancel(h,n){
 const prior=h.view(),before=h.history(),r=request(h,n,true);
 work(h,'review',n);
 assert.equal(h.view(),prior);assert.deepEqual(h.history(),before);
 h.cancelMove();
 assert(!h.isReviewCurrent(r));
 assert.throws(()=>h.applyMove(r,[]),e=>e.diagnostic?.code==='STALE_REVIEW');
 assert.equal(h.view(),prior);assert.deepEqual(h.history(),before);
}
const invalid=e=>e.diagnostic?.code==='INVALID_INPUT';
const checkpoints=[],archives=new Map();
let projected=bytes.length,at64,retained;
for(let n=1;n<=100;n++){
 const step=add(host,n,Math.min(32,n));
 assert(step.growth>0);
 projected+=step.growth;
 retained=step.retained;
 if([1,32,33,63,64,65,68,100].includes(n)){
  assert.equal(count(host),9152+n);
  // Keep the one intermediate file needed for a separate open. Validate
  // entire documents in check() between these byte-for-byte comparisons.
  if([1,64,65,68,100].includes(n)){
   const saved=Buffer.from(host.save());
   assert.equal(saved.length,projected);
   if(n===64)at64=saved;
   archives.set(n,sha(saved));
  }
  checkpoints.push(step);
  console.log('Crownreach',JSON.stringify(step));
 }
}
// The depth limit evicted the first 68 edits. Every remaining endpoint
// must restore the same 3,971 object settings and exact bench prefix.
for(let n=99;n>=68;n--)replay(host,'undo',n,n-68,100-n,retained);
assert.throws(()=>host.undo(),invalid);
assert.equal(sha(host.save()),archives.get(68));
for(let n=69;n<=100;n++)replay(host,'redo',n,n-68,100-n,retained);
assert.throws(()=>host.redo(),invalid);
assert.equal(sha(host.save()),archives.get(100));
for(let cycle=0;cycle<2;cycle++){
 replay(host,'undo',99,31,1,retained);
 if(cycle===0)cancel(host,100);
 replay(host,'redo',100,32,0,retained);
}
replay(host,'undo',99,31,1,retained);
const branch=add(host,100,32,true);
assert.throws(()=>host.redo(),invalid);
const forked=Buffer.from(host.save());
assert.notEqual(sha(forked),archives.get(100));
replay(host,'undo',99,31,1,branch.retained);
replay(host,'redo',100,32,0,branch.retained,true);
assert(forked.equals(host.save()));
const reopened=open(forked);
assert.deepEqual(reopened.history(),history);
assert(forked.equals(reopened.save()));
assert.deepEqual(reopened.view().document.canvas,expected(100,true));

// 9,216 joint records is the old flat ceiling. Exercise a fresh session
// with no prior history, independently of the long run's retained pairs.
const boundary=open(at64);
assert.deepEqual(boundary.history(),history);
assert.equal(count(boundary),9216);
const fresh=add(boundary,65,1);
assert.equal(count(boundary),9217);
assert.equal(sha(boundary.save()),archives.get(65));
fresh.undo=replay(boundary,'undo',64,0,1,fresh.retained);
assert(at64.equals(boundary.save()));
fresh.redo=replay(boundary,'redo',65,1,0,fresh.retained);
assert.equal(sha(boundary.save()),archives.get(65));
assert.equal(opened(file).sha256,pin);
console.log(JSON.stringify({sha256:pin,world:world.name,records:9252,checkpoints,peaks,samples,
 history:retained,branch,fresh,initial:sha(bytes),after:archives.get(100),growth:projected-bytes.length}));
