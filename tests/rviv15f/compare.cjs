// Compare real host transactions from two trusted offline artifacts.
// Run with --expose-internals for the repository's pinned parser.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {opened,sha}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
const [oldFile,newFile,mode='verify',...selected]=process.argv.slice(2);
function load(file,pin){
 const input=opened(file);assert.equal(input.sha256,pin);
 const {prefix,suffix}=select(input).cuts;
 return new Function(prefix+'return {nwCreateEditorHost,observeAcceleration};'+suffix)();
}
const apis=[load(oldFile,require('../rviv15e/reference.json').sha256),load(newFile,require('./reference.json').sha256)];
const names={Fernford:'Fernford-RDA-20',West:'Westmarch-RV5-06',Old:'Old-Trails-RDA-15A'};
const input=k=>fs.readFileSync(names[k]?path.resolve(__dirname,'../rrs/fixtures/'+names[k]+'.mappo.json'):process.env['RVIV_'+k.toUpperCase()]);
const log=x=>console.log(JSON.stringify(x)),digest=x=>sha(Buffer.from(JSON.stringify(x)));
function create(api){
 let index=0;
 return api.nwCreateEditorHost({now:()=> '2026-12-25T12:00:00.000Z',entropy:()=>(++index).toString(16).padStart(32,'0')});
}
const view=h=>h.view().document.project;
function logicalProject(h){
 const doc=structuredClone(view(h));
 for(const key of ['entities','relations'])doc.world[key].sort((a,b)=>a.id.localeCompare(b.id));
 return doc;
}
function summary(h){return {revision:h.view().revision,project:digest(view(h)),bytes:sha(h.save()),history:h.history()}}
function negative(api){
 const doc=JSON.parse(input('Fernford')),h=create(api);
 const id=doc.project.world.entities.find(x=>x.kind==='building').id;
 h.open(Buffer.from(JSON.stringify(doc)));
 const original=summary(h),record={};
 const request={operation:'building-label',targetId:id,label:'Test house'};
 const refuse=(name,call,code)=>{
  let failure;
  try{call()}catch(e){assert(e.diagnostic,e.stack);failure=e.diagnostic}
  assert(failure,name+' unexpectedly accepted');if(code)assert.equal(failure.code,code);
  record[name]=failure;assert.deepEqual(summary(h),original,name);
 };
 const r=h.previewLand(request);h.cancelMove();assert.deepEqual(summary(h),original);
 refuse('cancelled',()=>h.applyMove(r,[id]),'STALE_REVIEW');
 refuse('wrong consent',()=>h.applyMove(h.previewLand(request),['wrong']),'CONSENT_REQUIRED');
 const real=h.previewLand(request);
 refuse('altered review',()=>h.applyMove({...real,intent:{...real.intent,label:'X'}},[id]),'STALE_REVIEW');
 refuse('different target',()=>h.previewLand({...request,targetId:doc.project.world.entities.find(e=>e.kind==='terrainBand').id}));
 // RVIV-15E reports a TypeError when the supplied ID is malformed even for
 // diagnostic output. Preserve the rejection and compare it explicitly.
 assert.throws(()=>h.previewLand({...request,targetId:'missing'}),e=>{
  record.malformed={code:e.name,message:e.message};
  return e instanceof TypeError&&e.message==='Invalid native diagnostic record ID';
 });
 assert.deepEqual(summary(h),original);
 refuse('overlong',()=>h.previewLand({...request,label:'a'.repeat(81)}));
 refuse('batch',()=>h.previewLand({...request,targets:[id,id]}));
 const duplicate=structuredClone(doc);duplicate.project.world.entities.push(duplicate.project.world.entities[0]);
 refuse('duplicate',()=>h.open(Buffer.from(JSON.stringify(duplicate))));
 const invalid=structuredClone(doc);
 const bands=invalid.project.world.entities.filter(e=>e.kind==='terrainBand');
 bands[1].geometry=structuredClone(bands[0].geometry);
 refuse('touching bands',()=>h.open(Buffer.from(JSON.stringify(invalid))));
 const locked=structuredClone(doc);locked.project.world.policies.locks.push({targetId:id,aspect:'pose'});
 const other=create(api);other.open(Buffer.from(JSON.stringify(locked)));
 const before=summary(other);
 assert.throws(()=>other.previewMove({targetId:id,dx:1,dy:0}),e=>{
  record.lock=e.diagnostic;return e.diagnostic?.code==='AUTHORITY_RESTRICTION';
 });
 assert.deepEqual(summary(other),before);
 return record;
}
if(mode==='verify'){
 const a=negative(apis[0]);assert.deepEqual(negative(apis[1]),a);
 log({negative:Object.fromEntries(Object.entries(a).map(([k,v])=>[k,v.code]))});
}
for(const map of selected.length?selected:['Fernford','Old','West']){
 const source=map==='Small'?null:input(map);
 const hosts=apis.map(api=>{const h=create(api);if(source)h.open(source);else h.generate({preset:'small',seed:42,name:'Small'});return h});
 const targets=view(hosts[0]).world.entities.filter(e=>e.kind==='building'&&!e.payload.label);
 const verify=mode==='verify',profile=mode==='profile',n=verify?2:profile?3:mode==='repeat'?20:11;
 const sequence=verify?['Birch 1','Market 2']:[];
 for(let i=0;i<n;i++){
  const targetId=targets[mode==='different'?i:0].id;
  const label=sequence[i]??'Birch '+(i+1);
  const pair=[];
  for(const j of (i+(mode==='repeat'?1:0))%2?[1,0]:[0,1]){
   const h=hosts[j],api=apis[j],timing={},stages={};
   const timed=(key,f)=>{
    if(profile){const {rows,value}=api.observeAcceleration(f);stages[key]=rows;return value}
    const t=performance.now(),value=f();timing[key]=performance.now()-t;return value;
   };
   const before=verify?summary(h):null;
   const r=timed('review',()=>h.previewLand({operation:'building-label',targetId,label}));
   assert.equal(r.effects.length,1);assert.equal(r.effects[0].id,targetId);
   timed('apply',()=>h.applyMove(r,[targetId]));
   const applied=h.attemptWork();
   const state={revision:h.view().revision,history:h.history(),reviewWork:applied.review.spent,applyWork:applied.apply.spent};
   assert.equal(view(h).world.entities.find(e=>e.id===targetId).payload.label,label);
   if(verify){
    state.effects=r.effects;state.intent=r.intent;state.connectivity=r.connectivity;
    state.after=summary(h);state.render=digest(h.view().plan??h.view().document);
    const reader=create(api);reader.open(h.save());assert.deepEqual(logicalProject(reader),logicalProject(h));
    h.undo();state.undone=summary(h);assert.equal(state.undone.bytes,before.bytes);
    h.redo();state.redone=summary(h);assert.equal(state.redone.bytes,state.after.bytes);
   }
   if(profile)state.facts=h.factStats();
   pair[j]=state;
   log({map,i,side:j?'RVIV-15F':'RVIV-15E',targetId,label,...timing,...(profile?{stages}:{}),state});
  }
  assert.deepEqual(pair[1],pair[0],map+' '+label);
 }
 log({pass:true,map,n,mode,source:source?sha(source):'small 42'});
}
