import assert from 'node:assert/strict';
import {currentWeights,proposeBalanced} from '../ci-node-timing.mjs';
import previous from './royal-express-re13-node.json' with {type:'json'};

import latest from './royal-express-re14.json' with {type:'json'};

import sample from './royal-express-re15.json' with {type:'json'};

// Prioritize the slower of two observations so a single fast run cannot
// demote a long session. Never use timing data to remove a lane.
export function browserDispatch(lanes,tier){
 if(tier==='grand')return [...lanes];
 assert.equal(tier,'scout');
 const times={};
 for(const {browserSeconds} of [latest,sample]){
  assert.deepEqual(Object.keys(browserSeconds).sort(),[...lanes].sort());
  for(const [lane,t] of Object.entries(browserSeconds)){
   assert(Number.isSafeInteger(t)&&t>0);
   times[lane]=Math.max(times[lane]??0,t);
  }
 }
 assert.deepEqual([...lanes].sort(),Object.keys(times).sort());
 return [...lanes].sort((a,b)=>times[b]-times[a]||a.localeCompare(b));
}

export function browserWaves(lanes,tier){
 const ordered=browserDispatch(lanes,tier);
 if(tier==='grand')return {first:ordered,later:[]};
 // 36 browser sessions + 23 Node shards + the independent reference job.
 assert.equal(ordered.length,76);
 return {first:ordered.slice(0,36),later:ordered.slice(36)};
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
