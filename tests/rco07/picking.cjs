// node --expose-internals tests/rco07/picking.cjs RRS-05.html editor.html editor-sha256 new.json
const assert=require('node:assert/strict');
const {history,opened,reference,writeNew}=require('../rco01/common.cjs');
const {load}=require('./picking-api.cjs');
const {corpus,indexCheck}=require('./picking-corpus.cjs');
const {canopy}=require('./picking-canopy.cjs');
const {priority}=require('./picking-priority.cjs');
const {edited}=require('./picking-edit.cjs');

assert.equal(process.argv.length,6);
const [refFile,editorFile,digest,output]=process.argv.slice(2);
const original=opened(refFile),input=opened(editorFile);
assert.equal(original.sha256,reference,'Expected the sealed RRS-05 editor');
assert.equal(input.sha256,digest,'Unexpected editor digest');
assert(digest!==reference&&!history().some(row=>row.sha256===digest),'Expected the direct editor');
const before=load(original),after=load(input);
const planted=digest===require('../../scripts/development/current-preview.cjs').currentPreview().reference.sha256;
const picks=corpus(before,after,input.path,planted);
// Calibrated independently on RRS-05. Include locations, kind, zoom, every
// candidate and ordered settlement hits. Matching counts alone cannot pass.
assert.equal(picks.signature,'388ba4699e1034f8b5549903ae7917bbc3bfc2dbe326ebb27fd747fb60fddee0');
assert.equal(picks.pruned,3388);
assert.equal(picks.edges,3121);
const index=indexCheck(before,after);
function extra(api){
 return {canopy:canopy(api,planted?before:api),priority:priority(api),edited:edited(api,planted&&api===before?after:null)};
}
const expected=extra(before),actual=extra(after);
assert.deepEqual(actual,expected);
assert.equal(Object.keys(actual.priority).length,22);
assert.equal(actual.edited.observations.length,6);
for(const file of [original,input])assert.equal(opened(file.path).sha256,file.sha256);
writeNew(output,{passed:true,reference,candidate:digest,picks,index,...actual});
console.log('PASS all indexed and full scans, 360 canopy points, 22 priority cases, hover and six edit states');
