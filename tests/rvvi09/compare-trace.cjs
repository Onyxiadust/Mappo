'use strict';
// Only aggregate the two supplied private recordings. Keep both outside the checkpoint.
const {requireIdentity}=require('../../scripts/development/preview-browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const [first,second,path]=process.argv.slice(2),read=f=>JSON.parse(fs.readFileSync(f));
assert.equal(process.argv.length,5);
const a=read(first),b=read(second);
assert.equal(a.build,'RWATCH-04');assert.equal(b.build,'RVV-08');
const pan=a.incidents.slice(26,80);
assert.equal(pan[0].action,'review');assert.equal(pan.at(-1).action,'transaction');
assert.equal(pan.filter(i=>i.cache.terrainRebuilt&&i.cache.roofMisses===79).length,53);
const moves=b.incidents.filter(r=>r.render?.state==='review'&&r.render.edit==='move'&&r.render.stage==='stationary');
const total=(rows,key)=>rows.reduce((v,r)=>v+(r.cache[key]??0),0);
assert.equal(moves.length,48);assert.equal(total(moves,'terrainRebuilt'),63);assert.equal(total(moves,'roofMisses'),4977);
assert.equal(b.incidents.filter(r=>r.action==='zoom').length,12);
console.log('Original incidents',a.incidents.length,b.incidents.length,'review-pan rebuilds 53/54, move reviews 48, terrain builds 63, roof misses 4977, wheel spikes 12');
for(const browser of ['chromium']){
 for(const kind of ['','pan-','zoom-']){
  const [old,now]=['before','after'].map(x=>read(path+'/'+kind+x+'-'+browser+'.json'));
  assert.equal(old.hash,require('../rvv08/reference.json').sha256);
  assert.equal(now.hash,require('./reference.json').sha256);
  for(const entry of [old,now])requireIdentity(entry.engine,entry.version);
  assert.equal(old.version,now.version);
  for(const run of [old,now]){
   const samples=(run.pan??run.run??run.result).intervals.slice().sort((a,b)=>a-b);
   assert.equal(samples.length,60);assert.equal(run.stats.median,(samples[29]+samples[30])/2);
   assert.equal(run.stats.p95,samples[56]);assert.equal(run.stats.over50,samples.filter(v=>v>=50).length);
  }
  console.log(browser,kind||'nudge',old.stats,now.stats);
  if(!kind){
   const rows=now.rows.filter(r=>r.action==='nudge'),prev=old.rows.filter(r=>r.action==='review');
   assert.equal(+now.result.final,.6);assert.equal(now.result.disabled,false);
   assert.equal(total(rows,'reviewedTaps'),60);assert.equal(total(rows,'nudgeReviews'),1);
   assert.equal(total(rows,'moveReviews'),1);assert(total(rows,'habitatShared')>0);
   for(const field of ['terrainRebuilt','roofMisses','habitatMisses']){
    console.log(field,total(prev,field),total(rows,field));assert(total(rows,field)<total(prev,field));
   }
   console.log('post-burst review wait and synchronous Apply',now.result.readyMs,now.result.applyMs);
  }else if(kind==='pan-'){
   assert.equal(now.pan.zoom,'4.76 px/m');
   const restore=now.rows.find(r=>r.render?.stage==='restore'&&r.render.state==='review'&&r.cache.draftCapture&&r.cache.roofHits===79);
   assert(restore);
   console.log('restoration frame',restore.durationMs);
  }else{
   assert(new Set(now.run.poses).size>=10);
   console.log('slow interval zoom reuse and compose',total(now.rows,'zoomReuse'),total(now.rows,'zoomCompose'));
  }
 }
}
