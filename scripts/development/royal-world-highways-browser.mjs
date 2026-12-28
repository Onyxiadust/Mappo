import world42 from '../../tests/batch04/world42.cjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwEarthPreset} from '../../src/native/earth.js';
import {nwMountainWorld,nwMountainRecipe,nwRollLandscape} from '../../src/native/mountains.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');
const project=city=>JSON.parse(new TextDecoder().decode(city.bytes)).project;
export function verifyHighwayReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['network','crossings','replay','apply','grades'])assert.equal(r[k],true,k);
}

const plateau={...nwEarthPreset(),form:'plateaus',formatVersion:20,baseVersion:15,
 regionPlan:{seed:42,count:5,pin:[292.5,-286],locked:false}};
const river={...nwEarthPreset(),form:'mountains',width:6000,height:4800,locked:true,formatVersion:20,baseVersion:17,
 water:{mode:'mixed',seed:42,width:12,count:32,lakes:40,coasts:8,shore:'peninsulas',density:'exact',locked:false},
 regionPlan:{seed:42,count:0,pin:null,locked:false}};

export function checkHighwayAccess(city){
 const doc=project(city),es=doc.world.entities,h=city.summary.highways,{centers}=city.summary.regionPlan;
 const kinds=k=>es.filter(e=>e.kind===k),nodes=kinds('junction'),roads=kinds('road');
 assert.equal(kinds('building').length+kinds('parcel').length,0);
 assert.equal(kinds('settlement').length,0);assert.equal(kinds('region').length,centers.length);
 assert.equal(roads.length,h.roads);assert.equal(kinds('bridgeSpan').length,h.bridges);
 assert.equal(roads.filter(e=>e.payload.class==='ramp').length,h.ramps);
 assert(h.maxGrade<=25);
 const at=c=>nodes.find(e=>e.geometry.position.x===c.x&&e.geometry.position.y===c.y)?.id;
 const reached=new Set([at(centers[0])].filter(Boolean));
 for(let n=-1;n!==reached.size;){
  n=reached.size;
  for(const {payload:{startId:a,endId:b}} of roads)if(reached.has(a)||reached.has(b)){reached.add(a);reached.add(b);}
 }
 assert.deepEqual(centers.slice(1).filter(c=>!reached.has(at(c))).map(c=>c.id),h.disconnected);
 assert.equal(h.connected,centers.length-h.disconnected.length);
 const a=nwCreateEditorHost(),b=nwCreateEditorHost();
 a.open(city.bytes);b.open(a.save());assert.deepEqual(a.view().document.project.world,b.view().document.project.world);
}
export function checkHighway(){
 const city=nwMountainWorld(plateau),old=nwMountainWorld({...plateau,formatVersion:19});
 checkHighwayAccess(city);
 assert(city.summary.highways.switchbacks>0);assert.equal(city.summary.highways.connected,5);
 assert.deepEqual(city.summary.regionPlan,old.summary.regionPlan);
 assert.equal(norm(project(city).world.entities.filter(e=>['terrainBand','waterBody','region'].includes(e.kind))),norm(project(old).world.entities));
 assert.equal(norm(project(nwMountainWorld(city.recipe))),norm(project(city)));
 const wet=nwMountainWorld(river);checkHighwayAccess(wet);
 assert(wet.summary.highways.bridges>0);assert.equal(wet.summary.highways.connected,37);
 const one=nwMountainWorld({...plateau,regionPlan:{...plateau.regionPlan,count:1}});
 checkHighwayAccess(one);assert.equal(one.summary.highways.roads,0);
 assert.throws(()=>nwMountainRecipe({...plateau,baseVersion:20}));
 assert.equal(nwRollLandscape(plateau,'civilization').formatVersion,20);
 return project(wet);
}
export async function qualifyHighwayBrowser(browser,engine,directory){
 const reference=checkHighway();
 const {source,sha256}=await verifyNativePreview();
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const studio=page.locator('#nw-studio'),a=k=>studio.locator('#earth-'+k);
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-use').disabled);
 const read=()=>page.evaluate(()=>Mappo.world.getSnapshot().project);
 const load=async text=>a('file').setInputFiles({name:'site.mountain.json',mimeType:'application/json',buffer:Buffer.from(text)});
 async function save(){
  const [download]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
  return readFile(await download.path(),'utf8');
 }
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const prior=await read();
  await page.locator('#nw-generation-studio').click();await a('file').setInputFiles(world42);await ready();await a('build').selectOption('2');
  await a('places').waitFor({state:'visible'});await ready();
  assert.equal(JSON.parse(await save()).stage,20);
  await load(JSON.stringify(plateau));
  await a('places').waitFor({state:'visible'});await ready();
  assert.match(await a('region-result').innerText(),/5 of 5 linked/);
  await page.screenshot({path:resolve(directory,'world-highways-'+engine+'.png')});
  await a('build').selectOption('1');await ready();assert.equal(JSON.parse(await save()).formatVersion,19);
  await a('build').selectOption('2');await ready();
  const text=await save();
  const doc=await page.evaluate(text=>JSON.parse(Mappo.world.previewLandscape({text}).archive).project,text);
  assert(doc.world.entities.some(e=>e.kind==='road'&&e.payload.class==='ramp'));
  await load(JSON.stringify(river));
  await a('places').waitFor({state:'visible'});await ready();
  assert.match(await a('region-result').innerText(),/37 of 37 linked/);
  // Compare actual route geometry across Node, Firefox and Chromium.
  const routes=doc=>norm(doc.world.entities.filter(e=>['road','junction','bridgeSpan'].includes(e.kind)));
  const wet=await page.evaluate(text=>JSON.parse(Mappo.world.previewLandscape({text}).archive).project,await save());
  assert.equal(routes(wet),routes(reference));
  await page.screenshot({path:resolve(directory,'highway-bridges-'+engine+'.png')});
  await load(text);await a('places').waitFor({state:'visible'});await ready();
  assert.equal(await save(),text);assert.deepEqual(await read(),prior);
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  assert.equal(norm(await read()),norm(doc));
  await page.evaluate(()=>Mappo.world.reset({replace:true}));
  assert.equal(norm(await read()),norm(doc));assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   network:true,crossings:true,replay:true,apply:true,grades:true};
  await writeFile(resolve(directory,'world-highways-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
