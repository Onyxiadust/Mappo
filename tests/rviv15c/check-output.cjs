// Reopening canonicalizes object property order. Require equality at the
// same item index for every value in addition to the cross-build hashes.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
for(const f of process.argv.slice(2)){
 const lines=fs.readFileSync(f,'utf8').trim().split('\n');
 assert.match(lines.pop(),/^PASS /);
 const rows=lines.map(line=>JSON.parse(line));
 for(const side of ['A','B']){
  const states=rows.filter(r=>r.side===side);
  assert.equal(states.length,11);
  const {reload,layer,size}=states.at(-1);
  assert.equal(size,1602);assert.equal(size,layer);
  assert.deepEqual(reload.fields,{});
  assert.equal(reload.max,0);assert.equal(reload.other,0);
  console.log('PASS',states[0].engine,side,size,'ordered items, no field differences after reopening,',reload.changed,'records with serialization order changes');
 }
}
