'use strict';
const {input,read,sha,make,get,assert,workspace,fixed,cuts}=require('./common.cjs');
const [file,side]=process.argv.slice(2);
const pin=input(file,side).sha256,api=get(file,side);
const log=(name,info)=>console.log(JSON.stringify({pin,side,name,...info,pass:true}));
function asText(h,w){
 return h.saveText?h.saveText(w):new TextDecoder('utf-8',{fatal:true}).decode(h.save(w));
}
function audit(h,w){
 const view=h.view(),hist=h.history(),bytes=h.save(w),text=asText(h,w);
 const doc=JSON.parse(text);
 assert.equal(doc.savedAt,fixed);
 assert.equal(doc.documentId,view.document.documentId);
 assert.equal(doc.project.world.id,view.document.project.world.id);
 assert.deepEqual(Buffer.from(text),Buffer.from(bytes));
 const next=h.save(w);
 assert.notEqual(bytes.buffer,next.buffer);assert.deepEqual(next,bytes);
 next.fill(0);assert.equal(sha(bytes),sha(text));
 assert.equal(h.view(),view);assert.deepEqual(h.history(),hist);
 const other=make(api);other.open(bytes);
 assert.deepEqual(other.save(w),bytes);assert.equal(other.history().bytes,0);
 assert.equal(other.view().revision,1);
 return {bytes,text,digest:sha(bytes),count:bytes.length};
}
const small=JSON.parse(read('Small'));
small.appVersion='99.4.1-custom';
small.project.world.name='Fjørd "夏" • 🌱 \\ North';
const raw=Buffer.from(JSON.stringify(small));
const h=make(api);h.open(raw);
const w=structuredClone(workspace),first=audit(h,w);
w.view.camera.x=33;
assert.equal(JSON.parse(first.text).workspace.view.camera.x,8);
assert.notEqual(sha(h.save(w)),first.digest);
assert.equal(JSON.parse(first.text).appVersion,small.appVersion);
const targetId=h.view().document.project.world.entities.find(e=>e.kind==='building').id;
const preview=h.previewLand({operation:'building-label',targetId,label:'Café 🌱'});
assert.equal(asText(h,workspace),first.text);
h.applyMove(preview,preview.effects.map(e=>e.id));
const second=audit(h,workspace);
assert.notEqual(second.digest,first.digest);assert.equal(sha(first.bytes),first.digest);
assert.equal(h.history().undo,1);h.undo();assert.equal(asText(h,workspace),first.text);
h.redo();assert.equal(asText(h,workspace),second.text);assert.equal(sha(second.bytes),second.digest);
log('ownership, Unicode, producer metadata, preview, edit, Undo and Redo',{before:first.digest,after:second.digest});
const state=h.view(),history=h.history();
for(const fault of [null,{...workspace,extra:1},{schemaVersion:11,view:workspace.view},
 {...workspace,view:{...workspace.view,camera:{...workspace.view.camera,x:-0}}}]){
 for(const write of [()=>h.save(fault),()=>asText(h,fault)])assert.throws(write);
 assert.equal(h.view(),state);assert.deepEqual(h.history(),history);assert.equal(sha(h.save(workspace)),second.digest);
}
let accessed=false;
const accessor=Object.defineProperty({...workspace},'view',{enumerable:true,get(){accessed=true;throw Error()}});
assert.throws(()=>asText(h,accessor));assert(!accessed);
let now=fixed;
const bad=make(api,()=>now);
assert.throws(()=>bad.save());assert.throws(()=>asText(bad));
bad.open(raw);now='2026-02-30T00:00:00.000Z';
assert.throws(()=>bad.save());assert.throws(()=>asText(bad));
now=fixed;assert.equal(sha(bad.save(workspace)),first.digest);
log('invalid workspace, accessor, clock, empty host and retry',{stable:second.digest});
let denied=false;const data=new Map();
const store=api.nwCreateRecoverySlot(()=>({getItem:k=>data.get(k)??null,setItem(k,v){if(denied)throw Error('quota');data.set(k,v)}}));
store.write(first.bytes);store.write(second.bytes);
denied=true;assert.throws(()=>store.write(first.bytes),/quota/);denied=false;
const latest=store.readInfo(),previous=store.readInfo(true);
assert.deepEqual(latest.bytes,second.bytes);assert.deepEqual(previous.bytes,first.bytes);
latest.bytes.fill(0);assert.deepEqual(store.readInfo().bytes,second.bytes);
data.set([...data.keys()].at(-1),'invalid');
assert.equal(store.readInfo().source,'fallback');assert.deepEqual(store.readInfo().bytes,first.bytes);
log('recovery, atomic quota failure and fallback',{latest:second.digest,previous:first.digest});
for(const map of ['Small','Aurelis','Crownreach']){
 const host=make(api);host.open(read(map));
 const doc=host.view().document;
 const saved=audit(host,workspace);const result=JSON.parse(saved.text);
 if(doc.canvas)assert.deepEqual(result.canvas,doc.canvas);
 for(const k of ['artwork','palette','scatter','matching','requiredDomains','presetUpdates','artworkUpdates']){
  if(doc[k])assert.deepEqual(result[k],doc[k]);
 }
 assert.deepEqual(result.workspace,workspace);
 log('full document '+map,{bytes:saved.count,hash:saved.digest,canvas:doc.canvas?sha(JSON.stringify(result.canvas)):null});
}
const stamp=make(api);stamp.open(raw);
const x=JSON.parse(asText(stamp)),y=JSON.parse(asText(stamp));
assert.equal(x.savedAt,fixed);assert.deepEqual(x,y);
let tick=0;
const live=make(api,()=>new Date(Date.UTC(2026,11,26,12,0,tick++)).toISOString());
live.open(raw);
const doc1=JSON.parse(asText(live)),doc2=JSON.parse(asText(live));
assert.notEqual(doc1.savedAt,doc2.savedAt);delete doc1.savedAt;delete doc2.savedAt;assert.deepEqual(doc1,doc2);
log('fresh timestamp, unchanged creation and identity',{id:doc1.documentId});
