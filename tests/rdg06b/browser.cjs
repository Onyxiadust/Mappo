// node tests/rdg06b/browser.cjs HTML EXPECTED_SHA256 firefox|chromium
// Exercise the mounted offline editor. Never replace the inline program or its handlers.
'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const [file,expected,engine]=process.argv.slice(2);
assert(['firefox','chromium'].includes(engine));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(digest(readFileSync(file)),expected);

async function exercise(page){
 const ui=id=>page.locator('#nw-'+id);
 const click=id=>ui(id).click();
 const history=()=>page.evaluate(()=>window.Mappo.edit.history());
 const archive=()=>page.evaluate(()=>window.Mappo.world.exportArchive());
 // Save snapshots the current fitted camera. The API's default workspace can
 // still contain the original camera after a viewport resize.
 const downloadMap=async()=>{
  const [file]=await Promise.all([page.waitForEvent('download'),click('save')]);
  return readFileSync(await file.path());
 };
 const sameMap=(actual,reference)=>{
  for(const key of ['project','palette','canvas','scatter','requiredDomains'])
   assert.deepEqual(actual[key],reference[key],key+' changed');
 };
 const initial=JSON.parse(await downloadMap()),pose=initial.workspace.view.camera;
 assert.equal(initial.project.world.name,'High Pass');
 assert.equal(initial.scatter,undefined);
 const map=await ui('map').boundingBox();
 const at=(x,y)=>[Math.round(map.x+map.width/2+(x-pose.x)*pose.zoom),
                   Math.round(map.y+map.height/2-(y-pose.y)*pose.zoom)];
 const review=async()=>{
  await click('scatter-review');
  const text=await ui('scatter-message').textContent();
  assert(await ui('scatter-apply').isEnabled(),text);
  return text;
 };
 const apply=async()=>{
  await click('scatter-apply');
  assert(await ui('scatter-apply').isDisabled());
  assert(await ui('scatter-review').isDisabled(),'stale source draft');
 };
 const empty=await history();
 assert.equal(empty.bytes,0);
 await click('add');
 await click('add-forest');
 await click('scatter-new');
 const key=await ui('scatter-source').inputValue();
 const inspect=()=>page.evaluate(sourceKey=>window.Mappo.world.inspectScatter({sourceKey}).instances,key);
 await ui('scatter-variant-1').selectOption('rock');
 await ui('scatter-radius').fill('22');
 await click('scatter-paint');
 await page.mouse.move(...at(-282,60));
 await page.mouse.down();
 await page.mouse.move(...at(-241,60),{steps:8});
 await page.mouse.up();
 const first=await review();
 sameMap(JSON.parse(await archive()),initial);
 // Real resize paints while the same review remains open.
 for(const width of [1400,1432]){
  await page.setViewportSize({width,height:1000});
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  assert.equal(await ui('scatter-message').textContent(),first);
  assert(await ui('scatter-apply').isEnabled());
 }
 await click('scatter-cancel');
 assert(await ui('scatter-apply').isDisabled());
 assert.deepEqual(await history(),empty);
 sameMap(JSON.parse(await archive()),initial);
 const second=await review();
 assert.equal(second,first,'draft did not survive Cancel');
 await apply();
 const committed=await history();
 assert.equal(committed.undo,1);
 assert.equal(committed.redo,0);
 assert(committed.bytes>0);
 await click('scatter-close');
 const accepted=JSON.parse(await archive());
 assert.deepEqual(accepted.project,initial.project);
 assert.deepEqual(accepted.palette,initial.palette);
 const original=initial.canvas.decorations,rows=accepted.canvas.decorations;
 assert.deepEqual(rows.slice(0,original.length),original);
 const plants=rows.slice(original.length);
 assert(plants.length&&plants.every(r=>r.kind==='oak'));
 assert.equal(accepted.scatter.sources.length,1);
 const [source]=accepted.scatter.sources;
 assert.equal(source.key,key);
 assert(source.variants.some(v=>v.appearance.key==='rock'));
 const rocks=await inspect();
 assert(rocks.length&&rocks.every(r=>r.appearance.key==='rock'));
 const records=()=>page.evaluate(()=>window.Mappo.world.inspectCanvasAppearance({
  text:JSON.stringify(window.Mappo.world.getSnapshot().canvas)
 }).summary.combinedRecords);
 const combined=await records();
 await click('undo');
 sameMap(JSON.parse(await archive()),initial);
 await click('redo');
 sameMap(JSON.parse(await archive()),accepted);
 assert.deepEqual(await inspect(),rocks);

 // Hide a live instance by clicking its actual center. The editable trees must survive.
 const camera=JSON.parse(await downloadMap()).workspace.view.camera;
 await click('add');
 await click('add-forest');
 await ui('scatter-source').selectOption(key);
 const rock=rocks.reduce((a,b)=>a.radius>b.radius?a:b);
 const box=await ui('map').boundingBox();
 const pos=[Math.round(box.x+box.width/2+(rock.x-camera.x)*camera.zoom),
            Math.round(box.y+box.height/2-(rock.y-camera.y)*camera.zoom)];
 await click('scatter-inspect');
 await page.mouse.click(...pos);
 assert.equal(await ui('scatter-instance-name').textContent(),'Selected visual variant: '+rock.variantKey);
 await click('scatter-suppress');
 const hiding=await review();
 await apply();
 await click('scatter-close');
 const hidden=JSON.parse(await archive());
 const hideBytes=(await history()).bytes-committed.bytes,hideCount=await records();
 assert.deepEqual(hidden.canvas,accepted.canvas);
 assert.deepEqual(hidden.scatter.sources[0].suppressed.slice().sort(),[...source.suppressed,rock.id].sort());
 const remaining=await inspect();
 assert.deepEqual(remaining,rocks.filter(r=>r.id!==rock.id));

 // A consumed plant cell is not a hidden prop. Delete an ordinary oak,
 // reopen, then restore the rock without planting a replacement oak.
 const plant=plants[0];
 await page.mouse.click(Math.round(box.x+box.width/2+(plant.x-camera.x)*camera.zoom),
                        Math.round(box.y+box.height/2-(plant.y-camera.y)*camera.zoom));
 const card=ui('yard-card');
 await card.waitFor({state:'visible'});
 assert.equal(await card.locator('#yard-title').textContent(),'Tree');
 await card.locator('[data-action=delete]').click();
 const saved=await downloadMap(),cleared=JSON.parse(saved);
 assert.deepEqual(cleared.canvas.decorations,rows.filter(r=>r!==plant));
 assert.deepEqual(cleared.scatter,hidden.scatter);
 await ui('open').setInputFiles({name:'Mixed.mappo.json',mimeType:'application/json',buffer:saved});
 await page.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
 if(await ui('replace-discard').isVisible())await click('replace-discard');
 await page.waitForFunction(()=>window.Mappo.edit.history().undo===0&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
 sameMap(JSON.parse(await archive()),cleared);
 assert.deepEqual(await history(),empty);
 assert.deepEqual(await inspect(),remaining);
 await click('add');
 await click('add-forest');
 await ui('scatter-source').selectOption(key);
 await click('scatter-restore');
 const restoring=await review();
 await apply();
 await click('scatter-close');
 const restored={...cleared,scatter:accepted.scatter};
 assert.deepEqual(JSON.parse(await archive()).canvas.decorations,cleared.canvas.decorations,'Restore replanted a deleted tree');
 sameMap(JSON.parse(await archive()),restored);
 assert.deepEqual(await inspect(),rocks);
 await click('png-open');
 await ui('png-preview').waitFor({state:'visible'});
 const [download]=await Promise.all([page.waitForEvent('download'),click('png-save')]);
 const png=readFileSync(await download.path());
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1920,1080]);
 assert(png.length>50000,'empty PNG');
 await click('png-close');
 sameMap(JSON.parse(await archive()),restored);
 const report={first,hiding,restoring,planted:plants.length,live:rocks.length,history:committed.bytes,
  combined,hiddenId:rock.id,deletedOak:[plant.x,plant.y],pngBytes:png.length,pngDigest:digest(png)};
 const receipt=text=>text.match(/(\d+) planted · (\d+) live instances · (\d+) history bytes · (\d+)\/(\d+) joint records/)?.slice(1).map(Number);
 // The parcel survey adds one slot per lot, plus a matching decorative wing.
 const entities=accepted.project.world.entities;
 const lots=entities.filter(e=>e.kind==='parcel').length;
 const wings=entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='decorative').length;
 const capacity=9216+Math.min(9216,lots+Math.min(lots,wings));
 assert.deepEqual(receipt(first),[plants.length,rocks.length,committed.bytes,combined,capacity],JSON.stringify(report));
 assert.deepEqual(receipt(hiding),[0,remaining.length,hideBytes,hideCount,capacity],hiding);
 assert.deepEqual(receipt(restoring),[0,rocks.length,(await history()).bytes,combined-1,capacity],restoring);
 return report;
}

async function run(){
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config);
 try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:1432,height:1000}});
  const errors=[],url=pathToFileURL(file).href;
  page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  page.on('request',r=>{if(r.url()!==url&&!/^(data|blob):/.test(r.url()))errors.push(r.url());});
  page.on('websocket',s=>errors.push(s.url()));
  await page.goto(url);
  await page.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  await page.locator('#nw-startup').waitFor({state:'detached'});
  page.setDefaultTimeout(12000);
  const report=await exercise(page);
  assert.deepEqual(errors,[]);
  assert.equal(digest(readFileSync(file)),expected);
  console.log(JSON.stringify({engine,version:browser.version(),sha256:expected,...report}));
 }finally{await browser.close();}
}
const watchdog=setTimeout(()=>{console.error(engine,'browser deadline exceeded');process.exit(1);},120000);
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>clearTimeout(watchdog));
