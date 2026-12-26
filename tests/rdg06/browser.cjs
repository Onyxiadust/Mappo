// node --expose-internals tests/rdg06/browser.cjs HTML EXPECTED_SHA256 firefox|chromium
// Runs against the unchanged standalone via file://, with no network access.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,expected,engine]=process.argv.slice(2);
assert(['firefox','chromium'].includes(engine));
const app=opened(file);
assert.equal(app.sha256,expected);
const recipe=opened(join(__dirname,'../fixtures/crownreach-max.generation.json'));
assert.equal(recipe.sha256,'48248bceeff9f4b838b5457be9d9037ea010f891e929eaa26d67e13160265195');

// The retired v18 preset is a test fixture. Prepare a native map with the
// standalone's generator. All browser edits use the mounted public API.
function fixture(){
 const {prefix,suffix}=select(app).cuts;
 const generate=new Function(prefix+'return nwTownStage;'+suffix)();
 const source=Buffer.from(generate(JSON.parse(recipe.bytes)).bytes).toString('utf8');
 const doc=JSON.parse(source),w=doc.project.world;
 assert.equal(w.entities.filter(e=>e.kind==='parcel').length,2048);
 assert.equal(w.entities.filter(e=>e.kind==='building').length,3971);
 assert.equal(doc.canvas.objects.length,3971);
 return source;
}

async function crown(text){
 const {world,edit}=window.Mappo;
 const check=(ok,why)=>{if(!ok)throw Error(why);};
 const input=JSON.parse(text);
 const id=input.project.world.allocation.namespaces[0].namespace;
 const rows=[];
 for(const digit of ['0','f']){
  // All reference fields stay consistent. No coordinates or record counts change.
  const name=digit.repeat(32),source=text.replaceAll(id,name);
  check(source!==text&&source.length===text.length,'ID substitution');
  world.importArchive({text:source,replace:true});
  const archive=JSON.parse(source);
  const before=archive.project;
  check(edit.history().undo===0&&edit.history().redo===0,'Unexpected history on reopen');
  const b=before.world.entities.find(e=>e.kind==='building'&&!e.payload.ports.length);
  check(b.id==='e:'+name+':6150','Unexpected outbuilding');
  const expected=structuredClone(before);
  expected.world.entities.find(e=>e.id===b.id).geometry.transform.x+=.1;
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const run=operation=>{
   const r=edit.preview({operation,targetId:b.id,dx:.1,dy:0,...(operation==='translate'?{allowClearance:false,allowReconstruction:false}:{})});
   check(r.effects.length===1&&r.effects[0].id===b.id&&r.effects[0].action==='translate','Unexpected move effects');
   check(r.work>0&&r.work<=2000000,'Review limit');
   edit.apply(r.reviewId,[b.id]);
   const last=edit.lastAttempt(),history=edit.history();
   check(last.success&&last.stage==='apply'&&last.work.limit===4000000&&last.work.spent<=last.work.limit,'Apply limit');
   check(history.undo===1&&history.redo===0&&history.bytes>0&&history.bytes<=history.byteLimit&&history.byteLimit===16777216,'History limits');
   const saved=JSON.parse(world.exportArchive());
   check(same(saved.project,expected),'Movement changed other records');
   check(same(saved.canvas,archive.canvas),'Unexpected roof edit');
   return {review:r.work,apply:last.work.spent,bytes:history.bytes};
  };
  const direct=run('translate-direct');
  edit.undo();
  check(same(JSON.parse(world.exportArchive()).project,before)&&edit.history().redo===1,'Large Undo');
  const coordinated=run('translate');
  rows.push({digit,direct,coordinated});
  await new Promise(resolve=>setTimeout(resolve,0));
 }
 for(const mode of ['direct','coordinated']){
  check(rows[0][mode].bytes===rows[1][mode].bytes,'ID-dependent retained bytes on '+mode);
 }
 return rows;
}

async function depth(){
 const {world,edit}=window.Mappo;
 const check=(ok,why)=>{if(!ok)throw Error(why);};
 const project=()=>JSON.stringify(world.getSnapshot().project);
 world.generate({preset:'small',name:'RDG-06',seed:42,replace:true});
 const b=world.getSnapshot().project.world.entities.find(e=>e.kind==='building');
 const states=[project()];
 const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
 const move=dy=>{
  const r=edit.preview({operation:'translate-direct',targetId:b.id,dx:0,dy});
  edit.apply(r.reviewId,r.effects.map(e=>e.id));
 };
 const history=(u,d)=>{
  const h=edit.history();
  check(h.undo===u&&h.redo===d&&h.limit===32&&h.byteLimit===16777216&&h.bytes<=h.byteLimit,'history '+JSON.stringify(h));
  check(document.querySelector('#nw-undo').disabled===!u&&document.querySelector('#nw-redo').disabled===!d,'Undo/Redo controls');
  return h.bytes;
 };
 history(0,0);
 for(let i=1;i<=33;i++){
  if(i%8===0)await tick();
  move(i%2?1:-1);
  states.push(project());history(Math.min(i,32),0);
  check(states[i]!==states[i-1],'no change');
 }
 const bytes=history(32,0);
 for(let i=32;i>=1;i--){
  if(i%8===0)await tick();
  edit.undo();check(project()===states[i]&&history(i-1,33-i)===bytes,'Undo '+i);
 }
 for(let i=2;i<=33;i++){
  if(i%8===0)await tick();
  edit.redo();check(project()===states[i]&&history(i-1,33-i)===bytes,'Redo '+i);
 }
 edit.undo();const accepted=project(),pending=edit.preview({operation:'translate-direct',targetId:b.id,dx:0,dy:.5});
 edit.cancel(pending.reviewId);check(history(31,1)===bytes&&accepted===project(),'Cancel lost Redo');
 move(.5);history(32,0);check(project()!==states[33],'branch did not replace Redo');
 const text=world.exportArchive();
 world.importArchive({text,replace:true});
 check(JSON.stringify(JSON.parse(world.exportArchive()).project)===JSON.stringify(JSON.parse(text).project)&&history(0,0)===0,'saved branch changed');
 return {moves:33,undo:32,redo:32,bytes};
}

async function run(){
 const source=fixture();
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config);
 const report={engine,version:browser.version(),sha256:expected};
 const errors=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1100,height:740}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  await page.goto(pathToFileURL(app.path).href);
  await page.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  console.error(engine,'Crownreach Max');
  report.large=await page.evaluate(crown,source);
  assert.equal(await page.locator('#nw-map-name').textContent(),'Crownreach Max');
  console.error(engine,'Generated map and complete Undo/Redo');
  report.small=await page.evaluate(depth);
  assert.equal(await page.locator('#nw-map-name').textContent(),'RDG-06');
  assert.deepEqual(errors,[]);
  assert.equal(opened(file).sha256,expected);
  console.log(JSON.stringify(report));
 }finally{await browser.close();}
}
const watchdog=setTimeout(()=>{console.error(engine,'browser deadline exceeded');process.exit(1);},240000);
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>clearTimeout(watchdog));
