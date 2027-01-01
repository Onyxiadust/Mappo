// Keep original proof files immutable. Bind the actual execution to the original
// plan separately, before letting the existing domain validators see any file.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {appendFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {join, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {selectRetryJobs} from './native-retry-jobs.mjs';
import {RUNTIME_FILE, verifyNativeRuntime, verifyRuntimeReceipt} from './native-browser-runtime.mjs';
import {timingRoster} from './royal-express-timing.mjs';

const sidecar = 'rdg-proof.json';
const preview = 'artifacts/native-preview';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const output = (key, value) => appendFileSync(process.env.GITHUB_OUTPUT, key+'='+JSON.stringify(value)+'\n');
const write = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2)+'\n', {flag:'wx'});
const number = value => {
  assert(/^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)), 'Invalid attempt');
  return Number(value);
};

export function readPlans(dir, {source, runId, planAttempt}) {
  const files = [];
  function read(name) {
    const bytes = readFileSync(join(dir, name));
    const plan = JSON.parse(bytes);
    assert.equal(plan.version, 2, 'Unexpected native plan version');
    assert.equal(plan.source, source);
    assert.equal(plan.runId, runId);
    assert.equal(plan.attempt, String(planAttempt));
    files.push([name, sha(bytes)]);
    return plan;
  }
  const route = read('native-fast-plan.json');
  assert(['fast','complete'].includes(route.mode));
  verifyNativeRuntime(route.runtime);
  const plan = route.mode === 'complete' ? read('successor-plan.json') : route;
  if (route.mode === 'complete') {
    verifyNativeRuntime(plan.browser.runtime);
    checkBrowserLanes(plan.tier, plan.browser.lanes);
  } else {
    assert.equal(typeof route.browser, 'boolean');
  }
  return {plan, digest:sha(JSON.stringify(files))};
}

function runner() {
  const {RUNNER_OS, RUNNER_ARCH, ImageOS, ImageVersion} = process.env;
  // Windows installs npm.cmd. Ask the same package manager on PATH for its
  // version without opening a terminal or interpreting any caller input.
  const npm = process.platform === 'win32'
    ? execFileSync('cmd.exe', ['/d','/s','/c','npm --version'], {encoding:'utf8', windowsHide:true})
    : execFileSync('npm', ['--version'], {encoding:'utf8'});
  return {os:RUNNER_OS, arch:RUNNER_ARCH, image:ImageOS, revision:ImageVersion, node:process.version,
    npm:npm.trim()};
}

export function checkRunner(actual, planned) {
  for (const key of ['os','arch','image','revision','node','npm']) {
    assert(actual[key]?.trim(), 'Missing runner fingerprint. Rerun the full plan.');
  }
  assert.deepEqual(actual, planned, 'Runner changed. Rerun the full plan.');
}

function buildIdentity(source) {
  // The normal standalone verifier independently rebuilds the source in each job.
  const manifest = json(preview+'/manifest.json');
  assert.equal(manifest.source, source);
  assert.equal(manifest.sha256, sha(readFileSync(preview+'/mappo-new-world.html')));
  return manifest.sha256;
}

function inventory(root) {
  assert(lstatSync(root).isDirectory());
  const files = [];
  function visit(path) {
    for (const name of readdirSync(join(root,path)).sort()) {
      if (!path && name === sidecar) continue;
      const file = join(path,name);
      const stat = lstatSync(join(root,file));
      if (stat.isDirectory()) visit(file);
      else {
        assert(stat.isFile(), 'Unexpected worker file');
        files.push([file.split(sep).join('/'),sha(readFileSync(join(root,file)))]);
      }
    }
  }
  visit('');
  assert(files.some(([file]) => file !== RUNTIME_FILE), 'Missing worker evidence');
  return sha(JSON.stringify(files));
}

function runtimeFields(dir, context, slot) {
  if (slot !== 'fast-browser' && !slot.startsWith('browser:')) return {};
  const file = join(dir, RUNTIME_FILE);
  assert(lstatSync(file).isFile(), 'Missing Chromium runtime');
  return {runtime:verifyRuntimeReceipt(json(file), context, slot)};
}

