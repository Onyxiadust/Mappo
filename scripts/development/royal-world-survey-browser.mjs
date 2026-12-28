import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwEarthPreset} from '../../src/native/earth.js';
import {nwMountainWorld} from '../../src/native/mountains.js';
import {nwGreatSurvey,nwSurveyChoices,nwRankDraft} from '../../src/native/great-survey.js';
import {nwSurveyExtent} from '../../src/native/topography.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';

const terrain={...nwEarthPreset(),formatVersion:17,form:'mixed',width:2000,height:1600,locked:true,
 water:{mode:'mixed',seed:42,width:12,count:8,lakes:10,coasts:5,shore:'islands',density:'exact',locked:false}};
export function verifySurveyReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['extent','shore','clearance','inspection','preserved'])assert.equal(r[k],true,k);
}
export function checkSurvey(){
 const dry=nwGreatSurvey(nwMountainWorld({...nwEarthPreset(),form:'flat',width:6000,height:240}));
 assert.equal(dry.counts.clear,dry.cols*dry.rows);
 assert.equal(nwSurveyChoices(dry,'shore').length,0);
 assert.equal(nwSurveyChoices(dry,'high').length,0);
 assert.equal(nwSurveyChoices(dry,'balanced').length,1);
 const city=nwMountainWorld(terrain),copy=city.bytes.slice(),grid=nwGreatSurvey(city);
 assert.deepEqual(city.bytes,copy);
 assert.deepEqual(nwSurveyChoices(nwGreatSurvey(nwMountainWorld(terrain)),'balanced'),nwSurveyChoices(grid,'balanced'));
 assert(grid.patches.length>3);
 assert.equal(nwSurveyChoices(grid,'balanced').length,grid.patches.length);
 assert.equal(nwSurveyChoices(grid,'space',terrain.width+1).length,0);
 assert(nwSurveyChoices(grid,'shore').length>0);
 assert(nwSurveyChoices(grid,'high').every(s=>s.height>0));
 for(const [i,cell] of grid.cells.entries()){
  const s=grid.sites[i];assert.equal(!!s,cell.kind==='clear');
  if(!s)continue;
  assert(Math.abs(s.x)+s.span/2<=terrain.width/2&&Math.abs(s.y)+s.span/2<=terrain.height/2);
  const radius=(s.span/grid.size-1)/2;
  for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++)
   assert.equal(grid.cells[i+dy*grid.cols+dx].patch,s.patch);
 }
 const rect=(x,y,w,h)=>({kind:'area',z:0,polygons:[{outer:[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}],holes:[]}]});
 const entities=[{id:'e:'+'a'.repeat(32)+':1',kind:'terrainBand',origin:'generated',geometry:rect(-29,-29,58,58),
  payload:{name:'Shelf',deltaMm:10000,parentId:null}},
  {id:'e:'+'a'.repeat(32)+':2',kind:'waterBody',geometry:rect(38,-6,1,12),payload:{waterKind:'river'}}];
 const test=nwRankDraft(nwSurveyExtent({world:{entities}},100,100,10,nwCreateStructureMeter()));
 assert.equal(test.sites[55].walk,null);assert.equal(test.sites[55].span,30);
 assert.equal(test.cells[58].kind,'water');assert.equal(test.sites[59].walk,1);
 assert.equal(test.cells[57].kind,'rim');
}
export async function qualifySurveyBrowser(browser,engine,directory){
 checkSurvey();
 const {source,sha256}=await verifyNativePreview();
 const page=await browser.newPage({viewport:{width:1600,height:1030},offline:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const studio=page.locator('#nw-studio'),a=k=>studio.locator('#earth-'+k);
 const ready=()=>page.waitForFunction(()=>!document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-use').disabled);
 async function save(){
  const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
  return readFile(await file.path(),'utf8');
 }
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  await page.locator('#nw-generation-studio').click();
  await a('file').setInputFiles({name:'isles.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(terrain))});
  await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('earth-water').value==='mixed');
  await ready();
  const before=await save();assert.deepEqual(JSON.parse(before),terrain);
  await a('survey').selectOption('balanced');await a('minimum').fill('60');
  const first=await a('site').innerText();assert.match(first,/clear width/);
  await a('next').click();assert.notEqual(await a('site').innerText(),first);
  await a('prev').click();assert.equal(await a('site').innerText(),first);
  await page.screenshot({path:resolve(directory,'world-survey-'+engine+'.png')});
  await a('survey').selectOption('shore');assert.match(await a('site').innerText(),/by level ground/);
  await a('map').click();assert.match(await a('survey-status').innerText(),/Inspecting|Area/);
  await a('minimum').fill('9999');assert.match(await a('survey-status').innerText(),/No matching/);
  await a('minimum').fill('0');await a('survey').selectOption('high');
  assert.match(await a('site').innerText(),/elevation [1-9]/);
  await a('survey').selectOption('space');assert.equal(await save(),before);
  await a('survey').selectOption('shore');
  for(const kind of ['coast','lakes','rivers']){
   await a('enable-'+kind).uncheck();await ready();
   assert(!(await a('enable-'+kind).isChecked()));
  }
  assert.match(await a('site').innerText(),/No reachable shore/);
  await a('survey').selectOption('off');assert(await a('survey-bar').isHidden());
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   extent:true,shore:true,clearance:true,inspection:true,preserved:true};
  await writeFile(resolve(directory,'world-survey-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
