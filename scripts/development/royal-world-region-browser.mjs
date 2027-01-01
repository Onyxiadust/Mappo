import world42 from '../../tests/batch04/world42.cjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwEarthPreset} from '../../src/native/earth.js';
import {nwMountainWorld,nwMountainRecipe,nwRollLandscape} from '../../src/native/mountains.js';
import {nwGreatSurvey} from '../../src/native/great-survey.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

const land={...nwEarthPreset(),formatVersion:17,form:'mixed',width:2000,height:1600,locked:true,
 water:{mode:'mixed',seed:42,width:12,count:8,lakes:10,coasts:5,shore:'islands',density:'exact',locked:false}};
const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');
const project=city=>JSON.parse(new TextDecoder().decode(city.bytes)).project;
const terrain=doc=>norm(doc.world.entities.filter(e=>['terrainBand','waterBody'].includes(e.kind)));
export function verifyRegionalReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['autonomy','corridors','replay','apply','overrides'])assert.equal(r[k],true,k);
}
export function checkRegional(){
 const base=nwMountainWorld(land),grid=nwGreatSurvey(base);
 const p={...land,formatVersion:19,baseVersion:17,regionPlan:{seed:42,count:0,pin:null,locked:false}};
 const plan=fields=>nwMountainWorld({...p,regionPlan:{...p.regionPlan,...fields}});
 const city=plan({}),doc=project(city),r=city.summary.regionPlan;
 assert(r.centers.length>1);assert.equal(terrain(doc),terrain(project(base)));
 assert.equal(doc.world.entities.length-project(base).world.entities.length,r.centers.length);
 assert(!doc.world.entities.some(e=>e.kind==='settlement'));
 assert.equal(doc.world.entities.filter(e=>e.kind==='region').length,r.centers.length);
 assert.equal(doc.world.relations.length,0);
 const a=nwCreateEditorHost(),b=nwCreateEditorHost();
 a.open(city.bytes);b.open(a.save());assert.deepEqual(a.view().document.project.world,b.view().document.project.world);
 assert.deepEqual(plan({}).summary.regionPlan,r);
 const other=plan({seed:67});
 assert.notDeepEqual(other.summary.regionPlan.centers,r.centers);assert.equal(terrain(project(other)),terrain(doc));
 const used=new Set();
 for(const c of r.centers){
  // Check every survey cell under the radial triangles, including those
  // beyond the initial core. Neighbors cannot occupy the same cell.
  const patch=grid.sites[c.i].patch,own=new Set();
  assert(c.outer.length>4);
  for(const [i,p] of c.outer.entries()){
   const q=c.outer[(i+1)%c.outer.length];
   assert((p.x-c.x)*(q.y-c.y)>(q.x-c.x)*(p.y-c.y));
   const xs=[p.x,q.x,c.x],ys=[p.y,q.y,c.y];
   for(const [j,s] of grid.cells.entries())if(s.x+grid.size>Math.min(...xs)&&s.x<Math.max(...xs)&&
    s.y+grid.size>Math.min(...ys)&&s.y<Math.max(...ys)){
    assert.equal(s.kind,'clear');assert.equal(s.patch,patch);assert(!used.has(j));own.add(j);
   }
  }
  assert(own.has(c.i));for(const i of own)used.add(i);
 }
 assert.equal(r.links.length,r.centers.length-1);
 for(const l of r.links){
  const from=r.centers[l.from-1],to=r.centers[l.to-1];
  assert.deepEqual(l.points[0],[from.x,from.y]);assert.deepEqual(l.points.at(-1),[to.x,to.y]);
  if(l.kind==='level')for(const [i,[x,y]] of l.points.entries()){
   assert(grid.sites.some(s=>s&&s.x===x&&s.y===y&&s.patch===grid.sites[from.i].patch));
   if(i)assert.equal(Math.hypot(l.points[i-1][0]-x,l.points[i-1][1]-y),grid.size);
  }
 }
 const high=grid.sites.find(s=>s?.height>0),pin=[high.x,high.y];
 const manual=plan({count:3,pin}).summary.regionPlan;
 assert.equal(manual.centers.length,3);assert.equal(manual.centers[0].i,high.i);
 assert(manual.links.some(l=>l.kind==='unresolved'));
 assert.throws(()=>nwRollLandscape({...p,regionPlan:{...p.regionPlan,locked:true}},'civilization'));
 for(const bad of [{count:-1},{count:.5},{seed:4294967296},{pin:[1,2]},{extra:true}])assert.throws(()=>plan(bad));
 assert.throws(()=>nwMountainRecipe({...p,baseVersion:18}));
}
export async function qualifyRegionalBrowser(browser,engine,directory){
 checkRegional();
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
  await a('file').setInputFiles(world42);await ready();await a('build').selectOption('1');
  await a('places').waitFor({state:'visible'});await ready();
  const auto=JSON.parse(await save());assert.equal(auto.wildBase,19);assert.equal(auto.regionPlan.count,0);
  await load(JSON.stringify(land));
  await page.waitForFunction(()=>
   document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-density').value==='exact');
  await ready();await a('build').selectOption('1');await ready();
  await a('places').fill('5');await ready();
  await a('open-seeds').click();
  await a('region-seed').fill('42');await ready();
  assert.match(await a('region-result').innerText(),/5 planned regions/);
  await a('region-lock').check();await ready();assert(await a('region-roll').isDisabled());
  await a('region-lock').uncheck();await ready();
  const text=await save();
  const doc=await page.evaluate(text=>JSON.parse(Mappo.world.previewLandscape({text}).archive).project,text);
  assert(!doc.world.entities.some(e=>e.kind==='settlement'));
  assert.equal(doc.world.entities.filter(e=>e.kind==='region').length,5);
  await page.screenshot({path:resolve(directory,'world-region-'+engine+'.png')});
  await a('region-roll').click();await ready();assert.notEqual(await a('region-seed').inputValue(),'42');
  await a('build').selectOption('0');await a('find').click();await a('pin').click();await ready();
  assert(JSON.parse(await save()).regionPlan.pin);await a('quick').click();await a('open-civilization').click();await a('release').click();
  await load(text);await a('places').waitFor({state:'visible'});await ready();
  assert.equal(await save(),text);assert.deepEqual(await read(),prior);
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  assert.equal(norm(await read()),norm(doc));
  await page.evaluate(()=>Mappo.world.reset({replace:true}));
  assert.equal(norm(await read()),norm(doc));assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   autonomy:true,corridors:true,replay:true,apply:true,overrides:true};
  await writeFile(resolve(directory,'world-region-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
