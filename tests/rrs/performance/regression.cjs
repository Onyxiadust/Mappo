// RV4-11B regression suite plus RV5 full/feedback paints, inspection and
// permissions. Run each probe separately to isolate canvas and worker mocks.
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');

const [archive, candidate] = process.argv.slice(2);
const digest = filename => createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
assert.equal(digest(archive), 'cc1eaec0656c092d9d19e2e389f6c098bf0be4ec9605f9fc11a87237cd8e5b33');
console.log('Candidate SHA-256', digest(candidate));
const cases = [
  'rv4/spike-check', 'rv4/boundary-check', 'rv4/travel-check', 'rv4/atlas-check',
  'rv4/base-check', 'rv4/pan-check', 'rv4/layer', 'rv4/check', 'rv4/labels',
  'rv4/ground', 'rv4/overlay', 'rv4/cuts', 'rv4/worker-check',
  'rv5/compare-ink', 'rv5/index-check'
];
for (const check of cases) {
  console.log(check);
  execFileSync(process.execPath, [path.join(__dirname, check + '.cjs'), archive, candidate], {stdio:'inherit'});
}
console.log('PASS', cases.length, 'RV4/RV5 regression probes');
