'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [file,engine='firefox',folder='../Examples']=process.argv.slice(2);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  console.log(engine,b.version(),sha(fs.readFileSync(file)));
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  p.setDefaultTimeout(10000);
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  const id=k=>p.locator('#nw-'+k),click=k=>id(k).click();
  const dialog=id('samples'),gallery=async()=>{await click('file');await click('file-samples');await dialog.waitFor();};
  const select=async name=>{await gallery();await dialog.getByRole('button',{name}).click();};
  const world=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project.world);
  const ready=name=>p.waitForFunction(name=>!document.querySelector('#nw-samples').open&&
    !document.querySelector('#nw-replace').open&&document.querySelector('header').innerText.includes(name),name);
  const save=async key=>{
   const event=p.waitForEvent('download');await click(key);
   const download=await event;assert.match(download.suggestedFilename(),/\.mappo\.json$/);
   return JSON.parse(fs.readFileSync(await download.path()));
  };
  const edit=()=>p.evaluate(()=>{
   const id=JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.kind==='building').id;
   const r=Mappo.edit.preview({operation:'building-label',targetId:id,label:'Test cottage'});
   Mappo.edit.apply(r.reviewId,[id]);
   return id;
  });
  const initial=await world();assert.equal(initial.name,'High Pass');assert.equal(await dialog.count(),0);
  await p.setViewportSize({width:390,height:600});await gallery();
  const pics=dialog.locator('img');assert.equal(await pics.count(),4);
  await pics.evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
  assert(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth&&d.clientHeight<innerHeight));
  await p.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
  assert.deepEqual(await world(),initial);
  await p.setViewportSize({width:1366,height:768});
  console.log('PASS lazy gallery, four offline thumbnails, narrow layout and Escape');
  for(const name of ['Willowmere','Cairnwick','Stonefall Crossing','Saltwind Bay']){
   const input=JSON.parse(fs.readFileSync(folder+'/'+name.replaceAll(' ','-')+'.mappo.json'));
   await select(name);await ready(name);
   assert.equal(await id('status').textContent(),'Native archive opened');
   await click('file');const saved=await save('file-save');
   assert.deepEqual(saved.project,input.project);
   assert.deepEqual(saved.workspace.view.camera,input.workspace.view.camera);
   for(const key of ['canvas','palette','requiredDomains'])assert.deepEqual(saved[key],input[key]);
   const target=await edit();
   assert.equal((await world()).entities.find(e=>e.id===target).payload.label,'Test cottage');
   await click('undo');assert.deepEqual(await world(),input.project.world);
   console.log('PASS',name,'saved map and camera, edit and Undo');
  }
  await edit();const edited=await world();
  await select('Willowmere');await click('replace-cancel');assert.deepEqual(await world(),edited);
  await select('Willowmere');assert.deepEqual((await save('replace-save')).project.world,edited);
  assert.deepEqual(await world(),edited);
  await select('Saltwind Bay');await click('replace-discard');await ready('Saltwind Bay');
  assert.deepEqual(await world(),JSON.parse(fs.readFileSync(folder+'/Saltwind-Bay.mappo.json')).project.world);
  await select('Reopen High Pass');await ready('High Pass');assert.deepEqual(await world(),initial);
  console.log('PASS Cancel, Save a copy, discard, pristine reopen and High Pass');
  const picker=p.waitForEvent('filechooser');await click('file');await click('file-open');
  await (await picker).setFiles(folder+'/Stonefall-Crossing.mappo.json');
  await ready('Stonefall Crossing');
  assert((await world()).entities.some(e=>e.kind==='bridgeSpan'));
  assert.deepEqual(errors,[]);
  console.log('PASS standalone Open map and bridge, no browser faults');
 }finally{await b.close();}
})().catch(error=>{console.error(error.stack.slice(0,1000));process.exitCode=1;});
