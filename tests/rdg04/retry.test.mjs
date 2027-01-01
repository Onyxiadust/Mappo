import {timingRoster} from '../../scripts/development/royal-express-timing.mjs';
import {NATIVE_BROWSER, RUNTIME_FILE} from '../../scripts/development/native-browser-runtime.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import test from 'node:test';
import {checkRunner, readPlans, seal, stage, workers} from '../../scripts/development/native-retry.mjs';

const sha = data => createHash('sha256').update(data).digest('hex');
const runner = {os:'Linux', arch:'X64', image:'ubuntu24', revision:'20261201.1', node:'v22.23.5', npm:'10.9.9'};
const identity = {source:'b'.repeat(40), runId:'8123', planAttempt:1};
const plan = {version:2, runtime:NATIVE_BROWSER, source:identity.source, runId:identity.runId, attempt:'1'};
const fast = {mode:'fast', browser:true};
const scoutLanes = Object.keys(timingRoster());
const grandLanes = ['chromium-core','chromium-large'];
const scout = {tier:'scout', browser:{runtime:NATIVE_BROWSER, lanes:scoutLanes}, execution:{groups:[{shard:1}, {shard:2}]}};
const grand = {tier:'grand', browser:{runtime:NATIVE_BROWSER, lanes:grandLanes}, execution:{groups:[{shard:1}]}};
const directory = t => {
  const dir = mkdtempSync(join(tmpdir(), 'rdg04-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  return dir;
};
const read = path => readFileSync(path, 'utf8');

// The ordered attempts come from the job history, independently of artifact names.
function fixture(t, jobs, attempts, planAttempt = 1) {
  const context = {...identity, version:2, planAttempt, executionAttempt:3, planner:runner,
    environment:runner, digest:sha('verified plan'), build:sha('verified build')};
  const rows = [{name:'Plan exact native qualification'}, ...jobs].map(({name}, i) => ({
    name, id:100+i, run_id:Number(identity.runId), head_sha:identity.source, run_attempt:i ? attempts[i-1] : planAttempt,
    status:'completed', conclusion:'success'
  }));
  return {root:directory(t), context, jobs, pages:[{total_count:rows.length, jobs:rows}]};
}

function upload({root, context}, artifact, slot, attempt, file, changes = {}) {
  const dir = join(root, 'rdg-inbox', artifact);
  mkdirSync(dirname(join(dir, file)), {recursive:true});
  writeFileSync(join(dir, file), slot+' evidence\n');
  if (slot === 'fast-browser' || slot.startsWith('browser:')) {
    const {source, build, runId, planAttempt, digest} = context;
    const runtime = {version:1, runtime:NATIVE_BROWSER, slot, source, build, runId, planAttempt,
      executionAttempt:attempt, digest};
    writeFileSync(join(dir, RUNTIME_FILE), JSON.stringify(runtime));
  }
  seal(dir, {...context, executionAttempt:attempt, ...changes}, slot);
  return dir;
}

function addReferences(input, attempt) {
  input.record = '{"attempt":"1","independent":true}';
  input.reference = {...input.context, executionAttempt:attempt, slot:'references', payload:sha(input.record)};
}

test('RDG-04 binds the exact bytes of the Fast route and, for Complete, the independent successor plan', t => {
  const root = directory(t);
  const route = 'native-fast-plan.json', successor = 'successor-plan.json';
  const write = (name, data) => writeFileSync(join(root, name), JSON.stringify(data));
  const digest = names => sha(JSON.stringify(names.map(name => [name, sha(read(join(root, name)))])));
  write(route, {...plan, ...fast});
  assert.deepEqual(readPlans(root, identity), {plan:{...plan,...fast}, digest:digest([route])});
  write(route, {...plan, mode:'complete'});
  assert.throws(() => readPlans(root, identity), /ENOENT/);
  write(successor, {...plan, ...scout});
  const original = readPlans(root, identity);
  assert.deepEqual(original, {plan:{...plan,...scout}, digest:digest([route, successor])});
  for (const file of [route, successor]) {
    const bytes = read(join(root, file));
    writeFileSync(join(root, file), bytes+'\n');
    assert.notEqual(readPlans(root, identity).digest, original.digest);
    for (const change of [{source:'c'.repeat(40)}, {runId:'8124'}, {attempt:'2'}]) {
      write(file, {...JSON.parse(bytes), ...change});
      assert.throws(() => readPlans(root, identity), assert.AssertionError);
    }
    writeFileSync(join(root, file), bytes);
  }
  write(route, {...plan, mode:'unknown'});
  assert.throws(() => readPlans(root, identity), assert.AssertionError);
});

test('RDG-04 validates every runner component and does not accept a shared missing value', () => {
  checkRunner({...runner}, runner);
  for (const field of Object.keys(runner)) {
    assert.throws(() => checkRunner({...runner, [field]:'different'}, runner), /Runner changed/);
    const blank = {...runner, [field]:' '};
    assert.throws(() => checkRunner(blank, blank), /Missing runner/);
  }
});

test('RDG-04 stages mixed Scout attempts under the original plan without changing worker bytes', t => {
  // Exercise a representative subset only after checking the complete roster.
  const jobs = workers(scout, scoutLanes).filter(({slot})=>!slot.startsWith('browser:')||slot==='browser:scout');
  assert.deepEqual(jobs, [
    {slot:'node:1', name:'Successor scout Node (shard 1)'},
    {slot:'node:2', name:'Successor scout Node (shard 2)'},
    {slot:'browser:scout', name:'Successor scout offline browser witnesses (scout)'},
    {slot:'references', name:'Successor scout independent references'}
  ]);
  const input = fixture(t, jobs, [1,3,2,1]);
  const first = upload(input, 'successor-report-8123-1-1', 'node:1', 1, 'successor-1.json');
  upload(input, 'successor-report-8123-3-2', 'node:2', 3, 'successor-2.json');
  const old = upload(input, 'successor-browser-8123-1-scout', 'browser:scout', 1, 'failed.log');
  upload(input, 'successor-browser-8123-2-scout', 'browser:scout', 2, 'nested/report.json');
  addReferences(input, 1);
  const report = stage(input);
  assert.deepEqual(report.selected.map(row => [row.id, row.executionAttempt, row.artifact]), [
    ['101', 1, 'successor-report-8123-1-1'], ['102', 3, 'successor-report-8123-3-2'],
    ['103', 2, 'successor-browser-8123-2-scout'], ['104', 1, undefined]
  ]);
  assert(report.selected.every(row => row.planAttempt === 1 && row.build === input.context.build));
  assert.equal(report.selected[3].payload, sha(input.record));
  assert.deepEqual(readdirSync(join(input.root, 'successor-reports')).sort(), ['successor-1.json','successor-2.json']);
  assert.equal(read(join(input.root, 'successor-reports/successor-2.json')), 'node:2 evidence\n');
  assert.equal(read(join(input.root, 'browser-workers/successor-browser-8123-1-scout/nested/report.json')), 'browser:scout evidence\n');
  assert.deepEqual(readdirSync(first), ['rdg-proof.json']);
  assert(existsSync(join(old, 'failed.log')));
});

test('RDG-04 a Grand rerun-all uses only current artifacts and needs no prior jobs API or Scout references', t => {
  const jobs = workers(grand, grandLanes);
  assert.deepEqual(jobs, [
    {slot:'node:1', name:'Successor grand Node (shard 1)'},
    {slot:'browser:chromium-core', name:'Successor grand offline browser witnesses (chromium-core)'},
    {slot:'browser:chromium-large', name:'Successor grand offline browser witnesses (chromium-large)'}
  ]);
  const input = fixture(t, jobs, [3,3,3], 3);
  delete input.pages;
  upload(input, 'successor-report-8123-1-1', 'node:1', 1, 'successor-1.json', {planAttempt:1});
  assert.throws(() => stage(input), /ENOENT/);
  upload(input, 'successor-report-8123-3-1', 'node:1', 3, 'successor-1.json');
  upload(input, 'successor-browser-8123-3-chromium-core', 'browser:chromium-core', 3, 'lane.json');
  assert.throws(() => stage(input), /chromium-large/);
  upload(input, 'successor-browser-8123-3-chromium-large', 'browser:chromium-large', 3, 'lane.json');
  assert.deepEqual(stage(input).selected.map(row => row.executionAttempt), [3,3,3]);
  assert(existsSync(join(input.root, 'browser-workers/successor-browser-8123-3-chromium-core/lane.json')));
});

test('RDG-04 Fast plans require exactly their planned jobs and cannot substitute an older smoke artifact', t => {
  const jobs = workers(fast);
  assert.deepEqual(jobs, [
    {slot:'fast-node', name:'Build and change-relevant unit checks'},
    {slot:'fast-browser', name:'Relevant runtime offline browser smoke'}
  ]);
  const nodeOnly = workers({...fast, browser:false});
  assert.deepEqual(nodeOnly, jobs.slice(0,1));
  const small = fixture(t, nodeOnly, [1]);
  upload(small, 'fast-node-8123-1', 'fast-node', 1, 'native-fast-node.json');
  assert.equal(stage(small).selected.length, 1);
  for (const missing of [true, false]) {
    const input = fixture(t, jobs, [1,3]);
    upload(input, 'fast-node-8123-1', 'fast-node', 1, 'native-fast-node.json');
    upload(input, 'fast-browser-8123-1', 'fast-browser', 1, 'browser-scout-evidence.json');
    if (missing) {
      assert.throws(() => stage(input), /fast-browser-8123-3/);
    } else {
      upload(input, 'fast-browser-8123-3', 'fast-browser', 3, 'browser-scout-evidence.json');
      assert.deepEqual(stage(input).selected.map(row => row.executionAttempt), [1,3]);
      assert.equal(read(join(input.root, 'fast-browser/browser-scout-evidence.json')), 'fast-browser evidence\n');
    }
  }
});

test('RDG-04 rejects an invalid receipt even when the artifact name and job history match', t => {
  const jobs = workers({...fast, browser:false});
  for (const changes of [{version:1}, {source:'0'.repeat(40)}, {runId:'9999'}, {planAttempt:2},
    {executionAttempt:3}, {digest:sha('different plan')}, {build:sha('different build')},
    {planner:{...runner, revision:'old'}}, {unexpected:'extra'}]) {
    const input = fixture(t, jobs, [2]);
    upload(input, 'fast-node-8123-2', 'fast-node', 2, 'native-fast-node.json', changes);
    assert.throws(() => stage(input), /fast-node-8123-2/);
  }
  const wrongSlot = fixture(t, jobs, [2]);
  upload(wrongSlot, 'fast-node-8123-2', 'fast-browser', 2, 'native-fast-node.json');
  assert.throws(() => stage(wrongSlot), /fast-node-8123-2/);
  const wrongShard = fixture(t, workers(grand, grandLanes).slice(0,1), [2]);
  upload(wrongShard, 'successor-report-8123-2-1', 'node:1', 2, 'successor-2.json');
  assert.throws(() => stage(wrongShard), /successor-1.json/);
});

test('RDG-04 detects missing, edited, added and renamed files after sealing nested evidence', t => {
  for (const change of ['no receipt','bad receipt','deleted','edited','added','renamed']) {
    const input = fixture(t, workers(fast).slice(1), [2]);
    const dir = upload(input, 'fast-browser-8123-2', 'fast-browser', 2, 'nested/report.json');
    const file = join(dir, 'nested/report.json'), proof = join(dir, 'rdg-proof.json');
    assert.equal(JSON.parse(read(proof)).payload, sha(JSON.stringify([
      [RUNTIME_FILE, sha(read(join(dir, RUNTIME_FILE)))], ['nested/report.json', sha(read(file))]
    ])));
    if (change === 'no receipt') rmSync(proof);
    if (change === 'bad receipt') writeFileSync(proof, '{');
    if (change === 'edited') writeFileSync(file, 'different');
    if (change === 'added' || change === 'renamed') writeFileSync(join(dir, 'new.json'), read(file));
    if (change === 'deleted' || change === 'renamed') rmSync(file);
    assert.throws(() => stage(input), /ENOENT|JSON|Missing worker evidence|fast-browser-8123-2/);
    assert(!existsSync(join(input.root, 'fast-browser')));
  }
});

test('RDG-04 refuses to seal empty evidence, symbolic links or an existing receipt', t => {
  const input = fixture(t, workers(fast), [1,2]);
  const empty = directory(t);
  assert.throws(() => seal(empty, input.context, 'fast-node'), /Missing worker evidence/);
  const dir = upload(input, 'fast-node-8123-1', 'fast-node', 1, 'native-fast-node.json');
  assert.throws(() => seal(dir, input.context, 'fast-node'), /EEXIST/);
  // A Windows junction exercises the same lstat guard without Developer Mode.
  if (process.platform === 'win32') symlinkSync(dir, join(empty,'link'), 'junction');
  else symlinkSync(join(dir, 'native-fast-node.json'), join(empty, 'link.json'));
  assert.throws(() => seal(empty, input.context, 'fast-node'), /Unexpected worker file/);
});

test('RDG-04 retries verify the reducer, worker and reference environments independently', t => {
  const different = {...runner, revision:'other'};
  for (const role of ['reducer','worker','references']) {
    const jobs = role === 'references' ? workers(scout, scoutLanes).slice(-1) : workers(fast).slice(0,1);
    const input = fixture(t, jobs, [1]);
    if (role === 'references') {
      addReferences(input, 1);
      input.reference.environment = different;
    } else {
      upload(input, 'fast-node-8123-1', 'fast-node', 1, 'native-fast-node.json',
        role === 'worker' ? {environment:different} : {});
      if (role === 'reducer') input.context.environment = different;
    }
    assert.throws(() => stage(input), /Runner changed/);
  }
});

test('RDG-04 Scout references require the exact record, build, plan and latest job attempt', t => {
  const input = fixture(t, workers(scout, scoutLanes).slice(-1), [3]);
  addReferences(input, 3);
  assert.equal(stage(input).selected[0].executionAttempt, 3);
  for (const record of [undefined, '', input.record+' ']) {
    assert.throws(() => stage({...input, record}), assert.AssertionError);
  }
  assert.throws(() => stage({...input, reference:undefined}), /Missing independent reference/);
  for (const changes of [{executionAttempt:1}, {slot:'node:1'}, {build:sha('wrong')}, {digest:sha('wrong')}]) {
    assert.throws(() => stage({...input, reference:{...input.reference, ...changes}}), assert.AssertionError);
  }
});

test('RDG-04 rejects stray or newer uploads before moving any verified evidence', t => {
  for (const extra of ['fast-node-8123-3','fast-node-8123-2-other','fast-node-8124-2']) {
    const input = fixture(t, workers({...fast,browser:false}), [2]);
    const dir = upload(input, 'fast-node-8123-2', 'fast-node', 2, 'native-fast-node.json');
    upload(input, extra, 'fast-node', 3, 'native-fast-node.json');
    assert.throws(() => stage(input), /artifact/);
    assert(existsSync(join(dir,'native-fast-node.json')));
    assert(!existsSync(join(input.root,'fast-node')));
  }
});

test('RDG-04 current plans require the exact Chromium matrix and pinned runtime', t => {
  for (const [definition, lanes] of [[scout,scoutLanes],[grand,grandLanes]]) {
    const current = workers(definition, lanes);
    assert.equal(current.filter(row=>row.slot.startsWith('browser:')).length, lanes.length);
    for (const invalid of [[], lanes.slice(1), [...lanes,lanes[0]], [...lanes,'scout-firefox'], ['webkit',...lanes.slice(1)]]) {
      assert.throws(() => workers(definition,invalid), /inventory/);
    }
  }
  const root = directory(t);
  for (const change of [{version:1}, {runtime:undefined}, {runtime:{...NATIVE_BROWSER,engine:'firefox'}},
    {runtime:{...NATIVE_BROWSER,browserVersion:'141.0.7390.38'}}, {browser:'true'}]) {
    writeFileSync(join(root,'native-fast-plan.json'), JSON.stringify({...plan,...fast,...change}));
    assert.throws(() => readPlans(root,identity), assert.AssertionError);
  }
});

test('RDG-04 binds the actual browser version to each execution, plan and artifact', t => {
  for (const change of [null, {version:0}, {runtime:{...NATIVE_BROWSER,engine:'firefox'}},
    {runtime:{...NATIVE_BROWSER,browserVersion:'141.0.7390.36'}}, {runtime:{...NATIVE_BROWSER,revision:'1195'}},
    {runtime:{...NATIVE_BROWSER,playwright:'1.56.0'}}, {source:'c'.repeat(40)}, {build:sha('other')},
    {runId:'1'}, {planAttempt:2}, {executionAttempt:1}, {digest:sha('different')}, {slot:'browser:scout'},
    {extra:true}, {skipped:true}, {todo:true}]) {
    const input = fixture(t, workers(fast).slice(1), [2]);
    const dir = upload(input, 'fast-browser-8123-2', 'fast-browser', 2, 'browser-scout-evidence.json');
    const file = join(dir,RUNTIME_FILE);
    if (change === null) rmSync(file);
    else writeFileSync(file, JSON.stringify({...JSON.parse(read(file)),...change}));
    assert.throws(() => stage(input), /ENOENT|Chromium runtime receipt/);
    assert(!existsSync(join(input.root,'fast-browser')));
  }
});
