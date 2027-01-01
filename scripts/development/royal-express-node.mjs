import {CHROMIUM} from './native-browser-policy.mjs';
import {timingRoster} from './royal-express-timing.mjs';
import assert from 'node:assert/strict';
import {currentWeights,proposeBalanced} from '../ci-node-timing.mjs';
import previous from './royal-express-re13-node.json' with {type:'json'};

import latest from './royal-express-re14.json' with {type:'json'};

import sample from './royal-express-re15.json' with {type:'json'};

// Prioritize the slower of two observations so a single fast run cannot
// demote a long session. Never use timing data to remove a lane.
export function browserDispatch(lanes,tier){
 if(tier==='grand'){
  assert.deepEqual([...lanes].sort(),['chromium-core','chromium-large']);
  return [...lanes];
 }
 assert.equal(tier,'scout');
 const times={};
 for(const {browserSeconds} of [latest,sample]){
  assert.equal(Object.keys(browserSeconds).length,76);
  for(const [lane,t] of Object.entries(browserSeconds)){
   assert(Number.isSafeInteger(t)&&t>0);
   if(lane!=='scout'&&!lane.split('-').includes(CHROMIUM))continue;
   times[lane]=Math.max(times[lane]??0,t);
  }
 }
 assert.equal(Object.keys(times).length,38);
 // Split workers inherit their parent's dispatch priority until remeasured.
 for(const lane of lanes)if(/^current-law-.+-chromium$/.test(lane))
  times[lane]=/^current-law-(deluge|waterways|world-survey|world-village|world-region|world-highways|world-streets|world-parcels|world-density|world-divide|world-buildings|world-populated|world-properties|world-kingdom|world-civil|world-wild|world-sculpt|world-studio|terrain)-/.test(lane)?0:times['current-law-'+lane.split('-').at(-1)];
 assert.deepEqual([...lanes].sort(),Object.keys(timingRoster()).sort());
 assert.deepEqual([...lanes].sort(),Object.keys(times).sort());
 return [...lanes].sort((a,b)=>times[b]-times[a]||a.localeCompare(b));
}

export function browserWaves(lanes,tier){
 const ordered=browserDispatch(lanes,tier);
 if(tier==='grand')return {first:ordered,later:[]};
 // Retain the same first-wave Chromium workers from the measured 82/90 split.
 assert.equal(ordered.length,86);
 return {first:ordered.slice(0,32),later:ordered.slice(32)};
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
 const geography=measured.filter(r=>r.file.startsWith('tests/native-workbench-'));
 const groups=proposeBalanced(measured.filter(r=>!geography.includes(r)),historical?24:23);
 for(const {file,ms} of geography)groups.push({shard:groups.length+1,ms,files:[file]});
 assert(groups.every(group=>group.files.length));
 assert.deepEqual(groups.flatMap(g=>g.files).sort(),[...files].sort());
 return groups;
}
