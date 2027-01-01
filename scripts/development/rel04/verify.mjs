import {replay} from '../rel03/replay.mjs';
import {terrain} from '../rel03/bands.mjs';
import {session} from './velocity.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const expected=JSON.parse(readFileSync(new URL('../rel03/results.json',import.meta.url)));
let revise,points=0,edits=0;
const reports=[];
function observe(bands,recipe,index){
 if(index===0)revise=session();
 const cold=session(0)(bands),warm=revise(bands);
 const samples=[];
 reports.push({bands,samples,seed:recipe.seed,index,stats:warm.stats});
 return (p,answer,label,n)=>{
  for(let i=0;i<n;i++){
  assert.deepEqual(cold.surface(p),answer);
  assert.deepEqual(warm.surface(p),answer);
  assert.deepEqual(warm.surface(p),answer);
   points++;
  }
  samples.push(p);
 };
}
const rows=replay(process.argv[2],observe);
assert.deepEqual(rows,expected);
const sum=k=>rows.reduce((n,r)=>n+r[k],0);
assert.equal(sum('calls')+sum('vertices')+sum('edgeSamples'),32217);
assert.equal(points,32217);
const summary=[];
for(const {bands,samples,seed,index,stats} of reports){
 const update=session(),old=update(bands);
 for(const p of samples)old.surface(p);
 const changed=structuredClone(bands);
 if(changed.length)changed.find(b=>b[1]===null)[2]+=100;
 const current=update(changed),reference=terrain(changed);
 const restored=update(bands);
 for(const p of samples){
  assert.deepEqual(current.surface(p),reference.surface(p));
  assert.deepEqual(restored.surface(p),old.surface(p));
  edits++;
 }
 summary.push({seed,index,stats:stats(),edit:current.stats()});
}
console.log(JSON.stringify({points,edits,summary},null,2));
