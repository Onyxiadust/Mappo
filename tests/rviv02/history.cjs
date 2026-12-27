const {opened,sha}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs'),assert=require('assert/strict');
const input=opened(process.argv[2]);assert.equal(input.sha256,require('./reference.json').sha256);
const {prefix,suffix}=select(input).cuts;
const {nwCreateEditorHost}=new Function(prefix+'return {nwCreateEditorHost};'+suffix)();
let v=1;const host=nwCreateEditorHost({now:()=> '2026-12-25T00:00:00.000Z',entropy:()=>String(v++).padStart(32,'0')});
host.generate({name:'Post restoration',preset:'small',seed:42});
const project=()=>host.view().document.project, get=()=>project().world.entities.filter(e=>e.kind==='building'), targetId=get()[0].id;
function ordered(x){const p=structuredClone(x);for(const k of ["entities","relations"])p.world[k].sort((a,b)=>a.id.localeCompare(b.id));return p}
const hash=x=>sha(Buffer.from(JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v))),digest=()=>hash(project());
const commit=r=>host.applyMove(r,r.effects.map(e=>e.id));
const times={},log=x=>console.log(JSON.stringify(x)),labels=get().map(e=>e.id);
let prev=[digest()],counts={edits:0,canceled:0,illegal:0,undo:0,redo:0,save:0,reopen:0};
const sample=i=>{global.gc();log({i,...process.memoryUsage(),...host.history(),counts})};
function measure(name,fn){const t=performance.now(),result=fn();(times[name]??=[]).push(performance.now()-t);return result}
sample(0);
for(let i=1;i<=600;i++){
 const label={operation:'building-label',targetId:labels[i%labels.length],label:'Workshop '+i};
 const move=()=>host.previewMove({targetId,dx:0,dy:i%4===0?-.1:.1});
 const before=digest(),name=i%2?'label':'move';
 const draft=()=>i%2?host.previewLand(label):move();
 if(i%5===0){
  const h=host.history();draft();host.cancelMove();assert.deepEqual(host.history(),h);assert.equal(digest(),before);counts.canceled++;
 }
 measure(name,()=>commit(draft()));counts.edits++;const after=digest();assert.notEqual(after,before);
 prev.push(after);if(prev.length>33)prev.shift();
 if(i%3===0){
  measure('undo',()=>host.undo());assert.equal(digest(),before);counts.undo++;
  const h=host.history();
  assert.throws(()=>host.previewMove({targetId,dx:1e-18,dy:0}),e=>e.diagnostic?.code==='GEOMETRIC_CONFLICT');
  counts.illegal++;assert.deepEqual(host.history(),h);assert.equal(before,digest());
  measure('redo',()=>host.redo());assert.equal(digest(),after);counts.redo++;
 }
 assert.equal(host.history().undo,Math.min(i,32));assert.equal(host.history().redo,0);assert(host.history().bytes<=host.history().byteLimit);
 if(!(i%20)){
  const bytes=host.save();counts.save++;const reader=nwCreateEditorHost();reader.open(bytes);counts.reopen++;
  assert.deepEqual(ordered(reader.view().document.project),ordered(project()));assert.equal(reader.history().undo,0);
 }
 if(!(i%50))sample(i);
}
for(let i=31;i>=0;i--){host.undo();assert.equal(digest(),prev[i]);counts.undo++}
for(let i=1;i<=32;i++){host.redo();assert.equal(digest(),prev[i]);counts.redo++}
assert.equal(digest(),'e906f4c4f3f66f68eb58ab19e724f0cfb80ef6c4dbcaec85ed8001584cac80c0');sample(600);log({pass:true,counts,hash:digest(),times});
