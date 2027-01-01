import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// Pass an entry-only JSONL or a paired ten-round JSONL per engine.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const data=process.argv.slice(2).flatMap(file=>readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line)));
const builds=[...new Set(data.map(r=>r.build))];
assert([1,2].includes(builds.length));
const n=builds.length===1?1:10;
const q=(values,p)=>[...values].sort((a,b)=>a-b)[Math.ceil(p*values.length)-1];
const results=[];
for(const engine of SUPPORTED_BROWSERS)for(const id of ['capital','hamlet','township','metropolis','sparse','irregular','connected','illustrated'])for(const dpr of [1,2]){
 const all=data.filter(r=>r.engine===engine&&r.id===id&&r.dpr===dpr);
 assert.equal(all.length,n*builds.length);
 for(const key of ['version','input','png'])assert.equal(new Set(all.map(r=>r[key])).size,1,key);
 const measurements=builds.map((build,i)=>{
  const cases=all.filter(r=>r.build===build);
  cases.forEach((r,k)=>{
   assert.equal(r.round,k);assert.equal(r.rows.length,12);
   assert.equal(all.indexOf(r),k*builds.length+(k%2?1-i:i));
   assert(r.afterInput<=1);
  });
  const samples=cases.flatMap(r=>r.rows.map(e=>e.ms));
  const frames=cases.flatMap(r=>r.frameMs);
  assert([...frames,...samples].every(x=>Number.isFinite(x)&&x>=0));
  return {p50:q(samples,.5),p95:q(samples,.95),frame95:q(frames,.95),settle95:q(cases.map(r=>r.settleMs),.95),
   peakPixels:Math.max(...cases.map(r=>r.memory.pixels)),peakHeap:Math.max(...cases.map(r=>r.memory.heap))||null};
 });
 const [a,b]=measurements;
 results.push({engine,id,dpr,input:all[0].input,version:all[0].version,png:all[0].png,measurements,
  ...(b?{goal:b.p95<=100||b.p95<=.8*a.p95,investigate:b.p95>1.1*a.p95}:{})});
}
assert.equal(data.length,32*n*builds.length);
console.log(JSON.stringify({builds,rounds:n,results},null,2));
