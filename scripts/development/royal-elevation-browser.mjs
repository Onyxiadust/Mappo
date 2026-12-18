import {nwCivicDefaults,nwWaterfrontDefaults,nwRepairDefaults,nwFrontageDefaults,nwClimbingDefaults,nwReservationDefaults,nwMountainRoadDefaults,nwSettlerDefaults} from '../../src/native/preview-generation.js';
import {nwLivingDefaults,nwWindingDefaults,nwWildDefaults,nwWatershedDefaults,nwEarthDefaults,nwRangeDefaults,nwForgeDefaults,nwRiverDefaults} from '../../src/native/river-town.js';
// Exercise the ordinary standalone file in each offline browser.
import {readFile} from 'node:fs/promises';
import {verifyTerrainBuild} from './royal-elevation-candidate.mjs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {nwReadMountedArchive,nwCaptureCameraFrame,nwFramePoint} from './native-browser-helpers.mjs';
import {openReplacingCity} from './native-replacement-actions.mjs';

// Each shard gets a fresh offline page. Keep dependent edits, downloads,
// undo and replay together. The standalone CLI still runs the whole set.
const suites={gestures,survey,coast,legacy,watershed,mountains,embassy};
export const terrainParts=Object.freeze(Object.keys(suites));
export async function proveTerrainGestures(browser,engine,directory,empty,part){
 if(part===undefined){
  for(const name of terrainParts)await proveTerrainGestures(browser,engine,directory,empty,name);
  return;
 }
 assert(terrainParts.includes(part));
 const path=resolve(directory,'mappo-new-world.html');
 await verifyTerrainBuild(path);
 const page=await browser.newPage({viewport:{width:1600,height:900},offline:true});
 const get=id=>page.locator('#nw-'+id),errors=[];
 page.on('pageerror',err=>errors.push(String(err)));page.setDefaultTimeout(12000);
 try{
  await page.goto(pathToFileURL(path).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const open=async doc=>{
   await openReplacingCity(get('open'),{name:'terraces.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  };
  const read=()=>page.evaluate(nwReadMountedArchive);
  const a=id=>get('studio').locator('#'+id);
  const ready=async()=>{
   // A live comparison can paint at most seven temporary previews.
   // Each must make progress within the existing 12 s action deadline.
   let stage=0;
   for(let i=0;i<8;i++){
    const result=await page.waitForFunction(previous=>{
     const root=document.querySelector('#nw-studio>div').shadowRoot;
     const use=root.getElementById('use');
     if(use?.disabled===false)return 'ready';
     const current=Number(use?.dataset.contender);
     if(current>previous&&root.getElementById('save')?.disabled&&
      root.getElementById('stats')?.textContent.includes('Comparing'))return current;
    },stage);
    const status=await result.jsonValue();await result.dispose();
    if(status==='ready')return;
    assert(status>stage&&status<=7);stage=status;
   }
   assert.fail('No final preview after the competing towns');
  };
  const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');

  await suites[part]({page,engine,get,open,read,empty,directory,path,errors,a,ready,norm});
  assert.deepEqual(errors,[]);
  console.log('TERRAIN_PASS',part,engine);
 }catch(error){
  console.error('Terrain trial',part,engine,errors,await get('status').textContent().catch(()=>null));throw error;
 }finally{await page.close();}
}

async function gestures({page,engine,get,open,read,empty,directory,path,errors}){
 await open({...empty,workspace:{schemaVersion:2,view:{camera:{x:0,y:0,zoom:4},fitOnLoad:false}}});
 await get('terrain-toggle').click();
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
 // EL10: observe actual canvas calls on the trial page, then restore the
 // drawing methods before the exchange and editing checks.
 const frame=()=>nwCaptureCameraFrame(read,()=>get('map').boundingBox());
 const display=get('terrain-display');
 assert.equal(await display.inputValue(),'relief');
 const capture=()=>get('map').evaluate(c=>c.toDataURL());
 const historyBefore=await page.evaluate(()=>Mappo.edit.history());
 const surveyBefore=await capture();
 await get('terrain-demand').fill('500');
 await get('terrain-survey').click();
 assert.match(await get('terrain-findings').textContent(),/Short by .* sites within this grid/);
 assert.notEqual(await capture(),surveyBefore);
 assert.deepEqual((await read()).project,saved.project);
 assert.deepEqual(await page.evaluate(()=>Mappo.edit.history()),historyBefore);
 await get('terrain-hide-survey').click();
 assert(await get('terrain-findings').isHidden());
 assert.equal(await capture(),surveyBefore);
 const maps=new Set();
 for(const mode of ['cartographic','elevation','relief']){
  await display.selectOption(mode);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  maps.add(await capture());
  assert.deepEqual(await sample(),[0,25000,60000,40000]);
  assert.deepEqual((await read()).project,saved.project);
  assert.deepEqual(await page.evaluate(()=>Mappo.edit.history()),historyBefore);
 }
 assert.equal(maps.size,3,'Each terrain view must paint a distinct map');
 console.log('Terrain views passed',engine);
 const beforeView=await frame();
 if(!await get('kind').isVisible())await get('selection-picker').locator('summary').click();
 await get('kind').selectOption('terrainBand');
 await page.evaluate(()=>{
  const proto=CanvasRenderingContext2D.prototype,{fillText,stroke}=proto;
  const labels=[],outlines=[];
  proto.fillText=function(text,...args){
   if(/ m · [↑↓]/.test(text))labels.push(text);
   return fillText.call(this,text,...args);
  };
  proto.stroke=function(...args){
   if(this.getLineDash().join(',')==='4,4')outlines.push(this.strokeStyle);
   return stroke.apply(this,args);
  };
  window.finishContours=()=>{Object.assign(proto,{fillText,stroke});delete window.finishContours;return {labels,outlines};};
 });
 await get('zoom-in').click();
 const zoomed=await frame();assert(zoomed.camera.zoom>beforeView.camera.zoom);
 const centre=nwFramePoint(zoomed,{x:0,y:0});
 await page.mouse.move(centre.x,centre.y);await page.mouse.down({button:'middle'});
 await page.mouse.move(centre.x+48,centre.y+32,{steps:5});await page.mouse.up({button:'middle'});
 const panned=await frame();assert.notEqual(panned.camera.x,zoomed.camera.x);
 await get('fit').click();
 const fitted=await frame();assert.notDeepEqual(fitted.camera,panned.camera);
 const {labels,outlines}=await page.evaluate(()=>window.finishContours());
 for(const label of ['25 m · ↑25 m','60 m · ↑35 m','40 m · ↓20 m'])assert(labels.includes(label),JSON.stringify(labels));
 for(const color of ['#fff3ce','#d8f1ee'])assert(outlines.includes(color),JSON.stringify(outlines));
 const inner=nwFramePoint(fitted,{x:0,y:0});await page.mouse.click(inner.x,inner.y);
 assert.equal(await get('entity').inputValue(),await page.evaluate(()=>Mappo.world.surface({x:0,y:0}).bandId));
 assert.deepEqual((await read()).project,saved.project);
 await get('kind').selectOption('auto');
 console.log('EL10 contours, terrain filter, pan, zoom, Fit and hit testing passed',engine);
 await open(saved);assert.deepEqual(await sample(),[0,25000,60000,40000]);assert.deepEqual(errors,[]);
 console.log('Royal Elevation trial passed',engine,'drawing, cancellation, nested levels, portable reopen');
 // EL06–09. Use only the mounted public API and verify the accepted revision
 // and history after each refused attempt, including a successful follow-up.
 const rejected=await page.evaluate(doc=>{
  const {world,edit}=window.Mappo;
  const state=()=>JSON.stringify([world.getSnapshot(),edit.history()]);
  const initial=state(),codes=[];
  function reject(name,call){
   let code;
   try{call();}catch(err){code=err.diagnostic?.code;}
   if(!code||state()!==initial)throw Error(name+' succeeded, lost diagnostics or mutated state');
   codes.push([name,code]);
  }
  const root=world.getEntities('terrainBand').find(b=>b.payload.parentId===null);
  reject('occupied footprint',()=>edit.preview({operation:'building-create',minX:10,minY:-4,maxX:15,maxY:4,height:3}));
  for(const requiredDomains of [[],['mappo.terrain/2'],['mappo.terrain/1','mappo.terrain/1']]){
   reject('domain',()=>world.importArchive({text:JSON.stringify({...doc,requiredDomains}),replace:true}));
  }
  const invalid=structuredClone(doc),w=invalid.project.world,ns=w.allocation.namespaces[0];
  w.entities.push({id:'e:'+ns.namespace+':'+(++ns.highWater),kind:'junction',origin:'authored',geometry:{kind:'point',position:{x:12,y:0,z:0}},payload:{}});
  reject('occupied archive',()=>world.importArchive({text:JSON.stringify(invalid),replace:true}));
  const height={operation:'terrain-height',targetId:root.id,deltaMm:26000};
  reject('extra property',()=>edit.preview({...height,extra:true}));
  const review=edit.preview(height),ids=review.effects.map(e=>e.id);
  if(ids.length!==3||new Set(ids).size!==3)throw Error('incomplete subtree consent');
  reject('partial',()=>edit.apply(review.reviewId,ids.slice(1)));
  reject('duplicate',()=>edit.apply(review.reviewId,[ids[0],ids[0],ids[2]]));
  reject('reordered',()=>edit.apply(review.reviewId,ids.slice().reverse()));
  edit.cancel(review.reviewId);
  reject('stale',()=>edit.apply(review.reviewId,ids));
  const next=edit.preview(height);
  edit.apply(next.reviewId,next.effects.map(e=>e.id));
  if(world.surface({x:0,y:0}).heightMm!==41000)throw Error('fresh edit after refusal failed');
  edit.undo();
  return codes;
 },saved);
 for(const [name,code] of rejected){
  if(name.startsWith('occupied'))assert.equal(code,'GEOMETRIC_CONFLICT',name);
  if(['partial','duplicate','reordered'].includes(name))assert.equal(code,'CONSENT_REQUIRED',name);
  if(name==='stale')assert.equal(code,'STALE_REVIEW');
 }
 assert.deepEqual((await read()).project,saved.project);
 console.log('EL06–09 mounted refusals',engine,JSON.stringify(rejected));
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
  const imported=await other.evaluate(nwReadMountedArchive);
  assert.deepEqual(imported.project,saved.project);
  assert.deepEqual(imported.requiredDomains,saved.requiredDomains);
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
 const manifest=JSON.parse(await readFile(new URL('../../docs/api/0.75.0/manifest.json',import.meta.url),'utf8'));
 const inventory=await page.evaluate(()=>({version:Mappo.apiVersion,capabilities:Mappo.capabilities,methods:['world','edit','events'].flatMap(k=>Object.keys(Mappo[k]).filter(m=>typeof Mappo[k][m]==='function').map(m=>k+'.'+m)).sort()}));
 assert.equal(inventory.version,manifest.apiVersion);assert.deepEqual(inventory.capabilities,manifest.capabilities);
 assert.deepEqual(inventory.methods,Object.keys(manifest.methods).sort());
 const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
 const beforeDraw=await snap();
 await get('terrain-parent').selectOption(await page.evaluate(()=>Mappo.world.surface({x:0,y:0}).bandId));
 await get('terrain-height').fill('5');
 await get('terrain-draw').click();
 async function vertex(x,y,count){
  await get('map').scrollIntoViewIfNeeded();
  const v=await point(x,y);
  assert.equal(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id,v),'nw-map');
  await page.mouse.click(v.x,v.y);
  assert((await get('live-feedback').textContent()).includes('· '+count+' vertices'),await get('live-feedback').textContent());
 }
 await vertex(0,0,1);await vertex(5,1,2);await key('Backspace');await key('e');
 assert.equal(await get('apply').isEnabled(),false);assert.deepEqual(await snap(),beforeDraw);
 // An invalid ring must stay editable even if another API client attempts
 // to replace the world or replay history while the user is drawing.
 for(const name of ['open','generate','undo','redo'])assert(await get(name).isDisabled(),name);
 const blocked=await page.evaluate(text=>{
  const {world,edit}=window.Mappo;
  return [()=>edit.undo(),()=>world.importArchive({text,replace:true}),()=>world.generate({preset:'small',seed:42,name:'New',replace:true})].map(fn=>{
   try{fn();return 'accepted';}catch(err){return err.diagnostic?.code;}
  });
 },JSON.stringify(saved));
 assert.deepEqual(blocked,['INVALID_INPUT','INVALID_INPUT','INVALID_INPUT']);
 await read();
 assert.match(await get('status').textContent(),/Pending edits were excluded/);
 // Complete the rejected drawing without starting another tool.
 await vertex(6,0,2);await vertex(0,6,3);
 await key('e');
 assert(await get('apply').isEnabled(),await get('status').textContent());
 assert.deepEqual(await snap(),beforeDraw);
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
 const dirty=await snap();
 await get('open').setInputFiles({name:'replace.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(empty))});
 await get('replace-cancel').click();
 assert.deepEqual(await snap(),dirty);
 console.log('EL09 protected draft resumed and dirty replacement cancelled',engine);
 assert.deepEqual(errors,[]);
 await open(saved);
 const building={operation:'building-create',minX:-4,minY:-4,maxX:4,maxY:4,height:6};
 const house=await page.evaluate(q=>Mappo.edit.preview(q),building);
 assert.match(await get('terrain-review').textContent(),/building base.*40 m/);
 await get('apply').click();
 const placed=await read(),houseId=house.effects.find(e=>e.kind==='building').id;
 assert(placed.project.world.entities.some(e=>e.id===houseId));
 const commit=async q=>page.evaluate(q=>{
  const r=Mappo.edit.preview(q);Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id));
  return r.effects;
 },q);
 await commit({operation:'land-create',minX:-6,minY:-6,maxX:6,maxY:6});
 await commit({operation:'road-draw',nodes:[{x:-8,y:8},{x:8,y:8}],width:2});
 await commit({operation:'automatic-crossing',edit:{operation:'path-create',points:[{x:-8,y:-8},{x:8,y:-8}],width:1}});
 const built=await read();
 for(const kind of ['building','parcel','road','junction','accessPath'])assert(built.project.world.entities.some(e=>e.kind===kind),kind);
 const failures=await page.evaluate(()=>{
  const {edit,world}=Mappo,result=[];
  for(const q of [{operation:'building-create',minX:10,minY:-2,maxX:14,maxY:2,height:4},
   {operation:'road-draw',nodes:[{x:11,y:-6},{x:11,y:6}],width:2},
   {operation:'terrain-retire',targetId:world.surface({x:0,y:0}).bandId}]){
   const before=JSON.stringify([edit.history(),world.getSnapshot()]);
   try{edit.preview(q);}catch(e){result.push(e.diagnostic?.code);}
   if(before!==JSON.stringify([edit.history(),world.getSnapshot()]))throw Error('Rejected placement changed town');
  }
  return result;
 });
 assert.deepEqual(failures,Array(3).fill('GEOMETRIC_CONFLICT'));
 await page.evaluate(()=>{Mappo.edit.undo();Mappo.edit.redo();});
 assert.deepEqual((await read()).project,built.project);
 await open(built);
 await get('fit').click();
 assert.deepEqual((await read()).project,built.project);
 for(const mode of ['cartographic','elevation','relief']){
  await display.selectOption(mode);
  const pos=await point(0,0);
  await page.mouse.click(pos.x,pos.y);
  assert.equal(await get('entity').inputValue(),houseId);
  assert.match(await get('terrain-base').textContent(),/40 m/);
  await page.mouse.click((await point(30,0)).x,pos.y);
 }
 console.log('Kingdom Above passed',engine,'nested building, road, junctions, parcel, path, refusal, review, pick and replay');
 const topId=await page.evaluate(()=>Mappo.world.surface({x:0,y:0}).bandId);
 const lifted=await commit({operation:'terrain-height',targetId:topId,deltaMm:-10000});
 assert(lifted.some(e=>e.id===houseId));
 assert.equal(await page.evaluate(()=>Mappo.world.surface({x:0,y:0}).heightMm),50000);
 await commit({operation:'terrain-transform',targetId:topId,dx:2,dy:0,pivotX:0,pivotY:0,angleDegrees:0,scaleX:1,scaleY:1});
 await page.evaluate(()=>{Mappo.edit.undo();Mappo.edit.undo();});
 assert.deepEqual((await read()).project,built.project);
 await open({...empty,workspace:{schemaVersion:2,view:{camera:{x:0,y:0,zoom:4},fitOnLoad:false}}});
 await commit({operation:'terrain-create',name:'Terrace',parentId:null,deltaMm:10000,
  polygons:[{outer:[{x:0,y:-30},{x:60,y:-30},{x:60,y:30},{x:0,y:30}],holes:[]}]});
 for(const x of [-30,30])await commit({operation:'junction-create',x,y:0});
 await get('terrain-toggle').click();await get('terrain-ramp').click();
 assert(await get('undo').isDisabled());
 await page.keyboard.press('Escape');
 assert(await get('undo').isEnabled());
 await get('terrain-ramp').click();
 const frame3=await frame();
 for(const [x,y] of [[-30,0],[-18,10],[30,0]]){
  const pos=nwFramePoint(frame3,{x,y});await page.mouse.click(pos.x,pos.y);
 }
 assert.match(await get('terrain-review').textContent(),/Road ramp.*10 m.*% grade/);
 await get('apply').click();
 const linked=await read();assert.equal(linked.formatVersion,10);
 assert.deepEqual(linked.requiredDomains,['mappo.terrain/1','mappo.ramps/1']);
 await page.evaluate(()=>Mappo.edit.undo());assert.equal((await read()).formatVersion,9);
 await page.evaluate(()=>Mappo.edit.redo());await open(linked);
 assert.deepEqual((await read()).project,linked.project);
 await open({...empty,workspace:{schemaVersion:2,view:{camera:{x:0,y:0,zoom:4},fitOnLoad:false}}});
 await commit({operation:'terrain-create',name:'Basin',parentId:null,deltaMm:-15000,
  polygons:[{outer:[{x:0,y:-30},{x:60,y:-30},{x:60,y:30},{x:0,y:30}],holes:[]}]});
 for(const x of [-20,20])await commit({operation:'junction-create',x,y:0});
 await get('terrain-toggle').click();await get('terrain-route').selectOption('foot');await get('terrain-ramp').click();
 const footFrame=await frame();
 for(const x of [-20,20]){
  const pos=nwFramePoint(footFrame,{x,y:0});await page.mouse.click(pos.x,pos.y);
 }
 assert.match(await get('terrain-review').textContent(),/Foot ramp.*-15 m.*37.5% grade/);
 await get('apply').click();assert.equal((await read()).project.world.entities.find(e=>e.kind==='road').payload.class,'footRamp');
 console.log('Royal Ascension passed',engine,'occupied height, translation, drawn bent ramp, undo, redo and reopen');
 await open({...empty,workspace:{schemaVersion:2,view:{camera:{x:0,y:0,zoom:2},fitOnLoad:false}}});
 await commit({operation:'terrain-create',name:'Lake district',parentId:null,deltaMm:25000,
  polygons:[{outer:[{x:-70,y:-30},{x:70,y:-30},{x:70,y:50},{x:-70,y:50}],holes:[]}]});
 await get('terrain-toggle').click();
 const drawWater=async(kind,coords)=>{
  await get('terrain-'+kind).click();
  for(const [x,y] of coords){
   await get('map').scrollIntoViewIfNeeded();
   const pos=await point(x,y);
   assert.equal(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id,pos),'nw-map',JSON.stringify(pos));
   await page.mouse.click(pos.x,pos.y);
  }
  await get('map').focus();await page.keyboard.press('e');
  assert(await get('apply').isEnabled(),await get('status').textContent());
  if(kind==='river')assert.match(await get('terrain-review').textContent(),/1 waterfall.*25 m/);
  await page.keyboard.press('e');
 };
 await drawWater('lake',[[-50,0],[-22,0],[-22,26],[-50,26]]);
 await drawWater('river',[[24,36],[24,-65]]);
 await commit({operation:'automatic-crossing',edit:{operation:'road-draw',nodes:[{x:5,y:10},{x:51,y:10}],width:3}});
 const district=await read();
 assert.equal(district.formatVersion,9);
 assert.equal(district.project.world.entities.filter(e=>e.kind==='waterBody').length,2);
 assert.equal(district.project.world.entities.filter(e=>e.kind==='bridgeSpan').length,1);
 await page.evaluate(()=>{Mappo.edit.undo();Mappo.edit.redo();});
 assert.deepEqual((await read()).project,district.project);
 await open(district);
 for(const mode of ['elevation','cartographic','relief'])await display.selectOption(mode);
 assert.deepEqual((await read()).project,district.project);
 console.log('Royal Landscape passed',engine,'lake, cascade, bridge, history and reopen');
 console.log('Royal Sculptor trial passed',engine,'exchange, inherited height, undo/redo, copy, delete, rotate, scale, Q and vertex drag');
}

async function studio({get,ready,a},advanced=true){
 await get('generation-studio').click();await a('earth-back').click();await ready();
 if(advanced)await a('studio-advanced').locator(':scope > summary').click();
}

async function survey(ctx){
 const {page,a,engine,directory}=ctx;
 await studio(ctx,false);
 assert.equal(await a('world-form').inputValue(),'valley');
 assert.equal(await a('world-layout').count(),0);
 assert.equal(await a('studio-advanced').evaluate(e=>e.open),false);
 for(const id of ['roll','world-form','basic-size','basic-relief','basic-water','recipe','target','pattern','wild-land','world-water-roll','world-town-roll']){
  assert(await a(id).isVisible(),id);
 }
 assert.equal(await a('roll').innerText(),'Randomize town');
 assert.equal(await a('basic-size').inputValue(),'Medium');
 await page.screenshot({path:resolve(directory,'generation-studio-'+engine+'.png')});
 for(const key of ['land','water','town'])await a('hold-'+key).check();
 assert(await a('roll').isDisabled());
 for(const key of ['land','water','town'])await a('hold-'+key).uncheck();
 await a('studio-advanced').locator(':scope > summary').click();
 const total=(await a('stats').innerText()).match(/(\d+) buildings \(72 main \+ (\d+) detached\).*terrain bands.*bridge/);
 assert(total&&+total[1]===72+Number(total[2])&&+total[2]>0);
 const surveyTitle=a('royal-survey').locator('summary');
 await surveyTitle.click();
 assert.equal(await a('survey-show').isChecked(),false);
 await a('survey-type').selectOption('summit');
 await a('survey-phase').selectOption('before');
 assert.match(await a('survey-site').innerText(),/squares/);
 await a('survey-visit').click();
 assert.equal(await a('survey-show').isChecked(),true);
 await a('micro-scan').click();
 assert.match(await a('micro-count').innerText(),/patches with fits .* samples/);
 assert.equal(await a('survey-show').isChecked(),false);
 await a('micro-kind').selectOption('house');
 await a('micro-rim').click();
 assert.match(await a('micro-site').innerText(),/Top fit/);
 await a('micro-grid').click();await a('micro-boxes').click();
 await a('micro-clear').click();
 assert.equal(await a('micro-site').innerText(),'');
 await a('fit').click();await surveyTitle.click();
}

async function coast(ctx){
 const {page,a,ready}=ctx;
 await studio(ctx);
 await a('world-form').selectOption('coast');await ready();
 await a('world-settings').locator('summary').click();
 assert.equal(await a('world-seed').inputValue(),'42');
 assert.equal(await a('world-center').inputValue(),'auto');
 await a('world-center').selectOption('river');await ready();
 assert.match(await a('world-civic-info').innerText(),/center/);
 assert.match(await a('world-upper-info').innerText(),/upper properties/);
 assert.match(await a('world-house-info').innerText(),/Valley households .* fitted .*Upper households .* fitted.*Decorative wings/);
 if(await a('world-bend').isEnabled()){await a('world-bend').click();assert.match(await a('world-bend-info').innerText(),/Street 1/);}
 if(await a('world-neighbors').isEnabled()){
  await a('world-neighbors').click();assert.match(await a('world-house-info').innerText(),/Neighbors 1/);
 }
 if(await a('world-house').isEnabled()){await a('world-house').click();assert.match(await a('world-house-info').innerText(),/buildings on this parcel/);}
 assert.match(await a('stats').innerText(),/roads reshaped/);
 assert.match(await a('stats').innerText(),/Waterfront groups/);
 assert.match(await a('stats').innerText(),/City centers: [1-4]/);
 await a('world-metro').click();
 await a('world-metro').click();
 assert.match(await a('world-quarter-info').innerText(),/Center [12] of [1-4] .*roads to the core/);
 if(await a('world-bank').isEnabled()){
  await a('world-bank').click();
  assert.match(await a('world-quarter-info').innerText(),/Waterfront 1 of .*near bridge approaches/);
 }
 if(await a('world-curve').isEnabled()){
  await a('world-curve').click();
  assert.match(await a('world-quarter-info').innerText(),/Road 1 of .*fixed entrances/);
 }
 await a('world-mountain').click();
 assert.match(await a('world-quarter-info').innerText(),/Mountain neighborhood 1 .* at .* m/);
 await a('world-civic').click();
 assert.match(await a('world-quarter-info').innerText(),/Valley floor/);
 assert.match(await a('world-shore-info').innerText(),/valley doors/);
 if(await a("world-shore").isEnabled()){await a("world-shore").click();assert.match(await a("world-quarter-info").innerText(),/from door to bank/);}
 assert.match(await a('world-repair-info').innerText(),/Valley access .*local only/);
 if(await a('world-descent').isEnabled()){await a('world-descent').click();assert.match(await a('world-quarter-info').innerText(),/ramps to the valley/);}
 if(await a('world-repair').isEnabled()){
  await a('world-repair').click();assert.match(await a('world-quarter-info').innerText(),/Repaired/);
 }
 await a('world-property').click();
 assert.match(await a('world-quarter-info').innerText(),/frontage .*road edge to door/);
 assert.match(await a('world-climb-info').innerText(),/Shared ramps/);
 assert.match(await a('world-reserve-info').innerText(),/Reserved .* sites tried/);
 await a('world-reserve-show').click();
 assert.equal(await a('world-reserve-show').isChecked(),true);
 if(await a('world-shared').isEnabled()){
  await a('world-shared').click();assert.match(await a('world-quarter-info').innerText(),/Shared climb/);
 }
 assert.match(await a('world-route-info').innerText(),/Valley links/);
 await a('world-ramp').click();assert.match(await a('world-quarter-info').innerText(),/% grade/);
 await a('world-roadGrade').fill('18');await ready();
 assert.match(await a('world-allocation').innerText(),/Hillside 15\/15/);
 await a('world-quarter').click();assert.match(await a('world-quarter-info').innerText(),/homes/);
 await a('world-hillside').fill('25');await ready();
 assert.match(await a('stats').innerText(),/dry high-ground groups/);
 await a('world-valleyInset').fill('80');await ready();
 assert.match(await a('flow-readout').innerText(),/2 tributaries/);
 await a('world-inspect').click();assert.match(await a('flow-readout').innerText(),/Mountain fork 1.*source/);
 await a('world-winding').fill('90');await ready();
 await a('world-sources').fill('1');await ready();
 const [riverFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const riverText=await readFile(await riverFile.path(),'utf8');
 const riverRecipe=JSON.parse(riverText);
 assert.equal(riverRecipe.formatVersion,58);assert.equal(riverRecipe.landscape.metropolis,true);assert.equal(riverRecipe.landscape.riverlands,true);assert.equal(riverRecipe.landscape.serpentine,true);assert.equal(riverRecipe.landscape.kingdoms,true);assert.equal(riverRecipe.landscape.infillLand,true);assert.equal(riverRecipe.landscape.reform,true);assert.equal(riverRecipe.landscape.confluence,true);assert.equal(riverRecipe.landscape.riverKingdom,true);assert.equal(riverRecipe.landscape.watersheds,true);assert.equal(riverRecipe.landscape.consolidate,true);assert.equal(riverRecipe.landscape.reclaimYards,true);assert.equal(riverRecipe.landscape.architectShelves,true);assert.equal(riverRecipe.landscape.reconstruct,true);assert.equal(riverRecipe.landscape.livingStreets,true);assert.equal(riverRecipe.landscape.inhabitedValley,true);assert.equal(riverRecipe.landscape.mountainLinks,true);assert.equal(riverRecipe.landscape.decorativeAccessories,true);assert.equal(riverRecipe.landscape.organicCity,true);assert.equal(riverRecipe.landscape.neighborhood,true);assert.equal(riverRecipe.landscape.universal,true);assert.equal(riverRecipe.landscape.estateStage,3);assert.equal(riverRecipe.landscape.upperHouseholds,60);assert.equal(riverRecipe.landscape.upperMasons,true);assert.equal(riverRecipe.landscape.upperArchitecture,true);assert.equal(riverRecipe.landscape.civicCenter,'river');assert.equal(riverRecipe.landscape.waterfront,true);assert.equal(riverRecipe.landscape.repairGaps,true);assert.equal(riverRecipe.landscape.fittedFrontage,true);assert.equal(riverRecipe.landscape.sharedClimbs,true);assert.equal(riverRecipe.landscape.reserveClimbs,true);assert.equal(riverRecipe.landscape.roadGrade,18);assert.equal(riverRecipe.landscape.hillside,25);assert.equal(riverRecipe.landscape.valleyInset,80);assert.equal(riverRecipe.landscape.winding,90);
 assert.equal(riverRecipe.landscape.sources,1);
}

// Keep the town settings from a real download. Only the landscape is
// replaced when loading an earlier format, just as in the combined run.
async function portable(ctx){
 const {page,a,ready}=ctx;
 await studio(ctx);
 await a('world-settings').locator('summary').click();
 const [riverFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const riverText=await readFile(await riverFile.path(),'utf8');
 const riverRecipe=JSON.parse(riverText);
 // Replay actual portable files, including the pre-watershed formats.
 const loadLandscape=async(version,defaults,overrides={})=>{
  const next={...riverRecipe,formatVersion:version,landscape:{...defaults(),form:'coast',...overrides}};
  await a('preset').setInputFiles({name:'world-'+version+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(next))});
  await ready();
 };
 return loadLandscape;
}

async function legacy(ctx){
 const {page,a,ready}=ctx;
 const loadLandscape=await portable(ctx);
 await loadLandscape(34,nwCivicDefaults);assert.equal(await a('world-upper-info').isVisible(),false);
 await loadLandscape(33,nwWaterfrontDefaults);
 assert.equal(await a('world-civic').isVisible(),false);
 await loadLandscape(32,nwRepairDefaults);
 assert.equal(await a('world-shore').isVisible(),false);
 await loadLandscape(31,nwFrontageDefaults);
 assert.equal(await a('world-repair').isVisible(),false);
 await loadLandscape(30,nwClimbingDefaults);
 assert.equal(await a('world-property').isVisible(),false);
 await loadLandscape(29,nwReservationDefaults);
 assert.equal(await a('world-shared').isVisible(),false);
 await loadLandscape(28,nwMountainRoadDefaults);
 assert.equal(await a('world-reservations').isVisible(),false);
 await loadLandscape(27,nwSettlerDefaults);
 assert.equal(await a('world-roadGrade').isVisible(),false);
 await loadLandscape(26,nwLivingDefaults);
 assert.equal(await a('world-hillside').isVisible(),false);
 await loadLandscape(25,nwWindingDefaults);
 assert.equal(await a('world-valleyInset').isVisible(),false);
 await loadLandscape(24,nwWildDefaults);
 assert.equal(await a('world-density').inputValue(),'62');
 await a('world-branching').fill('85');await ready();
 await a('wild-fit').click();await ready();
 const [wildFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const wild=JSON.parse(await readFile(await wildFile.path(),'utf8'));
 assert.equal(wild.formatVersion,24);assert.equal(wild.landscape.branching,85);
 assert(wild.landscape.spanX<410);
}

async function watershed(ctx){
 const {page,a,ready,read,engine}=ctx;
 const existing=await read();
 const loadLandscape=await portable(ctx);
 await loadLandscape(23,nwWatershedDefaults);
 assert.equal(await a('world-streams').inputValue(),'2');
 assert.match(await a('flow-readout').innerText(),/2 tributaries/);
 await a('world-inspect').click();assert.match(await a('flow-readout').innerText(),/source/);
 await a('world-waterSeed').fill('84');await ready();
 assert.equal(await a('world-formation').inputValue(),'mixed');
 await a('world-formation').selectOption('plateau');await ready();
 await a('world-breadth').fill('85');await ready();
 await a('world-summit').click();assert(await a('world-pads').isChecked());
 await a('fit').click();
 await a('world-peaks').fill('5');
 await a('world-width').fill('20');await a('world-generate').click();await ready();
 const [worldFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const worldText=await readFile(await worldFile.path(),'utf8');
 assert.equal(JSON.parse(worldText).formatVersion,23);
 assert.equal(JSON.parse(worldText).landscape.waterSeed,84);
 await loadLandscape(22,nwEarthDefaults,{formation:'plateau',breadth:85,peaks:5,width:20});
 const [earthWorld]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.equal(JSON.parse(await readFile(await earthWorld.path(),'utf8')).formatVersion,22);
 assert.equal(JSON.parse(worldText).landscape.breadth,85);
 assert.equal(JSON.parse(worldText).landscape.formation,'plateau');
 assert.equal(JSON.parse(worldText).landscape.peaks,5);
 assert.match(await a('stats').innerText(),/5 peaks up to 48 m/);
 await loadLandscape(21,nwRangeDefaults,{peaks:5,width:20});
 const [rangeWorld]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.equal(JSON.parse(await readFile(await rangeWorld.path(),'utf8')).formatVersion,21);
 await loadLandscape(20,nwForgeDefaults);
 const [fixedWorld]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.equal(JSON.parse(await readFile(await fixedWorld.path(),'utf8')).formatVersion,20);
 assert.equal(JSON.parse(worldText).landscape.spanX,1080);
 await loadLandscape(19,nwRiverDefaults);
 const [legacy]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.equal(JSON.parse(await readFile(await legacy.path(),'utf8')).formatVersion,19);
 await a('world-form').selectOption('flat');await ready();
 // Exercise the primary button from flat mode with repeatable inputs.
 await a('roll').evaluate(button=>{
  // A coastal roll that needs more than the default 460 m width.
  const draws=[1,3704811983,2506968033,1091909725];
  const original=crypto.getRandomValues;
  try{
   crypto.getRandomValues=arr=>{arr[0]=draws.shift();return arr;};
   button.click();
  }finally{crypto.getRandomValues=original;}
 });
 await page.waitForFunction(()=>{
  const root=document.querySelector('#nw-studio>div').shadowRoot;
  return root.getElementById('world-spanX').value==='838';
 });
 await ready();
 assert.equal(await a('world-form').inputValue(),'coast');
 assert.equal(await a('world-waterSeed').inputValue(),'2506968033');
 assert.equal(await a('world-seed').inputValue(),'3704811983');
 assert.equal(await a('seed').inputValue(),'1091909725');
 assert.match(await a('preview-count').innerText(),/72 main buildings .*838 × 840 m/);
 await a('world-form').selectOption('flat');await ready();
 await a('preset').setInputFiles({name:'coast.generation.json',mimeType:'application/json',buffer:Buffer.from(worldText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('world-form').value==='coast');
 await ready();assert.equal(await a('world-width').inputValue(),'20');assert.equal(await a('world-peaks').inputValue(),'5');
 assert.equal(await a('world-formation').inputValue(),'plateau');
 assert.equal(await a('world-breadth').inputValue(),'85');
 assert.equal(await a('world-waterSeed').inputValue(),'84');
 const entire=await page.evaluate(text=>Mappo.world.previewGeneration({text}),worldText);
 const entities=JSON.parse(entire.archive).project.world.entities;
 for(const kind of ['terrainBand','waterBody','bridgeSpan','road','parcel','accessPath','building'])assert(entities.some(e=>e.kind===kind));
 assert.equal(entities.filter(e=>e.kind==='building').length,72);
 assert.deepEqual((await read()).project,existing.project);
 console.log('RIVER_TOWN_OK',engine);
}

async function mountains(ctx){
 const {page,a,ready,read,get,open,engine,directory,norm}=ctx;
 const existing=await read();
 await studio(ctx);
 const inspectLand=async id=>{
  await a(id+'-survey').locator('summary').click();
  await a(id+'-growth').click();
  assert.match(await a(id+'-summary').innerText(),/Expansion · .*clear/);
  await a(id+'-grid').click();
  assert.match(await a(id+'-site').innerText(),/^\(/);
  await a(id+'-high').click();
  assert.match(await a(id+'-summary').innerText(),/High ground/);
  await a(id+'-local').click();
  assert.match(await a(id+'-summary').innerText(),/10 m squares/);
  await a(id+'-reset').click();
  await a(id+'-centers').click();
  assert.match(await a(id+'-summary').innerText(),/Centers/);
  await a(id+'-survey').locator('summary').click();
 };
 await a('world-form').selectOption('flat');await ready();
 await a('town-capacity').locator('summary').click();
 assert.match(await a('town-capacity').innerText(),/Flat town/);
 assert.match(await a('town-capacity').innerText(),/9216 entities/);
 await a('town-capacity').locator('summary').click();
 await inspectLand('town-capacity');
 // The same terrain can be opened with no settlement or alongside
 // prospective town drafts. Never generate the 500 buildings here.
 let earthProject,earthText;
 const earthReady=async()=>page.waitForFunction(()=>{
  const root=document.querySelector('#nw-studio>div').shadowRoot;
  return !root.getElementById('earth-use').disabled;
 });
 for(const count of [0,20,500]){
  if(!count){
   await a('world').click();await earthReady();
   await a('earth-auto').uncheck();await a('earth-water').selectOption('none');
  }
  else await a('target').evaluate((field,n)=>{
   field.value=String(n);field.dispatchEvent(new Event('input'));
   field.getRootNode().getElementById('world').click();
  },count);
  await earthReady();
  assert.match(await a('earth-legend').innerText(),/0 buildings/);
  if(!count){
   await a('earth-form').selectOption('mountains');await earthReady();
   await a('earth-lock').check();await earthReady();assert(await a('earth-roll').isDisabled());
   await page.screenshot({path:resolve(directory,'terrain-only-'+engine+'.png')});
  }
  const [download]=await Promise.all([page.waitForEvent('download'),a('earth-save').click()]);
  const text=await readFile(await download.path(),'utf8');
  const trial=await page.evaluate(text=>Mappo.world.previewLandscape({text}),text);
  const project=JSON.parse(trial.archive).project;
  assert(project.world.entities.length>0&&project.world.entities.every(e=>e.kind==='terrainBand'));
  if(!count){earthProject=norm(project);earthText=text;}
  else{assert.equal(norm(project),earthProject);assert.equal(text,earthText);}
  if(count!==500){await a('earth-back').click();await ready();}
 }
 await a('earth-back').evaluate(button=>{
  const root=button.getRootNode();button.click();
  const field=root.getElementById('target');
  field.value='72';field.dispatchEvent(new Event('input'));
 });
 await ready();
 await a('world').click();await earthReady();
 await a('earth-form').selectOption('flat');await earthReady();
 assert.match(await a('earth-stats').innerText(),/0 bands/);
 await a('earth-file').setInputFiles({name:'ridge.mountain.json',mimeType:'application/json',buffer:Buffer.from(earthText)});
 await earthReady();assert.equal(await a('earth-form').inputValue(),'mountains');
 assert.deepEqual((await read()).project,existing.project);
 await a('earth-use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),earthProject);
 await page.evaluate(()=>Mappo.world.reset({replace:true}));
 assert.equal(norm((await read()).project),earthProject);
 await open(existing);
 await get('generation-studio').click();await a('earth-back').click();await ready();
 console.log('INDEPENDENT_EARTH_OK',engine);

 await a('mountains').click();
 await a('mountain-form').selectOption('plateau');
 await a('mountain-levels').fill('4');
 await a('mountain-view').selectOption('elevation');
 const [download]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const recipe=await readFile(await download.path(),'utf8');
 assert.equal(JSON.parse(recipe).levels,4);
 await a('mountain-capacity').locator('summary').click();
 assert.match(await a('mountain-capacity').innerText(),/New landscape · 4 terrain bands/);
 await a('mountain-capacity').locator('summary').click();
 await inspectLand('mountain-capacity');
 await a('mountain-cancel').click();
 assert.deepEqual((await read()).project,existing.project);
 await get('generation-studio').click();await ready();await a('mountains').click();
 await a('mountain-reset').click();
 await a('mountain-back').click();await ready();
 assert.match(await a('town-impact').innerText(),/Locked sections/);
 await a('preset').setInputFiles({name:'test.mountain.json',mimeType:'application/json',buffer:Buffer.from(recipe)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-stats').textContent.includes('4 bands'));
 await a('mountain-use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 const landscape=await read();
 assert.equal(landscape.formatVersion,9);
 assert.equal(landscape.project.world.entities.length,4);
 assert(landscape.project.world.entities.every(e=>e.kind==='terrainBand'&&e.origin==='generated'));
 await open(landscape);
 assert.deepEqual((await read()).project,landscape.project);
 await get('generation-studio').click();await ready();await a('domain').click();
 await a('domain-suggest').click();await a('domain-preview').click();
 assert(!(await a('domain-copy').isDisabled()),await a('domain-status').textContent());
 assert(await a('domain-use').isDisabled());
 await a('domain-agree').check();await a('domain-back').click();await ready();
 await a('domain').click();assert(!(await a('domain-agree').isChecked()));
 await a('domain-preview').click();assert(!(await a('domain-copy').isDisabled()));
 await a('domain-close').click();assert.deepEqual((await read()).project,landscape.project);
 await get('generation-studio').click();await ready();await a('domain').click();
 await a('domain-suggest').click();await a('domain-preview').click();
 console.log('ROYAL_COMMISSION_OK',engine);
 await a('domain-capacity').locator('summary').click();
 assert.match(await a('domain-capacity').innerText(),/Before planning · 4 entities/);
 await a('domain-capacity').locator('summary').click();
 await inspectLand('domain-capacity');
 console.log('COMMON_FOUNDATION_OK',engine);
 await a('domain-growth').selectOption('natural');
 await a('domain-quarter').selectOption('workshop');
 await a('domain-preview').click();
 assert.match(await a('domain-report').innerText(),/satellites settled.*Workshop/);
 assert.deepEqual((await read()).project,landscape.project);
 await a('domain-growth').selectOption('off');
 await a('domain-division').selectOption('narrow');
 await a('domain-preview').click();
 assert.match(await a('domain-report').innerText(),/surveyed/);
 await a('domain-plot').click();
 assert.match(await a('domain-status').innerText(),/Lot 1 of .*setback/);
 assert.deepEqual((await read()).project,landscape.project);
 await a('domain-division').selectOption('off');
 await a('domain-arch-mode').selectOption('custom');
 await a('domain-arch-family').selectOption('ell');
 await a('domain-preview').click();
 assert.match(await a('domain-report').innerText(),/ordinary designs/);
 await a('domain-property').click();
 assert.match(await a('domain-status').innerText(),/Property 1 of/);
 assert.deepEqual((await read()).project,landscape.project);
 await a('domain-arch-mode').selectOption('off');
 await a('domain-estates').fill('1');
 await a('domain-estate').selectOption('farm');
 await a('domain-grounds').selectOption('great');
 await a('domain-preview').click();
 await a('domain-visit').click();
 assert.match(await a('domain-status').innerText(),/Threshing yard.*barn/);
 assert.deepEqual((await read()).project,landscape.project);
 await a('domain-grounds').selectOption('classic');
 await a('domain-estate').selectOption('auto');
 await a('domain-estates').fill('0');
 await a('domain-hearts').selectOption('1');
 assert(await a('domain-copy').isDisabled());
 await a('domain-preview').click();
 assert.match(await a('domain-report').innerText(),/Market/);
 assert.deepEqual((await read()).project,landscape.project);
 await a('domain-arteries').selectOption('organic');await a('domain-preview').click();
 assert.match(await a('domain-report').innerText(),/1 linked heart/);
 assert.deepEqual((await read()).project,landscape.project);
 await a('domain-hearts').selectOption('0');assert.equal(await a('domain-arteries').inputValue(),'off');
 await a('domain-preview').click();
 await a('domain-compare').click();assert.match(await a('domain-badge').textContent(),/Original/);
 await a('domain-compare').click();
 const [domainFile]=await Promise.all([page.waitForEvent('download'),a('domain-copy').click()]);
 const domainMap=JSON.parse(await readFile(await domainFile.path(),'utf8'));
 assert.deepEqual(domainMap.project.world.entities.filter(e=>e.kind==='terrainBand'),landscape.project.world.entities);
 await a('domain-agree').check();await a('domain-use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.deepEqual((await read()).project,domainMap.project);
 await open(landscape);console.log('KINGS_DOMAIN_OK',engine);
 await get('generation-studio').click();await ready();await a('mountains').click();
 await a('mountain-form').selectOption('canyon');
 await a('mountain-rise').fill('12');
 await a('mountain-levels').fill('5');
 await a('mountain-interior').fill('45');
 const [cutFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const cutText=await readFile(await cutFile.path(),'utf8'),cutRecipe=JSON.parse(cutText);
 assert.equal(cutRecipe.formatVersion,2);assert.equal(cutRecipe.interior,45);
 assert.match(await a('mountain-stats').textContent(),/60 m deep/);
 assert.match(await a('mountain-survey').textContent(),/below ground/);
 await a('mountain-form').selectOption('mesa');
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-stats').textContent.includes('60 m high'));
 await a('mountain-file').setInputFiles({name:'cut.mountain.json',mimeType:'application/json',buffer:Buffer.from(cutText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-stats').textContent.includes('60 m deep'));
 assert.equal(await a('mountain-interior').inputValue(),'45');
 await a('mountain-use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 const cut=await read();assert.equal(cut.project.world.entities.length,5);
 assert(cut.project.world.entities.every(e=>e.kind==='terrainBand'&&e.payload.deltaMm===-12000));
 await open(cut);assert.deepEqual((await read()).project,cut.project);
 console.log('SHATTERED_EARTH_PASS',engine);
 await get('generation-studio').click();await ready();await a('mountains').click();
 await a('mountain-form').selectOption('fjord');
 await a('mountain-flow').fill('18');await a('mountain-beach').fill('2');
 const [wetFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const wetText=await readFile(await wetFile.path(),'utf8'),wetRecipe=JSON.parse(wetText);
 assert.equal(wetRecipe.formatVersion,3);assert.equal(wetRecipe.beach,2);
 assert.match(await a('mountain-stats').textContent(),/5 waterfalls/);
 await a('mountain-form').selectOption('catchment');
 assert(await a('mountain-beach').isHidden());
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-stats').textContent.includes('→ -60 m'));
 await a('mountain-file').setInputFiles({name:'inlet.mountain.json',mimeType:'application/json',buffer:Buffer.from(wetText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-stats').textContent.includes('60 m → 0 m'));
 assert.equal(await a('mountain-flow').inputValue(),'18');
 await a('mountain-use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 const wetMap=await read();
 assert.deepEqual(wetMap.project.world.entities.filter(e=>e.kind==='waterBody').map(e=>e.payload.waterKind).sort(),['lake','ocean','river']);
 await open(wetMap);assert.deepEqual((await read()).project,wetMap.project);
 console.log('NATURAL_ORDER_PASS',engine);
 await get('generation-studio').click();await ready();await a('mountains').click();
 await a('mountain-reset').click();
 await a('mountain-route').selectOption('road-pass');
 await a('mountain-grade').fill('12');
 const [passFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const passText=await readFile(await passFile.path(),'utf8'),passRecipe=JSON.parse(passText);
 assert.equal(passRecipe.formatVersion,4);assert.equal(passRecipe.grade,12);
 assert.match(await a('mountain-survey').textContent(),/4 ramps/);
 const marked=await a('mountain-map').evaluate(c=>c.toDataURL());
 await a('mountain-trace').click();
 assert.notEqual(await a('mountain-map').evaluate(c=>c.toDataURL()),marked);
 await a('mountain-route').selectOption('foot-climb');
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('5 ramps'));
 await a('mountain-file').setInputFiles({name:'pass.mountain.json',mimeType:'application/json',buffer:Buffer.from(passText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('4 ramps'));
 assert.equal(await a('mountain-grade').inputValue(),'12');
 await a('mountain-use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 const passMap=await read();assert.equal(passMap.formatVersion,10);
 assert.equal(passMap.project.world.entities.filter(e=>e.kind==='road'&&e.payload.class==='ramp').length,4);
 await open(passMap);assert.deepEqual((await read()).project,passMap.project);
 console.log('MOUNTAIN_PASS_OK',engine);
 await get('generation-studio').click();await ready();await a('mountains').click();
 await a('mountain-reset').click();
 await a('mountain-siting').selectOption('distributed');
 assert.equal(await a('mountain-route').inputValue(),'road-climb');
 await a('mountain-target').fill('48');
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('of 48 squares'));
 const [groundFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const groundText=await readFile(await groundFile.path(),'utf8'),groundRecipe=JSON.parse(groundText);
 assert.equal(groundRecipe.formatVersion,5);assert.equal(groundRecipe.siting,'distributed');
 await a('mountain-reset').click();assert.equal(await a('mountain-siting').inputValue(),'none');
 await a('mountain-file').setInputFiles({name:'ground.mountain.json',mimeType:'application/json',buffer:Buffer.from(groundText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('of 48 squares'));
 assert.equal(await a('mountain-target').inputValue(),'48');
 await a('mountain-use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 const groundMap=await read(),districtWorld=groundMap.project.world;
 assert.equal(groundMap.formatVersion,10);
 assert.equal(districtWorld.entities.filter(e=>e.kind==='settlement').length,1);
 assert(districtWorld.entities.some(e=>e.kind==='region'));
 assert(!districtWorld.entities.some(e=>e.kind==='parcel'||e.kind==='building'));
 await open(groundMap);assert.deepEqual((await read()).project,groundMap.project);
 console.log('HIGH_GROUND_OK',engine);
 await get('generation-studio').click();await ready();await a('mountains').click();
 await a('mountain-reset').click();
 await a('mountain-lots').selectOption('compact');
 assert.equal(await a('mountain-siting').inputValue(),'distributed');
 await a('mountain-homes').fill('6');
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('6 of 6 homes'));
 await a('mountain-focus').click();
 assert.match(await a('mountain-stats').textContent(),/District 1/);
 await a('mountain-fit').click();
 assert.match(await a('mountain-stats').textContent(),/6 of 6 homes/);
 const [terraceFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const terraceText=await readFile(await terraceFile.path(),'utf8');
 assert.equal(JSON.parse(terraceText).formatVersion,6);
 await a('mountain-reset').click();assert.equal(await a('mountain-lots').inputValue(),'none');
 await a('mountain-file').setInputFiles({name:'terrace.mountain.json',mimeType:'application/json',buffer:Buffer.from(terraceText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('6 of 6 homes'));
 assert.equal(await a('mountain-homes').inputValue(),'6');
 await a('mountain-use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 const terraceMap=await read();assert.equal(terraceMap.formatVersion,10);
 for(const k of ['building','parcel','accessPath'])assert.equal(terraceMap.project.world.entities.filter(e=>e.kind===k).length,6);
 await open(terraceMap);assert.deepEqual((await read()).project,terraceMap.project);
 console.log('TERRACES_OK',engine);
 await get('generation-studio').click();await ready();await a('mountains').click();
 await a('mountain-reset').click();
 await a('mountain-hearts').selectOption('3');
 await a('mountain-heart-0-strength').fill('100');
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('3 hearts'));
 assert.match(await a('mountain-districts').innerText(),/Market.*Castle.*Religious center/);
 const [heartFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const heartText=await readFile(await heartFile.path(),'utf8');
 assert.equal(JSON.parse(heartText).formatVersion,9);
 await a('mountain-reset').click();assert.equal(await a('mountain-hearts').inputValue(),'0');
 await a('mountain-file').setInputFiles({name:'hearts.mountain.json',mimeType:'application/json',buffer:Buffer.from(heartText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('3 hearts'));
 assert.equal(await a('mountain-heart-1-kind').inputValue(),'castle');
 await a('mountain-focus').click();assert.match(await a('mountain-stats').innerText(),/Market/);
 await a('mountain-reset').click();
 console.log('KINGDOM_HEARTS_OK',engine);
 const tideward={"format":"mappo-mountain-preset","formatVersion":9,"name":"Tideward Crown","seed":388,"form":"estuary","span":2130,"levels":6,"rise":18,"peaks":3,"roughness":92,"bearing":167,"flow":12,"pool":73,"beach":2,"travel":"road","journey":"climb","grade":16,"siting":"waterfront","target":72,"homes":8,"lots":"compact","estate":"merchant","estates":1,"baseVersion":7,"waterSeed":245,"civilizationSeed":245,"locks":{"terrain":true,"water":true,"civilization":false},"heartBase":8,"hearts":[{"kind":"market","strength":100,"position":null},{"kind":"castle","strength":100,"position":null},{"kind":"temple","strength":100,"position":null}]};
 await a('mountain-file').setInputFiles({name:'tideward.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(tideward))});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-name').value==='Tideward Crown');
 await a('mountain-arteries').selectOption('organic');
 await a('mountain-crossings').selectOption('bridge');
 for(const k of ['north','east','south','west'])await a('mountain-exit-'+k).check();
 const linkedRoads=()=>page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('4 exits · 3 bridges'));
 await linkedRoads();
 await a('mountain-bridge').click();assert.match(await a('mountain-stats').innerText(),/Bridge 1 of 3/);
 await a('mountain-bridge').click();assert.match(await a('mountain-stats').innerText(),/Bridge 2 of 3/);
 const [networkFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const networkText=await readFile(await networkFile.path(),'utf8');
 assert.equal(JSON.parse(networkText).formatVersion,10);
 await a('mountain-reset').click();assert.equal(await a('mountain-arteries').inputValue(),'off');
 await a('mountain-file').setInputFiles({name:'roads.mountain.json',mimeType:'application/json',buffer:Buffer.from(networkText)});
 await linkedRoads();assert(await a('mountain-exit-west').isChecked());
 await a('mountain-growth').selectOption('crescent');
 await a('mountain-quarter').selectOption('commercial');
 await a('mountain-gaps').check();
 const livingReady=()=>page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-districts').textContent.includes('Commercial'));
 await livingReady();
 const [growthFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const growthText=await readFile(await growthFile.path(),'utf8');
 assert.deepEqual(JSON.parse(growthText),{...JSON.parse(networkText),growthBase:10,formatVersion:11,
  growth:{shape:'crescent',quarter:'commercial',compactness:50,density:75,satellites:1,gaps:true}});
 await a('mountain-reset').click();assert.equal(await a('mountain-growth').inputValue(),'off');
 await a('mountain-file').setInputFiles({name:'living.mountain.json',mimeType:'application/json',buffer:Buffer.from(growthText)});
 await livingReady();assert(await a('mountain-gaps').isChecked());await linkedRoads();
 console.log('LIVING_KINGDOM_OK',engine);
 await a('mountain-division').selectOption('balanced');
 await a('mountain-plot-setback').fill('3');
 const plotsReady=()=>page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-districts').textContent.includes('surveyed'));
 await plotsReady();
 await a('mountain-plot').click();assert.match(await a('mountain-stats').innerText(),/Lot 1 of .*setback/);
 await a('mountain-fit').click();
 const [plotFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const plotText=await readFile(await plotFile.path(),'utf8');
 assert.deepEqual(JSON.parse(plotText),{...JSON.parse(growthText),formatVersion:12,plotBase:11,
  plots:{division:'balanced',contrast:70,street:60,alignment:90,setback:3,corners:true,fill:80}});
 await a('mountain-reset').click();assert.equal(await a('mountain-division').inputValue(),'off');
 await a('mountain-file').setInputFiles({name:'plots.mountain.json',mimeType:'application/json',buffer:Buffer.from(plotText)});
 await plotsReady();await linkedRoads();assert.equal(await a('mountain-plot-setback').inputValue(),'3');
 console.log('ROYAL_SURVEYORS_OK',engine);
 await a('mountain-arch-mode').selectOption('custom');
 await a('mountain-arch-family').selectOption('ell');
 const designsReady=()=>page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-districts').textContent.includes('ordinary designs'));
 await designsReady();
 await a('mountain-property').click();
 assert.match(await a('mountain-stats').innerText(),/Property 1 of/);
 const [designFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const designText=await readFile(await designFile.path(),'utf8');
 assert.equal(JSON.parse(designText).formatVersion,13);
 assert.equal(JSON.parse(designText).architecture.family,'ell');
 await a('mountain-reset').click();
 await a('mountain-file').setInputFiles({name:'designs.mountain.json',mimeType:'application/json',buffer:Buffer.from(designText)});
 await designsReady();assert.equal(await a('mountain-arch-family').inputValue(),'ell');
 await a('mountain-arch-mode').selectOption('charter');
 const [guildFile]=await Promise.all([page.waitForEvent('download'),a('mountain-arch-save').click()]);
 const guildText=await readFile(await guildFile.path(),'utf8');
 assert.equal(JSON.parse(guildText).format,'mappo-architecture-charter');
 await a('mountain-arch-mode').selectOption('custom');
 await a('mountain-arch-load-file').setInputFiles({name:'guild.charter.json',mimeType:'application/json',buffer:Buffer.from(guildText)});
 await designsReady();assert.equal(await a('mountain-arch-mode').inputValue(),'charter');
 console.log('GRAND_ARCHITECTS_OK',engine);
 await a('mountain-reset').click();
 console.log('KINGS_ROADS_OK',engine);
 await a('mountain-estate').selectOption('keep');
 assert.equal(await a('mountain-lots').inputValue(),'village');
 await a('mountain-estates').fill('2');
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('2 of 2 estates'));
 await a('mountain-visit').click();assert.match(await a('mountain-stats').textContent(),/Hill keep.*outbuildings/);
 await a('mountain-visit').click();await a('mountain-fit').click();
 const [estateFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const estateText=await readFile(await estateFile.path(),'utf8');
 assert.equal(JSON.parse(estateText).formatVersion,7);
 await a('mountain-grounds').selectOption('great');
 const groundsReady=()=>page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('2 of 2 estates'));
 await groundsReady();
 await a('mountain-visit').click();
 assert.match(await a('mountain-stats').textContent(),/Castle bailey.*donjon/);
 const [greatFile]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const greatText=await readFile(await greatFile.path(),'utf8');
 assert.deepEqual(JSON.parse(greatText),{...JSON.parse(estateText),formatVersion:14,estateBase:7,grounds:true});
 await a('mountain-reset').click();
 await a('mountain-file').setInputFiles({name:'great.mountain.json',mimeType:'application/json',buffer:Buffer.from(greatText)});
 await groundsReady();assert.equal(await a('mountain-grounds').inputValue(),'great');
 console.log('GREAT_ESTATES_OK',engine);
 await a('mountain-reset').click();assert.equal(await a('mountain-estate').inputValue(),'none');
 await a('mountain-file').setInputFiles({name:'estates.mountain.json',mimeType:'application/json',buffer:Buffer.from(estateText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-survey').textContent.includes('2 of 2 estates'));
 assert.equal(await a('mountain-estate').inputValue(),'keep');
 await a('mountain-use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 const estateMap=await read(),hillRecords=estateMap.project.world.entities;
 assert.equal(estateMap.formatVersion,10);
 const estateWings=hillRecords.filter(e=>e.kind==='building'&&e.payload.functionalClass==='decorative');
 assert(estateWings.length>=4&&estateWings.every(e=>!e.payload.ports.length));
 assert.equal(hillRecords.filter(e=>e.kind==='accessPath').length,hillRecords.filter(e=>e.kind==='parcel').length);
 await open(estateMap);assert.deepEqual((await read()).project,estateMap.project);
 console.log('HILL_LORDS_OK',engine);
 await get('generation-studio').click();await ready();await a('mountains').click();
 await a('mountain-reset').click();await a('mountain-form').selectOption('alpine');
 await a('mountain-split').check();await a('mountain-lock-terrain').check();
 assert(await a('mountain-seed').isDisabled());assert(await a('mountain-civilization-seed').isDisabled());
 await a('mountain-roll').click();
 assert.equal(await a('mountain-seed').inputValue(),'42');
 assert.notEqual(await a('mountain-water-seed').inputValue(),'42');
 await a('mountain-undo-roll').click();
 assert.equal(await a('mountain-water-seed').inputValue(),'42');
 await a('mountain-water-seed').fill('1204');
 const [charterDownload]=await Promise.all([page.waitForEvent('download'),a('mountain-save').click()]);
 const charterText=await readFile(await charterDownload.path(),'utf8');
 assert.equal(JSON.parse(charterText).formatVersion,8);
 await a('mountain-reset').click();
 await a('mountain-file').setInputFiles({name:'river.mountain.json',mimeType:'application/json',buffer:Buffer.from(charterText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('mountain-lock-terrain').checked);
 assert.equal(await a('mountain-water-seed').inputValue(),'1204');
 const forecast=await page.evaluate(text=>Mappo.world.previewLandscape({text}),charterText);
 assert.equal(forecast.summary.flow.falls,5);
 await a('mountain-use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(forecast.archive).project));
 await page.evaluate(()=>Mappo.world.reset({replace:true}));
 assert.equal(norm((await read()).project),norm(JSON.parse(forecast.archive).project));
 console.log('LANDSCAPE_CHARTER_OK',engine);
 await open(existing);
 console.log('MOUNTAIN_MAKERS_PASS',engine);
}

async function embassy({page,a,ready,read,get,engine,directory,norm}){
 const before=await read();
 await get('open-api-playground').click();
 await get('api-example').selectOption('studio');await get('api-run').click();
 const reply=JSON.parse(await get('api-response').textContent());
 assert.equal(reply.summary.buildings,18);
 await get('api-example').selectOption('landscape');await get('api-run').click();
 assert.equal(JSON.parse(await get('api-response').textContent()).summary.flow.falls,5);
 await get('api-close').click();assert.deepEqual((await read()).project,before.project);
 await get('generation-studio').click();await a('earth-back').click();await a('world-form').selectOption('flat');await ready();
 if(!await a('studio-advanced').evaluate(e=>e.open))await a('studio-advanced').locator(':scope > summary').click();
 await a('recipe').selectOption('trade');await ready();await a('lock-roads').check();await ready();
 await a('section-landmarks').locator('summary').click();await a('labels').check();await ready();
 const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const text=await readFile(await file.path(),'utf8');
 const proposed=await page.evaluate(text=>Mappo.world.previewGeneration({text}),text);
 assert.equal(proposed.summary.buildings,96);
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 const city=await read();assert.equal(city.formatVersion,11);
 assert.equal(norm(city.project),norm(JSON.parse(proposed.archive).project));
 assert.deepEqual(JSON.parse(await page.evaluate(()=>Mappo.world.getGenerationPreset())),JSON.parse(text));
 await page.evaluate(()=>Mappo.world.reset({replace:true}));
 assert.equal(norm((await read()).project),norm(city.project));
 const result=await page.evaluate(text=>{
  const w=Mappo.world,events=[];
  const stop=Mappo.events.on('worldChanged',e=>events.push(e.reason));
  const info=w.inspectGenerationPreset({text});
  const next=w.randomizeGenerationPreset({text,action:'reroll',layer:'all'});
  const p=w.previewGeneration({text:next.text});
  const receipt=w.applyGeneration({previewId:p.previewId,replace:true});
  const exact=JSON.stringify(w.getSnapshot().project)===JSON.stringify(JSON.parse(p.archive).project);
  return Promise.resolve().then(()=>{stop();return {events,reason:receipt.reason,exact,seed:next.effectiveSeeds.roads,locked:info.preset.locks.roads};});
 },text);
 assert.deepEqual(result,{events:['generate'],reason:'generate',exact:true,seed:42,locked:42});
 await get('generation-studio').click();await ready();
 await a('realism').check();await ready();
 await a('heart-kind-0').selectOption('castle');await ready();
 await a('heart-pin-0').click();
 await a('map').click({position:{x:70,y:100}});await ready();
 const [saved]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const heartText=await readFile(await saved.path(),'utf8'),heart=JSON.parse(heartText);
 assert.equal(heart.formatVersion,4);assert.equal(heart.generator,3);
 assert.equal(heart.hearts[0].kind,'castle');assert.equal(heart.hearts[0].position.length,2);
 await a('heart-auto-0').click();await ready();
 await a('realism').uncheck();await ready();
 await a('preset').setInputFiles({name:'heart.json',mimeType:'application/json',buffer:Buffer.from(heartText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('realism').checked);
 await ready();assert.equal(await a('heart-kind-0').inputValue(),'castle');
 const plan=await page.evaluate(text=>Mappo.world.previewGeneration({text}),heartText);
 assert(plan.summary.centers.every(c=>c.population>0));
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(plan.archive).project));
 await page.evaluate(()=>Mappo.world.reset({replace:true}));
 assert.equal(norm((await read()).project),norm(JSON.parse(plan.archive).project));
 console.log('HEART_PASS',engine,JSON.stringify(heart.hearts));
 await get('generation-studio').click();await ready();
 assert(await a('studio-advanced').evaluate(e=>e.open));
 await a('highways').check();await ready();
 await a('gate-north').check();await ready();
 await a('highway-alignment').focus();await page.keyboard.press('End');await ready();
 await a('highway-view').selectOption('north');
 const [download]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const roadText=await readFile(await download.path(),'utf8'),roads=JSON.parse(roadText);
 assert.equal(roads.formatVersion,5);assert.equal(roads.highways.alignment,100);
 assert.deepEqual(roads.highways.exits,['north','east','west']);
 await a('highways').uncheck();await ready();
 const [old]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const anchorOnly=JSON.parse(await readFile(await old.path(),'utf8'));
 assert.equal(anchorOnly.formatVersion,4);assert(!Object.hasOwn(anchorOnly,'highways'));
 await a('preset').setInputFiles({name:'routes.json',mimeType:'application/json',buffer:Buffer.from(roadText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('highways').checked);
 await ready();assert(await a('gate-north').isChecked());
 await a('highway-view').selectOption('none');await a('highway-view').selectOption('all');
 const primary=await page.evaluate(text=>Mappo.world.previewGeneration({text}),roadText);
 assert.equal(primary.summary.highways.exits.length,3);
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(primary.archive).project));
 await page.evaluate(()=>Mappo.world.reset({replace:true}));
 assert.equal(norm((await read()).project),norm(JSON.parse(primary.archive).project));
 console.log('HIGHWAYS_PASS',engine,primary.summary.highways.lines.length);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('roads');
 await a('forgotten').check();await ready();
 await a('circulation').focus();await page.keyboard.press('Home');await ready();
 await a('local-trim').uncheck();await ready();
 await a('local-view').uncheck();await a('local-view').check();
 assert.match(await a('local-results').textContent(),/0 extra links/);
 const [streetsFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const streetText=await readFile(await streetsFile.path(),'utf8'),v6=JSON.parse(streetText);
 assert.equal(v6.formatVersion,6);assert.equal(v6.forgotten.trim,false);
 assert.deepEqual(v6.highways,roads.highways);
 await a('forgotten').uncheck();await ready();
 await a('preset').setInputFiles({name:'streets.json',mimeType:'application/json',buffer:Buffer.from(streetText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('forgotten').checked);
 await ready();assert(!await a('local-trim').isChecked());
 const localTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),streetText);
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(localTrial.archive).project));
 console.log('STREETS_PASS',engine,localTrial.summary.forgotten.removed);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('settlement');
 await a('frontier').check();await ready();
 await a('frontier-clusters').focus();await page.keyboard.press('End');await ready();
 await a('frontier-gaps').focus();await page.keyboard.press('Home');await ready();
 await a('frontier-view').uncheck();await a('frontier-view').check();
 assert.match(await a('frontier-results').textContent(),/0 open sites grouped/);
 const [edgeFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const edgeText=await readFile(await edgeFile.path(),'utf8'),v7=JSON.parse(edgeText);
 assert.equal(v7.formatVersion,7);assert.deepEqual(v7.frontier,{taper:65,clusters:4,gaps:0});
 assert.deepEqual(v7.highways,v6.highways);assert.deepEqual(v7.forgotten,v6.forgotten);
 await a('frontier').uncheck();await ready();
 const [backFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.deepEqual(JSON.parse(await readFile(await backFile.path(),'utf8')),v6);
 await a('preset').setInputFiles({name:'edge.json',mimeType:'application/json',buffer:Buffer.from(edgeText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('frontier').checked);
 await ready();assert.equal(await a('frontier-clusters').inputValue(),'4');
 const edgeTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),edgeText);
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(edgeTrial.archive).project));
 console.log('FRONTIER_PASS',engine,edgeTrial.summary.frontier.boundary.length);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('parcels');
 await a('landholders').check();await ready();
 assert(await a('lots').isChecked());
 await a('land-division').focus();await page.keyboard.press('End');await ready();
 await a('land-corners').uncheck();await ready();
 assert.match(await a('land-results').textContent(),/0 corners/);
 const [landFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const landText=await readFile(await landFile.path(),'utf8'),v8=JSON.parse(landText);
 assert.equal(v8.formatVersion,8);assert.equal(v8.landholders.division,100);
 assert.equal(v8.landholders.corners,false);assert.deepEqual(v8.frontier,v7.frontier);
 await a('landholders').uncheck();await ready();
 const [priorFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.deepEqual(JSON.parse(await readFile(await priorFile.path(),'utf8')),v7);
 await a('preset').setInputFiles({name:'lots.json',mimeType:'application/json',buffer:Buffer.from(landText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('landholders').checked);
 await ready();assert.equal(await a('land-division').inputValue(),'100');
 const landTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),landText);
 assert.equal(landTrial.summary.landholders.corners,0);
 const label=await a('map').evaluate(canvas=>{
  const box=canvas.getBoundingClientRect(),measure=canvas.getRootNode().getElementById('land-measure');
  for(let y=5;y<box.height;y+=8)for(let x=5;x<box.width;x+=8){
   canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:box.left+x,clientY:box.top+y}));
   if(!measure.hidden)return measure.textContent;
  }
  return '';
 });
 assert.match(label,/m frontage.*m deep.*m²/);
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(landTrial.archive).project));
 console.log('LANDHOLDERS_PASS',engine,landTrial.summary.landholders.parcels.length);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('buildings');
 await a('builders').check();await ready();
 await a('builder-alignment').focus();await page.keyboard.press('End');await ready();
 await a('builder-doors').uncheck();await a('builder-doors').check();
 assert.match(await a('builder-results').textContent(),/0 angled fronts/);
 const [masterFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const masterText=await readFile(await masterFile.path(),'utf8'),v9=JSON.parse(masterText);
 assert.equal(v9.formatVersion,9);assert.equal(v9.builders.alignment,100);
 assert.deepEqual(v9.landholders,v8.landholders);
 await a('builders').uncheck();await ready();
 const [v8File]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.deepEqual(JSON.parse(await readFile(await v8File.path(),'utf8')),v8);
 await a('preset').setInputFiles({name:'homes.json',mimeType:'application/json',buffer:Buffer.from(masterText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('builders').checked);
 await ready();assert.equal(await a('builder-alignment').inputValue(),'100');
 const masterTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),masterText);
 assert.equal(masterTrial.summary.builders.length,v9.settings.target);
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(masterTrial.archive).project));
 console.log('BUILDERS_PASS',engine,masterTrial.summary.builders.length);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('districts');
 await a('quarters').check();await ready();
 await a('quarter-transition').focus();await page.keyboard.press('Home');await ready();
 await a('quarter-view').uncheck();await a('quarter-view').check();
 assert.match(await a('quarter-results').textContent(),/^0 influenced sites/);
 const [quarterFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const quarterText=await readFile(await quarterFile.path(),'utf8'),v10=JSON.parse(quarterText);
 assert.deepEqual(v10,{...v9,formatVersion:10,quarters:{identity:85,transition:0,lanes:true}});
 await a('quarters').uncheck();await ready();
 const [v9File]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.deepEqual(JSON.parse(await readFile(await v9File.path(),'utf8')),v9);
 await a('preset').setInputFiles({name:'quarters.json',mimeType:'application/json',buffer:Buffer.from(quarterText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('quarters').checked);
 await ready();assert.equal(await a('quarter-transition').inputValue(),'0');
 const quarterTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),quarterText);
 assert.deepEqual(quarterTrial.summary.quarters.transitions,[]);
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(quarterTrial.archive).project));
 console.log('QUARTERS_PASS',engine,quarterTrial.summary.quarters.lanes.length);
 const propertyRoot=await page.evaluate(()=>Mappo.world.getEntities('building')[0].id);
 await get('entity').selectOption(propertyRoot,{force:true});
 await get('tool-select').click();
 if(!await get('more-commands').evaluate(el=>el.open))await get('more-commands').locator('summary').click();
 await get('inspector-property').click();
 assert.match(await get('property-survey').innerText(),/principal/);
 await get('property-select').click();
 assert.equal(await get('selection-count').textContent(),'2 selected');
 assert.equal(norm((await read()).project),norm(JSON.parse(quarterTrial.archive).project));
 console.log('PROPERTY_SURVEY_PASS',engine);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('buildings');
 await a('masons').check();await ready();
 await a('mason-family').selectOption('ell');await ready();
 assert.match(await a('mason-results').textContent(),/buildings ·/);
 await a('visit-mason-ell').click();
 const [masonFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const masonText=await readFile(await masonFile.path(),'utf8'),masonRecipe=JSON.parse(masonText);
 assert.deepEqual(masonRecipe,{...v10,formatVersion:11,masons:{family:'ell',complexity:70,variety:75}});
 await a('masons').uncheck();await ready();
 const [priorTown]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.deepEqual(JSON.parse(await readFile(await priorTown.path(),'utf8')),v10);
 await a('preset').setInputFiles({name:'masons.json',mimeType:'application/json',buffer:Buffer.from(masonText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('masons').checked);
 await ready();assert.equal(await a('mason-family').inputValue(),'ell');
 const masonryTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),masonText);
 assert(masonryTrial.summary.masons.some(b=>b.family==='ell'));
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(masonryTrial.archive).project));
 console.log('MASTER_MASONS_PASS',engine,masonryTrial.summary.masons.length);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('buildings');
 await a('household').check();await ready();
 await a('household-kind').selectOption('shed');await ready();
 await a('household-share').focus();await page.keyboard.press('End');await ready();
 assert.match(await a('household-results').textContent(),/outbuildings/);
 assert.equal(await a('household-driveway').isChecked(),false);
 await a('household-driveway').check();await ready();
 const [driveFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.deepEqual(JSON.parse(await readFile(await driveFile.path(),'utf8')),{...masonRecipe,formatVersion:12,household:{kind:'shed',share:100,labels:true}});
 await a('household-driveway').uncheck();await ready();
 const [houseFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const houseText=await readFile(await houseFile.path(),'utf8'),houseRecipe=JSON.parse(houseText);
 assert.deepEqual(houseRecipe,{...masonRecipe,formatVersion:13,household:{kind:'shed',share:100,labels:true,driveway:false}});
 await a('household').uncheck();await ready();
 const [noHouse]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.deepEqual(JSON.parse(await readFile(await noHouse.path(),'utf8')),masonRecipe);
 await a('preset').setInputFiles({name:'household.json',mimeType:'application/json',buffer:Buffer.from(houseText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('household').checked);
 await ready();assert.equal(await a('household-kind').inputValue(),'shed');
 const houseTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),houseText);
 const detached=houseTrial.summary.household.properties;
 assert(detached.length>0);assert.equal(houseTrial.summary.buildings,masonRecipe.settings.target+detached.length);
 await a('jump').selectOption('buildings');
 await a('visit-household-shed').click();
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(houseTrial.archive).project));
 const survey=await page.evaluate(()=>{
  const outbuilding=Mappo.world.getEntities('building').find(b=>b.payload.label==='Storage shed');
  return Mappo.world.getPropertySurvey(outbuilding.id);
 });
 assert.equal(survey.buildings.length,2);assert(survey.buildings[0].roadId);
 assert.equal(survey.buildings[1].pathId,null);assert.equal(survey.buildings[1].roadId,null);
 console.log('HOUSEHOLD_PASS',engine,detached.length);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('buildings');
 await a('inner-court').check();await ready();
 await a('court-layout').selectOption('yard');await ready();
 assert.match(await a('court-results').textContent(),/courts/);
 await a('court-view').uncheck();await a('court-view').check();
 const [courtFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const courtText=await readFile(await courtFile.path(),'utf8'),courtRecipe=JSON.parse(courtText);
 assert.deepEqual(courtRecipe,{...houseRecipe,formatVersion:14,household:{...houseRecipe.household,layout:'yard'}});
 await a('inner-court').uncheck();await ready();
 const [noCourt]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.deepEqual(JSON.parse(await readFile(await noCourt.path(),'utf8')),houseRecipe);
 // The earlier merchant recipe has narrow frontages. Exercise navigation
 // on wide parcels even when a randomized merchant seed fits no courts.
 const wideCourt=JSON.stringify({...courtRecipe,seed:77,places:[],locks:{},
  settings:{...courtRecipe.settings,mode:'noble',frontage:100,depth:100,pattern:'hybrid'}});
 await a('preset').setInputFiles({name:'court.json',mimeType:'application/json',buffer:Buffer.from(wideCourt)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('inner-court').checked);
 await ready();assert.equal(await a('court-layout').inputValue(),'yard');
 const courtTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),wideCourt);
 const courtRows=courtTrial.summary.household.courts;
 assert(courtRows.length>0);assert(courtRows.every(c=>c.layout==='yard'&&c.memberIds.length===2));
 await a('jump').selectOption('buildings');
 await a('visit-court-yard').click();
 assert.match(await a('court-results').textContent(),/3 buildings/);
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(courtTrial.archive).project));
 console.log('INNER_COURT_PASS',engine,courtRows.length);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('buildings');
 await a('estate-guilds').check();await ready();
 await a('estate-trade').selectOption('smithy');await ready();
 const [estateFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const estateText=await readFile(await estateFile.path(),'utf8'),estateRecipe=JSON.parse(wideCourt);
 estateRecipe.formatVersion=15;estateRecipe.household.guild='smithy';
 assert.deepEqual(JSON.parse(estateText),estateRecipe);
 await a('estate-guilds').uncheck();await ready();
 assert.equal(await a('household-kind').inputValue(),'shed');
 await a('preset').setInputFiles({name:'guild.json',mimeType:'application/json',buffer:Buffer.from(estateText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('estate-guilds').checked);
 await ready();await a('jump').selectOption('buildings');
 assert.equal(await a('estate-trade').inputValue(),'smithy');
 await a('visit-estate-smithy').click();
 const estateTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),estateText);
 assert(estateTrial.summary.household.guilds.length>0);
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(estateTrial.archive).project));
 console.log('ESTATE_GUILDS_PASS',engine,estateTrial.summary.household.guilds.length);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('buildings');
 await a('estate-growth').check();await ready();
 await a('growth-stage').selectOption('2');await ready();
 await a('growth-view').uncheck();await a('growth-view').check();
 const [growthFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const growthText=await readFile(await growthFile.path(),'utf8');
 const growthRecipe={...estateRecipe,formatVersion:16,household:{...estateRecipe.household,growth:2}};
 assert.deepEqual(JSON.parse(growthText),growthRecipe);
 await a('estate-growth').uncheck();await ready();
 await a('preset').setInputFiles({name:'growth.json',mimeType:'application/json',buffer:Buffer.from(growthText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('estate-growth').checked);
 await ready();await a('jump').selectOption('buildings');
 assert.equal(await a('growth-stage').inputValue(),'2');
 const growthTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),growthText);
 const additions=growthTrial.summary.household.growth;
 if(additions.length)await a('visit-growth-'+additions[0].phase).click();
 else assert.match(await a('growth-list').textContent(),/No room/);
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(growthTrial.archive).project));
 console.log('GROWING_ESTATE_PASS',engine,additions.length);
 await get('generation-studio').click();await ready();
 await a('jump').selectOption('buildings');
 await a('charter').check();await ready();
 assert(await a('expansion').isChecked());await a('expansion').uncheck();await ready();
 const [legacyFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 assert.equal(JSON.parse(await readFile(await legacyFile.path(),'utf8')).formatVersion,17);
 await a('expansion').check();await ready();
 await a('charter-district').selectOption('noble');
 await a('charter-material').selectOption('thatch');await ready();
 await a('charter-family').selectOption('tee');await ready();
 const [rulesFile]=await Promise.all([page.waitForEvent('download'),a('save-charter').click()]);
 const rulesText=await readFile(await rulesFile.path(),'utf8'),rules=JSON.parse(rulesText);
 assert.equal(rules.districts.noble.material,'thatch');
 assert.equal(rules.districts.merchant.material,'tile');
 await a('charter-copy').click();await ready();
 await a('charter-reset').click();await ready();
 assert.equal(await a('charter-material').inputValue(),'slate');
 await a('load-charter').setInputFiles({name:'rules.json',mimeType:'application/json',buffer:Buffer.from(rulesText)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('charter-material').value==='thatch');
 await ready();await a('visit-charter-noble').click();
 const [cityFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const charterText=await readFile(await cityFile.path(),'utf8');
 assert.deepEqual(JSON.parse(charterText),{...growthRecipe,formatVersion:18,expansion:true,charter:rules.districts});
 const charterTrial=await page.evaluate(text=>Mappo.world.previewGeneration({text}),charterText);
 assert(charterTrial.summary.charter.every(r=>r.styled));
 assert(JSON.parse(charterTrial.archive).canvas.objects.some(o=>o.settings.roof?.material==='thatch'));
 await a('use').click();
 if(await get('replace').isVisible())await get('replace-discard').click();
 assert.equal(norm((await read()).project),norm(JSON.parse(charterTrial.archive).project));
 console.log('ARCHITECTURAL_CHARTER_PASS',engine,charterTrial.summary.charter.length);
 const maxPreset=await readFile(new URL('../../tests/fixtures/crownreach-max.generation.json',import.meta.url),'utf8');
 const metro=await page.evaluate(text=>{
  const {world,edit}=Mappo;
  const trial=world.previewGeneration({text});
  world.applyGeneration({previewId:trial.previewId,replace:true});
  const buildings=world.getEntities('building'),b=buildings.find(e=>!e.payload.ports.length);
  const x=()=>world.getEntities('building').find(e=>e.id===b.id).geometry.transform.x;
  const before=x(),move=edit.preview({operation:'translate',targetId:b.id,dx:.1,dy:0});
  edit.apply(move.reviewId,move.effects.map(e=>e.id));
  const applied=x();edit.undo();const undone=x();edit.redo();
  return {count:buildings.length,applied:applied===before+.1,undone:undone===before,redone:x()===applied};
 },maxPreset);
 assert.deepEqual(metro,{count:3971,applied:true,undone:true,redone:true});
 console.log('ROYAL_ENGINEERS_PASS',engine,metro.count);
 console.log('EMBASSY_PASS',engine);
}
