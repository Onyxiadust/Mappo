'use strict';
// Audit a matched pair of local replays. The timings are observations,
// while exact movement, work counts, browser versions and build pins are gates.
const {requireIdentity}=require('../../scripts/development/preview-browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),{join}=require('node:path');
const root=process.argv[2],round=n=>Math.round(n*10)/10;
for(const engine of ['chromium']){
 let version;
 function read(name,prior=false){
  const d=JSON.parse(fs.readFileSync(join(root,name+(prior?'-before':'')+'-'+engine+'.json')));
  requireIdentity(d.engine,d.version);
  assert.equal(d.hash,require(prior?'../rvvi09/reference.json':'./reference.json').sha256);
  version??=d.version;
  assert.equal(d.version,version);
  return d;
 }
 const old=read('pace',true),now=read('pace');
 console.log(engine,version,'ms, RVVI-09 to RVVII-10');
 for(const [i,gap] of [90,190].entries()){
  const a=old.runs[i],b=now.runs[i];
  for(const r of [a,b]){
   assert.equal(r.gap,gap);assert.equal(r.at.length,8);
   assert.equal(r.dx,.08);assert(r.validated);assert.equal(r.totals.reviewedTaps,8);
  }
  assert.equal(a.totals.nudgeReviews,i?8:1);
  assert.equal(a.totals.terrainRebuilt,i?16:2);
  assert.equal(b.totals.nudgeReviews,1);assert.equal(b.totals.terrainRebuilt,2);
  assert(b.rows.some(r=>r.cache.moveApply===1&&r.cache.acceptedArtwork===1));
  console.log(gap,'gap, ready',round(a.ready),round(b.ready),'Apply handler',round(a.apply),round(b.apply),
   'reviews',a.totals.nudgeReviews,b.totals.nudgeReviews,'terrain',a.totals.terrainRebuilt,b.totals.terrainRebuilt,
   'roof misses',a.totals.roofMisses,b.totals.roofMisses);
 }
 for(const task of ['nudge','replay','zoom']){
  const pair=[read(task,true),read(task)];
  if(task!=='nudge')assert.deepEqual(pair[0].cam,pair[1].cam);
  for(const d of pair){
   const frames=(d.pan??d.run??d.result).intervals;
   assert.equal(frames.length,60);
   console.log(task,'median',round(d.stats.median),'p95',round(d.stats.p95),'at least 50',d.stats.over50,'worst',round(Math.max(...frames)));
   if(d.result){
    assert.equal(+d.result.final,.6);assert.equal(d.result.disabled,false);
    assert(d.rows.some(r=>r.cache.nudgeReviews===1&&r.cache.reviewedTaps===60));
    console.log('  first frame',round(frames[0]),'ready after last frame',round(d.result.readyMs),'Apply handler',round(d.result.applyMs));
   }
   const restore=d.rows.find(r=>r.render?.stage==='restore'&&r.render.state==='review');
   if(restore)console.log('  restoration frame',restore.durationMs);
  }
 }
 const samples=read('scale').samples;
 assert.deepEqual(samples.map(s=>s.count),[16,512]);
 for(const s of samples){
  assert.equal(s.rows.length,60);assert.equal(s.moved,.6);assert(s.undo);
  console.log(s.count,'buildings, p95',round(s.stats.p95),'at least 50',s.stats.slow);
 }
}
console.log('PASS matching builds, input, work counts, Apply reuse, scaling and camera endpoints');
