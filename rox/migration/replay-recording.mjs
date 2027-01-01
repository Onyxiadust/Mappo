// Replay a Rust Anything JSONL stream, including encoded -0, NaN and
// infinities. Freeze the original inputs and errors across adapter changes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {householdVacancy} from './household-vacancy.js';

const original = new URL('../evidence/ra-initial-cases.jsonl.gz',import.meta.url);
const filename = process.argv[2];
const frozen = !filename;
const bytes = frozen ? gunzipSync(readFileSync(original)) : readFileSync(filename);
const digest = createHash('sha256').update(bytes).digest('hex');
if(frozen) assert.equal(digest,'6f6a733420f886e23a5ca73c38a407e813f673af2e5c954a3ced6b7c1f0e1697');
const stats = {digest,compared:0,success:0,refused:0,flags:0};
function decode(key,value) {
  if(!value || Array.isArray(value) || typeof value!=='object' || !Object.hasOwn(value,'$num'))return value;
  assert.deepEqual(Object.keys(value),['$num']);
  assert(['NaN','-0','Infinity','-Infinity'].includes(value.$num));
  return Number(value.$num);
}
for(const row of bytes.toString('utf8').trimEnd().split(/\r?\n/)) {
  const item = JSON.parse(row,decode);
  assert.equal(item.fn,'householdVacancy');
  assert.equal(item.post,true);
  const label='Example '+(stats.compared+1);
  const before=structuredClone(item.args);
  if(Object.hasOwn(item,'error')){
    assert.throws(()=>householdVacancy(...item.args),
      {name:item.error_type,message:item.error},label);
    stats.refused++;
  } else {
    const flags = householdVacancy(...item.args);
    assert.deepEqual(flags,item.ok,label);
    stats.success++;
    stats.flags+=flags.length;
  }
  assert.deepEqual(item.args,before,label+' mutated the input');
  stats.compared++;
}
assert(stats.compared && stats.success && stats.refused);
if(frozen)assert.deepEqual([stats.compared,stats.success,stats.refused],[7877,7455,422]);
console.log(JSON.stringify(stats));
