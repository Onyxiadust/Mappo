import assert from 'node:assert/strict';
import {currentWeights,proposeBalanced} from '../ci-node-timing.mjs';
import previous from './royal-express-re13-node.json' with {type:'json'};

import latest from './royal-express-re14.json' with {type:'json'};

// Matrix order is a scheduling hint. Recheck membership before dispatch.
export function browserDispatch(lanes,tier){
 if(tier==='grand')return [...lanes];
 assert.equal(tier,'scout');
 const times=latest.browserSeconds;
 assert.deepEqual([...lanes].sort(),Object.keys(times).sort());
 assert(Object.values(times).every(t=>Number.isSafeInteger(t)&&t>0));
 return [...lanes].sort((a,b)=>times[b]-times[a]||a.localeCompare(b));
}

// Freeze the three hosted samples for reproducible planning on every worker.
// New files retain the existing conservative weight until the next census.
export function scoutAssignments(weights,files,historical=false){
 const timings=historical?previous:latest;
 const measured=currentWeights(weights,files).map(({file,ms})=>{
  const values=timings.milliseconds[file];
  if(!values)return {file,ms};
  assert.equal(values.length,3);
  assert(values.every(x=>Number.isSafeInteger(x)&&x>0),file);
  return {file,ms:[...values].sort((a,b)=>a-b)[1]};
 });
 const groups=proposeBalanced(measured,historical?24:23);
 assert(groups.every(group=>group.files.length));
 assert.deepEqual(groups.flatMap(g=>g.files).sort(),[...files].sort());
 return groups;
}
