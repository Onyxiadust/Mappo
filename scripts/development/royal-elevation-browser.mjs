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
  const {writeFile}=await import('node:fs/promises');
  const {createHash}=await import('node:crypto');
  const base=(await readFile(path,'utf8')).split('<script>').at(-1).split('</script>')[0];
  const lab="function birthLab(){\n const $=id=>document.getElementById(id),canvas=$('map'),form=$('settings');\n let family='mixed',camera,drag,selected,city,url,pattern='organic';\n const hints={\n  organic:'Winding streets with a mix of loops, short lanes and dead ends.',\n  grid:'Orthogonal blocks. Neighboring junctions always connect.',\n  radial:'Main roads meet at a hub. Extra links add cross streets between spokes.',\n  concentric:'Full rings around a shared center. Extra links add gates between rings.',\n  branching:'A connected tree with one route between any two junctions.',\n  linear:'A main road with short branches. North or south turns the main road vertically.',\n  hybrid:'An orthogonal western district meets a winding eastern network.'\n };\n const uid=()=>crypto.randomUUID().replaceAll('-','');\n let pack=null,serial=0,loading=false;\n const names={merchant:'Merchant',noble:'Noble',artisan:'Artisan',residential:'Residential',outskirts:'Outskirts'};\n const tones={merchant:'#cc5930',noble:'#7352ae',artisan:'#17788c',residential:'#c3900f',outskirts:'#44894c'};\n const notes={merchant:'Clustered frontage near busy junctions and taller shops.',noble:'Generous lots, deep setbacks and courtyard houses.',artisan:'Workshop wings, irregular rear walls and narrow local lanes.',residential:'A mix of home shapes with varied spacing.',outskirts:'Smaller buildings, wider gaps and open ground.'};\n const assigned=new Map(),titles={'hall': 'Town hall', 'castle': 'Castle', 'church': 'Church', 'manor': 'Manor', 'temple': 'Temple', 'market': 'Market', 'plaza': 'Plaza', 'park': 'Park', 'green': 'Village green'};\n const kinds=Object.keys(titles);\n const selectedKinds=()=>kinds.filter(k=>$('place-'+k).checked);\n let highlight=null;\n function destination(k){\n  const item=city.points.find(a=>a.kind===k);\n  if(!item)return;\n  highlight=k;selected=null;\n  camera={x:item.x,y:item.y,zoom:Math.min(canvas.width/83,canvas.height/54)};\n  $('story').textContent=titles[k]+' \u00b7 '+names[item.district]+' district \u00b7 '+item.approach+' m street'+(item.custom?' \u00b7 custom stamp':item.requested?' \u00b7 default design used':'');\n  for(const b of $('jewels').children)b.setAttribute('aria-pressed',String(b.id==='see-'+k));\n  paint();\n }\n function directory(){\n  highlight=null;$('jewels').replaceChildren();\n  for(const k of kinds){\n   const item=city.points.find(l=>l.kind===k);if(!item)continue;\n   const b=document.createElement('button');b.id='see-'+k;b.textContent=titles[k];\n   b.style.setProperty('--tone',item.color);b.onclick=()=>destination(k);$('jewels').append(b);\n  }\n  const fallback=city.points.filter(x=>x.requested&&!x.custom).map(x=>titles[x.kind]);\n  $('story').textContent=fallback.length?'Default design used where no stamp fit \u00b7 '+fallback.join(', '):city.points.filter(x=>!x.space).length+' civic buildings \u00b7 '+city.points.filter(x=>x.space).length+' public spaces';\n }\n $('plan').onclick=()=>generate();\n $('pins').onchange=()=>paint();\n\n function remember(){\n  if(pack)assigned.set($('which').value,{pack,label:$('packinfo').textContent,choice:$('choice').value,text:selectedText(),percent:+$('share').value});\n  else assigned.delete($('which').value);\n }\n $('which').onchange=()=>{\n  serial++;loading=false;\n  const name=$('which').value,item=assigned.get(name);\n  $('which').style.borderLeftColor=tones[name]??\"#894626\";\n  usePack(item?.pack??null,item?.label??'No pack assigned.');\n  $('choice').value=item?.choice??'all';$('share').value=item?.percent??65;\n  generate(true);\n };\n $('which').addEventListener('change',()=>{$('share').disabled=kinds.includes($('which').value)});\n $('share').disabled=true;\n $('share').addEventListener('input',remember);\n $('mode').onchange=()=>generate();\n function visit(name){\n  const area=city.settlement.districts.find(d=>d.name===name);\n  if(!area)return;\n  directory();const {x,y}=area;\n  camera={x,y,zoom:Math.min(canvas.width/128,canvas.height/91)};\n  $('local').textContent=names[name]+' \u00b7 '+notes[name]+'  '+area.placed+' of '+area.requested+' requested stamps fit.';\n  for(const b of $('areas').children)b.setAttribute('aria-pressed',String(b.id==='visit-'+name));\n  paint();\n }\n function legend(){\n  $('areas').replaceChildren();\n  for(const [name,title] of Object.entries(names)){\n   const d=city.settlement.districts.find(d=>d.name===name),b=document.createElement('button');\n   b.id='visit-'+name;b.style.setProperty('--ink',tones[name]);b.textContent=title;\n   const count=document.createElement('b');count.textContent=d?.count??0;b.append(count);b.disabled=!d;\n   b.onclick=()=>visit(name);$('areas').append(b);\n  }\n  $('local').textContent='District counts show buildings. Mixed uses local architecture.';\n }\n const sample={\"format\":\"mappo-asset-pack\",\"formatVersion\":1,\"requiredDomains\":[\"mappo.assets/1\",\"mappo.functional-assets/1\"],\"definitions\":[{\"key\":\"guildhall\",\"name\":\"Guildhall\",\"assetKind\":\"functional-building\",\"height\":9,\"polygons\":[{\"outer\":[{\"x\":0,\"y\":0},{\"x\":8,\"y\":0},{\"x\":8,\"y\":5},{\"x\":6,\"y\":7},{\"x\":2,\"y\":7},{\"x\":0,\"y\":5}],\"holes\":[]}],\"ports\":[{\"key\":\"gate\",\"point\":{\"x\":4,\"y\":0},\"role\":\"entrance\"}]},{\"key\":\"chapel\",\"name\":\"Chapel\",\"assetKind\":\"functional-building\",\"height\":10,\"polygons\":[{\"outer\":[{\"x\":0,\"y\":2},{\"x\":2,\"y\":2},{\"x\":2,\"y\":0},{\"x\":5,\"y\":0},{\"x\":5,\"y\":2},{\"x\":7,\"y\":2},{\"x\":7,\"y\":4},{\"x\":5,\"y\":4},{\"x\":5,\"y\":6},{\"x\":3.5,\"y\":7},{\"x\":2,\"y\":6},{\"x\":2,\"y\":4},{\"x\":0,\"y\":4}],\"holes\":[]}],\"ports\":[{\"key\":\"gate\",\"point\":{\"x\":3.5,\"y\":0},\"role\":\"entrance\"}]},{\"key\":\"mill\",\"name\":\"Mill\",\"assetKind\":\"decorative-building\",\"height\":5,\"polygons\":[{\"outer\":[{\"x\":0,\"y\":0},{\"x\":8,\"y\":0},{\"x\":8,\"y\":3},{\"x\":6,\"y\":3},{\"x\":6,\"y\":6},{\"x\":2,\"y\":6},{\"x\":2,\"y\":3},{\"x\":0,\"y\":3}],\"holes\":[]}]}]};\n function usePack(data,label){\n  pack=data;\n  $('choice').replaceChildren(new Option(pack?'All stamps':'No stamps','all'));\n  if(pack)pack.definitions.forEach((d,i)=>$('choice').add(new Option(d.name+' \u00b7 '+(d.ports?'functional':'decorative'),String(i))));\n  $('choice').disabled=!pack;\n  $('packinfo').textContent=label;\n }\n function selectedText(){\n  if($('choice').value==='all')return JSON.stringify(pack);\n  const d=pack.definitions[Number($('choice').value)];\n  const requiredDomains=['mappo.assets/1',...(d.ports?['mappo.functional-assets/1']:[])];\n  const one={format:pack.format,formatVersion:1,definitions:[d],requiredDomains};\n  if(d.imageKey){\n   one.resources=pack.resources.filter(r=>r.key===d.imageKey);one.formatVersion=2;\n   requiredDomains.push('mappo.imagery/1','mappo.image-placement/1','mappo.shared-imagery/1');\n   if(d.imagePlacement.warp)requiredDomains.push('mappo.image-warp/1');\n  }\n  return JSON.stringify(one);\n }\n $('source').onchange=async()=>{\n  const file=$('source').files[0];if(!file)return;\n  const request=++serial;loading=true;dirty();$('source').value='';\n  usePack(null,'Reading '+file.name);remember();\n  try{\n   if(file.size>NW_ARCHIVE_LIMITS.bytes)throw Error('File exceeds Mappo\u2019s archive limit.');\n   const bytes=new Uint8Array(await file.arrayBuffer());\n   if(request!==serial)return;\n   let text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);\n   if(JSON.parse(text).format==='mappo-project'){\n    const {project}=nwDecodeNativeDocument(bytes).document;\n    const ids=project.world.entities.filter(e=>e.kind==='assetDefinition').map(e=>e.id);\n    if(!ids.length)throw Error('No stored stamps. Save a building as a stamp in the editor first.');\n    text=nwExportAssetPack(project,ids);\n   }\n   const data=nwDecodeAssetPackText(text);\n   loading=false;usePack(data,file.name+' \u00b7 '+data.definitions.length+' stamps');generate(true);\n  }catch(e){\n   if(request!==serial)return;\n   loading=false;usePack(null,'Import failed. Choose another file.');dirty();$('msg').textContent=e.message;\n  }\n };\n $('sample').onclick=()=>{serial++;loading=false;usePack(sample,'Weavers \u00b7 3 sample stamps');generate(true)};\n $('clear').onclick=()=>{serial++;loading=false;usePack(null,'Stamp placement off');generate(true)};\n $('choice').onchange=()=>generate(true);\n function paint(){\n  if(!city)return;\n  const w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2;\n  const {plan,settlement:s}=city,c=camera??nwFitCamera(plan.bounds,w,h),g=canvas.getContext('2d');\n  nwRenderPresentation(g,nwComposePresentation(city.scene,{camera:c,width:w,height:h,quality:'maximum',architecture:{roofDetail:true,roofShadows:true}}));\n  camera=c;\n  const xy=p=>nwWorldToScreen(p,c,w,h);\n  if($('lots').checked||$('tints').checked)for(const [i,r] of city.lots.entries()){\n   g.beginPath();for(const p of r){const v=xy(p);g.lineTo(v.x,v.y)}g.closePath();\n   const tone=tones[city.locations[i].district];\n   g.fillStyle=selected===r?'#ffd36285':tone+'63';if($('tints').checked||selected===r)g.fill();\n   g.strokeStyle=selected===r?'#b05013':$('tints').checked?tone:'#674d31';g.lineWidth=selected===r?5:Math.min(3,c.zoom*.55);if($('lots').checked||selected===r)g.stroke();\n  }\n  if($('pins').checked){\n   const used=[];\n   for(const p of city.points){\n    const v=xy(p);if(v.x<0||v.y<0||v.x>w||v.y>h)continue;\n    const title=titles[p.kind];g.font='bold 25px Georgia';g.textBaseline='middle';g.textAlign='center';\n    const width=g.measureText(title).width+32,x=Math.max(width/2+6,Math.min(w-width/2-6,v.x));\n    let y=v.y-Math.min(145,c.zoom*7+40);\n    if(y<28)y=v.y+60;\n    for(let a=0;a<10&&used.some(r=>Math.abs(r.x-x)<(width+r.width)/2+6&&Math.abs(r.y-y)<50);a++)y+=y>h/2?-52:52;\n    if(y<24||y>h-24)continue;\n    used.push({x,y,width});\n    g.strokeStyle='#4c3b23';g.lineWidth=2;g.beginPath();g.moveTo(v.x,v.y);g.lineTo(x,y);g.stroke();\n    g.fillStyle='#ffedbb';g.beginPath();g.arc(v.x,v.y,6,0,2*Math.PI);g.fill();g.stroke();\n    g.fillStyle=highlight===p.kind?'#8b4b20':'#263f35';g.strokeStyle='#f5d596';g.lineWidth=2;\n    g.beginPath();g.roundRect(x-width/2,y-21,width,42,10);g.fill();g.stroke();\n    g.fillStyle='#fff5da';g.fillText(title,x,y+1);\n   }\n  }\n  if(!$('guide').checked)return;\n  g.beginPath();\n  for(const p of s.outer){const v=xy(p);g.lineTo(v.x,v.y);}\n  g.closePath();g.strokeStyle='#315845';g.lineWidth=2;g.stroke();\n  for(const p of s.open){\n   const {x,y}=xy(p),a=c.zoom*7;\n   g.fillStyle='#54896699';g.fillRect(x-a,y-a,2*a,2*a);\n   g.strokeStyle='#356249';g.lineWidth=1;g.strokeRect(x-a,y-a,2*a,2*a);\n   g.beginPath();g.moveTo(x-a,y+a);g.lineTo(x+a,y-a);g.stroke();\n  }\n  for(const p of s.centers){\n   const {x,y}=xy(p);\n   g.fillStyle='#9a4a21';g.strokeStyle='#fff9e3';g.lineWidth=3;g.beginPath();g.arc(x,y,17,0,2*Math.PI);g.fill();g.stroke();\n   g.font='bold 20px system-ui';g.textAlign='center';g.fillStyle='#fff';g.fillText(String(p.center+1),x,y+7);\n  }\n }\n const point=e=>nwScreenToWorld({x:2*e.offsetX,y:2*e.offsetY},camera,canvas.width,canvas.height);\n function focus(){\n  if(!city)return;\n  const {x,y}=city.settlement.centers[0];\n  camera={x,y,zoom:Math.min(canvas.width/93,canvas.height/67)};paint();\n }\n $('detail').onclick=focus;$('fit').onclick=()=>{camera=null;directory();legend();paint()};\n $('lots').onchange=paint;$('tints').onchange=paint;\n canvas.onwheel=e=>{\n  if(!camera)return;e.preventDefault();\n  const a=point(e);camera.zoom=Math.min(150,Math.max(.25,camera.zoom*(e.deltaY>0?.8:1.25)));\n  const b=point(e);camera.x+=a.x-b.x;camera.y+=a.y-b.y;paint();\n };\n canvas.onpointerdown=e=>{\n  if(!camera)return;\n  canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,c:{...camera}};\n };\n canvas.onpointermove=e=>{\n  if(!drag)return;\n  camera.x=drag.c.x-2*(e.clientX-drag.x)/camera.zoom;camera.y=drag.c.y+2*(e.clientY-drag.y)/camera.zoom;paint();\n };\n canvas.onpointercancel=()=>drag=null;\n canvas.onpointerup=e=>{\n  const old=drag;drag=null;\n  if(!old||Math.hypot(e.clientX-old.x,e.clientY-old.y)>4)return;\n  const a=point(e);\n  selected=city.lots.find(r=>r.every((p,i)=>{const q=r[(i+1)%r.length];return (q.x-p.x)*(a.y-p.y)>(q.y-p.y)*(a.x-p.x)}));\n  $('info').textContent=selected?names[city.locations[city.lots.indexOf(selected)].district]+' \u00b7 '+Math.round(selected.reduce((t,p,i)=>{const q=selected[(i+1)%selected.length];return t+p.x*q.y-p.y*q.x},0)/2)+' m\u00b2 \u00b7 '+selected.length+' sides':'';\n  paint();\n };\n function dirty(){\n  $('chance').textContent=$('share').value+'%';$('usage').textContent='';\n  for(const k of ['frontage','depth','variation'])$(k+'Val').textContent=$(k).value+'%';\n  $('l').textContent=$('loops').value+'%';$('c').textContent=$('curvature').value+'%';\n  $('hint').textContent=hints[pattern];\n  $('loopbox').hidden=['branching','grid'].includes(pattern);\n  $('bendbox').hidden=['concentric','radial','grid'].includes(pattern);\n  for(const key of ['mixed',...NW_HOUSE_FORMS])$('house-'+key).setAttribute('aria-pressed',String(family===key));\n  for(const key of NW_ROAD_PATTERNS)$(key).setAttribute('aria-pressed',String(pattern===key));\n  $('d').textContent=$('density').value+'%';$('o').textContent=$('openPercent').value+'%';\n  $('save').removeAttribute('href');$('save').setAttribute('aria-disabled','true');\n  $('msg').textContent='Settings changed. Generate to update the map.';\n }\n function generate(keep=false){\n  dirty();\n  if(loading||!form.reportValidity())return;\n  try{\n   const seed=Number($('seed').value),opts={direction:$('direction').value};\n   for(const k of ['target','density','openPercent','centers'])opts[k]=Number($(k).value);\n   if(opts.centers>opts.target)throw Error('Choose at least one building per center.');\n   const name='Hearthvale '+seed,spec={seed,preset:'large',name,worldNamespace:uid(),allocationNamespace:uid()};\n   const args=[spec,opts,{pattern,loops:Number($('loops').value),curvature:Number($('curvature').value)},{frontage:+$('frontage').value,depth:+$('depth').value,variation:+$('variation').value},family];\n   remember();\n   const packs=Object.fromEntries([...assigned].filter(([name])=>Object.hasOwn(names,name)&&($('mode').value==='mixed'||$('mode').value===name)).map(([name,{text,percent}])=>[name,{text,percent}]));\n   const choices=selectedKinds(),custom=Object.fromEntries(choices.filter(k=>assigned.has(k)).map(k=>[k,assigned.get(k).text]));\n   if(choices.filter(k=>NW_CROWN_BUILDINGS.includes(k)).length>opts.target)throw Error('Select fewer landmarks or increase Buildings.');\n   const {project,settlement,canvas:appearance,scatter}=nwGenerateCrownTown(...args,$('mode').value,packs,choices,custom);\n   $('usage').textContent=settlement.districts.filter(d=>packs[d.name]).map(d=>names[d.name]+' \u00b7 '+d.placed+' stamped / '+d.requested+' requested').join('   \u2022   ')||'';\n   const time=new Date().toISOString();\n   const bytes=nwEncodeNativeDocument(nwHostWaterDocument({format:'mappo-project',formatVersion:1,documentId:'d:'+uid(),appVersion:'0.4.0-dev',createdAt:time,savedAt:time,project,...(appearance?{canvas:appearance}:{}),...(scatter?{scatter}:{})},project,nwCreateStructureMeter()));\n   const host=nwCreateEditorHost();host.open(bytes);\n   const lots=project.world.entities.filter(e=>e.kind==='parcel').map(e=>e.geometry.polygons[0].outer);\n   const points=settlement.landmarks??[];\n   const locations=[...settlement.sites,...points.filter(p=>p.space)];\n   city={plan:host.view().plan,scene:nwPngScene(host.view()),settlement,lots,points,locations};directory();selected=null;$('info').textContent='';legend();if(!keep)camera=null;paint();\n   if(url)URL.revokeObjectURL(url);\n   url=URL.createObjectURL(new Blob([bytes],{type:'application/json'}));\n   $('save').href=url;$('save').download='Hearthvale-'+pattern+'-'+family+'-'+$('mode').value+'-crown'+'-'+seed+'.mappo.json';$('save').removeAttribute('aria-disabled');\n   $('stats').textContent='Seed '+seed+'  \u00b7  '+opts.target+' buildings  \u00b7  '+settlement.roads+' streets  \u00b7  '+settlement.cycles+' loops  \u00b7  '+settlement.open.length+' open sites';\n   const b=city.plan.bounds;\n   $('scale').textContent=Math.round(b.maxX-b.minX)+' \u00d7 '+Math.round(b.maxY-b.minY)+' m';\n   $('msg').textContent='';\n  }catch(e){$('msg').textContent=e.message}\n }\n for(const k of ['mixed',...NW_HOUSE_FORMS])$('house-'+k).onclick=()=>{family=k;generate(true)};\n for(const id of NW_ROAD_PATTERNS)$(id).onclick=()=>{pattern=id;generate()};\n  $('roll').onclick=()=>{$('seed').value=crypto.getRandomValues(new Uint32Array(1))[0];generate()};\n form.oninput=dirty;form.onsubmit=e=>{e.preventDefault();generate()};\n $('guide').onchange=paint;new ResizeObserver(paint).observe(canvas);generate();\n}\nbirthLab();\n";
  const html="<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>MappoStudio \u2022 The Crown Jewels</title>\n<style>\n*{box-sizing:border-box}body{margin:0;background:#f6f4eb;color:#203e36;font:15px/1.45 system-ui}header,footer,.line,nav{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}header{background:#193e35;color:#f6f2e2;padding:14px 3vw}header strong{font:24px Georgia}small,header span{font-size:12px;letter-spacing:.12em;text-transform:uppercase}\nmain{display:grid;grid-template-columns:290px 1fr;gap:26px;padding:22px 3vw;max-width:1900px;margin:auto}form{padding:18px;background:white;border:1px solid #d4d6c9;border-radius:12px;align-self:start}h1{font:36px Georgia;margin:0 0 8px}p{margin:7px 0 14px;color:#4c6056}\nbutton,input,select,a{font:inherit;color:inherit}input[type=number],select{padding:7px;width:100%;background:#fafaf6;border:1px solid #abb7aa;border-radius:6px}input[type=range]{width:100%}input{accent-color:#246457}label{display:block;margin:11px 0 5px;font-weight:550}output{float:right;color:#25765e}button,a{background:white;border:1px solid #b2bbae;padding:8px 12px;border-radius:7px;text-decoration:none;cursor:pointer}button:hover{background:#ecefe6}a,#go{background:#1a5646;color:white;border-color:#164639}a[aria-disabled=true]{opacity:.4;pointer-events:none}#go{width:100%;margin-top:16px}#roll{padding:7px 10px}#seed{min-width:0;flex:1}section{min-width:0}canvas{display:block;width:100%;height:clamp(350px,58vh,850px);margin:13px 0;border:1px solid #cecbbc;border-radius:10px;background:#e6e5d8}nav{justify-content:flex-start;margin:14px 0}footer{font-size:14px}footer label{margin:0}#msg{min-height:22px;color:#884525}#stats{font-variant-numeric:tabular-nums}hr{border:none;border-top:1px solid #ddd;margin:15px 0}.key{color:#995111}.green{color:#126445}aside{color:#526559;font-size:13px;margin-top:14px}\n@media(max-width:800px){main{grid-template-columns:1fr;gap:14px}form{display:grid;grid-template-columns:1fr 1fr;gap:10px}form>small,form>aside{grid-column:1/-1}h1{font-size:29px}}\nbutton[aria-pressed=true]{background:#1a5646;color:white}#hint{font-size:14px;color:#51644e}#stats{font-weight:550}nav{gap:6px}nav button{padding:7px 12px}canvas{height:clamp(340px,59vh,850px)}form label{margin:7px 0 4px}#msg{font-weight:600}#scale{font-size:13px}\ncanvas{touch-action:none;cursor:grab}#info{color:#84501b;font-weight:600}#fit,#detail{padding:5px 10px}#houses button{display:flex;flex-direction:column;align-items:center;gap:5px;flex:1;min-width:94px;padding:11px 6px}#houses{margin:16px 0 22px}#houses button[aria-pressed=true]{background:#884526}canvas{height:clamp(340px,52vh,750px)}#source{width:100%;margin-bottom:10px}#usage{color:#874b22;font-weight:650}#packinfo{word-break:break-word}h1{font-size:30px}#choice{max-width:100%}#areas{display:flex;gap:8px}#areas button{flex:1;border-top:4px solid var(--ink);text-align:left;padding:9px 12px}#areas b{display:block;font:600 20px Georgia}#areas button:disabled{opacity:.4}#local{min-height:21px}details{margin-bottom:1em}summary{cursor:pointer}#usage{font-size:14px;margin:5px 0}#go{position:sticky;bottom:8px}#settings{padding:15px}canvas{height:clamp(350px,56vh,800px)}#which{border-left:6px solid #ab5530}#areas button[aria-pressed=true]{background:#223f37}#info{font-size:14px}#clear,#sample{font-size:13px;padding:7px}#packinfo{overflow-wrap:anywhere}#places{display:grid;grid-template-columns:1fr 1fr;margin:8px 0 14px;gap:5px}#places label{display:flex;gap:4px;align-items:center;font-size:14px;margin:0}#plan{background:#215245;color:white;width:100%;margin-top:10px}#jewels{gap:6px}#jewels button{border-bottom:3px solid var(--tone);padding:7px 10px}#story{font:italic 17px Georgia;color:#805426}#jewels button[aria-pressed=true]{background:#293d36}#map{height:clamp(390px,55vh,780px)}details{margin-bottom:9px}section h1{font-size:38px}#usage:empty{display:none}</style>\n<header><strong>MappoStudio</strong><span>Royal Diversity &nbsp; / &nbsp; VII &nbsp; \u2022 &nbsp; Preview</span></header>\n<main><form id=\"settings\">\n<small>Royal commission</small><div id=\"places\"><label><input type=\"checkbox\" id=\"place-hall\" checked>Town hall</label><label><input type=\"checkbox\" id=\"place-castle\" checked>Castle</label><label><input type=\"checkbox\" id=\"place-church\" checked>Church</label><label><input type=\"checkbox\" id=\"place-manor\" checked>Manor</label><label><input type=\"checkbox\" id=\"place-temple\" checked>Temple</label><label><input type=\"checkbox\" id=\"place-market\" checked>Market</label><label><input type=\"checkbox\" id=\"place-plaza\" checked>Plaza</label><label><input type=\"checkbox\" id=\"place-park\" checked>Park</label><label><input type=\"checkbox\" id=\"place-green\" checked>Village green</label></div>\n<aside>Landmarks count toward the building total. Public spaces use extra parcels. The original open-site count stays intact.</aside>\n<button type=\"button\" id=\"plan\">Update town</button><hr><small>Neighbourhoods</small>\n<label for=\"mode\">Town character</label><select id=\"mode\"><option value=\"mixed\">All five districts</option><option value=\"merchant\">Merchant</option><option value=\"noble\">Noble</option><option value=\"artisan\">Artisan</option><option value=\"residential\">Residential</option><option value=\"outskirts\">Outskirts</option></select>\n<hr><small>Custom stamps</small>\n<label for=\"which\">Assign to</label><select id=\"which\"><optgroup label=\"Landmarks\"><option value=\"hall\">Town hall</option><option value=\"castle\">Castle</option><option value=\"church\">Church</option><option value=\"manor\">Manor</option><option value=\"temple\">Temple</option></optgroup><optgroup label=\"Districts\"><option value=\"merchant\">Merchant</option><option value=\"noble\">Noble</option><option value=\"artisan\">Artisan</option><option value=\"residential\">Residential</option><option value=\"outskirts\">Outskirts</option></optgroup></select>\n<aside>Assign a design to a landmark or district. A stamp must fit at its original size.</aside>\n<label for=\"source\">Pack or Mappo save</label>\n<input id=\"source\" type=\"file\" accept=\".json,application/json\">\n<div class=\"line\"><button type=\"button\" id=\"sample\">Try sample</button><button type=\"button\" id=\"clear\">Clear selection</button></div>\n<label for=\"choice\">Stamp selection</label><select id=\"choice\" disabled><option>No stamps</option></select>\n<label for=\"share\">Stamp chance <output id=\"chance\"></output></label><input type=\"range\" id=\"share\" min=\"0\" max=\"100\" value=\"65\">\n<aside id=\"packinfo\">Try the sample guildhall, chapel and mill, or load your own.</aside>\n<aside>Fits at original size. Decorative copies gain a door on a suitable exterior wall. The source file stays unchanged.</aside>\n<hr><small>Property settings</small>\n<div><label for=\"frontage\">Frontage <output id=\"frontageVal\"></output></label><input id=\"frontage\" type=\"range\" min=\"0\" max=\"100\" value=\"80\"></div><div><label for=\"depth\">Depth <output id=\"depthVal\"></output></label><input id=\"depth\" type=\"range\" min=\"0\" max=\"100\" value=\"85\"></div><div><label for=\"variation\">Variation <output id=\"variationVal\"></output></label><input id=\"variation\" type=\"range\" min=\"0\" max=\"100\" value=\"90\"></div><hr><small>Town settings</small><div><label for=\"seed\">Seed</label><div class=\"line\"><input type=\"number\" id=\"seed\" min=\"0\" max=\"4294967295\" value=\"42\" required><button id=\"roll\" type=\"button\">Reroll</button></div></div>\n<div><label for=\"target\">Buildings</label><input type=\"number\" id=\"target\" min=\"1\" max=\"192\" value=\"72\" required></div>\n<div><label for=\"centers\">Centers</label><select id=\"centers\"><option value=\"1\">One</option><option value=\"2\" selected>Two</option><option value=\"3\">Three</option></select></div>\n<div><label for=\"direction\">Favor</label><select id=\"direction\"><option value=\"balanced\">All directions</option><option value=\"north\">North</option><option value=\"east\">East</option><option value=\"south\">South</option><option value=\"west\">West</option></select></div>\n<div><label for=\"density\">Density <output id=\"d\"></output></label><input type=\"range\" id=\"density\" value=\"72\" min=\"0\" max=\"100\"></div>\n<div><label for=\"openPercent\">Open sites <output id=\"o\"></output></label><input type=\"range\" id=\"openPercent\" value=\"18\" min=\"0\" max=\"40\"></div>\n<div id=\"loopbox\"><label for=\"loops\">Extra links <output id=\"l\"></output></label><input type=\"range\" id=\"loops\" value=\"55\" min=\"0\" max=\"100\"></div>\n<div id=\"bendbox\"><label for=\"curvature\">Winding <output id=\"c\"></output></label><input type=\"range\" id=\"curvature\" value=\"85\" min=\"0\" max=\"100\"></div>\n<button id=\"go\">Generate map</button>\n<aside>Open sites are rounded up by count. The planner can spread the network out to keep frontage clear.</aside>\n</form>\n<section><h1>The Crown Jewels</h1>\n<p>Visit a destination or fit the whole town. Change the commission on the left to rebuild the plan.</p><nav id=\"jewels\" aria-label=\"Destinations\"></nav><p id=\"story\"></p><details><summary>Explore the districts</summary><nav id=\"areas\" aria-label=\"Visit district\"></nav><p id=\"local\"></p></details><details><summary>Override local building styles</summary><nav id=\"houses\" aria-label=\"Building footprints\"><button id=\"house-mixed\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M1 1H10V10H1Z M13 1H23V5H17V10H13Z M1 13H5V19H10V23H1Z M13 13H23V23H13Z\"/></svg>Mixed</button><button id=\"house-L\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M2 2H10V15H22V22H2Z\"/></svg>L-shaped</button><button id=\"house-T\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M2 2H22V9H16V22H8V9H2Z\"/></svg>T-shaped</button><button id=\"house-U\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M2 2H8V15H16V2H22V22H2Z\"/></svg>U-shaped</button><button id=\"house-courtyard\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M1 1H23V23H1Z M8 8H16V16H8Z\"/></svg>Courtyard</button><button id=\"house-irregular\"><svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" width=\"24\" height=\"24\"><path fill=\"currentColor\" fill-rule=\"evenodd\" d=\"M1 22V10H5L7 4L17 1L21 6V14H23V22Z\"/></svg>Irregular</button></nav></details><small>Street layout</small>\n<nav><button id=\"organic\">Organic</button><button id=\"grid\">Grid</button><button id=\"radial\">Radial</button><button id=\"concentric\">Concentric</button><button id=\"branching\">Branching</button><button id=\"linear\">Linear</button><button id=\"hybrid\">Hybrid</button></nav>\n<p id=\"hint\"></p>\n<div class=\"line\"><strong id=\"stats\"></strong><span id=\"scale\"></span></div>\n<div class=\"line\"><label><input type=\"checkbox\" id=\"lots\"> Property lines</label><label><input type=\"checkbox\" id=\"tints\"> District colours</label><label><input id=\"pins\" type=\"checkbox\" checked> Landmarks</label><button id=\"detail\">Inspect centre</button><button id=\"fit\">Fit town</button><span id=\"info\" aria-live=\"polite\"></span></div>\n<p id=\"usage\" aria-live=\"polite\"></p><canvas id=\"map\" aria-label=\"Settlement plan with functional buildings, streets and vacant land\"></canvas>\n<footer><label><input id=\"guide\" type=\"checkbox\"> Guides &nbsp; <span class=\"key\">\u25cf Centers</span> &nbsp; <span class=\"green\">\u25a7 Open sites</span></label><a id=\"save\">Download editable map \u2193</a></footer>\n<div id=\"msg\" role=\"status\"></div>\n<aside>Click a lot to measure it. Roof and ground colours, buildings and vacant parcels are saved. Landmark labels and district colours are guides only. The names and tints are preview guides. Drag to pan or use the wheel to zoom. Open the downloaded JSON in MappoStudio. Guides only appear here. Wider streets mark major routes. Narrow lanes provide local connections. Open sites are vacant lots in the plan, with no permanent restriction on later edits.</aside>\n</section></main>\n<script>/*BUILD*/</script></html>\n".replace('/*BUILD*/',()=>base.replace('nwMountPreview();',()=>lab));
  const out=resolve(directory,'birth-'+engine+'.html');
  console.log('BIRTH_HASH',createHash('sha256').update(html).digest('hex'));
  await writeFile(out,html);
  const studio=await browser.newPage({viewport:{width:1540,height:1250},offline:true});
  studio.on('pageerror',e=>errors.push(String(e)));
  const ctrl=id=>studio.locator('#'+id);
  try{
   await studio.goto(pathToFileURL(out).href);
   studio.setDefaultTimeout(20000);page.setDefaultTimeout(60000);
   let latest;const check=async()=>{
    assert.deepEqual(errors,[]);
    assert.equal(await ctrl('msg').textContent(),'');
    const [dl]=await Promise.all([studio.waitForEvent('download'),ctrl('save').click()]);
    const json=JSON.parse(await readFile(await dl.path(),'utf8'));
    latest=json;await open(json);
    fingerprints.push(createHash('sha256').update(JSON.stringify(json.project).replace(/[a-f0-9]{32}/g,'namespace')).digest('hex'));
    assert.deepEqual((await read()).project,json.project);
    assert.equal(json.project.world.entities.filter(e=>e.kind==='building').length,Number(await ctrl('target').inputValue()));
   };
   const fingerprints=[];
   for(const name of ['organic', 'grid', 'radial', 'concentric', 'branching', 'linear', 'hybrid']){
    await ctrl(name).click();await check();
    await ctrl('detail').click();
    await ctrl('map').click();
    assert.match(await ctrl('info').textContent(),/m²/);
    await ctrl('fit').click();
    assert.equal(latest.canvas.objects.length,9);
    if(['organic','linear','hybrid','branching'].includes(name))await ctrl(name==='branching'?'see-castle':'see-hall').click();
    assert.equal(latest.project.world.entities.filter(e=>e.kind==='region').length,5);
    if(engine==='chromium'){
     const photo=await ctrl('map').evaluate(c=>{
      const copy=document.createElement('canvas');copy.width=1120;copy.height=Math.round(c.height*1120/c.width);
      copy.getContext('2d').drawImage(c,0,0,copy.width,copy.height);
      return copy.toDataURL('image/jpeg',.93).split(',')[1];
     });
     for(const chunk of photo.match(/.{1,2800}/g))console.log('BIRTH_'+name+' '+chunk);
    }
   }
   console.log('PATTERNS',engine,fingerprints.join(' '));
   for(const key of ['hall','castle','church','temple','manor','market','plaza','green','park'])await ctrl('see-'+key).click();
   await ctrl('pins').uncheck();await ctrl('pins').check();
   await ctrl('which').selectOption('castle');await ctrl('sample').click();await ctrl('choice').selectOption('0');await check();
   assert.equal(latest.project.world.entities.filter(e=>e.payload.assetDefinitionId).length,1);
   assert.equal(latest.canvas.objects.length,8);
   await ctrl('clear').click();
   await ctrl('place-park').uncheck();await ctrl('plan').click();await check();
   assert.equal(latest.canvas.objects.length,8);
   await ctrl('place-park').check();
   console.log('CUSTOM',engine,fingerprints.slice(7).join(' '));
   await ctrl('target').fill('1');await ctrl('go').click();
   assert.match(await ctrl('msg').textContent(),/one building/);
   assert.equal(await ctrl('save').getAttribute('href'),null);
   await ctrl('centers').selectOption('1');await ctrl('plan').click();
   assert.match(await ctrl('msg').textContent(),/fewer landmarks/);
   await ctrl('centers').selectOption('3');await ctrl('target').fill('192');await ctrl('seed').fill('4294967295');
   await ctrl('direction').selectOption('south');await ctrl('guide').uncheck();
   await ctrl('go').click();await check();
   await ctrl('target').fill('24');await ctrl('roll').click();await check();
   console.log('BIRTH_PASS',engine);
  }finally{await studio.close();}
  assert.deepEqual(errors,[]);
  console.log('Royal Sculptor trial passed',engine,'exchange, inherited height, undo/redo, copy, delete, rotate, scale, Q and vertex drag');
 }catch(error){
  console.error('Royal Elevation trial',engine,errors,await get('status').textContent().catch(()=>null));throw error;
 }finally{await page.close();}
}
