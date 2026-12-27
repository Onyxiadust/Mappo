// Exercise real, offline UI changes and compare visible RGBA pixels with a cold repaint.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const [file,engine]=process.argv.slice(2),pin=require('./reference.json').sha256;
const check=()=>assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),pin);
check();
assert(['chromium','firefox'].includes(engine));
(async()=>{
 const browser=await require('playwright')[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 const errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('crash',()=>errors.push('crash'));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.goto(pathToFileURL(file).href);
  const ready=()=>p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true');
  await p.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true'&&!document.querySelector('#nw-startup'));
  await p.evaluate(()=>{Mappo.world.generate({name:'UItest',preset:'small',seed:42,replace:true})});
  await p.mouse.click(315,285);
  const field=p.getByPlaceholder('Add a map label');
  await field.waitFor();await ready();
  console.log(engine,browser.version(),pin);
  const state=()=>p.evaluate(()=>{
   const d=JSON.parse(Mappo.world.exportArchive()),b=d.project.world.entities.filter(x=>x.kind==='building');
   return {b,history:Mappo.edit.history(),selected:document.getElementById('nw-entity').value,
    pending:!document.getElementById('nw-apply').disabled};
  });
  const edit=async(text,key='Tab')=>{await field.fill(text);await p.keyboard.press(key)};
  const signs=on=>p.evaluate(on=>{
   const c=document.getElementById('nw-building-labels');
   c.checked=on;c.dispatchEvent(new Event('change',{bubbles:true}));
  },on);
  const pixels=(cold=false)=>p.evaluate(async cold=>{
   const c=document.getElementById('nw-map'),mode=document.getElementById('nw-display-mode');
   if(cold){
    if(mode.value!=='artistic')throw Error('Expected artistic display');
    for(const value of ['physical','artistic']){
     mode.value=value;mode.dispatchEvent(new Event('change',{bubbles:true}));
    }
   }
   const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',rgba))).map(x=>x.toString(16).padStart(2,'0')).join('');
  },cold);
  const compare=async label=>{
   const warm=await pixels();
   assert.equal(warm,await pixels(true),label);
   console.log('PASS',label,warm);
   return warm;
  };
  const first=await state(),id=first.b[0].id;
  assert.equal(first.selected,id);assert.equal(first.b.length,8);
  await signs(true);
  const base=await pixels();
  await edit('  Café Central  ','Enter');
  const accepted=await state();
  assert.equal(accepted.selected,id);assert(!accepted.pending);
  assert.equal(accepted.history.undo,1);
  const expected=structuredClone(first.b);expected[0].payload.label='Café Central';
  assert.deepEqual(accepted.b,expected);
  // The first new-world repaint can change ground shading. For this
  // transition check that every original background pixel survives, then
  // compare the sign with a complete redraw of all signs on that background.
  const named=await pixels();assert.notEqual(named,base);
  await signs(false);assert.equal(await pixels(),base);
  await signs(true);assert.equal(await pixels(),named);
  console.log('PASS first label and exact original background');
  await edit('Discard me','Escape');await p.keyboard.press('Tab');
  await edit(' Café Central ');
  assert.deepEqual(await state(),accepted);
  await edit('');assert.deepEqual((await state()).b,first.b);
  assert.equal(await pixels(),base);console.log('PASS clear restores entire original frame');
  await p.evaluate(()=>{Mappo.edit.undo()});
  assert.deepEqual((await state()).b,expected);
  await p.evaluate(()=>{Mappo.edit.redo()});
  assert.deepEqual((await state()).b,first.b);
  console.log('PASS selection, Enter, Escape, unchanged, Undo and Redo');
  const replay=await pixels();
  await p.evaluate(id=>{
   const r=Mappo.edit.preview({operation:'building-label',targetId:id,label:'Proposal'});
   window.proposal=r.reviewId;
  },id);
  const preview=await state();assert(preview.pending);
  assert.deepEqual(preview.b,first.b);
  assert.notEqual(await pixels(),replay);
  await p.evaluate(()=>{Mappo.edit.cancel(window.proposal)});
  assert.equal(await pixels(),replay);
  const canceled=await state();
  for(const action of ['stale','invalid','consent']){
   assert(await p.evaluate(({action,id})=>{
    const e=Mappo.edit;
    try{
     if(action==='stale')e.apply(window.proposal,[id]);
     else{
      const r=e.preview({operation:'building-label',targetId:id,label:action==='invalid'?'x'.repeat(81):'Missing consent'});
      e.apply(r.reviewId,[]);
     }
    }catch{return true}
    return false;
   },{action,id}),action);
   const after=await state();assert.deepEqual(after.history,canceled.history);assert.deepEqual(after.b,canceled.b);
  }
  console.log('PASS explicit preview, cancel, stale review, invalid label and exact consent');
  await p.evaluate(bs=>{
   for(const [i,b] of bs.entries()){
    const e=Mappo.edit,r=e.preview({operation:'building-label',targetId:b.id,label:'Old Market Square '+i});
    e.apply(r.reviewId,[b.id]);
   }
  },first.b);
  await compare('eight labels');
  // Check the whole image against a complete sign pass on the same
  // artwork. Switching to physical mode recreates the ground texture.
  // Hold that variable fixed and test it separately on the next edit.
  await signs(false);const artwork=await pixels();await signs(true);
  const beforeNumber=await pixels();await edit('Old Market Square 10');
  const numbered=await pixels();assert.notEqual(numbered,beforeNumber);
  await signs(false);assert.equal(await pixels(),artwork);
  await signs(true);assert.equal(await pixels(),numbered);
  const beforeReview=await state();
  await p.evaluate(()=>{
   const e=Mappo.edit,r=e.preview({operation:'building-label',targetId:document.getElementById('nw-entity').value,label:'Other Market'});
   e.cancel(r.reviewId);
  });
  assert.deepEqual(await state(),beforeReview);
  console.log('PASS renumbered market, exact artwork and full sign replay');
  await compare('canceled proposal after renumber');
  await edit('Old Market Square 11');await compare('renumbered market after mode change');
  await edit('Merchant Row');await compare('same trade, different household detail');
  await edit('Orchard Farm');await compare('farm and nearby roads');
  await edit('Dairy Farm');await compare('farm subtype');
  await edit('M'.repeat(80));await compare('80 characters and neighbours');
  await signs(false);const off=await pixels();
  await edit('South Gate');assert.equal(await pixels(),off);
  await signs(true);assert.notEqual(await compare('reveal edited label'),off);
  for(const [width,height] of [[1280,800],[3440,1440]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   await edit('Market '+width);await compare('resized '+width);
  }
  const download=p.waitForEvent('download');await p.locator('#nw-save').click();
  const saved=fs.readFileSync(await (await download).path(),'utf8');
  const png=p.waitForEvent('download');
  await p.locator('#nw-png-open').click();
  await p.locator('#nw-png-save:enabled').click();
  const bytes=fs.readFileSync(await (await png).path());
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),1920);assert.equal(bytes.readUInt32BE(20),1080);
  await p.locator('#nw-png-close').click();
  console.log('PASS map download and 1920 x 1080 PNG');
  const final=await state();assert.equal(final.b.at(-1).payload.label,'Market 3440');
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},saved);
  assert.deepEqual((await state()).b,final.b);await ready();
  assert.deepEqual(errors,[]);check();console.log('PASS archive round trip, no browser errors');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
