'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {opened,sha}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
const [file,side]=process.argv.slice(2),src=opened(file),pin=src.sha256;
assert.equal(pin,require(side==='A'?'../rviv05/reference.json':'./reference.json').sha256);
const {prefix,suffix}=select(src).cuts;
const api=new Function(prefix+'return {nwCreateEditorHost,nwEmptyCanvas,styledDecoration,nwCreateAppearanceAdmission,nwValidateCanvas,nwCreateStructureMeter,nwEncodeCityPaletteValue,nwCanvasCanonicalKeys};'+suffix)();
const log=d=>console.log(JSON.stringify({pin,side,...d}));
function create(){
 let i=0;
 return api.nwCreateEditorHost({now:()=> '2026-12-25T12:00:00.000Z',entropy:()=>(++i).toString(16).padStart(32,'0')});
}
const h=create();h.open(Buffer.from(JSON.stringify(require('../rviv05/cases.json').Small.doc)));
const start=h.view(),base=start.document.canvas??api.nwEmptyCanvas();
const bench=i=>({...api.styledDecoration('bench',i,4,75,1),independent:true});
const state=i=>({...base,decorations:[bench(i)]});
const preview=(s,expectedRevision=h.view().revision)=>h.previewCanvasAppearance({text:typeof s==='string'?s:JSON.stringify(s),expectedRevision});
function rejected(test,f){
 const v=h.view(),history=h.history(),before=sha(h.save());
 let error;try{f()}catch(e){error=e}
 assert(error,test);assert.equal(h.view(),v);assert.equal(sha(h.save()),before);assert.deepEqual(h.history(),history);
 log({test,code:error.diagnostic?.code??error.code,message:error.message,pass:true})
}
rejected('stale expected revision',()=>preview(state(1),start.revision+1));
rejected('duplicate field',()=>preview(JSON.stringify(state(1)).replace('"kind":"bench"','"kind":"bench","kind":"bench"')));
rejected('bad scale',()=>preview({...base,decorations:[{...bench(1),scale:0}]}));
rejected('negative zero',()=>preview(JSON.stringify(state(2)).replace('"turn":75','"turn":-0')));
rejected('unsupported key',()=>preview({...state(1),alien:2}));
rejected('oversize rows',()=>preview({...base,decorations:Array(9217).fill(bench(1))}));
const discarded=preview(state(1));assert(h.isReviewCurrent(discarded));h.cancelMove();
rejected('cancel',()=>h.applyMove(discarded,[]));
const first=preview(state(1)),second=preview(state(2));
rejected('replaced',()=>h.applyMove(first,[]));
const unauthorized=preview(state(3));
rejected('nonempty consent',()=>h.applyMove(unauthorized,['wrong']));
const forged=preview(state(4));
rejected('copied token',()=>h.applyMove({...forged},[]));
const intended={text:JSON.stringify(state(5)),expectedRevision:h.view().revision};
const r=h.previewCanvasAppearance(intended);
intended.text=JSON.stringify(state(7));
assert(Object.isFrozen(r)&&Object.isFrozen(r.plan)&&Object.isFrozen(r.plan.areas[0])&&Object.isFrozen(r.canvasState.decorations[0]));
assert.throws(()=>{r.canvasState.decorations[0].x=222},TypeError);
h.applyMove(r,[]);assert.equal(h.view().document.canvas.decorations[0].x,5);
rejected('repeat',()=>h.applyMove(r,[]));
rejected('unchanged',()=>preview(state(5)));
const after=sha(h.save());
h.undo();h.redo();assert.equal(sha(h.save()),after);
const desc=preview(state(8));h.applyMove(desc,[]);
const clear=preview(base);h.applyMove(clear,[]);assert.deepEqual(h.view().document.canvas,start.document.canvas);
h.undo();assert.equal(h.view().document.canvas.decorations[0].x,8);
const fork=preview(state(9));h.applyMove(fork,[]);assert.equal(h.history().redo,0);
const saved=h.save(),reader=create();reader.open(saved);assert.deepEqual(reader.view().document.canvas,h.view().document.canvas);
log({test:'immutable apply, clear, redo, branch and reopen',hash:sha(saved),history:h.history(),pass:true});
if(side==='B'){
 const meter=api.nwCreateStructureMeter,admit=api.nwCreateAppearanceAdmission();
 for(const count of [1,10,100,1000]){
  const obj={...base,decorations:Array.from({length:count},(_,j)=>bench(j))};
  const canonical=()=>api.nwValidateCanvas(obj,start.document.project).state;
  const a=canonical(),b=canonical(),m1=meter(),m2=meter();
  const bytes=admit.record(a,m1);
  assert.deepEqual(bytes,api.nwEncodeCityPaletteValue(a,m2));
  assert.deepEqual(m1.snapshot(),m2.snapshot());assert.deepEqual(a,b);admit.matched(a,b);
  for(const canvas of [a,b,structuredClone(b)]){
   const doc={project:null,title:'夏\\fórest🌲',nested:[3,{a:1,z:false}],canvas};
   const old=meter(),now=meter(),full=api.nwEncodeCityPaletteValue(doc,old);
   assert.equal(admit.size(doc,now),full.byteLength);
   assert.deepEqual(now.snapshot(),old.snapshot());
   const limit=old.snapshot().spent;
   assert.equal(admit.size(doc,meter(limit)),full.byteLength);
   assert.throws(()=>admit.size(doc,meter(limit-1)));
   assert.throws(()=>api.nwEncodeCityPaletteValue(doc,meter(limit-1)));
  }
  log({test:'canonical identity, fresh identity, mutable copy, Unicode envelope, exact and exhausted budgets',count,pass:true});
 }
}
