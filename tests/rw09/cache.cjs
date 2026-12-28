// node --expose-internals tests/rw09/cache.cjs verified-editor.html sha256 [--rw09]
// Exercise the compiled cache with a deterministic event loop. Browser tests
// separately measure real frame timing, hardware canvas behavior and artwork.
const assert = require('node:assert/strict');
const {opened} = require('../rco01/common.cjs');
const {select} = require('../rco06/rv4-select.cjs');
const [path,pin] = process.argv.slice(2);
const archived=process.argv[4]==='--rw09';
assert.equal(process.argv.length,archived?5:4);
const input = opened(path);
assert.equal(input.sha256,pin);
const checkpoint=archived?require('./reference.json'):require('../../scripts/development/current-preview.cjs').currentPreview().reference;
if(archived)assert.equal(checkpoint.milestone,'RW-09');
assert.equal(pin,checkpoint.sha256);
const {prefix,suffix} = select(input).cuts;
const factory = new Function('globalThis','document','window','Worker','OffscreenCanvas',
  'setTimeout','clearTimeout','requestIdleCallback','cancelIdleCallback','performance',
  prefix+'return {nwTravelPyramid};'+suffix);

// No margin in the sharp still, as on an ultrawide display. Even a small
// pan or outward wheel detent requires the padded motion image.
const at = (x=0,zoom=4) => ({width:3840,height:1350,dpr:1,groundDetail:false,camera:{x,y:0,zoom}});
function harness(opening, idle=true) {
  let ticket=0, time=0, writes=0;
  const jobs=new Map(), workers=[], surfaces=[], bitmaps=[];
  // Charge simultaneous surfaces, including a replacement being filled.
  // The renderer rounds the two motion-buffer dimensions up to whole pixels.
  const {width,height}=at();
  const scale=Math.sqrt(4000000/(width*height));
  const limit=24000000 + Math.ceil(scale*width)*Math.ceil(scale*height);
  function wrote() {
    const pixels=surfaces.reduce((n,s)=>n+(s.width>1?s.width*s.height:0),0);
    assert(pixels<=limit,'Peak cache pixels '+pixels+' > '+limit);
    writes++;
  }
  function schedule(fn,delay=0) {
    const id=++ticket;
    jobs.set(id,{id,due:time+delay,fn});
    return id;
  }
  const cancel=id=>jobs.delete(id);
  const win={
    performance:{now:()=>time},setTimeout:schedule,clearTimeout:cancel,
    requestAnimationFrame:fn=>schedule(()=>fn(time),16),cancelAnimationFrame:cancel,
    requestIdleCallback:idle ? fn=>schedule(()=>fn({timeRemaining:()=>40,didTimeout:false}),20) : undefined,
    cancelIdleCallback:idle ? cancel : undefined
  };
  function drain() {
    for(let i=0;jobs.size;i++) {
      assert(i<100,'Unbounded deferred work');
      const next=[...jobs.values()].sort((a,b)=>a.due-b.due)[0];
      jobs.delete(next.id);
      time=next.due;
      next.fn();
    }
  }
  const doc=win.document={
    hidden:false,defaultView:win,currentScript:{textContent:'verified test editor'},
    getElementById:id=>id==='nw-startup'&&opening ? {} : null,
    createElement(type) {
      assert.equal(type,'canvas');
      const surface={width:1,height:1,ownerDocument:doc,getContext:()=>pen};
      const pen={
        canvas:surface,isContextLost:()=>false,
        fillRect:wrote,clearRect:wrote,
        drawImage(src) {
          assert(!src.closed&&src.width>1&&src.height>1,'Reused a released image');
          wrote();
          if(src.snapshot)surface.detail=true;
        },
        save(){},restore(){},beginPath(){},rect(){},clip(){}
      };
      surfaces.push(surface);
      return surface;
    }
  };
  class Worker {
    constructor(){workers.push(this)}
    postMessage({part,stop}) {
      if(stop){this.stopped=true;return}
      assert(!this.stopped&&!this.part,'More than one map tile in flight');
      this.part=part;
    }
    deliver() {
      const p=this.part;
      assert(p&&!this.stopped);
      this.part=null;
      const bitmap={width:p.w+2*p.pad,height:p.h+2*p.pad,
        close(){assert(!this.closed,'Double release');this.closed=true}};
      bitmaps.push(bitmap);
      this.onmessage({data:{bitmap}});
    }
  }
  const {nwTravelPyramid}=factory(win,doc,win,Worker,class {},schedule,cancel,
    win.requestIdleCallback,win.cancelIdleCallback,win.performance);
  const data={rwMotion:'false'};
  const ctx={canvas:{ownerDocument:doc,isConnected:true,dataset:data},isContextLost:()=>false};
  const scene={plan:{bounds:{minX:-500,maxX:500,minY:-500,maxY:500}}};
  const world={camera:{x:0,y:0,zoom:1},w:1000,h:1000,surface:{width:1000,height:1000}};
  const open=()=>nwTravelPyramid(ctx,{scene,view:at()},{},world);
  const cache=open();
  function remember(view,width=2800,height=984) {
    cache.remember({w:view.width,h:view.height,camera:view.camera,
      surface:{width,height,snapshot:true}},view);
  }
  function covered(view,label) {
    const before=writes;
    data.rwMotion='true';
    const pose=cache.motion(view);
    data.rwMotion='false';
    assert(pose&&pose.x>=0&&pose.y>=0&&pose.scale>0&&
      pose.x+view.width/pose.scale<=pose.image.w&&pose.y+view.height/pose.scale<=pose.image.h,
      label+' left part of the viewport uncovered');
    assert.equal(writes,before,label+' synchronously assembled a new image');
  }
  return {cache,open,remember,covered,drain,workers,jobs,surfaces,bitmaps,data,
    reveal(){opening=false},get writes(){return writes}};
}

