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
assert.equal(counts.free,1271);
assert.deepEqual(values.free.slice(-10),groups);
console.log('PASS ten restored groups at the end of 1,271 free placements');
