import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwEarthPreset} from '../../src/native/earth.js';
import {nwMountainWorld,nwMountainRecipe,nwRollLandscape} from '../../src/native/mountains.js';
import {nwGreatSurvey,nwSurveyChoices} from '../../src/native/great-survey.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

const land={...nwEarthPreset(),formatVersion:17,form:'mixed',width:2000,height:1600,locked:true,
 water:{mode:'mixed',seed:42,width:12,count:8,lakes:10,coasts:5,shore:'islands',density:'exact',locked:false}};
const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');
const project=city=>JSON.parse(new TextDecoder().decode(city.bytes)).project;
const terrain=doc=>norm(doc.world.entities.filter(e=>['terrainBand','waterBody'].includes(e.kind)));
export function verifyFoundingReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['terrain','access','replay','apply','shortfall'])assert.equal(r[k],true,k);
}
export function checkVillageAccess(doc,count){
 const es=doc.world.entities,of=kind=>es.filter(e=>e.kind===kind);
 assert.equal(of('settlement').length,1);
 for(const k of ['building','parcel','accessPath'])assert.equal(of(k).length,count);
 const reached=new Set([of('junction')[0].id]);
 const roads=of('road');
 for(let n=-1;n!==reached.size;){
  n=reached.size;
  for(const {payload:{startId:a,endId:b}} of roads)if(reached.has(a)||reached.has(b)){reached.add(a);reached.add(b);}
 }
 assert.equal(reached.size,of('junction').length);
 const edges=doc.world.relations;
 for(const e of of('building')){
  assert.equal(e.payload.functionalClass,'access-required');
  const path=edges.find(r=>r.sourceId===e.id&&r.kind==='access-binding').targetId;
  const road=edges.find(r=>r.sourceId===path&&r.kind==='connection').targetId;
  assert(roads.some(r=>r.id===road));
 }
}
export function checkFounding(){
 const base=nwMountainWorld(land),grid=nwGreatSurvey(base);
 const charter=(mode,target)=>{
  const {x,y}=nwSurveyChoices(grid,mode,60)[0];
  return {...land,formatVersion:18,baseVersion:17,founding:{x,y,target,seed:42,locked:false}};
 };
 const p=charter('balanced',20),city=nwMountainWorld(p),doc=project(city);
 assert.equal(terrain(doc),terrain(project(base)));checkVillageAccess(doc,20);
 const a=nwCreateEditorHost(),b=nwCreateEditorHost();
 a.open(city.bytes);b.open(a.save());assert.deepEqual(a.view().document.project.world,b.view().document.project.world);
 assert.equal(norm(project(nwMountainWorld(JSON.parse(JSON.stringify(p))))),norm(doc));
 const different=project(nwMountainWorld({...p,founding:{...p.founding,seed:76}}));
 assert.notEqual(norm(different),norm(doc));assert.equal(terrain(different),terrain(doc));
 const small=nwMountainWorld(charter('high',500)),f=small.summary.founding;
 assert(f.height>0&&f.placed>0&&f.placed<500&&f.reason);checkVillageAccess(project(small),f.placed);
 assert.throws(()=>nwRollLandscape({...p,founding:{...p.founding,locked:true}},'civilization'));
 for(const change of [{seed:-1},{target:0},{target:1.5},{x:Infinity},{foo:1}])
  assert.throws(()=>nwMountainRecipe({...p,founding:{...p.founding,...change}}));
 const wet=grid.cells.find(c=>c.kind==='water');
 assert.throws(()=>nwMountainWorld({...p,founding:{...p.founding,x:wet.x+grid.size/2,y:wet.y+grid.size/2}}),/clear/);
}
export async function qualifyFoundingBrowser(browser,engine,directory){
 checkFounding();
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
  await page.locator('#nw-generation-studio').click();await studio.locator('#terrain-only').click();await ready();
  await load(JSON.stringify(land));
  await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-water').value==='mixed');
  await ready();await a('find').click();const spot=await a('site').innerText();
  await a('found').click();await ready();
  assert.match(await a('outcome').innerText(),/20 of 20 buildings/);
  await a('town-lock').check();await ready();assert(await a('town-roll').isDisabled());
  await a('town-lock').uncheck();await ready();
  const text=await save();assert.equal(JSON.parse(text).formatVersion,18);
  const doc=await page.evaluate(text=>JSON.parse(Mappo.world.previewLandscape({text}).archive).project,text);
  checkVillageAccess(doc,20);
  await page.screenshot({path:resolve(directory,'world-village-'+engine+'.png')});
  await a('overview').check();await page.screenshot({path:resolve(directory,'world-overview-'+engine+'.png')});
  await a('homes').fill('13');await ready();assert.match(await a('outcome').innerText(),/13 of 13/);
  await a('town-roll').click();await ready();assert.notEqual(await a('town-seed').inputValue(),'42');
  await a('return').click();assert.equal(await a('site').innerText(),spot);
  await load(text);await a('homes').waitFor({state:'visible'});await ready();
  assert.equal(await save(),text);assert.deepEqual(await read(),prior);
  await a('use').click();
  if(await page.locator('#nw-replace').isVisible())await page.locator('#nw-replace-discard').click();
  assert.equal(norm(await read()),norm(doc));
  await page.evaluate(()=>Mappo.world.reset({replace:true}));
  assert.equal(norm(await read()),norm(doc));assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   terrain:true,access:true,replay:true,apply:true,shortfall:true};
  await writeFile(resolve(directory,'world-village-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
