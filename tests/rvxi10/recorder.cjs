'use strict';
// Exercise the verified recorder with a controllable foreground clock. Only
// the UI, animation scheduler and browser storage are test doubles.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {sha,script}=require('../rco01/common.cjs');
const html=fs.readFileSync(process.argv[2]);assert.equal(sha(html),require('./reference.json').sha256);
const {source}=script(html.toString());
const code=source.slice(source.indexOf('function watchStorage('),source.indexOf('function watchPanel('))+
 source.slice(source.indexOf('const royalWatch=(()=>'),source.indexOf('})();',source.indexOf('const royalWatch=(()=>'))+5);
assert(code.includes('return api;'));
const factory=new Function('doc','win','host','watchPanel','nwLedgerMeasure','canvas','camera','lastSize',code+';return royalWatch;');
const data=new Map(),storage={setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),getItem:k=>data.get(k)};
const key='mappo.royal-watch.v1';
function create(use=storage,real=false){
 let now=0,task,frame,handle=0,report,change,store;
 const doc={hidden:false,addEventListener:(k,f)=>events[k]=f},events={};
 const win={navigator:{userAgent:'Chrome/151.0.0.0'},innerHeight:800,innerWidth:1280,localStorage:use,
  requestAnimationFrame:f=>{frame=f;return ++handle},cancelAnimationFrame:()=>frame=null,queueMicrotask:f=>f(),
  setTimeout:f=>{task=f;return 1},clearTimeout(){task=null},performance:{now:real?()=>performance.now():()=>now},
  addEventListener:doc.addEventListener};
 const watch=factory(doc,win,{view:()=>null},(s,c,r)=>{store=s;report=r;change=c;return ()=>{}},{},{},null,null);
 return {watch,store,report,events,change,doc,fire:()=>task?.(),frame:stamp=>frame?.(stamp),advance:n=>now+=n,step(n){now+=n;frame?.()}};
}
const a=create();for(const ms of [19,20,49,50,99,100,249,250,499,500,999,1000])a.step(ms);
assert.deepEqual(a.report().frameCounts,[2,2,2,2,2,1]);assert.equal(a.report().incidents.length,9);
a.doc.hidden=true;a.events.visibilitychange();a.step(9999);a.doc.hidden=false;a.events.visibilitychange();a.step(17);
assert.equal(a.report().incidents.length,9);
a.store.state.intensive=true;a.change();
const x=a.watch.begin('review');a.advance(5);
const y=a.watch.begin('geometry');a.advance(33);a.watch.end(y);a.advance(4);a.watch.end(x);a.step(18);
const test=a.report().incidents.at(-1);
assert.deepEqual(test.selfMs,{review:9,geometry:33});assert.equal(test.unaccountedMs,18);assert.equal(test.trace.length,3);
for(let i=0;i<520;i++){a.watch.note('SecretLabel');a.watch.note('pan');a.step(110)}
a.store.flush();
const rows=a.report().incidents;assert.equal(rows.length,500);assert.equal(rows[0].index,30);assert.equal(rows.at(-1).index,529);
assert.equal(data.size,26);
assert.deepEqual(create().report().incidents,rows);
const dirty=JSON.parse(data.get(key+'.0'));dirty[0].unwanted='SecretLabel';dirty[0].recent.push({action:'SecretLabel',agoMs:4});
data.set(key+'.0',JSON.stringify(dirty));data.set(key+'.1','invalid');
assert(!JSON.stringify(create().report()).includes('SecretLabel'));
const blocked=create({getItem(){throw Error('denied')},setItem(){throw Error('quota')},removeItem(){throw Error('denied')}});
blocked.step(500);blocked.store.flush();assert(!blocked.store.available());assert.equal(blocked.report().incidents.length,1);
a.store.clear();assert.equal(data.size,1);assert.equal(create().report().incidents.length,0);
console.log('PASS all thresholds, hidden pause, nested exclusive spans, 500-slot wrap, recovery, corrupted and blocked storage, clear');
const probe=create();
probe.watch.describe('artistic','review','navigate','access-move');
probe.watch.route('motion');probe.watch.count('draftMotion');
probe.advance(18);const part=probe.watch.begin('draft-replay');probe.advance(12);probe.watch.end(part);
probe.step(30);probe.store.flush();
const snapshot=create().report().incidents[0];
assert.deepEqual(snapshot.render,{coverage:'timed',mode:'artistic',state:'review',stage:'navigate',path:'motion',edit:'move',beforeWorkMs:18,afterWorkMs:30});
assert.equal(snapshot.cache.draftMotion,1);assert.equal(snapshot.unaccountedMs,48);
const list=JSON.parse(data.get(key+'.0'));
list[0].render.edit='SecretLabel';list[0].render.link='file:///private';list[0].render.inputDelayMs=-1;
list[0].build='RWATCH-04';data.set(key+'.0',JSON.stringify(list));
const prior=create().report().incidents[0];assert.equal(prior.build,'RWATCH-04');
assert(!('inputDelayMs' in prior.render));assert(!('edit' in prior.render));assert(!('link' in prior.render));
console.log('PASS render context, diagnostic boundaries, private fields excluded and previous build recovery');
list[0].build='RVX-10';data.set(key+'.0',JSON.stringify(list));
const next=create();assert.equal(next.report().incidents[0].build,'RVX-10');
const stages=['elevation-grid','elevation-shade','elevation-mesh','elevation-contours','elevation-slope'];
const counters=['elevationHit','elevationPromoted','elevationGuide','elevationReview','elevationCells','elevationReused'];
const terrain=next.watch.begin('terrain');
for(const name of stages){
 const part=next.watch.begin(name);next.advance(11);next.watch.end(part);
}
next.advance(3);next.watch.end(terrain);
for(const name of counters)next.watch.count(name,2);
next.step(2);next.store.flush();
const recovered=create().report().incidents.at(-1);
assert.equal(recovered.build,'RVXI-10');
assert.equal(recovered.selfMs.terrain,3);assert.equal(recovered.unaccountedMs,2);
for(const name of stages)assert.equal(recovered.selfMs[name],11);
for(const name of counters)assert.equal(recovered.cache[name],2);
console.log('PASS previous milestone recovery, exclusive elevation phases and all six counters');

