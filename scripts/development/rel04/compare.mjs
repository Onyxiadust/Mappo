import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [old,next]=['reference','indexed'].map(name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url))));
assert.equal(old.node,next.node);
const median=(values)=>values.toSorted((a,b)=>a-b)[1];
for(const run of [old,next]){
 assert.equal(run.samples.length,3);
 for(const s of run.samples){
  assert.equal(s.sum,old.samples[0].sum);
  s.firstTotalMs=s.prepareMs+s.firstMs;
  s.editTotalMs=s.editMs+s.editedQueryMs;
 }
}
const results={};
for(const k of Object.keys(old.samples[0])){
 if(k==='sum')continue;
 const [before,after]=[old,next].map(run=>median(run.samples.map(s=>s[k])));
 results[k]={before,after,ratio:+(before/after).toFixed(2)};
}
console.table(results);
console.log('Peak RSS KiB',old.peakKiB,next.peakKiB);
