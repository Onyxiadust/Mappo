'use strict';
const {requireIdentity}=require('../../scripts/development/preview-browser.cjs');
const fs=require('node:fs'),{join}=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2],round=x=>Math.round(x*10)/10;
for(const engine of ['chromium']){
 function read(test,tag,ref){
  const d=JSON.parse(fs.readFileSync(join(root,test+'-'+tag+'-'+engine+'.json')));
  requireIdentity(d.engine,d.version);assert.equal(d.hash,ref.sha256);
  const a=(d.run?.intervals??d.result.frames).slice().sort((x,y)=>x-y);
  assert.equal(a.length,60);assert(a.every(t=>t>=0&&Number.isFinite(t)));
  assert.equal(d.stats.median,(a[29]+a[30])/2);assert.equal(d.stats.p95,a[56]);
  assert.equal(d.stats.worst,a[59]);assert.equal(d.stats.over50,a.filter(x=>x>=50).length);
  return d;
 }
 for(const test of ['camera','pose','zoom','mountain']){
  const old=read(test,'before',require('../rvviii10/reference.json')),now=read(test,'verified',require('./reference.json'));
  assert.equal(old.version,now.version);
  console.log(engine,now.version,test,'RVVIII-10 -> RVIX-10');
  for(const key of ['median','p95','worst','over50'])console.log(key,round(old.stats[key]),round(now.stats[key]));
  if(test==='mountain'){
   const a=old.result,b=now.result;
   assert.equal(b.delta,.02);assert(b.disabled);assert.match(b.status,/river crosses this cliff/i);
   assert.deepEqual(b.world,a.world);
   // The old second partial redraw of Apply was different from a fresh
   // Redo. Compare both new accepted frames to the old full Redo.
   assert.deepEqual(b.pixels,{...a.pixels,apply:a.pixels.redo});
   const applied=b.rows.find(r=>r.cache.moveApply);
   assert(applied?.cache.reviewFold&&applied.cache.acceptedArtwork&&applied.cache.elevationPromoted);
   assert.equal(applied.cache.renders,1);
   assert(!b.rows.some(r=>r.render?.state==='keyboard'&&r.cache.terrainRebuilt));
   console.log('PASS world and full redraw pixels, one Apply render, rejection, continued review, Undo and Redo');
   console.log('Single events in ms',a.times,b.times);
   continue;
  }
  assert.deepEqual(now.cam,old.cam);
  if(test==='zoom'){
   // Default wheel easing integrates real elapsed time. Use pose.cjs
   // for deterministic settled pixels with a fixed wheel anchor.
   console.log('Eased wheel endpoint hashes (informational)',old.pixels,now.pixels);
   continue;
  }
  assert.deepEqual(now.run.poses,old.run.poses);
  assert.equal(now.pixels,old.pixels);
  console.log('PASS deterministic zoom sequence and settled image',now.pixels);
  if(test==='camera'){
   assert.deepEqual(now.decoration,old.decoration);assert(now.run.settled);
   assert.equal(old.counts.terrainRebuilt,60);assert.equal(now.counts.terrainRebuilt??0,0);
   assert(now.counts.cameraSelection>0);assert(now.rows.some(x=>x.render?.stage==='restore'&&x.render.bypass==='decoration'));
   assert(now.stats.median<old.stats.median&&now.stats.p95<old.stats.p95);
   console.log('Recorded moving terrain rebuilds',60,0,'settle ms',round(old.run.wait),round(now.run.wait));
  }
 }
}
