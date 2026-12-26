// node --expose-internals tests/rdg10/brush-browser.cjs HTML SHA256 firefox|chromium
// Exact RDG-09 coordinates via the mounted public API, then real toolbar actions.
// The desktop pointer, forest panel, deletion and hide/restore journey lives in RDG-06B.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const {load,brush}=require('./brush.cjs');
const [file,pin,engine]=process.argv.slice(2);
assert(process.argv.length===5&&['firefox','chromium'].includes(engine));

async function exercise(page,{api,fixture,normalized}){
 const initial=JSON.parse(normalized);
 const text=JSON.stringify(brush(api,initial,'mixed',0,fixture.centers[0]));
 const toolbar=id=>page.locator('#nw-'+id);
 const history=()=>page.evaluate(()=>window.Mappo.edit.history());
 const archive=()=>page.evaluate(()=>window.Mappo.world.exportArchive());
 const inspect=()=>page.evaluate(()=>window.Mappo.world.inspectScatter({sourceKey:'audit'}).instances);
 const review=()=>page.evaluate(text=>{
  const {edit,world}=window.Mappo;
  return edit.previewScatter({text,expectedRevision:world.getSnapshot().revision});
 },text);
 // Hold only the timestamp constant. Compare the entire native file including
 // palette, masks, decorations, saved view, required domains and physical world.
 const digest=raw=>sha(JSON.stringify({...JSON.parse(raw),savedAt:initial.savedAt}));
 const ready=()=>page.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwPrimed==='true');
 await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),normalized.toString());
 await ready();
 const before=await archive(),empty=await history();
 assert.equal(digest(before),fixture.normalized);
 assert.deepEqual(empty,{undo:0,redo:0,bytes:0,limit:32,byteLimit:16777216});
 const first=await review();
 assert.deepEqual(first.effects,[]);
 assert.equal(digest(await archive()),fixture.normalized);
 assert.deepEqual(await history(),empty);
 await page.evaluate(id=>window.Mappo.edit.cancel(id),first.reviewId);
 assert.deepEqual(await history(),empty);
 assert.equal(digest(await archive()),fixture.normalized);
 const second=await review();
 assert.notEqual(second.reviewId,first.reviewId);
 assert.deepEqual(second.scatter,first.scatter);
 await page.evaluate(id=>window.Mappo.edit.apply(id,[]),second.reviewId);
 const cost=await history(),after=await archive(),doc=JSON.parse(after),receipt=second.scatter;
 assert(cost.bytes>0);
 assert.deepEqual(cost,{...empty,undo:1,bytes:receipt.historyBytes});
 assert.equal(receipt.archiveDeltaBytes,Buffer.byteLength(after)-Buffer.byteLength(before));
 assert.equal(receipt.archiveDeltaBytes,2218);
 assert.equal(receipt.planted,9);
 assert.equal(receipt.instances,96);
 assert.equal(receipt.jointSummary.combinedRecords,5789);
 assert.equal(receipt.capacity,9305);
 assert.equal(doc.canvas.decorations.length,5425);
 assert.equal(doc.scatter.sources.find(s=>s.key==='audit').suppressed.length,20);
 const rocks=await inspect();
 assert.equal(rocks.length,7);
 assert(rocks.every(r=>r.appearance.key==='rock'));
 const applied=digest(after);
 assert.equal(applied,'ab1d9a5d8038a58aed05790d582c289360268ff530d2fc0e57009d317d47f3c1');
 await toolbar('undo').click();
 assert.equal(digest(await archive()),fixture.normalized);
 assert.deepEqual(await history(),{...cost,undo:0,redo:1});
 await toolbar('redo').click();
 assert.equal(digest(await archive()),applied);
 assert.deepEqual(await history(),cost);
 assert.deepEqual(await inspect(),rocks);

 const [download]=await Promise.all([page.waitForEvent('download'),toolbar('save').click()]);
 const saved=readFileSync(await download.path());
 // Save in the toolbar captures the fitted viewport. Use that new workspace
 // on reopen, while comparing every other field with the committed document.
 const portable=JSON.parse(saved);
 assert.deepEqual(portable,{...doc,savedAt:portable.savedAt,workspace:portable.workspace});
 await toolbar('open').setInputFiles({name:'Wildmere.mappo.json',mimeType:'application/json',buffer:saved});
 await page.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
 if(await toolbar('replace-discard').isVisible())await toolbar('replace-discard').click();
 await page.waitForFunction(()=>window.Mappo.edit.history().undo===0);
 await ready();
 assert.equal(digest(await archive()),digest(saved));
 assert.deepEqual(await history(),empty);
 assert.deepEqual(await inspect(),rocks);
 return {planted:receipt.planted,live:receipt.instances,records:receipt.jointSummary.combinedRecords,
  growth:receipt.archiveDeltaBytes,history:cost.bytes,sha256:pin,archive:applied};
}

async function run(){
 const setup=load(file,pin,'wild');
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config);
 try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:1366,height:900}});
  const errors=[],url=pathToFileURL(file).href;
  page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  page.on('request',r=>{if(r.url()!==url&&!/^(data|blob):/.test(r.url()))errors.push(r.url());});
  page.on('websocket',s=>errors.push(s.url()));
  await page.goto(url);
  await page.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  await page.locator('#nw-startup').waitFor({state:'detached'});
  const report=await exercise(page,setup);
  assert.deepEqual(errors,[]);
  assert.equal(sha(readFileSync(file)),pin);
  console.log(JSON.stringify({engine,version:browser.version(),...report}));
 }finally{await browser.close();}
}
const watchdog=setTimeout(()=>{console.error(engine,'browser deadline exceeded');process.exit(1);},120000);
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>clearTimeout(watchdog));
