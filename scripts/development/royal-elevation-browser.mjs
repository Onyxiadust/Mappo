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
 }catch(error){
  console.error('Royal Elevation trial',engine,errors,await get('status').textContent().catch(()=>null));throw error;
 }finally{await page.close();await rm(tmp,{force:true,recursive:true});}
}
