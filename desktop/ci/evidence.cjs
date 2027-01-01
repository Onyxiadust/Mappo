'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {readFileSync,writeFileSync,appendFileSync} = require('node:fs');
const {join} = require('node:path');
const {digest,editor} = require('../policy.cjs');
const {version,runtime,ffmpeg} = require('../packaging/runtime.cjs');
const {check} = require('./dependencies.cjs');

function results(read) {
  const tap=read('unit.tap');
  const count=key=>{
    const matches=[...tap.matchAll(new RegExp('^# '+key+' ([0-9]+)$','gm'))];
    assert.equal(matches.length,1,key);
    return Number(matches[0][1]);
  };
  const units=count('tests');
  assert(units>=27,'Missing unit coverage');
  assert.equal(units,count('pass'));
  for(const key of ['fail','skipped','cancelled','todo'])assert.equal(count(key),0,key);
  assert.match(read('boot.log'),/^PASS packaged Linux runtime launched a renderer with the expected isolated session$/m);
  const tasks=['first','restore','import','edit','camera','studio','native','guard','compat','reopen','labelGuard','cleanRestart'];
  for(const task of tasks) {
    const lines=read('runs/'+task+'.log').split(/\r?\n/).filter(s=>s.startsWith('SUCCESS '));
    assert.deepEqual(lines,['SUCCESS '+task]);
  }
  assert.match(read('runs/standalone.log'),/^PASS offline standalone Chromium [\d.]+ read the Electron save, edited and saved a changed project$/m);
  return {units,tasks,boot:true,chromiumRoundTrip:true};
}

function mediaEvidence(folder) {
  const pin=ffmpeg('linux');
  for(const runtimeDir of ['host','MappoStudio-linux-x64']){
    assert.equal(digest(readFileSync(join(folder,runtimeDir,pin.member))),pin.librarySha256,
      'Unexpected FFmpeg library in '+runtimeDir);
  }
  return pin;
}

async function report(folder,env) {
  const {identity,seal,verifyPreview}=await import('../../scripts/development/preview-evidence.mjs');
  const exec=(command,...args)=>execFileSync(command,args,{encoding:'utf8'}).trim();
  const context=identity('preview',env,{platform:process.platform,arch:process.arch,
    node:process.version,npm:exec('npm','--version')},false);
  assert.equal(context.source,exec('git','rev-parse','HEAD'));
  exec('git','diff','--quiet','HEAD','--');
  verifyPreview('artifacts/preview','.');
  assert.equal(seal('artifacts/preview',context),env.MAPPO_ARTIFACT_DIGEST);
  const passed=results(file=>readFileSync(join(folder,file),'utf8'));
  const resources=join(folder,'MappoStudio-linux-x64','resources');
  assert.equal(digest(readFileSync(join(resources,editor.filename))),editor.sha256);
  const data={format:1,...context,attempt:env.GITHUB_RUN_ATTEMPT,
    previewDigest:env.MAPPO_ARTIFACT_DIGEST,editor,dependencies:check(),
    electron:version,runtime:runtime('linux'),ffmpeg:mediaEvidence(folder),
    asarSha256:digest(readFileSync(join(resources,'app.asar'))),passed};
  writeFileSync(join(folder,'desktop.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
  if(env.GITHUB_OUTPUT)appendFileSync(env.GITHUB_OUTPUT,'asar='+data.asarSha256+'\n');
  console.log('Verified Linux desktop',JSON.stringify(passed));
}
module.exports={results,mediaEvidence};
if(require.main===module)report(process.argv[2],process.env).catch(e=>{console.error(e);process.exitCode=1});
