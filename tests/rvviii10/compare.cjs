'use strict';
const {requireIdentity}=require('../../scripts/development/preview-browser.cjs');
const fs=require('node:fs'),{join}=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2],round=x=>Math.round(x*10)/10;
for(const engine of ['chromium']){
 function read(tag,ref){
  const d=JSON.parse(fs.readFileSync(join(root,tag+'-'+engine+'.json')));
  requireIdentity(d.engine,d.version);assert.equal(d.hash,ref.sha256);
  assert.equal(d.result.frames.length,60);assert.equal(d.result.delta,.02);
  assert(d.result.disabled);assert.match(d.result.status,/river crosses this cliff/i);
  return d;
 }
 const old=read('baseline',require('../rvvii10/reference.json')),now=read('final',require('./reference.json'));
 assert.equal(old.version,now.version);
 assert.deepEqual(now.result.world,old.result.world);
 assert.deepEqual(now.result.pixels,old.result.pixels);
 console.log(engine,now.version,'RVVII-10 -> RVVIII-10, ms');
 for(const group of [d=>d.stats,d=>d.result.times]){
  for(const [k,x] of Object.entries(group(old)))console.log(k,round(x),round(group(now)[k]));
 }
 const rows=now.result.rows;
 const stages=['elevation-grid','elevation-shade','elevation-mesh','elevation-contours','elevation-slope'];
 const builds=rows.filter(x=>x.cache.elevationCells);
 assert(builds.length>0);
 for(const {cache:c,selfMs:m,render} of builds){
  assert.equal(c.elevationCells+c.elevationReused,6300);
  assert.equal(render.state,'review');
  console.log('review',c.elevationCells,'rebuilt',c.elevationReused,'reused',round(stages.reduce((n,k)=>n+(m[k]??0),0)),'ms elevation');
 }
 assert(!rows.some(x=>x.render?.state==='keyboard'&&x.cache.terrainRebuilt));
 assert(rows.some(x=>x.cache.elevationPromoted&&x.cache.moveApply&&x.cache.acceptedArtwork));
 assert(rows.some(x=>x.cache.elevationReview));
 assert(rows.some(x=>x.cache.elevationHit));
 console.log('PASS all nine rendered states, entities, affected cells, promotion and cache hits');
}
