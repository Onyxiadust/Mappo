'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8').trim().split('\n').map(row=>JSON.parse(row));
const [before,after]=process.argv.slice(2).map(read);
assert.equal(before.length,3);assert.equal(after.length,3);
const groups={terrain:[0,1,4,7],sites:[12,19],centers:[30,35,38,41],streets:[47],lots:[52],roadside:[60,65],finish:[79],wild:[85],final:[94]};
for(const [i,r] of after.entries()){
 if(before[i].full||r.full){
  assert(r.archive&&r.full);
  assert.equal(r.archive,before[i].archive);
  assert.equal(r.full,before[i].full);
 }
 if(before[i].trace&&r.trace){
  const decision=t=>t.candidates.map(({phase,entities,relations,work,bytes,accepted,failure,reuse})=>
   [phase,entities,relations,work,bytes,accepted,failure,reuse]);
  assert.deepEqual(decision(r.trace),decision(before[i].trace));
  assert(r.trace.readRows>0&&r.trace.readRows===r.trace.stageRows);
 }
 assert.equal(r.geometry,before[i].geometry);
 assert.deepEqual(r.homes,before[i].homes);
 assert(r.covers.wood>0&&r.covers.meadow>0);
 assert(!r.covers.orchard&&!r.covers.pasture);
 for(const k of Object.keys(r.ms))assert(Object.values(groups).flat().includes(Number(k)),k);
}
const total=after.reduce((s,r)=>s+r.total,0);
for(const [k,keys] of Object.entries(groups)){
 const t=after.reduce((s,r)=>s+keys.reduce((sum,n)=>sum+(r.ms[n]||0),0),0);
 console.log(k,t,(t/total*100).toFixed(1)+'%');
}
console.log('PASS same world geometry and occupancy, natural vegetation retained');
