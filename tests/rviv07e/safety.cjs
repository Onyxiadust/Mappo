'use strict';
const {pin,read}=require('./maps.cjs'),{select}=require('../rco06/rv4-select.cjs');
const {sha}=require('../rco01/common.cjs'),assert=require('node:assert/strict');
const [file,side]=process.argv.slice(2),input=pin(file,side),{prefix,suffix}=select(input).cuts;
const api=new Function(prefix+';return {nwCreateEditorHost,nwCreateRecoverySlot,nwCreateReplacementCoordinator,NW_ARCHIVE_LIMITS,nwDecodeNativeDocument,nwEncodeNativeDocument};'+suffix)();
const log=row=>console.log(JSON.stringify({side,pin:input.sha256,...row,pass:true}));
function make(){
 let i=0;return api.nwCreateEditorHost({now:()=> '2026-12-26T12:00:00.000Z',entropy:()=>(++i).toString(16).padStart(32,'0')});
}
const h=make(),pack=v=>Buffer.from(JSON.stringify(v));
const small=JSON.parse(read('Small'));
const change=f=>{const d=structuredClone(small);f(d);return pack(d)};
h.open(read('Small'));
const clean=h.view(),one=h.save();
let choice,commit=0,stale=0;
const coordinator=api.nwCreateReplacementCoordinator({
 view:()=>h.view(),blocked:()=>false,pending:()=>false,matchesProject:p=>h.matchesProject(p),
 checkArchive:v=>h.checkArchive(v),present:(q,choose)=>{choice=choose},dismiss:()=>{},stale:()=>{stale++},
 saveCopy:()=>{throw Error('unexpected save')},reportError:e=>{throw e}
});
coordinator.accepted(clean,'open');
const id=clean.document.project.world.entities.find(e=>e.kind==='building').id;
const edit=h.previewLand({operation:'building-label',targetId:id,label:'Farm'});
h.applyMove(edit,edit.effects.map(e=>e.id));
const dirty=h.view(),history=h.history(),two=h.save();
assert.notEqual(sha(one),sha(two));assert(coordinator.needsProtection());
function unchanged(){
 assert.equal(h.view(),dirty);assert.equal(sha(h.save()),sha(two));assert.deepEqual(h.history(),history);
}
for(const [name,bytes] of [
 ['truncated',one.slice(0,-3)],['duplicate',Buffer.from('{"format":1,"format":1}')],
 ['malformed',Buffer.from('{"x":]')],['utf8',Buffer.from([0xff,0xfe])],
 ['unsupported',change(d=>d.formatVersion=1000)],['schema11',change(d=>d.project.schemaVersion=11)],
 ['envelope field',change(d=>d.futureOptional={x:2})],['required extension',change(d=>d.requiredDomains=['future/1'])],
 ['project field',change(d=>d.project.futureValue='x')],['payload field',change(d=>d.project.world.entities[0].payload.extra=true)],
 ['duplicate ID',change(d=>d.project.world.entities[1].id=d.project.world.entities[0].id)],
 ['oversize',new Uint8Array(api.NW_ARCHIVE_LIMITS.bytes+1)],
 ['depth',Buffer.from('['.repeat(100)+'0'+']'.repeat(100))],
 ['overlong token',Buffer.from('"'+ 'x'.repeat(10000)+'"')]
]){
 let thrown;
 try{h.open(bytes)}catch(e){thrown=e}
 assert(thrown,name);assert.throws(()=>h.checkArchive(bytes));unchanged();
 log({name,code:thrown.diagnostic?.code??thrown.code,message:thrown.message});
}
const payload=read('Small');
h.checkArchive(payload);payload[0]=0;assert.throws(()=>h.open(payload));unchanged();
log({name:'independent revalidation'});
const offer=()=>coordinator.begin().offer('Replace',()=>commit++,read('Small'));
offer();choice('cancel');choice('discard');assert.equal(commit,0);unchanged();
offer();coordinator.invalidate();choice('discard');assert.equal(stale,1);assert.equal(commit,0);unchanged();
log({name:'cancel and stale dirty replacement',revision:dirty.revision,history});
const store=new Map(),slot=api.nwCreateRecoverySlot(()=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}));
slot.write(one);slot.write(two);
for(const previous of [true,false]){
 const restored=make(),r=slot.readInfo(previous);restored.open(r.bytes);
 assert.equal(sha(restored.save()),sha(previous?one:two));assert.equal(restored.view().document.documentId,dirty.document.documentId);
 log({name:r.source,bytes:sha(r.bytes)});
}
store.set([...store.keys()].at(-1),'bad checkpoint');
assert.equal(slot.readInfo().source,'fallback');assert.equal(sha(slot.readInfo().bytes),sha(one));unchanged();log({name:'fallback'});
const future=change(d=>{d.appVersion='99.5.0-future';d.project.world.name='北 · custom / Δ';d.workspace={schemaVersion:2,view:{camera:{x:8,y:.125,zoom:14},fitOnLoad:false}}});
for(const name of ['future producer','Small','Trails','Aurelis','Crownreach']){
 const bytes=name==='future producer'?future:read(name);
 const document=JSON.parse(bytes);
 // Crownreach crosses the existing large-input threshold. The stand-alone
 // reader has no host index and exhausts its ordinary work allowance. Keep
 // this refusal as a separate control and exercise the real host below.
 let canonical,work;
 if(bytes.length>api.NW_ARCHIVE_LIMITS.bytes/4){
  assert.equal(name,'Crownreach');
  assert.throws(()=>api.nwDecodeNativeDocument(bytes),e=>{
   work=e.diagnostic?.work;
   return e.diagnostic?.code==='RESOURCE_EXHAUSTED'&&work.spent===work.budget;
  });
  const preflight=make();
  preflight.checkArchive(bytes);preflight.open(bytes);
  canonical=preflight.save();
  assert.equal(JSON.parse(Buffer.from(canonical)).documentId,document.documentId);
 }else{
  const decoded=api.nwDecodeNativeDocument(bytes);
  work=decoded.evidence.work;
  canonical=api.nwEncodeNativeDocument(decoded.document);
  const again=api.nwDecodeNativeDocument(canonical).document;
  assert.deepEqual(api.nwEncodeNativeDocument(again),canonical);
  assert.equal(again.appVersion,document.appVersion);assert.deepEqual(again.workspace,document.workspace);
 }
 const host=make();host.open(bytes);
 const snapshot=host.view(),saved=host.save();
 assert.equal(snapshot.document.documentId,document.documentId);
 assert.equal(snapshot.document.project.world.id,document.project.world.id);
 const other=make();other.open(saved);
 const next=other.save();
 assert.equal(sha(next),sha(saved),name);
 log({name,work,canonical:sha(canonical),saved:sha(saved),plan:sha(JSON.stringify(snapshot.plan)),world:snapshot.document.project.world.id,document:snapshot.document.documentId,revision:snapshot.revision});
}
