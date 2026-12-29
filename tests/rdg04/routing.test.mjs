// node --test tests/rdg04/routing.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {derivePushRoute,BATCH_MARKERS} from '../../scripts/development/native-push-routing.mjs';
import {directSuites,previewRoute,writePreviewRoute} from '../../scripts/development/preview-push-routing.mjs';
import {workflowFindings} from '../../scripts/development/native-security-sentinel.mjs';
import locator from '../../scripts/development/current-preview.cjs';

const fixture='tests/fixture.test.js';
const read=path=>path===fixture?"test('fixture',()=>{});":readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const camera='src/consolidation/camera/travel/restore.js';
const cliff='src/consolidation/camera/terrain/cliff-stamps.js';
const decor='src/consolidation/decorations/editor/library.js';
const {referencePath:pin,nativePath}=locator.locatePreview();
const native=(paths,extra={})=>derivePushRoute({
 source:'a'.repeat(40),before:'b'.repeat(40),runId:'42',attempt:'1',message:'ordinary repair',
 paths,read,readBefore:read,...extra,
 catalog:{version:1,baseline:[fixture],suites:[{file:fixture,fast:['fixture'],deferred:[]}]}
});
function full(paths,extra){
 const plan=native(paths,extra);
 assert.equal(plan.mode,'complete',paths.join(' '));
 assert.deepEqual(previewRoute(plan),{tier:'full',direct:directSuites});
}
function integration(paths,extra){
 const plan=native(paths,extra);
 assert.equal(plan.mode,'fast',plan.reason);
 assert.equal(plan.qualification,false);
 assert.equal(plan.browser,false); // both mounted engines run in the direct workflow
 assert.deepEqual(plan.selections.map(s=>s.file),[fixture]);
 const result=previewRoute(plan);
 assert.equal(result.tier,'integration');
 const chosen=result.direct;
 for(const suite of ['isolation','inventory','input','firefox','chromium','interaction','redraw']){
  assert(chosen.includes(suite),suite);
 }
 assert(chosen.length<directSuites.length);
 return chosen;
}

test('ordinary documents and isolated assessment controls keep fast evidence only',()=>{
 for(const paths of [['README.md','docs/guide.md'],['tests/rw15/README.md'],
                     ['tests/rdg03/assess.py','tests/rdg03/test_assess.py','tests/rdg03/README.md']]){
  const plan=native(paths);
  assert.equal(plan.qualification,false);
  assert.deepEqual(previewRoute(plan),{tier:'fast',direct:[]});
 }
 full(['tests/rdg03/test_assess.py','scripts/development/native-fast.mjs']);
 full(['tests/rdg03/new.py']);
});

test('reviewed owners get paired feature checks and preserve multi-feature work',()=>{
 for(const [file,feature] of [
  [camera,'zoom'],[cliff,'valleys'],[decor,'decor'],
  ['src/consolidation/editor/startup/screen.js','startup'],
  ['src/consolidation/editor/render/feedback.js','rivers'],
  ['src/consolidation/editor/layers/labels.js','layers'],
  ['src/consolidation/camera/labels/contours.js','contours']
 ]){
  const chosen=integration([file]);
  for(const engine of ['firefox','chromium'])assert(chosen.includes(feature+'-'+engine));
 }
 const left=integration([camera]),right=integration([decor]);
 const union=directSuites.filter(s=>left.includes(s)||right.includes(s));
 assert.deepEqual(integration([decor,camera,decor,'docs/notes.md']),union);
 assert(!left.includes('decor-firefox'));
 assert(!right.includes('zoom-chromium'));
 assert(integration([camera,'tests/rw03/rivers.py']).includes('rivers-chromium'));
});

test('a camera repair can carry its tests, documentation and exact reference updates',()=>{
 const paths=[camera,cliff,'tests/rco06/live-render.js','tests/rco08/browser.md',
  'tests/rco08/browser.py','tests/rw12/shadows.cjs','tests/rw15/README.md',pin];
 const previous=JSON.parse(read(pin));
 for(const name of ['sha256','cliffStamps','travelRestore'])previous[name]='0'.repeat(64);
 previous.bytes--;
 const readBefore=p=>p===pin?JSON.stringify(previous):read(p);
 assert.equal(integration(paths,{readBefore}).length,23);
 for(const marker of BATCH_MARKERS)full(paths,{readBefore,message:'repair '+marker});
});

