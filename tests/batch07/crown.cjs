// node --expose-internals tests/batch07/crown.cjs HTML SHA256 small|1024|2048
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin,mode]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
assert(['small','1024','2048'].includes(mode));
const {prefix,suffix}=select(input).cuts;
const {nwCreateEditorHost,nwTownStage,nwAppearanceDocumentCapabilities,nwCreateStructureMeter:meter,
 nwHistoryStorage}=new Function(prefix+'return {nwCreateEditorHost,nwTownStage,nwAppearanceDocumentCapabilities,nwCreateStructureMeter,nwHistoryStorage};'+suffix)();
const fixture=opened(join(__dirname,'../fixtures/crownreach-max.generation.json'));
assert.equal(fixture.sha256,'48248bceeff9f4b838b5457be9d9037ea010f891e929eaa26d67e13160265195');
const recipe=JSON.parse(fixture.bytes),host=nwCreateEditorHost();
const d=()=>host.view().document;
const commit=r=>host.applyMove(r,r.effects.map(x=>x.id));
const size=x=>Buffer.byteLength(JSON.stringify(x));
const stack=()=>{const s=host.history();assert.equal(s.byteLimit,16777216);assert.equal(s.limit,32);assert(s.bytes<=s.byteLimit);return s};
const refused=(run,code)=>{
 const before=host.view(),history=stack();
 assert.throws(run,e=>e.diagnostic?.code===code);
 assert.equal(host.view(),before);assert.deepEqual(stack(),history);
};
console.log(mode,pin);
if(mode==='2048'){
 const doc=JSON.parse(Buffer.from(nwTownStage(recipe).bytes)),w=doc.project.world;
 assert.equal(w.entities.filter(e=>e.kind==='parcel').length,2048);
 const targetId=w.entities.find(e=>e.kind==='building'&&e.payload.ports.length).id;
 const ns=w.allocation.namespaces[0],id='e:'+ns.namespace+':'+(++ns.highWater);
 w.entities.push({id,kind:'terrainBand',origin:'authored',geometry:{kind:'area',z:0,polygons:[{outer:[
  {x:20000,y:20000},{x:20040,y:20000},{x:20040,y:20040},{x:20000,y:20040}],holes:[]}]},
  payload:{name:'Empty terrace',deltaMm:1000,parentId:null}});
 Object.assign(doc,nwAppearanceDocumentCapabilities(doc,meter()));
 host.open(Buffer.from(JSON.stringify(doc)));
 commit(host.previewLand({operation:'terrain-retire',targetId:id}));
 const saved=host.save(),original=d();
 assert(!original.project.world.entities.some(e=>e.kind==='terrainBand'));
 const audit=label=>{
  const r=host.previewLand({operation:'building-label',targetId,label:'The Well'});
  commit(r);
  const {review,apply}=host.attemptWork();
  for(const x of [review,apply])assert(x.success&&x.spent>0&&x.spent<=x.limit);
  assert.equal(d().project.world.entities.find(e=>e.id===targetId).payload.label,'The Well');
  host.undo();assert.deepEqual(d().project,original.project);
  host.redo();host.undo();assert.deepEqual(d().canvas,original.canvas);
  console.log(label,JSON.stringify({review:[review.spent,review.limit],apply:[apply.spent,apply.limit],history:stack()}));
  return [review.limit,apply.limit];
 };
 const live=audit('live');host.undo();assert(d().project.world.entities.some(e=>e.id===id));host.redo();
 host.open(saved);assert.deepEqual(d().project,original.project);assert.deepEqual(d().canvas,original.canvas);
 assert.deepEqual(audit('reopened'),live);assert.deepEqual(live,[3083360,6166720]);
 refused(()=>host.previewReplication({operation:'replicate',targetIds:[w.entities.find(e=>e.kind==='building'&&!e.payload.ports.length).id],mode:'copy',dx:10000,dy:10000}),'RESOURCE_EXHAUSTED');
 const fail=host.attemptWork().review;
 console.log('rejection',fail.success,fail.spent,fail.limit);
 assert(!fail.success&&fail.spent===fail.limit&&fail.limit===2000000);
 host.redo();console.log('PASS 2048 matching budgets, terrain replay, exhaustion refusal and preserved Redo');
}else{
 if(mode==='1024'){
  recipe.settings.target=1024;host.open(nwTownStage(recipe).bytes);
  assert.equal(d().project.world.entities.filter(e=>e.kind==='parcel').length,1024);
 }else host.generate({name:'Presets',preset:'small',seed:42});
 const section=v=>({canvas:v.canvas??null,presetUpdates:v.presetUpdates??null});
 const key=v=>sha(Buffer.from(JSON.stringify(section(v))));
 const keys=[key(d())],pairs=[];
 function recount(){
  const seen=new Set();let total=0;
  for(const pair of pairs)for(const v of pair){
   total+=size(section(v));
   if(!v.canvas)continue;
   assert(Object.isFrozen(v.canvas));
   if(seen.has(v.canvas))total-=size(v.canvas);
   seen.add(v.canvas);
  }
  assert.equal(stack().bytes,total);return total;
 }
 function preview(i){
  const preset={format:'mappo-canvas-preset',formatVersion:2,requiredDomains:['mappo.canvas-preset/2','mappo.canvas-appearance/1'],
   name:'A single roof setting',metadata:{author:'',description:'',license:''},defaults:{roof:{visualHeightMetres:1+i%26}},lineage:'f'.repeat(32),revision:i};
  return host.previewCanvasPresetUpdate({action:i===1?'install':'update',text:JSON.stringify(preset),
   choices:[{path:['roof','visualHeightMetres'],decision:'use-incoming'}],expectedRevision:host.view().revision});
 }
 function step(i){
  const before=d();commit(preview(i));pairs.push([before,d()]);keys.push(key(d()));if(pairs.length>32)pairs.shift();
  const {review,apply}=host.attemptWork();assert.equal(review.limit,2000000);assert.equal(apply.limit,4000000);
  assert.equal(stack().undo,pairs.length);assert.equal(stack().redo,0);
 }
 for(let i=1;i<=32;i++)step(i);
 const full=recount();if(mode==='1024')assert.equal(full,12949066);
 console.log('retained',JSON.stringify(stack()));
 for(let i=31;i>=0;i--){host.undo();assert.equal(key(d()),keys[i]);assert.equal(stack().bytes,full)}
 assert.equal(stack().redo,32);
 for(let i=1;i<=32;i++){host.redo();assert.equal(key(d()),keys[i]);assert.equal(stack().bytes,full)}
 step(33);recount();host.undo();host.undo();pairs.splice(-2);
 refused(()=>host.applyMove(preview(34),['unexpected']),'CONSENT_REQUIRED');
 step(35);recount();const saved=host.save(),last=key(d());host.open(saved);assert.equal(key(d()),last);assert.equal(stack().bytes,0);
 const a=Object.freeze({example:1}),b=Object.freeze({...a});
 const measured=x=>nwHistoryStorage([{presetEdit:true,appearancePairs:[[a,x,size(a),size(x)]],bytes:9}],meter(),true).bytes;
 assert.equal(measured(a),9+size(a));assert.equal(measured(b),9+2*size(a));
 console.log('PASS',mode,'32 Undo and Redo, full recount, eviction, refused consent, new branch, reopen and identity');
}
