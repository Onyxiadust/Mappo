// Data-only comparison for Rust Anything. Parsing of the transfer format is
// included here, unlike the editor path which prepares each lot just once.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {householdVacancy} from './household-vacancy.js';

const input=process.env.ROX_CIV_CASES||new URL('../evidence/household-packed-sample.json',import.meta.url);
const cases=JSON.parse(readFileSync(input));
assert(cases.length);
const rounds=Number(process.argv[2]||2500);
assert(Number.isSafeInteger(rounds)&&rounds>0);
let count=0,clear=0,expected=0;
for(const {trial} of cases)expected+=trial.flags.reduce((a,b)=>a+b,0);
for(let i=0;i<rounds;i++){
  for(const {packed,trial} of cases){
    const mask=householdVacancy(packed,trial.width,trial.radius);
    count+=mask.length;
    for(const flag of mask)clear+=flag;
  }
}
assert.equal(clear,rounds*expected);
console.log(JSON.stringify({batches:cases.length*rounds,count,clear}));
