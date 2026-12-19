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

async function studio({get,ready,a}){
 await get('generation-studio').click();await a('earth-back').click();await ready();
 assert(await a('town-sections').isVisible());
}

async function survey(ctx){
 const {page,a,engine,directory}=ctx;
 await studio(ctx);
 assert.equal(await a('world-form').inputValue(),'valley');
 assert.equal(await a('world-layout').count(),0);
 assert(await a('town-page-seeds').isHidden());
 for(const id of ['roll','world-form','basic-size','basic-relief','basic-water','recipe','target','pattern']){
  assert(await a(id).isVisible(),id);
 }
 assert.equal(await a('roll').innerText(),'Randomize town');
 assert.equal(await a('basic-size').inputValue(),'Medium');
 await page.screenshot({path:resolve(directory,'generation-studio-'+engine+'.png')});
 await a('town-open-seeds').click();
 for(const id of ['wild-land','world-water-roll','world-town-roll'])assert(await a(id).isVisible(),id);
 for(const key of ['land','water','town'])await a('hold-'+key).check();
 assert(await a('roll').isDisabled());
 for(const key of ['land','water','town'])await a('hold-'+key).uncheck();
 await a('town-quick').click();await a('town-open-survey').click();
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
 await a('town-open-terrain').click();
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
 assert.equal(await a('world-hillside-slider').inputValue(),'25');
 assert.match(await a('stats').innerText(),/dry high-ground groups/);
 await a('world-valleyInset').fill('80');await ready();
 assert.match(await a('flow-readout').innerText(),/2 tributaries/);
 await a('world-inspect').click();assert.match(await a('flow-readout').innerText(),/Mountain fork 1.*source/);
 await a('world-winding-slider').fill('90');await ready();
 assert.equal(await a('world-winding').inputValue(),'90');
 await a('world-sources').fill('1');await ready();
 const [riverFile]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const riverText=await readFile(await riverFile.path(),'utf8');
 const riverRecipe=JSON.parse(riverText);
 assert.equal(riverRecipe.formatVersion,58);assert.equal(riverRecipe.landscape.metropolis,true);assert.equal(riverRecipe.landscape.riverlands,true);assert.equal(riverRecipe.landscape.serpentine,true);assert.equal(riverRecipe.landscape.kingdoms,true);assert.equal(riverRecipe.landscape.infillLand,true);assert.equal(riverRecipe.landscape.reform,true);assert.equal(riverRecipe.landscape.confluence,true);assert.equal(riverRecipe.landscape.riverKingdom,true);assert.equal(riverRecipe.landscape.watersheds,true);assert.equal(riverRecipe.landscape.consolidate,true);assert.equal(riverRecipe.landscape.reclaimYards,true);assert.equal(riverRecipe.landscape.architectShelves,true);assert.equal(riverRecipe.landscape.reconstruct,true);assert.equal(riverRecipe.landscape.livingStreets,true);assert.equal(riverRecipe.landscape.inhabitedValley,true);assert.equal(riverRecipe.landscape.mountainLinks,true);assert.equal(riverRecipe.landscape.decorativeAccessories,true);assert.equal(riverRecipe.landscape.organicCity,true);assert.equal(riverRecipe.landscape.neighborhood,true);assert.equal(riverRecipe.landscape.universal,true);assert.equal(riverRecipe.landscape.estateStage,3);assert.equal(riverRecipe.landscape.upperHouseholds,60);assert.equal(riverRecipe.landscape.upperMasons,true);assert.equal(riverRecipe.landscape.upperArchitecture,true);assert.equal(riverRecipe.landscape.civicCenter,'river');assert.equal(riverRecipe.landscape.waterfront,true);assert.equal(riverRecipe.landscape.repairGaps,true);assert.equal(riverRecipe.landscape.fittedFrontage,true);assert.equal(riverRecipe.landscape.sharedClimbs,true);assert.equal(riverRecipe.landscape.reserveClimbs,true);assert.equal(riverRecipe.landscape.roadGrade,18);assert.equal(riverRecipe.landscape.hillside,25);assert.equal(riverRecipe.landscape.valleyInset,80);assert.equal(riverRecipe.landscape.winding,90);
 assert.equal(riverRecipe.landscape.sources,1);
}

// A rejected preset must leave the open map and the pending v58 preview intact.
async function legacy({page,get,a,ready,read}){
 const original=await read();
 await studio({get,a,ready});
 assert.equal(await a('world-form').locator('option[value=flat]').count(),0);
 const save=async()=>{
  const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
  return JSON.parse(await readFile(await file.path(),'utf8'));
 };
 const recipe=await save();
 assert.equal(recipe.formatVersion,58);
 for(let version=1;version<58;version++){
  const text=JSON.stringify({...recipe,formatVersion:version});
  await a('preset').setInputFiles({name:'retired.json',mimeType:'application/json',buffer:Buffer.from(text)});
  await a('studio-feedback').waitFor({state:'visible'});
  assert.match(await a('studio-feedback').innerText(),/retired/);
  assert(await page.evaluate(text=>{
   const w=Mappo.world;
   return [()=>w.previewGeneration({text}),()=>w.generate({text,replace:true}),
    ()=>w.inspectGenerationPreset({text}),()=>w.randomizeGenerationPreset({text,layer:'all',action:'shuffle'})]
    .every(fn=>{try{fn();return false;}catch(e){return /retired/.test(e.message);}});
  },text));
 }
 assert.deepEqual(await save(),recipe);assert.deepEqual((await read()).project,original.project);
}

