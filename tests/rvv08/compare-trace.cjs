// The private recording stays outside the package. Derive only aggregate evidence.
const {requireIdentity}=require('../../scripts/development/preview-browser.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const [file,...runs]=process.argv.slice(2);
const input=JSON.parse(fs.readFileSync(file));
assert.equal(input.build,'RWATCH-04');
const incidents=input.incidents;
const pans=incidents.filter(i=>i.action==='pan');
const windowRows=incidents.slice(26,80);
assert.equal(windowRows[0].action,'review');
assert.equal(windowRows.at(-1).action,'transaction');
assert(windowRows.every(i=>i.map.entities===268&&i.map.relationships===231));
const matched=windowRows.filter(i=>i.cache.terrainRebuilt&&i.cache.roofMisses===79);
assert.equal(matched.length,53);
console.log('Original capture',incidents.length,'slow intervals,',pans.length,'pan,',matched.length,'terrain rebuilds with 79 roof misses between review and transaction.');
for(const engine of ['chromium']){
 assert.equal(runs.length,2,'Expected exactly one matched before/after pair');
 const [before,after]=runs.map(f=>JSON.parse(fs.readFileSync(f)));
 for(const entry of [before,after])requireIdentity(entry.engine,entry.version);
 assert.equal(before.hash,require('../rwatch04/reference.json').sha256);
 assert.equal(after.hash,require('./reference.json').sha256);
 assert.equal(before.version,after.version);
 for(const run of [before,after]){
  const v=run.pan.intervals.slice().sort((a,b)=>a-b);
  assert.equal(v.length,60);assert.equal(run.pan.zoom,'4.76 px/m');
  assert.equal(run.stats.median,(v[29]+v[30])/2);assert.equal(run.stats.p95,v[56]);
  assert.equal(run.stats.over50,v.filter(x=>x>=50).length);
 }
 assert(before.rows.filter(i=>i.action==='pan'&&i.cache.terrainRebuilt&&i.cache.roofMisses===79).length>=50);
 const restoration=after.rows.find(i=>i.render?.stage==='restore'&&i.render.state==='review'&&i.cache.draftCapture&&i.cache.roofHits===79);
 assert(restoration);
 console.log(engine,before.stats,after.stats,'settled interval',restoration.durationMs,'ms');
}
