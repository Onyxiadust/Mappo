// Small deterministic original-module recording set, including known failures.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {householdVacancy} from './household-vacancy.js';

const input=process.env.ROX_CIV_CASES||new URL('../evidence/household-packed-sample.json',import.meta.url);
const samples=JSON.parse(readFileSync(input));
assert.equal(samples.length,12);
let calls=0,rejected=0,points=0;
function check(lot,width,radius,expected){
  const flags=householdVacancy(lot,width,radius);
  assert.deepEqual(flags,expected);
  calls++;
  points+=flags.length;
}
function failure(lot,width,radius,message){
  assert.throws(()=>householdVacancy(lot,width,radius),{name:'RangeError',message});
  rejected++;
}
for(const {packed,trial:{width,radius,flags}} of samples)check(packed,width,radius,flags);
const edge=[1,0,0,1,0,10],land=[1,4,0,0,10,0,10,8,0,8];
const empty=[...edge,0,...land];
const line=[1,0,10,.66,.66,0,2,0,.66,10,.66];
check(empty,1,.3,Array(15).fill(1));
check([...edge,1,...land,...line],1,.3,[...Array(5).fill(0),...Array(10).fill(1)]);
check(empty,10,.3,[]);
check([0,0,...land],1,.3,[]);
// A small hole covers the middle candidate of the first depth only.
const hole = [4,4.6,.52,5.4,.52,5.4,.8,4.6,.8];
const cutout = [2,...land.slice(1),...hole];
const result = Array(15).fill(1);
result[0] = 0;
check([...edge,0,...cutout],1,.3,result);
// A rim excludes the hole's boundary at a larger setback, including the
// second depth's middle candidate. A solid also rejects the entire interior.
const surround = [-10,20,-10,20,2,4,-10,-10,20,-10,20,20,-10,20,...hole];
const rimResult = result.slice();
rimResult[5] = 0;
check([...edge,1,...land,3,...surround],1,.3,rimResult);
check([...edge,1,...land,2,...surround],1,.3,Array(15).fill(0));
// Degenerate endpoints still block a direct hit. A single vertex has no
// line segment and must not act like a closed ring or an isolated center.
const point = [1,4.5,5.5,.16,1.16,0];
check([...edge,1,...land,...point,2,5,.66,5,.66],1,.3,result);
check([...edge,1,...land,...point,1,5,.66],1,.3,Array(15).fill(1));
for(const lot of [[],[1,0],[...empty,99],[...edge,1,...land,...line.slice(0,-1)]]){
  failure(lot,1,.3,'invalid household lot');
}
failure(empty,-1,.3,'invalid household dimensions');
failure(empty,1,-.3,'invalid household dimensions');
// A finite scale factor may overflow when generating the center. Refuse
// before using Infinity in a segment test, just like the Rust kernel.
for (const index of [3,4]) {
  const huge = empty.slice();
  huge[index] = Number.MAX_VALUE;
  failure(huge,1,.3,'invalid household lot');
}
console.log(JSON.stringify({calls,rejected,points}));
