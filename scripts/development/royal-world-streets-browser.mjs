import {selectSettlement} from './royal-world-markers.mjs';
import world42 from '../../tests/batch04/world42.cjs';
import {nwGeometryPointLocation,nwGeometrySegmentsNear} from '../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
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
export function verifyStreetReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['streets','districts','replay','apply','preservation'])assert.equal(r[k],true,k);
}

const plateau={...nwEarthPreset(),form:'plateaus',formatVersion:20,baseVersion:15,
 regionPlan:{seed:42,count:5,pin:[292.5,-286],locked:false}};
const local=(p,streetSeed=42)=>({...p,formatVersion:21,regionPlan:{...p.regionPlan,streetSeed}});
export function verifyStreetWorld(before,city){
 const base=project(before).world,world=project(city).world,es=world.entities;
 const prior=new Set(base.entities.map(e=>e.id.split(':').at(-1)));
 const retained=e=>prior.has(e.id.split(':').at(-1));
 assert.equal(norm(es.filter(retained)),norm(base.entities));
 assert.deepEqual(city.summary.highways,before.summary.highways);
 assert.deepEqual(city.summary.regionPlan,before.summary.regionPlan);
 const {rows,streets,districts,missing}=city.summary.local;
 assert.deepEqual(missing,[]);
 assert(!es.some(e=>e.kind==='settlement'));
 assert.equal(es.filter(e=>e.kind==='region').length,districts+rows.length);
 assert.equal(es.filter(e=>e.kind==='road'&&!retained(e)).length,streets);
 assert(!es.some(e=>['parcel','building','accessPath'].includes(e.kind)));
 const owners=new Map(world.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r.targetId]));
 const junctions=es.filter(e=>e.kind==='junction'),localRoads=es.filter(e=>e.kind==='road'&&!retained(e));
 const all=new Set();
 for(const c of city.summary.regionPlan.centers){
  const at=junctions.find(e=>e.geometry.position.x===c.x&&e.geometry.position.y===c.y);
  assert(at);
  const settlement=es.find(e=>e.kind==='region'&&!owners.has(e.id)&&JSON.stringify(e.geometry.polygons[0].outer)===JSON.stringify(c.outer));
  assert(settlement&&c.outer.length>4);
  const inside=p=>nwGeometryPointLocation(p,settlement.geometry.polygons,nwCreateStructureMeter());
  assert.equal(inside(c),'inside');
  const wards=es.filter(e=>e.kind==='region'&&owners.get(e.id)===settlement.id);
  assert(wards.length>0);assert.equal(wards.length,rows[c.id-1].districts);
  let area=0;
  for(const w of wards){
   const ring=w.geometry.polygons[0].outer;
   for(const [i,p] of ring.entries()){
    const q=ring[(i+1)%ring.length];area+=(p.x*q.y-p.y*q.x)/2;
    // A cut vertex can round to either side of the original edge.
    assert(inside(p)!=='outside'||c.outer.some((q,k)=>nwGeometrySegmentsNear(p,p,q,c.outer[(k+1)%c.outer.length],1e-7,nwCreateStructureMeter())));
   }
  }
  const expected=c.outer.reduce((sum,p,i)=>{
   const q=c.outer[(i+1)%c.outer.length];return sum+(p.x*q.y-p.y*q.x)/2;
  },0);
  assert(Math.abs(area-expected)<.01);
  const reached=new Set([at.id]);
  for(let n=-1;n!==reached.size;){
   n=reached.size;
   for(const {payload:{startId:a,endId:b}} of localRoads)if(reached.has(a)||reached.has(b)){reached.add(a);reached.add(b);}
  }
  const active=localRoads.filter(e=>reached.has(e.payload.startId));
  assert(active.length>0);assert.equal(active.length,rows[c.id-1].roads);
  for(const e of active){
   assert(!all.has(e.id));all.add(e.id);
   const [a,b]=[e.payload.startId,e.payload.endId].map(id=>junctions.find(j=>j.id===id).geometry.position);
   assert.equal(inside(a),'inside');assert.equal(inside(b),'inside');
   assert(!c.outer.some((p,i)=>nwGeometrySegmentsNear(a,b,p,c.outer[(i+1)%c.outer.length],e.payload.width/2,nwCreateStructureMeter())));
  }
 }
 assert.equal(all.size,streets);
 const a=nwCreateEditorHost(),b=nwCreateEditorHost();
 a.open(city.bytes);b.open(a.save());assert.deepEqual(a.view().document.project.world,b.view().document.project.world);
 const road=localRoads[0],width=road.payload.width*.95;
 const edit=a.previewRoad({operation:'road-width',targetId:road.id,width});
 a.applyMove(edit,edit.effects.map(e=>e.id));
 a.undo();assert.deepEqual(a.view().document.project.world,world);
 a.redo();b.open(a.save());
 assert.equal(b.view().document.project.world.entities.find(e=>e.id===road.id).payload.width,width);
}
export function checkStreet(){
 const prior=nwMountainWorld(plateau),p=local(plateau),city=nwMountainWorld(p);
 verifyStreetWorld(prior,city);
 assert.equal(norm(project(nwMountainWorld(city.recipe))),norm(project(city)));
 const changed=nwMountainWorld(local(plateau,67));
 verifyStreetWorld(prior,changed);assert.notEqual(norm(project(city)),norm(project(changed)));
 const single={...plateau,form:'flat',regionPlan:{...plateau.regionPlan,count:1,pin:null}};
 verifyStreetWorld(nwMountainWorld(single),nwMountainWorld(local(single)));
 for(const seed of [-1,4294967296,0.5,null])assert.throws(()=>nwMountainRecipe(local(plateau,seed)));
 assert.throws(()=>nwMountainRecipe({...p,formatVersion:20}));
 assert.equal(nwRollLandscape(p,'civilization').regionPlan.streetSeed,42);
 return project(city);
}
export async function qualifyStreetBrowser(browser,engine,directory){
 const reference=checkStreet();
 if(engine==='chromium'){
  const wide={"format":"mappo-mountain-preset","formatVersion":20,"name":"The Great Divide","seed":42,"form":"mountains","width":6000,"height":4800,"intensity":"medium","roughness":55,"locked":true,"water":{"mode":"mixed","seed":42,"width":12,"count":32,"lakes":40,"coasts":8,"shore":"peninsulas","density":"exact","locked":false},"baseVersion":17,"regionPlan":{"seed":42,"count":0,"pin":null,"locked":false}};
  verifyStreetWorld(nwMountainWorld(wide),nwMountainWorld(local(wide)));
 }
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
  await page.locator('#nw-generation-studio').click();
  await a('file').setInputFiles(world42);await ready();
  await a('build').selectOption('3');await ready();
  await a('generate').click();await ready();
  assert(await a('form').isVisible()&&await a('water').isVisible()&&await a('places').isVisible());
  await a('form').selectOption('flat');await ready();
  assert.equal(JSON.parse(await save()).form,'flat');
  await a('places').waitFor({state:'visible'});await ready();
  assert.equal(JSON.parse(await save()).stage,21);
  await load(JSON.stringify(plateau));
  await a('places').waitFor({state:'visible'});await ready();
  assert.equal(await a('build').inputValue(),'2');
  await a('build').selectOption('3');await ready();
  assert.match(await a('road-info').textContent(),/Brown streets/);
  const text=await save();assert.equal(JSON.parse(text).regionPlan.streetSeed,42);
  const doc=await page.evaluate(text=>JSON.parse(Mappo.world.previewLandscape({text}).archive).project,text);
  assert.equal(norm(doc),norm(reference));
  await page.screenshot({path:resolve(directory,'world-streets-'+engine+'.png')});
  await selectSettlement(page,JSON.parse(text),2);
  await page.screenshot({path:resolve(directory,'street-detail-'+engine+'.png')});
  await a('open-seeds').click();
  await a('street-roll').click();await ready();
  assert.notEqual(await a('street-seed').inputValue(),'42');
  await a('build').selectOption('2');await ready();assert.equal(JSON.parse(await save()).formatVersion,20);
  await load(text);await a('places').waitFor({state:'visible'});await ready();
  assert.equal(await save(),text);assert.deepEqual(await read(),prior);
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  assert.equal(norm(await read()),norm(doc));
  await page.evaluate(()=>Mappo.world.reset({replace:true}));
  assert.equal(norm(await read()),norm(doc));assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   streets:true,districts:true,replay:true,apply:true,preservation:true};
  await writeFile(resolve(directory,'world-streets-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
