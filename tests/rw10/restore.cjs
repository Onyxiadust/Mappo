// node --expose-internals tests/rw10/restore.cjs verified-editor.html sha256 [--rw10|--rw11|--rw12|--rw13|--rw14]
// Drive the compiled scheduler with explicit worker replies and a fake clock.
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const option=process.argv[4], archived=option==='--rw10';
const checkpoints=new Map([
 ['--rw10', ['RW-10',()=>require('./reference.json')]],
 ['--rw11', ['RW-11',()=>require('../rw11/reference.json')]],
 ['--rw12', ['RW-12',()=>require('../rw12/reference.json')]],
 ['--rw13', ['RW-13',()=>require('../rw13/reference.json')]],
 ['--rw14', ['RW-14',()=>require('../rw14/reference.json')]],
 ['--rw15',['RW-15',()=>require('../rw15/reference.json')]],
 [undefined,[null,()=>require('../../scripts/development/current-preview.cjs').currentPreview().reference]]
]);
assert(checkpoints.has(option));
const [milestone,readReference]=checkpoints.get(option);
const reference=readReference();
const [path,pin]=process.argv.slice(2),input=opened(path);
assert.equal(process.argv.length,option?5:4);
if(option)assert.equal(reference.milestone,milestone);
assert.equal(pin,reference.sha256);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const factory=new Function('globalThis','document','window','Worker','OffscreenCanvas',
 'setTimeout','clearTimeout',prefix+'return {nwTravelRestore,nwTravelPyramid,nwCliffStores};'+suffix);

function harness(blocked=false){
 const timers=new Map(),jobs=[],images=[],drawn=[],state={};
 let wakes=0;
 const schedule=(fn,ms)=>{timers.set(fn,ms);return fn};
 const clear=fn=>timers.delete(fn);
 const win={setTimeout:schedule,clearTimeout:clear};
 const doc=win.document={defaultView:win,currentScript:{textContent:'test'},
  getElementById:id=>id==='nw-startup'?{}:null};
 class Worker{
  constructor(){if(blocked)throw Error('Worker denied')}
  postMessage(job){if(!job.stop)jobs.push({worker:this,job})}
 }
 const api=factory(win,doc,win,Worker,class {},schedule,clear);
 const canvas={ownerDocument:doc,dataset:state,isConnected:true,width:1000,height:750};
 const ctx={canvas,getTransform:()=>({a:1,d:1}),save(){},restore(){},resetTransform(){},
  drawImage(image,x,y){
   assert.equal(x,0);assert.equal(y,0);assert(!image.closed);
   drawn.push(image);
  }};
 const scene={plan:{bounds:{minX:-100,maxX:100,minY:-100,maxY:100}}};
 const at=(x,zoom=4)=>({scene,view:{camera:{x,y:0,zoom},dpr:1,width:canvas.width,height:canvas.height}});
 const cache=api.nwTravelPyramid(ctx,at(0),{},{}),restore=cache.restore;
 const paint=restore.start(()=>wakes++);
 function pending(frame,options={}){
  const count=drawn.length;
  assert.throws(()=>paint(ctx,frame,options),error=>error===restore.pending);
  assert(restore.waiting);assert.equal(state.rwRestore,'pending');
  assert.equal(drawn.length,count,'Painted an incomplete frame');
 }
 function reply(item=jobs.shift(),wrongSize=false){
  const {worker,job:{restore:spec,part}}=item;
  const image={width:spec?spec.w+Number(wrongSize):part.w+2*part.pad,
   height:spec?spec.h:part.h+2*part.pad,detail:!!spec,
   close(){assert(!this.closed,'Released twice');this.closed=true}};
  images.push(image);
  worker.onmessage({data:{bitmap:image,id:spec?.id,stats:{id:spec?.id}}});
  return image;
 }
 function fetch(frame){
  pending(frame);
  if(jobs[0].job.part)reply();
  assert.equal(jobs.length,1);
  const spec=jobs[0].job.restore;
  assert.deepEqual(spec.view,frame.view);
  const image=reply();
  assert.deepEqual(paint(ctx,frame,{}),{id:spec.id});
  assert.equal(state.rwRestore,'ready');
  assert.equal(drawn.at(-1),image);assert(!restore.waiting);
  return image;
 }
 function dispose(){
  cache.dispose();
  assert.equal(timers.size,0);
  assert(images.every(i=>i.closed),'Leaked bitmap');
  for(const field of ['rwRestore','rwApplied','rwDiscarded'])assert(!(field in state));
 }
 return {cache,restore,at,state,jobs,timers,canvas,drawn,pending,reply,fetch,dispose,
  cliffStore(store){api.nwCliffStores.set(ctx,store)},
  reuse(frame,image){
   paint(ctx,frame,{});
   assert.equal(state.rwRestore,'reuse');assert.equal(drawn.at(-1),image);
  },get wakes(){return wakes}};
}

