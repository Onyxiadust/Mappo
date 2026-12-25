// node --expose-internals tests/rdg10/crown.cjs HTML SHA256
// RDG-09's 2,048-target Crownreach + one independent bench. This flat city
// must admit the edit with the same work budget as the original failure.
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
const bench={...api.styledDecoration('bench',0,0,0,0),independent:true};
const state={...canvas,decorations:[bench]};
const preview=()=>host.previewCanvasAppearance({text:JSON.stringify(state),expectedRevision:base.revision});
const spent={};
function work(stage){
 const replay=stage==='undo'||stage==='redo';
 const m=replay?host.historyWork():host.attemptWork()[stage];
 assert(m.success&&Number.isSafeInteger(m.spent)&&m.spent>0&&m.spent<=m.limit,stage);
 if(replay)assert.equal(m.direction,stage);
 assert.equal(m.limit,stage==='review'?2000000:4000000);
 spent[stage]=m.spent;
}
function intact(){
 assert.equal(host.view(),base);
 assert.deepEqual(host.history(),history);
 assert(bytes.equals(host.save()));
}
const canceled=preview();
assert.equal(host.view(),base);
assert.deepEqual(host.history(),history);
host.cancelMove();
assert(!host.isReviewCurrent(canceled));
assert.throws(()=>host.applyMove(canceled,[]),e=>e.diagnostic?.code==='STALE_REVIEW');
intact();
const review=preview();
work('review');
assert.deepEqual(review.appearance.changedScopes,['decorations']);
assert.deepEqual(review.canvasState,state);
assert.deepEqual(review.effects,[]);
assert.equal(host.view(),base);
assert.deepEqual(host.history(),history);
host.applyMove(review,[]);
work('apply');
const accepted=host.view(),cost=host.history(),after=Buffer.from(host.save());
assert.equal(accepted.revision,base.revision+1);
assert.equal(accepted.document.project,project);
assert.deepEqual(accepted.document.canvas,state);
assert.equal(count(host),9153);
assert.equal(after.length-bytes.length,review.appearance.archiveDeltaBytes);
assert(cost.bytes>0&&cost.bytes<=history.byteLimit);
assert.deepEqual(cost,{...history,undo:1,bytes:cost.bytes});
host.undo();
work('undo');
assert(bytes.equals(host.save()));
assert.deepEqual(host.history(),{...cost,undo:0,redo:1});
host.redo();
work('redo');
assert(after.equals(host.save()));
assert.deepEqual(host.history(),cost);
const reopened=open(after);
assert.deepEqual(reopened.history(),history);
assert(after.equals(reopened.save()));
assert.equal(count(reopened),9153);
assert.deepEqual(reopened.view().document.canvas,state);
assert.equal(opened(file).sha256,pin);
console.log(JSON.stringify({sha256:pin,world:world.name,records:9153,history:cost.bytes,spent,
 initial:sha(bytes),applied:sha(after),growth:after.length-bytes.length}));
