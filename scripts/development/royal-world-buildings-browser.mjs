import {selectSettlement} from './royal-world-markers.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

import {nwPosePoint} from '../../src/native/engine/world-pose.js';
import {nwGeometryPointLocation,nwGeometryPolygonsContact} from '../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';

const preset={"format":"mappo-mountain-preset","formatVersion":24,"name":"New terrain","seed":42,"form":"plateaus","width":1200,"height":960,"intensity":"medium","roughness":55,"locked":false,"baseVersion":15,"regionPlan":{"seed":42,"count":5,"pin":[292.5,-286],"locked":false,"streetSeed":42,"parcelSeed":42,"density":{"0":100},"buildingSeed":42}};
export function verifyBuildingsReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['frontage','countryside','reroll','history'])assert.equal(r[k],true,k);
 assert.equal(r.homes,318);
}
export function checkBuildingsArchive(bytes){
 const host=nwCreateEditorHost();
 host.open(bytes);
 const world=()=>host.view().document.project.world;
 const before=world(),lots=before.entities.filter(e=>e.kind==='parcel');
 const houses=before.entities.filter(e=>e.kind==='building');
 const reserves=before.entities.filter(e=>e.kind==='settlement');
 const owner=id=>before.relations.find(r=>r.kind==='admin-owner'&&r.sourceId===id)?.targetId;
 const used=new Set();
 assert.equal(lots.length,314);assert.equal(houses.length,318);
 for(const e of houses){
  const m=nwCreateStructureMeter(),g=e.geometry;
  const outer=g.polygons[0].outer.map(q=>nwPosePoint(q,g.transform));
  const path=before.relations.find(r=>r.kind==='access-binding'&&r.sourceId===e.id)?.targetId;
  assert(path&&before.entities.some(a=>a.id===path&&a.kind==='accessPath'));
  assert(before.relations.some(r=>r.kind==='connection'&&r.sourceId===path&&before.entities.some(a=>a.id===r.targetId&&a.kind==='road')));
  if(owner(e.id)){
   const lot=lots.find(a=>owner(a.id)===owner(e.id)&&outer.every(q=>nwGeometryPointLocation(q,a.geometry.polygons,m)==='inside'));
   assert(lot&&!used.has(lot.id));used.add(lot.id);
  }else for(const a of reserves)assert(!nwGeometryPolygonsContact([{outer,holes:[]}],a.geometry.polygons,m));
 }
 assert.equal(used.size,lots.length);
 const e=houses[0],t=e.geometry.transform;
 const edit=host.previewMove({targetId:e.id,dx:-.02*Math.sin(t.rotation)||0,dy:.02*Math.cos(t.rotation)||0});
 host.applyMove(edit,edit.effects.map(e=>e.id));
 const after=world();assert.notDeepEqual(after,before);
 host.undo();assert.deepEqual(world(),before);
 host.redo();assert.deepEqual(world(),after);
 const next=nwCreateEditorHost();next.open(host.save());
 assert.deepEqual(next.view().document.project.world,after);
 return houses.length;
}
export async function qualifyBuildingsBrowser(browser,engine,directory){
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
  await a('file').setInputFiles({name:'buildings.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))});
  await ready();
  assert.equal(await a('build').inputValue(),'5');
  const save=async()=>{
   const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
   return JSON.parse(await readFile(await file.path(),'utf8'));
  };
  const initial=await save();assert.deepEqual(initial,preset);
  await a('open-seeds').click();
  await a('building-roll').click();await ready();
  const changed=await save();assert.notEqual(changed.regionPlan.buildingSeed,42);
  changed.regionPlan.buildingSeed=42;assert.deepEqual(changed,initial);
  await a('building-seed').fill('42');await ready();
  assert.deepEqual(await save(),initial);
  await selectSettlement(page,preset,1);
  await page.screenshot({path:resolve(directory,'buildings-'+engine+'.png')});
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#nw-save').click()]);
  const homes=checkBuildingsArchive(await readFile(await download.path()));
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   homes,frontage:true,countryside:true,reroll:true,history:true};
  await writeFile(resolve(directory,'world-buildings-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
