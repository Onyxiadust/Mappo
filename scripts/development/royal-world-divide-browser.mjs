import {selectSettlement} from './royal-world-markers.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

const preset={"format":"mappo-mountain-preset","formatVersion":22,"name":"The Great Divide","seed":42,"form":"mountains","width":6000,"height":4800,"intensity":"medium","roughness":55,"locked":true,"water":{"mode":"mixed","seed":42,"width":12,"count":32,"lakes":40,"coasts":8,"shore":"peninsulas","density":"exact","locked":false},"baseVersion":17,"regionPlan":{"seed":42,"count":0,"pin":null,"locked":false,"streetSeed":42,"parcelSeed":42}};
export function verifyDivideReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['capacity','editing','history','reopen'])assert.equal(r[k],true,k);
 assert(r.lots>=3231);
}
export function checkDivideArchive(bytes){
 const host=nwCreateEditorHost();
 host.open(bytes);
 const world=()=>host.view().document.project.world;
 const before=world(),lots=before.entities.filter(e=>e.kind==='parcel');
 assert(lots.length>=3231,'Great Divide lost editable lots: '+lots.length);
 const parcel=lots.at(-1),outer=parcel.geometry.polygons[0].outer;
 const edit=host.previewLand({operation:'reshape',targetId:parcel.id,polygons:[{holes:[],outer:outer.map((q,i)=>i?q:{x:q.x+.02,y:q.y})}]});
 host.applyMove(edit,edit.effects.map(e=>e.id));
 const after=world();assert.notDeepEqual(after,before);
 host.undo();assert.deepEqual(world(),before);
 host.redo();assert.deepEqual(world(),after);
 const next=nwCreateEditorHost();next.open(host.save());
 assert.deepEqual(next.view().document.project.world,after);
 return lots.length;
}
export async function qualifyDivideBrowser(browser,engine,directory){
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
  await a('file').setInputFiles({name:'divide.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))});
  await ready();
  await selectSettlement(page,preset,1);
  await page.screenshot({path:resolve(directory,'divide-'+engine+'.png')});
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#nw-save').click()]);
  const lots=checkDivideArchive(await readFile(await download.path()));
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   lots,capacity:true,editing:true,history:true,reopen:true};
  await writeFile(resolve(directory,'world-divide-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
