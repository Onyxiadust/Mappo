import assert from 'node:assert/strict';
globalThis.document={currentScript:{textContent:'/* offline */'}};
let port;
globalThis.Worker=class{
 constructor(){port=this;this.messages=[];}
 postMessage(data){this.messages.push(data)}
 deliver(data){this.onmessage({data})}
 terminate(){this.stopped=true}
};
const {nwStudioRunner}=await import('../../src/native/studio-worker.js');
const runner=nwStudioRunner(()=>{});
const job={current:()=>true};
const view={density:70,detail:100,coverage:50};
const make=()=>({plan:{},bytes:new Uint8Array([7,8]),summary:{buildings:{}}});
const prepared=new Uint8Array([1,2]);
let serialWait=0;
async function prepare(){
 const scene=make();
 const promise=runner.run(job,{kind:'regional'},()=>assert.fail('unexpected fallback'));
 const id=port.messages.at(-1).id;
 port.deliver({ready:true});port.deliver({id,owner:id,result:scene});
 assert.equal(await promise,scene);
 const overview=runner.overview(job,scene,view);
 port.deliver({id:port.messages.at(-1).id,owner:id,image:{}});
 await overview;
 await new Promise(r=>setTimeout(r,serialWait++?710:1010));
 assert.equal(port.messages.at(-1).prepare,id);
 return {scene,id};
}
let a=await prepare();
port.deliver({prepared:a.id,bytes:prepared});
const hint={yards:1};
port.deliver({survey:a.id,hint});
let got;
assert.equal(runner.take(a.scene,view,data=>got=data),prepared);
assert.equal(got,hint);
assert.equal(runner.take(a.scene,view),null);
a=await prepare();
port.deliver({prepared:a.id,bytes:prepared});
assert.equal(runner.take(a.scene,{...view,density:0}),null);
a=await prepare();
port.deliver({prepared:a.id,bytes:prepared});a.scene.bytes[1]++;
assert.equal(runner.take(a.scene,view),null);
a=await prepare();
const b=await prepare();
port.deliver({prepared:a.id,bytes:prepared});
port.deliver({survey:a.id,hint});
assert.equal(runner.take(b.scene,view,()=>assert.fail('stale survey')),null);
a=await prepare();port.deliver({prepared:a.id,bytes:prepared});
a.scene.forestDrafts=new Map([['grove',{}]]);
assert.equal(runner.take(a.scene,view),null);
runner.close();assert(port.stopped);
console.log('PASS single-use, density change, byte mutation, stale reply, unsaved forest and close');
// A preset selected on the first displayed frame must not queue behind
// preparation of a discarded map.
const frames=new Map();
let serial=0;
globalThis.requestAnimationFrame=f=>{frames.set(++serial,f);return serial};
globalThis.cancelAnimationFrame=id=>frames.delete(id);
const flight=nwStudioRunner(()=>{});
const scene=make();
let work=flight.run(job,{kind:'regional'},()=>assert.fail());
port.deliver({ready:true});port.deliver({id:1,owner:1,result:scene});
await work;
work=flight.overview(job,scene,view);
port.deliver({id:2,owner:1,image:{}});
await work;
assert.equal(frames.size,1);
const paint=frames.get(serial);frames.delete(serial);paint();
assert.equal(frames.size,1);
work=flight.run(job,{kind:'terrain'},()=>assert.fail());
assert.equal(frames.size,0);
assert.deepEqual(port.messages.map(m=>m.request.kind),['regional','overview','terrain']);
port.deliver({id:3,result:make()});await work;
flight.close();
console.log('PASS immediate replacement cancels speculation before presentation');
// Terrain bytes can be omitted only once, and only on the same port.
const transport=nwStudioRunner(()=>{});
async function deliver(request,result){
 const response=transport.run(job,request,()=>assert.fail());
 const message=port.messages.at(-1);
 port.deliver({ready:true});port.deliver({id:message.id,result});
 await response;
 return message.request;
}
const coast=make();
await deliver({kind:'terrain'},coast);
const input={kind:'regional',source:coast};
const omitted=await deliver(input,make());
assert.equal(omitted.fromTerrain,true);
assert.equal(omitted.source,null);
assert.equal((await deliver(input,make())).source,coast);
await deliver({kind:'terrain'},coast);
coast.bytes[1]++;
assert.equal((await deliver(input,make())).source,coast);
await deliver({kind:'terrain'},coast);
transport.close();
assert.equal((await deliver(input,make())).source,coast);
transport.close();
console.log('PASS resident transfer once, changed terrain and reopened worker');
