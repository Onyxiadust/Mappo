// node --expose-internals tests/batch15/browser.cjs HTML SHA256 firefox|chromium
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
  const p=await browser.newPage({offline:true,viewport:{width:1280,height:800}});
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',m=>{if(m.text().startsWith('PASS '))console.log(m.text())});
  await p.goto(pathToFileURL(input.path).href);
  await p.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  console.log(engine,browser.version(),pin);
  p.setDefaultTimeout(18000);
  const ui=id=>p.locator('#nw-'+id),click=id=>ui(id).click(),press=k=>p.keyboard.press(k);
  const archive=()=>p.evaluate(()=>{const doc=JSON.parse(Mappo.world.exportArchive());delete doc.savedAt;return JSON.stringify(doc)});
  const buildings=async()=>JSON.parse(await archive()).project.world.entities.filter(b=>b.kind==='building');
  const start=async functional=>{
   await click('add');await click(functional?'add-building-functional':'add-building');
   await ui('keep-placing').check();
  };
  const angle=p.getByLabel('Orientation (°) value',{exact:true});
  const degrees=async n=>{
   await p.waitForFunction(n=>+document.querySelector("#nw-place-angle + input").value===n,n);
   for(const field of [angle,ui('insert-angle'),ui('place-angle')])assert.equal(+await field.inputValue(),n);
  };
  const initial=await archive(),count=(await buildings()).length;
  for(const functional of [false,true]){
   await start(functional);
   await angle.fill('-90');await ui('place-angle').press('ArrowRight');await degrees(-89);
   await angle.fill('-90.25');await ui('place-angle').press('ArrowRight');await degrees(-89.25);
   await angle.fill('360.0002');await ui('place-profile').focus();await degrees(360);
   await p.mouse.move(780,320);
   const rounded=await ui('live-feedback').textContent();
   await angle.fill('360');await ui('place-profile').focus();await p.mouse.move(780,320);
   assert.equal(await ui('live-feedback').textContent(),rounded);
   assert.doesNotMatch(rounded,/invalid/i);
   if(!functional){await press('Escape');continue}
   await angle.fill('1');await ui('place-profile').selectOption('flat');
  }
  console.log('PASS GEN-24 GEN-25 both building tools, signed and fractional steps and rounded field');
  await p.mouse.click(550,460);assert.equal(await archive(),initial);assert(await ui('insert-panel').isVisible());
  const review=async()=>{
   await p.mouse.click(780,320);
   assert(await ui('apply').isEnabled());
   const rows=(await ui('effects').textContent()).trim().split('\n');
   assert.equal(rows.length,7,rows.join(' '));assert(rows.some(v=>v.includes('road')));
   assert.equal(await archive(),initial);
  };
  await review();await press('Escape');assert.equal(await archive(),initial);
  assert(await ui('insert-panel').isHidden());assert(await ui('apply').isDisabled());
  await start(true);await angle.fill('1');await ui('place-profile').selectOption('flat');
  await review();await press('e');
  const bs=await buildings(),last=bs.at(-1);assert.equal(bs.length,count+1);
  assert.equal(last.payload.functionalClass,'access-required');assert.equal(last.geometry.transform.rotation,Math.PI/180);
  assert.equal(JSON.parse(await archive()).canvas.objects.find(o=>o.targetId===last.id).settings.roof.profile,'flat');
  assert(await ui('insert-panel').isVisible());assert(await ui('keep-placing').isChecked());await degrees(1);
  assert.equal(await ui('place-profile').inputValue(),'flat');assert.equal(await p.evaluate(()=>Mappo.edit.history().undo),1);
  await press('Escape');assert(await ui('insert-panel').isHidden());
  console.log('PASS GEN-27 blocked site, cancellation, seven effects, one undo, retained tool and options');
  const flat=()=>{const w=Mappo.world;
   const text=JSON.stringify({format:'mappo-mountain-preset',formatVersion:15,name:'Empty',seed:42,form:'flat',width:1200,height:960,intensity:'medium',roughness:55,locked:false});
   w.applyGeneration({previewId:w.previewLandscape({text}).previewId,replace:true});
  };
  await p.evaluate(flat);
  await start(false);
  await angle.fill('360.0002');await ui('place-profile').focus();
  await p.mouse.click(410,590);assert.equal((await buildings()).at(-1).geometry.transform.rotation,0);
  assert(await ui('insert-panel').isVisible());
  await angle.fill('-90');await ui('place-angle').press('ArrowRight');
  await p.mouse.click(930,210);assert.equal((await buildings()).length,2,await ui('status').textContent());
  assert.equal((await buildings()).at(-1).geometry.transform.rotation,-89*(Math.PI/180));
  await press('Escape');
  console.log('PASS GEN-24 GEN-25 immediate repeated placement and archived angles');
  await p.setViewportSize({width:1100,height:740});
  const scene=async type=>{
   await p.evaluate(type=>{
    const {world:w,edit:e}=Mappo;
    w.generate({preset:'small',name:'Audition',seed:17,replace:true,mode:'roads-only'});
    const put=q=>{const r=e.preview(q,e.vertexReference());e.apply(r.reviewId,r.effects.map(effect=>effect.id))};
    if(type==='hill')return put({operation:'terrain-create',name:'Hill',parentId:null,deltaMm:6250,
     polygons:[{outer:[{x:20,y:30},{x:80,y:30},{x:80,y:90},{x:20,y:90}],holes:[]}]});
    const automatic=edit=>put({operation:'automatic-crossing',edit});
    if(type==='bridge')automatic({operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Pond',minX:35,minY:30,maxX:65,maxY:90});
    automatic({operation:'road-draw',nodes:[{x:0,y:60},{x:100,y:60}],width:4});
   },type);
   await click('fit');await p.waitForTimeout(400);
   if(type==='hill')await p.mouse.click(542,220);
   else if(type==='road')await ui('entity').evaluate(select=>{
    select.value=Mappo.world.getEntities('road').at(-1).id;select.dispatchEvent(new Event('change'));
   });
   else await p.mouse.click(403,230);
  };
  await scene('bridge');
  assert.equal(await ui('selected-kind').textContent(),'road');
  assert(await ui('rotate').isDisabled());assert(await ui('preview').isEnabled());
  const before=await archive();
  await p.mouse.move(801,182);await p.mouse.down();await p.mouse.move(748,308,{steps:7});await p.mouse.up();
  assert.notEqual(await p.evaluate(()=>Mappo.edit.lastAttempt()?.diagnostic?.code),'UNSUPPORTED_CAPABILITY');
  assert.equal(await archive(),before);
  await scene('bridge');
  const width=async(current,pending=false)=>{
   const entities=JSON.parse(await archive()).project.world.entities;
   const deck=entities.find(e=>e.kind==='bridgeSpan');
   assert.equal(entities.find(e=>e.id===deck.geometry.intervals[0].carrierId).payload.width,current);
   assert.equal(deck.payload.deckWidth,current);
   for(const field of [ui('width-metres'),p.getByLabel('Road width in metres',{exact:true})]){
    assert.equal(+await field.inputValue(),pending?4.5:current);assert.equal(await field.isDisabled(),pending);
   }
   assert.equal(await ui('apply').isEnabled(),pending);
   const prompt=await p.locator('.ri-width [role=status]').textContent();
   assert.equal(prompt.includes('Check the affected'),pending);
   if(pending)assert.match(prompt,/4\.5 m/);
  };
  const widen=()=>p.getByRole('button',{name:'Widen by half a metre'}).click();
  await width(4);await widen();await width(4,true);await press('Escape');await width(4);
  await widen();await width(4,true);await press('e');await width(4.5);
  console.log('PASS GEO-13 pending width, Cancel, Apply and archived road and deck');
  await scene('road');
  assert.equal(await ui('selected-kind').textContent(),'road');assert(await ui('rotate').isEnabled());
  console.log('PASS GEO-12 disabled bridged rotation, inert drag, movement and ordinary rotation enabled');
  const height=async metres=>{
   const entities=JSON.parse(await archive()).project.world.entities;
   assert.equal(entities.filter(e=>e.kind==='terrainBand').at(-1).payload.deltaMm,Math.round(metres*1000));
   for(const label of ['Elevation','Elevation in metres'])assert.equal(+await p.getByLabel(label,{exact:true}).inputValue(),metres);
  };
  await scene('hill');await height(6.25);
  const slider=p.getByRole('slider',{name:'Elevation in metres'});
  await slider.press('ArrowRight');await height(7.25);
  await slider.press('ArrowLeft');await height(6.25);
  await p.getByRole('button',{name:'Increase Elevation'}).click();await height(7.25);
  const elevation=p.getByLabel('Elevation',{exact:true});
  await elevation.fill('6.257');await elevation.press('Enter');await height(6.257);
  await slider.press('ArrowRight');await height(7.257);
  console.log('PASS GEO-15 fractional elevation, consecutive keys, Plus, field and saved millimetres');
  await p.close();
  for(const [width,height] of [[390,740],[320,568],[1280,800]]){
   const narrow=width<760;
   const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width,height}});
   page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
   // Observe the actual footprint submitted to the placement worker.
   await page.addInitScript(()=>{
    const send=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(data,...rest){
     if(data?.request?.operation==='building-create')window.proposal=structuredClone(data.request);
     return send.call(this,data,...rest);
    };
   });
   await page.goto(pathToFileURL(input.path).href);
   await page.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
   await page.evaluate(flat);await page.waitForTimeout(550);
   const tap=id=>page.locator('#nw-'+id).tap();
   await tap('add');await tap('add-building');
   await page.waitForFunction(()=>window.proposal);
   const toggle=page.locator('.bp-toggle'),place=page.locator('#nw-insert-review');
   assert.equal(await toggle.isVisible(),narrow);
   if(narrow){
    await toggle.tap();assert(await place.isHidden());
    assert(await page.locator('#nw-place-width').isVisible());
    await toggle.tap();
   }
   assert(await place.isVisible());
   const {proposal,visible}=await page.evaluate(()=>{
    const rect=document.getElementById('nw-map').getBoundingClientRect();
    const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2,d=parseFloat(document.getElementById('nw-zoom').textContent)*5;
    const panel=document.getElementById('nw-insert-panel').getBoundingClientRect();
    return {proposal:window.proposal,visible:cx>d&&cy>d&&cx+d<innerWidth&&cy+d<innerHeight&&
     (cx-d>panel.right||cx+d<panel.left||cy-d>panel.bottom||cy+d<panel.top)};
   });
   assert(visible,width+'px panel must clear the entire footprint');
   await place.tap();
   const rows=await page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project.world.entities.filter(e=>e.kind==='building'));
   assert.equal(rows.length,1);
   const {transform:t,polygons:[{outer}]}=rows[0].geometry;
   assert.deepEqual([t.x,t.y,outer[2].x,outer[2].y],[proposal.minX,proposal.minY,proposal.maxX-proposal.minX,proposal.maxY-proposal.minY]);
   console.log('PASS GEN-28',width,height,'touch preview equals saved bounds',t.x,t.y);
   await page.close();
  }
 assert.equal(opened(file).sha256,pin);assert.deepEqual(errors,[]);
 console.log('PASS Batch 15',engine);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
