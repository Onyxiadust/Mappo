import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {coverage,collect,summarize} from './royal-realism.mjs';

assert.equal(coverage(10,[[-5,1],[1,4],[2,3],[6,12]]),8);
assert.equal(coverage(10,[[11,13],[-5,-2]]),0);
assert.equal(coverage(10,[[7,9],[1,8],[1,8]]),8);
assert.equal(coverage(10,[]),0);
const reference=JSON.parse(readFileSync(new URL('../../docs/development/metrics/royal-realism.json',import.meta.url)));
const probes=JSON.parse(readFileSync(new URL('../../docs/development/metrics/royal-census-browser.json',import.meta.url)));
const organic=collect('organic',72,0);
for(const row of probes.filter(p=>p.pattern==='organic'&&p.target===72&&p.seed===0))assert.equal(organic.replay,row.replay);
assert.equal(organic.frontagePct,18.67098);
assert.equal(organic.terminalM,228.94003);
assert.equal(collect('concentric',72,0).terminalM,0);
const rows=process.argv.slice(2).flatMap(path=>readFileSync(path,'utf8').trim().split('\n').map(s=>JSON.parse(s)));
assert.deepEqual(summarize(rows),reference);
assert.throws(()=>summarize(rows.slice(1)));
assert.throws(()=>summarize([...rows,rows[0]]));
assert.throws(()=>summarize([rows[1],...rows.slice(1)]));
for(const r of rows){
 assert(r.frontagePct>=0&&r.frontagePct<=100&&r.terminalPct>=0&&r.terminalPct<=100);
 assert(r.same<=r.adjacent&&r.nearRightCount+r.acuteCount<=r.angleCount);
 assert(r.axialVariance>=0&&r.axialVariance<=1&&r.compactness>0&&r.compactness<=1);
 assert(r.parcelCompactness>0&&r.parcelCompactness<=1&&r.spacingM>0);
}
const html=readFileSync(new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url));
assert.equal(createHash('sha256').update(html).digest('hex'),'8f6df9a5b6c41f702300a593c510f6018511d45386c5f7fb6961b692b3046d36');
console.log('RR-I verified 288 maps, nine groups, coverage, rejection cases and unchanged Census HTML');
