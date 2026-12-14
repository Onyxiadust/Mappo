// Separate offline trial page. Only the compile-time switch differs from
// the maintained graph. This is never published as the playable artifact.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {nwReadMountedArchive,nwCaptureCameraFrame,nwFramePoint} from './native-browser-helpers.mjs';
import {openReplacingCity} from './native-replacement-actions.mjs';
export async function proveTerrainGestures(browser,engine,directory,empty){
 const html=await readFile(resolve(directory,'mappo-new-world.html'),'utf8');
 const gate='const NW_TERRAIN_ADMISSION=false;';
 assert.equal(html.split(gate).length,2);
 const tmp=await mkdtemp(resolve(tmpdir(),'mappo-elevation-'));
 const page=await browser.newPage({viewport:{width:1600,height:900},offline:true});
 const get=id=>page.locator('#nw-'+id),errors=[];
 page.on('pageerror',err=>errors.push(String(err)));page.setDefaultTimeout(12000);
 try{
  const path=resolve(tmp,'trial.html');
  await writeFile(path,html.replace(gate,'const NW_TERRAIN_ADMISSION=true;'));
  await page.goto(pathToFileURL(path).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const open=async doc=>{
   await openReplacingCity(get('open'),{name:'terraces.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  };
  await open({...empty,workspace:{schemaVersion:2,view:{camera:{x:0,y:0,zoom:4},fitOnLoad:false}}});
  await get('terrain-toggle').click();
  const read=()=>page.evaluate(nwReadMountedArchive);
  const draw=async(size,rise,cancel=false)=>{
   const frame=await nwCaptureCameraFrame(read,()=>get('map').boundingBox());
   await get('terrain-height').fill(String(rise));await get('terrain-draw').click();
   for(const [x,y] of [[-size,-size],[size,-size],[size,size],[-size,size]]){
    const p=nwFramePoint(frame,{x,y});await page.mouse.click(p.x,p.y);
   }
   await get('map').focus();await page.keyboard.press('e');
   assert(await get('apply').isEnabled(),await get('status').textContent());
   await page.keyboard.press(cancel?'Escape':'e');
   if(!cancel)assert.equal((await page.evaluate(()=>window.Mappo.edit.lastAttempt())).success,true,await get('status').textContent());
  };
  await draw(36,25,true);assert.equal((await read()).project.world.entities.length,0);
  await draw(36,25);await get('terrain-support').click();await draw(24,35);
  await get('terrain-support').click();await draw(12,-20);
  const sample=()=>page.evaluate(()=>[50,30,18,0].map(x=>window.Mappo.world.surface({x,y:0}).heightMm));
  assert.deepEqual(await sample(),[0,25000,60000,40000]);
  const saved=await read();assert.equal(saved.formatVersion,9);assert.deepEqual(saved.requiredDomains,['mappo.terrain/1']);
  await open(saved);assert.deepEqual(await sample(),[0,25000,60000,40000]);assert.deepEqual(errors,[]);
  console.log('Royal Elevation trial passed',engine,'drawing, cancellation, nested levels, portable reopen');
  // Open the actual saved bytes in the other engine in this job, edit the
  // reopened parent and return its saved document to the first browser.
  const peerName=engine==='chromium'?'firefox':'chromium';
  const peer=await (await import('playwright'))[peerName].launch({headless:true});
  try{
   const other=await peer.newPage({viewport:{width:1600,height:900},offline:true});other.setDefaultTimeout(12000);
   await other.goto(pathToFileURL(path).href);
   await other.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
   await openReplacingCity(other.locator('#nw-open'),{name:'exchange.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});
   await other.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
   const returned=await other.evaluate(()=>{
    const {world,edit}=window.Mappo;
    const parent=world.getEntities('terrainBand').find(e=>e.payload.parentId===null);
    const command={operation:'terrain-height',targetId:parent.id,deltaMm:26000};
    const change=edit.preview(command);edit.apply(change.reviewId,change.effects.map(e=>e.id));
    const sample=()=>world.surface({x:0,y:0}).heightMm;
    const result=[sample()];edit.undo();result.push(sample());edit.redo();result.push(sample());return result;
   });
   assert.deepEqual(returned,[41000,40000,41000]);
   await open(await other.evaluate(nwReadMountedArchive));
   assert.deepEqual(await sample(),[0,26000,61000,41000]);
  }finally{await peer.close();}
  const key=async k=>{await get('map').focus();await page.keyboard.press(k);};
  const apply=async()=>{
   assert(await get('apply').isEnabled(),await get('status').textContent());
   await key('e');assert.equal((await page.evaluate(()=>window.Mappo.edit.lastAttempt())).success,true,await get('status').textContent());
  };
  const point=async(x,y)=>nwFramePoint(await nwCaptureCameraFrame(read,()=>get('map').boundingBox()),{x,y});
  const manifest=JSON.parse(await readFile(new URL('../../docs/api/0.73.0/manifest.json',import.meta.url),'utf8'));
  const inventory=await page.evaluate(()=>({version:Mappo.apiVersion,capabilities:Mappo.capabilities,methods:['world','edit','events'].flatMap(k=>Object.keys(Mappo[k]).filter(m=>typeof Mappo[k][m]==='function').map(m=>k+'.'+m)).sort()}));
  assert.equal(inventory.version,manifest.apiVersion);assert.deepEqual(inventory.capabilities,manifest.capabilities);
  assert.deepEqual(inventory.methods,Object.keys(manifest.methods).sort());
  const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
  const beforeDraw=await snap();
  const origin=await point(0,0);await get('terrain-draw').click();await page.mouse.click(origin.x,origin.y);await key('Backspace');
  await page.mouse.click(origin.x,origin.y);await key('e');
  assert.equal(await get('apply').isEnabled(),false);assert.deepEqual(await snap(),beforeDraw);
  await key('Escape');
  const pick=await point(0,0);await page.mouse.click(pick.x,pick.y);
  const leaf=await get('entity').inputValue();
  assert.equal(leaf,await page.evaluate(()=>window.Mappo.world.surface({x:0,y:0}).bandId));
  await get('terrain-toggle').click();
  await get('terrain-mode').selectOption('absolute');await get('terrain-height').fill('42');
  await get('terrain-adjust').click();await apply();
  assert.deepEqual(await sample(),[0,26000,61000,42000]);
  await get('terrain-angle').fill('90');await get('terrain-sx').fill('0.25');await get('terrain-sy').fill('0.25');
  await get('terrain-transform').click();await apply();
  await get('terrain-dx').fill('13');await get('terrain-copy').click();await apply();
  assert.equal((await read()).project.world.entities.length,4);
  await get('terrain-retire').click();await apply();
  assert.equal((await read()).project.world.entities.length,3);
  const a=await point(0,0);await page.mouse.click(a.x,a.y);
  assert.equal(await get('entity').inputValue(),leaf);
  await get('map').focus();await page.keyboard.down('q');
  try{await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(a.x+24,a.y,{steps:6});await page.mouse.up();}
  finally{await page.keyboard.up('q');}
  await apply();
  const afterMove=(await read()).project.world.entities.find(e=>e.id===leaf);
  await get('terrain-vertices').click();
  assert.equal(await get('vertex-mode').inputValue(),'points',await get('status').textContent());
  const v=afterMove.geometry.polygons[0].outer[0],grip=await point(v.x,v.y);
  await page.mouse.move(grip.x,grip.y);await page.mouse.down();await page.mouse.move(grip.x+5,grip.y+4,{steps:4});await page.mouse.up();
  await apply();
  const afterVertex=(await read()).project.world.entities.find(e=>e.id===leaf);
  assert.notDeepEqual(afterVertex.geometry,afterMove.geometry);
  assert.deepEqual(errors,[]);
  console.log('Royal Sculptor trial passed',engine,'exchange, inherited height, undo/redo, copy, delete, rotate, scale, Q and vertex drag');
 }catch(error){
  console.error('Royal Elevation trial',engine,errors,await get('status').textContent().catch(()=>null));throw error;
 }finally{await page.close();await rm(tmp,{force:true,recursive:true});}
}
