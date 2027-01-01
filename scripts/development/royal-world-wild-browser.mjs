import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

import {nwMountainWorld,nwMountainRecipe} from '../../src/native/mountains.js';
import {nwGeometryWorldPolygons,nwGeometryPolygonsContact,nwGeometryPathHitsPolygons,nwRoadCentreline} from '../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import {nwWildCountry} from '../../src/native/wild-country.js';

const preset={"format":"mappo-mountain-preset","formatVersion":28,"wildBase":27,"wild":{"seed":42,"cover":75,"farms":48},"name":"Offshore islands","seed":42,"form":"mixed","width":2000,"height":1600,"intensity":"medium","roughness":55,"locked":true,"water":{"mode":"mixed","seed":42,"width":12,"count":8,"lakes":10,"coasts":5,"shore":"islands","density":"exact","locked":false},"baseVersion":17,"regionPlan":{"seed":42,"count":5,"pin":[441,451.5],"locked":false,"streetSeed":42,"parcelSeed":42,"density":{"0":100},"buildingSeed":42,"architecture":{"family":"auto","complexity":75,"variety":85,"layout":"auto","trade":"auto","share":35,"stage":3,"profile":"auto","material":"auto","labels":true,"charter":null,"pack":null}},"stage":25};
const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');
export function verifyWildReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['vegetation','agriculture','clearance','replay'])assert.equal(r[k],true,k);
}

const read=city=>JSON.parse(new TextDecoder().decode(city.bytes));
export function checkWild(){
 const {wild,wildBase,...raw}=preset;
 const physical=nwMountainWorld({...raw,formatVersion:wildBase});
 const city=nwMountainWorld(preset),doc=read(city),before=read(physical);
 assert.equal(norm(doc.project),norm(before.project));
 assert.equal(norm(doc.canvas),norm(before.canvas));
 const {counts,instances}=city.summary.wild;
 assert(counts.wood&&counts.high&&counts.bank&&instances>0);
 assert.deepEqual(counts,{wood:8,high:1,bank:2,meadow:5});
 for(const kind of ['orchard','pasture','grain']){
  assert.equal(counts[kind]??0,0);
  assert(!doc.palette.paintLayers[0].operations.some(o=>o.binding.recipeKey===kind));
 }
 assert.throws(()=>nwMountainRecipe({...preset,wildBase:28}));
 assert.throws(()=>nwMountainRecipe({...preset,wild:{...wild,farms:101}}));
 const empty=nwWildCountry(physical,{...preset,wild:{...wild,farms:0,cover:0}});
 assert.deepEqual(empty.bytes,physical.bytes);
 const changed=read(nwWildCountry(physical,{...preset,wild:{...wild,seed:17,farms:0}}));
 assert.deepEqual(changed.project,before.project);
 assert.notDeepEqual(changed.scatter,doc.scatter);
 assert(!changed.palette.paintLayers[0].operations.some(o=>['grain','pasture','orchard'].includes(o.binding.recipeKey)));
 const entities=new Map(doc.project.world.entities.map(e=>[e.id,e]));
 for(const op of doc.palette.paintLayers[0].operations){
  if(op.binding.recipeKey==='furrow')continue;
  const m=nwCreateStructureMeter(),plot=op.shape.polygons;
  for(const e of entities.values()){
   if(['parcel','waterBody','settlement','building'].includes(e.kind))
    assert(!nwGeometryPolygonsContact(plot,nwGeometryWorldPolygons(e,m),m),e.id);
   if(e.kind==='road'||e.kind==='accessPath')
    assert(!nwGeometryPathHitsPolygons(e.kind==='road'?nwRoadCentreline(e,entities):e.geometry.points,e.payload.width/2,plot,m),e.id);
  }
 }
 return doc;
}
export async function qualifyWildBrowser(browser,engine,directory){
 checkWild();
 const {source,sha256}=await verifyNativePreview();
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true}),errors=[];
 page.setDefaultTimeout(180000);
 page.on('pageerror',e=>errors.push(e.message));
 const a=k=>page.locator('#nw-studio').locator('#earth-'+k);
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-use').disabled);
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  await page.locator('#nw-generation-studio').click();
  await a('file').setInputFiles({name:'wild.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))});
  await ready();
  assert.equal(await a('build').inputValue(),'5');
  const save=async()=>{
   const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
   return JSON.parse(await readFile(await file.path(),'utf8'));
  };
  const initial=await save();assert.deepEqual(initial,{...preset,wild:{...preset.wild,farms:0}});
  await a('open-nature').click();
  await a('wild').uncheck();await ready();
  const original=await save();assert.equal(original.formatVersion,27);
  // Compare the same JS engine on both sides of the landscape pass.
  // Trigonometric results from Node and browser runtimes can differ.
  const preview=recipe=>page.evaluate(text=>JSON.parse(Mappo.world.previewLandscape({text}).archive),JSON.stringify(recipe));
  const physical=await preview(original),reference=await preview(initial);
  assert.deepEqual(JSON.parse(norm(reference.project)),JSON.parse(norm(physical.project)));
  await a('wild').check();await ready();
  await a('quick').click();await a('open-seeds').click();
  await a('wild-seed').fill('17');await ready();
  assert.equal((await save()).wild.seed,17);
  await a('wild-seed').fill('42');await ready();
  assert.deepEqual(await save(),initial);
  await a('quick').click();await a('open-nature').click();
  assert.match(await a('wild-result').innerText(),/trees, shrubs and rocks/);
  await page.screenshot({path:resolve(directory,'wild-'+engine+'.png')});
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
   vegetation:true,agriculture:true,clearance:true,replay:true};
  await writeFile(resolve(directory,'world-wild-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
