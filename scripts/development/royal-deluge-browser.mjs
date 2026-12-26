import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwMountainWorld,nwMountainRecipe,nwRollLandscape} from '../../src/native/mountains.js';
import {nwGeometryPolygonsContact} from '../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import {nwEarthPreset} from '../../src/native/earth.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

export function verifyDelugeReceipt(r,identity){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],identity[k],k);
 for(const k of ['downhill','replay','reroll','locked','dry'])assert.equal(r[k],true,k);
}

export function checkDeluge(){
 const land={...nwEarthPreset(),form:'mountains',locked:true};
 const water={mode:'mixed',seed:42,locked:false,count:2,width:12};
 const p={...land,formatVersion:16,water};
 const wet=nwMountainWorld(p),dry=nwMountainWorld(land);
 assert.deepEqual(wet.bands,dry.bands);
 assert.equal(wet.plan.areas.filter(a=>a.waterKind==='river'&&a.falls?.length>0).length,2);
 const contact=(a,b)=>nwGeometryPolygonsContact(a.polygons,b.polygons,nwCreateStructureMeter());
 const alternate=nwMountainWorld({...p,water:{...water,seed:43}});
 const body=kind=>alternate.plan.areas.find(a=>a.waterKind===kind);
 assert(!contact(body('lake'),body('ocean')));
 const three=nwMountainWorld({...p,seed:17,form:'mixed',water:{...water,seed:11,mode:'rivers',count:3}});
 const streams=three.plan.areas.filter(a=>a.waterKind==='river');
 assert.equal(streams.length,3);
 const contacts=streams.flatMap((a,i)=>streams.slice(i+1).filter(b=>contact(a,b)));
 assert.equal(contacts.length,1);
 const one=nwCreateEditorHost(),two=nwCreateEditorHost();
 one.open(wet.bytes);two.open(one.save());
 assert.deepEqual(one.view().document.project.world,two.view().document.project.world);
 assert(one.view().document.project.world.entities.some(e=>e.payload.name==='Tributary'));
 assert.throws(()=>nwRollLandscape(p,'terrain'));
 assert.throws(()=>nwRollLandscape({...p,water:{...water,locked:true}},'water'));
 for(const change of [{count:4},{width:0},{seed:-1},{mode:'unknown'},{unknown:1}])
  assert.throws(()=>nwMountainRecipe({...p,water:{...water,...change}}));
 for(const [mode,count,expected] of [['lakes',0,['lake']],['rivers',0,[]],['coast',0,['ocean']],['rivers',3,['river','river','river']]]){
  const draft=nwMountainWorld({...p,form:'plains',water:{...water,mode,count}});
  assert.deepEqual(draft.plan.areas.map(a=>a.waterKind).filter(Boolean),expected);
 }
}
export async function qualifyDelugeBrowser(browser,engine,directory){
 checkDeluge();
 const {source,sha256}=await verifyNativePreview();
 const page=await browser.newPage({viewport:{width:1600,height:900},offline:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const get=id=>page.locator('#nw-'+id),a=id=>get('studio').locator('#'+id);
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-use').disabled);
 const save=async()=>{
  await ready();
  const [file]=await Promise.all([page.waitForEvent('download'),a('earth-save').click()]);
  const text=await readFile(await file.path(),'utf8');
  const archive=await page.evaluate(text=>Mappo.world.previewLandscape({text}).archive,text);
  const rows=JSON.parse(archive).project.world.entities;
  const shapes=kind=>rows.filter(e=>e.kind===kind).map(e=>e.geometry);
  return {text,bands:shapes('terrainBand'),waters:shapes('waterBody')};
 };
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  await get('generation-studio').click();await ready();
  await a('earth-file').setInputFiles({name:'dry.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(nwEarthPreset()))});
  await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-water').value==='none');
  await ready();
  await a('earth-form').selectOption('mountains');
  const dry=await save();assert.equal(dry.waters.length,0);
  await a('earth-open-world').click();
  await a('earth-lock').check();await ready();
  for(const kind of ['coast','lakes','rivers'])await a('earth-enable-'+kind).check();await ready();
  assert.match(await a('earth-message').innerText(),/2\/2 channels · [1-9]\d* falls/);
  await a('earth-quick').click();await a('earth-open-water').click();
  await a('earth-water-lock').check();await ready();
  assert(await a('earth-water-roll').isDisabled());
  await a('earth-water-lock').uncheck();
  const first=await save();assert.deepEqual(first.bands,dry.bands);assert.equal(first.waters.length,4);
  await page.screenshot({path:resolve(directory,'deluge-'+engine+'.png')});
  await a('earth-water-roll').click();
  const other=await save();assert.deepEqual(other.bands,dry.bands);assert.notDeepEqual(other.waters,first.waters);
  await a('earth-file').setInputFiles({name:'water.mountain.json',mimeType:'application/json',buffer:Buffer.from(first.text)});
  await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-water-seed').value==='42');
  assert.deepEqual(await save(),first);assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   downhill:true,replay:true,reroll:true,locked:true,dry:true};
  await writeFile(resolve(directory,'deluge-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
