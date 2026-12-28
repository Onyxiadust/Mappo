import assert from 'node:assert/strict';
globalThis.document={currentScript:{textContent:'/* isolated runner */'}};
let worker;
globalThis.Worker=class {
 constructor(){worker=this;this.sent=[]}
 postMessage(m){this.sent.push(m)}
 terminate(){this.stopped=true}
 deliver(data){this.onmessage({data})}
};
const {nwStudioRunner}=await import('../../src/native/studio-worker.js');
const runner=nwStudioRunner(()=>{}),job={current:()=>true};
async function install(scene){
 const done=runner.run(job,{},()=>assert.fail('unexpected fallback'));
 const id=worker.sent.at(-1).id;
 worker.deliver({ready:true});
 worker.deliver({id,owner:id,result:scene});
 assert.equal(await done,scene);
}
const a={worldId:'same',plan:{}},b={worldId:'same',plan:{}};
await install(a);
const delivered=[];
const report=image=>delivered.push(image);
assert(runner.refine(a,{backdrop:true},report));
const first=worker.sent.at(-1);
assert.equal(first.source,undefined);
runner.cancelFrame(true);
assert(!runner.refine(a,{backdrop:true},report));
assert(runner.refine(a,{zoom:2},report));
assert(runner.refine(a,{zoom:3},report));
assert(!runner.refine(a,{backdrop:true},report));
assert.equal(worker.sent.at(-1),first);
worker.deliver({frame:first.frame,image:'coverage'});
const next=worker.sent.at(-1);
assert.equal(next.view.zoom,3);
worker.deliver({frame:next.frame,image:'sharp'});
assert.deepEqual(delivered,['coverage','sharp']);
assert(runner.refine(a,{backdrop:true},report));
const stale=worker.sent.at(-1);
await install(b);
let closed=0;
worker.deliver({frame:stale.frame,image:{close(){closed++}}});
assert.equal(closed,1);
assert(!runner.refine(a,{backdrop:true},report));
assert(runner.refine(b,{backdrop:true},report));
const late=worker.sent.at(-1);
runner.close();
worker.deliver({frame:late.frame,image:{close(){closed++}}});
assert.equal(closed,2);
assert.deepEqual(delivered,['coverage','sharp']);
console.log('PASS compact request priority, same-scene reuse, latest camera, disposal on draft replacement and close');
