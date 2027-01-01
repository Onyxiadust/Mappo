import assert from 'node:assert/strict';
globalThis.document={currentScript:{textContent:'/* offline test */'}};
let port;
globalThis.Worker=class {
 constructor(){port=this;this.sent=[];}
 postMessage(message){this.sent.push(message);}
 terminate(){this.stopped=true;}
 deliver(data){this.onmessage({data});}
};
const {nwStudioRunner,nwServeStudio}=await import('../../src/native/studio-worker.js');
const replies=[];
const runner=nwStudioRunner(()=>{});
const job={current:()=>true};
const a={plan:{},worldId:'same'},b={plan:{},worldId:'same'};
async function load(scene){
 const output=runner.run(job,{},()=>assert.fail('unexpected fallback'));
 port.deliver({ready:true});
 const {id}=port.sent.at(-1);
 port.deliver({id,owner:id,result:scene});
 assert.equal(await output,scene);
}
await load(a);
const ready=image=>replies.push(image);
let closed=0;
const stale={close(){closed++}};
assert(runner.refine(a,1,ready));
const first=port.sent.at(-1);
assert(runner.refine(a,2,ready));
assert(runner.refine(a,3,ready));
assert.equal(first,port.sent.at(-1));
port.deliver({frame:first.frame,image:stale});
const last=port.sent.at(-1);
assert.equal(last.view,3);assert.equal(closed,1);
port.deliver({frame:last.frame,image:'latest'});
assert.deepEqual(replies,['latest']);
runner.refine(a,4,ready);
const old=port.sent.at(-1);
await load(b);
assert(!runner.refine(a,5,ready));
port.deliver({frame:old.frame,image:stale});
assert.equal(closed,2);
assert(runner.refine(a,6,ready,true));
const rebound=port.sent.at(-1);
assert.equal(rebound.source,a);assert.equal(rebound.owner,-rebound.frame);
port.deliver({frame:rebound.frame,image:'restored'});
assert.equal(replies.pop(),'restored');
assert(runner.refine(a,7,ready));
assert.equal(port.sent.at(-1).source,undefined);
assert.equal(port.sent.at(-1).owner,rebound.owner);
port.onerror({preventDefault(){}});
assert(port.stopped);assert.deepEqual(replies,['latest',null]);
assert(!runner.refine(b,7,ready));
assert.equal(await runner.run(job,{},()=>42),42);
runner.close();
const posted=[];
globalThis.OffscreenCanvas=class {};
globalThis.postMessage=msg=>posted.push(msg);
nwServeStudio(function*(request){return request.scene},(scene,view)=>({scene,view}));
const send=data=>globalThis.onmessage({data});
send({id:1,request:{scene:a}});
send({id:2,request:{scene:b}});
send({frame:9,owner:1,view:99});
assert.deepEqual(posted.at(-1),{frame:9});
send({frame:10,owner:2,view:100});
assert.equal(posted.at(-1).image.scene,b);
assert.equal(posted.at(-1).image.view,100);
send({frame:11,owner:-11,source:a,view:101});
assert.equal(posted.at(-1).image.scene,a);
send({frame:12,owner:2,view:102});
assert.deepEqual(posted.at(-1),{frame:12});
console.log('PASS queue coalescing, superseded bitmap disposal, worker error fallback and draft ownership');
