import {SUPPORTED_BROWSERS, requireSupportedBrowser, chromiumExecutable, browserArgument} from '../scripts/development/native-browser-policy.mjs';
import {NATIVE_BROWSER} from '../scripts/development/native-browser-runtime.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nativePreviewTier,nativePreviewMode,nativePreviewRoute,verifyScoutWitnesses,SCOUT_WITNESSES} from '../scripts/development/native-browser-tiers.mjs';
import {rotationWorlds,rotationCases,verifyRotationWitnesses} from '../scripts/development/native-browser-rotation.mjs';
test('Swift Preview defaults to Scout; explicit tiers are distinct and invalid markers fail closed',()=>{
 assert.equal(nativePreviewTier('[native-foundation]'),'scout');
 for(const t of ['forge','scout','vanguard','grand'])assert.equal(nativePreviewTier('[native-preview-'+t+']'),t);
 assert.equal(nativePreviewMode('forge'),'build-only');
 assert.equal(nativePreviewMode('scout'),'scout');
 assert.equal(nativePreviewMode('vanguard'),'full-browser');
 assert.equal(nativePreviewMode('grand'),'full-browser');
 for(const msg of ['[native-preview-other]','[native-preview-forge] [native-preview-scout]','[native-preview-grand] [native-preview-grand]'])assert.throws(()=>nativePreviewTier(msg),/Invalid or ambiguous/);
 assert.throws(()=>nativePreviewMode('other'));
});
test('Scout evidence requires one Chromium result and every explicit witness',()=>{
 assert.deepEqual(SUPPORTED_BROWSERS,['chromium']);assert(Object.isFrozen(SUPPORTED_BROWSERS));
 assert.equal(requireSupportedBrowser('chromium'),'chromium');
 assert.equal(browserArgument([]),'chromium');
 assert.equal(browserArgument(['chromium']),'chromium');
 for(const values of [['chromium','firefox'],['firefox','chromium'],['chromium','chromium'],['*'],['all'],[''],[undefined],null]){
  assert.throws(()=>browserArgument(values));
 }
 for(const value of [undefined,null,'','*','all','both','firefox','webkit','chromium,firefox','constructor']){
  assert.throws(()=>requireSupportedBrowser(value));
 }
 for(const path of ['chrome','headless_shell','C:\\apps\\chrome.exe','/bin/chromium-browser','/opt/Chromium']){
  assert.equal(chromiumExecutable(path),path);
 }
 for(const path of ['firefox','/usr/bin/firefox','C:\\apps\\Firefox.exe','webkit','*','browser','']){
  assert.throws(()=>chromiumExecutable(path));
 }
 const rows=['chromium'].map(engine=>({engine,...Object.fromEntries(SCOUT_WITNESSES.map(k=>[k,true]))}));
 assert(verifyScoutWitnesses(rows));
 for(const mutate of [r=>r.pop(),r=>r[0].engine='firefox',r=>delete r[0].archive,r=>r.push(r[0]),r=>r[0].review=false,r=>r[0].extra=true,r=>r[0].skip=true,r=>r[0].todo=true]){
  const bad=structuredClone(rows);mutate(bad);assert.throws(()=>verifyScoutWitnesses(bad));
 }
});
test('Preview trigger distinguishes runtime and browser inputs from generic Node tests',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/native-preview.yml',import.meta.url),'utf8');
 assert(!workflow.includes("'tests/native-*.test.js'"));
 for(const path of ['src/native/**','scripts/development/native-browser-helpers.mjs','scripts/development/native-browser-scout.mjs','scripts/development/native-browser-tiers.mjs','docs/api/**/manifest.json'])assert(workflow.includes(path));
 assert(workflow.includes('node scripts/development/native-browser-qa.mjs'));
 assert(workflow.includes('node scripts/development/native-browser-scout.mjs'));
 assert(workflow.includes("needs.route.outputs.mode != 'build-only'"));
});


test('Vanguard rotation is explicit and never silently substitutes for full browser coverage',()=>{
 assert.deepEqual(nativePreviewRoute('[native-preview-vanguard] [native-browser-rotation]'),{tier:'vanguard',category:'rotation',mode:'vanguard-rotation'});
 assert.equal(nativePreviewRoute('[native-preview-vanguard]').mode,'full-browser');
 assert.equal(nativePreviewRoute('[native-preview-grand]').mode,'full-browser');
 for(const message of ['[native-browser-rotation]','[native-preview-grand] [native-browser-rotation]','[native-preview-vanguard] [native-browser-unknown]','[native-preview-vanguard] [native-browser-rotation] [native-browser-rotation]'])
  assert.throws(()=>nativePreviewRoute(message),/category/);
 assert.throws(()=>rotationWorlds('scout'));
 assert.deepEqual(rotationWorlds('grand'),[['small',42],['medium',2026],['large',42]]);
 assert.deepEqual(rotationWorlds('vanguard'),[['small',42]]);
 for(const scope of ['grand','vanguard']){
  const trials=rotationWorlds(scope).flatMap(([preset,seed])=>['parcels','first-building','last-building','building-provider','roads','junctions'].flatMap(group=>[15,90,-135,180].map(angleDegrees=>({preset,seed,group,angleDegrees,accepted:true,strategy:'direct',effects:[]}))));
  const results=['chromium'].map(browser=>({browser,trials:structuredClone(trials)}));
  assert.equal(verifyRotationWitnesses(results,scope),scope==='grand'?72:24);
  for(const mutate of [r=>r[0].trials.pop(),r=>r[0].trials[0].angleDegrees=10,r=>r[0].trials[0].accepted=false,r=>r[0].browser='firefox',r=>r.push(r[0]),r=>r.pop(),r=>r[0].trials[0].todo=true]){
   const bad=structuredClone(results);mutate(bad);assert.throws(()=>verifyRotationWitnesses(bad,scope));
  }
 }
 const full=readFileSync(new URL('../scripts/development/native-browser-qa.mjs',import.meta.url),'utf8');
 assert(full.includes("qualifyRotationApi(page,engine.name(),'grand')"));
 const workflow=readFileSync(new URL('../.github/workflows/native-preview.yml',import.meta.url),'utf8');
 assert(workflow.includes('native-browser-rotation.mjs'));
 assert(workflow.includes("needs.route.outputs.mode == 'vanguard-rotation'"));
});


test('Scout rotation is exactly the previously mandatory accepted building witness, not a tournament',()=>{
 const cases=rotationCases('scout');
 assert.deepEqual(cases,[{preset:'small',seed:42,group:'first-building',angleDegrees:90}]);
 assert.equal(rotationCases('vanguard').length,24);assert.equal(rotationCases('grand').length,72);
 const results=['chromium'].map(browser=>({browser,trials:cases.map(c=>({...c,accepted:true,strategy:'direct',
  effects:[{kind:'building',action:'rotate'}],reviewWork:1,applyWork:1,elapsedMs:1}))}));
 assert.equal(verifyRotationWitnesses(results,'scout'),1);
 for(const row of results)row.trials[0].accepted=false;
 assert.throws(()=>verifyRotationWitnesses(results,'scout'),/must succeed/);
 assert(SCOUT_WITNESSES.includes('rotation'));
 const script=readFileSync(new URL('../scripts/development/native-browser-scout.mjs',import.meta.url),'utf8');
 assert(script.includes("verifyRotationWitnesses(representative,'scout')"));
});