test('unowned pin changes, hidden inventory edits and incomplete inputs cannot downgrade the release gate',()=>{
 full([pin]);
 full([pin,'tests/rw15/README.md']);
 full(['tests/rco08/browser.py']);
 for(const patch of [{bytes:0},{sha256:'bad'},{changed:[]},{milestone:locator.locatePreview().milestone==='QA-01'?'QA-02':'QA-01'},
                     {travelRestore:'0'.repeat(64)},{forestTrees:'0'.repeat(64)}]){
  full([camera,pin],{read:p=>p===pin?JSON.stringify({...JSON.parse(read(p)),...patch}):read(p)});
 }
 full([camera,pin],{read:p=>p===pin?'{':read(p)});
 full([camera],{readBefore:p=>p===locator.locatorPath?'{}':read(p)});
 full([camera],{read:p=>p===locator.locatorPath?'{}':read(p)});
 full([camera],{readBefore:null});
 full([camera],{readBefore:()=>{throw Error('addition');}});
 full([camera],{read:p=>p===camera?'':read(p)});
 full([camera],{rangeComplete:false});
 full([camera],{before:'0'.repeat(40)});
});

test('unknown, sensitive, mixed and workflow changes always require complete coverage',()=>{
 for(const path of [
  'src/native/world-geometry.js','src/native/world-history-bytes.js','src/native/world-transaction-delta.js',
  'src/native/world-transformation.js','src/native/world-archive.js','src/native/engine/world-land.js',
  'src/consolidation/landscape/editor/reopen.js','src/consolidation/editor/picking/yard.js',
  'src/consolidation/landscape/forest/trees.js','src/consolidation/landscape/forest/scatter.js',
  'tests/rdg06b/scatter.cjs','tests/rdg06b/browser.cjs','tests/rdg06/reference.json',
  'tests/rdg07/storage.cjs','tests/rdg07/props.cjs','tests/rdg07/browser.cjs','tests/rdg06b/reference.json',
  'tests/rdg08/accounting.mjs','tests/rdg08/depth.cjs','tests/rdg08/mixed.cjs','tests/rdg08/browser.cjs',
  'tests/rdg10/brush.cjs','tests/rdg10/brush-browser.cjs','tests/rdg10/capacity.cjs','tests/rdg10/survey.cjs',
  'tests/rdg10/crown.cjs','tests/rdg10/dense.mappo.json','tests/rdg08/reference.json',
  'tests/rst14c/studio.cjs','tests/rst14c/diagnostics.cjs','tests/rst14c/browser.cjs',
  'src/consolidation/editor/diagnostics/recorder.js','src/consolidation/editor/diagnostics/panel.js',
  'src/consolidation/editor/diagnostics/feedback.js',
  'tests/batch16/world.cjs','tests/batch16/browser.cjs','tests/batch15/reference.json',
  'tests/batch15/world.cjs','tests/batch15/browser.cjs','tests/batch14/reference.json',
  'tests/batch14/world.cjs','tests/batch14/browser.cjs','tests/batch13/reference.json',
  'tests/batch13/world.cjs','tests/batch13/browser.cjs','tests/batch12/reference.json',
  'tests/batch12/world.cjs','tests/batch12/browser.cjs','tests/batch11/reference.json',
  'tests/batch11/world.cjs','tests/batch11/browser.cjs','tests/batch10/reference.json',
  'tests/batch10/world.cjs','tests/batch10/browser.cjs','tests/batch09/reference.json',
  'tests/batch09/world.cjs','tests/batch09/browser.cjs','tests/batch08/reference.json',
  'tests/batch08/world.cjs','tests/batch08/browser.cjs','tests/batch07/reference.json',
  'tests/batch07/crown.cjs','tests/batch07/browser.cjs','tests/batch06/reference.json',
  'tests/batch06/transport.cjs','tests/batch06/browser.cjs','tests/batch05/reference.json',
  'tests/batch05/bounds.cjs','tests/batch05/browser.cjs','tests/batch05/ownership.cjs','tests/batch04/reference.json',
  'tests/batch04/world.cjs','tests/batch04/browser.cjs','tests/batch04/plateaus.json','tests/batch03/reference.json',
  'tests/batch03/history.cjs','tests/batch03/groves.cjs','tests/batch03/browser.cjs','tests/batch03/birch.cjs',
  'tests/rw17/studio.cjs','tests/rw17/guard.test.mjs','tests/rw17/native.json','tests/rw15/Wildmere-RW-14.mappo.json',
  'tests/rw16/reference.json','tests/rw16/native.json','tests/rw17/name.cjs','tests/rw17/capacity.cjs','tests/rw17/browser.cjs',
  'src/native/engine/world-structure.js','src/native/engine/world-archive.js','src/native/public-api.js',
  'src/native/preview-editor-commands.js','src/consolidation/landscape/forest/admission.js',
  'tests/rdg11/reference.json','tests/rw16/studio.cjs','src/native/mountains.js','src/native/settlement-plan.js',
  'src/consolidation/landscape/studio/dialog.js','src/consolidation/elevation/editor/mount.js',
  'tests/rdg11/crown.cjs','tests/rdg11/locator.test.mjs','tests/rdg11/bounds.test.mjs',
  'tests/rdg10/reference.json',nativePath,locator.locatorPath,'tests/current_preview.py','scripts/development/current-preview.cjs',
  'tests/rdg07/reference.json','src/native/engine/world-history-bytes.js','src/native/engine/preview-host.js',
  'src/consolidation/landscape/placement/identity.js','src/consolidation/landscape/placement/survey-cache.js',
  'src/consolidation/decorations/editing/commit.js','src/consolidation/camera/navigation/drag.js',
  'src/consolidation/camera/travel/unknown.js','scripts/development/consolidation/build.mjs',
  'tests/rco08/ci.sh','tests/rw14/reference.json','tests/rdg04/routing.test.mjs',
  'docs/api/contract.md','docs/development/checkpoints/royal-consolidation-08-v1.json',
  '.github/workflows/royal-restoration.yml','package.json','AGENTS.md'
 ]){
  full([path]);
  full([camera,path]);
 }
 full([camera,'src/native/preview-handles.js']);
 assert.deepEqual(previewRoute({mode:'fast',paths:['src/native/preview-handles.js']}),{tier:'full',direct:directSuites});
});

