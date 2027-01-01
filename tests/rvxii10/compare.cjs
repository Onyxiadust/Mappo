'use strict';
const {requireIdentity}=require('../../scripts/development/preview-browser.cjs');
const fs=require('node:fs'),{join}=require('node:path'),assert=require('node:assert/strict');
assert.equal(process.argv.length,3);
const dir=process.argv[2],round=x=>Math.round(10*x)/10;
function median(values){
 const a=values.slice().sort((a,b)=>a-b);
 assert.equal(a.length,10);assert(a.every(Number.isFinite));return (a[4]+a[5])/2;
}
for(const engine of ['chromium']){
 for(const task of ['taps','wide','mountain','pose','pan','sweep']){
  const read=(tag,ref)=>{
   const d=JSON.parse(fs.readFileSync(join(dir,task+'-'+tag+'-'+engine+'.json')));
   requireIdentity(d.engine,d.version);assert.equal(d.hash,ref.sha256);
   return d;
  };
  const a=read('before',require('../rvxi10/reference.json')),b=read('verified',require('./reference.json'));
  assert.equal(a.version,b.version);
  console.log(engine,b.version,task);
  if(task==='pan'){
   assert.equal(a.pixels,b.pixels);assert.equal(a.run.initial,b.run.initial);
   assert.deepEqual(a.cam,b.cam);
   for(const d of [a,b]){
    const times=d.run.intervals.slice().sort((x,y)=>x-y);
    assert.equal(times.length,16);assert.equal(d.stats.median,(times[7]+times[8])/2);
    console.log('pan two callbacks median / max',round(d.stats.median),round(d.stats.worst));
   }
   console.log('PASS 16 wide pan changes and exact restored artwork');
   continue;
  }
  if(task!=='pose'&&task!=='sweep'){
   assert.deepEqual(a.result.world,b.result.world);
   assert.deepEqual(a.result.pixels,b.result.pixels);
  }
  if(task==='taps'){
   for(const r of [a,b]){
    const {rows,trials}=r.result;
    assert(rows.every(x=>x.cache.nudgeReviews===1&&x.cache.reviewedTaps===1));
    console.log('medians',Object.fromEntries(Object.entries({
     ready:trials,interval:rows.map(x=>x.durationMs),meshCells:rows.map(x=>x.cache.elevationCells),
     shade:rows.map(x=>x.selfMs['elevation-shade']??0),vegetation:rows.map(x=>x.selfMs['habitat-stain']),
     misses:rows.map(x=>x.cache.habitatMisses),terrain:rows.map(x=>x.selfMs.terrain)
    }).map(([k,v])=>[k,round(median(v))])));
   }
   assert(b.result.rows.every(r=>r.cache.reliefSkipped===1&&!r.selfMs['elevation-shade']));
   assert(b.result.rows.some(r=>r.cache.habitatRecycled>0&&r.cache.habitatFringe>0));
   assert(b.result.rows.every(r=>r.cache.gridNodeReuse>0));
   assert(median(b.result.rows.map(x=>x.cache.elevationCells))<=median(a.result.rows.map(x=>x.cache.elevationCells)));
   console.log('PASS discrete tap sequence, exact world and pixels, unused shading omitted');
   continue;
  }
  for(const d of [a,b]){
   const times=(d.result?.frames??d.run.intervals).slice().sort((x,y)=>x-y);
   assert.equal(times.length,60);assert.equal(d.stats.p95,times[56]);
   assert.equal(d.stats.median,(times[29]+times[30])/2);
   console.log('median / p95 / max / >=50',...[d.stats.median,d.stats.p95,d.stats.worst,d.stats.over50].map(round));
  }
  if(task==='sweep'){
   assert.equal(a.run.initial,b.run.initial);
   assert.equal(a.pixels,b.pixels);assert.notEqual(b.pixels,b.run.initial);
   for(const d of [a,b])assert(d.run.frames.includes('true'));
   console.log('PASS 60 diagonal pan intervals and exact restored image');
  }else if(task==='pose'){
   assert.equal(b.pixels,a.pixels);assert.deepEqual(a.cam,b.cam);assert.deepEqual(a.run.poses,b.run.poses);
   console.log('PASS camera motion, deterministic pose and pixel identity');
  }else{
   const {rows,disabled,status,delta}=b.result;
   assert(disabled);assert.match(status,/river crosses this cliff/i);assert.equal(delta,.02);
   assert(!rows.some(r=>r.render.state==='keyboard'&&r.cache.terrainRebuilt));
   assert(rows.some(r=>r.cache.elevationPromoted&&r.cache.moveApply&&r.cache.acceptedArtwork));
   assert(rows.some(r=>r.cache.reliefSkipped&&r.cache.elevationCells+r.cache.elevationReused===6300));
   console.log('PASS all nine states, keyboard guide, Apply, history, repeat, cancel, rejection');
  }
 }
}
