// Target the worker in a freshly rebuilt negative control without trusting
// the manifest or the candidate's own cache counters.
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('./rv4-select.cjs');
const {eviction}=require('./rv4-fallback.cjs');
const input=opened(process.argv[2]);
assert.equal(input.sha256,process.argv[3]);
const selected=select(input);
try {
  assert.deepEqual(eviction(selected.ground),{requested:192,evicted:32,retained:160});
} catch(error) {
  if(error.code!=='ERR_ASSERTION')throw error;
  throw new Error('Unexpected ground eviction',{cause:error});
}