test('Royal Guard test-only Playwright graph is locked, scriptless and separated from runtime',()=>{
 const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
 const pkg=read('scripts/development/native-browser-deps/package.json'),lock=read('scripts/development/native-browser-deps/package-lock.json'),root=read('package.json');
 assert.deepEqual(pkg.devDependencies,{playwright:'1.56.1'});
 assert.equal(pkg.private,true);assert.equal(pkg.dependencies,undefined);
 assert.deepEqual(root.dependencies??{},{});assert.equal(root.devDependencies?.playwright,undefined);
 assert.equal(lock.lockfileVersion,3);assert.deepEqual(lock.packages[''].devDependencies,pkg.devDependencies);
 assert.deepEqual(Object.keys(lock.packages).sort(),['','node_modules/fsevents','node_modules/playwright','node_modules/playwright-core']);
 const hashes={"playwright":"sha512-aFi5B0WovBHTEvpM3DzXTUaeN6eN0qWnTkKx4NQaH4Wvcmc153PdaY2UBdSYKaGYw+UyWXSVyxDUg5DoPEttjw==","playwright-core":"sha512-hutraynyn31F+Bifme+Ps9Vq59hKuUCz7H1kDOcBs+2oGguKkWTU50bBWrtz34OUWmIwpBTWDxaRPXrIXkgvmQ==","fsevents":"sha512-xiqMQR4xAeHTuB9uWm+fFRcIOgKBMiOBP+eXiyT7jsgVCq1bkVygt00oASowB7EdtpOHaaPgKt812P9ab+DDKA=="};
 for(const [name,integrity] of Object.entries(hashes)){
  const row=lock.packages['node_modules/'+name],version=name==='fsevents'?'2.3.2':'1.56.1';
  assert.equal(row.version,version);assert.equal(row.integrity,integrity);assert.equal(row.dev,true);
  assert.equal(row.resolved,'https://registry.npmjs.org/'+name+'/-/'+name+'-'+version+'.tgz');
 }
 assert.deepEqual(lock.packages['node_modules/playwright'].dependencies,{'playwright-core':'1.56.1'});
 assert.deepEqual(lock.packages['node_modules/playwright'].optionalDependencies,{fsevents:'2.3.2'});
 assert.equal(lock.packages['node_modules/fsevents'].optional,true);
 assert.deepEqual(lock.packages['node_modules/fsevents'].os,['darwin']);
 for(const name of ['native-preview.yml','native-successor.yml']){
  const workflow=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  assert(workflow.includes('npm ci --prefix scripts/development/native-browser-deps --include=dev --omit=optional --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org/'));
  assert(workflow.includes('ln -s native-browser-deps/node_modules scripts/development/node_modules'));
  assert(workflow.includes('git -c safe.directory="$GITHUB_WORKSPACE" diff --exit-code HEAD -- scripts/development/native-browser-deps/package.json scripts/development/native-browser-deps/package-lock.json'));
  assert(!workflow.includes('git diff --exit-code -- scripts/development/native-browser-deps/package.json'));
  assert(!workflow.includes('npm install --no-save --no-package-lock playwright'));
 }
 const workflow=readFileSync(new URL('../.github/workflows/native-preview.yml',import.meta.url),'utf8');
 for(const path of ['scripts/development/native-browser-deps/package.json','scripts/development/native-browser-deps/package-lock.json'])assert(workflow.includes(path));
});

test('Push routing reads complete Git rename and deletion ranges and rejects malformed paths',async()=>{
 const {parseChangedPaths}=await import('../scripts/development/native-push-routing.mjs');assert.deepEqual(parseChangedPaths('M\0src/native/world-geometry.js\0R100\0old.js\0new.js\0D\0gone.js\0'),['gone.js','new.js','old.js','src/native/world-geometry.js']);for(const bad of ['M\0../secret\0','M\0/absolute\0','Q\0x\0','R100\0old\0','M\0x'])assert.throws(()=>parseChangedPaths(bad));
});

test('Ordinary push routing selects reviewed relevant cohorts and reserves browsers for runtime changes',async()=>{
 const {derivePushRoute}=await import('../scripts/development/native-push-routing.mjs'),{readFileSync}=await import('node:fs'),{fileURLToPath}=await import('node:url'),root=fileURLToPath(new URL('../',import.meta.url)),catalog=JSON.parse(readFileSync(root+'scripts/development/native-fast-catalog.json')),base={source:'a'.repeat(40),before:'b'.repeat(40),runId:'42',attempt:'1',message:'ordinary repair',catalog,read:p=>readFileSync(root+p,'utf8')},docs=derivePushRoute({...base,paths:['docs/plans/note.md']}),ui=derivePushRoute({...base,paths:['src/native/preview-handles.js']}),help=derivePushRoute({...base,paths:['src/native/studio-help.js']});assert.equal(docs.mode,'fast');assert.equal(docs.browser,false);assert.equal(docs.selections.length,catalog.baseline.length);assert.equal(ui.mode,'fast');assert.equal(ui.browser,true);assert(ui.selections.some(s=>s.file==='tests/native-preview-handles.test.js'));assert.equal(help.mode,'fast');assert(help.selections.some(s=>s.file==='tests/native-workbench.test.js'));assert(help.selections.every(s=>!s.titles.some(t=>t.startsWith('Inactive native F '))));assert.equal(help.qualification,false);assert.equal(help.currentProfiles,false);
 const water=derivePushRoute({...base,paths:['src/native/preview-water.js']});assert.equal(water.mode,'fast');assert.equal(water.browser,true);assert.equal(water.qualification,false);assert(water.selections.find(s=>s.file==='tests/native-workbench.test.js').titles.filter(t=>t.startsWith('RCV-04 ')).length===3);
 const {execFileSync}=await import('node:child_process');
 // Read each immutable Git blob once even when several route checks trace
 // the same dependency graph.
 const snapshot=commit=>{
  const files=new Map();
  return path=>{
   if(!files.has(path))files.set(path,execFileSync('git',['show',commit+':'+path],{encoding:'utf8'}));
   return files.get(path);
  };
 };
 const prior=snapshot('7a1e11a1baef67f903a5b2972a0daed9e652596a');
 const readStamp=snapshot('79620c49213858a3987ed9b2617910423ebb6e27');
 const stampBase={...base,catalog:JSON.parse(readStamp('scripts/development/native-fast-catalog.json')),read:readStamp};
 const paths=['src/native/preview-assets.js','scripts/development/native-fast-catalog.json','scripts/development/native-push-routing.mjs','scripts/development/royal-assets-browser.mjs','tests/native-current-engine.test.js','tests/native-browser-tiers.test.js','docs/api/0.51.0/quickstart.md'],stamp=derivePushRoute({...stampBase,paths,readBefore:prior});assert.equal(stamp.mode,'fast');assert.equal(stamp.qualification,false);assert.equal(stamp.browser,true);for(const file of ['tests/native-assets.test.js','tests/native-current-engine.test.js'])assert(stamp.selections.some(r=>r.file===file));for(const extra of ['src/native/engine/world-land.js','src/native/public-api.js','.github/workflows/native-fast.yml','docs/api/0.51.0/manifest.json','scripts/development/native-node-weights-20261207.json'])assert.equal(derivePushRoute({...stampBase,paths:[...paths,extra],readBefore:prior}).mode,'complete');assert.equal(derivePushRoute({...stampBase,paths,readBefore:prior,message:'[native-batch]'}).mode,'complete');assert.equal(derivePushRoute({...stampBase,paths,readBefore:p=>p==='scripts/development/native-push-routing.mjs'?stampBase.read(p):prior(p)}).mode,'complete');const missing=structuredClone(stampBase.catalog);missing.suites[0].fast.pop();assert.equal(derivePushRoute({...stampBase,paths,catalog:missing,readBefore:prior}).mode,'complete');

});

test('Completed batches activation release and unclassified pushes retain complete qualification',async()=>{
 const {derivePushRoute,BATCH_MARKERS}=await import('../scripts/development/native-push-routing.mjs'),{readFileSync}=await import('node:fs'),{fileURLToPath}=await import('node:url'),root=fileURLToPath(new URL('../',import.meta.url)),catalog=JSON.parse(readFileSync(root+'scripts/development/native-fast-catalog.json')),base={source:'a'.repeat(40),before:'b'.repeat(40),runId:'42',attempt:'1',message:'ordinary',catalog,read:p=>readFileSync(root+p,'utf8'),paths:['docs/note.md']};for(const marker of [...BATCH_MARKERS,'[native-inactive-f]','[native-successor-scout]']){const r=derivePushRoute({...base,message:marker});assert.equal(r.mode,'complete');assert.equal(r.currentProfiles,true);}assert.equal(derivePushRoute({...base,message:'[native-successor-full]'}).currentProfiles,false);for(const message of ['[native-successor-grand]','[native-successor-full] [native-successor-scout]','[native-inactive-unknown]'])assert.throws(()=>derivePushRoute({...base,message}));
 for(const paths of [['mystery.txt'],['.github/workflows/native-fast.yml'],['src/native/preview-host.js'],['src/native/world-primitives.js'],['src/native/world-archive.js'],['src/native/engine/profile.js'],['docs/api/0.45.0/manifest.json'],['package.json'],['tests/unknown.test.js']])assert.equal(derivePushRoute({...base,paths}).mode,'complete');assert.equal(derivePushRoute({...base,rangeComplete:false}).mode,'complete');assert.equal(derivePushRoute({...base,before:'0'.repeat(40)}).mode,'complete');const changed=base.read;assert.equal(derivePushRoute({...base,read:p=>changed(p)+(p===catalog.baseline[0]?"\ntest('unclassified case',()=>{});\n":'')}).mode,'complete');
});

