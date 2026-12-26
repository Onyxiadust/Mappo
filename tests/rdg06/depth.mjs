// Exercise the actual editor's retained state, including its canonical cache.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const pin=require('../../scripts/development/current-preview.cjs').currentPreview().reference;
const [file,size='2048',digit='0']=process.argv.slice(2);
const target=Number(size);
assert([1536,2048].includes(target)&&['0','f'].includes(digit));
const input=require('../rco01/common.cjs').opened(file);
assert.equal(input.sha256,pin.sha256);
const {prefix,suffix}=require('../rco06/rv4-select.cjs').select(input).cuts;
const {nwTownStage,nwCreateEditorHost,observeAcceleration,readAccelerationObservation}=
 new Function(prefix+'return {nwTownStage,nwCreateEditorHost,observeAcceleration,readAccelerationObservation};'+suffix)();
const recipe=JSON.parse(readFileSync(new URL('../fixtures/crownreach-max.generation.json',import.meta.url)));
const text=Buffer.from(nwTownStage({...recipe,settings:{...recipe.settings,target}}).bytes).toString();
const original=JSON.parse(text).project.world.allocation.namespaces[0].namespace;
const h=nwCreateEditorHost();
h.open(Buffer.from(text.replaceAll(original,digit.repeat(32))));
const first=h.view().document,cv=first.canvas;
const building=first.project.world.entities.find(e=>e.kind==='building'&&!e.payload.ports.length);
assert.equal(first.project.world.entities.filter(e=>e.kind==='parcel').length,target);
assert(Object.isFrozen(cv));
function review(i){
 return h.previewCoordinated({targetId:building.id,dx:i%2?.1:-.1,dy:0,allowClearance:false,allowReconstruction:false});
}
const approve=r=>h.applyMove(r,r.effects.map(e=>e.id));
let odd;
for(let i=1;i<=33;i++){
 const prior=h.history();
 const r=review(i);
 assert.equal(r.strategy,'direct');
 assert.deepEqual(r.effects,[{id:building.id,kind:'building',action:'translate'}]);
 assert.deepEqual(h.history(),prior);
 const next=approve(r).document;
 odd??=next.project;
 assert.deepEqual(next.project,i%2?odd:first.project);
 assert.equal(next.canvas,cv);
 const history=h.history(),{review:check,apply}=h.attemptWork();
 assert(check.success&&check.limit===2000000);
 assert(apply.success&&apply.limit===4000000);
 assert.equal(history.undo,Math.min(i,32));assert.equal(history.redo,0);
 assert.equal(history.byteLimit,16777216);assert(history.bytes<=history.byteLimit);
 if([1,7,16,32,33].includes(i))console.log(JSON.stringify({target,digit,i,review:check.spent,apply:apply.spent,...history}));
}
assert.deepEqual(h.undo().document.project,first.project);
const undo=h.view(),prior=h.history(),probe=review(34);
assert.equal(prior.redo,1);
assert.throws(()=>observeAcceleration(()=>approve(probe),{fault(kind,m){
 if(kind==='history-retention')m.spend(m.snapshot().remaining+1);
}}),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
const failed=readAccelerationObservation().rows.filter(r=>r.failed);
assert(failed.some(r=>r.kind==='history-retention'));
assert.equal(h.view(),undo);
assert.deepEqual(h.history(),prior);
assert.deepEqual(h.redo().document.project,odd);
assert.deepEqual(h.undo().document.project,first.project);
const branch=review(34);
approve(branch);
assert.equal(h.history().redo,0);
assert.throws(()=>h.redo(),e=>e.diagnostic?.code==='INVALID_INPUT');
const saved=h.save(),after=h.view().document;
h.open(saved);
assert.deepEqual(h.view().document.project,after.project);
assert.deepEqual(h.view().document.canvas,cv);
assert.equal(h.history().undo,0);
console.log('Verified replay, atomic retention failure, Redo, branch and reopen',target,digit);
