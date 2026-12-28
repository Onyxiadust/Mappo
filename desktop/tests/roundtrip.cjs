'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium,firefox}=require('playwright');
const [editor,folder]=process.argv.slice(2);
(async()=>{
 const ff=process.argv[4]==='firefox';
 const b=await (ff?firefox:chromium).launch({executablePath:ff?process.env.FIREFOX:process.env.CHROMIUM});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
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
  fs.writeFileSync(path.join(folder,ff?'firefox.json':'browser.json'),updated);
  assert.deepEqual(faults,[]);
  console.log('PASS offline standalone',ff?'Firefox':'Chromium',b.version(),'read the Electron save, edited and saved a changed project');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
