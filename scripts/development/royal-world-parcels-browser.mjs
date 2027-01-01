import {selectSettlement} from './royal-world-markers.mjs';
import world42 from '../../tests/batch04/world42.cjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwMountainWorld,nwMountainRecipe} from '../../src/native/mountains.js';
import {nwStreetParcels} from '../../src/native/street-parcels.js';
import {nwEarthPreset} from '../../src/native/earth.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import {nwGeometryPathHitsPolygons,nwGeometryPolygonsContact,nwGeometryPointLocation} from '../../src/native/engine/world-geometry.js';

const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');
const project=a=>JSON.parse(new TextDecoder().decode(a.bytes)).project;
const streets={...nwEarthPreset(),formatVersion:21,form:'plateaus',baseVersion:15,
 regionPlan:{seed:42,count:5,pin:[292.5,-286],locked:false,streetSeed:42}};
const withLots=(p,parcelSeed)=>({...p,formatVersion:22,regionPlan:{...p.regionPlan,parcelSeed}});
export function verifyParcelReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['frontage','ownership','replay','preservation','editing'])assert.equal(r[k],true,k);
}

export function verifyParcelWorld(base,city){
 const w=project(city).world,prior=project(base).world;
 const lots=w.entities.filter(e=>e.kind==='parcel'),ids=new Set(lots.map(e=>e.id));
 assert.equal(lots.length,city.summary.parcels.count);assert(lots.length);
 assert.equal(norm(w.entities.filter(e=>!ids.has(e.id))),norm(prior.entities));
 assert.equal(norm(w.relations.filter(e=>!ids.has(e.sourceId))),norm(prior.relations));
 assert(!w.entities.some(e=>['building','accessPath'].includes(e.kind)));
 const owners=new Map(w.relations.filter(e=>e.kind==='admin-owner').map(e=>[e.sourceId,e.targetId]));
 const entities=new Map(w.entities.map(e=>[e.id,e]));
 const routes=[...city.plan.roads,...city.plan.paths.filter(e=>e.kind==='bridgeSpan')];
 // Regional roads are 5 m wide. Identify local segments independently
 // of allocation order and of the fresh namespaces assigned on replay.
 const local=city.plan.roads.filter(r=>r.width<5);
 assert.equal(local.length,base.summary.local.streets);
 const carriers=new Set(w.entities.filter(e=>e.kind==='bridgeSpan').flatMap(e=>e.geometry.intervals.map(v=>v.carrierId)));
 const frontage=city.plan.roads.filter(r=>!r.incline&&!carriers.has(r.id))
  .flatMap(r=>r.points.slice(1).map((b,i)=>({a:r.points[i],b,width:r.width})));
 const water=city.plan.areas.filter(e=>e.kind==='waterBody');
 for(const [i,l] of lots.entries()){
  const m=nwCreateStructureMeter(),polys=l.geometry.polygons;
  const district=entities.get(owners.get(l.id));assert.equal(district.kind,'region');
  assert.equal(entities.get(owners.get(district.id)).kind,'region');
  for(const q of polys[0].outer)assert.equal(nwGeometryPointLocation(q,district.geometry.polygons,m),'inside');
  for(const r of routes)assert(!nwGeometryPathHitsPolygons(r.points,r.width/2,polys,m));
  for(const a of water)assert(!nwGeometryPolygonsContact(a.polygons,polys,m));
  for(let j=0;j<i;j++)assert(!nwGeometryPolygonsContact(polys,lots[j].geometry.polygons,m));
  // Independently project both front corners onto the same finite street.
  assert(frontage.some(({a,b,width})=>{
   const x=b.x-a.x,y=b.y-a.y,len=Math.hypot(x,y);
   return polys[0].outer.slice(0,2).every(q=>{
    const dx=q.x-a.x,dy=q.y-a.y,s=(x*dx+y*dy)/len;
    return s>0&&s<len&&Math.abs(Math.abs(x*dy-y*dx)/len-width/2-.65)<.001;
   });
  }));
 }
 const host=nwCreateEditorHost(),other=nwCreateEditorHost();
 host.open(city.bytes);
 const e=lots[0],outer=e.geometry.polygons[0].outer;
 const edit=host.previewLand({operation:'reshape',targetId:e.id,polygons:[{holes:[],outer:outer.map((q,i)=>i?q:{x:q.x+.05,y:q.y})}]});
 host.applyMove(edit,edit.effects.map(x=>x.id));
 const after=host.view().document.project.world;assert.notDeepEqual(after,w);
 host.undo();assert.deepEqual(host.view().document.project.world,w);
 host.redo();other.open(host.save());assert.deepEqual(other.view().document.project.world,after);
}
export function checkParcels(){
 const base=nwMountainWorld(streets),p=withLots(streets,42),city=nwMountainWorld(p);
 verifyParcelWorld(base,city);
 const reroll=nwStreetParcels(base,withLots(streets,0xffffffff));
 verifyParcelWorld(base,reroll);
 assert.notEqual(norm(project(city)),norm(project(reroll)));
 assert(norm(project(city))===norm(project(nwMountainWorld(city.recipe))));
 for(const seed of [-1,-0,.1,null,4294967296])assert.throws(()=>nwMountainRecipe(withLots(streets,seed)));
 assert.throws(()=>nwMountainRecipe({...p,formatVersion:21}));
 assert.throws(()=>nwMountainRecipe({...streets,formatVersion:22}));
 return project(city);
}
export async function qualifyParcelBrowser(browser,engine,directory){
 const expected=checkParcels(),{source,sha256}=await verifyNativePreview();
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const a=k=>page.locator('#nw-studio').locator('#earth-'+k);
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-use').disabled);
 const read=()=>page.evaluate(()=>Mappo.world.getSnapshot().project);
 async function save(){
  const [f]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
  return JSON.parse(await readFile(await f.path(),'utf8'));
 }
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const before=await read();
  await page.locator('#nw-generation-studio').click();
  await a('file').setInputFiles(world42);await ready();
  assert.equal((await save()).formatVersion,28);await a('build').selectOption('4');await ready();
  assert.equal((await save()).stage,22);
  await a('file').setInputFiles({name:'streets.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(streets))});
  await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-build').value==='3');
  await ready();assert.equal((await save()).formatVersion,21);
  await a('build').selectOption('4');await ready();
  const p=await save();assert.deepEqual(p,withLots(streets,42));
  assert.match(await a('stats').innerText(),/[1-9]\d* parcels/);
  await selectSettlement(page,p,2);
  await page.screenshot({path:resolve(directory,'world-parcels-'+engine+'.png')});
  await a('open-seeds').click();
  await a('parcel-roll').click();await ready();
  const changed=await save();assert.notEqual(changed.regionPlan.parcelSeed,42);
  assert.deepEqual(changed,withLots(streets,changed.regionPlan.parcelSeed));
  await a('parcel-seed').fill('42');await ready();
  assert.deepEqual(await save(),p);assert.deepEqual(await read(),before);
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  assert(norm(await read())===norm(expected),'Applied parcel layout differs from Node');
  await page.evaluate(()=>Mappo.world.reset({replace:true}));
  assert(norm(await read())===norm(expected),'Reset changed parcels');assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   frontage:true,ownership:true,replay:true,preservation:true,editing:true};
  await writeFile(resolve(directory,'world-parcels-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