export function seal(directory, context, slot) {
  write(join(directory,sidecar), {...context, slot, payload:inventory(directory), ...runtimeFields(directory, context, slot)});
}

function checkBrowserLanes(tier, lanes) {
  assert(['grand','scout'].includes(tier));
  const required = tier === 'grand' ? ['chromium-core','chromium-large'] : Object.keys(timingRoster());
  assert.deepEqual([...lanes].sort(), required.sort(), 'Wrong native browser inventory');
}

// Derive the expected set from the pinned plan, never from uploaded filenames.
export function workers(plan, lanes) {
  if (plan.mode === 'fast') {
    assert.equal(typeof plan.browser, 'boolean');
    assert(!lanes || lanes.length === 0, 'Unexpected Fast lane matrix');
    const jobs = [{slot:'fast-node', name:'Build and change-relevant unit checks'}];
    if (plan.browser) jobs.push({slot:'fast-browser', name:'Relevant runtime offline browser smoke'});
    return jobs;
  }
  const {tier} = plan;
  checkBrowserLanes(tier, lanes);
  if (plan.browser) assert.deepEqual(plan.browser.lanes, lanes, 'Browser plan changed');
  const jobs = plan.execution.groups.map(({shard}) => ({
    slot:'node:'+shard, name:'Successor '+tier+' Node (shard '+shard+')'
  }));
  for (const lane of lanes) jobs.push({
    slot:'browser:'+lane, name:'Successor '+tier+' offline browser witnesses ('+lane+')'
  });
  if (tier === 'scout') jobs.push({slot:'references',name:'Successor scout independent references'});
  return jobs;
}

function paths(root, slot, runId, planAttempt, attempt) {
  const [kind, key] = slot.split(':');
  const prefix = kind === 'node' ? 'successor-report' : kind === 'browser' ? 'successor-browser' : kind;
  const artifact = [prefix, runId, attempt, key].filter(Boolean).join('-');
  const dest = kind === 'node' ? 'successor-reports' : kind === 'browser' ?
    'browser-workers/successor-browser-'+runId+'-'+planAttempt+'-'+key : kind;
  return {artifact, dir:join(root,'rdg-inbox',artifact), dest:join(root,dest)};
}

export function stage({root, context, jobs, pages, reference, record}) {
  const {source, runId, planAttempt, executionAttempt, planner, environment} = context;
  assert.equal(context.version, 2, 'Unexpected proof version');
  const retry = executionAttempt !== planAttempt;
  const names = jobs.map(job => job.name);
  assert(jobs.length && new Set(names).size === jobs.length);
  assert.equal(new Set(jobs.map(job => job.slot)).size, jobs.length);
  if (retry) checkRunner(environment, planner);
  const results = retry && selectRetryJobs({source,runId,planAttempt,executionAttempt,pages,names});
  const selected = [], moves = [], accepted = new Set();
  for (const {name,slot} of jobs) {
    const {attempt,id} = retry ? results.get(name) : {attempt:executionAttempt};
    const expected = {...context, executionAttempt:attempt, slot};
    if (slot === 'references') {
      assert(record && reference, 'Missing independent reference proof');
      expected.payload = sha(record);
      if (retry) checkRunner(reference.environment, planner);
      assert.deepEqual(reference, {...expected, environment:reference.environment});
      selected.push({name,id,...reference});
      continue;
    }
    const {artifact, dir, dest} = paths(root,slot,runId,planAttempt,attempt);
    assert(lstatSync(join(dir,sidecar)).isFile(), 'Invalid receipt');
    const receipt = json(join(dir,sidecar));
    if (retry) checkRunner(receipt.environment, planner);
    const runtime = runtimeFields(dir, expected, slot);
    assert.deepEqual(receipt, {...expected, environment:receipt.environment, payload:inventory(dir), ...runtime}, artifact);
    selected.push({name,id,artifact,...receipt});
    accepted.add(artifact);
    // A separate directory per browser lane is required by the strict verifier.
    // Moving the original files locally leaves the uploaded diagnostics untouched.
    assert(!existsSync(dest), 'Stale staging directory');
    const files = readdirSync(dir).filter(file => file !== sidecar);
    if (slot.startsWith('node:')) assert.deepEqual(files,['successor-'+slot.slice(5)+'.json']);
    if (slot === 'fast-node') assert.deepEqual(files,['native-fast-node.json']);
    moves.push({dir,dest,files});
  }
  // Old diagnostics may exist, but never hide an unexpected current worker
  // or a newer upload that has not appeared in the jobs API yet.
  const inbox = join(root,'rdg-inbox');
  for (const file of existsSync(inbox) ? readdirSync(inbox) : []) {
    if (accepted.has(file)) continue;
    const match = /^(successor-report|successor-browser|fast-node|fast-browser)-(\d+)-(\d+)(-.*)?$/.exec(file);
    assert(match && match[2] === runId, 'Foreign artifact '+file);
    const previous = number(match[3]);
    if (previous < planAttempt) continue;
    assert(selected.some(row => previous < row.executionAttempt &&
      row.artifact === [match[1],runId,row.executionAttempt].join('-')+(match[4] ?? '')), 'Unexpected artifact '+file);
  }
  for (const {dir,dest,files} of moves) {
    mkdirSync(dest,{recursive:true});
    for (const file of files) renameSync(join(dir,file),join(dest,file));
  }
  return {...context, selected};
}

