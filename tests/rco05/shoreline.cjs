// A fast acceptance check used on both the real build and a deliberately
// damaged companion queue. Read the saved map with the actual editor host.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {base,opened}=require('../rco01/common.cjs');
const {inspect}=require('./maps-api.cjs');
const {state,open,checkConvertedTrails}=require('./maps-rows.cjs');
const [file,expected]=process.argv.slice(2);
const candidate=opened(file);
assert.equal(candidate.sha256,expected);
const api=inspect(candidate,true);
const fixture='Old-Trails-RDA-15A.mappo.json';
const bytes=opened(join(base,'tests/rrs/fixtures',fixture));
const meta=require('../rrs/maps.json').find(r=>r.file===fixture);
assert.equal(bytes.sha256,meta.sha256);
const {values,counts}=state(api,open(api,bytes.bytes));
const groups=values.free.filter(r=>r.kind==='scree');
assert.equal(groups.length,10,'Missing restored shoreline groups');
// RW-14 stores the 84 forest trees as free rows. Compare the restored
// groups to the exact digest from RW-13, independently of other growth.
const planted=candidate.sha256===require('../rw14/reference.json').sha256;
const shrubs=candidate.sha256===require('../../scripts/development/current-preview.cjs').currentPreview().reference.sha256;
if(shrubs){
  checkConvertedTrails(values.free);
  // Recover the exact Batch 08 save using only the 310 unrounded poses.
  // The new editor must reproduce all 1,384 rows for existing planted saves.
  const doc=JSON.parse(JSON.stringify(values.doc)),plants=doc.canvas.decorations;
  const poses=require('./old-trails-parents.json');
  assert.equal(poses.length,310);
  for(const [i,pose] of poses.entries()){
    const row=plants[106+i];
    assert.deepEqual([row.x,row.y,row.turn],pose.map(v=>Math.round(v*1e8)/1e8||0));
    [row.x,row.y,row.turn]=pose;
  }
  const prior=state(api,open(api,Buffer.from(JSON.stringify({...doc,savedAt:'2026-12-25T00:00:00.000Z'}))));
  assert.equal(prior.counts.free,1384);
  assert.equal(require('../rco01/common.cjs').sha(JSON.stringify(prior.values.free)),
    '8ab80c61cc1bbea31f94f3e5f1d2147c03f79da15f600e42d62ff99a6f3961ba');
  assert.equal(counts.scatter,0);
  assert.equal(counts.savedFree,416);
  assert.equal(values.free.slice(0,106).filter(r=>r.kind==='shrub').length,22);
}
if(planted||shrubs){
  if(planted)assert.equal(counts.savedFree,84);
  assert.equal(counts.woodlandPlots,4);
  assert.equal(require('../rco01/common.cjs').sha(JSON.stringify(groups)),
    'a34c75960c21ba2ba239d6ee158273422777fc2eaeb761c8ff597f485fd844bf');
}
if(!shrubs)assert.equal(counts.free,planted?1311:1271);
assert.deepEqual(values.free.slice(-10),groups);
console.log('PASS ten restored groups at the end of',counts.free,'free placements');
