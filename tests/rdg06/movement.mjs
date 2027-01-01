// Run with Node 24, optionally with --expose-internals and a verified HTML path + pinned SHA-256.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

async function loadEditor(){
 const [file,pin]=process.argv.slice(2);
 if(!file){
  const {nwCreateEditorHost}=await import('../../src/native/engine/preview-host.js');
  const {nwTownStage}=await import('../../src/native/preview-generation.js');
  const {observeAcceleration}=await import('../../src/native/engine/acceleration-clock.js');
  return {nwCreateEditorHost,nwTownStage,observeAcceleration};
 }
 const require=createRequire(import.meta.url);
 const input=require('../rco01/common.cjs').opened(file);
 assert.equal(input.sha256,pin,'Check the reviewed candidate before executing the test');
 const {prefix,suffix}=require('../rco06/rv4-select.cjs').select(input).cuts;
 return new Function(prefix+'return {nwCreateEditorHost,nwTownStage,observeAcceleration};'+suffix)();
}

const {nwCreateEditorHost,nwTownStage,observeAcceleration}=await loadEditor();
const preset=JSON.parse(readFileSync(new URL('../fixtures/crownreach-max.generation.json',import.meta.url)));
const text=new TextDecoder().decode(nwTownStage(preset).bytes);
const world=JSON.parse(text).project.world;
assert.equal(world.entities.filter(e=>e.kind==='parcel').length,2048);
const namespace=world.allocation.namespaces[0].namespace;
const costs=new Map();
function phases(rows,required){
 const counts={};
 for(const row of rows){
  assert.equal(row.failed,0,row.kind);
  if(required.includes(row.kind))counts[row.kind]=(counts[row.kind]??0)+row.work;
 }
 for(const name of required)assert(counts[name]>0,'Missing cost for '+name);
 return counts;
}
for(const digit of ['0','f']){
 const input=Buffer.from(text.replaceAll(namespace,digit.repeat(32)));
 const h=nwCreateEditorHost();
 h.open(input);
 const original=h.view(),first=original.document.project;
 const buildings=first.world.entities.filter(e=>e.kind==='building');
 assert.equal(buildings.length,3971);
 for(const extra of [true,false]){
  const before=h.view(),history=h.history();
  const entity=buildings.find(e=>!e.payload.ports.length===extra);
  const q={targetId:entity.id,dx:0.1,dy:0};
  // The direct API must work on a cold revision with no prior coordinated preparation.
  const {value:direct,rows:reviewRows}=observeAcceleration(()=>h.previewMove(q));
  const review=h.attemptWork().review,setup=h.preparationWork();
  assert(review.success&&review.limit===2000000&&review.spent<=review.limit);
  assert(setup.success&&setup.spent<=6000000);
  assert.deepEqual(direct.intent,q);
  assert.equal(direct.strategy,undefined);
  assert.equal(direct.effects.length,extra?1:2);
  assert(direct.effects.some(e=>e.id===entity.id&&e.action==='translate'));
  if(!extra)assert(direct.effects.some(e=>e.kind==='accessPath'&&e.action==='reshape'));
  assert.throws(()=>h.applyMove(direct,[]),e=>e.diagnostic.code==='CONSENT_REQUIRED');
  assert.equal(h.view(),before);
  assert.deepEqual(h.history(),history);
  const other=h.previewCoordinated({...q,allowClearance:false,allowReconstruction:false});
  assert.equal(other.strategy,'direct');
  assert.deepEqual(other.effects,direct.effects);
  h.cancelMove();
  assert.equal(h.view(),before);
  const final=h.previewMove(q);
  assert.equal(h.preparationWork(),setup,'Keep a single preparation budget for this revision');
  const {value:after,rows:applyRows}=observeAcceleration(()=>h.applyMove(final,final.effects.map(e=>e.id)));
  const apply=h.attemptWork().apply;
  assert(apply.success&&apply.limit===4000000&&apply.spent<=apply.limit);
  const moved=after.document.project.world.entities.find(e=>e.id===entity.id);
  const expected=structuredClone(entity);
  expected.geometry.transform.x+=q.dx;
  assert.deepEqual(moved,expected);
  assert.equal(after.document.canvas,before.document.canvas);
  assert.deepEqual(after.document.project.world.relations,first.world.relations);
  // Timed scopes can nest. These individual costs are never summed.
  const stats={setup:setup.spent,review:review.spent,apply:apply.spent,history:h.history(),
   preparing:phases(reviewRows,['history-prepare','history-review']),
   applying:phases(applyRows,['apply-reconstruction','canonical','history-comparison','history-retention','apply-geometry-registration'])};
  if(costs.has(extra))assert.deepEqual(stats,costs.get(extra));
  costs.set(extra,stats);
  console.log(JSON.stringify({digit,extra,...stats}));
 }
 assert.equal(h.history().undo,2);
 const finished=h.view().document.project;
 h.undo();
 assert.deepEqual(h.undo().document.project,first);
 h.redo();
 assert.deepEqual(h.redo().document.project,finished);
 h.open(h.save());
 assert.deepEqual(h.view().document.project,finished);
}
