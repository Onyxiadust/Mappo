// Check the shipped scheduler with delayed and stale worker replies.
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const file=opened(process.argv[2]);
assert.equal(file.sha256,require('./reference.json').sha256);
const {prefix,suffix}=select(file).cuts;
const factory=new Function('globalThis','document','window','Worker','OffscreenCanvas',
 'setTimeout','clearTimeout',prefix+'return {nwTravelPyramid};'+suffix);
function setup(){
 const timers=new Map(),workers=[];
 const schedule=(fn,ms)=>{timers.set(fn,ms);return fn};
 const cancel=fn=>timers.delete(fn);
 const win={setTimeout:schedule,clearTimeout:cancel};
 const doc=win.document={defaultView:win,currentScript:{textContent:'x'},getElementById:()=>null};
 class Worker{
  constructor(){workers.push(this);this.events=[]}
  postMessage(data){this.events.push(data)}
  send(data){this.onmessage({data})}
 }
 const {nwTravelPyramid}=factory(win,doc,win,Worker,class {},schedule,cancel);
 const canvas={ownerDocument:doc,isConnected:true,dataset:{}},ctx={canvas};
 const open=(key,previous)=>nwTravelPyramid(ctx,{scene:{key,plan:{bounds:{minX:-500,maxX:500,minY:-500,maxY:500}}},
  view:{camera:{x:0,y:0,zoom:1},width:1000,height:750,dpr:1}}, {}, {}, previous?.dispose(true));
 function step(ms){
  assert.equal(timers.size,1);
  const [[fn,delay]]=timers;
  assert.equal(delay,ms);timers.delete(fn);fn();
 }
 const first=open('first');step(180);
 const [worker]=workers;
 assert.equal(worker.events[0].job.scene.key,'first');
 return {step,workers,worker,first,open,state:canvas.dataset,timers};
}
// Acknowledgment is not a bitmap. It may arrive on either side of disposal.
for(const early of [false,true]){
 const {step,worker,first,open,state,timers}=setup();
 if(early)worker.send({prepared:true});
 const second=open('second',first);
 if(!early)worker.send({prepared:true});
 assert.deepEqual(worker.events.slice(1),[{release:true}]);
 assert.equal(state.rwOverview,'false');
 step(180);
 worker.send({released:true});
 assert.equal(worker.events[2].job.scene.key,'second');
 worker.send({prepared:true});
 second.resume();
 assert.equal(worker.events.length,3);
 step(180);
 assert.deepEqual(worker.events[3],{part:worker.events[2].part});
 assert.equal(worker.events[3].part.pad,0);
 let closed=0;
 const third=open('third',second);
 worker.send({bitmap:{close(){closed++}}});
 assert.equal(closed,1);
 assert.equal(state.rwOverview,'false');
 assert.equal(worker.events.length,5);
 worker.send({released:true});step(180);
 worker.send({prepared:true});step(180);
 worker.send({bitmap:{close(){closed++}}});
 assert.equal(state.rwOverview,'true');
 assert.equal(worker.events.at(-1).part.pad,64);
 third.dispose();assert.equal(closed,2);assert.equal(timers.size,0);
}
// Motion outlasting the quiet interval holds the grant until the next resume.
{
 const {step,worker,first,state}=setup();
 worker.send({prepared:true});
 state.rwMotion='true';first.prioritize(false);step(180);
 first.resume();assert.equal(worker.events.length,1);
 state.rwMotion='false';first.resume();
 assert.deepEqual(worker.events[1],{part:worker.events[0].part});
 first.dispose();
}
// A queued or newly requested foreground restore bypasses the background delay.
for(const queued of [false,true]){
 const {step,worker,first,timers}=setup();
 if(!queued)worker.send({prepared:true});
 const paint=first.restore.start(()=>assert.fail('retired task'));
 const target={canvas:{width:100,height:100},getTransform:()=>({a:1,d:1})};
 assert.throws(()=>paint(target,worker.events[0].job,{}),e=>e===first.restore.pending);
 if(queued){
  assert.equal(worker.events.length,1);
  worker.send({prepared:true});
 }
 assert.equal(worker.events[1].restore.id,1);
 assert.equal(worker.events[1].job,undefined);
 first.restore.cancel();
 let closed=false;
 worker.send({id:1,bitmap:{close(){closed=true}}});
 assert.equal(closed,true);assert.equal(worker.events.length,2);
 step(180);
 assert.deepEqual(worker.events[2],{part:worker.events[0].part});
 first.dispose();assert.equal(timers.size,0);
}
for(const fault of ['onerror','onmessageerror']){
 const {worker,first,state,timers}=setup();
 worker.send({prepared:true});
 worker[fault]({preventDefault(){}});
 assert.equal(state.rwSource,'idle');
 assert.deepEqual(worker.events.slice(1),[{stop:true}]);
 first.dispose();assert.equal(timers.size,0);
}
console.log('PASS scene release, stale acknowledgment and bitmap, one clone, motion, restore priority, errors and teardown');
