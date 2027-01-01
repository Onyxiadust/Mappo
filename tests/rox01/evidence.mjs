// Reuse the authenticated push range. A hosted path filter can miss a late
// filename in a large push or the removed side of a rename.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {appendFileSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inspectPushRoute} from '../../scripts/development/native-push-routing.mjs';
import {NATIVE_BROWSER} from '../../scripts/development/native-browser-runtime.mjs';

const lock=JSON.parse(readFileSync(new URL('../../rox/trial-lock.json',import.meta.url)));
const hash=b=>createHash('sha256').update(b).digest('hex');

export function needsProof(route){
  assert(['complete','fast'].includes(route.mode));
  assert(Array.isArray(route.paths));
  // Complete qualification also covers missing or non-ancestral ranges.
  if(route.mode==='complete'||!route.paths.length)return true;
  return route.paths.some(file=>/^(?:src|rox|rust|desktop-rox|rollback|scripts|docs\/api|\.github)\//.test(file)
    || /^(?:package(?:-lock)?\.json|tests\/current-preview\.json)$/.test(file)
    || /^tests\/(?:rox01|rst[^/]+|rdensity01|rdg06b|rdg07|rl10)\//.test(file));
}

// Only these fields can reach the public summary. Never include a local path,
// user map, executable, screenshot, or the contents of a failed save.
export function evidence(route,checks,replay){
  assert(needsProof(route));
  assert.match(route.source,/^[0-9a-f]{40}$/);
  assert(!/^0+$/.test(route.source));
  for(const id of [route.runId,route.attempt])assert.match(id,/^[1-9]\d*$/);
  const completed=['js','rust','fallback'].flatMap(mode=>
    ['studio','diagnostics','rdg06b','rdg07','rl10'].map(test=>({test,mode})));
  assert.deepEqual(checks,{standard:lock.control.sha256,trial:lock.trial.sha256,
    browser:NATIVE_BROWSER.engine,runtime:NATIVE_BROWSER,examples:4,launcher:true,
    behavioralChecks:15,completed});
  const {digest,negatives,rustc,count,rejected,flags}=replay;
  assert.equal(digest,'ca92220205c5fa428dc108126fcfd5c41c452b58f54d3a86fd14afa711f62181');
  assert.deepEqual([count,rejected,flags],[7884,424,445755]);
  assert.deepEqual(negatives,[{change:'flag',row:221,refused:true},{change:'error',row:1,refused:true}]);
  assert.match(rustc,/^rustc 1\.101\.0 \([0-9a-f]{9} \d{4}-\d{2}-\d{2}\)$/);
  return {format:'rox-proof-v1',sha:route.source,run:route.runId,attempt:route.attempt,
    controlReceipt:lock.control.receipt,trialReceipt:lock.trial.receipt,wasm:lock.trial.wasm,
    checks,replay:{digest,negatives,rustc,count,rejected,flags}};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const route=inspectPushRoute();
  const [task,...args]=process.argv.slice(2);
  assert.equal(args.length,0);
  if(task==='route'){
    const selected=needsProof(route);
    appendFileSync(process.env.GITHUB_OUTPUT,'selected='+selected+'\n');
    console.log('ROX route',route.source,route.mode,route.paths.length,'paths, selected',selected);
  }else{
    assert.equal(task,'seal');
    const temp=process.env.RUNNER_TEMP;
    const read=part=>JSON.parse(readFileSync(join(temp,part)));
    const record=evidence(route,read('rox-proof/checks/summary.json'),read('rox-replay/summary.json'));
    for(const [folder,pin] of [['preview',lock.control],['rox',lock.trial]]){
      assert.equal(hash(readFileSync(join('artifacts',folder,'receipt.json'))),pin.receipt);
    }
    const bytes=JSON.stringify(record,null,2)+'\n';
    writeFileSync(join(temp,'rox-proof.json'),bytes,{flag:'wx'});
    console.log('ROX_PROOF',hash(bytes),JSON.stringify(record));
  }
}