test('Fast evidence requires every selected case and cannot claim complete qualification',async()=>{
 const {verifyFastTestEvents,verifyFastEvidence}=await import('../scripts/development/native-fast.mjs'),{resolve}=await import('node:path'),p={mode:'fast',qualification:false,source:'a'.repeat(40),runId:'42',attempt:'1',browser:false,selections:[{file:'tests/native-browser-tiers.test.js',titles:['selected']}]},events=[{event:'test:pass',file:resolve('tests/native-browser-tiers.test.js'),name:'selected',nesting:0,skip:false,todo:false}],manifest={source:p.source},node={version:1,kind:'native-fast-checks',qualification:false,source:p.source,runId:p.runId,attempt:p.attempt,plan:p,manifest,passed:1,events};assert.equal(verifyFastTestEvents(p,events),1);
 assert.throws(()=>verifyFastTestEvents({...p,selections:[]},[]),/Missing/);
 assert.throws(()=>verifyFastTestEvents({...p,selections:[...p.selections,...p.selections]},events),/Duplicate/);
 const receipt=verifyFastEvidence(p,node,null,manifest);assert.equal(receipt.kind,'native-fast-change-checks');assert.equal(receipt.qualification,false);assert.equal(receipt.fullExperimentalCorpus,false);assert.equal(receipt.legacyGateCredit,false);for(const mutate of [x=>x.pop(),x=>x.push(x[0]),x=>x[0].skip=true,x=>x[0].todo=true,x=>x[0].event='test:fail',x=>x[0].name='unknown']){const bad=structuredClone(events);mutate(bad);assert.throws(()=>verifyFastTestEvents(p,bad));}assert.throws(()=>verifyFastEvidence({...p,browser:true},node,null,manifest));assert.throws(()=>verifyFastEvidence(p,{...node,qualification:true},null,manifest));assert.throws(()=>verifyFastEvidence(p,{...node,source:'b'.repeat(40)},null,manifest));
});

test('RE-11 dispatches once and keeps fast and complete evidence mutually exclusive',async()=>{
 const {readFileSync,existsSync}=await import('node:fs');
 const full=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8');
 const {workflowFindings}=await import('../scripts/development/native-security-sentinel.mjs');
 const {checkDispatchCatalog}=await import('../scripts/development/native-push-routing.mjs');
 assert.deepEqual(workflowFindings(full),[]);
 assert(!existsSync(new URL('../.github/workflows/native-fast.yml',import.meta.url)));
 assert.equal(full.split('native-fast.mjs plan ').length,2);
 assert.equal([...full.matchAll(/node-version: '22\.23\.5'/g)].length,8);
 assert.doesNotMatch(full,/^\s*(?:image|container):|HOME: \/root/m);
 assert.equal(full.split('bash scripts/development/native-browser-install.sh').length,3);
 const jobs={};
 const parts=full.split('\njobs:\n')[1].split(/^  ([a-z-]+):\n/gm);
 for(let i=1;i<parts.length;i+=2)jobs[parts[i]]=parts[i+1];
 assert.deepEqual(Object.keys(jobs),['plan','node','browser','browser-later','references','complete','fast-node','fast-browser','fast-complete']);
 for(const id of ['fast-node','fast-browser','fast-complete','node','browser','browser-later','references','complete']){
  const fast=id.startsWith('fast-');
  const guard=jobs[id].match(/^    if: (.*)$/m)[1];
  assert(guard.includes("needs.plan.outputs.qualification == '"+(fast?'fast':'complete')+"'"));
  assert(!guard.includes('||'));
  assert(!jobs[id].includes(fast?'native-successor-regression.mjs':'native-fast.mjs'));
 }
 assert(jobs['browser-later'].includes('needs: [plan, references]'));
 assert(jobs['browser-later'].includes('max-parallel: 40'));
 assert(jobs['browser-later'].includes('needs.plan.outputs.later_matrix'));
 assert(jobs['browser-later'].includes('steps: *browser_steps'));
 for(const job of [jobs.browser,jobs['fast-browser']]){
  const install=job.indexOf('bash scripts/development/native-browser-install.sh');
  assert(install>job.indexOf('npm ci --prefix')&&job.indexOf('npm ci --prefix')>=0);
  assert(install<job.indexOf('MAPPO_PREVIEW_MODE: scout'));
 }
 assert(jobs['browser'].includes('steps: &browser_steps'));
 assert(jobs.plan.includes('node --import ./scripts/development/native-current-tests.mjs'));
 assert.equal(jobs.plan.split("import {nwCreatePublicApi} from './src/native/public-api.js'").length,3);
 assert(jobs['fast-browser'].includes("needs.plan.outputs.fast_browser == 'true'"));
 assert(jobs['fast-complete'].includes('needs: [plan, fast-node, fast-browser]'));
 assert(jobs['fast-complete'].includes('Fast change checks complete (not qualification)'));
 assert(jobs['fast-complete'].includes('native-fast.mjs verify'));
 assert(jobs.complete.includes('native-successor-regression.mjs combined'));
 assert(full.includes('max-parallel: 33')&&full.includes('max-parallel: 82'));
 const file='tests/example.test.js',read=()=>"test('one',()=>{});\ntest('two',()=>{});";
 const catalog={version:1,baseline:[file],suites:[{file,fast:['one'],deferred:['two']}]};
 checkDispatchCatalog(catalog,read);
 for(const change of [c=>c.suites[0].fast.pop(),c=>c.suites[0].deferred.push('one'),c=>c.suites.push(c.suites[0]),c=>c.baseline.push('missing')]){
  const bad=structuredClone(catalog);change(bad);assert.throws(()=>checkDispatchCatalog(bad,read));
 }
 for(const file of ['native-inactive-browser-worker.mjs','native-inactive-two-k.mjs','native-inactive-f.mjs','royal-budget-f.mjs'])assert(readFileSync(new URL('../scripts/development/'+file,import.meta.url),'utf8').includes('currentProfilesRequested'));
});

