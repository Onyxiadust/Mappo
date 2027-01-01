import {selectSettlement} from './royal-world-markers.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

import {nwMountainWorld,nwMountainRecipe} from '../../src/native/mountains.js';
import {nwPropertySurvey} from '../../src/native/property-survey.js';

const preset={"format":"mappo-mountain-preset","formatVersion":27,"name":"Offshore islands","seed":42,"form":"mixed","width":2000,"height":1600,"intensity":"medium","roughness":55,"locked":true,"water":{"mode":"mixed","seed":42,"width":12,"count":8,"lakes":10,"coasts":5,"shore":"islands","density":"exact","locked":false},"baseVersion":17,"regionPlan":{"seed":42,"count":5,"pin":[441,451.5],"locked":false,"streetSeed":42,"parcelSeed":42,"density":{"0":100},"buildingSeed":42,"architecture":{"family":"auto","complexity":75,"variety":85,"layout":"auto","trade":"auto","share":35,"stage":3,"profile":"auto","material":"auto","labels":true,"charter":null,"pack":null}},"stage":25};
const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');
export function verifyCivilReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['districts','landmarks','controls','reopen'])assert.equal(r[k],true,k);
}

const read=city=>JSON.parse(new TextDecoder().decode(city.bytes));
export function checkCivil(){
 const before=read(nwMountainWorld({...preset,formatVersion:26}));
 const city=nwMountainWorld(preset),doc=read(city);
 // Civic use changes classification tags on parcels, never their geometry or ownership.
 const ground=d=>norm(d.project.world.entities.filter(e=>!['building','accessPath'].includes(e.kind)).map(e=>{
  if(e.kind!=='parcel')return e;
  const {tags,...payload}=e.payload;
  assert(tags.length&&tags.every(t=>typeof t==='string')&&new Set(tags).size===tags.length);
  return {...e,payload};
 }));
 assert(doc.project.world.entities.some(e=>e.kind==='parcel'&&e.payload.tags.includes('temple')));
 assert.deepEqual(JSON.parse(ground(doc)),JSON.parse(ground(before)));
 const towns=city.summary.buildings.civilization;
 assert(towns[2].landmarks.includes('Town hall'));
 assert(towns.some(t=>t.landmarks.includes('Waterside exchange')));
 assert(towns.some(t=>Object.keys(t.uses).length>1));
 const b=city.summary.buildings;
 assert.equal(b.count-b.rural,city.summary.parcels.count);
 assert.equal(b.simplified,0);
 assert.throws(()=>nwMountainRecipe({...preset,stage:24}));
 const manual=structuredClone(preset);
 Object.assign(manual.regionPlan.architecture,{labels:false,trade:'farm',material:'thatch',share:0});
 const custom=nwMountainWorld(manual),out=read(custom);
 assert(!custom.summary.buildings.civilization.some(t=>t.landmarks.length));
 assert.equal(custom.summary.buildings.wings,0);
 assert(out.canvas.objects.filter(o=>o.settings.roof).every(o=>o.settings.roof.material==='thatch'));
 assert(!out.project.world.entities.some(e=>e.kind==='building'&&e.payload.label));
 return doc.project;
}
export async function qualifyCivilBrowser(browser,engine,directory){
 const reference=checkCivil();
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
  await a('file').setInputFiles({name:'civil.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))});
  await ready();
  assert.equal(await a('build').inputValue(),'5');
  const save=async()=>{
   const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
   return JSON.parse(await readFile(await file.path(),'utf8'));
  };
  const initial=await save();assert.deepEqual(initial,preset);
  await a('open-civilization').click();
  await a('character').uncheck();await ready();
  assert.equal((await save()).formatVersion,26);
  await a('character').check();await ready();
  assert.deepEqual(await save(),initial);
  assert.match(await a('region-result').innerText(),/5 of 5 linked/);
  assert.match(await a('centers').innerText(),/Capital/);
  await selectSettlement(page,preset,3);
  assert.match(await a('civic').innerText(),/Town hall/);
  await page.screenshot({path:resolve(directory,'civil-'+engine+'.png')});
  await a('signs').check();
  await page.screenshot({path:resolve(directory,'trades-'+engine+'.png')});
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#nw-save').click()]);
  const host=nwCreateEditorHost();host.open(await readFile(await download.path()));
  const project=host.view().document.project;
  const routes=p=>norm(p.world.entities.filter(e=>['road','junction','bridgeSpan'].includes(e.kind)));
  assert.equal(routes(project),routes(reference));
  const hall=project.world.entities.find(e=>e.payload.label==='Town hall');
  assert(hall&&hall.payload.functionalClass==='access-required');
  assert.equal(nwPropertySurvey(project,hall.id,1).status,'surveyed');
  const path=project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===hall.id);
  assert(path&&project.world.relations.some(r=>r.kind==='connection'&&r.sourceId===path.targetId));
  const next=nwCreateEditorHost();next.open(host.save());
  assert.deepEqual(next.view().document.project,project);
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   districts:true,landmarks:true,controls:true,reopen:true};
  await writeFile(resolve(directory,'world-civil-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
