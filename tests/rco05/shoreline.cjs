// A fast acceptance check used on both the real build and a deliberately
// damaged companion queue. Read the saved map with the actual editor host.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {base,opened}=require('../rco01/common.cjs');
const {inspect}=require('./maps-api.cjs');
const {state,open}=require('./maps-rows.cjs');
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
assert.equal(counts.free,shrubs?1384:planted?1311:1271);
assert.deepEqual(values.free.slice(-10),groups);
console.log('PASS ten restored groups at the end of',counts.free,'free placements');
