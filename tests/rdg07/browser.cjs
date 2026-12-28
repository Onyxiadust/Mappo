// node tests/rdg07/browser.cjs HTML EXPECTED_SHA256 firefox|chromium
// Real offline UI. Only the initial map fixture is adjusted, before opening.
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
 const card=ui('yard-card');
 const action=key=>card.locator('[data-action='+key+']').click();
 const size=card.locator('[aria-label=Size]');
 const archive=async()=>JSON.parse(await page.evaluate(()=>window.Mappo.world.exportArchive()));
 const records=()=>page.evaluate(()=>window.Mappo.world.inspectCanvasAppearance({
  text:JSON.stringify(window.Mappo.world.getSnapshot().canvas)
 }).summary.combinedRecords);
 const download=async id=>{
  const [item]=await Promise.all([page.waitForEvent('download'),click(id)]);
  return readFileSync(await item.path());
 };
 const same=(actual,reference)=>{
  for(const key of ['project','palette','canvas','scatter','requiredDomains'])
   assert.deepEqual(actual[key],reference[key],key+' changed');
 };
 async function open(buffer){
  await page.mouse.move(4,4);
  await ui('open').setInputFiles({name:'Prop.mappo.json',mimeType:'application/json',buffer});
  await page.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
  if(await ui('replace-discard').isVisible())await click('replace-discard');
  await page.waitForFunction(()=>window.Mappo.edit.history().undo===0&&
   window.Mappo.world.getSnapshot().canvas.decorationDensity===70&&
   document.querySelector('#nw-map').dataset.rwPrimed==='true');
  same(await archive(),JSON.parse(buffer));
 }

 // At 70% density this High Pass location has one automatic tuft in a
 // 25 m clearing. The original 227 planted trees and shrubs must survive.
 const base=JSON.parse(await download('save'));
 assert.equal(base.project.world.name,'High Pass');
 assert.equal(base.canvas.decorations.length,227);
 assert(!base.canvas.landscapeEdited&&!base.canvas.decorationEdits);
 const start={x:-215.12562099080995,y:5.124922412810845},zoom=13;
 base.canvas.decorationDensity=70;
 base.workspace.view={fitOnLoad:false,camera:{...start,zoom}};
 await open(Buffer.from(JSON.stringify(base)));
 const count=await records();
 const map=await ui('map').boundingBox();
 const at=(x,y)=>[Math.round(map.x+map.width/2+x*zoom),Math.round(map.y+map.height/2-y*zoom)];
 const pick=async(x,y,found)=>{
  await page.mouse.click(...at(x,y));
  if(found){
   await card.waitFor({state:'visible'});
   assert.equal(await card.locator('#yard-title').textContent(),'Grass tuft');
  }else{
   assert(await card.isHidden(),'An automatic decoration grew back in a cleared location');
   await page.keyboard.press('Escape');
  }
 };
 // Drag the actual object. Only its replacement should enter the archive.
 await page.mouse.move(...at(0,0));
 await page.keyboard.down('q');
 await page.mouse.down();
 await page.mouse.move(...at(8,0),{steps:4});
 await page.mouse.up();
 await page.keyboard.up('q');
 await card.waitFor({state:'visible'});
 assert.equal(await card.locator('#yard-title').textContent(),'Grass tuft');
 const moved=await archive();
 assert.equal(await records(),count+1);
 assert.equal(moved.canvas.decorationEdits.length,1);
 const [edit]=moved.canvas.decorationEdits;
 const {source,origin,replacement}=edit;
 assert.equal(replacement.kind,'tuft');
 assert(Math.abs(replacement.x-start.x-8)<1e-6&&Math.abs(replacement.y-start.y)<1e-6);
 same(moved,{...base,canvas:{...base.canvas,decorationEdits:[edit]}});
 // Edit the selected replacement again, then duplicate it. The duplicate
 // should be selected as an authored item even though that shifts indexes.
 await size.press('Home');
 const resized={...base,canvas:{...base.canvas,decorationEdits:[
  {source,origin,replacement:{...replacement,scale:.25}}
 ]}};
 same(await archive(),resized);
 assert.equal(await records(),count+1);
 await action('copy');
 const copied=await archive();
 const copy=copied.canvas.decorations.at(-1);
 assert.deepEqual(copy,{...replacement,scale:.25,x:replacement.x+1,y:replacement.y-.7,independent:true});
 same(copied,{...resized,canvas:{...resized.canvas,decorations:[...base.canvas.decorations,copy]}});
 assert.equal(await records(),count+2);
 await size.press('End');
 same(await archive(),{...copied,canvas:{...copied.canvas,decorations:[
  ...base.canvas.decorations,{...copy,scale:3}
 ]}});
 await action('delete');
 same(await archive(),resized);

 // Reopen twice to check that the moved prop remains selectable and that
 // removing it later leaves both its old and new positions clear.
 await open(await download('save'));
 same(await archive(),resized);
 await pick(0,0,false);
 await pick(8,0,true);
 assert.equal(await size.inputValue(),'25');
 await action('delete');
 const hidden={...base,canvas:{...base.canvas,decorationEdits:[{source,origin}]}};
 same(await archive(),hidden);
 assert.equal(await records(),count+1);
 await click('undo');
 same(await archive(),resized);
 await pick(8,0,true);
 await action('close');
 await click('redo');
 same(await archive(),hidden);
 await open(await download('save'));
 same(await archive(),hidden);
 await pick(0,0,false);
 await pick(8,0,false);
 // Adding a normal independent decoration must leave the same tombstone.
 await click('add');
 await click('add-decorations');
 await ui('decor-search').fill('bench');
 await click('decor-bench');
 await page.mouse.click(...at(-7,0));
 await card.waitFor({state:'visible'});
 await action('close');
 const added=await archive(),bench=added.canvas.decorations.at(-1);
 assert.equal(bench.kind,'bench');
 assert.equal(bench.independent,true);
 same(added,{...hidden,canvas:{...hidden.canvas,decorations:[...base.canvas.decorations,bench]}});
 assert.equal(await records(),count+2);
 await click('file');await click('file-png-open');
 await ui('png-preview').waitFor({state:'visible'});
 const png=await download('png-save');
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1920,1080]);
 assert(png.length>50000,'empty PNG');
 await click('png-close');
 same(await archive(),added);
 return {source,origin,initial:count,edited:count+1,copied:count+2,
  deleted:count+1,reopened:true,undo:true,redo:true,pngBytes:png.length,pngDigest:digest(png)};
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
