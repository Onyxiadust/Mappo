import {selectSettlement} from './royal-world-markers.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

import {nwMountainWorld,nwMountainRecipe} from '../../src/native/mountains.js';
import {checkHighwayAccess} from './royal-world-highways-browser.mjs';

const preset={"format":"mappo-mountain-preset","formatVersion":26,"name":"Offshore islands","seed":42,"form":"mixed","width":2000,"height":1600,"intensity":"medium","roughness":55,"locked":true,"water":{"mode":"mixed","seed":42,"width":12,"count":8,"lakes":10,"coasts":5,"shore":"islands","density":"exact","locked":false},"baseVersion":17,"regionPlan":{"seed":42,"count":5,"pin":[441,451.5],"locked":false,"streetSeed":42,"parcelSeed":42,"density":{"0":100},"buildingSeed":42,"architecture":{"family":"auto","complexity":75,"variety":85,"layout":"auto","trade":"auto","share":35,"stage":3,"profile":"auto","material":"auto","labels":true,"charter":null,"pack":null}},"stage":25};
const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');
export function verifyKingdomReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['routes','markets','access','replay'])assert.equal(r[k],true,k);
}

// Independently relax both directions of every accepted highway. Local
// streets are deliberately excluded from these inter-town distances.
export function checkKingdom(city){
 const {regionPlan:{centers},highways}=city.summary;
 const {project}=JSON.parse(new TextDecoder().decode(city.bytes));
 const es=project.world.entities,points=new Map(es.filter(e=>e.kind==='junction').map(e=>[e.id,e.geometry.position]));
 const serial=e=>Number(e.id.split(':').at(-1));
 const roads=es.filter(e=>e.kind==='road').sort((a,b)=>serial(a)-serial(b)).slice(0,highways.roads);
 const at=c=>[...points].find(([,q])=>q.x===c.x&&q.y===c.y)?.[0];
 const edges=roads.map(({payload:{startId:a,endId:b},geometry:g})=>{
  const line=[points.get(a),...g.interior,points.get(b)];
  return [a,b,line.slice(1).reduce((v,q,i)=>v+Math.hypot(q.x-line[i].x,q.y-line[i].y),0)];
 });
 const hubs=centers.filter(c=>c.hub),distances=new Map();
 for(const hub of hubs){
  const dist=new Map([[at(hub),0]]);
  for(let changed=true;changed;){
   changed=false;
   for(const [a,b,len] of edges)for(const [u,v] of [[a,b],[b,a]]){
    const d=dist.get(u)+len;
    if(d<(dist.get(v)??Infinity)){dist.set(v,d);changed=true;}
   }
  }
  distances.set(hub.id,dist);
 }
 for(const c of centers){
  if(c.hub){assert.equal(c.servedBy,c.id);continue;}
  const id=at(c);assert(id);
  const d=distances.get(c.servedBy).get(id);
  assert.equal(Math.round(d),c.distance);
  assert.equal(c.distance,Math.round(Math.min(...hubs.map(h=>distances.get(h.id).get(id)??Infinity))));
 }
 return project;
}
export function checkRegion(){
 const {seed,count,pin,locked}=preset.regionPlan;
 const roads={...preset,stage:20,regionPlan:{seed,count,pin,locked}};
 const {stage,...before}=roads;
 const old=nwMountainWorld({...before,formatVersion:20}),city=nwMountainWorld(roads);
 checkHighwayAccess(old);checkHighwayAccess(city);
 assert.equal(old.summary.highways.connected,1);assert.equal(city.summary.highways.connected,5);
 assert(city.summary.highways.additional>0);
 const land=c=>norm(checkKingdom(c).world.entities.filter(e=>['terrainBand','waterBody','region'].includes(e.kind)));
 assert.equal(land(city),norm(JSON.parse(new TextDecoder().decode(old.bytes)).project.world.entities.filter(e=>['terrainBand','waterBody','region'].includes(e.kind))));
 const one=nwMountainWorld({...roads,regionPlan:{...roads.regionPlan,count:1}});
 assert.equal(one.summary.regionPlan.centers[0].role,'Independent town');
 assert.throws(()=>nwMountainRecipe({...roads,stage:26}));
 const full=nwMountainWorld(preset),rows=full.summary.regionPlan.centers;
 assert(rows.some(c=>c.satellite));assert.equal(rows.filter(c=>c.role==='Capital').length,1);
 assert.equal(rows[0].pinned,true);assert(!rows[0].hub);
 assert.equal(full.summary.buildings.count-full.summary.buildings.rural,full.summary.parcels.count);
 return checkKingdom(full);
}
export async function qualifyKingdomBrowser(browser,engine,directory){
 const reference=checkRegion();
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
  await a('file').setInputFiles({name:'kingdom.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))});
  await ready();
  assert.equal(await a('build').inputValue(),'5');
  const save=async()=>{
   const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
   return JSON.parse(await readFile(await file.path(),'utf8'));
  };
  const initial=await save();assert.deepEqual(initial,preset);
  await a('open-civilization').click();
  await a('kingdom').uncheck();await ready();
  assert.equal((await save()).formatVersion,25);
  await a('kingdom').check();await ready();
  assert.deepEqual(await save(),initial);
  assert.match(await a('region-result').innerText(),/5 of 5 linked/);
  assert.match(await a('centers').innerText(),/Capital/);
  await page.screenshot({path:resolve(directory,'kingdom-'+engine+'.png')});
  await selectSettlement(page,preset,1);
  assert.match(await a('service').innerText(),/m by road/);
  await page.screenshot({path:resolve(directory,'outpost-'+engine+'.png')});
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#nw-save').click()]);
  const host=nwCreateEditorHost();host.open(await readFile(await download.path()));
  const project=host.view().document.project;
  const routes=p=>norm(p.world.entities.filter(e=>['road','junction','bridgeSpan'].includes(e.kind)));
  assert.equal(routes(project),routes(reference));
  const next=nwCreateEditorHost();next.open(host.save());
  assert.deepEqual(next.view().document.project,project);
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   routes:true,markets:true,access:true,replay:true};
  await writeFile(resolve(directory,'world-kingdom-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
