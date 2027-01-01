'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {chromiumExecutable}=require('../../scripts/development/native-browser-policy.mjs');
const [editor,folder,engine='chromium',...extra]=process.argv.slice(2);
assert(engine==='chromium'&&!extra.length,'Expected Chromium for the standalone round trip');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:chromiumExecutable(process.env.CHROMIUM)});
 try{
  assert.equal(b.browserType().name(),'chromium');
  const p=await b.newPage({offline:true,serviceWorkers:'block',viewport:{width:1366,height:768}});
  const faults=[];p.on('pageerror',e=>faults.push(e.message));
  await p.goto(pathToFileURL(editor).href);await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  assert(await p.evaluate(()=>!window.mappoFiles&&!document.getElementById('nw-file-save-as')));
  const content=fs.readFileSync(path.join(folder,'electron.json'));
  await p.locator('#nw-open').setInputFiles({name:'from-electron.mappo.json',mimeType:'application/json',buffer:content});
  await p.waitForFunction(()=>document.querySelector('#nw-status').textContent.includes('Native archive opened'));
  const original=JSON.parse(content);
  assert.deepEqual(await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project),original.project);
  await p.evaluate(()=>{
    const id=JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.kind==='building').id;
    const change=Mappo.edit.preview({operation:'building-label',targetId:id,label:'Browser Cottage'});
    Mappo.edit.apply(change.reviewId,[id]);
  });
  await p.click('#nw-file');
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('#nw-file-save')]);
  const updated=fs.readFileSync(await d.path());assert(JSON.parse(updated).project.world.entities.some(e=>e.payload?.label==='Browser Cottage'));
  fs.writeFileSync(path.join(folder,'browser.json'),updated);
  assert.deepEqual(faults,[]);
  console.log('PASS offline standalone','Chromium',b.version(),'read the Electron save, edited and saved a changed project');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
