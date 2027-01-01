'use strict';
const assert=require('node:assert/strict'),{launch}=require('./browser.cjs');
const [file,side,engine,map,dpr='1']=process.argv.slice(2);
(async()=>{
 const {p,id,button,slider,ui,state,settle,close,pin}=await launch(file,side,engine,map,null,+dpr);
 const outside=()=>p.mouse.move(4,4);
 const change=(name,value)=>ui(name).evaluate((el,v)=>{
  if(typeof v==='boolean')el.checked=v;else el.value=v;
  el.dispatchEvent(new Event('change',{bubbles:true}));
 },value);
 const hash=()=>ui('map').evaluate(async c=>{
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d))).map(v=>v.toString(16).padStart(2,'0')).join('');
 });
 const check=async(name,fresh=true)=>{
  await outside();await settle();const s=await state(),a=await hash();
  assert.equal(s.selected,id);
  let b=a;
  if(fresh){
   await change('display-mode','physical');await change('display-mode','artistic');await settle();
   b=await hash();assert.deepEqual((await state()).history,s.history);
  }
  console.log(JSON.stringify({engine,map,side,pin,name,a,b,s}));
  assert.equal(a,b,name);
 };
 try{
  await check('start');
  const initial=await state();
  await button('Hipped').click();await check('hipped');
  assert.equal((await state()).roof.profile,'hipped');
  await button('Flat').click();await check('flat');
  await slider.press('ArrowRight');assert.equal((await state()).focus,'nw-building-height-range');await check('key');
  await slider.press('ArrowRight');await slider.press('ArrowLeft');await check('reverse');
  await button('Slate').click();await check('material');
  await button('Plum').click();await check('color');
  await change('light-angle','78');await change('roof-shadows',false);
  await slider.press('ArrowLeft');await check('shadows-off');
  await change('roof-shadows',true);await button('Hipped').click();await check('shadows-on');
  await ui('undo').click();await check('undo');
  await ui('redo').click();await check('redo');
  const s=await state();assert.equal(s.physical,initial.physical);
  const box=await slider.boundingBox();
  await p.mouse.move(box.x+box.width*.45,box.y+box.height*.5);await p.mouse.down();
  await p.mouse.move(box.x+box.width*.8,box.y+box.height*.5,{steps:10});
  await p.keyboard.press('Escape');await p.mouse.up();await settle();
  const cancel=await state();assert.deepEqual(cancel.history,s.history);assert.equal(cancel.slider,s.slider);
  await check('escape');
  await button('Hipped').hover();await outside();await settle();
  const more=p.locator('.ri-quick > .q-foot > button').first();
  if(!await ui('physical-height-range').isVisible())await more.click({timeout:3000});
  const physical=ui('physical-height-range');
  await physical.press('ArrowRight');await settle();
  assert.equal((await state()).physical,initial.physical+.5);
  await check('physical');await ui('undo').click();await check('physical undo');
  assert.equal((await state()).physical,initial.physical);
  await p.setViewportSize({width:1322,height:854});await settle();
  await slider.press('ArrowRight');await check('resize');
  await p.mouse.move(150,450);const z=parseFloat(await ui('zoom').textContent());
  await p.mouse.wheel(0,-89);await p.waitForFunction(v=>parseFloat(document.querySelector('#nw-zoom').textContent)>v,z);
  await p.waitForTimeout(700);await outside();await settle();
  // Wheel navigation may collapse the selection card. An arrow on the
  // map would open a displacement review, not edit the visual height.
  if(!await slider.isVisible())await ui('show-selection').evaluate(el=>el.click());
  await slider.waitFor({timeout:3000});await slider.focus();
  const old=await state();assert.equal(old.focus,'nw-building-height-range');
  await p.keyboard.press('ArrowLeft');await check('zoom');
  const changed=await state();assert.equal(changed.revision,old.revision+1);
  assert.equal(changed.roof.visualHeightMetres,old.slider-.5);
  assert(await ui('apply').isDisabled());
  // Changing weathering also creates a non-roof scope. Its review
  // must remain on screen with no history write until approved.
  if(map==='Fernford'){
   const prior=await state();
   const result=await p.evaluate(id=>{
    const a=JSON.parse(Mappo.world.exportArchive()),e=Mappo.edit;
    const weather=a.canvas.objects.find(r=>r.settings.roadFinish).settings.roadFinish;
    weather.weathering=weather.weathering===42?43:42;
    a.canvas.objects.find(r=>r.targetId===id).settings.roof.color='#99aa44ff';
    return e.previewCanvasAppearance({expectedRevision:+document.querySelector('#nw-revision').textContent,text:JSON.stringify(a.canvas)});
   },id);
   assert(result.appearance.changedScopes.length>=2);assert(await ui('apply').isEnabled());
   assert.deepEqual((await state()).history,prior.history);
   await p.evaluate(r=>Mappo.edit.apply(r.reviewId,[]),result);await check('weathering');
  }
  const base=await state(),before=await hash();
  const r=await p.evaluate(id=>{
   const a=JSON.parse(Mappo.world.exportArchive());
   a.canvas.objects.find(r=>r.targetId===id).settings.roof.color='#ff00ddff';
   return Mappo.edit.previewCanvasAppearance({expectedRevision:+document.querySelector('#nw-revision').textContent,text:JSON.stringify(a.canvas)});
  },id);
  assert.deepEqual(r.appearance.changedScopes,['object:'+id]);
  assert(await ui('apply').isEnabled());assert.notEqual(await hash(),before);
  assert.deepEqual((await state()).history,base.history);
  await p.evaluate(q=>Mappo.edit.cancel(q.reviewId),r);await settle();
  assert(await ui('apply').isDisabled());assert.equal(await hash(),before);await check('explicit cancel');
  assert.deepEqual((await state()).roof,base.roof);
  const fs=require('node:fs');
  const saved=p.waitForEvent('download');await ui('save').click();
  const text=fs.readFileSync(await (await saved).path(),'utf8'),doc=JSON.parse(text);
  const png=p.waitForEvent('download');await ui('png-open').click();await ui('png-save').click();
  const bytes=fs.readFileSync(await (await png).path());
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1920,1080]);await ui('png-close').click();
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},text);
  await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true');
  const reopened=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
  assert.deepEqual(reopened.canvas,doc.canvas);assert.deepEqual(reopened.project,doc.project);
  assert.deepEqual(reopened.canvas.objects.find(x=>x.targetId===id).settings.roof,base.roof);
  console.log('PASS',engine,map,dpr);
 }finally{await close()}
})();
