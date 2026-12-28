'use strict';
// Exercise the public, offline UI. Read the API only to check map and history.
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [file,engine='firefox']=process.argv.slice(2);
(async()=>{
 const browser=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  console.log(engine,browser.version(),sha(fs.readFileSync(file)));
  const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
  p.setDefaultTimeout(12000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  const id=name=>p.locator('#nw-'+name),click=name=>id(name).click(),esc=()=>p.keyboard.press('Escape');
  const open=name=>id(name).locator(':scope > summary').click();
  const text=label=>p.getByText(label,{exact:true}).filter({visible:true}).first().click();
  const ready=()=>p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  const state=()=>p.evaluate(()=>JSON.stringify([JSON.parse(Mappo.world.exportArchive()).project,Mappo.edit.history()]));
  const visible=async()=>{
   const ui=await p.locator('body').innerText();
   assert.doesNotMatch(ui,/IndexedDB|API (?:Playground|request)|Workspace|Automatic \(legacy\)|Accepted revision|REVIEW_RETIREMENT|retirements?|[er]:[0-9a-f]{16,}:|access-required|procedural-fallback/i);
   return ui;
  };
  const building=async()=>{
   await p.mouse.click(505,242);
   await id('property-use').waitFor();
  };
  await p.goto(pathToFileURL(file).href);await ready();
  const initial=await state();
  assert.equal(await p.title(),'MappoStudio');
  assert.equal(await id('map').getAttribute('aria-label'),'Editable map');
  assert(await id('undo').isVisible()&&await id('undo').isDisabled());
  await click('map-info');assert.match(await visible(),/Map version 1/);await esc();
  await click('settings');
  for(const s of ['backups','lag','preferences'])await open(s);
  await id('pref-move').waitFor();
  const settings=await visible();
  for(const item of ['Map recovery','No recoverable map','Diagnostics','Hold to move','Controls & shortcuts'])assert(settings.includes(item),item);
  assert(await id('recovery-restore').isDisabled());
  await esc();await click('add');assert.match(await visible(),/Functional building/);await esc();
  await click('file');await click('file-png-open');
  assert.match(await visible(),/Includes all layers at full detail/);await click('png-close');
  assert.equal(await state(),initial);
  console.log('PASS map, settings, recovery, Add, PNG preview and contextual disabled controls');
  await building();assert.match(await visible(),/Property use/);
  const popup=id('editor-card');
  assert.doesNotMatch(await popup.innerText(),/More|Detailed settings|Physical height|Edit entrance|Save as stamp/);
  assert.equal(await popup.getByRole('button',{name:'Review deletion',exact:true}).count(),1);
  for(const cmd of ['api-playground','workspace','groups','land','protections','road-create'])assert.equal(await id('inspector-'+cmd).count(),0,cmd);
  assert.equal(await state(),initial);
  console.log('PASS direct deletion review, no old drawer, unchanged map and history');
  await p.reload();await ready();
  const clean=await state(),review=async()=>{
   await building();await text('Review deletion');await id('diagnostic-objects').waitFor();
   assert(await id('apply').isEnabled()&&await id('cancel').isEnabled());
  };
  await review();await open('review-details');
  assert.match(await visible(),/4 removals/);
  assert.equal(await id('diagnostic-objects').locator('button').count(),2);
  assert.equal(await id('effects').innerText().then(t=>t.match(/Remove ·/g)?.length),4);
  assert(!await id('diagnostic-evidence').isVisible());
  await open('review-evidence');
  const evidence=id('diagnostic-evidence');
  assert.match(await evidence.innerText(),/REVIEW_RETIREMENT/);
  assert.equal(await evidence.locator('li').count(),4);
  await open('review-evidence');await click('cancel');
  assert.equal(await state(),clean);
  console.log('PASS all four removals listed, two map targets, exact evidence, Cancel unchanged');
  await esc();await review();await click('apply');
  const count=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project.world.entities.filter(e=>e.kind==='building').length);
  assert.equal(await count(),78);await click('undo');assert.equal(await count(),79);
  assert.deepEqual(errors,[]);
  console.log('PASS explicit Apply removes one building and Undo restores it, no browser errors');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