// The in-flight overview finishes first. Queue only the latest camera ahead
// of the next background tile and never apply an obsolete completion.
{
 const h=harness();
 h.pending(h.at(0));h.pending(h.at(1));h.pending(h.at(1));
 assert.equal(h.jobs.length,1);assert(h.jobs[0].job.part);
 assert.equal(h.timers.size,1);
 h.reply();
 assert.equal(h.jobs[0].job.restore.view.camera.x,1);
 h.pending(h.at(2));
 assert.equal(h.jobs.length,1);
 assert(h.reply().closed);assert.equal(h.wakes,0);
 assert.equal(h.jobs[0].job.restore.view.camera.x,2);
 const stale=h.reply();
 assert.equal(h.wakes,1);assert(!stale.closed);assert.equal(h.drawn.length,0);
 h.restore.cancel();
 assert(stale.closed);assert.equal(h.state.rwDiscarded,'3');
 h.fetch(h.at(3));assert.equal(h.state.rwApplied,'1');
 h.pending(h.at(4));h.reply();
 const late=h.jobs.shift(),callback=late.worker.onmessage;
 h.dispose();
 const after={...h.state};
 assert(h.reply({...late,worker:{onmessage:callback}}).closed);
 assert.equal(h.wakes,2);assert.deepEqual(h.state,after);
}

// Queueing a draw and accepting the reply occupy two passes. The
// matching shadow geometry must survive both when reversing a pan.
{
 const h=harness();
 const stamp={W:1000,H:750,zoom:4,used:5,path:[{x:1,y:2}],target:{}};
 const wrong={...stamp,zoom:3};
 h.cliffStore({active:true,refill:1,frame:6,items:new Map([['a',stamp],['b',wrong]])});
 h.pending(h.at(10));h.reply();
 assert.deepEqual(h.jobs[0].job.restore.shadows.map(s=>s.id),['a']);
 assert.equal(stamp.used,6);assert.equal(wrong.used,5);
 h.dispose();
}

// Restore only the same sampling grid. Easing roundoff may match, but
// a changed pixel phase, zoom, threshold side or label gutter may not.
{
 const h=harness(),first=h.fetch(h.at(0));
 h.reuse(h.at(0,4+1e-15),first);
 h.pending(h.at(.125));h.pending(h.at(0,4.01));
 h.pending(h.at(0),{insetX:2,contourOverlay:{}});
 assert.equal(h.state.rwDiscarded,'2');
 h.reuse(h.at(0),first);
 h.fetch(h.at(0,5));h.pending(h.at(0,5+1e-15));
 h.dispose();
}

// Exercise both the entry and pixel limits. Touching an older frame
// must make it newer than an untouched neighbor.
for(const [width,height,count] of [[1000,750,4],[3840,1357,2]]){
 const h=harness();Object.assign(h.canvas,{width,height});
 const frames=Array.from({length:count},(_,i)=>h.fetch(h.at(i)));
 h.reuse(h.at(0),frames[0]);
 frames.push(h.fetch(h.at(count)));
 assert.deepEqual(frames.filter(i=>i.closed),[frames[1]]);
 const live=frames.filter(i=>!i.closed);
 assert.equal(live.length,count);assert(live.length*width*height<=12000000);
 Object.assign(h.canvas,{width:4000,height:3200});
 const large=h.fetch(h.at(0));
 assert(frames.every(i=>i.closed));assert(!large.closed);
 h.dispose();
}

// RW-11 holds a free worker between gesture start and final pose,
// including the window before the first moving frame. It must release
// with no duplicate tile on completion, cancellation and exact reuse.
if(!archived){
 const h=harness();
 h.reply();
 assert.equal(h.jobs.length,1);
 h.cache.prioritize(false);
 h.reply();
 assert.equal(h.jobs.length,0);
 const [[guard]]=h.timers;
 h.state.rwMotion='true';
 h.timers.delete(guard);guard();
 assert.equal(h.jobs.length,0);
 assert(h.cache.prioritize(true));
 const f=h.at(1);
 h.pending(f);
 assert.equal(h.jobs.length,1);assert(h.jobs[0].job.restore);
 h.cache.prioritize(false);
 assert(h.reply().closed);assert.equal(h.wakes,0);
 assert.equal(h.jobs.length,0);
 const img=h.fetch(h.at(2));
 assert.equal(h.jobs.length,0);
 h.state.rwMotion='false';
 h.cache.resume();h.cache.resume();
 assert.equal(h.jobs.length,1);assert(h.jobs[0].job.part);
 h.cache.prioritize(false);h.reply();
 h.reuse(h.at(2),img);h.cache.resume();
 assert.equal(h.jobs.length,1);assert(h.jobs[0].job.part);
 h.cache.prioritize(false);h.reply();
 assert.equal(h.jobs.length,0);
 const [[aborted]]=h.timers;
 h.timers.delete(aborted);aborted();
 assert.equal(h.jobs.length,1);assert(h.jobs[0].job.part);
 h.dispose();
 console.log('PASS RW-11 priority, interruptions, paused drag, reuse, lost focus and tile resumption');
}

const blocked=harness(true);
assert(!blocked.cache.online&&blocked.restore.disabled);
assert.equal(blocked.state.rwSource,'idle');blocked.dispose();
for(const reason of ['size','timeout','error']){
 const h=harness();
 h.pending(h.at(1));h.reply();
 const job=h.jobs.shift();
 if(reason==='size')assert(h.reply(job,true).closed);
 if(reason==='error')job.worker.onerror({preventDefault(){}});
 if(reason==='timeout'){
  assert.equal(h.timers.size,1);
  const [[run,delay]]=h.timers;
  assert(delay>0&&delay<=15000);run();
 }
 assert(h.restore.disabled&&!h.restore.waiting);
 assert.equal(h.state.rwRestore,'fallback');assert.equal(h.wakes,1);
 if(reason!=='size')assert(h.reply(job).closed);
 assert.equal(h.wakes,1);assert.equal(h.drawn.length,0);
 h.dispose();
}
assert.equal(opened(path).sha256,pin);
console.log('PASS RW-10 latest view, cancellation, grid identity, eviction, disposal and worker fallback');
