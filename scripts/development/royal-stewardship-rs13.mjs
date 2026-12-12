// Opt-in, offline event traces. The actual standalone has no test hooks.
// Use deterministic identifiers in disposable browser contexts only.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chromium,firefox} from 'playwright';

// Pass HTML and a new output filename, then optionally a prior trace.
// To time two builds pass entry HTML, output filename, --pair, candidate HTML.
const [html,out,prior,candidate]=process.argv.slice(2);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const trace={sha256:hash(readFileSync(html)),browsers:{}};
async function run(engine){
 const browser=await engine.launch();
 try{
  const page=await browser.newPage({viewport:{width:1600,height:950},offline:true,acceptDownloads:true});
  page.setDefaultTimeout(12000);
  const faults=[],events=[],timings=[];
  page.on('pageerror',e=>faults.push(e.message));
  await page.addInitScript(()=>{
   let sequence=10000;
   Object.defineProperty(crypto,'getRandomValues',{value(bytes){
    const n=++sequence;
    bytes.fill(0);for(let i=0;i<4;i++)bytes[bytes.length-1-i]=(n>>>(8*i))&255;
    return bytes;
   }});
  });
  await page.goto(pathToFileURL(resolve(html)).href);
  const el=id=>page.locator('#nw-'+id),click=id=>el(id).click(),key=k=>page.keyboard.press(k);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  await page.evaluate(()=>{
   window.changes=[];
   Mappo.events.on('worldChanged',e=>changes.push(e.reason));
  });
  async function snapshot(step,undo,commits){
   const row=await page.evaluate(step=>{
    const {world,edit}=Mappo,{savedAt,createdAt,workspace,...doc}=JSON.parse(world.exportArchive());
    const el=id=>document.getElementById('nw-'+id),h=edit.history();
    return {step,document:doc.documentId,world:doc.project.world.id,revision:world.getSnapshot().revision,
     undo:h.undo,redo:h.redo,events:[...changes],commits:changes.filter(r=>r==='apply').length,
     apply:!el('apply').disabled,panel:!el('scatter-panel').hidden,draft:el('scatter-name')?.value??null,
     masks:el('scatter-counts')?.textContent,stale:!el('scatter-panel').hidden&&!el('scatter-revalidate').hidden,
     sources:doc.scatter?.sources.length??0,dialog:el('replace').open,doc};
   },step);
   const {doc,...state}=row;
   assert.equal(state.undo,undo,step);assert.equal(state.commits,commits,step);
   events.push({...state,accepted:hash(JSON.stringify(doc))});
   return state;
  }
  const first=await snapshot('fresh',0,0);
  await el('map').hover();await page.mouse.wheel(0,-60);
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  await snapshot('camera',0,0);
  await click('selection-picker summary');
  await el('entity').selectOption({label:'building · 49'},{force:true});
  for(let n=0;n<6;n++){await click('scatter-toggle');await click('scatter-close');}
  await el('map').focus();
  const held=async k=>{await page.keyboard.down(k);await page.keyboard.down(k);await page.keyboard.up(k);};
  await held('ArrowRight');assert((await snapshot('held arrow',0,0)).apply);
  await held('e');await snapshot('held apply',1,1);
  const targetId=await el('entity').inputValue();
  assert.equal(await page.evaluate(id=>Mappo.world.getSnapshot().project.world.entities.find(e=>e.id===id).geometry.transform.x,targetId),11);
  await el('generate').focus();await key('Enter');assert((await snapshot('protected',1,1)).dialog);
  await key('Escape');await el('replace').waitFor({state:'hidden'});
  const focus=await page.evaluate(()=>document.activeElement.id);
  assert.equal(focus,'nw-generate');
  await snapshot('escape',1,1);
  await el('map').focus();await key('Control+z');await snapshot('keyboard undo',0,1);
  await key('Control+Shift+z');await snapshot('keyboard redo',1,1);
  await click('scatter-toggle');await click('scatter-new');
  await el('scatter-name').fill('');await el('scatter-name').pressSequentially('ewasdv');
  await el('scatter-name').press('ArrowLeft');assert.equal(await el('scatter-name').inputValue(),'ewasdv');
  await click('scatter-paint');
  const box=await el('map').boundingBox(),x=box.x+box.width*.35,y=box.y+box.height*.44;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y+25,{steps:4});await page.mouse.up();
  await click('scatter-stop');await click('scatter-close');
  const hidden=await snapshot('drawing hidden',1,1);
  assert.equal(hidden.draft,'ewasdv');assert.match(hidden.masks,/^1 paint/);
  const api=await page.evaluate(targetId=>{
   const {edit,world}=Mappo,request={operation:'access-disconnect',targetId};
   const errors=[],reject=fn=>{try{fn();}catch(e){errors.push(e.diagnostic?.code??e.code);}};
   const first=edit.preview(request),ids=first.effects.map(e=>e.id);
   reject(()=>edit.apply(first.reviewId,[]));
   const afterRefusal=edit.history().undo;
   edit.cancel(first.reviewId);
   const next=edit.preview(request);
   reject(()=>edit.apply(first.reviewId,ids));
   const consent=next.effects.map(e=>e.id);
   const applied=edit.apply(next.reviewId,consent);
   reject(()=>edit.apply(next.reviewId,consent));
   return {receipts:[first.reviewId,next.reviewId],previews:2,errors,afterRefusal,ids,consent,
    base:first.baseRevision,revision:world.getSnapshot().revision,reason:applied.reason};
  },targetId);
  assert.equal(api.afterRefusal,1);assert.notEqual(...api.receipts);
  assert.deepEqual(api.errors,['CONSENT_REQUIRED','STALE_REVIEW','STALE_REVIEW']);
  assert.deepEqual(api.ids,api.consent);
  await snapshot('API edit while hidden',2,2);
  await click('scatter-toggle');await click('scatter-review');
  const stale=await snapshot('stale review',2,2);assert(stale.stale&&!stale.apply);
  await click('scatter-revalidate');assert((await snapshot('revalidated',2,2)).apply);
  await key('Escape');assert(!(await snapshot('cancelled',2,2)).apply);
  await click('scatter-review');assert((await snapshot('second review',2,2)).apply);
  await click('scatter-apply');const accepted=await snapshot('drawing applied',3,3);
  assert.equal(accepted.sources,1);
  await click('scatter-close');await el('map').focus();
  await key('Control+z');assert.equal((await snapshot('undo drawing',2,3)).sources,0);
  await key('Control+Shift+z');assert.equal((await snapshot('redo drawing',3,3)).sources,1);
  await click('generate');const download=page.waitForEvent('download');await click('replace-save');
  const saved=JSON.parse(readFileSync(await(await download).path()));
  assert.equal(saved.scatter.sources[0].operations.length,1);await snapshot('copy keeps city',3,3);
  await click('generate');await click('replace-discard');
  const replaced=await snapshot('discard and continue',0,3);
  assert.notEqual(replaced.document,first.document);assert.equal(replaced.sources,0);
  // Within-page timing diagnostics, excluding automation transport.
  for(let i=0;i<13;i++)timings.push(await page.evaluate(()=>{
   const click=id=>document.getElementById('nw-'+id).click(),t=performance.now();
   click('scatter-toggle');click('scatter-close');
   const mid=performance.now();click('generate');click('replace-cancel');
   return [mid-t,performance.now()-mid];
  }));
  await snapshot('repeat dismissal',0,3);assert.deepEqual(faults,[]);
  // Release capture before the second pointerup, then try a new stroke.
  await click('scatter-toggle');await click('scatter-new');await click('scatter-paint');
  await page.evaluate(()=>{
   window.lost=0;
   window.addEventListener('pointerdown',e=>{window.pointer=e.pointerId;},true);
   window.addEventListener('lostpointercapture',()=>lost++,true);
  });
  const masks=async()=>parseInt(await el('scatter-counts').textContent(),10);
  const brush=async(offset,interrupt)=>{
   await page.mouse.move(x+offset,y);await page.mouse.down();await page.mouse.move(x+offset+30,y+10);
   if(interrupt)await el('map').evaluate(map=>{
    if(!map.hasPointerCapture(pointer))throw Error('Brush never captured the pointer');
    map.releasePointerCapture(pointer);
   });
   await page.mouse.move(x+offset+35,y+12);await page.mouse.up();
  };
  await brush(0,false);assert.equal(await masks(),1);
  const before=await page.evaluate(()=>lost);
  await brush(60,true);assert.equal(await page.evaluate(()=>lost),before+1);
  const interrupted=await masks();
  await click('scatter-paint');await brush(120,false);
  const capture={interrupted,resumed:await masks(),undo:await page.evaluate(()=>Mappo.edit.history().undo)};
  console.log(engine.name(),capture);
  // Retain the original reproduction only for the exact pre-fix build.
  const original=trace.sha256==='4747dbef94b5276f748f6ad6930071d84cd10ce9aec612a013782f78a9bd0536';
  assert.deepEqual(capture,original?{interrupted:2,resumed:3,undo:0}:{interrupted:1,resumed:2,undo:0});
  assert.deepEqual(faults,[]);
  return {version:browser.version(),events,api,focus,timings,capture};
 }finally{await browser.close();}
}
// Same browser process, one foreground page at a time. Alternate which
// build goes first and retain warmup rows. Time synchronous commands only.
async function pair(engine){
 const browser=await engine.launch(),runs=[];
 try{
  for(const build of ['entry','candidate','candidate','entry','candidate','entry','entry','candidate']){
   const page=await browser.newPage({viewport:{width:1600,height:950},offline:true});
   await page.goto(pathToFileURL(resolve(build==='entry'?html:candidate)).href);
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
   const samples=await page.evaluate(()=>{
    const el=id=>document.getElementById('nw-'+id),click=id=>el(id).click();
    click('generate');
    const first=Mappo.world.getSnapshot().revision;
    const rows=[];
    for(let n=0;n<18;n++){
     const start=performance.now();click('scatter-toggle');click('scatter-close');
     const mid=performance.now();click('generate');
     if(!el('replace').open)throw Error('Missing protection');
     click('replace-cancel');rows.push([mid-start,performance.now()-mid]);
     if(!el('scatter-panel').hidden||el('replace').open)throw Error('Panel still open');
    }
    if(Mappo.world.getSnapshot().revision!==first)throw Error('Unexpected commit');
    return rows;
   });
   runs.push({build,warm:samples.slice(0,3),samples:samples.slice(3)});
   await page.close();
  }
  return {version:browser.version(),runs};
 }finally{await browser.close();}
}
if(prior==='--pair')trace.candidate=hash(readFileSync(candidate));
for(const engine of [chromium,firefox]){
 if(prior==='--pair'){
  trace.browsers[engine.name()]=await pair(engine);
  continue;
 }
 const r=await run(engine);trace.browsers[engine.name()]=r;
 console.log(engine.name(),r.version,r.events.length,r.api.errors,r.focus);
 if(prior){
  const entry=JSON.parse(readFileSync(prior)).browsers[engine.name()];
  for(const field of ['version','events','api','focus'])assert.deepEqual(JSON.parse(JSON.stringify(r[field])),entry[field],engine.name()+' '+field);
 }
}
writeFileSync(out,JSON.stringify(trace,null,2)+'\n',{flag:'wx'});