test('Exact isolated push protocol produces and independently verifies fast evidence while deferring qualification cases',async()=>{
 const {mkdtemp,readFile,writeFile,rm,mkdir}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{fileURLToPath}=await import('node:url'),{execFileSync,spawnSync}=await import('node:child_process'),root=fileURLToPath(new URL('../',import.meta.url)),dir=await mkdtemp(join(tmpdir(),'native-fast-push-protocol-')),git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();try{execFileSync('git',['clone','--shared','--quiet',root,dir],{encoding:'utf8'});for(const file of ['native-push-routing.mjs','preview-push-routing.mjs','native-fast.mjs','native-fast-reporter.mjs','native-fast-features.mjs','native-browser-policy.mjs','native-browser-runtime.mjs'])await writeFile(join(dir,'scripts/development',file),await readFile(join(root,'scripts/development',file)));await writeFile(join(dir,'tests/fast-fixture.test.js'),"import test from 'node:test';import assert from 'node:assert/strict';\ntest('selected success',()=>assert.equal(1,1));\ntest('deferred qualification',()=>assert.fail('must not execute on fast push'));\n");const catalog={version:1,baseline:['tests/fast-fixture.test.js'],suites:[{file:'tests/fast-fixture.test.js',fast:['selected success'],deferred:['deferred qualification']}]};await writeFile(join(dir,'scripts/development/native-fast-catalog.json'),JSON.stringify(catalog));git('add','.');git('-c','user.name=Fast test','-c','user.email=fast-test@example.invalid','commit','-qm','fixture baseline');const before=git('rev-parse','HEAD');await mkdir(join(dir,'docs/fast-protocol'),{recursive:true});await writeFile(join(dir,'docs/fast-protocol/note.md'),'documentation');git('add','.');git('-c','user.name=Fast test','-c','user.email=fast-test@example.invalid','commit','-qm','ordinary documentation push');const source=git('rev-parse','HEAD'),event={before,after:source,ref:'refs/heads/feature/new-world-native-foundation',head_commit:{id:source,message:'ordinary documentation push'}};await writeFile(join(dir,'event.json'),JSON.stringify(event));const env={...process.env,GITHUB_EVENT_NAME:'push',GITHUB_EVENT_PATH:join(dir,'event.json'),GITHUB_REF_NAME:'feature/new-world-native-foundation',GITHUB_SHA:source,GITHUB_RUN_ID:'42',GITHUB_RUN_ATTEMPT:'1'};delete env.GITHUB_OUTPUT;const run=args=>{const r=spawnSync(process.execPath,['scripts/development/native-fast.mjs',...args],{cwd:dir,env,encoding:'utf8',timeout:30000});assert.equal(r.error,undefined);assert.equal(r.status,0,r.stderr||r.stdout);return r;};run(['plan','plan.json']);const plan=JSON.parse(await readFile(join(dir,'plan.json')));assert.equal(plan.mode,'fast');run(['run','plan.json','node.json']);run(['verify','plan.json','node.json','none','evidence.json']);const e=JSON.parse(await readFile(join(dir,'evidence.json')));assert.equal(e.passed,1);assert.equal(e.qualification,false);assert.equal(e.kind,'native-fast-change-checks');await writeFile(join(dir,'plan.json'),JSON.stringify({...plan,paths:[]}));const bad=spawnSync(process.execPath,['scripts/development/native-fast.mjs','run','plan.json','bad.json'],{cwd:dir,env,encoding:'utf8',timeout:30000});assert.notEqual(bad.status,0);
 // Exercise immutable before-file comparison through the real CLI, not just
 // the pure classifier. Retained deferred qualification must stay deferred.
 await writeFile(join(dir,'tests/fast-fixture.test.js'),(await readFile(join(dir,'tests/fast-fixture.test.js'),'utf8'))+"test('new appended success',()=>assert.equal(2,2));\n");catalog.suites[0].fast.push('new appended success');await writeFile(join(dir,'scripts/development/native-fast-catalog.json'),JSON.stringify(catalog));git('add','tests/fast-fixture.test.js','scripts/development/native-fast-catalog.json');git('-c','user.name=Fast test','-c','user.email=fast-test@example.invalid','commit','-qm','routine appended test');const next=git('rev-parse','HEAD');env.GITHUB_SHA=next;await writeFile(join(dir,'event.json'),JSON.stringify({before:source,after:next,ref:event.ref,head_commit:{id:next,message:'routine appended test'}}));run(['plan','append-plan.json']);const appended=JSON.parse(await readFile(join(dir,'append-plan.json')));assert.equal(appended.mode,'fast');assert.deepEqual(appended.selections[0].titles,['selected success','new appended success']);run(['run','append-plan.json','append-node.json']);run(['verify','append-plan.json','append-node.json','none','append-evidence.json']);assert.equal(JSON.parse(await readFile(join(dir,'append-evidence.json'))).passed,2);
 const addedFile='tests/native-routine-protocol.test.js';await writeFile(join(dir,addedFile),"import test from 'node:test';\ntest('new file positive',()=>{});\n");catalog.suites.push({file:addedFile,fast:['new file positive'],deferred:[]});await writeFile(join(dir,'scripts/development/native-fast-catalog.json'),JSON.stringify(catalog));const inventoryFile='scripts/development/native-successor-inventory.mjs',inventoryText=await readFile(join(dir,inventoryFile),'utf8'),inventoryMatch=inventoryText.match(/export const SUCCESSOR_NATIVE=Object\.freeze\(\[([\s\S]*?)\]\);/);assert(inventoryMatch);await writeFile(join(dir,inventoryFile),inventoryText.replace(inventoryMatch[1],inventoryMatch[1]+"  '"+addedFile+"',\n"));const weightsFile='scripts/development/native-node-weights-20261207.json',weights=JSON.parse(await readFile(join(dir,weightsFile),'utf8')),{proposeBalanced}=await import('../scripts/ci-node-timing.mjs');weights.files.push({file:addedFile,ms:1000,tests:1,basis:'conservative estimate'});weights.proposal=proposeBalanced(weights.files,2);await writeFile(join(dir,weightsFile),JSON.stringify(weights));git('add',addedFile,inventoryFile,weightsFile,'scripts/development/native-fast-catalog.json');git('-c','user.name=Fast test','-c','user.email=fast-test@example.invalid','commit','-qm','routine new registered test');const finalSource=git('rev-parse','HEAD');env.GITHUB_SHA=finalSource;await writeFile(join(dir,'event.json'),JSON.stringify({before:next,after:finalSource,ref:event.ref,head_commit:{id:finalSource,message:'routine new registered test'}}));run(['plan','addition-plan.json']);const addition=JSON.parse(await readFile(join(dir,'addition-plan.json')));assert.equal(addition.mode,'fast');assert(addition.selections.some(s=>s.file===addedFile));run(['run','addition-plan.json','addition-node.json']);run(['verify','addition-plan.json','addition-node.json','none','addition-evidence.json']);assert.equal(JSON.parse(await readFile(join(dir,'addition-evidence.json'))).passed,3);
 }finally{await rm(dir,{recursive:true,force:true});}
});