async function watershed({page,get,a,ready,read,engine}){
 const existing=await read();
 await studio({get,a,ready});
 await a('world-form').selectOption('coast');await ready();
 await a('town-open-seeds').click();
 await a('world-waterSeed').fill('84');await ready();
 const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const text=await readFile(await file.path(),'utf8'),recipe=JSON.parse(text);
 assert.equal(recipe.formatVersion,58);assert.equal(recipe.landscape.waterSeed,84);
 assert(recipe.landscape.watersheds);
 await a('world-form').selectOption('valley');await ready();
 await a('preset').setInputFiles({name:'coast.generation.json',mimeType:'application/json',buffer:Buffer.from(text)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('world-form').value==='coast');
 await ready();assert.equal(await a('world-waterSeed').inputValue(),'84');
 const entire=await page.evaluate(text=>Mappo.world.previewGeneration({text}),text);
 const entities=JSON.parse(entire.archive).project.world.entities;
 for(const kind of ['terrainBand','waterBody','road','parcel','accessPath','building'])assert(entities.some(e=>e.kind===kind));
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
 await ready();
 await a('town-open-survey').click();
 await a('town-capacity').locator('summary').click();
 assert.match(await a('town-capacity').innerText(),/Town and landscape/);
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
   await a('earth-build').selectOption('0');await a('earth-water').selectOption('none');
  }
  else await a('target').evaluate((field,n)=>{
   field.value=String(n);field.dispatchEvent(new Event('input'));
   field.getRootNode().getElementById('world').click();
  },count);
  await earthReady();
  assert.match(await a('earth-legend').innerText(),/0 buildings/);
  if(!count){
   await a('earth-form').selectOption('mountains');await earthReady();
   await a('earth-open-world').click();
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

 assert.equal(await a('mountains').count(),0);
 assert(await page.evaluate(()=>{
  const w=Mappo.world,contract=w.getLandscapeContract();
  return contract.versions.every(v=>v>=15)&&Array.from({length:14},(_,i)=>i+1).every(formatVersion=>{
   const text=JSON.stringify({...contract.example,formatVersion});
   return [()=>w.previewLandscape({text}),()=>w.inspectLandscapePreset({text}),()=>w.rerollLandscapePreset({text,layer:'all'})]
    .every(fn=>{try{fn();return false;}catch(e){return /retired/.test(e.message);}});
  });
 }));
 assert.deepEqual((await read()).project,existing.project);
}

async function embassy({page,a,ready,read,get,engine,directory,norm}){
 const before=await read();
 await get('open-api-playground').click();
 await get('api-example').selectOption('studio');await get('api-run').click();
 const reply=JSON.parse(await get('api-response').textContent());
 assert.equal(reply.summary.principalBuildings,18);
 await get('api-example').selectOption('landscape');await get('api-run').click();
 assert.equal(JSON.parse(await get('api-response').textContent()).summary.water.counts.river,1);
 await get('api-close').click();assert.deepEqual((await read()).project,before.project);
 await get('generation-studio').click();await a('earth-back').click();await ready();
 await a('town-open-civic').click();
 // Transfer the exact API Playground proposal, including its road lock.
 // The standalone Studio witness covers an unlocked village separately.
 await a('preset').setInputFiles({name:'village.generation.json',mimeType:'application/json',buffer:Buffer.from(reply.text)});
 await page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('lock-roads').checked);
 await ready();
 assert.equal(await a('target').inputValue(),'18');
 await a('section-landmarks').locator('summary').click();await a('labels').check();await ready();
 const [file]=await Promise.all([page.waitForEvent('download'),a('save').click()]);
 const text=await readFile(await file.path(),'utf8');
 const proposed=await page.evaluate(text=>Mappo.world.previewGeneration({text}),text);
 assert.equal(proposed.summary.principalBuildings,18);
 assert.deepEqual(JSON.parse(text),{...JSON.parse(reply.text),labels:true});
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
  const p=w.previewGeneration({text});
  const receipt=w.applyGeneration({previewId:p.previewId,replace:true});
  const exact=JSON.stringify(w.getSnapshot().project)===JSON.stringify(JSON.parse(p.archive).project);
  return Promise.resolve().then(()=>{stop();return {events,reason:receipt.reason,exact,seed:next.effectiveSeeds.roads,locked:info.preset.locks.roads};});
 },text);
 assert.deepEqual(result,{events:['generate'],reason:'generate',exact:true,seed:42,locked:42});
 // Replay a current v58 estate in the editor and verify editable wings.
 const charterTrial=await page.evaluate(text=>{
  const {world}=Mappo,trial=world.previewGeneration({text});
  world.applyGeneration({previewId:trial.previewId,replace:true});
  return trial;
 },text);
 assert.equal(JSON.parse(charterTrial.text).formatVersion,58);
 assert(charterTrial.summary.household.properties.length>0);
 assert.equal(norm((await read()).project),norm(JSON.parse(charterTrial.archive).project));
 const metro=await page.evaluate(()=>{
  const {world,edit}=Mappo;
  const buildings=world.getEntities('building'),b=buildings.find(e=>!e.payload.ports.length);
  const x=()=>world.getEntities('building').find(e=>e.id===b.id).geometry.transform.x;
  const before=x(),move=edit.preview({operation:'translate',targetId:b.id,dx:.1,dy:0});
  edit.apply(move.reviewId,move.effects.map(e=>e.id));
  const applied=x();edit.undo();const undone=x();edit.redo();
  return {count:buildings.length,applied:applied===before+.1,undone:undone===before,redone:x()===applied};
 });
 assert.deepEqual(metro,{count:JSON.parse(charterTrial.archive).project.world.entities.filter(e=>e.kind==='building').length,applied:true,undone:true,redone:true});
 console.log('EMBASSY_PASS',engine);
}
