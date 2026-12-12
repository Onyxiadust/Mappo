// Semantic and budget controls. Times are diagnostics, separate from UI series.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {hash,loadScene,distant,lake} from './royal-stewardship-rs08-fixtures.mjs';
import {waters2kCanonicalProject} from './royal-waters-2k-browser.mjs';

const dir=process.argv[2],rows=[];
const project=h=>waters2kCanonicalProject(h.view().document.project);
const same=(actual,expected)=>{
 const prior=structuredClone(expected);
 // Successful replication can advance the no-reuse high water on Undo.
 prior.world.allocation=actual.world.allocation;
 assert.deepEqual(actual,prior);
};
function row(label,doc){
 const bytes=Buffer.from(JSON.stringify(doc)),w=doc.project.world;
 const r={label,input:hash(bytes),bytes:bytes.length,buildings:w.entities.filter(x=>x.kind==='building').length,
  entities:w.entities.length,relations:w.relations.length};
 rows.push(r);return r;
}
function timed(r,key,fn){
 const start=performance.now(),result=fn();
 r[key]=performance.now()-start;
 return result;
}
function attempt(h,r,method,q,apply=false,replay=false){
 const before=h.view(),history=h.history();
 Object.assign(r,{method,q,action:hash([method,q])});
 let review;
 try{
  review=timed(r,'reviewMs',()=>h[method](q));
  r.effects=review.effects.map(e=>e.id);
  assert.equal(h.view(),before);
  if(apply)timed(r,'applyMs',()=>h.applyMove(review,r.effects));
  else h.cancelMove();
 }catch(error){
  if(!error.diagnostic)throw error;
  r.refused=review?'apply':'review';r.code=error.diagnostic.code;r.message=error.message;
  delete r[r.refused+'Ms'];
  assert.equal(before,h.view());assert.deepEqual(h.history(),history);
 }
 const {review:a,apply:b}=h.attemptWork();
 r.work={review:a,apply:apply&&review?b:null};
 if(replay&&!r.refused){
  const after=project(h);
  assert.notDeepEqual(before.document.project,after);
  timed(r,'undoMs',()=>h.undo());same(project(h),waters2kCanonicalProject(before.document.project));
  timed(r,'redoMs',()=>h.redo());same(project(h),after);
  const saved=timed(r,'saveMs',()=>h.save());
  timed(r,'reopenMs',()=>h.open(saved));same(project(h),after);r.roundTrip=true;
 }
 console.log(r.label,r.refused??'ok',a?.spent,r.work.apply?.spent,r.code??'');
 writeFileSync(resolve(dir,'controls.json'),JSON.stringify(rows,null,2)+'\n');
}
function open(d,r){
 const bytes=Buffer.from(JSON.stringify(d)),h=nwCreateEditorHost({now:()=>d.savedAt});
 timed(r,'openMs',()=>h.open(bytes));return h;
}
for(const n of [1,16,64,128,256,288]){
 const {document:d}=buildUnitedCityDocument(n,{capacityAudit:true});
 const targetId=d.project.world.entities.find(e=>e.kind==='building').id;
 for(const method of ['previewMove','previewCoordinated']){
  const r=row(n+'-tiles-'+method,d),h=open(d,r);
  assert.equal(r.buildings,n*8);
  const q={targetId,dx:0,dy:1};
  if(method==='previewCoordinated')Object.assign(q,{allowClearance:false,allowReconstruction:false});
  attempt(h,r,method,q,true,true);
 }
}
const sparse=loadScene(dir,'sparse');
for(const [method,q] of sparse.record.actions){
 const d=JSON.parse(sparse.bytes),r=row('sparse-'+method,d);
 attempt(open(d,r),r,method,q,true,true);
}
const base=loadScene(dir,'connected'),doc=JSON.parse(base.bytes);
const make=k=>({operation:'automatic-crossing',edit:{operation:'container-create',containerKind:'waterBody',
 waterKind:'lake',name:'Lake',minX:lake(k)[0].x,minY:90000,maxX:lake(k)[2].x,maxY:90010}});
for(const n of [0,3,4,5]){
 const d=distant(doc,n);
 for(const [id,method,q] of [['access','previewCoordinated',base.record.actions[1]],
  ['building','previewLand',{operation:'building-create',minX:85000,minY:85000,maxX:85010,maxY:85010,height:4}],
  ...(n?[['retire','previewLand',{operation:'container-retire',targetId:d.project.world.entities.at(-1).id}]]:[])]){
  const r=row('external-'+n+'-'+id,d),h=open(d,r);
  r.saved=h.save().length;
  attempt(h,r,method,q);
 }
}
const h=open(doc,{});
for(let k=0;k<4;k++){
 const r=row('sequential-lake-'+(k+1),h.view().document);
 attempt(h,r,'previewLand',make(k),true);
 if(r.refused)break;
}
const before=project(h);h.open(h.save());same(project(h),before);
console.log('lakes reopened',before.world.entities.filter(x=>x.kind==='waterBody').length);
