'use strict';
const {cuts,input,assert,sha,read,workspace,make}=require('./common.cjs');
const [file]=process.argv.slice(2);
const {prefix,suffix}=cuts(file,'B');
const source=prefix+';return {nwCreateEditorHost,nwCreateStructureMeter,nwArchiveWrite,nwSaveOutput,nwArchiveWriter,nwEncodeNativeDocument,nwWriteNativeSave,nwCreateResearchCanonicalScribe,nwWithResearchCanonicalScribe,nwCanvasJSONBytes,nwCreatePublicApi};'+suffix;
const probe=Encoder=>new Function('TextEncoder',source)(Encoder);
const api=probe(TextEncoder),meter=api.nwCreateStructureMeter;
const doc=JSON.parse(read('Small'));doc.workspace=workspace;
const log=(name,r={})=>console.log(JSON.stringify({name,...r,pass:true}));
const costs=meter(),expected=api.nwEncodeNativeDocument(doc,costs),limit=costs.snapshot().spent;
function result(f){
 try{f()}catch(e){assert(e.diagnostic);return e.diagnostic}
 assert.fail('expected a diagnostic');
}
for(const text of [true,false]){
 const m=meter(limit);
 assert.equal(sha(api.nwWriteNativeSave(doc,m,text)),sha(expected));
 assert.deepEqual(m.snapshot(),{spent:limit,remaining:0});
 for(const n of [1,Math.floor(limit/2),limit-1]){
  const a=meter(n),b=meter(n);
  assert.deepEqual(result(()=>api.nwWriteNativeSave(doc,b,text)),result(()=>api.nwEncodeNativeDocument(doc,a)));
  assert.deepEqual(a.snapshot(),b.snapshot());
 }
}
log('exact and exhausted work budgets',{limit});
function check(value,invalid=false){
 const m=meter(),run=(q,text)=>api.nwArchiveWriter(q,null,false,false,false,api.nwSaveOutput(text))(value);
 const ref=invalid?result(()=>api.nwArchiveWrite(value,m)):sha(api.nwArchiveWrite(value,m));
 for(const text of [true,false]){
  const q=meter();
  assert.deepEqual(invalid?result(()=>run(q,text)):sha(run(q,text)),ref);
  assert.deepEqual(q.snapshot(),m.snapshot());
 }
}
for(const length of [1022,1023,1024,1025,2049,4097]){
 check(Array.from({length},(_,i)=>i%3?'雪🌱"\\\n':'a'.repeat(51)));
}
check(Array(75).fill('桜'.repeat(4094)));
for(const invalid of [-0,NaN,'\ud800','x'.repeat(4095),Array(65).fill(0).reduce(x=>[x],0),Array(2000).fill('桜'.repeat(4094))])check(invalid,true);
log('token boundaries, escapes, lone surrogate, depth, numbers, UTF-8 and 20 MiB cap');
const sink=api.nwSaveOutput(false),large='🌳'.repeat(40000);
sink.push('a');sink.push(large);sink.push('z');
assert.equal(sha(sink.finish(Buffer.byteLength(large)+2)),sha('a'+large+'z'));
for(const text of [true,false]){
 const broken=api.nwSaveOutput(text);broken.push('🌳');assert.throws(()=>broken.finish(3));
}
class Fallback extends TextEncoder{}
Object.defineProperty(Fallback.prototype,'encodeInto',{value:undefined});
const fallback=probe(Fallback);
assert.deepEqual(fallback.nwWriteNativeSave(doc,fallback.nwCreateStructureMeter(),false),expected);
let fail=false;
class Interrupt extends TextEncoder{
 encodeInto(...args){if(fail)throw Error('write interrupted');return super.encodeInto(...args)}
}
const host=make(probe(Interrupt));host.open(read('Small'));
const v=host.view(),hist=host.history(),before=host.save();
fail=true;assert.throws(()=>host.save(),/write interrupted/);
assert.equal(host.view(),v);assert.deepEqual(host.history(),hist);fail=false;assert.deepEqual(host.save(),before);
log('large complete fragment, output accounting, fallback, failed encoder and retry');
const immutable=host.view().document;
const fragments=api.nwCreateResearchCanonicalScribe(immutable.project,meter());
function scoped(fn,m=meter()){
 const bytes=api.nwWithResearchCanonicalScribe(m,fragments,{calls:0,reused:0,bytes:0},()=>fn(m));
 return {digest:sha(bytes),spent:m.snapshot().spent};
}
const ref=scoped(m=>api.nwEncodeNativeDocument(immutable,m));
assert.equal(ref.digest,sha(api.nwEncodeNativeDocument(immutable)));
for(const mode of [true,false]){
 const emit=m=>api.nwWriteNativeSave(immutable,m,mode);
 assert.deepEqual(scoped(emit),ref);
 assert.deepEqual(scoped(emit,meter(ref.spent)),ref);
 assert.throws(()=>scoped(emit,meter(ref.spent-1)));
}
log('ordered immutable fragments and exact work',ref);
const adapter=opts=>api.nwCreatePublicApi({view:()=>host.view(),...opts}).api.world;
const legacy=adapter({requestSave:host.save});
assert.equal(legacy.exportArchive(workspace),host.saveText(workspace));
assert.throws(()=>adapter({requestSave:()=>new Uint8Array([255])}).exportArchive());
assert.equal(adapter({requestSave:()=>assert.fail(),requestSaveText:host.saveText}).exportArchive(),host.saveText());
log('direct text and byte-only API adapters');
for(const leaf of ['','ASCII','e\u0301','雪',large,'\u0000\t\n','\ud801','🌱Earth']){
 const c={label:leaf};
 assert.equal(api.nwCanvasJSONBytes(c),Buffer.byteLength(JSON.stringify(c)));
 for(const runtime of [api,fallback]){
  const value=JSON.stringify(c),chunks=runtime.nwSaveOutput(true);
  chunks.push(value);assert.equal(chunks.finish(Buffer.byteLength(value)),value);
 }
}
log('canvas byte accounting and non-ASCII text across repeated scratch fills');
