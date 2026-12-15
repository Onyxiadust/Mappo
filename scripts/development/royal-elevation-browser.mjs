// Exercise the ordinary standalone file in each offline browser.
import {readFile} from 'node:fs/promises';
import {verifyTerrainBuild} from './royal-elevation-candidate.mjs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {nwReadMountedArchive,nwCaptureCameraFrame,nwFramePoint} from './native-browser-helpers.mjs';
import {openReplacingCity} from './native-replacement-actions.mjs';
export async function proveTerrainGestures(browser,engine,directory,empty){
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
  // EL10: observe actual canvas calls on the trial page, then restore the
  // drawing methods before the exchange and editing checks.
  const frame=()=>nwCaptureCameraFrame(read,()=>get('map').boundingBox());
  const display=get('terrain-display');
  assert.equal(await display.inputValue(),'relief');
  const capture=()=>get('map').evaluate(c=>c.toDataURL());
  const historyBefore=await page.evaluate(()=>Mappo.edit.history());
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
  const manifest=JSON.parse(await readFile(new URL('../../docs/api/0.74.0/manifest.json',import.meta.url),'utf8'));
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
  {
   const {royalAssetsFixture}=await import('./royal-assets-fixture.mjs');
   const town=royalAssetsFixture(),id=town.project.world.entities[0].id;
   const choose=async()=>{
    if(!await get('kind').isVisible())await get('selection-picker').locator('summary').click();
    await get('kind').selectOption('building');
    await get('entity').selectOption(id);
   };
   await open(town);await choose();
   await page.evaluate(()=>{
    window.pins=[];
    const fn=CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText=function(...args){
     if(args[0].includes('Swan'))window.pins.push(args);
     return fn.apply(this,args);
    };
   });
   const title="The Silver Swan";
   const name=get('building-label');
   await name.fill(title);await get('building-label-review').click();
   await page.waitForFunction(()=>window.pins.length>0);
   await get('apply').click();
   const saved=await read();assert.equal(saved.formatVersion,11);assert.equal(saved.project.world.entities[0].payload.label,title);
   await get('undo').click();assert.equal((await read()).formatVersion,1);
   await get('redo').click();await open(saved);await choose();
   assert.equal(await name.inputValue(),title);
   const toggle=get('building-labels');
   await get('tool-workspace').click();await toggle.waitFor({state:'visible'});
   await page.evaluate(()=>{window.pins=[];document.querySelector('#nw-building-labels').click()});
   await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>window.pins.length),0);
   await toggle.click();await get('tool-select').click();await page.waitForFunction(()=>window.pins.length>0);
   await name.fill('White Swan');await name.press('Enter');await get('apply').click();
   assert.equal((await read()).project.world.entities[0].payload.label,'White Swan');
   await name.fill('');await get('building-label-review').click();await get('apply').click();
   assert.equal((await read()).formatVersion,1);
   console.log('BUILDING_LABEL_OK',engine);
  }
  {
   await open(linked);
   const made=await commit({operation:'building-create',minX:9,minY:-24,maxX:15,maxY:-18,height:5});
   const id=made.find(e=>e.kind==='building').id;
   await commit({operation:'building-label',targetId:id,label:'Ramp Inn'});
   const rampSave=await read();assert.equal(rampSave.formatVersion,11);
   await open(rampSave);
   await commit({operation:'building-label',targetId:id,label:''});
   assert.equal((await read()).formatVersion,10);
   console.log('RAMP_LABEL_OK',engine);
   const {gunzipSync}=await import('node:zlib');
   const town=JSON.parse(gunzipSync(Buffer.from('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','base64')));
   await open(town);await page.waitForTimeout(350);
   assert.equal((await read()).project.world.entities.filter(e=>e.payload.label).length,8);
   if(engine==='chromium'){
    const photo=await get('map').evaluate(e=>e.toDataURL('image/jpeg',0.91).split(',')[1]);
    for(const chunk of photo.match(/.{1,2800}/g))console.log('LABEL_PHOTO '+chunk);
    const {execFileSync}=await import('node:child_process');
    for(const options of [[],['--import','./scripts/development/native-current-tests.mjs']]){
     execFileSync(process.execPath,[...options,'--test','--test-name-pattern=admitted 2K city','tests/native-assets.test.js'],{stdio:'inherit'});
     console.log('LABEL_2K_OK',options);
    }
   }
  }
  assert.deepEqual(errors,[]);
  console.log('Royal Sculptor trial passed',engine,'exchange, inherited height, undo/redo, copy, delete, rotate, scale, Q and vertex drag');
 }catch(error){
  console.error('Royal Elevation trial',engine,errors,await get('status').textContent().catch(()=>null));throw error;
 }finally{await page.close();}
}
