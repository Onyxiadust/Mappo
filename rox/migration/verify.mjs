import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {householdVacancy} from './household-vacancy.js';

const dir=new URL('../evidence/',import.meta.url);
const bytes=readFileSync(new URL('household-packed-v1.json.gz',dir));
const hash=createHash('sha256').update(bytes).digest('hex');
assert.equal(hash,'e1a84ff9ce3ae9ae777a23ec3056258e6290affb404d1ab369bbb319f985d32f');
const {lots}=JSON.parse(gunzipSync(bytes));
const stats={lots:lots.length,batches:0,points:0,clear:0,mismatches:0};
for(const {run,id,packed,cases} of lots)for(const {key,width,radius,flags} of cases){
  const actual=householdVacancy(packed,width,radius);
  assert.deepEqual(actual,flags,run+' '+id+' '+key);
  stats.batches++;stats.points+=actual.length;
  stats.clear+=actual.reduce((a,b)=>a+b,0);
}
assert.deepEqual(stats,{lots:347,batches:7439,points:444930,clear:14539,mismatches:0});
console.log(JSON.stringify({node:process.version,source:hash,...stats}));