async function routineAdditionFixture(){
 const {derivePushRoute}=await import('../scripts/development/native-push-routing.mjs'),{proposeBalanced}=await import('../scripts/ci-node-timing.mjs');
 const catalogPath='scripts/development/native-fast-catalog.json',inventoryPath='scripts/development/native-successor-inventory.mjs',weightPath='scripts/development/native-node-weights-20261207.json',file='tests/native-routine-added.test.js',first='tests/native-fixture.test.js',second='tests/native-fixture-two.test.js',src=title=>"import test from 'node:test';\ntest('"+title+"',()=>{});\n";
 const catalog={version:1,baseline:[first],suites:[{file:first,fast:['existing'],deferred:[]},{file:second,fast:['second'],deferred:[]}]},weights={version:1,source:'b'.repeat(40),runId:'7',attempt:'1',shards:16,files:[{file:first,ms:10,tests:1,basis:'retained measured'},{file:second,ms:20,tests:1,basis:'retained measured'}]};weights.proposal=proposeBalanced(weights.files,2);
 const old={[catalogPath]:JSON.stringify(catalog),[inventoryPath]:"export const SUCCESSOR_NATIVE=Object.freeze([\n  '"+first+"',\n  '"+second+"',\n]);\n",[weightPath]:JSON.stringify(weights),[first]:src('existing'),[second]:src('second')},next={...old,[file]:src('new positive')};
 const current=structuredClone(catalog);current.suites.push({file,fast:['new positive'],deferred:[]});next[catalogPath]=JSON.stringify(current);next[inventoryPath]=old[inventoryPath].replace(']);',"  '"+file+"',\n]);");const fresh=structuredClone(weights);fresh.files.push({file,ms:100,tests:1,basis:'conservative estimate, not hosted measurement'});fresh.proposal=proposeBalanced(fresh.files,2);next[weightPath]=JSON.stringify(fresh);
 const base={source:'a'.repeat(40),before:'b'.repeat(40),runId:'42',attempt:'1',message:'routine addition',paths:[file,catalogPath,inventoryPath,weightPath],addedPaths:[file]},run=(files=next,overrides={})=>derivePushRoute({...base,catalog:JSON.parse(files[catalogPath]),read:p=>{assert(Object.hasOwn(files,p),p);return files[p];},readBefore:p=>{assert(Object.hasOwn(old,p),p);return old[p];},...overrides});return {run,old,next,base,file,first,catalogPath,inventoryPath,weightPath,proposeBalanced};
}
test('Routine test additions execute every new case and preserve exact retained inventory and timing metadata',async()=>{
 const f=await routineAdditionFixture(),r=f.run();assert.equal(r.mode,'fast');assert.equal(r.browser,false);assert.equal(r.qualification,false);assert.equal(r.currentProfiles,false);assert.deepEqual(r.selections.find(s=>s.file===f.file).titles,['new positive']);assert(r.selections.some(s=>s.file===f.first));
 for(const path of ['src/native/engine/world-archive.js','.github/workflows/native-successor.yml','scripts/development/unknown.mjs','package.json','src/native/waters/water-document.js'])assert.equal(f.run(f.next,{paths:[...f.base.paths,path]}).mode,'complete');
});
test('Routine test addition proof rejects removals, altered measurements, malformed proposals and unregistered coverage',async()=>{
 const f=await routineAdditionFixture();
 const mutations=[x=>{x[f.inventoryPath]+='// unrelated control change';},x=>{const w=JSON.parse(x[f.weightPath]);w.files[0].ms++;w.proposal=f.proposeBalanced(w.files,2);x[f.weightPath]=JSON.stringify(w);},x=>{const w=JSON.parse(x[f.weightPath]);w.shards=40;x[f.weightPath]=JSON.stringify(w);},x=>{const w=JSON.parse(x[f.weightPath]);w.proposal[0].ms++;x[f.weightPath]=JSON.stringify(w);},x=>{const w=JSON.parse(x[f.weightPath]);w.files.at(-1).tests=0;x[f.weightPath]=JSON.stringify(w);},x=>{const c=JSON.parse(x[f.catalogPath]);c.suites.pop();x[f.catalogPath]=JSON.stringify(c);},x=>{const c=JSON.parse(x[f.catalogPath]);c.suites[0].fast=[];c.suites[0].deferred=['existing'];x[f.catalogPath]=JSON.stringify(c);},x=>{x[f.file]+="test('unregistered',()=>{});\n";}];
 for(const mutate of mutations){const x={...f.next};mutate(x);assert.equal(f.run(x).mode,'complete');}
 assert.equal(f.run(f.next,{addedPaths:[]}).mode,'complete');assert.equal(f.run(f.next,{readBefore:null}).mode,'complete');assert.equal(f.run(f.next,{rangeComplete:false}).mode,'complete');assert.equal(f.run(f.next,{paths:f.base.paths.filter(p=>p!==f.weightPath)}).mode,'complete');
});
test('Appended cases stay focused only when old test bytes and explicit fast registrations are retained',async()=>{
 const f=await routineAdditionFixture(),files={...f.old};files[f.first]+="test('appended',()=>{});\n";const c=JSON.parse(files[f.catalogPath]);c.suites[0].fast.push('appended');files[f.catalogPath]=JSON.stringify(c);const options={paths:[f.first,f.catalogPath],addedPaths:[]};const r=f.run(files,options);assert.equal(r.mode,'fast');assert.deepEqual(r.selections.find(s=>s.file===f.first).titles,['existing','appended']);files[f.first]=files[f.first].replace("'existing'","'weakened'");assert.equal(f.run(files,options).mode,'complete');
});
test('Completed campaigns always escalate even for proven additive test-only pushes',async()=>{
 const f=await routineAdditionFixture();for(const message of ['[native-batch]','[native-activation]','[native-release]','[native-successor-full]'])assert.equal(f.run(f.next,{message}).mode,'complete');
});
test('Mounted Scout and full browser harnesses use the current published API contract and retain version rejection',()=>{
 const index=readFileSync(new URL('../docs/api/README.md',import.meta.url),'utf8'),version=index.match(/API (\d+\.\d+\.\d+)/)[1],manifest=JSON.parse(readFileSync(new URL('../docs/api/'+version+'/manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.apiVersion,version);const path="../../docs/api/"+version+"/manifest.json";
 const scout=readFileSync(new URL('../scripts/development/native-browser-scout.mjs',import.meta.url),'utf8'),full=readFileSync(new URL('../scripts/development/native-browser-qa.mjs',import.meta.url),'utf8');
 for(const [name,source]of [['Scout',scout],['full',full]])assert(source.includes("new URL('"+path+"',import.meta.url)"),name+' must load the published independent contract');
 assert(scout.includes('apiVersion:apiContract.apiVersion'));assert(scout.includes('assert.deepEqual(surface,'));assert(full.includes("a.apiVersion!=='"+version+"'"));
 const current={apiVersion:manifest.apiVersion,schemaVersion:manifest.schemaVersion,diagnosticVersion:manifest.diagnosticVersion,frozen:true,methods:true,capabilities:true};assert.throws(()=>assert.deepEqual({...current,apiVersion:'0.0.0'},current));
});

test('Royal Express measures browser work without hiding failures or mixing attempts',async()=>{
 const {browserClock,timingSummary}=await import('../scripts/development/royal-express-timing.mjs');
 const manifest={source:'a'.repeat(40),sha256:'b'.repeat(64)},env={GITHUB_RUN_ID:'55',GITHUB_RUN_ATTEMPT:'2'};
 const identity={...manifest,runId:'55',attempt:'2'};
 let ms=0;
 const clock=browserClock('law',manifest,env,()=>ms);
 ms+=4;
 assert.equal(await clock.measure('case','chromium',async()=>{ms+=6;return 42;}),42);
 await clock.measure('second','chromium',()=>{ms+=12;});
 for(const engine of ['both','firefox','unknown'])await assert.rejects(clock.measure('other',engine,()=>{ms++;}));
 ms+=3;
 const row=clock.report(true),lanes=Array.from({length:23},(_,i)=>'lane-'+i);
 const rows=lanes.map(lane=>({...row,lane}));
 const summary=timingSummary(rows,lanes,identity);
 assert.equal(summary.length,23);
 assert.equal(summary[0].otherMs,7);
 assert.deepEqual(summary[0].largest,{name:'second',engine:'chromium',durationMs:12,offsetMs:10,passed:true});
 const check=changed=>timingSummary([changed],['law'],identity);
 for(const override of [{attempt:'1'},{source:'c'.repeat(40)},{runId:'66'},{sha256:null},{groups:[]},{passed:false},{durationMs:21}])
  assert.throws(()=>check({...row,...override}));
 for(const override of [{durationMs:-1},{offsetMs:9},{name:'case'},{engine:'firefox'},{engine:'unknown'},{name:null},{passed:false}])
  assert.throws(()=>check({...row,groups:[row.groups[0],{...row.groups[1],...override}]}));
 assert.throws(()=>timingSummary(rows.slice(1),lanes,identity));
 assert.throws(()=>timingSummary([row,row],['law','law'],identity));
 const error=new Error('original failure');
 await assert.rejects(clock.measure('negative','chromium',async()=>{ms++;throw error;}),e=>e===error);
 assert.equal(clock.report(false).groups.at(-1).passed,false);
 assert.throws(()=>check(clock.report(true)));
});

test('Royal Express keeps every browser group and rejects missing duplicate or misplaced evidence',async()=>{
 const {canvasAssignments,canvasLane,canvasTimingName,scheduledReceipts,verifyScheduledFiles}=await import('../scripts/development/royal-express-schedule.mjs');
 const {currentBrowserLanes}=await import('../scripts/development/native-current-evidence.mjs');
 const {IMAGERY_2K_LANES:imagery}=await import('../scripts/development/royal-imagery-browser.mjs');
 const lanes=currentBrowserLanes(),tasks=scheduledReceipts(imagery);
 const rows=readFileSync(new URL('../docs/development/metrics/royal-express-re02.csv',import.meta.url),'utf8')
  .trim().split('\n').slice(1).map(line=>line.split(','));
 assert.equal(rows.length,177);
 assert.equal(rows.filter(r=>r[0]!==r[5]).length,41);
 for(const col of [0,5]){
  const original=[...new Set(rows.map(r=>r[col]))].sort();
  assert.equal(original.length,23);
  assert.deepEqual(original.filter(lane=>!lane.includes('firefox')),lanes.slice(0,12).sort());
  assert.equal(new Set(rows.map(r=>[r[col],r[1],r[2]].join('/'))).size,177);
 }
 assert.equal(canvasAssignments().length,40);
 assert.equal(imagery.length,3);
 assert.equal(new Set(imagery.map(t=>t.lane)).size,3);
 for(const t of imagery)assert.equal(t.lane,'current-imagery-'+t.engine+'-'+t.layout);
 // Compare the new producers with the frozen RE-01 inventory, including
 // the imagery session whose engine differs from its receiving worker.
 const historical=rows.filter(r=>r[3]).map(([,engine,group,file,,lane])=>({engine,group,file,lane}));
 assert.equal(historical.length,80);
 // Keep the RE-02 ledger frozen. Exactly four supplement locations change.
 for(const [engine,id,from,to] of [
  ['firefox','08d','irregular','supplement'],['firefox','08e','connected','sparse'],
  ['firefox','09b2','supplement','sparse'],['chromium','09b2','supplement','sparse']
 ]){
  const row=historical.find(r=>r.file==='royal-canvas-rcv'+id+'-'+engine+'-supplement.json');
  const prefix='palette-rp10-'+engine+'-';
  assert.equal(row.lane,prefix+from);
  row.lane=prefix+to;
 }
 // Map each frozen evidence name independently of the production router.
 for(const row of historical){
  const {engine,file}=row;
  if(file.startsWith('royal-imagery-2k-'))row.lane='current-imagery-'+file.slice(17,-5);
  else if(file.endsWith('-supplement.json'))row.lane='current-supplement-'+engine+'-'+row.group.slice(10);
  else if(file.endsWith('-law.json'))row.lane='current-canvas-law-'+engine;
  else row.lane='current-canvas-'+engine;
 }
 const updated=rows.map(r=>{
  const task=tasks.find(t=>t.file===r[3]);
  const suffix=r[3].endsWith('-supplement.json')?'-supplement':r[3].endsWith('-law.json')?'-law':'';
  const name=task?.id?canvasTimingName(task):r[2]+suffix;
  assert.equal(name,r[2]+(r[3].endsWith('-supplement.json')?'-supplement':r[3].endsWith('-law.json')?'-law':''));
  let lane=task?.lane??historical.find(t=>t.file===r[3])?.lane??r[5];
  if(name==='scoutSession'&&r[1]==='firefox')lane='scout-firefox';
  if(name==='qualifyBridgeMatrixBrowser')lane='current-matrix-'+r[1];
  if(name==='qualifyHandsOnBrowser')lane='current-editing-'+r[1];
  if(name==='qualifyResponsivenessBrowser')lane='current-responsive-'+r[1];
  if(name==='qualifyWaters2kBrowser')lane='current-waters-'+r[1];
  if(name==='qualifyFunctional2kBrowser')lane='current-functional-'+r[1]+'-'+(lane.endsWith('courtyard')?'irregular':lane.split('-').at(-1));
  return [lane,r[1],name].join('/');
 });
 assert.equal(new Set(updated).size,177);
 // The RS-07 parity checks postdate the immutable 177-group ledger.
 const {scoutTimingSummary}=await import('../scripts/development/royal-express-timing.mjs');
 const roster=JSON.parse(readFileSync(new URL('../scripts/development/royal-express-re13-inventory.json',import.meta.url)));
 const expected=[...updated,...['chromium','firefox'].flatMap(e=>['current-api-'+e+'/'+e+'/qualifyParity','current-base-'+e+'/'+e+'/qualifyCurrentApiBase','current-direct-'+e+'/'+e+'/qualifyHandsOnDirect'])];
 assert.deepEqual(Object.entries(roster).flatMap(([lane,groups])=>groups.map(g=>lane+'/'+g)).sort(),expected.sort());
 for(const engine of ['chromium','firefox'])for(const [group,lane] of [['api','current-canvas-'+engine],['law','current-canvas-law-'+engine],['supplement','current-supplement-'+engine+'-09c3a']]){
  historical.push({engine,group:'qualifyRcv09d',file:'royal-canvas-rcv09d-'+engine+'-'+group+'.json',lane});
  roster[lane].push(engine+'/qualifyRcv09d'+(group==='api'?'':'-'+group));
 }
 const sample={runId:'1',attempt:'1',source:'a'.repeat(40),sha256:'b'.repeat(64)};
 const {timingRoster}=await import('../scripts/development/royal-express-timing.mjs');
 const split=timingRoster('studio');
 const additions=['chromium','firefox'].flatMap(e=>['gestures','survey','coast','legacy','watershed','mountains','embassy'].map(p=>e+'/terrain-'+p));
 for(const [lane,groups] of Object.entries(timingRoster('sculpt')))assert.deepEqual(split[lane],groups);
 assert.deepEqual(Object.values(split).flat().sort(),[...Object.values(roster).flat(),...additions,'chromium/qualifyDelugeBrowser','firefox/qualifyDelugeBrowser','chromium/qualifyWaterwaysBrowser','firefox/qualifyWaterwaysBrowser','chromium/qualifySurveyBrowser','firefox/qualifySurveyBrowser','chromium/qualifyFoundingBrowser','firefox/qualifyFoundingBrowser','chromium/qualifyRegionalBrowser','firefox/qualifyRegionalBrowser','chromium/qualifyHighwayBrowser','firefox/qualifyHighwayBrowser','chromium/qualifyStreetBrowser','firefox/qualifyStreetBrowser','chromium/qualifyParcelBrowser','firefox/qualifyParcelBrowser','chromium/qualifyDensityBrowser','firefox/qualifyDensityBrowser','chromium/qualifyDivideBrowser','firefox/qualifyDivideBrowser','chromium/qualifyBuildingsBrowser','firefox/qualifyBuildingsBrowser','chromium/qualifyPopulatedBrowser','firefox/qualifyPopulatedBrowser','chromium/qualifyPropertiesBrowser','firefox/qualifyPropertiesBrowser','chromium/qualifyKingdomBrowser','firefox/qualifyKingdomBrowser','chromium/qualifyCivilBrowser','firefox/qualifyCivilBrowser','chromium/qualifyWildBrowser','firefox/qualifyWildBrowser','chromium/qualifySculptBrowser','firefox/qualifySculptBrowser','chromium/qualifyStudioBrowser','firefox/qualifyStudioBrowser'].sort());
 const reference=historical.filter(t=>t.engine==='chromium');
 assert.equal(reference.length,43);
 const current=timingRoster();
 const projection=Object.fromEntries(Object.entries(split).filter(([lane])=>!lane.includes('firefox')));
 assert.deepEqual(projection.scout,['chromium/scoutSession','both/royalStewardship01']);
 projection.scout[1]='chromium/royalStewardship01';
 assert.deepEqual(current,projection);
 assert.equal(Object.values(current).flat().length,120);
 const clocks=lanes.map(lane=>({...sample,version:1,lane,durationMs:100,passed:true,groups:current[lane].map((key,i)=>{
  const [engine,name]=key.split('/');return {engine,name,passed:true,offsetMs:i,durationMs:1};
 })}));
 assert.equal(scoutTimingSummary(clocks,sample).length,86);
 for(const mutate of [a=>a.pop(),a=>a[0].name='substitution',a=>a[0].engine='firefox',a=>a[1].name=a[0].name]){
  const bad=structuredClone(clocks);mutate(bad.find(r=>r.lane==='current-api-chromium').groups);
  assert.throws(()=>scoutTimingSummary(bad,sample));
 }
 for(const t of tasks){
  const group=t.layout?'qualifyImagery2kBrowser':t.id==='05'?'rcv05RoadWitness':'qualifyRcv'+t.id;
  assert.deepEqual(reference.find(r=>r.file===t.file),{engine:t.engine,group,file:t.file,lane:t.lane});
  if(t.id)assert(t.lane.includes(t.engine));
 }
 verifyScheduledFiles(reference,imagery);
 for(const t of reference){
  const rest=reference.filter(r=>r!==t);
  assert.throws(()=>verifyScheduledFiles(rest,imagery));
  assert.throws(()=>verifyScheduledFiles([...reference,t],imagery));
  assert.throws(()=>verifyScheduledFiles([...rest,{...t,lane:'scout'}],imagery));
 }
 assert.throws(()=>canvasLane('09b1','unknown','law'));
 assert.throws(()=>canvasLane('09b1','firefox','api'));
 assert.throws(()=>canvasLane('09b1','chromium','unknown'));
 assert.throws(()=>canvasLane('05','chromium','supplement'));
});

test('Swift Messenger scopes reviewed browser changes and preserves broad and completed checks',async()=>{
 const {derivePushRoute}=await import('../scripts/development/native-push-routing.mjs');
 const {fastBrowserScope}=await import('../scripts/development/native-fast-scope.mjs');
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const catalog=JSON.parse(read('scripts/development/native-fast-catalog.json'));
 const route=(paths,message='ordinary')=>derivePushRoute({source:'a'.repeat(40),before:'b'.repeat(40),
  runId:'12',attempt:'1',message,paths,read,catalog});
 const ui=id=>'src/native/preview-'+id+'.js';
 const paths=['docs/note.md',ui('water'),ui('preferences'),ui('tools'),ui('palette')];
 const p=route(paths);
 assert.equal(p.mode,'fast');
 assert.equal(p.browser,true);
 assert.equal(p.qualification,false);
 assert.deepEqual(p.browserScope,{mode:'focused',profiles:['controls','palette','water']});
 assert.deepEqual(route([...paths].reverse()).browserScope,p.browserScope);
 assert.deepEqual(route([ui('theme-update-editor')]).browserScope.profiles,['09c3a']);
 assert.deepEqual(route([ui('assets')]).browserScope.profiles,['stamps']);
 for(const extra of [ui('app'),ui('assets'),'src/native/studio-help.js']){
  assert.deepEqual(route([...paths,extra]).browserScope,{mode:'scout',profiles:[]});
 }
 assert.equal(route(['docs/note.md']).browserScope,null);
 const terrain=route([ui('terrain')]);
 assert.equal(terrain.mode,'fast');
 assert.equal(terrain.qualification,false);
 assert.deepEqual(terrain.browserScope,{mode:'focused',profiles:['water']});
 assert.equal(route([ui('terrain'),'src/native/engine/world-terrain.js']).mode,'complete');
 assert.equal(route([ui('terrain')],'[native-batch]').mode,'complete');
 assert.equal(route([ui('unknown')]).mode,'complete');
 assert.equal(route([...paths,'src/native/engine/preview-host.js']).mode,'complete');
 assert.equal(route([...paths,'.github/workflows/native-fast.yml']).mode,'complete');
 for(const marker of ['[native-batch]','[native-activation]','[native-release]','[native-successor-full]'])
  assert.equal(route(paths,marker).mode,'complete');
 const workflow=read('.github/workflows/native-successor.yml');
 assert(workflow.includes('native-fast.mjs browser fast-route/native-fast-plan.json'));
 assert(!workflow.includes('run: node scripts/development/native-browser-scout.mjs'));
 assert(read('scripts/development/native-fast-browser.mjs').includes("new URL('../../docs/api/0.75.0/manifest.json',import.meta.url)"));
 assert.equal(fastBrowserScope(['tests/one.test.js']),null);
});

test('Swift Messenger rejects incomplete cross-run or substituted offline evidence',async()=>{
 const {prepareFastFeatures}=await import('../scripts/development/native-fast-features.mjs');
 const {verifyFastEvidence}=await import('../scripts/development/native-fast.mjs');
 const {resolve}=await import('node:path');
 const file='tests/native-browser-tiers.test.js',source='a'.repeat(40),manifest={source,sha256:'b'.repeat(64)};
 const identity={source,runId:'42',attempt:'1'},plan={...identity,mode:'fast',qualification:false,browser:true,
  paths:['src/native/preview-preferences.js'],browserScope:{mode:'focused',profiles:['controls']},
  selections:[{file,titles:['selected']}]};
 const node={...identity,version:1,kind:'native-fast-checks',qualification:false,manifest,plan,passed:1,
  events:[{event:'test:pass',file:resolve(file),name:'selected',nesting:0,skip:false,todo:false}]};
 const engines=['chromium'],browser={...identity,version:2,runtime:NATIVE_BROWSER,mode:'focused',tier:'fast',qualification:false,
  paths:plan.paths,manifest,results:engines.map(engine=>({engine,...Object.fromEntries(SCOUT_WITNESSES.map(k=>[k,true]))})),
  representativeRotation:engines.map(browser=>({browser,trials:rotationCases('scout').map(t=>({...t,accepted:true,
   strategy:'direct',effects:[{kind:'building',action:'rotate'}],reviewWork:1,applyWork:1,elapsedMs:1}))})),
  features:engines.map(engine=>({engine,profile:'controls',receipt:{selection:true,staleRejected:true,shortcut:true,rebound:true}}))};
 const checks=await prepareFastFeatures(plan);
 const verify=b=>verifyFastEvidence(plan,node,b,manifest,checks);
 assert.equal(verify(browser).qualification,false);
 for(const mutate of [b=>b.features.pop(),b=>b.features[0].engine='firefox',b=>b.features[0].skip=true,b=>b.features[0].todo=true,b=>b.version=1,b=>b.runtime.browserVersion='unknown',b=>delete b.runtime,b=>b.todo=true,b=>b.features.push(b.features[0]),
  b=>b.features[0].receipt.rebound=false,b=>b.features[0].profile='water',b=>b.results[0].offline=false,
  b=>b.results.pop(),b=>b.representativeRotation[0].trials[0].effects=[],b=>delete b.representativeRotation[0].trials[0].reviewWork,
  b=>b.representativeRotation[0].trials[0].accepted=false,b=>b.qualification=true,
  b=>b.mode='scout',b=>b.source='c'.repeat(40),b=>b.runId='99',b=>b.attempt='2',
  b=>b.manifest.sha256='0'.repeat(64),b=>b.paths=[]]){
  const changed=structuredClone(browser);
  mutate(changed);
  assert.throws(()=>verify(changed));
 }
 await assert.rejects(prepareFastFeatures({...plan,paths:['src/native/preview-app.js']}));
 const broad={...plan,paths:['src/native/preview-app.js'],browserScope:{mode:'scout',profiles:[]}};
 assert.throws(()=>verifyFastEvidence(broad,{...node,plan:broad},browser,manifest,new Map()));
});

test('Swift Messenger reports portable test paths without accepting a foreign file of the same name',async()=>{
 const {default:report}=await import('../scripts/development/native-fast-reporter.mjs');
 const {verifyFastTestEvents}=await import('../scripts/development/native-fast.mjs');
 const {resolve}=await import('node:path');
 const file='tests/native-browser-tiers.test.js',plan={mode:'fast',qualification:false,selections:[{file,titles:['selected']}]};
 const rows=[];
 for await(const line of report([resolve(file),resolve('../elsewhere',file)].map(path=>({
  type:'test:pass',data:{file:path,name:'selected'}
 }))))rows.push(JSON.parse(line));
 assert.equal(rows[0].file,file);
 assert.equal(verifyFastTestEvents(plan,[rows[0]]),1);
 assert.throws(()=>verifyFastTestEvents(plan,[rows[1]]),/Foreign fast test file/);
});

test('Frugal Steward requires references to finish successfully and rejects missing or failed workers',async()=>{
 const {Worker}=await import('node:worker_threads');
 const {referenceResult,buildCurrentReference}=await import('../scripts/development/native-current-references.mjs');
 const {readReferenceRecord}=await import('../scripts/development/native-current-references.mjs');
 const identity={source:'a'.repeat(40),runId:'1',attempt:'1',tier:'scout'};
 const manifest={source:identity.source,sha256:'b'.repeat(64)};
 const row={inputSha256:manifest.sha256,targetId:'e:example',counts:{entities:4,buildings:2}};
 const record={version:1,identity,manifest,values:[
  {mixedInputSha256:manifest.sha256,targetId:'e:00000000000000000000000000000002:16713'},
  [{...row,kind:'sparse',layout:'sparse',id:'copy-functional',prefix:0},
   {...row,kind:'mixed-road',layout:'mixed',id:'road-width',prefix:18}]]};
 assert.deepEqual(readReferenceRecord(structuredClone(record),identity,manifest),record.values);
 for(const change of [r=>r.identity.source='other',r=>r.identity.attempt='2',r=>r.identity.runId='2',
  r=>r.manifest.sha256='other',r=>r.values.pop(),r=>r.values[1].reverse(),r=>r.values[0].mixedInputSha256='']){
  const bad=structuredClone(record);change(bad);assert.throws(()=>readReferenceRecord(bad,identity,manifest));
 }
 const run=source=>referenceResult(new Worker(source,{eval:true}),'test');
 assert.deepEqual(await run("require('node:worker_threads').parentPort.postMessage({hash:'expected'});"),{hash:'expected'});
 await assert.rejects(run('process.exit(0);'),/without a result/);
 await assert.rejects(run("require('node:worker_threads').parentPort.postMessage({hash:'expected'});process.exit(1);"),/without a result/);
 await assert.rejects(run("throw Error('reference failed');"),/reference failed/);
 await assert.rejects(buildCurrentReference('unknown'),/Unknown reference task/);
 const worker=new Worker(new URL('../scripts/development/native-current-references.mjs',import.meta.url),{workerData:{kind:'native-current-reference-v1',task:'unknown'}});
 await assert.rejects(referenceResult(worker,'unknown'),/Unknown reference task/);
});

test('RE-09 census separates cancelled runner time and rejects incomplete or mixed successful samples',async()=>{
 const {jobCensus,census}=await import('../scripts/development/royal-express-census.mjs');
 const {mkdtempSync,writeFileSync,rmSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const data=JSON.parse(readFileSync(new URL('../docs/development/metrics/royal-express-re09.json',import.meta.url)));
 const successful=data.runs.filter(r=>r.result==='success');
 assert.equal(successful.length,8);assert.equal(data.runs.length,12);
 assert.equal(successful.flatMap(r=>r.browser.flatMap(b=>b[3])).length,1432);
 const r=successful.at(-1),dir=mkdtempSync(join(tmpdir(),'re09-'));
 const at=sec=>new Date(Date.parse(r.created)+1000*sec).toISOString();
 const run={id:r.id,head_sha:r.source,run_attempt:r.attempt,created_at:r.created,conclusion:r.result,head_branch:'feature/new-world-native-foundation',
  jobs:r.jobs.map(([id,name,s,e,conclusion,steps])=>({id,name,started_at:at(s),completed_at:at(e),conclusion,
   steps:steps.map(([name,x,y,conclusion])=>({name,started_at:at(x),completed_at:at(y),conclusion}))}))};
 // Replay RE-11's runnerless skips alongside the complete RE-14 layout.
 const current=structuredClone(run);
 const {currentBrowserLanes}=await import('../scripts/development/native-current-evidence.mjs');
 const {successorNodeJobs}=await import('../scripts/development/native-successor-regression.mjs');
 const {browserDispatch,browserWaves}=await import('../scripts/development/royal-express-node.mjs');
 const lanes=currentBrowserLanes(),order=browserDispatch(lanes,'scout');
 assert.deepEqual([...order].sort(),[...lanes].sort());
 const {first,later}=browserWaves(lanes,'scout');
 assert.equal(first.length,32);assert.equal(later.length,54);
 assert.deepEqual([...first,...later],order);
 assert.deepEqual(browserWaves([...lanes].reverse(),'scout'),{first,later});
 assert.deepEqual(browserWaves(currentBrowserLanes('grand'),'grand'),{first:currentBrowserLanes('grand'),later:[]});
 for(const name of ['current-blockers-chromium','current-base-chromium','current-editing-chromium',
  'palette-rp10-chromium-sparse','current-playability-chromium-edited-courtyard','current-playability-chromium-connected']){
  assert(first.includes(name),name);
 }
 assert.equal(order[0],'current-imagery-chromium-sparse');
 assert.equal(order.indexOf('current-supplement-chromium-08b'),56);
 assert.throws(()=>browserDispatch(lanes.slice(1),'scout'));
 assert.throws(()=>browserDispatch([...lanes,lanes[0]],'scout'));
 assert.deepEqual(browserDispatch(currentBrowserLanes('grand'),'grand'),currentBrowserLanes('grand'));
 const jobs=successorNodeJobs({tier:'scout',execution:{shards:33,groups:Array.from({length:33},(_,i)=>({shard:i+1}))}});
 const worker=run.jobs.find(j=>j.name.includes('Node (shard'));
 current.jobs=run.jobs.filter(j=>!j.name.includes('Node (shard')&&!j.name.includes('browser witnesses ('));
 const add=(name,overrides={})=>current.jobs.push({...worker,name,id:current.jobs.length+1,...overrides});
 add('Successor scout independent references');
 for(const {shard} of jobs)add('Successor scout Node (shard '+shard+')');
 for(const lane of currentBrowserLanes())add('Successor scout offline browser witnesses ('+lane+')');
 assert.equal(current.jobs.length,122);
 const historical=structuredClone(current);
 const {timingRoster}=await import('../scripts/development/royal-express-timing.mjs');
 for(const lane of Object.keys(timingRoster('studio')).filter(lane=>lane.includes('firefox'))){
  historical.jobs.push({...worker,name:'Successor scout offline browser witnesses ('+lane+')',id:historical.jobs.length+1});
 }
 assert.equal(historical.jobs.length,208);assert(jobCensus(historical).elapsedSec>0);
 const elapsed=jobCensus(current).observedRunnerSec;
 for(const name of ['Build and change-relevant unit checks','Relevant runtime offline browser smoke','Fast change checks complete (not qualification)']){
  add(name,{conclusion:'skipped',steps:[],started_at:null,completed_at:null});
 }
 assert.equal(jobCensus(current).observedRunnerSec,elapsed);
 for(const mutate of [a=>a.pop(),a=>a.at(-1).conclusion='success',a=>a.at(-1).name='unknown',a=>a[2].conclusion='skipped',a=>a.at(-1).steps=worker.steps]){
  const bad=structuredClone(current);mutate(bad.jobs);assert.throws(()=>jobCensus(bad));
 }
 const partial=structuredClone(run);partial.jobs.pop();
 assert.throws(()=>jobCensus(partial));partial.conclusion='cancelled';
 assert.equal(jobCensus(partial).elapsedSec,undefined);
 partial.jobs[0].completed_at=null;assert.equal(jobCensus(partial).unknownJobs,1);
 const put=(k,value)=>writeFileSync(join(dir,k+'.json'),JSON.stringify(value));
 const identity={source:r.source,runId:String(r.id),attempt:String(r.attempt)},manifest={source:r.source,sha256:r.sha256};
 const combined={...identity,manifest,kind:'native-successor-scout-candidate',tier:'scout',
  node:{...identity,manifest,tier:'scout',node:{...identity,shards:16,tests:r.tests,environment:r.environment,
   files:r.node.map(([file,shard,ms,tests])=>({file,shard,ms,tests}))}}};
 try{
  put('run',run);put('combined',combined);
  for(const [lane,durationMs,,groups] of r.browser)put(lane,{...identity,version:1,sha256:r.sha256,lane,durationMs,passed:true,
   groups:groups.map(([engine,name,offsetMs,durationMs])=>({engine,name,offsetMs,durationMs,passed:true}))});
  assert.deepEqual(census([dir]).runs[0],r);
  assert.throws(()=>census([dir,dir]));
  put('combined',{...combined,attempt:'2'});assert.throws(()=>census([dir]));
  combined.node.node.files[0].shard=0;put('combined',combined);assert.throws(()=>census([dir]));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('RV-02 generates only additive fast entries and checks membership, names and deferrals independently',async()=>{
 const {generateCatalog,verifyCatalog}=await import('../scripts/development/velocity-catalog.mjs');
 const file='tests/native-fixture.test.js',prior={version:1,baseline:[file],suites:[{file,fast:['one'],deferred:['slow']}]};
 const original="test('one',()=>{});\ntest('slow',()=>{});\n";
 const source=()=>original+"test('new',()=>{});\n";
 assert.deepEqual(generateCatalog(prior,()=>original),prior);
 const fresh=generateCatalog(prior,source);
 assert.deepEqual(fresh.suites[0].fast,['one','new']);
 verifyCatalog(fresh,prior,source);
 assert.throws(()=>verifyCatalog(prior,prior,source));
 assert.throws(()=>verifyCatalog({...fresh,suites:[]},prior,source));
 const changed=structuredClone(fresh);changed.suites[0].deferred.push(changed.suites[0].fast.pop());
 assert.throws(()=>verifyCatalog(changed,prior,source));
 for(const bad of [original.replace('one','renamed'),original.split('\n')[0],original+original,
  original+"test.skip('skip',()=>{});",original+"test(computed,()=>{});",original+"  test('nested',()=>{});"]){
  assert.throws(()=>generateCatalog(prior,()=>bad));
 }
});