const h=harness(true);
h.remember(at());
h.drain();
assert.equal(h.data.rwPrimed,'true');
assert.equal(h.data.rwBase,'8192x8192');
h.reveal();
const worker=h.workers[0];
assert.equal(worker.part.span,2048);
const initial=h.writes;
worker.deliver();
assert.equal(h.data.rwOverview,'true');
assert.equal(h.writes,initial,'Overview delivery synchronously repainted the buffer');
const interrupted=[...h.jobs.values()];
assert(interrupted.length,'Missing idle upgrade after the overview');
h.covered(at(3),'First pan after overview');
// A queued callback can already be dispatched as the gesture begins.
for(const j of interrupted)j.fn();
assert.equal(h.writes,initial,'Interrupted upgrade repainted after input');
h.covered(at(0,3.6),'First outward zoom after overview');
h.remember(at());
h.covered(at(6),'Duplicate settled view');
h.remember(at(6));
h.covered(at(9),'Consecutive gesture');
h.remember(at(9));
h.drain();
const upgraded=h.writes;
while(worker.part)worker.deliver();
assert.equal(h.data.rwReady,'true');
assert.equal(h.writes,upgraded,'Tile acceptance repainted on the main thread');
h.drain();
assert(h.writes>upgraded,'Full base did not refresh the settled view at idle');
h.covered(at(10,3.75),'Completed base');
h.cache.dispose();
assert(h.bitmaps.every(b=>b.closed),'Map tiles leaked');

for(const idle of [true,false]) {
  const s=harness(false,idle);
  s.remember(at());
  assert.equal(s.data.rwPrimed,'false','Saved map primed synchronously');
  s.drain();
  assert.equal(s.data.rwPrimed,'true','Saved map did not prime');
  s.covered(at(4),'Saved map pan');
  s.covered(at(0,3.7),'Saved map zoom');
  // Coalesce rapid changes and require coverage at the final pose.
  s.remember(at(1200));
  s.remember(at(2400));
  s.drain();
  s.covered(at(2410,3.8),'Idle refresh at latest pose');

  // Simulate a callback already dequeued when a new scene replaced this
  // one. Neither old idle work nor a late bitmap may affect the new map.
  s.remember(at(3600));
  const late=[...s.jobs.values()];
  assert(late.length>0);
  const reply=s.workers[0].onmessage;
  s.cache.dispose();
  assert.equal(s.jobs.size,0,'Pending work survived disposal');
  const next=s.open(), before=s.writes, state={...s.data};
  for(const j of late)j.fn();
  let closed=0;
  reply({data:{bitmap:{close(){closed++}}}});
  assert.equal(closed,1);
  assert.equal(s.writes,before);
  assert.deepEqual(s.data,state,'Old scene changed replacement cache state');
  next.dispose();
}

for(const [width,height] of [[900,316],[2880,1012]]) {
  const s=harness(false);
  for(let i=0;i<18;i++) {
    s.remember(at(i),width,height);
    s.drain();
    const live=s.surfaces.filter(c=>c.detail&&c.width>1);
    assert.equal(live.length,Math.min(i+1,12,Math.floor(24000000/(width*height))));
    assert(live.reduce((n,c)=>n+c.width*c.height,0)<=24000000);
  }
  s.covered(at(25),'Near gesture under memory pressure');
  // The old buffer cannot cover this new view. Reclaim space for the
  // temporary replacement without losing the most recent sharp image.
  s.remember(at(1800),width,height);
  s.drain();
  s.covered(at(1803),'Distant pose after idle refresh under pressure');
  assert(s.cache.motion(at(1800)).image.surface.detail,'Newest detailed view evicted');
  s.cache.dispose();
  assert(s.surfaces.every(c=>c.width===1&&c.height===1),'History surfaces leaked');
}
assert.equal(opened(path).sha256,pin);
console.log('PASS RW-09 camera handoff, saved maps, idle and timer preparation, stale work and memory limits');
