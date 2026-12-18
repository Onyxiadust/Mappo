import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwMountainWorld,nwMountainRecipe} from '../../src/native/mountains.js';
import {nwEarthPreset} from '../../src/native/earth.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');
const project=a=>JSON.parse(new TextDecoder().decode(a.bytes)).project;
const full={...nwEarthPreset(),formatVersion:22,form:'flat',baseVersion:15,
 regionPlan:{seed:42,count:4,pin:null,locked:false,streetSeed:42,parcelSeed:42}};
const set=density=>({...full,formatVersion:23,regionPlan:{...full.regionPlan,density}});
export function verifyDensityReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['isolation','range','replay','reset'])assert.equal(r[k],true,k);
}
export function checkDensity(){
 const all=nwMountainWorld(full),w=project(all).world,counts=all.summary.parcels.counts;
 assert.equal(counts.length,4);assert(counts.every(n=>n>0));
 const lots=world=>world.entities.filter(e=>e.kind==='parcel');
 const buildingsOff=nwMountainWorld(set({0:0}));
 assert.equal(lots(project(buildingsOff).world).length,0);
 assert(norm(project(nwMountainWorld(set({0:100}))))===norm(project(all)));
 const sample=set({0:100,2:25}),partial=nwMountainWorld(sample),next=project(partial).world;
 assert.deepEqual(partial.summary.parcels.counts,counts.map((n,i)=>i===1?Math.round(n/4):n));
 const ids=new Set(next.entities.map(e=>norm(e.id)));
 assert(norm(w.entities.filter(e=>ids.has(norm(e.id))))===norm(next.entities));
 assert(norm(w.relations.filter(r=>ids.has(norm(r.sourceId))))===norm(next.relations));
 const owners=new Map(w.relations.map(r=>[r.sourceId,r.targetId]));
 const c=all.summary.regionPlan.centers[1];
 const town=w.entities.find(e=>e.kind==='settlement'&&e.geometry.polygons[0].outer[0].x===c.x-c.width/2&&e.geometry.polygons[0].outer[0].y===c.y-c.width/2);
 for(const e of lots(w))if(!ids.has(norm(e.id)))assert.equal(owners.get(owners.get(e.id)),town.id);
 for(const density of [{},{0:-1},{0:101},{0:1.5},{0:10,abc:90},{0:10,1:null},[70],null])assert.throws(()=>nwMountainRecipe(set(density)));
 assert.throws(()=>nwMountainRecipe({...sample,formatVersion:22}));
 const host=nwCreateEditorHost();host.open(partial.bytes);
 assert(norm(host.view().document.project)===norm(project(partial)));
 return project(partial);
}
export async function qualifyDensityBrowser(browser,engine,directory){
 const expected=checkDensity(),{source,sha256}=await verifyNativePreview();
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const a=k=>page.locator('#nw-studio').locator('#earth-'+k);
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-use').disabled);
 const read=()=>page.evaluate(()=>Mappo.world.getSnapshot().project);
 async function save(){
  const [f]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
  return JSON.parse(await readFile(await f.path(),'utf8'));
 }
 async function load(p){
  await a('file').setInputFiles({name:'density.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(p))});
  await ready();
 }
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const before=await read();
  await page.locator('#nw-generation-studio').click();await ready();
  await load(full);assert.deepEqual(await save(),full);
  await a('focus').selectOption('2');
  await a('population').press('Home');await ready();
  assert.deepEqual(await save(),set({0:100,2:0}));
  await a('population').fill('25');await ready();
  const sample=await save();assert.deepEqual(sample,set({0:100,2:25}));
  await page.screenshot({path:resolve(directory,'density-low-'+engine+'.png')});
  await a('focus').selectOption('1');assert.equal(await a('population').inputValue(),'100');
  await a('focus').selectOption('0');await a('population').fill('65');await ready();
  assert.deepEqual(await save(),set({0:65,2:25}));
  await a('focus').selectOption('2');assert.equal(await a('population').inputValue(),'25');
  await a('population-reset').click();await ready();assert.equal(await a('population').inputValue(),'65');
  await a('focus').selectOption('0');await a('population').press('End');await ready();
  assert.deepEqual(await save(),full);
  await a('focus').selectOption('2');
  await page.screenshot({path:resolve(directory,'density-high-'+engine+'.png')});
  await load(sample);await a('focus').selectOption('2');
  assert.equal(await a('population').inputValue(),'25');assert.deepEqual(await read(),before);
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  assert(norm(await read())===norm(expected));
  await page.evaluate(()=>Mappo.world.reset({replace:true}));
  assert(norm(await read())===norm(expected));assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   isolation:true,range:true,replay:true,reset:true};
  await writeFile(resolve(directory,'world-density-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
