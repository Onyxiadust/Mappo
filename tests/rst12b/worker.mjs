import assert from 'node:assert/strict';
globalThis.document={currentScript:{textContent:'/* test */'}};
let worker,serial=0;
const timers=new Map();
globalThis.setTimeout=(run,ms)=>{timers.set(++serial,{run,ms});return serial};
globalThis.clearTimeout=id=>timers.delete(id);
function expire(){
 assert.equal(timers.size,1);
 const {run,ms}=timers.get(serial);
 assert([650,950].includes(ms));
 timers.delete(serial);run();
}
globalThis.Worker=class{
 constructor(){worker=this;this.messages=[]}
 postMessage(data){this.messages.push(data)}
 deliver(data){this.onmessage({data})}
 terminate(){}
};
const {nwStudioRunner}=await import('../../src/native/studio-worker.js');
const runner=nwStudioRunner(()=>{}),view={camera:{x:0,y:1,zoom:2},density:50,coverage:75,detail:100};
const job={current:()=>true},bytes=new Uint8Array([4,5]),hint={test:1};
async function edit(){
 const city={bytes:new Uint8Array([1,2,3]),summary:{buildings:{}},plan:{}};
 const result=runner.run(job,{kind:'settlement',view},()=>assert.fail('unexpected fallback'));
 const id=worker.messages.at(-1).id;
 worker.deliver({ready:true});
 worker.deliver({id,owner:id,image:{},result:{city}});
 assert.equal((await result).city,city);
 worker.deliver({survey:id,hint});
 return {city,id};
}
function pan(city){
 assert(runner.refine(city,view,()=>{}));
 const frame=worker.messages.at(-1).frame;
 assert(frame);
 return ()=>worker.deliver({frame,image:{close(){}}});
}
const {city,id}=await edit();
const first=pan(city);
assert(runner.refine(city,view,()=>{}));
expire();first();
assert.equal(timers.size,0);
worker.deliver({frame:worker.messages.at(-1).frame,image:{}});
expire();
assert.deepEqual(worker.messages.filter(m=>m.prepare).map(m=>m.prepare),[id]);
worker.deliver({prepared:id,bytes});
let survey;
assert.equal(runner.take(city,view,v=>survey=v),bytes);
assert.equal(survey,hint);
assert.equal(runner.take(city,view),null);
const stale=await edit(),finish=pan(stale.city);
expire();
const next=await edit();finish();expire();
assert.equal(worker.messages.at(-1).prepare,next.id);
worker.deliver({prepared:stale.id,bytes});
assert.equal(runner.take(next.city,view),null);
for(const issue of ['bytes','identity','detail','forests','coverage']){
 const a=await edit();expire();worker.deliver({prepared:a.id,bytes});
 const settings={...view};
 if(issue==='bytes')a.city.bytes[0]++;
 if(issue==='identity')a.city={...a.city};
 if(issue==='forests')a.city.forestDrafts=new Map([['key',{}]]);
 if(issue in settings)settings[issue]++;
 assert.equal(runner.take(a.city,settings,()=>assert.fail(issue)),null);
}
const last=await edit();pan(last.city);expire();runner.close();
assert.equal(timers.size,0);
console.log('PASS camera overlap, latest owner, single use, stale survey, identity, changed bytes, detail, coverage, forest and close');
