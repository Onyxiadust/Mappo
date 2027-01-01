import {selectSettlement} from './royal-world-markers.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

const preset={"format":"mappo-mountain-preset","formatVersion":24,"name":"The Great Divide","seed":42,"form":"mountains","width":6000,"height":4800,"intensity":"medium","roughness":55,"locked":true,"water":{"mode":"mixed","seed":42,"width":12,"count":32,"lakes":40,"coasts":8,"shore":"peninsulas","density":"exact","locked":false},"baseVersion":17,"regionPlan":{"seed":42,"count":0,"pin":null,"locked":false,"streetSeed":42,"parcelSeed":42,"density":{"0":100},"buildingSeed":42}};
export function verifyPopulatedReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['population','connections','editing','reopen'])assert.equal(r[k],true,k);
 assert.equal(r.lots,3261);assert.equal(r.homes,3322);assert.equal(r.rural,61);
}
export function checkPopulatedArchive(bytes){
 const host=nwCreateEditorHost();
 host.open(bytes);
 const world=()=>host.view().document.project.world;
 const before=world(),lots=before.entities.filter(e=>e.kind==='parcel');
 const houses=before.entities.filter(e=>e.kind==='building');
 assert.equal(lots.length,3261);assert.equal(houses.length,3322);
 const es=new Map(before.entities.map(e=>[e.id,e]));
 const links=new Map(before.relations.map(r=>[r.kind+r.sourceId,r.targetId]));
 const paths=new Set();
 let rural=0;
 for(const house of houses){
  const path=links.get('access-binding'+house.id);
  assert.equal(es.get(path)?.kind,'accessPath');paths.add(path);
  assert.equal(es.get(links.get('connection'+path))?.kind,'road');
  if(!links.has('admin-owner'+house.id))rural++;
 }
 assert.equal(paths.size,houses.length);assert.equal(rural,61);
 const e=houses.at(-1),t=e.geometry.transform;
 const edit=host.previewMove({targetId:e.id,dx:-.02*Math.sin(t.rotation)||0,dy:.02*Math.cos(t.rotation)||0});
 host.applyMove(edit,edit.effects.map(e=>e.id));
 const after=world();assert.notDeepEqual(after,before);
 host.undo();assert.deepEqual(world(),before);
 host.redo();assert.deepEqual(world(),after);
 const next=nwCreateEditorHost();next.open(host.save());
 assert.deepEqual(next.view().document.project.world,after);
 return {lots:lots.length,homes:houses.length,rural};
}
export async function qualifyPopulatedBrowser(browser,engine,directory){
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
  await a('file').setInputFiles({name:'populated.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))});
  await ready();
  await selectSettlement(page,preset,1);
  console.log('Great Divide',engine,await a('stats').textContent(),await a('message').textContent());
  assert.match(await a('stats').innerText(),/3322 buildings/);
  await page.screenshot({path:resolve(directory,'populated-'+engine+'.png')});
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#nw-save').click()]);
  const counts=checkPopulatedArchive(await readFile(await download.path()));
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   ...counts,population:true,connections:true,editing:true,reopen:true};
  await writeFile(resolve(directory,'world-populated-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
