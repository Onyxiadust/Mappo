'use strict';
// Check the first committed zoom while the startup mask is still present.
// The old build must reproduce the redundant full-detail fit.
const assert=require('node:assert/strict'),fs=require('node:fs');
const [old,now]=process.argv.slice(2);
function check(file,pin){
 const r=JSON.parse(fs.readFileSync(file,'utf8').split('\n')[0]);
 assert.equal(r.digest,pin.sha256);
 const zoom=r.events.find(e=>e.kind==='zoom');
 const reveal=r.events.find(e=>e.kind==='reveal');
 assert(zoom.t<reveal.t);
 assert(r.events.some(e=>e.live&&e.kind==='blit'&&e.t<=zoom.t));
 assert.equal(r.state.rwPrimed,'true');
 return {engine:r.engine,first:zoom.value,visible:r.zoom};
}
const a=check(old,require('../rviv08/reference.json')),b=check(now,require('./reference.json'));
assert.equal(a.engine,b.engine);
assert.notEqual(a.first,a.visible);
assert.equal(a.visible,b.visible);
assert.equal(b.first,b.visible);
console.log('PASS',a.engine,a.first,'→',b.first);
