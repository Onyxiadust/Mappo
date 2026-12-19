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
  assert.equal(await root.locator('#studio-nav [aria-pressed=true]').getAttribute('aria-controls'),'studio-'+key);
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
  await a('domain').click();await show('domain');
  await a('world').click();await show('earth');
  await a('earth-reset').click();
  await a('earth-in').click();await a('earth-fit').click();
  assert.deepEqual(await save('earth-save'),world);
  await a('earth-open-advanced').click();
  await a('earth-sculpt').focus();
  assert(await a('earth-sculpt').evaluate(el=>el.getRootNode().activeElement===el));
  await page.screenshot({path:resolve(directory,'studio-'+engine+'.png')});
  const town={...nwCurrentTownContract().presets.village,name:'Stone Orchard',seed:736};
  await load(town);await show('town');assert.deepEqual(await save('save'),town);
  async function sections(prefix,keys){
   const menu=a(prefix+'-sections');
   assert(await menu.evaluate(({parentNode:p})=>p.scrollHeight<=p.clientHeight&&p.scrollWidth<=p.clientWidth));
   for(const key of keys){
    await a(prefix+'-open-'+key).click();
    assert(await a(prefix+'-page-'+key).isVisible());
    await a(prefix+'-quick').click();
   }
  }
  await sections('town',['terrain','survey','layout','properties','civic','seeds']);
  assert.deepEqual(await save('save'),town);
  await a('target').fill('501');
  await a('town-open-seeds').click();await a('hold-town').check();
  await a('town-reset').click();
  assert(!(await a('hold-town').isChecked()));
  assert.deepEqual(await save('save'),town);
  const terrain={...NW_MOUNTAIN_DEFAULTS,seed:89};
  for(const retired of [terrain,nwStudioDefaults()]){
   await load(retired);await a('studio-feedback').waitFor({state:'visible'});
   assert.match(await a('studio-feedback').innerText(),/retired/);
   await show('town');assert.deepEqual(await save('save'),town);
  }
  assert.equal(await a('studio-terrain').count(),0);
  await a('domain').click();await show('domain');
  assert(!(await a('domain-agree').isChecked()));assert(await a('domain-use').isDisabled());
  await sections('domain',['survey','centers','roads','growth','lots','design']);
  await a('studio-help-toggle').click();
  assert.match(await a('studio-help').innerText(),/Choose Preview plan/);
  await a('studio-help-close').click();
  await a('domain-preview').click();
  await a('domain-agree').check();assert(await a('domain-use').isEnabled());
  await a('domain-compare').click();assert(await a('domain-use').isDisabled());
  await a('domain-open-growth').click();await a('domain-growth').selectOption('natural');
  assert(!await a('domain-agree').isChecked());assert(await a('domain-use').isDisabled());
  await a('domain-density-slider').fill('47');assert.equal(await a('domain-density').inputValue(),'47');
  await a('domain-density').fill('68');assert.equal(await a('domain-density-slider').inputValue(),'68');
  assert.deepEqual(await map(),original);
  await a('domain-homes').fill('31');await a('domain-reset-draft').click();
  assert.equal(await a('domain-homes').inputValue(),'12');
  assert.equal(await a('domain-growth').inputValue(),'off');
  assert(await a('domain-use').isDisabled()&&await a('domain-copy').isDisabled());
  assert.deepEqual(await map(),original);
  await load(world);await show('earth');assert.deepEqual(await save('earth-save'),world);
  await load({...world,formatVersion:999});await a('studio-feedback').waitFor({state:'visible'});
  assert.deepEqual(await save('earth-save'),world);
  await a('earth-back').click();await show('town');assert.deepEqual(await save('save'),town);
  await a('world').click();await show('earth');assert.deepEqual(await save('earth-save'),world);
  await a('earth-close').click();assert.deepEqual(await map(),original);
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   navigation:true,routing:true,preservation:true,replay:true};
  await writeFile(resolve(directory,'world-studio-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
