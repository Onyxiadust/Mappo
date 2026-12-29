import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {derivePushRoute,parseChangedPaths} from '../../scripts/development/native-push-routing.mjs';
import {writePreviewRoute} from '../../scripts/development/preview-push-routing.mjs';
import {workflowFindings,auditDependencies} from '../../scripts/development/native-security-sentinel.mjs';
import deps from '../../desktop/ci/dependencies.cjs';
import runtime from '../../desktop/packaging/runtime.cjs';
import evidence from '../../desktop/ci/evidence.cjs';

const read=file=>readFileSync(new URL('../../'+file,import.meta.url),'utf8');
const file='tests/fixture.test.js';
const source=p=>p===file?"test('fixture',()=>{});":read(p);
function route(paths,extra={}) {
  const plan=derivePushRoute({source:'a'.repeat(40),before:'b'.repeat(40),runId:'1',attempt:'1',
    message:'ordinary',paths,read:source,readBefore:source,
    catalog:{version:1,baseline:[file],suites:[{file,fast:['fixture'],deferred:[]}]},...extra});
  const dir=mkdtempSync(join(tmpdir(),'foundry-'));
  try {
    const output=join(dir,'out');
    writePreviewRoute(plan,{GITHUB_OUTPUT:output},()=>{});
    const fields=Object.fromEntries(readFileSync(output,'utf8').trim().split('\n').map(s=>s.split('=')));
    return [plan.mode,fields.tier,fields.desktop];
  } finally {rmSync(dir,{recursive:true,force:true});}
}

test('documentation, desktop work and shared editor changes select distinct coverage',()=>{
  assert.deepEqual(route(['desktop/README.md','README.md']),['fast','fast','false']);
  for(const path of ['desktop/tests/native.cjs','desktop/lifecycle.cjs']) {
    assert.deepEqual(route([path,'docs/guide.md']),['fast','fast','true']);
  }
  assert.deepEqual(route(['src/consolidation/camera/travel/restore.js']),['fast','integration','true']);
});

test('sensitive paths, renames across areas, uncertain ranges and batch markers require both targets',()=>{
  const full=['complete','full','true'];
  for(const p of ['desktop/files.cjs','desktop/storage.cjs','desktop/main.cjs','desktop/policy.cjs',
    'desktop/preload.cjs','desktop/packaging/runtime.cjs','desktop/package-lock.json','desktop/new.js',
    '.github/workflows/royal-restoration.yml']) assert.deepEqual(route([p]),full,p);
  assert.deepEqual(route(parseChangedPaths('R100\0desktop/storage.cjs\0desktop/tests/native.cjs\0')),full);
  assert.deepEqual(route(['desktop/tests/native.cjs','src/consolidation/camera/travel/restore.js']),full);
  assert.deepEqual(route(['README.md'],{rangeComplete:false}),full);
  assert.deepEqual(route(['README.md'],{message:'[native-batch]'}),full);
});

