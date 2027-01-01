// node --expose-internals tests/batch12/world.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const {nwCreateEditorHost}=new Function(prefix+'return {nwCreateEditorHost};'+suffix)();
const h=nwCreateEditorHost();
const reset=()=>h.generate({name:'Artwork',preset:'small',seed:42});
const building=()=>h.view().document.project.world.entities.find(e=>e.kind==='building');
const submit=r=>h.applyMove(r,r.effects.map(x=>x.id));
const review=q=>h.previewLand({targetId:building().id,...q});
const move=(dx,dy)=>h.previewMove({targetId:building().id,dx,dy});
function refuse(fn,code,pattern){
 const view=h.view(),history=h.history();
 assert.throws(fn,e=>e.diagnostic?.code===code&&pattern.test(e.message));
 assert.deepEqual(h.view(),view);
 assert.deepEqual(h.history(),history);
}
for(const action of ['undo','redo']){
 reset();
 const r=move(0,.1);
 refuse(()=>h[action](),'INVALID_INPUT',/history/i);
 assert(h.isReviewCurrent(r));submit(r);
 const stale=move(0,.1);
 h.undo();assert(!h.isReviewCurrent(stale));
 h.redo();assert(!h.isReviewCurrent(stale));
}
reset();
for(const dx of [1e-18,-1e-18])refuse(()=>move(dx,0),'GEOMETRIC_CONFLICT',/precision/);
submit(move(1e-18,.1));h.undo();
const frame={x:0,y:0,ux:1,uy:0,vx:0,vy:1,opacity:1,clip:true};
const reversed=Object.fromEntries(Object.entries(frame).reverse());
const pixels=Buffer.alloc(4096,255);
const image=()=>({format:'rgba8',width:1024,height:1,rgba:pixels.toString('base64').match(/.{1,4092}/g)});
const attach={operation:'building-image-attach',imagery:image(),placement:frame};
const align=placement=>({operation:'building-image-align',placement});
assert.equal(attach.imagery.rgba.length,2);
submit(review(attach));
submit(review(align({...frame,opacity:.5})));h.undo();
const prior=building();
assert.equal(h.history().redo,1);
for(const q of [align(reversed),{...attach,placement:reversed},{operation:attach.operation,imagery:image()}]){
 refuse(()=>review(q),'INVALID_INPUT',/unchanged/);
}
const invalid=image();invalid.rgba.pop();
refuse(()=>review({...attach,imagery:invalid}),'INVALID_INPUT',/./);
h.redo();assert.equal(building().payload.imagePlacement.opacity,.5);
h.undo();
pixels[pixels.length-1]=0;
assert.equal(image().rgba[0],attach.imagery.rgba[0]);
submit(review({operation:attach.operation,imagery:image()}));
assert.equal(h.history().redo,0);
assert.deepEqual(building().payload.imagery,image());
h.undo();assert.deepEqual(building(),prior);h.redo();
const remapped={...image(),width:512,height:2};
submit(review({operation:attach.operation,imagery:remapped}));
assert.deepEqual(building().payload.imagery,remapped);
assert.deepEqual(building().payload.imagePlacement,frame);
h.open(h.save());assert.deepEqual(building().payload.imagery,remapped);
assert.equal(opened(file).sha256,pin);
console.log('PASS empty and real replay, precision, field order, opacity, multi-chunk comparisons, dimensions, malformed image, reopen');
