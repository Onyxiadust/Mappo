import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwStudioDefaults,nwCurrentTownContract} from '../../src/native/preview-generation.js';
import {NW_MOUNTAIN_DEFAULTS} from '../../src/native/mountains.js';

export function verifyStudioReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['navigation','routing','preservation','replay'])assert.equal(r[k],true,k);
}
export async function qualifyStudioBrowser(browser,engine,directory){
 const {source,sha256}=await verifyNativePreview(),errors=[];
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true});
 page.setDefaultTimeout(150000);
 page.on('pageerror',e=>errors.push(e.message));
 const root=page.locator('#nw-studio'),a=id=>root.locator('#'+id);
 const map=()=>page.evaluate(()=>Mappo.world.getSnapshot().project);
 const show=async key=>{
  await a('studio-'+key).waitFor({state:'visible'});
  assert.equal(await root.locator('.studio-page:visible').count(),1);
  assert.equal(await root.locator('#studio-nav,#studio-domain,[id^="domain-"]').count(),0);
  assert.equal(await a('studio-toggle').getAttribute('aria-controls'),'studio-earth');
 };
 const save=async id=>{
  const [file]=await Promise.all([page.waitForEvent('download'),a(id).click()]);
  return JSON.parse(await readFile(await file.path(),'utf8'));
 };
 const load=async value=>{
  const input=root.locator('.top input[type=file]');
  assert.equal(await input.count(),1);
  await input.setInputFiles({name:'any.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
 };
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const original=await map();
  await page.locator('#nw-generation-studio').click();await show('earth');
  const world=await save('earth-save');assert.equal(world.formatVersion,28);
  assert.equal(await a('earth-build').inputValue(),'5');
  // Test the Studio preview before acceptance. The seed 42 stable and the
  // second settlement are distinct targets on the 1200 x 960 default map.
  const preview=a('earth-map'),selection=a('earth-selection');
  const at=async(x,y)=>{
   const box=await preview.boundingBox(),{width,height}=await preview.evaluate(c=>({width:c.width,height:c.height}));
   const scale=Math.min((width-64)/1200,(height-64)/960);
   const px=box.x+box.width*(.5+x*scale/width),py=box.y+box.height*(.5-y*scale/height);
   await page.mouse.move(px,py);
   assert(await selection.isVisible());
   await page.mouse.click(px,py);
  };
  await at(70,-382);
  assert.match(await selection.textContent(),/^Selected · Building /);
  await at(85,-366);
  assert.match(await selection.textContent(),/^Selected · Settlement 2 /);
  assert.equal(await a('earth-focus').inputValue(),'2');
  assert.deepEqual(await map(),original);
  // RGEO-25: compare the artwork without selection handles or panel text.
  const pixels=()=>preview.evaluate(c=>c.toDataURL());
  const before=await pixels();
  const stageQuarter=async()=>{
   await a('earth-local-density').fill('25');
   await a('earth-local-compare').waitFor({state:'visible'});
   assert.match(await selection.innerText(),/^Proposed/);
   assert(await a('earth-undo-boundary').isHidden());
   assert(await pixels()!==before);
  };
  // Start a road rebuild, cancel it with newer input, and verify that the
  // latest density is the only proposal presented. Keep keyboard control.
  const density=a('earth-local-density'),roads=a('earth-local-roads');
  await roads.fill('80');
  assert(await a('earth-local-apply').isDisabled());
  await a('earth-progress').waitFor({state:'visible'});
  await roads.fill('50');
  await density.focus();
  await density.fill('70');
  await stageQuarter();
  assert.match(await a('earth-local-status').innerText(),/^18 homes/);
  assert(await density.evaluate(el=>el.getRootNode().activeElement===el));
  await a('earth-local-compare').click();
  assert(await pixels()===before);
  await a('earth-local-discard').click();
  assert(await a('earth-undo-boundary').isHidden());
  assert(await pixels()===before);
  await roads.fill('75');
  await a('earth-local-discard').click();
  assert.equal(await roads.inputValue(),'50');
  await stageQuarter();
  await page.keyboard.press('Escape');
  assert(await root.isVisible()&&await a('earth-local-card').isHidden());
  assert(await pixels()===before);
  await a('earth-focus').selectOption('0');
  await at(85,-366);
  await stageQuarter();
  const staged=await pixels();
  await a('earth-local-apply').click();
  assert(await pixels()===staged);
  await a('earth-undo-boundary').click();
  assert(await pixels()===before);
  assert(await a('earth-undo-boundary').isHidden());
  assert.deepEqual(await map(),original);
  await a('earth-focus').selectOption('0');
  assert(await selection.isHidden());
  // RGEO-27/28: each panel starts from the applied draft and accepts only
  // the latest slider value. Compare, discard, replay, apply and undo.
  for(const [kind,x,y,field,value] of [
   ['forest',-50,325,'density','15'],['lake',-335,-320,'size','82'],
   ['river',510,141,'width','92'],['road',347,-321,'width','4']
  ]){
   await at(x,y);
   assert(await a('earth-'+kind+'-fields').isVisible());
   const initial=await pixels(),slider=a('earth-'+kind+'-'+field);
   const originalValue=await slider.inputValue();
   const update=async()=>{
    await slider.focus();
    await slider.fill(kind==='road'?'6':'65');
    await slider.fill(value);
    await a('earth-local-compare').waitFor({state:'visible'});
    assert(await slider.evaluate(el=>el.getRootNode().activeElement===el));
    assert(await a('earth-undo-boundary').isHidden());
    assert.equal(Number(await slider.inputValue()),Number(value));
    return pixels();
   };
   if(kind==='road'){
    await slider.fill('24');
    await a('earth-local-status').filter({hasText:/Preview unavailable/}).waitFor({state:'visible',timeout:15000});
    assert(await a('earth-local-apply').isDisabled());
    assert(await pixels()===initial);
   }
   const proposed=await update();
   assert(proposed!==initial);
   await a('earth-local-compare').click();
   assert(await pixels()===initial);
   await a('earth-local-discard').click();
   assert.equal(await slider.inputValue(),originalValue);
   assert(await update()===proposed);
   await a('earth-local-apply').click();
   assert(await pixels()===proposed);
   await a('earth-undo-boundary').click();
   assert(await pixels()===initial);
   assert(await a('earth-undo-boundary').isHidden());
   assert.deepEqual(await map(),original);
   await a('earth-focus').selectOption('0');
  }
  // RGEO-29: stack edits in one draft. Each automatic preview can reuse
  // its exact previous result without starting a second generation job.
  const network=[
   ['local-density',85,-366,25],['forest-density',-50,325,15],
   ['lake-size',-335,-320,82],['road-width',347,-321,4],['river-width',510,141,92]
  ];
  const overview=await pixels();
  for(const [control,x,y,value] of network){
   await at(x,y);
   const field=a('earth-'+control),start=await field.inputValue();
   await field.fill(String(value));
   await a('earth-local-compare').waitFor({state:'visible'});
   const result=await pixels();
   await field.fill(start);
   assert(await a('earth-local-compare').isHidden());
   const reused=await field.evaluate((el,v)=>{
    el.value=v;
    el.dispatchEvent(new Event('input',{bubbles:true}));
    return !!el.getRootNode().getElementById('earth-local-compare').offsetWidth;
   },value);
   assert(reused,control+' should reuse its last checked layout');
   assert(await pixels()===result);
   await a('earth-local-apply').click();
   assert(await pixels()===result);
   await a('earth-focus').selectOption('0');
  }
  assert(await pixels()!==overview);
  for(const [control,x,y,value] of network){
   await at(x,y);
   assert.equal(Number(await a('earth-'+control).inputValue()),value);
   await a('earth-focus').selectOption('0');
  }
  for(const _ of network)await a('earth-undo-boundary').click();
  assert(await a('earth-undo-boundary').isHidden());
  await a('earth-focus').selectOption('0');
  assert(await pixels()===overview);
  assert.deepEqual(await map(),original);
  assert.equal(await a('earth-build').locator('option').count(),6);
  for(const [width,height] of [[1600,900],[1366,768]]){
   await page.setViewportSize({width,height});
   assert(await a('earth-setup').evaluate(({parentNode:p})=>p.scrollHeight<=p.clientHeight&&p.scrollWidth<=p.clientWidth));
  }
  for(const key of ['world','terrain','water','nature','civilization','advanced']){
   await a('earth-open-'+key).click();
   assert(await a('earth-page-'+key).isVisible());
   assert(await a('earth-quick').evaluate(el=>el.getRootNode().activeElement===el));
   await a('earth-quick').click();
   assert(await a('earth-open-'+key).evaluate(el=>el.getRootNode().activeElement===el));
  }
  await a('studio-toggle').click();
  assert(await a('earth-setup').isHidden()&&await a('earth-map').isVisible());
  await a('studio-toggle').click();
  assert.equal(await a('earth-quick').textContent(),'Back');
  assert.equal(await a('earth-water').locator('input:checked').count(),3);
  const originalForm=await a('earth-form').inputValue();
  await a('earth-form').click();
  await a('studio-options').getByText('Branching valleys',{exact:true}).hover();
  assert.match(await a('studio-meaning').innerText(),/Side valleys/);
  assert.equal(await a('earth-form').inputValue(),originalForm);
  await page.keyboard.press('Escape');
  assert(await a('studio-options').isHidden());
  await a('earth-build').hover();
  await a('studio-tip').waitFor({state:'visible'});
  assert.match(await a('studio-tip').innerText(),/Earlier layers/);
  await page.keyboard.press('Escape');await show('earth');
  await a('earth-build').selectOption('0');
  await a('earth-open-terrain').click();
  await a('earth-tune-relief').locator('summary').click();
  const peaks=a('earth-tune-peaks');
  await peaks.press('ArrowRight');
  assert.equal(await peaks.inputValue(),'5');
  const tuned=await save('earth-save');
  assert.equal(tuned.formatVersion,30);assert.deepEqual(tuned.adjustments,{peaks:5});
  await load(tuned);await show('earth');
  assert.deepEqual(await save('earth-save'),tuned);
  assert.equal(await peaks.inputValue(),'5');
  await a('earth-open-terrain').click();
  await a('earth-tune-relief').evaluate(el=>el.open=true);
  await a('earth-default-relief').click();
  assert.equal(await peaks.inputValue(),'0');
  assert.equal((await save('earth-save')).formatVersion,tuned.tuningBase);
  await a('earth-reset').click();
  assert.deepEqual(await save('earth-save'),tuned);
  await load(world);await show('earth');
  await a('earth-build').selectOption('0');
  await a('earth-form').selectOption('flat');
  assert(await a('earth-tune-relief').evaluate(el=>el.hidden));
  await a('earth-open-terrain').click();
  await a('studio-help-toggle').click();
  assert.match(await a('studio-help').innerText(),/other than Flat/);
  await page.keyboard.press('Escape');
  assert(await a('studio-help').isHidden());
  await a('earth-reset').click();
  await a('earth-in').click();await a('earth-fit').click();
  assert.deepEqual(await save('earth-save'),world);
  await a('earth-open-advanced').click();
  await a('earth-sculpt').focus();
  assert(await a('earth-sculpt').evaluate(el=>el.getRootNode().activeElement===el));
  await page.screenshot({path:resolve(directory,'studio-'+engine+'.png')});
  const town={...nwCurrentTownContract().presets.village,name:'Stone Orchard',seed:736};
  assert.equal(await a('studio-earth').getAttribute('aria-label'),'World');
  for(const id of ['studio-town','earth-back','earth-town-copy','town-sections'])assert.equal(await a(id).count(),0);
  // Terrain-only imports must never switch the user to a hidden editor.
  await load(tuned);
  const terrainOnly=await save('earth-save');
  await load(town);await a('studio-feedback').waitFor({state:'visible'});
  assert.match(await a('studio-feedback').innerText(),/Settlement profiles require/);
  assert.deepEqual(await save('earth-save'),terrainOnly);
  await load({...world,regionPlan:{...world.regionPlan,count:1}});
  const base=await save('earth-save');
  await load(town);await show('earth');
  const profiled=await save('earth-save');
  assert.deepEqual(profiled,{...base,regionPlan:{...base.regionPlan,town}});
  await a('earth-open-civilization').click();
  assert.equal(await a('earth-town-mode').inputValue(),'copy');
  await a('earth-town-mode').selectOption('living');
  assert.equal((await save('earth-save')).regionPlan.town,'living');
  await a('earth-town-mode').selectOption('auto');
  assert.equal((await save('earth-save')).regionPlan.town,'auto');
  await load(profiled);assert.deepEqual(await save('earth-save'),profiled);
  const terrain={...NW_MOUNTAIN_DEFAULTS,seed:89};
  for(const retired of [terrain,nwStudioDefaults()]){
   await load(retired);await a('studio-feedback').waitFor({state:'visible'});
   assert.match(await a('studio-feedback').innerText(),/retired/);
   await show('earth');assert.deepEqual(await save('earth-save'),profiled);
  }
  assert.equal(await a('studio-terrain').count(),0);
  await a('studio-help-toggle').click();
  assert.match(await a('studio-help').innerText(),/World help/);
  await a('studio-help-close').click();
  assert.deepEqual(await map(),original);
  await load(world);await show('earth');assert.deepEqual(await save('earth-save'),world);
  await load({...world,formatVersion:999});await a('studio-feedback').waitFor({state:'visible'});
  assert.deepEqual(await save('earth-save'),world);
  await a('earth-close').click();await root.waitFor({state:'hidden'});
  await page.locator('#nw-generation-studio').click();await show('earth');assert.deepEqual(await save('earth-save'),world);
  await a('earth-close').click();assert.deepEqual(await map(),original);
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   navigation:true,routing:true,preservation:true,replay:true};
  await writeFile(resolve(directory,'world-studio-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