test('desktop tools are exact, registry-only, integrity-locked and script-free',()=>{
  const manifest=JSON.parse(read('desktop/package.json'));
  const lock=JSON.parse(read('desktop/package-lock.json'));
  assert.equal(deps.validate(manifest,lock),deps.check().packages);
  for(const mutation of [{integrity:'sha1-invalid'},{resolved:'file:../local'},{link:true},
      {hasInstallScript:true},{version:'1.0.0'}]){
    const changed=structuredClone(lock);
    Object.assign(changed.packages['node_modules/electron'],mutation);
    assert.throws(()=>deps.validate(manifest,changed));
  }
  assert.throws(()=>deps.validate({...manifest,scripts:{install:'unreviewed'}},lock));
  const dir=mkdtempSync(join(tmpdir(),'runtime-'));
  try {
    writeFileSync(join(dir,runtime.runtime('linux').filename),'wrong archive');
    assert.throws(()=>runtime.verifyArchive('linux',dir),/archive digest/);
    assert.throws(()=>runtime.runtime('unknown'));
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('both audit targets reject unavailable or inconsistent results and surface serious findings',()=>{
  const body=high=>JSON.stringify({auditReportVersion:2,metadata:{vulnerabilities:{
    info:0,low:0,moderate:0,high,critical:0,total:high}}});
  for(const cwd of ['scripts/development/native-browser-deps','desktop']){
    const run=(command,args,options)=>{
      assert.equal(command,'npm');assert.equal(options.cwd,cwd);
      assert(args.includes('--ignore-scripts')&&args.includes('--package-lock-only'));
      assert.equal(args.includes('--omit=optional'),cwd!=='desktop');
      return {status:1,stdout:body(1)};
    };
    assert.equal(auditDependencies(cwd,run).high,1);
    for(const response of [{status:0,stdout:body(1)},{status:1,stdout:body(0)},{status:1,stdout:'bad'},{status:null}])
      assert.throws(()=>auditDependencies(cwd,()=>response),/unavailable/);
  }
});

test('no missing, duplicate, skipped or substituted desktop results earn credit',()=>{
  const logs={'unit.tap':'# tests 27\n# pass 27\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0',
    'boot.log':'PASS packaged Linux runtime launched a renderer with the expected isolated session',
    'runs/standalone.log':'PASS offline standalone Chromium 1.2 read the Electron save, edited and saved a changed project'};
  for(const task of ['first','restore','import','edit','camera','studio','native','guard','compat','reopen','labelGuard','cleanRestart'])
    logs['runs/'+task+'.log']='SUCCESS '+task;
  assert.equal(evidence.results(p=>logs[p]).tasks.length,12);
  assert.throws(()=>evidence.results(p=>logs[p].replace('SUCCESS cleanRestart','SUCCESS labelGuard')));
  for(const file of Object.keys(logs))assert.throws(()=>evidence.results(p=>p===file?'':logs[p]));
  for(const field of ['todo','skipped','fail','cancelled'])
    assert.throws(()=>evidence.results(p=>logs[p].replace(field+' 0',field+' 1')));
  assert.throws(()=>evidence.results(p=>logs[p].replace('SUCCESS first','SUCCESS first\nSUCCESS first')));
});

test('Linux consumes the verified artifact with read-only pinned actions and publishes only a receipt',()=>{
  const workflow=read('.github/workflows/royal-restoration.yml');
  assert.deepEqual(workflowFindings(workflow),[]);
  const linux=workflow.split('\n  desktop-linux:\n')[1].split('\n  windows-package:')[0];
  assert(linux.includes("if: needs.route.outputs.desktop == 'true'"));
  assert(workflow.includes("if: needs.route.outputs.tier != 'fast' || needs.route.outputs.desktop == 'true'"));
  assert(linux.includes('needs: [route, preview]'));
  for(const field of ['artifact','digest','attempt'])assert(linux.includes('needs.preview.outputs.'+field));
  const restore=linux.indexOf('preview-evidence.mjs restore preview artifacts/preview');
  assert(restore>0&&restore<linux.indexOf('npm ci'));
  assert(linux.includes('desktop/desktop.json'));
  const host=read('desktop/ci/linux.sh');
  const install=host.indexOf('install-ffmpeg "$out/host"');
  assert(install>host.indexOf('unzip -q') && install<host.indexOf('desktop/tests/smoke.sh'));
  assert(host.includes('cmp "$pack/libffmpeg.so" "$out/host/libffmpeg.so"'));
  assert(read('desktop/ci/evidence.cjs').includes('ffmpeg:mediaEvidence(folder)'));
  assert(!/build:preview|--no-sandbox|continue-on-error|upload-release/.test(linux+read('desktop/ci/linux.sh')));
  assert(read('scripts/development/native-security-sentinel.mjs').includes("'royal-restoration.yml'"));
});
