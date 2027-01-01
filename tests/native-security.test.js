import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {candidateKinds,credentialKinds,workflowNames,workflowFindings,auditCounts} from '../scripts/development/native-security-sentinel.mjs';
import {plan,assignment,seedFor} from '../scripts/development/royal-inquisition-plan.mjs';
import {mutants} from '../scripts/development/royal-inquisition-mutants.mjs';
test('Royal Guard active draft workflow external actions and browser containers are immutable',async()=>{
 const refs={"checkout":"11d5960a326750d5838078e36cf38b85af677262","setup-node":"49933ea5288caeca8642d1e84afbd3f7d6820020","upload-artifact":"ea165f8d65b6e75b540449e92b4886f43607fa02","download-artifact":"d3f86a106a0bac45b974a628896c90dbdf5c8093"};
 const roster=workflowNames();
 assert.deepEqual(roster,['ci.yml','current-world-census.yml','geography-census.yml','mountain-reclamation.yml',
  'native-preview.yml','native-security-sentinel.yml','native-successor.yml','residential-preview.yml',
  'royal-dispatch.yml','royal-inquisition.yml','royal-oxidation.yml','royal-procession.yml','royal-restoration.yml']);
 for(const name of roster){
  const workflow=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  const actions=[...workflow.matchAll(/\buses:\s*([^\s#]+)/g)].map(m=>m[1]);
  assert(actions.length>0,name);
  for(const action of actions){
   const m=/^actions\/([^@]+)@([0-9a-f]{40})$/.exec(action);
   assert(m&&refs[m[1]]===m[2],name+': unreviewed action '+action);
  }
  if(name==='native-successor.yml'){
   const {createHash}=await import('node:crypto');
   const installer=readFileSync(new URL('../scripts/development/native-browser-install.sh',import.meta.url));
   assert.equal(createHash('sha256').update(installer).digest('hex'),'b8ce914b25ebb7b749220eb933f56efafb8bad192461c6eb6af464be8abe33f4');
   assert(installer.toString().includes('if (( $# )); then'));
   assert.deepEqual(installer.toString().match(/^.*playwright install.*$/gm),['scripts/development/node_modules/.bin/playwright install --only-shell chromium']);
   assert.deepEqual([...installer.toString().matchAll(/^verify_payload (\S+) [a-f0-9]{64}$/gm)].map(m=>m[1]),['chromium_headless_shell-1194','ffmpeg-1011']);
   assert.equal(workflow.split('run: bash scripts/development/native-browser-install.sh').length,3);
   assert.doesNotMatch(workflow,/^\s*container:/m);
  }
  const images=[...workflow.matchAll(/^\s*image:\s*(\S+)/gm)].map(m=>m[1]);
  const imageCount={'native-preview.yml':1,'royal-procession.yml':1,'royal-dispatch.yml':1,'royal-inquisition.yml':2};
  assert.deepEqual(images,Array(imageCount[name]??0).fill('mcr.microsoft.com/playwright:v1.56.1-noble@sha256:f1e7e01021efd65dd1a2c56064be399f3e4de00fd021ac561325f2bfbb2b837a'));
  assert.doesNotMatch(workflow,/\b(?:firefox|webkit)\b/i,name);
 }
});



test('Royal Guard every active CI setup-node step pins and verifies the exact toolchain',()=>{
 for(const [name,count] of [['native-preview.yml',2],['native-successor.yml',8],['native-security-sentinel.yml',1],['royal-procession.yml',1],['royal-dispatch.yml',1],['royal-inquisition.yml',4]]){
  const workflow=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  assert.equal([...workflow.matchAll(/^\s*node-version:\s*'22\.23\.5'\s*$/gm)].length,count,name);
  assert.equal([...workflow.matchAll(/^\s*node-version:/gm)].length,count,name);
  const verified=[...workflow.matchAll(/node-version: '22\.23\.5'\n      - name: Verify qualified Node and npm toolchain\n        run: \|\n          test "\$\(node --version\)" = v22\.23\.5\n          test "\$\(npm --version\)" = 10\.9\.9/g)];
  assert.equal(verified.length,count,name);
 }
 const rox=readFileSync(new URL('../.github/workflows/royal-oxidation.yml',import.meta.url),'utf8');
 assert.equal([...rox.matchAll(/^\s*node-version:/gm)].length,1);
 assert.match(rox,/node-version: '24\.24\.0'\n      - name: Verify qualified Node and npm toolchain\n        run: \|\n          test "\$\(node --version\)" = v24\.24\.0\n          test "\$\(npm --version\)" = 11\.21\.3/);
 assert.doesNotMatch(rox,/^\s*(?:paths|paths-ignore|continue-on-error):/m);
 assert.equal(rox.split("if: steps.route.outputs.selected == 'true'").length-1,5);
 for(const required of ['fetch-depth: 0','node tests/rox01/evidence.mjs route','node tests/rox01/evidence.mjs seal',
  'if-no-files-found: error','rustup toolchain install 1.101.0','--target wasm32-unknown-unknown','npm run verify:trial -- --build',
  'node tests/rox01/replay-port.mjs','bash scripts/development/native-browser-install.sh','npm run test:rox --'])assert(rox.includes(required),required);
});



test('Royal Guard Sentinel recognizes credential patterns without emitting token values',()=>{
 const tokens=[['github-token','gh'+'p_'+'a'.repeat(36)],['aws-access-key','AK'+'IA'+'A'.repeat(16)],['private-key','-----BEGIN '+'PRIVATE KEY-----'],['stripe-live-secret','sk_'+'live_'+'a'.repeat(24)],['openai-project-key','sk-'+'proj-'+'a'.repeat(40)],['slack-token','xox'+'b-'+'a'.repeat(24)],['resend-key','re_'+'a'.repeat(8)+'_'+'b'.repeat(24)]];
 for(const [kind,token] of tokens)assert.deepEqual(credentialKinds(token),[kind]);
 assert.deepEqual(credentialKinds('ordinary documentation and a fake placeholder'),[]);
 const compressed='rox/evidence/recording.jsonl.gz',plain='rust/household-vacancy-rs/cases.jsonl';
 const scan=(file,bytes)=>candidateKinds(file,bytes.length,()=>bytes);
 const large=Buffer.from(' '.repeat(2*1024*1024)+tokens[0][1]);
 assert.deepEqual(scan(plain,large),['github-token']);
 assert.deepEqual(scan(compressed,gzipSync(large)),['github-token']);
 assert.equal(candidateKinds('unrelated.bin',large.length,()=>assert.fail()),null);
 for(const path of [['C:','Users','synthetic','file'].join('\\'),['','home','synthetic','file'].join('/')]){
  assert.deepEqual(scan('rox/kit/input.json.gz',gzipSync(JSON.stringify({path}))),['local-profile']);
 }
 assert.deepEqual(scan(compressed,gzipSync('{"file":"rox/migration/fixture-runner.mjs"}')),[]);
 assert.throws(()=>scan(compressed,Buffer.from('invalid gzip')));
 for(const bad of [0,255])assert.throws(()=>scan(compressed,gzipSync(Buffer.of(bad))));
 assert.throws(()=>candidateKinds(plain,24*1024*1024+1,()=>Buffer.alloc(0)),/Oversize/);
 assert.throws(()=>candidateKinds(plain,5,()=>Buffer.alloc(4)),/Incomplete/);
});

test('Royal Guard Sentinel checks active workflows and fails closed on malformed audit responses',()=>{
 for(const name of workflowNames()){
  const text=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  assert.deepEqual(workflowFindings(text),[],name);
  assert(workflowFindings(text.replace(/actions\/checkout@[a-f0-9]{40}/,'actions/checkout@v4')).includes('unapproved-action-reference'));
  assert(workflowFindings(text.replace('contents: read','contents: write')).includes('non-readonly-permissions'));
  assert(workflowFindings(text.replace('persist-credentials: false','persist-credentials: true')).includes('checkout-credential-persistence'));
 }
 // Block permission declarations must not consume the first read-only entry.
 const base=readFileSync(new URL('../.github/workflows/native-security-sentinel.yml',import.meta.url),'utf8');
 for(const prefix of ['permissions:\n','permissions:  \n','permissions:\r\n'])
  assert.deepEqual(workflowFindings(base.replace('permissions:\n',prefix)),[]);
 for(const value of ['write-all','read-all','{contents: write}','{}'])
  assert(workflowFindings(base.replace('permissions:\n  contents: read','permissions: '+value)).includes('non-readonly-permissions'));
 assert(workflowFindings(base.replace('permissions:\n  contents: read','permissions:\n  contents: write')).includes('non-readonly-permissions'));
 assert(workflowFindings(base.replace('permissions:\n  contents: read','')).includes('non-readonly-permissions'));
 const v={info:0,low:0,moderate:1,high:0,critical:0,total:1};
 const report={auditReportVersion:2,metadata:{vulnerabilities:v}};
 assert.deepEqual(auditCounts(report),v);
 for(const bad of [null,{}, {...report,error:{}},{...report,metadata:{vulnerabilities:{...v,total:0}}}])assert.throws(()=>auditCounts(bad));
});

test('PR 165 checks and manual gates follow the transferred repository',()=>{
 const workflow=name=>readFileSync(new URL('../.github/workflows/'+name+'.yml',import.meta.url),'utf8');
 const repo='Onyxiadust/Mappo';
 const text=workflow('native-successor');
 assert.equal(text.split('gh api repos/'+repo+'/pulls/165 ').length,2);
 assert(text.includes('test "$(git rev-parse HEAD)" = "$GITHUB_SHA"'));
 assert(text.includes('open\\ttrue\\tfeature/new-world-native-foundation\\t%s'));
 const guard="github.repository == '"+repo+"'";
 assert(workflow('native-successor').includes('if: '+guard));
 const gates=workflow('royal-inquisition').split('\n').filter(line=>line.includes('github.repository'));
 assert.equal(gates.length,4);
 for(const gate of gates)for(const check of [guard,"github.actor == 'xbwtyz'","github.triggering_actor == 'xbwtyz'","github.run_attempt == 1","inputs.approval == true"])assert(gate.includes(check),check);
});

test('Royal Inquisition remains owner-dispatched and fail closed before checkout',()=>{
 const text=readFileSync(new URL('../.github/workflows/royal-inquisition.yml',import.meta.url),'utf8');
 const triggers=text.slice(text.indexOf('\non:\n'),text.indexOf('\npermissions:\n'));
 assert.deepEqual([...triggers.matchAll(/^  ([a-z_]+):/gm)].map(m=>m[1]),['workflow_dispatch']);
 for(const fragment of ["github.actor == 'xbwtyz'","github.triggering_actor == 'xbwtyz'","github.run_attempt == 1","inputs.approval == true","github.event_name == 'workflow_dispatch'","environment: royal-inquisition-owner","secrets.ROYAL_INQUISITION_ENABLED","timeout 480s","timeout 180s","timeout 300s","needs.plan.result == 'success'"])assert(text.includes(fragment),fragment);
 assert.deepEqual([...text.matchAll(/^\s*max-parallel: (\d+)$/gm)].map(m=>Number(m[1])),[16,2]);
 assert.equal(plan('deep').browsers.length,2);
 assert(text.indexOf('test "$OWNER_GATE" = enabled')<text.indexOf('uses: actions/checkout@'));
 assert.deepEqual(workflowFindings(text),[]);
});

test('Royal Inquisition exact deterministic independent lane plans',()=>{
 for(const [profile,count,shards,browsers,cases] of [['focused',4,4,1,1],['standard',12,8,2,2],['deep',24,16,2,3]]){
  const p=plan(profile);assert.deepEqual(plan(profile),p);
  assert.equal(p.engine.length,shards);assert.equal(p.browsers.length,browsers);
  assert.deepEqual(p.engine.flatMap(r=>r.cases).sort((a,b)=>a-b),Array.from({length:count},(_,i)=>i));
  assert.equal(new Set(p.engine.flatMap(r=>r.cases.map(seedFor))).size,count);
  assert(p.engine.every(r=>r.cases.length>0));
  assert(p.browsers.every(r=>r.engine==='chromium'&&r.cases.length>0));
  assert.deepEqual(p.browsers.flatMap(r=>r.cases).sort((a,b)=>a-b),Array.from({length:cases},(_,i)=>i));
  for(const lane of p.browsers)assert.deepEqual(assignment(profile,'browser',String(lane.lane)),lane);
  assert.throws(()=>assignment(profile,'browser',String(browsers+1)));
  for(const lane of p.engine)assert.deepEqual(assignment(profile,'engine',String(lane.lane)),lane);
  assert.throws(()=>assignment(profile,'engine','0'));
 }
});

test('Royal Heresy mutation manifest is unique and anchored to current production source',()=>{
 assert.equal(mutants.length,9);
 assert.equal(new Set(mutants.map(m=>m.id)).size,mutants.length);
 for(const m of mutants){
  assert(m.path.startsWith('src/native/'));assert.notEqual(m.from,m.to);
  const source=readFileSync(new URL('../'+m.path,import.meta.url),'utf8');
  assert.equal(source.split(m.from).length,2,m.id);
 }
});
