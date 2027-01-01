// Run from a complete source checkout. The lightweight HTML checks can
// also be run independently on the exported preview inputs without Rust.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';

const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(join(root,p));
const lock=JSON.parse(read('rox/trial-lock.json'));
const sha=data=>createHash('sha256').update(data).digest('hex');
const run=(script,...args)=>execFileSync(process.execPath,[script,...args],{cwd:root,stdio:'inherit'});
const compiler='scripts/development/consolidation/build.mjs';
const args=process.argv.slice(2);
assert(args.length===0||(args.length===1&&args[0]==='--build'),'Use only --build');

// Both sides of each intentionally overlaid function are reviewed together.
// A new upstream implementation must trigger a fresh comparison and review.
for(const [file,digest] of Object.entries(lock.review)){
  assert.equal(sha(read(file)),digest,'Review the ROX overlay before changing '+file);
}
run('rox/kernel.mjs','--check');
const wasm=read('rox/target/wasm32-unknown-unknown/release/rox_browser.wasm');
assert.equal(sha(wasm),lock.trial.wasm,'Unexpected Rust payload');
for(const profile of ['--preview','--rox']){
  if(args.length)run(compiler,profile);
  run(compiler,profile,'--verify');
}
const base=read('artifacts/preview/MappoStudio-RST-17.html');
assert.equal(sha(read('artifacts/preview/receipt.json')),lock.control.receipt,'Unexpected standard preview receipt');
const trial=read('artifacts/rox/MappoStudio-ROX-01.html');
const receipt=read('artifacts/rox/receipt.json');
assert.equal(base.length,lock.control.bytes);
assert.equal(sha(base),lock.control.sha256);
assert.equal(trial.length,lock.trial.bytes);
assert.equal(sha(trial),lock.trial.sha256);
assert.equal(sha(receipt),lock.trial.receipt);
assert.deepEqual(JSON.parse(receipt).native.rox,lock.providers);
const encoded=wasm.toString('base64');
assert.equal(base.indexOf(encoded),-1);
assert.equal(trial.toString().split(encoded).length,2,'Expected one exact copy of WASM');
run('rox/migration/portable.mjs','--check');
run('rox/migration/fixture-runner.mjs');
run('rox/migration/verify.mjs');
run('rox/migration/replay-recording.mjs');
run('rox/migration/replay-recording.mjs','rust/household-vacancy-rs/cases.jsonl');
console.log(JSON.stringify({verified:true,origin:lock.source,control:sha(base),candidate:sha(trial),
  receipt:sha(receipt),wasm:sha(wasm),providers:lock.providers.providers}));