test('invalid planner output cannot yield an empty or one-engine integration matrix',()=>{
 const plan=native([camera]);
 const history=directSuites.filter(s=>s.startsWith('history-'));
 const save=directSuites.filter(s=>s.startsWith('rw17-'));
 const release=directSuites.filter(s=>s.startsWith('rst14c-browser-'));
 const extents=directSuites.filter(s=>s.startsWith('batch16-'));
 const placements=directSuites.filter(s=>s.startsWith('batch15-'));
 const commands=directSuites.filter(s=>s.startsWith('batch14-'));
 const looks=directSuites.filter(s=>s.startsWith('batch13-'));
 const images=directSuites.filter(s=>s.startsWith('batch12-'));
 const terrain=directSuites.filter(s=>s.startsWith('batch11-'));
 const roads=directSuites.filter(s=>s.startsWith('batch10-'));
 const planting=directSuites.filter(s=>s.startsWith('batch09-'));
 const summaries=directSuites.filter(s=>s.startsWith('batch08-'));
 const undo=directSuites.filter(s=>s.startsWith('batch07-'));
 const parcels=directSuites.filter(s=>s.startsWith('batch06-'));
 const boundaries=directSuites.filter(s=>s.startsWith('batch05-'));
 const handoff=directSuites.filter(s=>s.startsWith('batch04-'));
 const groves=directSuites.filter(s=>s.startsWith('batch03-'));
 const capacity=directSuites.filter(s=>s.startsWith('rdg10-')||s==='rdg11-crown');
 for(const preview of [undefined,[],['chromium'],[...plan.preview,'forged'],
     [...plan.preview,'input'],plan.preview.filter(s=>s!=='zoom-firefox'),
     ...history.map(omitted=>[...plan.preview,...history.filter(s=>s!==omitted)]),
     ...save.map(omitted=>[...plan.preview,...save.filter(s=>s!==omitted)]),
     ...release.map(omitted=>[...plan.preview,...release.filter(s=>s!==omitted)]),
     ...extents.map(omitted=>[...plan.preview,...extents.filter(s=>s!==omitted)]),
     ...placements.map(omitted=>[...plan.preview,...placements.filter(s=>s!==omitted)]),
     ...commands.map(omitted=>[...plan.preview,...commands.filter(s=>s!==omitted)]),
     ...looks.map(omitted=>[...plan.preview,...looks.filter(s=>s!==omitted)]),
     ...images.map(omitted=>[...plan.preview,...images.filter(s=>s!==omitted)]),
     ...terrain.map(omitted=>[...plan.preview,...terrain.filter(s=>s!==omitted)]),
     ...roads.map(omitted=>[...plan.preview,...roads.filter(s=>s!==omitted)]),
     ...planting.map(omitted=>[...plan.preview,...planting.filter(s=>s!==omitted)]),
     ...summaries.map(omitted=>[...plan.preview,...summaries.filter(s=>s!==omitted)]),
     ...undo.map(omitted=>[...plan.preview,...undo.filter(s=>s!==omitted)]),
     ...parcels.map(omitted=>[...plan.preview,...parcels.filter(s=>s!==omitted)]),
     ...boundaries.map(omitted=>[...plan.preview,...boundaries.filter(s=>s!==omitted)]),
     ...handoff.map(omitted=>[...plan.preview,...handoff.filter(s=>s!==omitted)]),
     ...groves.map(omitted=>[...plan.preview,...groves.filter(s=>s!==omitted)]),
     ...capacity.map(omitted=>[...plan.preview,...capacity.filter(s=>s!==omitted)]),
     ...['scatter','props'].flatMap(name=>[
       [...plan.preview,name],[...plan.preview,name,name+'-firefox'],[...plan.preview,name,name+'-chromium'],
       [...plan.preview,name+'-firefox',name+'-chromium']
     ])]){
  assert.throws(()=>previewRoute({...plan,preview}));
 }
 assert.throws(()=>previewRoute({...plan,mode:'unknown'}));
 const dir=mkdtempSync(join(tmpdir(),'rdg04-'));
 try{
  const output=join(dir,'output');
  const log=[];
  writePreviewRoute(plan,{GITHUB_OUTPUT:output},line=>log.push(line));
  assert.equal(log.length,1);
  assert.equal(JSON.parse(log[0].slice('PREVIEW_PUSH_ROUTE '.length)).source,plan.source);
  const lines=readFileSync(output,'utf8').trim().split('\n');
  const readers=['inventory','maps','input'];
  assert.deepEqual(lines,['tier=integration','direct='+JSON.stringify(plan.preview),
   'desktop=true','live='+JSON.stringify(plan.preview.filter(s=>!readers.includes(s))),
   'comparisons='+JSON.stringify(plan.preview.filter(s=>readers.includes(s)))]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('the required planner owns both matrices and retains all historical and direct jobs',()=>{
 const workflow=read('.github/workflows/royal-restoration.yml');
 assert.deepEqual(workflowFindings(workflow),[]);
 assert(!workflow.includes('continue-on-error'));
 assert(!workflow.includes('    paths:'));
 assert.equal(workflow.match(/^    needs: route$/gm).length,3);
 for(const needs of ['[route, history]','[route, preview]','[route, preview, references]']){
  assert(workflow.includes('    needs: '+needs));
 }
 assert(workflow.includes('fetch-depth: 0'));
 assert(workflow.includes('run: node scripts/development/native-push-routing.mjs preview'));
 assert(workflow.includes("if: needs.route.outputs.tier == 'full'"));
 assert(workflow.includes("if: needs.route.outputs.tier != 'fast'"));
 for(const group of ['live','comparisons']){
  assert(workflow.includes('suite: ${{ fromJSON(needs.route.outputs.'+group+') }}'));
 }
 assert(workflow.includes('suite: [integrity, decor, history, maps, velocity, world, browsers]'));
 const runner=read('tests/rco08/ci.sh');
 const expected='isolation inventory builds maps input firefox chromium artistic interaction redraw '+
  'zoom-firefox zoom-chromium rivers-firefox rivers-chromium startup-firefox startup-chromium '+
  'layers-firefox layers-chromium contours-firefox contours-chromium valleys-firefox valleys-chromium decor-firefox decor-chromium '+
  'undo-accounting undo-depth undo-firefox undo-chromium scatter scatter-firefox scatter-chromium '+
  'props props-firefox props-chromium history-dense history-legacy history-mixed history-firefox history-chromium '+
  'rdg10-brush-wild rdg10-brush-harvest rdg10-brush-firefox rdg10-brush-chromium rdg10-capacity rdg10-scenery rdg10-crown '+
  'rdg11-crown rw16-studio-firefox rw16-studio-chromium rw17-capacity rw17-save-firefox rw17-save-chromium '+
  'batch03-history batch03-groves-firefox batch03-groves-chromium '+
  'batch04-water batch04-sequence batch04-plateaus batch04-studio-firefox batch04-studio-chromium '+
  'batch05-towns batch05-lake batch05-geometry-firefox batch05-geometry-chromium '+
  'batch06-transport batch06-yards-firefox batch06-yards-chromium '+
  'batch07-small batch07-1024 batch07-2048 batch07-packs-firefox batch07-packs-chromium '+
  'batch08-census batch08-markers batch08-water batch08-studio-firefox batch08-studio-chromium '+
  'batch09-trees batch09-grove-firefox batch09-grove-chromium '+
  'batch10-sites batch10-roads-firefox batch10-roads-chromium '+
  'batch11-survey batch11-terrain-firefox batch11-terrain-chromium '+
  'batch12-history batch12-images-firefox batch12-images-chromium '+
  'batch13-appearance batch13-themes-firefox batch13-themes-chromium '+
  'batch14-routing batch14-controls-firefox batch14-controls-chromium '+
  'batch15-placement batch15-cards-firefox batch15-cards-chromium '+
  'batch16-bounds batch16-export-firefox batch16-export-chromium '+
  'rst14c-browser-firefox rst14c-browser-chromium';
 assert.deepEqual(directSuites,expected.split(' '));
 for(const suite of directSuites)assert(runner.includes(suite));
 assert(workflow.includes('undo-firefox|undo-chromium|scatter-firefox|scatter-chromium|props-firefox|props-chromium|history-firefox|history-chromium|rdg10-brush-firefox|rdg10-brush-chromium|rw16-studio-firefox|rw16-studio-chromium|rw17-save-firefox|rw17-save-chromium|batch03-groves-firefox|batch03-groves-chromium|batch04-studio-firefox|batch04-studio-chromium|batch05-geometry-firefox|batch05-geometry-chromium|batch06-yards-firefox|batch06-yards-chromium|batch07-packs-firefox|batch07-packs-chromium|batch08-studio-firefox|batch08-studio-chromium|batch09-grove-firefox|batch09-grove-chromium|batch10-roads-firefox|batch10-roads-chromium|batch11-terrain-firefox|batch11-terrain-chromium|batch12-images-firefox|batch12-images-chromium|batch13-themes-firefox|batch13-themes-chromium|batch14-controls-firefox|batch14-controls-chromium|batch15-cards-firefox|batch15-cards-chromium|batch16-export-firefox|batch16-export-chromium|rst14c-browser-firefox|rst14c-browser-chromium)'));
 assert(workflow.includes('node "$deps/node_modules/playwright/cli.js" install --with-deps "${SUITE##*-}"'));
});
