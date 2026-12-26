import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwEarthPreset} from '../../src/native/earth.js';
import {nwMountainWorld,nwMountainRecipe} from '../../src/native/mountains.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwGeometryPolygonsContact} from '../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';

const land={...nwEarthPreset(),form:'mountains',locked:true};
const old={...land,formatVersion:16,water:{mode:'mixed',seed:42,locked:false,count:2,width:12}};
const water={...old.water,density:'exact',shore:'islands',count:8,lakes:10,coasts:5};
export function verifyWaterwaysReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['capacity','islands','density','legacy','shortfall'])assert.equal(r[k],true,k);
}
export function checkWaterways(){
 const p={...land,formatVersion:17,form:'mixed',width:2000,height:1600,water};
 const city=nwMountainWorld(p),wet=city.plan.areas.filter(a=>a.waterKind);
 assert.deepEqual(city.summary.water.counts,{river:8,lake:10,ocean:5});
 assert.deepEqual(city.bands,nwMountainWorld({...p,water:{...water,seed:43}}).bands);
 assert(wet.filter(a=>a.waterKind==='ocean').every(a=>a.polygons[0].holes.length===1));
 const still=wet.filter(a=>a.waterKind!=='river');
 for(const [i,a] of still.entries())for(const b of still.slice(i+1))
  assert(!nwGeometryPolygonsContact(a.polygons,b.polygons,nwCreateStructureMeter()));
 const a=nwCreateEditorHost(),b=nwCreateEditorHost();
 a.open(city.bytes);b.open(a.save());
 assert.deepEqual(a.view().document.project.world,b.view().document.project.world);
 const big=nwMountainWorld({...p,form:'mountains',width:6000,height:4800,water:{...water,shore:'peninsulas',count:32,lakes:40,coasts:8}});
 assert.deepEqual(big.summary.water.counts,{river:32,lake:40,ocean:8});
 const rows=JSON.parse(new TextDecoder().decode(big.bytes)).project.world.entities;
 for(const name of ['River','Tributary'])assert(rows.filter(e=>e.payload.name?.startsWith(name)).length>1);
 const small=nwMountainWorld({...p,width:240,height:240,water:{...water,mode:'rivers',width:100,count:500}});
 assert.equal(small.summary.water.counts.river,0);assert(small.summary.water.reason);
 for(const change of [{count:-1},{lakes:.2},{coasts:Infinity},{seed:2**32},{width:0},{shore:'bad'},{density:'bad'},{extra:0}])
  assert.throws(()=>nwMountainRecipe({...p,water:{...water,...change}}));
}
export async function qualifyWaterwaysBrowser(browser,engine,directory){
 checkWaterways();
 const {source,sha256}=await verifyNativePreview();
 const page=await browser.newPage({viewport:{width:1600,height:1020},offline:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const studio=page.locator('#nw-studio'),a=k=>studio.locator('#earth-'+k);
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-use').disabled);
 async function save(){
  await ready();
  const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
  const text=await readFile(await file.path(),'utf8');
  const archive=await page.evaluate(text=>Mappo.world.previewLandscape({text}).archive,text);
  return {p:JSON.parse(text),areas:JSON.parse(archive).project.world.entities.map(e=>e.geometry)};
 }
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  await page.locator('#nw-generation-studio').click();await ready();
  await a('file').setInputFiles({name:'old.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(old))});
  await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-water').value==='mixed');
  assert.deepEqual((await save()).p,old);
  await a('form').selectOption('mixed');
  await a('open-world').click();await a('size').selectOption('Large');
  await a('quick').click();await a('open-water').click();
  await a('shore').selectOption('islands');
  for(const k of ['count','lakes','coasts'])await a(k).fill(String(water[k]));
  const first=await save();
  assert.deepEqual(first.p.water,water);assert.equal(first.p.formatVersion,17);
  assert.match(await a('message').innerText(),/8\/8 channels .*10\/10 lakes .*5\/5 coasts/);
  await page.screenshot({path:resolve(directory,'waterways-'+engine+'.png')});
  await a('density').selectOption('arid');
  const dry=await save();assert.equal(first.areas.length-dry.areas.length,23);
  await a('density').selectOption('flooded');
  const wet=await save();assert(wet.areas.length>dry.areas.length);
  await a('density').selectOption('arid');await ready();await a('density').selectOption('flooded');
  assert.deepEqual(await save(),wet);
  await a('density').selectOption('exact');assert.deepEqual(await save(),first);
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   capacity:true,islands:true,density:true,legacy:true,shortfall:true};
  await writeFile(resolve(directory,'waterways-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
