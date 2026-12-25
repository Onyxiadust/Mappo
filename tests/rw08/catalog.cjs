// node --expose-internals tests/rw08/catalog.cjs RRS-05.html RW-08.html new-report.json
// A source handoff can also use the verified RW-07 preview as the reference.
const assert=require('node:assert/strict');
const {opened,reference,writeNew}=require('../rco01/common.cjs');
const {inspect}=require('../rco05/maps-api.cjs');
const {checks}=require('../rco05/maps-appearance.cjs');
const pin=require('./reference.json');
assert.equal(process.argv.length,5);
const [previous,current,report]=process.argv.slice(2);
const left=opened(previous),right=opened(current);
assert.equal(pin.milestone,'RW-08');
assert.equal(right.sha256,pin.sha256);
assert.equal(right.size,pin.bytes);
assert([reference,require('../rw07/reference.json').sha256].includes(left.sha256));
const results=checks(inspect(left,left.sha256!==reference),inspect(right,true),right.sha256);
const {catalog,residential}=results;
assert.equal(catalog.categories.length,12);
assert.equal(catalog.types,168);
assert.equal(catalog.active,168);
assert.equal(catalog.saved.selections,472);
assert.equal(catalog.previousSaved.selections,472);
assert.equal(residential.lots,180);
assert(residential.samples>0);
for(const file of [left,right])assert.equal(opened(file.path).sha256,file.sha256);
writeNew(report,{passed:true,reference:left.sha256,candidate:right.sha256,...results});
console.log('PASS 12 categories, 168 unique IDs, 472 selections in both menu orders,',
  residential.samples,'rotated clearance samples');
