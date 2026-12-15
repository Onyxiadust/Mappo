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
  {
   const a=id=>get('studio').locator('#'+id);
   const ready=async()=>page.waitForFunction(()=>document.querySelector('#nw-studio>div').shadowRoot.getElementById('use')?.disabled===false);
   const norm=o=>JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace');
   const before=await read();
   await get('open-api-playground').click();
   await get('api-example').selectOption('studio');await get('api-run').click();
   const reply=JSON.parse(await get('api-response').textContent());
   assert.equal(reply.summary.buildings,18);
   await get('api-close').click();assert.deepEqual((await read()).project,before.project);
   await get('generation-studio').click();await ready();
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
  assert.deepEqual(errors,[]);
  console.log('Royal Sculptor trial passed',engine,'exchange, inherited height, undo/redo, copy, delete, rotate, scale, Q and vertex drag');
 }catch(error){
  console.error('Royal Elevation trial',engine,errors,await get('status').textContent().catch(()=>null));throw error;
 }finally{await page.close();}
}
