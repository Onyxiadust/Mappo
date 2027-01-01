// The editor must still perform three independent geometry admissions. Kill
// the meter at each one in turn and compare the complete rejection with 15G.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {opened,sha}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
const [base,current]=process.argv.slice(2);
const input=fs.readFileSync(require.resolve('../rrs/fixtures/Westmarch-RV5-06.mappo.json'));
function exercise(file,pin){
 const bytes=opened(file);assert.equal(bytes.sha256,pin);
 const {prefix,suffix}=select(bytes).cuts;
 const api=Function(prefix+'return {nwCreateEditorHost,observeAcceleration};'+suffix)();
 let n=0;
 const host=api.nwCreateEditorHost({now:()=> '2026-12-26T12:00:00.000Z',entropy:()=>String(++n).padStart(32,'0')});
 host.open(input);
 const before=host.view(),history=host.history(),saved=sha(host.save());
 const targetId=before.document.project.world.entities.find(e=>e.kind==='building'&&!e.payload.label).id;
 const request={operation:'building-label',targetId,label:'Birch 1'};
 const transaction=()=>{const r=host.previewLand(request);host.applyMove(r,[targetId])};
 const errors=[];
 // The first geometry refusal leaves preparation complete. The next
 // attempts can exhaust each of the three remaining structural calls.
 for(const stage of ['full-geometry','structure'])for(let pass=1;pass<=3;pass++){
  let hits=0;
  assert.throws(()=>api.observeAcceleration(transaction,{fault(kind,m){
   if(kind===stage&&++hits===pass)m.spend(m.snapshot().remaining+1);
  }}),e=>{
   assert.equal(e.diagnostic?.code,'RESOURCE_EXHAUSTED',e.message);
   errors.push(e.diagnostic);return true;
  });
  assert.equal(hits,pass);assert.equal(host.view(),before);assert.deepEqual(host.history(),history);
  assert.equal(sha(host.save()),saved);
 }
 // The failed attempt already prepared this revision. Check the warm
 // retry and the next fresh revision independently.
 function observe(expectedStructure){
  const {rows}=api.observeAcceleration(transaction);
  const count=kind=>rows.filter(r=>r.kind===kind).reduce((s,r)=>s+r.calls,0);
  const counts={geometry:count('full-geometry'),canonical:count('canonical'),structure:count('structure'),polygon:count('polygon-check'),buildings:count('building-pair'),roads:count('road-building-pair')};
  assert.equal(counts.geometry,3);assert.equal(counts.canonical,3);assert.equal(counts.structure,expectedStructure);
  return counts;
 }
 const counts=observe(3);
 const record={errors,history:host.history(),saved:sha(host.save()),revision:host.view().revision,
  review:host.attemptWork().review.spent,apply:host.attemptWork().apply.spent};
 assert.equal(record.history.undo,1);
 request.label='Birch 2';
 const fresh=observe(4);
 assert.equal(host.history().undo,2);
 record.next={history:host.history(),saved:sha(host.save()),revision:host.view().revision,
  review:host.attemptWork().review.spent,apply:host.attemptWork().apply.spent};
 console.log(JSON.stringify({pin,counts,fresh,record}));
 return {record,counts,fresh};
}
const a=exercise(base,require('../rviv15g/reference.json').sha256);
const b=exercise(current,require('./reference.json').sha256);
assert.deepEqual(b.record,a.record);
for(const key of ['counts','fresh']){
 const {polygon:original,...other}=a[key],{polygon:actual,...candidate}=b[key];
 assert.deepEqual(candidate,other);
 assert(actual>0&&actual<=original);
}
assert.equal(a.fresh.polygon,3248);
assert.equal(b.fresh.polygon,33);
console.log('PASS three geometry and three structure refusals, retry and identical charged work');