const origin=create(),w=origin.watch;
w.describe('artistic','accepted','navigate');w.queued(14);
w.cameraPath('direct','decoration');w.count('cameraDirect');
const span=w.begin('camera-copy');origin.advance(12);w.end(span);
origin.advance(8);origin.fire();origin.step(40);origin.store.flush();
const capture=create().report().incidents.at(-1);
assert.deepEqual(capture.render,{coverage:'timed',mode:'artistic',state:'accepted',stage:'navigate',path:'direct',camera:'direct',bypass:'decoration',edit:'none',queueMs:14,beforeWorkMs:0,afterWorkMs:48,toTaskMs:8,afterTaskMs:40});
assert.equal(capture.cache.cameraDirect,1);assert.equal(capture.selfMs['camera-copy'],12);
assert.equal(capture.unaccountedMs,48);
w.describe('artistic','accepted','restore');w.cameraPath('SecretLabel','SecretLabel');
origin.step(62);origin.fire();origin.store.flush();
const missed=create().report().incidents.at(-1);
assert.equal(missed.render.afterTaskMs,undefined);
assert(!JSON.stringify(missed).includes('SecretLabel'));
console.log('PASS camera reason, timer split, queue, exclusive charging, late marker and unknown fields');
const gap=create();
gap.store.state.intensive=true;gap.change();
gap.advance(128);gap.frame(124);
const idle=gap.report().incidents.at(-1);
assert.equal(idle.render.coverage,'no-spans');assert.equal(idle.unaccountedMs,128);
assert.deepEqual(idle.cache,{});assert.deepEqual(idle.trace,[]);
gap.watch.describe('artistic','review','stationary','terrain-height');
const section=gap.watch.begin('elevation-shade');gap.advance(4);
gap.watch.count('terrainRebuilt');gap.watch.end(section);
gap.advance(1);gap.fire();gap.advance(5);gap.frame(136);
assert.deepEqual(idle.cache,{});assert.deepEqual(idle.trace,[]);
gap.advance(102);gap.frame(235);gap.store.flush();
const late=gap.report().incidents.at(-1);
assert.equal(late.render.coverage,'no-spans');
assert.equal(late.render.rafIntervalMs,99);assert.equal(late.render.priorFrameMs,10);
assert.equal(late.render.precedingDraw,'stationary');assert.equal(late.render.sinceDrawMs,108);
assert.deepEqual(create().report().incidents.slice(-2),[idle,late]);
console.log('PASS independent empty counter and trace snapshots, untimed delay, prior draw and clock intervals');
const after=create();
after.watch.describe('artistic','accepted','stationary');
const draw=after.watch.begin('scene');after.advance(5);after.watch.end(draw);
after.step(4);after.advance(7);after.fire();
const warm=after.watch.begin('camera-warm');after.advance(3);
const ground=after.watch.begin('motion-ground');after.advance(65);after.watch.end(ground);
after.watch.count('motionGroundHit',11);after.advance(4);after.watch.end(warm);
after.step(5);after.store.flush();
const item=create().report().incidents.at(-1);
assert.equal(item.render.drawTaskDelayMs,11);assert.equal(item.render.sinceDrawTaskMs,77);
assert.equal(item.render.sinceDrawMs,88);assert.equal(item.cache.motionGroundHit,11);
assert.equal(item.selfMs['camera-warm'],7);assert.equal(item.selfMs['motion-ground'],65);
assert.equal(item.unaccountedMs,12);
console.log('PASS task crossing a frame boundary, idle composition, ground isolation and saved counters');