async function cli([mode, arg]) {
  const env = process.env;
  const {GITHUB_SHA:source, GITHUB_RUN_ID:runId} = env;
  assert(!env.MAPPO_EXECUTION_ATTEMPT, 'Execution receipt must run outside the proof adapter');
  assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),source);
  const executionAttempt = number(env.GITHUB_RUN_ATTEMPT);
  const environment = runner();
  if (mode === 'plan') {
    const planAttempt = executionAttempt;
    const {digest} = readPlans('.', {source,runId,planAttempt});
    output('proof', {version:2,source,runId,planAttempt,digest,planner:environment});
    output('plan_attempt',planAttempt);
    return;
  }
  const proof = JSON.parse(env.MAPPO_PLAN_PROOF);
  assert.equal(proof.version, 2);
  assert.equal(proof.source, source);
  assert.equal(proof.runId, runId);
  assert.equal(proof.planAttempt,number(env.MAPPO_PLAN_ATTEMPT));
  assert(proof.planAttempt <= executionAttempt);
  if (proof.planAttempt !== executionAttempt) checkRunner(environment, proof.planner);
  const context = {...proof,executionAttempt,environment,build:buildIdentity(source)};
  if (mode === 'references') {
    assert(env.MAPPO_REFERENCE_RECORD);
    output('receipt',{...context,slot:mode,payload:sha(env.MAPPO_REFERENCE_RECORD)});
    return;
  }
  if (mode === 'seal') {
    const {MAPPO_BROWSER_LANE:lane, MAPPO_SUCCESSOR_TIER:tier} = env;
    if (arg === 'browser' || arg === 'fast-browser') {
      const dir = tier === 'grand' ? join(preview,'lanes',lane) : preview;
      seal(dir,context,arg === 'browser' ? 'browser:'+lane : arg);
    } else {
      const fast = arg === 'fast-node';
      if (!fast) number(arg);
      const file = fast ? 'native-fast-node.json' : 'successor-'+arg+'.json';
      mkdirSync('rdg-node');
      renameSync(file,join('rdg-node',file));
      seal('rdg-node',context,fast ? arg : 'node:'+arg);
    }
    return;
  }
  assert.equal(mode,'stage');
  const {plan,digest} = readPlans(arg,proof);
  assert.equal(digest,proof.digest,'Plan bytes changed');
  const lanes = plan.mode === 'fast' ? [] : (await import('./native-current-evidence.mjs')).currentBrowserLanes(plan.tier);
  const retry = proof.planAttempt !== executionAttempt;
  const report = stage({root:'.', context, jobs:workers(plan,lanes),
    pages:retry ? json(join(env.RUNNER_TEMP,'rdg-jobs.json')) : undefined,
    record:env.MAPPO_REFERENCE_RECORD, reference:env.MAPPO_REFERENCE_PROOF && JSON.parse(env.MAPPO_REFERENCE_PROOF)});
  write('retry-evidence.json',report);
  console.log('Verified '+report.selected.length+' job receipts for plan '+proof.planAttempt+' on attempt '+executionAttempt);
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await cli(process.argv.slice(2));
