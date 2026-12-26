// node --expose-internals tests/batch03/birch.cjs HTML SHA256 firefox|chromium
// MAPPO_AURELIS selects the original private fixture. CI uses checked-in Wildmere.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {opened}=require('../rco01/common.cjs');
const {isDeepStrictEqual}=require('node:util');
const [file,expected,engine]=process.argv.slice(2);
assert.equal(process.argv.length,5);
assert(['firefox','chromium'].includes(engine));
const app=opened(file);
assert.equal(app.sha256,expected);
const aurelis=!!process.env.MAPPO_AURELIS;
const fixture=opened(process.env.MAPPO_AURELIS||join(__dirname,'../rw15/Wildmere-RW-14.mappo.json'));
const target=aurelis?
 {sha:'06c2a80bccc80a5d4a625f6b16f37fbc8deffb0f4e9ac665154782f1579714c9',rows:3649,well:[44.04397504755394,193.88240998097842]}:
 {sha:'81380593cc49229a814db825fd8a045666b44cb5a40df427d2947da3eea715e5',rows:5416,well:[7.534889250388769,-150.94353790982626]};
assert.equal(fixture.sha256,target.sha);
const original=JSON.parse(fixture.bytes);
function same(a,b){
 // Visit every archived field except the writer timestamp and view.
 const model=({savedAt,workspace,...rest})=>rest;
 assert(isDeepStrictEqual(model(a),model(b)),'Unexpected change to accepted map');
}
const append=(d,...rows)=>({...d,canvas:{...d.canvas,decorations:[...d.canvas.decorations,...rows]}});
async function run(){
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config);
 try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block',acceptDownloads:true,viewport:{width:1312,height:896}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  page.setDefaultTimeout(30000);
  const ui=id=>page.locator('#nw-'+id),click=id=>ui(id).click();
  const card=ui('yard-card'),action=key=>card.locator('[data-action='+key+']').click();
  const title=()=>card.locator('#yard-title').textContent();
  const current=async()=>JSON.parse(await page.evaluate(()=>Mappo.world.exportArchive()));
  const reopen=async text=>{
   await page.mouse.move(3,3);
   await page.evaluate(text=>{Mappo.world.importArchive({text,replace:true});},text);
   assert.equal(await page.evaluate(()=>Mappo.edit.history().undo),0);
  };
  const save=async()=>{
   const [d]=await Promise.all([page.waitForEvent('download'),click('save')]);
   return readFileSync(await d.path(),'utf8');
  };
  async function place(kind){
   await click('add');await click('add-decorations');
   await ui('decor-search').fill(kind==='birch'?'Silver birch':'Tree');
   await click('decor-'+kind);
   const box=await ui('map').boundingBox();
   await page.mouse.click(box.x+box.width*.2,box.y+box.height*.2);
   await card.waitFor({state:'visible'});
   assert.equal(await title(),kind==='birch'?'Silver birch':'Tree');
  }
  const center=async()=>{
   const b=await ui('map').boundingBox();
   await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
  };
  await page.goto(pathToFileURL(app.path).href);
  await page.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  await ui('startup').waitFor({state:'detached'});
  // Use the untouched original, not a pre-converted export of its groves.
  await reopen(fixture.bytes.toString('utf8'));
  const base=await current(),n=base.canvas.decorations.length;
  assert.equal(n,target.rows);
  assert(!base.canvas.landscapeEdited&&!base.canvas.decorationEdits);
  assert.equal(base.canvas.decorationDensity,original.canvas.decorationDensity);
  assert.deepEqual(base.canvas.decorations.slice(0,original.canvas.decorations.length),original.canvas.decorations);
  const baselineBytes=Buffer.byteLength(JSON.stringify(base));
  console.log(JSON.stringify({engine,fixture:fixture.sha256,rows:n,baselineBytes}));
  await place('birch');
  const placed=await current(),tree=placed.canvas.decorations.at(-1);
  assert.equal(tree.kind,'birch');assert.equal(tree.independent,true);
  same(placed,append(base,tree));
  await action('delete');
  const deleted=await current(),deletedBytes=Buffer.byteLength(JSON.stringify(deleted));
  same(deleted,base);assert.equal(deletedBytes,baselineBytes);
  console.log(JSON.stringify({engine,birch:[n,placed.canvas.decorations.length,deleted.canvas.decorations.length],deletedBytes}));
  await click('undo');same(await current(),placed);
  await click('redo');same(await current(),base);
  await place('oak');
  const oakDoc=await current(),oak=oakDoc.canvas.decorations.at(-1);
  assert.equal(oak.kind,'oak');same(oakDoc,append(base,oak));
  await action('copy');
  const copied=await current(),copy=copied.canvas.decorations.at(-1);
  assert.notDeepEqual([copy.x,copy.y],[oak.x,oak.y]);
  assert.deepEqual(copy,{...oak,x:copy.x,y:copy.y});
  same(copied,append(base,oak,copy));
  const bytes=await save();same(JSON.parse(bytes),copied);
  await reopen(bytes);same(await current(),copied);
  console.log(JSON.stringify({engine,oak:n+1,duplicate:n+2,undo:true,redo:true,reopen:true}));

  // Move only the camera to a known generated public well. Resizing the
  // well must use a sparse RDG-07 edit and preserve every authored row.
  const [x,y]=target.well;
  const workspace={schemaVersion:2,view:{fitOnLoad:false,camera:{x,y,zoom:13}}};
  await reopen(JSON.stringify({...copied,workspace}));
  await center();await card.waitFor({state:'visible'});
  assert.equal(await title(),'Public well');
  await card.locator('[aria-label=Size]').press('Home');
  const resized=await current(),[edit]=resized.canvas.decorationEdits;
  assert.match(edit.source,/^v1:square:.*:townwell$/);
  assert.match(edit.origin,/^[a-f0-9]{32}$/);
  assert.equal(edit.replacement.kind,'townwell');
  assert.deepEqual([edit.replacement.x,edit.replacement.y,edit.replacement.scale],[x,y,.25]);
  same(resized,{...copied,canvas:{...copied.canvas,decorationEdits:[edit]}});
  await reopen(await save());same(await current(),resized);
  await center();await card.waitFor({state:'visible'});
  assert.equal(await title(),'Public well');
  assert.equal(await card.locator('[aria-label=Size]').inputValue(),'25');
  await action('delete');
  const hidden={...copied,canvas:{...copied.canvas,decorationEdits:[{source:edit.source,origin:edit.origin}]}};
  same(await current(),hidden);
  await click('undo');same(await current(),resized);

  // A fully stored historical landscape is authoritative. Its previously
  // automatic well is absent, and no stored row may be inferred away.
  const stored={...base,workspace,canvas:{...base.canvas,landscapeEdited:true}};
  await reopen(JSON.stringify(stored));same(await current(),stored);
  await center();assert(await card.isHidden());
  await reopen(JSON.stringify({...stored,workspace:undefined}));
  await place('birch');
  const added=await current(),manual=added.canvas.decorations.at(-1);
  assert.equal(manual.kind,'birch');same(added,append(stored,manual));
  await action('delete');same(await current(),stored);
  await reopen(await save());same(await current(),stored);
  assert.deepEqual(errors,[]);
  assert.equal(opened(file).sha256,expected);
  assert.equal(opened(fixture.path).sha256,target.sha);
  console.log(JSON.stringify({id:'UI-17',engine,version:browser.version(),sha256:expected,fixture:fixture.sha256,
   originalRows:original.canvas.decorations.length,baseline:n,placed:n+1,deleted:n,baselineBytes,deletedBytes,
   oak:true,copy:true,undo:true,redo:true,reopen:true,sparseEdits:1,tombstone:true,storedLandscape:true,passed:true}));
 }finally{await browser.close();}
}
const timer=setTimeout(()=>{console.error(engine,'UI-17 deadline exceeded');process.exit(1);},420000);
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>clearTimeout(timer));
