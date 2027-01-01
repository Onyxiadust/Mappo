// Test interception in Rust Anything 6.5.0 is capped. Supply every measured
// batch as a separate explicit example, retaining the compact source corpus.
import {readFileSync, mkdirSync, createWriteStream} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import assert from 'node:assert/strict';

const input=readFileSync(new URL('../evidence/household-packed-v1.json.gz',import.meta.url));
assert.equal(createHash('sha256').update(input).digest('hex'),
  'e1a84ff9ce3ae9ae777a23ec3056258e6290affb404d1ab369bbb319f985d32f');
const {lots}=JSON.parse(gunzipSync(input));
mkdirSync('artifacts/rox-inputs',{recursive:true});
const file=createWriteStream('artifacts/rox-inputs/household.jsonl');
let count=0;
for (const {packed,cases} of lots) for (const {width,radius} of cases) {
  if(!file.write(JSON.stringify({fn:'householdVacancy',args:[packed,width,radius]})+'\n'))
    await once(file,'drain');
  count++;
}
file.end();
await once(file,'close');
assert.equal(count,7439);
console.log('Explicit household examples',count);
