'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const checksum=b=>createHash('sha256').update(b).digest('hex');

// Willowmere exported by the RST-04 wrapper with RL-17. Never open the checked-in
// file for editing. A fresh copy makes unintended writes observable.
module.exports=async ({mode,folder,run,wait,get,click,dialog})=>{
  const bytes=fs.readFileSync(path.join(__dirname,'fixtures/rst04-willowmere.mappo.json'));
  assert.equal(checksum(bytes),'f77f02376d17781f35c829ba1a46e96998e221f2b3d5bd25c9e0df5451232fb1');
  const original=JSON.parse(bytes);
  const old=path.join(folder,'Willowmere old.mappo.json');
  const copy=path.join(folder,'Willowmere 東京.mappo.json');
  const confirm=async()=>{
    const saved=JSON.parse(fs.readFileSync(copy));
    assert.equal(typeof saved.savedAt,typeof original.savedAt);
    assert.deepEqual({...saved,savedAt:original.savedAt},original);
    assert.deepEqual(await get(),original.project);
    assert.deepEqual(fs.readFileSync(old),bytes);
  };
  let source,opens=0,saves=0;
  dialog.showOpenDialog=async()=>{opens++;return {filePaths:[source]}};
  dialog.showSaveDialog=async()=>{saves++;return {filePath:copy}};
  async function open(file){
    source=file;
    const count=opens;
    await click('file');await click('file-open');
    await wait('document.querySelector("#nw-status").textContent.includes("Native archive opened")');
    assert.equal(opens,count+1);
    assert.deepEqual(await get(),original.project);
  }
  if(mode==='reopen'){
    await open(copy);
    await confirm();
    console.log('PASS saved Schema 12 copy survived a fresh process');
    return;
  }
  fs.writeFileSync(old,bytes,{flag:'wx'});
  await open(old);
  await click('file');await click('file-save-as');
  await wait('document.querySelector("#nw-status").textContent.includes("Saved revision")');
  await confirm();
  console.log('PASS older map, appearance, domains, identity and original bytes preserved');
  for(const schemaVersion of [11,13]){
    const bad=path.join(folder,'schema-'+schemaVersion+'.mappo.json');
    const wrong=JSON.stringify({...original,project:{...original.project,schemaVersion}});
    fs.writeFileSync(bad,wrong,{flag:'wx'});
    source=bad;
    const count=opens;
    await run('document.querySelector("#nw-status").textContent="checking input"');
    await click('file');await click('file-open');
    await wait('document.querySelector("#nw-status").textContent!=="checking input" && !document.querySelector("#nw-open").hasAttribute("aria-busy")');
    assert.equal(opens,count+1);
    assert(!await run('document.querySelector("#nw-status").textContent.includes("Native archive opened")'));
    assert.deepEqual(await get(),original.project);
    await click('file');await click('file-save');
    await wait('document.querySelector("#nw-status").textContent.includes("Saved revision")');
    assert.equal(saves,1,'Save lost its destination');
    assert.equal(fs.readFileSync(bad,'utf8'),wrong);
    await confirm();
    console.log('PASS rejected schema',schemaVersion,'without replacing the map or destination');
  }
};
