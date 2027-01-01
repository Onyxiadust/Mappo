import assert from 'node:assert/strict';
import {copyFileSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {identity,seal,verifyPreview} from '../../scripts/development/preview-evidence.mjs';
import {directSuites,splitPreviewSuites} from '../../scripts/development/preview-push-routing.mjs';
import locator from '../../scripts/development/current-preview.cjs';

const env={GITHUB_SHA:'a'.repeat(40),GITHUB_RUN_ID:'341',GITHUB_RUN_ATTEMPT:'2'};
const runtime={platform:'linux',arch:'x64',node:'v24.24.0',npm:'11.21.3',python:'Python 3.12.16'};
const read=file=>readFileSync(new URL('../../'+file,import.meta.url),'utf8');
const {filename:product,reference:pin}=locator.currentPreview();
function scratch(t) {
  const folder=mkdtempSync(join(tmpdir(),'editor-check-'));
  t.after(()=>rmSync(folder,{recursive:true,force:true}));
  return folder;
}

test('a single-job retry stays bound to the original producer, commit, run, inputs and runtime', t=>{
  const dir=scratch(t);
  writeFileSync(join(dir,'history.br'),'frozen');
  const token=seal(dir,identity('history',env,runtime,true));
  const retry={...env,GITHUB_RUN_ATTEMPT:'3',MAPPO_PRODUCER_ATTEMPT:'2'};
  const verify=(context,tools=runtime)=>seal(dir,identity('history',context,tools,false));
  assert.equal(verify(retry),token);
  for (const [key,value] of Object.entries({GITHUB_SHA:'b'.repeat(40),GITHUB_RUN_ID:'342',MAPPO_PRODUCER_ATTEMPT:'1'})) {
    assert.notEqual(verify({...retry,[key]:value}),token,key);
  }
  for (const field of Object.keys(runtime)) assert.notEqual(verify(retry,{...runtime,[field]:'other'}),token,field);
  for (const invalid of ['4','02','0',undefined]) assert.throws(()=>verify({...retry,MAPPO_PRODUCER_ATTEMPT:invalid}));
  for (const key of ['GITHUB_SHA','GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT']) assert.throws(()=>verify({...retry,[key]:undefined}));
  writeFileSync(join(dir,'history.br'),'edited');
  assert.notEqual(verify(retry),token);
});

test('a substituted preview, edited receipt, symlink, extra or missing file cannot pass',t=>{
  const dir=scratch(t),editor=join(dir,product),proof=join(dir,'receipt.json');
  const context=identity('preview',env,runtime,true);
  writeFileSync(editor,'fake');
  assert.throws(()=>seal(dir,context));
  writeFileSync(proof,'{}');
  const initial=seal(dir,context);
  assert.throws(()=>verifyPreview(dir,'.'),/Editor length/);
  writeFileSync(editor,Buffer.alloc(pin.bytes));
  assert.throws(()=>verifyPreview(dir,'.'),/Editor digest/);
  assert.notEqual(seal(dir,context),initial);
  writeFileSync(editor,'fake');
  writeFileSync(proof,'{"changed":true}');
  assert.notEqual(seal(dir,context),initial);
  assert.throws(()=>seal(dir,{...context,kind:'history'}));
  rmSync(proof);
  symlinkSync(editor,proof);
  assert.throws(()=>seal(dir,context),/regular file/);
  rmSync(proof);
  copyFileSync(editor,proof);
  writeFileSync(join(dir,'extra'),'unreviewed');
  assert.throws(()=>seal(dir,context),/Unexpected artifact/);
});

test('every preview job belongs to exactly one matrix, even with partial coverage',()=>{
  for (const suites of [[],directSuites,...directSuites.map(s=>[s])]) {
    const {live,comparisons}=splitPreviewSuites(suites);
    assert.deepEqual([...live,...comparisons].sort(),[...suites].sort());
    assert(comparisons.every(s=>['inventory','input','maps'].includes(s)));
  }
  const {live,comparisons}=splitPreviewSuites(directSuites);
  assert.deepEqual(comparisons,['inventory','maps','input']);
  assert.equal(directSuites.length,73);
  assert.equal(live.length,70);
  assert.deepEqual(live.slice(-57),['undo-accounting','undo-depth','undo-chromium',
    'scatter','scatter-chromium','props','props-chromium',
    'history-dense','history-legacy','history-mixed','history-chromium',
    'rdg10-brush-wild','rdg10-brush-harvest','rdg10-brush-chromium',
    'rdg10-capacity','rdg10-scenery','rdg10-crown','rdg11-crown','rw16-studio-chromium',
    'rw17-capacity','rw17-save-chromium',
    'batch03-history','batch03-groves-chromium',
    'batch04-water','batch04-sequence','batch04-plateaus','batch04-studio-chromium',
    'batch05-towns','batch05-lake','batch05-geometry-chromium',
    'batch06-transport','batch06-yards-chromium',
    'batch07-small','batch07-1024','batch07-2048','batch07-packs-chromium',
    'batch08-census','batch08-markers','batch08-water','batch08-studio-chromium',
    'batch09-trees','batch09-grove-chromium',
    'batch10-sites','batch10-roads-chromium',
    'batch11-survey','batch11-terrain-chromium',
    'batch12-history','batch12-images-chromium',
    'batch13-appearance','batch13-themes-chromium',
    'batch14-routing','batch14-controls-chromium',
    'batch15-placement','batch15-cards-chromium',
    'batch16-bounds','batch16-export-chromium',
    'rst14c-browser-chromium']);
  assert.throws(()=>splitPreviewSuites(['maps','maps']));
  assert.throws(()=>splitPreviewSuites(['unregistered']));
  for(const engine of ['firefox','webkit','msedge','any','*']){
    assert.throws(()=>splitPreviewSuites([engine]));
    assert.throws(()=>splitPreviewSuites(['startup-'+engine]));
  }
});

test('lightweight controls share the planner and long Crownreach replay has a dedicated worker',()=>{
  const workflow=read('.github/workflows/royal-restoration.yml');
  const route=workflow.slice(workflow.indexOf('\n  route:'),workflow.indexOf('\n  history:'));
  assert.match(route,/^    timeout-minutes: 5$/m);
  assert.equal(workflow.match(/^    timeout-minutes: 15$/gm)?.length,9);
  assert.equal(workflow.match(/^    runs-on: ubuntu-24\.04$/gm)?.length,9);
  assert(!route.includes('if:'));
  for(const name of ['locator','bounds']){
    const command='run: node --test tests/rdg11/'+name+'.test.mjs';
    assert.equal(workflow.split(command).length,2);
    assert(route.indexOf(command)>=0&&route.indexOf(command)<route.indexOf('id: route'));
  }
  const runner=read('tests/rco08/ci.sh');
  const command='node --expose-internals tests/rdg11/crown.cjs "$app" "$pin"';
  assert.deepEqual(directSuites.filter(s=>s.startsWith('rdg11-')),['rdg11-crown']);
  assert.equal(runner.split('tests/rdg11/').length,2);
  assert(runner.includes('  rdg11-crown)\n    '+command+'\n    exit 0 ;;'));
});

test('history is independently replayed once per toolchain and shared only with its consumers',()=>{
  const workflow=read('.github/workflows/royal-restoration.yml');
  const steps=workflow.slice(workflow.indexOf('    steps: &history_steps'),workflow.indexOf('\n  references:'));
  assert.match(steps,/npm run build:history\s+npm run verify:history\s+node .* publish history/);
  assert.match(workflow,/HISTORY_NODE: '22\.23\.5'/);
  assert.match(workflow,/HISTORY_NODE: '24\.24\.0'\s+outputs:[\s\S]*?steps: \*history_steps/);
  assert.equal(workflow.split('npm run build:history').length-1,1);
  assert.equal(workflow.split('npm run verify:history').length-1,1);
  assert(workflow.includes('diff -qr artifacts/preview "$src/artifacts/preview"'));
  assert(workflow.includes('needs: [route, preview, references]'));
  assert(workflow.includes('steps: *preview_steps'));
  assert(!workflow.includes('overwrite: true'));
  for (const name of ['history','preview','references']) for (const key of ['digest','artifact','attempt']) {
    assert(workflow.includes('needs.'+name+'.outputs.'+key));
  }
  const shell=read('tests/rco08/ci.sh');
  const live=shell.slice(0,shell.indexOf('  inventory|maps|input)'));
  assert(!live.includes('build:history'));
  assert(live.includes('product="artifacts/preview/$(node scripts/development/current-preview.cjs filename)"'));
  assert(live.includes('verifyPreviewIdentity(path.basename(process.argv[2]),fs.readFileSync(process.argv[2]),receipt,preview)'));
  assert(live.includes('node --expose-internals tests/rdg06b/scatter.cjs "$app" "$pin"'));
  assert(live.includes('node tests/rdg06b/browser.cjs "$app" "$pin" "${suite#scatter-}"'));
  assert(live.includes('node --expose-internals tests/rdg07/storage.cjs "$app" "$pin"'));
  assert(live.includes('node --expose-internals tests/rdg07/props.cjs "$app" "$pin"'));
  assert(live.includes('node --expose-internals tests/rdg07/browser.cjs "$app" "$pin" "${suite#props-}"'));
  assert(live.includes('node --test tests/rdg08/accounting.mjs'));
  assert(live.includes('node --expose-internals tests/rdg08/mixed.cjs "$app" "$pin"'));
  assert(live.includes('node --test tests/rw16/recipe.test.mjs'));
  assert(live.includes('node --expose-internals tests/rw16/studio.cjs "$app" "$pin" "${suite#rw16-studio-}"'));
  assert(live.includes('  rw17-capacity)\n'+
    '    node --test tests/rw17/guard.test.mjs\n'+
    '    node --expose-internals tests/rw17/name.cjs "$app" "$pin"\n'+
    '    node --expose-internals tests/rw17/capacity.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  rw17-save-chromium)\n'+
    '    node --expose-internals tests/rw17/browser.cjs "$app" "$pin" "${suite#rw17-save-}"\n'+
    '    node --expose-internals tests/rw17/studio.cjs "$app" "$pin" "${suite#rw17-save-}"\n    exit 0 ;;'));
  assert(live.includes('  rst14c-browser-chromium)\n'+
    '    engine=${suite#rst14c-browser-}\n'+
    '    node tests/rst14c/studio.cjs "$engine" "$app"\n'+
    '    node tests/rst14c/diagnostics.cjs "$app" "$engine"\n'+
    '    node tests/rsc01/browser.cjs "$engine" "$app" --current\n    exit 0 ;;'));
  assert(live.includes('  batch16-bounds)\n    node --expose-internals tests/batch16/world.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  batch16-export-chromium)\n    node --expose-internals tests/batch16/browser.cjs "$app" "$pin" "${suite#batch16-export-}"\n    exit 0 ;;'));
  assert(live.includes('  batch15-placement)\n    node --expose-internals tests/batch15/world.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  batch15-cards-chromium)\n    node --expose-internals tests/batch15/browser.cjs "$app" "$pin" "${suite#batch15-cards-}"\n    exit 0 ;;'));
  assert(live.includes('  batch14-routing)\n    node --expose-internals tests/batch14/world.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  batch14-controls-chromium)\n    node --expose-internals tests/batch14/browser.cjs "$app" "$pin" "${suite#batch14-controls-}"\n    exit 0 ;;'));
  assert(live.includes('  batch13-appearance)\n    node --expose-internals tests/batch13/world.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  batch13-themes-chromium)\n    node --expose-internals tests/batch13/browser.cjs "$app" "$pin" "${suite#batch13-themes-}"\n    exit 0 ;;'));
  assert(live.includes('  batch12-history)\n    node --expose-internals tests/batch12/world.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  batch12-images-chromium)\n    node --expose-internals tests/batch12/browser.cjs "$app" "$pin" "${suite#batch12-images-}"\n    exit 0 ;;'));
  assert(live.includes('  batch11-survey)\n    node --expose-internals tests/batch11/world.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  batch11-terrain-chromium)\n    node --expose-internals tests/batch11/browser.cjs "$app" "$pin" "${suite#batch11-terrain-}"\n    exit 0 ;;'));
  assert(live.includes('  batch10-sites)\n    node --expose-internals tests/batch10/world.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  batch10-roads-chromium)\n    node --expose-internals tests/batch10/browser.cjs "$app" "$pin" "${suite#batch10-roads-}"\n    exit 0 ;;'));
  assert(live.includes('  batch09-trees)\n    node --expose-internals tests/batch09/world.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  batch09-grove-chromium)\n    node --expose-internals tests/batch09/browser.cjs "$app" "$pin" "${suite#batch09-grove-}"\n    exit 0 ;;'));
  assert(live.includes('  batch08-census|batch08-markers|batch08-water)\n    node --expose-internals tests/batch08/world.cjs "$app" "$pin" "${suite#batch08-}"\n    exit 0 ;;'));
  assert(live.includes('  batch08-studio-chromium)\n    node --expose-internals tests/batch08/browser.cjs "$app" "$pin" "${suite#batch08-studio-}"\n    exit 0 ;;'));
  assert(live.includes('  batch07-small|batch07-1024|batch07-2048)\n    node --expose-internals tests/batch07/crown.cjs "$app" "$pin" "${suite#batch07-}"\n    exit 0 ;;'));
  assert(live.includes('  batch07-packs-chromium)\n    node --expose-internals tests/batch07/browser.cjs "$app" "$pin" "${suite#batch07-packs-}"\n    exit 0 ;;'));
  assert(live.includes('  batch06-transport)\n    node --expose-internals tests/batch06/transport.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  batch06-yards-chromium)\n    node --expose-internals tests/batch06/browser.cjs "$app" "$pin" "${suite#batch06-yards-}"\n    exit 0 ;;'));
  assert(live.includes('  batch05-towns)\n    node --expose-internals tests/batch05/ownership.cjs "$app" "$pin"\n    node --expose-internals tests/batch05/bounds.cjs "$app" "$pin" towns\n    exit 0 ;;'));
  assert(live.includes('  batch05-lake)\n    node --expose-internals tests/batch05/bounds.cjs "$app" "$pin" lake\n    exit 0 ;;'));
  assert(live.includes('  batch05-geometry-chromium)\n    node --expose-internals tests/batch05/browser.cjs "$app" "$pin" "${suite#batch05-geometry-}"\n    exit 0 ;;'));
  assert(live.includes('  batch04-water|batch04-sequence|batch04-plateaus)\n    node --expose-internals tests/batch04/world.cjs "$app" "$pin" "${suite#batch04-}"\n    exit 0 ;;'));
  assert(live.includes('  batch04-studio-chromium)\n    node --expose-internals tests/batch04/browser.cjs "$app" "$pin" "${suite#batch04-studio-}"\n    exit 0 ;;'));
  assert(live.includes('  batch03-history)\n'+
    '    node --expose-internals tests/batch03/history.cjs "$app" "$pin"\n'+
    '    node --expose-internals tests/batch03/groves.cjs "$app" "$pin"\n    exit 0 ;;'));
  assert(live.includes('  batch03-groves-chromium)\n'+
    '    node --expose-internals tests/batch03/browser.cjs "$app" "$pin" "${suite#batch03-groves-}"\n'+
    '    node --expose-internals tests/batch03/birch.cjs "$app" "$pin" "${suite#batch03-groves-}"\n    exit 0 ;;'));
  for(const script of ['depth','browser']){
    assert(live.includes('node --expose-internals tests/rdg08/'+script+'.cjs "$app" "$pin" "${suite#history-}"'));
  }
  for(const script of ['brush','brush-browser']){
    assert(live.includes('node --expose-internals tests/rdg10/'+script+'.cjs "$app" "$pin" "${suite#rdg10-brush-}"'));
  }
  for(const script of ['capacity','survey','crown']){
    assert(live.includes('node --expose-internals tests/rdg10/'+script+'.cjs "$app" "$pin"'));
  }
  for (const script of ['rco08/browser.py','rco08/browser-artistic.py','rco07/browser.py','rco07/redraw.py']) {
    assert(live.split('\n').some(line=>line.includes(script+' ') && line.endsWith(' --behavior')),script);
  }
  assert(shell.includes('restore history'));
  assert(shell.includes('restore preview'));
});


test('startup needs a fresh Chromium worker run and a second denied run with separate receipts',()=>{
  const shell=read('tests/rco08/ci.sh');
  const block=shell.slice(shell.indexOf('  startup-chromium)'),shell.indexOf('  rivers-chromium)'));
  assert.deepEqual(block.trim().split('\n').map(s=>s.trim()),[
    'startup-chromium)',
    'python3 -Bu tests/rw04/startup.py chromium "$app" "$out/$suite-worker.json"',
    'python3 -Bu tests/rw04/startup.py chromium "$app" "$out/$suite-idle.json" --blocked',
    'python3 -B tests/rw04/evidence.py "$app" "$pin" "$out/$suite-worker.json" "$out/$suite-idle.json"',
    'exit 0 ;;'
  ]);
  const workflow=read('.github/workflows/royal-restoration.yml');
  assert(workflow.includes('python3 -B tests/rw04/test_evidence.py'));
  assert(!/firefox|webkit|msedge/i.test(shell+workflow));
});
