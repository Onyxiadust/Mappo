import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

import {nwMountainWorld,nwMountainRecipe} from '../../src/native/mountains.js';
import {nwSculptDraft} from '../../src/native/sculpt.js';

const originalPreset={"format":"mappo-mountain-preset","formatVersion":28,"wildBase":27,"wild":{"seed":42,"cover":75,"farms":48},"name":"Offshore islands","seed":42,"form":"mixed","width":2000,"height":1600,"intensity":"medium","roughness":55,"locked":true,"water":{"mode":"mixed","seed":42,"width":12,"count":8,"lakes":10,"coasts":5,"shore":"islands","density":"exact","locked":false},"baseVersion":17,"regionPlan":{"seed":42,"count":5,"pin":[441,451.5],"locked":false,"streetSeed":42,"parcelSeed":42,"density":{"0":100},"buildingSeed":42,"architecture":{"family":"auto","complexity":75,"variety":85,"layout":"auto","trade":"auto","share":35,"stage":3,"profile":"auto","material":"auto","labels":true,"charter":null,"pack":null}},"stage":25};
const settings={height:5,area:100000,grade:8,water:false,protect:[],groves:{}};
const preset={...originalPreset,formatVersion:29,sculptBase:28,sculpt:settings};
const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');
export function verifySculptReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['bounds','protection','selective','replay'])assert.equal(r[k],true,k);
}

const read=city=>JSON.parse(new TextDecoder().decode(city.bytes));
export function checkSculpt(){
 const city=nwMountainWorld(originalPreset),before=read(city);
 const generate=patch=>nwSculptDraft(city,{...preset,sculpt:{...settings,...patch}});
 const draft=generate({}),result=read(draft),report=draft.summary.sculpt;
 assert(report.area>0&&report.area<=settings.area&&report.skipped.water>0);
 assert(report.remaining<city.plan.roads.filter(r=>r.grade>settings.grade).length);
 const kept=d=>d.project.world.entities.filter(e=>e.kind!=='terrainBand');
 assert.deepEqual(kept(result),kept(before));
 assert.deepEqual(result.project.world.relations,before.project.world.relations);
 for(const c of report.changes)assert(Math.abs(c.to-c.from)<=settings.height&&!c.wet);
 for(const change of [{area:1},{height:0},{protect:city.bands.map(b=>b.name)}])
  assert.deepEqual(generate(change).bytes,city.bytes);
 const wet=generate({water:true,area:3200000});
 assert(wet.summary.sculpt.changes.some(c=>c.wet));
 assert.deepEqual(kept(read(wet)),kept(before));
 const [first,...others]=before.scatter.sources;
 const local=read(generate({area:0,groves:{[first.key]:17}}));
 assert.deepEqual(local.project,before.project);
 assert.equal(local.scatter.sources[0].seed,17);
 assert.deepEqual(local.scatter.sources.slice(1),others);
 assert.deepEqual(read(city),before);
 const host=nwCreateEditorHost();host.open(draft.bytes);
 const id=report.changes[0].id,band=result.project.world.entities.find(e=>e.id===id);
 const review=host.previewLand({operation:'terrain-height',targetId:id,deltaMm:band.payload.deltaMm+100});
 host.applyMove(review,review.effects.map(e=>e.id));
 const after=host.view().document.project;
 host.undo();assert.deepEqual(host.view().document.project,result.project);
 host.redo();assert.deepEqual(host.view().document.project,after);
 for(const patch of [{area:-1},{height:Infinity},{grade:0},{water:1},{groves:{bad:0}}])
  assert.throws(()=>nwMountainRecipe({...preset,sculpt:{...settings,...patch}}));
 assert.throws(()=>nwMountainRecipe({...preset,sculptBase:29}));
}
export async function qualifySculptBrowser(browser,engine,directory){
 checkSculpt();
 const {source,sha256}=await verifyNativePreview();
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true}),errors=[];
 page.setDefaultTimeout(180000);
 page.on('pageerror',e=>errors.push(e.message));
 const a=k=>page.locator('#nw-studio').locator('#earth-'+k);
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-use').disabled);
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  await page.locator('#nw-generation-studio').click();await ready();
  await a('file').setInputFiles({name:'sculpt.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))});
  await ready();
  assert.equal(await a('build').inputValue(),'5');
  const save=async()=>{
   const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
   return JSON.parse(await readFile(await file.path(),'utf8'));
  };
  const initial=await save();assert.deepEqual(initial,preset);
  await a('open-advanced').click();
  await a('sculpt').uncheck();await ready();assert.deepEqual(await save(),originalPreset);
  await a('sculpt').check();await ready();
  assert.match(await a('sculpt-result').innerText(),/2300 m²/);
  await a('contour').selectOption('Mixed 18');await a('protect').check();await ready();
  assert.match(await a('sculpt-result').innerText(),/0 contours changed/);
  await a('protect').uncheck();await ready();
  await a('quick').click();await a('open-nature').click();
  await a('grove').selectOption({index:1});await a('grove-roll').click();await ready();
  const edited=await save();assert.equal(Object.keys(edited.sculpt.groves).length,1);
  await a('file').setInputFiles({name:'edited.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(edited))});
  await ready();assert.deepEqual(await save(),edited);
  const reference=await page.evaluate(text=>JSON.parse(Mappo.world.previewLandscape({text}).archive),JSON.stringify(edited));
  await a('open-advanced').click();
  await a('sculpt-result').scrollIntoViewIfNeeded();
  await page.screenshot({path:resolve(directory,'sculpt-'+engine+'.png')});
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#nw-save').click()]);
  const host=nwCreateEditorHost();host.open(await readFile(await download.path()));
  const doc=host.view().document;
  assert.deepEqual(JSON.parse(norm(doc.project.world.entities)),JSON.parse(norm(reference.project.world.entities)));
  assert.deepEqual(doc.scatter,reference.scatter);
  assert.deepEqual(doc.palette,reference.palette);
  const next=nwCreateEditorHost();next.open(host.save());
  const reopened=next.view().document;
  assert(Number.isFinite(Date.parse(reopened.savedAt)));
  assert.deepEqual(reopened,{...doc,savedAt:reopened.savedAt});
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   bounds:true,protection:true,selective:true,replay:true};
  await writeFile(resolve(directory,'world-sculpt-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
