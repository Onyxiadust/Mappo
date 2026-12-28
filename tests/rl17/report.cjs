'use strict';
const pw=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs'),replay=require('./replay.cjs');
const [file,engine='firefox']=process.argv.slice(2);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const digest=sha(fs.readFileSync(file));
  console.log(engine,b.version(),digest);assert.equal(digest,require('./reference.json').sha256);
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  const faults=[],network=[];
  p.setDefaultTimeout(15000);
  p.on('pageerror',e=>faults.push(e.message));p.on('crash',()=>faults.push('crash'));
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const id=k=>p.locator('#nw-'+k),click=k=>id(k).click(),frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const download=async key=>{
   const wait=p.waitForEvent('download');await click(key);
   const d=await wait;assert(d.suggestedFilename().startsWith(key==='lag-export'?'MappoStudio-diagnostics-':'MappoStudio-bug-report-'));
   return JSON.parse(fs.readFileSync(await d.path()));
  };
  const project=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project);
  const open=async()=>{await click('settings');await click('report-bug');await id('bug').waitFor();};
  await p.evaluate(()=>{
   const d=JSON.parse(Mappo.world.exportArchive());
   d.workspace={schemaVersion:2,view:{fitOnLoad:false,camera:{x:-19,y:-31,zoom:12}}};
   Mappo.world.importArchive({text:JSON.stringify(d),replace:true});
   document.getElementById('nw-auto-commit-gesture').checked=false;
  });
  const before=await project(),m=p.mouse,k=p.keyboard;
  const rect=await id('map').boundingBox(),x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
  await m.click(x,y);await frame();await k.down('q');await m.down();
  await m.move(x+84,y+14,{steps:4});await frame();await m.up();await k.up('q');await frame();
  const msg=await id('status').textContent();
  assert.match(msg,/too close/);assert.deepEqual(await project(),before);
  await open();assert(!await id('bug-history').isChecked());assert(!await id('bug-failure-map').isVisible());
  const safe=await download('bug-download');
  assert(!safe.failedActions&&!safe.archive&&!safe.reproduction);
  assert.doesNotMatch(JSON.stringify(safe),/buildings are too close|Native coordination|e:[a-f0-9]{32}|High Pass/);
  await id('bug-history').check();
  assert((await id('bug-latest').textContent()).includes(msg));
  await id('bug-failure-map').check();await k.press('Escape');await id('bug').waitFor({state:'hidden'});
  const label=await p.evaluate(()=>{
   const id=JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.kind==='building').id;
   const r=Mappo.edit.preview({operation:'building-label',targetId:id,label:'PrivateLater'});
   Mappo.edit.apply(r.reviewId,[id]);return id;
  });
  const after=await project();assert(after.world.entities.find(e=>e.id===label).payload.label==='PrivateLater');
  await open();assert(!await id('bug-history').isChecked());
  await id('bug-actual').fill('Tester note');await id('bug-steps').fill('Q + drag');await id('bug-expected').fill('Building moves');
  await id('bug-history').check();assert.match(await id('bug-latest').textContent(),/map has changed/);
  await id('bug-map').check();await id('bug-failure-map').check();assert(!await id('bug-map').isChecked());
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Unavailable')}}}));
  await click('bug-copy');await id('bug-manual').waitFor();
  assert.match(await id('bug-manual').inputValue(),/Tester note/);
  assert.doesNotMatch(await id('bug-manual').inputValue(),/PrivateLater|High Pass|NO_VERIFIED/);
  const report=await download('bug-download');
  assert.deepEqual(report.feedback,{actual:'Tester note',steps:'Q + drag',expected:'Building moves'});
  const history=report.failedActions;assert.equal(history.entries.length,1);
  const error=history.entries[0],target=error.targets[0];
  assert.equal(error.code,'NO_VERIFIED_CANDIDATE');assert.equal(error.displayMessage,msg);
  assert(error.causes.some(d=>d.code==='GEOMETRIC_CONFLICT'));
  assert.equal(error.request.operation,'translate');assert.equal(target.kind,'building');assert.equal(target.id,error.request.targetId);
  for(const dim of ['x','y'])assert.equal(target.from[dim]+error.request['d'+dim],target.attempted[dim]);
  assert.equal(history.archiveRevision,error.revision);assert.notEqual(history.archiveRevision,history.editorRevision);
  assert.deepEqual(report.archive.project,before);assert.deepEqual(await project(),after);
  assert(!await id('bug-history').isChecked());assert(!await id('bug-failure-map').isChecked());
  console.log('PASS Q-drag, exact rejected action, display message, coordinates, causes, original map after a later edit, one-use consent and copy fallback');
  await replay(b,file,report);
  await click('bug-close');await p.setViewportSize({width:390,height:600});await open();
  assert.equal(await id('bug-actual').inputValue(),'');
  assert(await id('bug').evaluate(d=>d.scrollWidth<=d.clientWidth&&d.clientHeight<=innerHeight));
  await click('bug-close');await p.setViewportSize({width:1366,height:768});
  await click('settings');await p.click('#nw-lag summary');
  const clean=await download('lag-export');assert(!clean.feedback&&!clean.failedActions&&!clean.archive);
  await id('lag-history').check();const historyOnly=await download('lag-export');
  assert(!historyOnly.archive&&!historyOnly.feedback);assert.deepEqual(historyOnly.failedActions.entries,history.entries);
  assert(!await id('lag-history').isChecked());
  await id('lag-history').check();await id('lag-map').check();
  const current=await download('lag-export');
  assert.deepEqual(current.archive.project,after);assert.equal(current.failedActions.archiveRevision,history.editorRevision);
  await assert.rejects(replay(b,file,current),/different revision/);
  console.log('PASS small layout, summary reset, ordinary export, independent consent and wrong-revision refusal');
  const fail=(submit=false)=>p.evaluate(submit=>{
   const id=JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.kind==='building').id;
   const input={operation:'translate-direct',targetId:id,dx:1e8,dy:0};
   for(let i=0;i<13;i++){
    input.dy=i;try{Mappo.edit.preview(input)}catch{}
   }
   input.dy=9999;
   // Force the export attempt before a frame callback can already revoke the old selection.
   if(submit)document.querySelector('#nw-lag-export').click();
  },submit);
  await fail();await id('lag-history').check();
  const bounded=await download('lag-export');assert.equal(bounded.failedActions.entries.length,12);
  assert.equal(bounded.failedActions.entries.at(-1).request.dy,12);
  await id('lag-history').check();await fail(true);
  await id('lag-output').filter({hasText:'changed'}).waitFor();assert(!await id('lag-history').isChecked());
  await id('lag-history').check();await fail();await frame();
  if(await id('lag-history').isChecked())await click('lag-export');
  assert(!await id('lag-history').isChecked());
  console.log('PASS stale permission rejected before and after a frame');
  await click('lag-clear');assert(await id('lag-history').isDisabled());
  await id('lag-enabled').uncheck();await fail();
  const disabled=await download('lag-export');assert(!disabled.failedActions);assert(await id('lag-history').isDisabled());
  assert.doesNotMatch(await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(([k])=>k.startsWith('mappo.royal-watch')))),/Tester note|PrivateLater|failedActions|e:[a-f0-9]{32}/);
  await id('lag-enabled').check();await fail();
  await p.evaluate(()=>Mappo.world.importArchive({text:Mappo.world.exportArchive(),replace:true}));
  await p.evaluate(()=>document.querySelector('#nw-settings-panel').hidePopover());
  await open();assert(await id('bug-history').isDisabled());
  assert.deepEqual(network,[]);assert.deepEqual(faults,[]);
  console.log('PASS bounded history, detached requests, stale consent, Clear, disable, new map and offline privacy');
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1});
