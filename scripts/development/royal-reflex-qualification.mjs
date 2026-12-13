// RRF-07 differential controls. Run separately from the timed pairs.
// Arguments are the frozen RS-08 input directory and the RV-07 and RRF-06 trees.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {hash,loadScene} from './royal-stewardship-rs08-fixtures.mjs';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {waters2kCanonicalProject as canonical} from './royal-waters-2k-browser.mjs';
const [fixtures,entry,candidate]=process.argv.slice(2);
assert(entry&&candidate&&resolve(entry)!==resolve(candidate));
const engines=await Promise.all([entry,candidate].map(async root=>{
 const module=name=>import(pathToFileURL(resolve(root,'src/native/engine',name+'.js')));
 return {...await module('preview-host'),...await module('world-structure'),...await module('world-archive')};
}));
const open=(api,bytes,savedAt)=>{
 const host=api.nwCreateEditorHost({now:()=>savedAt});
 host.open(bytes);
 return host;
};
const project=h=>canonical(h.view().document.project);
const save=h=>Buffer.from(h.save());
function check(name,bytes,method,query){
 const {savedAt}=JSON.parse(bytes);
 const results=engines.map(api=>{
  const h=open(api,bytes,savedAt),base=h.view(),stack=h.history();
  const before=project(h);
  let stage='review',review;
  if(method){
   try{
    review=h[method](query);
    assert.equal(h.view(),base);
    stage='apply';
    h.applyMove(review,review.effects.map(e=>e.id));
   }catch(error){
    if(!error.diagnostic)throw error;
    assert.equal(h.view(),base);
    assert.deepEqual(h.history(),stack);
    return {status:'refused',stage,code:error.diagnostic.code,project:hash(before),archive:save(h)};
   }
  }
  const after=project(h),archive=save(h),history=h.history();
  const work={};
  if(method){
   assert.equal(history.undo,1);
   assert.notDeepEqual(before,after);
   work.apply=h.attemptWork().apply.spent;
   h.undo();work.undo=h.historyWork().spent;
   const undone=project(h);
   api.nwAssertMonotoneAllocation(before.world.allocation,after.world.allocation);
   assert.deepEqual(undone,{...before,world:{...before.world,allocation:after.world.allocation}});
   assert.equal(h.history().redo,1);
   h.redo();work.redo=h.historyWork().spent;
   assert.deepEqual(project(h),after);
   assert.deepEqual(save(h),archive);
   for(const n of Object.values(work))assert(n>0&&n<=4000000);
  }
  return {status:method?'edited':'saved',project:hash(after),effects:hash(review?.effects??[]),history,archive,work};
 });
 const [{archive:a,work:old,...first},{archive:b,work:current,...second}]=results;
 assert.deepEqual(second,first,name);
 assert(a.equals(b),name+' archive bytes');
 for(const [i,api] of engines.entries()){
  const h=open(api,i?a:b,savedAt);
  assert.equal(h.history().undo,0);
  assert.deepEqual(project(h),canonical(JSON.parse(a).project),name+' cross-open');
  assert(save(h).equals(a),name+' re-encode');
 }
 console.log(JSON.stringify({name,input:hash(bytes),method,query,...first,entry:old,candidate:current,bytes:a.length,archive:hash(a)}));
}
for(const tiles of [1,16,64,128,256,288]){
 const {document}=buildUnitedCityDocument(tiles,{capacityAudit:true});
 const targetId=document.project.world.entities.find(e=>e.kind==='building').id;
 const bytes=Buffer.from(JSON.stringify(document));
 assert.equal(document.project.world.entities.filter(e=>e.kind==='building').length,tiles*8);
 for(const method of ['previewMove','previewCoordinated']){
  const q={targetId,dx:0,dy:1};
  if(method==='previewCoordinated')Object.assign(q,{allowClearance:false,allowReconstruction:false});
  check(tiles*8+'-'+method,bytes,method,q);
 }
}
const sparse=loadScene(fixtures,'sparse');
for(const [method,q] of sparse.record.actions)check('sparse-'+method,sparse.bytes,method,q);
for(const scene of ['connected','citywide','illustrated','flat']){
 const {bytes}=loadScene(fixtures,scene);
 check(scene,bytes);
}
