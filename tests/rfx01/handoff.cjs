// Check the shipped scheduler with delayed and stale worker replies.
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const file=opened(process.argv[2]);
const mode=process.argv[3];
assert(process.argv.length===3||process.argv.length===4&&mode==='--current');
const pin=mode?require('../../scripts/development/current-preview.cjs').currentPreview().reference:require('./reference.json');
assert.equal(file.sha256,pin.sha256);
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
 const middle=open('middle',first);
 assert.deepEqual(worker.events[1],{release:true});
 return {step,workers,worker,open,middle,state:canvas.dataset,timers};
}
for(const early of [true,false]){
 const {step,workers,worker,open,middle,state,timers}=setup();
 let closed=0;
 const bitmap={close(){closed++}};
 if(early)worker.send({released:true});
 step(180);
 if(!early){
  assert.equal(worker.events.length,2);
  worker.send({bitmap,id:1});
  assert.equal(closed,1);assert.equal(state.rwOverview,'false');
 }
 const latest=open('latest',middle);
 step(180);
 worker.send({released:true});
 assert.equal(workers.length,1);
 assert.equal(worker.events.at(-1).job.scene.key,'latest');
 assert.equal(timers.size,0);
 worker.send({bitmap});
 assert.equal(state.rwOverview,'true');
 latest.dispose();
 assert.equal(worker.events.at(-1).stop,true);
 assert.equal(closed,early?1:2);
}
for(const mode of ['timeout','error','dispose']){
 const {step,worker,workers,middle,state,timers}=setup();
 step(180);
 if(mode==='timeout'){
  step(15000);assert.equal(state.rwSource,'idle');
  worker.send({released:true});assert.equal(state.rwSource,'idle');
 }else if(mode==='error'){
  worker.onerror({});assert.equal(workers.length,2);
  assert.equal(workers[1].events[0].job.scene.key,'middle');
 }
 middle.dispose();
 assert.equal(timers.size,0);assert.equal(worker.events.at(-1).stop,true);
}
console.log('PASS ordered handoff, delayed restore disposal, pending replacements, worker failure, timeout and shutdown');
