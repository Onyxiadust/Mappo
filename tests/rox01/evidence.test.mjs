import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {NATIVE_BROWSER} from '../../scripts/development/native-browser-runtime.mjs';
import {evidence,needsProof} from './evidence.mjs';

const lock=JSON.parse(readFileSync(new URL('../../rox/trial-lock.json',import.meta.url)));
const route={source:'a'.repeat(40),runId:'123',attempt:'2',mode:'complete',paths:[]};
const checks={standard:lock.control.sha256,trial:lock.trial.sha256,browser:'chromium',
  runtime:NATIVE_BROWSER,examples:4,launcher:true,behavioralChecks:15,
  completed:['js','rust','fallback'].flatMap(mode=>
    ['studio','diagnostics','rdg06b','rdg07','rl10'].map(test=>({test,mode})))};
const replay={digest:'ca92220205c5fa428dc108126fcfd5c41c452b58f54d3a86fd14afa711f62181',
  negatives:[{change:'flag',row:221,refused:true},{change:'error',row:1,refused:true}],
  rustc:'rustc 1.101.0 (4fe83d837 2026-12-22)',count:7884,rejected:424,flags:445755};

test('ROX takes the complete push range and selects the shared compiler and indirect fixtures',()=>{
  const fast=paths=>needsProof({mode:'fast',paths});
  const docs=Array.from({length:301},(_,i)=>'docs/'+i+'.md');
  assert.equal(fast(docs),false);
  assert.equal(needsProof({...route,paths:docs}),true);
  assert.equal(needsProof(route),true);
  assert.equal(fast([]),true);
  for(const p of ['scripts/development/native-playable.mjs','scripts/development/native-standalone.mjs',
    'rollback/MappoStudio-before-F.html','tests/rdensity01/world.json','src/consolidation/rox/profile.json',
    'rox/kernel.mjs','rust/household-vacancy-rs/cases.jsonl','desktop-rox/stage.mjs',
    'scripts/development/consolidation/build.mjs','tests/rox01/evidence.mjs',
    'tests/rst14c/studio.cjs','docs/api/0.75.0/reference.md','tests/current-preview.json']){
    assert(fast([...docs,p]),p);
    assert(fast([p,'docs/renamed.md']),p);
  }
  assert.throws(()=>needsProof({mode:'unrecognized',paths:docs}));
});

test('ROX rejects incomplete modes, incorrect runtime, changed answers and missing job identity',()=>{
  const record=evidence(route,checks,{...replay,extraData:'excluded'});
  assert.deepEqual([record.sha,record.run,record.attempt],[route.source,route.runId,route.attempt]);
  assert.deepEqual(record.replay,replay);
  for(const bad of [{source:'0'.repeat(40)},{runId:'0'},{attempt:'-1'},{mode:'fast',paths:['README.md']}]){
    assert.throws(()=>evidence({...route,...bad},checks,replay));
  }
  for(const bad of [{completed:checks.completed.slice(1)},{completed:Array(15).fill(checks.completed[0])},
    {browser:'other'},{trial:checks.standard},{launcher:false},{runtime:{...NATIVE_BROWSER,revision:'1'}}]){
    assert.throws(()=>evidence(route,{...checks,...bad},replay));
  }
  for(const bad of [{count:0},{digest:'a'.repeat(64)},{negatives:[]},{flags:0},{rustc:'rustc unknown'}]){
    assert.throws(()=>evidence(route,checks,{...replay,...bad}));
  }
});
