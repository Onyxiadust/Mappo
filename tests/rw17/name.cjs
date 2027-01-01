// node --expose-internals tests/rw17/name.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2);
assert(file&&pin&&process.argv.length===4);
const input=opened(file);
assert.equal(input.sha256,pin,'Unverified editor');
const {prefix,suffix}=select(input).cuts;
const {nwCreateEditorHost,nwCreatePublicApi,nwValidateStructure}=new Function(prefix+
 'return {nwCreateEditorHost,nwCreatePublicApi,nwValidateStructure};'+suffix)();

let n=0,calls=0;
const host=nwCreateEditorHost({now:()=> '2026-12-25T00:00:00.000Z',entropy:()=>String(++n).padStart(32,'0')});
const {api}=nwCreatePublicApi({
 view:()=>host.view(),getHistory:()=>host.history(),getWork:()=>host.attemptWork(),
 requestGenerate:q=>{calls++;return host.generate(q);},
 requestOpen:bytes=>host.open(bytes),requestSave:workspace=>host.save(workspace),
 requestReview:q=>host.previewCoordinated(q),isReviewCurrent:r=>host.isReviewCurrent(r),
 requestApply:(r,ids)=>host.applyMove(r,ids),requestHistory:step=>host[step]()
});
// Put the entire pair at the end of a name at the existing code-unit limit.
const dragon='🐉',name='A'.repeat(254)+dragon;
const spec={name,preset:'small',seed:42,replace:true};
api.world.generate(spec);
assert.equal(api.world.getSnapshot().project.world.name,name);
const targetId=api.world.getEntities('parcel')[0].id;
for(let i=0;i<2;i++){
 const r=api.edit.preview({operation:'translate',targetId,dx:1,dy:0});
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
}
api.edit.undo();
const base=host.view(),history=api.edit.history(),text=api.world.exportArchive();
assert.equal(history.undo,1);
assert.equal(history.redo,1);
assert.equal(JSON.parse(text).project.world.name,name);
const invalid=error=>error.diagnostic?.code==='INVALID_INPUT';
for(const bad of [dragon[0],dragon[1],name.slice(0,-1),'A'+dragon[1]+'B',name+'x',' ']){
 assert.throws(()=>api.world.generate({...spec,name:bad}),invalid);
 assert.equal(calls,1,'Invalid API input reached the host');
 // Direct generation and structural checks must independently refuse bad data.
 assert.throws(()=>host.generate({...spec,name:bad}),invalid);
 const project=structuredClone(base.document.project);
 project.world.name=bad;
 assert.throws(()=>nwValidateStructure(project),invalid);
 assert.equal(host.view(),base);
 assert.deepEqual(api.edit.history(),history);
 assert.equal(api.world.exportArchive(),text);
}
api.edit.redo();
api.edit.undo();
assert.equal(api.world.exportArchive(),text);
api.world.importArchive({text,replace:true});
assert.equal(api.world.getSnapshot().project.world.name,name);
assert.deepEqual(JSON.parse(api.world.exportArchive()).project,JSON.parse(text).project);
console.log('HIS-08 passed. Valid emoji survived editing and reopen. Invalid names preserved the city, Undo and Redo.');
