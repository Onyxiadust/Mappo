// Same-run distribution only. Nothing in the product compiler imports this file.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {appendFileSync, chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync,
  readFileSync, readdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pin = JSON.parse(readFileSync(new URL('../../tests/rdg06b/reference.json',import.meta.url)));
const editor = 'MappoStudio-'+pin.milestone+'.html';
const files = {history:['history.br'], preview:[editor,'receipt.json']};
const exec = (cmd,...args) => execFileSync(cmd,args,{encoding:'utf8'}).trim();

function regular(path) {
  assert(lstatSync(path).isFile(),'Expected regular file '+path);
  return readFileSync(path);
}

export function verifyPreview(folder, root) {
  const bytes = regular(join(folder,editor));
  const receipt = JSON.parse(regular(join(folder,'receipt.json')));
  assert.equal(bytes.length,pin.bytes,'Editor length');
  assert.equal(sha(bytes),pin.sha256,'Editor digest');
  for (const field of ['bytes','sha256','milestone']) assert.equal(receipt[field],pin[field],field);
  assert.equal(receipt.isolation.htmlInputs,0);
  assert.equal(receipt.isolation.readOnly,true);
  for (const section of ['inputs','tooling']) {
    const rows = Object.entries(receipt[section]);
    assert(rows.length,'Missing '+section);
    for (const [path,digest] of rows) {
      assert(/^(src\/(native|consolidation)|scripts\/development)\/[\w./-]+$/.test(path) &&
        !path.split('/').some(part=>!part || part==='.' || part==='..'),'Invalid input path');
      assert.equal(sha(regular(join(root,path))),digest,path);
    }
  }
}

// The workflow passes the seal through job outputs, separately from the files.
// A failed dependent job reuses its producer's attempt, never another run.
export function seal(folder, identity) {
  const names = files[identity.kind];
  assert(lstatSync(folder).isDirectory());
  assert.deepEqual(readdirSync(folder).sort(),names,'Unexpected artifact contents');
  const payload = names.map(name=>[name,sha(regular(join(folder,name)))]);
  return sha(JSON.stringify({version:1,...identity,payload}));
}

export function identity(kind, env, toolchain, producing) {
  assert(Object.hasOwn(files,kind));
  const {GITHUB_SHA:source,GITHUB_RUN_ID:run,GITHUB_RUN_ATTEMPT:attempt} = env;
  const producer = producing ? attempt : env.MAPPO_PRODUCER_ATTEMPT;
  assert(/^[0-9a-f]{40}$/.test(source),'Invalid source');
  for (const id of [run,producer,attempt]) assert(/^[1-9]\d*$/.test(id) && Number.isSafeInteger(+id),'Invalid run or attempt');
  assert(+producer <= +attempt,'Future producer');
  return {source,run,producer,kind,toolchain};
}

function runtime(kind) {
  const tools = {platform:process.platform,arch:process.arch,node:process.version,npm:exec('npm','--version')};
  if (kind === 'history') tools.python=exec(process.env.PYTHON || 'python3','--version');
  return tools;
}

async function main([mode,kind,folder,...extra]) {
  assert(['publish','restore'].includes(mode) && !!folder && !extra.length);
  const publish = mode === 'publish';
  const env = process.env;
  const context = identity(kind,env,runtime(kind),publish);
  assert.equal(exec('git','rev-parse','HEAD'),context.source,'Wrong checkout');
  exec('git','diff','--quiet','HEAD','--');
  if (publish) {
    assert(!existsSync(folder),'Use a fresh staging directory');
    mkdirSync(folder,{recursive:true});
    if (kind === 'history') (await import('./frozen-history.mjs')).packHistory('artifacts/rrs',join(folder,'history.br'));
    else {
      const built = 'artifacts/preview';
      for (const name of files.preview) copyFileSync(join(built,name),join(folder,name));
      verifyPreview(folder,'.');
    }
    const digest = seal(folder,context);
    const name = ['rdg05',kind,context.toolchain.node,context.run,context.producer].join('-');
    appendFileSync(env.GITHUB_OUTPUT,'artifact='+name+'\nattempt='+context.producer+'\ndigest='+digest+'\n');
  } else {
    assert.equal(seal(folder,context),env.MAPPO_ARTIFACT_DIGEST,'Source, run, producer, toolchain or artifact changed');
    if (kind === 'history') (await import('./frozen-history.mjs')).unpackHistory(join(folder,'history.br'),'artifacts/rrs');
    else verifyPreview(folder,'.');
    for (const name of files[kind]) chmodSync(join(folder,name),0o444);
  }
  console.log('Verified',kind,context.source,'run',context.run,'producer',context.producer,context.toolchain);
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await main(process.argv.slice(2));
