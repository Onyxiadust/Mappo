// node --expose-internals tests/batch14/browser.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {pathToFileURL}=require('node:url');
const [file,pin,engine]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
assert(['firefox','chromium'].includes(engine));
(async()=>{
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config),errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',m=>{if(m.text().startsWith('PASS '))console.log(m.text())});
  await p.goto(pathToFileURL(input.path).href);
  await p.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  console.log(engine,browser.version(),pin);
  p.setDefaultTimeout(18000);
  const ui=id=>p.locator('#nw-'+id),click=id=>ui(id).click(),press=k=>p.keyboard.press(k);
  const gen=()=>p.evaluate(()=>{Mappo.world.generate({preset:'small',name:'UItest',seed:42,replace:true})});
  const peek=()=>p.evaluate(()=>{
   const d=JSON.parse(Mappo.world.exportArchive()),bs=d.project.world.entities.filter(e=>e.kind==='building'),b=bs[0];
   const f=id=>document.getElementById('nw-'+id);
   return {buildings:bs.map(b=>b.id),label:b.payload.label,position:b.geometry.transform,
    roof:d.canvas?.objects?.find(r=>r.targetId===b.id)?.settings.roof,
    decor:d.canvas?.decorations?.length??0,undo:Mappo.edit.history().undo,focus:document.activeElement.id,
    selected:f('entity').value,canApply:!f('apply').disabled,dx:f('dx').value,
    mini:f('view-minimap').getAttribute('aria-expanded'),back:f('view-back').disabled};
  });
  const selectBuilding=async()=>{await p.mouse.click(315,285);await ui('building-height-range').waitFor()};
  const layer=async name=>{await click('view-layers');await click('layer-'+name);await click('layers-close')};
  const key=async value=>{
   await click('settings');const details=ui('preferences');
   if(!await details.evaluate(n=>n.open))await details.locator('summary').click();
   if(value){await ui('pref-apply').fill(value);await click('pref-save');}
   else await click('pref-reset');
   await click('settings');
  };
  await gen();await selectBuilding();
  const original=await peek(),name=p.getByPlaceholder('Add a map label');
  const hip=p.getByRole('button',{name:'Hipped',exact:true});
  await name.fill('The Inn');await hip.click();
  assert.equal((await peek()).label,'The Inn');assert.equal((await peek()).roof.profile,'hipped');
  await name.fill('The Tower');await press('Tab');
  const flat=p.getByRole('button',{name:'Flat',exact:true});
  await flat.focus();await press('Enter');
  assert.equal((await peek()).label,'The Tower');assert.equal((await peek()).roof.profile,'flat');
  console.log('PASS UI-07 pointer and keyboard roof changes after a label');
  await ui('building-height-range').focus();
  for(const height of [3.5,4,4.5]){
   await press('ArrowRight');const s=await peek();
   assert.equal(s.focus,'nw-building-height-range');assert.equal(s.roof.visualHeightMetres,height);
   assert(!s.canApply);assert.deepEqual(s.position,original.position);
  }
  await gen();await selectBuilding();
  for(const k of ['d','ArrowRight']){
   await press(k);await p.waitForSelector('#nw-apply:enabled',{state:'attached'});const s=await peek();
   assert.equal(s.dx,'1');assert(s.canApply&&s.back);await click('cancel');await ui('map').focus();
  }
  await key('m');await gen();await selectBuilding();await press('ArrowRight');
  await p.waitForSelector('#nw-apply:enabled',{state:'attached'});const before=await peek();assert(before.canApply);await press('m');
  const after=await peek();assert(!after.canApply);assert.equal(after.mini,before.mini);
  assert.equal(after.position.x,before.position.x+1);assert.equal(after.undo,1);
  await key('k');await gen();await click('add');await click('add-road');
  const hints=async()=>[await ui('status').textContent(),await ui('live-feedback').textContent(),await ui('preview-label').textContent()];
  assert.match(await ui('status').textContent(),/K reviews/);
  await p.mouse.click(212,163);await p.mouse.click(482,158);
  for(const hint of await hints())assert.match(hint,/K reviews/);
  await press('e');assert(!(await peek()).canApply);
  await press('k');assert((await peek()).canApply);
  assert.match(await ui('preview-label').textContent(),/K applies/);
  assert.match(await ui('apply').textContent(),/Apply \(K\)/);
  await press('k');assert.equal((await peek()).undo,1);
  await key(null);await gen();await click('add');await click('add-road');
  assert.match(await ui('status').textContent(),/E reviews/);await press('Escape');
  console.log('PASS UI-10 road prompts, Review, Apply and defaults');
  await gen();await layer('lock-decor');await click('add');await click('add-decorations');
  await ui('decor-search').fill('oak');await click('decor-oak');await press('Escape');
  await click('add');await click('add-forest');
  assert.match(await ui('status').textContent(),/Unlock Decor/);assert(await ui('scatter-panel').isHidden());
  assert.equal(await ui('inspector-toggle').count(),0);
  // Exercise the retained paint handlers separately from polygon creation.
  await ui('scatter-toggle').evaluate(button=>button.click());await click('scatter-new');
  assert.match(await ui('scatter-message').textContent(),/Unlock Decor/);
  await click('scatter-close');
  assert.equal((await peek()).undo,0);assert.equal((await peek()).decor,0);
  await layer('lock-decor');
  const forest=async()=>{await ui('scatter-toggle').evaluate(button=>button.click());await click('scatter-new')};
  await forest();await click('scatter-close');await press('Escape');
  assert(await ui('scatter-resume').isVisible());await click('add');
  assert(await ui('scatter-panel').isVisible());assert(await ui('scatter-review').isEnabled());
  // Refuse the draft without losing the user's entered values.
  await ui('scatter-min-scale-0').fill('9');await click('scatter-review');
  assert(await ui('scatter-apply').isDisabled());
  await click('scatter-close');await click('scatter-resume');
  assert.equal(await ui('scatter-min-scale-0').inputValue(),'9');
  await click('scatter-close');await click('scatter-discard');assert.equal((await peek()).undo,0);
  await forest();await ui('scatter-radius').fill('30');await click('scatter-paint');
  await p.mouse.click(332,208);await click('scatter-close');await click('scatter-resume');
  await click('scatter-review');assert.match(await ui('scatter-message').textContent(),/16 planted/);
  console.log('PASS UI-14 unpainted and painted drafts, Add, Escape, discard and resume');
  await click('file');await click('file-png-open');await p.waitForSelector('#nw-png-save:enabled',{timeout:30000});
  await press('d');assert(await ui('scatter-apply').isEnabled());
  await press('Escape');await ui('png-dialog').waitFor({state:'hidden',timeout:4000});
  assert(await ui('scatter-apply').isEnabled());assert.equal((await peek()).undo,0);
  assert.equal((await peek()).focus,'nw-file');
  await click('scatter-apply');assert.equal((await peek()).decor,16);assert.equal((await peek()).undo,1);
  await click('scatter-close');await click('undo');assert.equal((await peek()).decor,0);
  console.log('PASS UI-06 UI-15 locked Decor, Export Escape, 16 plants and Undo');
  for(const mode of ['lock-building','eye-building','isolate-road','normal']){
   await gen();if(mode!=='normal')await layer(mode);
   const initial=await peek();assert.equal(initial.buildings.length,8);
   await click('add');await click('add-building');
   if(mode!=='normal'){
    assert(await ui('insert-panel').isHidden());
    assert.match(await ui('status').textContent(),/Unlock Buildings|Show Buildings|Leave layer isolation/);
   }
   await p.mouse.move(722,155);await p.mouse.click(722,155);
   const placed=await peek();
   if(mode==='normal'){
    assert.equal(placed.buildings.length,9);assert.equal(placed.undo,1);
    assert(placed.buildings.includes(placed.selected)&&!initial.buildings.includes(placed.selected));
   }else{assert.deepEqual(placed.buildings,initial.buildings);assert.equal(placed.undo,0)}
   await press('Escape');
  }
  // Bypass Add and request a direct creation. The shared Apply path must
  // enforce permissions even for an already prepared review.
  await gen();await layer('lock-building');
  const refusal=await p.evaluate(()=>{
   const e=Mappo.edit;
   const r=e.preview({operation:'building-create',minX:40,minY:50,maxX:50,maxY:60,height:3});
   try{e.apply(r.reviewId,r.effects.map(f=>f.id));return ''}catch(err){return err.message}
  });
  assert.match(refusal,/Unlock Buildings/);assert.equal((await peek()).buildings.length,8);
  assert.equal((await peek()).undo,0);
  console.log('PASS UI-20 locked, hidden and isolated Buildings, ninth building selected');
  await p.setViewportSize({width:3440,height:1440});
  await gen();await ui('map').focus();const idle=await peek();await press('m');
  assert.notEqual((await peek()).mini,idle.mini);await press('m');
  await press('d');await p.waitForFunction(()=>!document.querySelector('#nw-view-back').disabled);
  assert.equal((await peek()).undo,0);
  await p.mouse.move(1480,540);await p.mouse.wheel(0,-45);await p.mouse.wheel(0,45);
  assert(!(await peek()).canApply);
  console.log('PASS UI-09 D, Right, M remap and camera-only navigation');
 await p.setViewportSize({width:1100,height:740});
 await p.evaluate(()=>{
  const {world:w,edit:e}=Mappo;
  w.generate({preset:'small',name:'Hill',seed:17,mode:'roads-only',replace:true});
  const r=e.preview({operation:'terrain-create',name:'Hill',parentId:null,deltaMm:6000,
   polygons:[{outer:[{x:20,y:30},{x:80,y:30},{x:80,y:90},{x:20,y:90}],holes:[]}]},e.vertexReference());
  e.apply(r.reviewId,r.effects.map(x=>x.id));
 });
 await p.locator('#nw-fit').click();await p.waitForTimeout(380);await p.mouse.click(542,220);
 await p.getByRole('slider',{name:'Slope',exact:true}).focus({timeout:5000});
 for(const expected of [99,98,97]){
  await press('ArrowLeft');
  const row=await p.evaluate(()=>Mappo.world.getEntities('terrainBand').at(-1));
  assert.equal(row.payload.slopePercent,expected);assert.equal(row.geometry.polygons[0].outer[0].x,20);
  assert(await p.getByRole('slider',{name:'Slope',exact:true}).evaluate(s=>s===document.activeElement));
  assert(await ui('apply').isDisabled());
 }
 console.log('PASS UI-08 roof height and slope maintain focus and position');
 assert.equal(opened(file).sha256,pin);assert.deepEqual(errors,[]);
 console.log('PASS Batch 14',engine);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
