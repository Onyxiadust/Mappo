// Build an offline demonstration from checked sources, then drive the
// same browser cases as the normal editor in all three experimental modes.
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {CHROMIUM} from '../../scripts/development/native-browser-policy.mjs';
import {NATIVE_BROWSER} from '../../scripts/development/native-browser-runtime.mjs';
import preview from '../../scripts/development/current-preview.cjs';

const root=resolve(import.meta.dirname,'../..');
const [out,flag,...rest]=process.argv.slice(2);
assert(out&&(!flag||flag==='--demo')&&!rest.length,'Supply a new directory and optional --demo');
const target=resolve(out),kit=join(target,'demo'),checks=join(target,'checks');
const data=f=>readFileSync(join(root,f));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const write=(path,bytes)=>writeFileSync(path,bytes,{flag:'wx'});
const lock=JSON.parse(data('rox/trial-lock.json'));
const standard=preview.currentPreview();
const trial=join(kit,'Editor','MappoStudio-ROX-01.html');
function run(script,...args){
  execFileSync(process.execPath,[join(import.meta.dirname,script),...args],{cwd:root,stdio:'inherit'});
}
mkdirSync(target);
for(const part of ['Editor','Reference','View','Maps'])mkdirSync(join(kit,part),{recursive:true});
mkdirSync(checks);
assert.equal(standard.filename,'MappoStudio-RST-17.html');
for(const [where,file,dir,pin] of [
  ['preview',standard.filename,'Reference',lock.control],
  ['rox','MappoStudio-ROX-01.html','Editor',lock.trial]
]){
  const bytes=data('artifacts/'+where+'/'+file);
  const receipt=data('artifacts/'+where+'/receipt.json');
  assert.equal(bytes.length,pin.bytes);
  assert.equal(digest(bytes),pin.sha256);
  assert.equal(digest(receipt),pin.receipt);
  assert.equal(JSON.parse(receipt).sha256,pin.sha256);
  write(join(kit,dir,file),bytes);
  write(join(kit,dir,'receipt.json'),receipt);
}
for(const [source,name,sha] of [
  ['before','01 River crossing.mappo.json','eaf5208a88bbf0b126610ed71f3551b96228dae5164060dcfb5c9fc8973524a4'],
  ['after','02 With bridge.mappo.json','260c3a344ee1e855128d545caec8d15c67e65b3777ce23731bfa61eb723203ac'],
  ['recovery',null,'6c342d0f5db29a1504ee0ca42280d19ad9d29861b5b47c3de1c785f485b1d3bd']
]){
  const bytes=gunzipSync(data('rox/kit/'+source+'.json.gz'),{maxOutputLength:2*1024*1024});
  assert.equal(digest(bytes),sha);
  write(name?join(kit,'Maps',name):join(checks,'recovery.json'),bytes);
}
const modes=['js','rust','fallback'];
for(const mode of ['original',...modes]){
  const output=join(checks,'example-'+mode);
  run('example.cjs',kit,CHROMIUM,mode,output);
  const result=JSON.parse(readFileSync(join(output,'result.json')));
  assert(result.passed&&result.mode===mode&&result.engine===CHROMIUM);
  assert.equal(result.version,NATIVE_BROWSER.browserVersion);
  assert.equal(result.fileHash,mode==='original'?lock.control.sha256:lock.trial.sha256);
  if(mode==='rust'){
    assert.equal(result.batches.nativeBatches,367);
    assert.equal(result.batches.fallback,0);
    for(const name of ['before.png','after.png']){
      const bytes=readFileSync(join(output,name));
      assert.equal(digest(bytes),result.visits.find(v=>v.name+'.png'===name).png);
      write(join(kit,'View',name),bytes);
    }
  }
}
write(join(kit,'View','mark.svg'),data('rox/kit/mark.svg'));
write(join(kit,'Open ROX.html'),data('rox/kit/index.html'));
run('launcher.cjs',kit,CHROMIUM,join(checks,'launcher'));
const launched=JSON.parse(readFileSync(join(checks,'launcher','launch.json')));
assert(launched.passed&&launched.engine===CHROMIUM);
assert.equal(launched.version,NATIVE_BROWSER.browserVersion);
assert.equal(launched.launcher,digest(data('rox/kit/index.html')));
assert.equal(launched.layout.length,5);
assert.equal(launched.maps.length,2);
assert.deepEqual(launched.opened.map(item=>item.mode),['rust','js','fallback','original']);
const completed=[];
if(!flag){
  for(const mode of modes){
    for(const test of ['studio','diagnostics','rdg06b','rdg07','rl10']){
      run('current.cjs',test,CHROMIUM,mode,trial,lock.trial.sha256,join(checks,'recovery.json'));
      completed.push({test,mode});
    }
  }
}
assert.equal(completed.length,flag?0:15);
const summary={standard:lock.control.sha256,trial:lock.trial.sha256,browser:CHROMIUM,runtime:NATIVE_BROWSER,
  examples:4,launcher:true,behavioralChecks:completed.length,completed};
write(join(checks,'summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log('ROX verified',JSON.stringify(summary));
