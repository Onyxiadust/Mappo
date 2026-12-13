import assert from 'node:assert/strict';
import {currentWeights,proposeBalanced} from '../ci-node-timing.mjs';
import timings from './royal-express-re13-node.json' with {type:'json'};

// Freeze the three hosted samples for reproducible planning on every worker.
// New files retain the existing conservative weight until the next census.
export function scoutAssignments(weights,files){
 const measured=currentWeights(weights,files).map(({file,ms})=>{
  const values=timings.milliseconds[file];
  if(!values)return {file,ms};
  assert.equal(values.length,3);
  assert(values.every(x=>Number.isSafeInteger(x)&&x>0),file);
  return {file,ms:[...values].sort((a,b)=>a-b)[1]};
 });
 const groups=proposeBalanced(measured,24);
 assert(groups.every(group=>group.files.length));
 assert.deepEqual(groups.flatMap(g=>g.files).sort(),[...files].sort());
 return groups;
}
