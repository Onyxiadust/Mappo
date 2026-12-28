'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2);
assert.equal(sha(fs.readFileSync(file)),require('./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:860}});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  await p.evaluate(()=>{
   const doc=JSON.parse(Mappo.world.exportArchive());
   doc.workspace.view.camera={x:600,y:450,zoom:3};
   Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
  });
  const add=async(kind='forest')=>{await p.click('#nw-add');await p.click('#nw-add-'+kind)};
  const info=()=>p.evaluate(()=>{
   const el=k=>document.getElementById('nw-'+k);
   return {label:el('preview-label').textContent,hint:el('live-feedback').textContent,review:el('review-state').textContent,
    status:el('status').textContent,apply:!el('apply').disabled,focus:document.activeElement.id,
    panel:!el('scatter-panel').hidden,paused:!el('scatter-resume').parentElement.hidden};
  });
  const snapshot=()=>p.evaluate(()=>{
   const d=JSON.parse(Mappo.world.exportArchive());
   return {world:d.project.world,scatter:d.scatter??null,canvas:d.canvas};
  });
  const initial=await snapshot(),original=initial.canvas.decorations??[];
  const rect=await p.locator('#nw-map').boundingBox();
  const point=([x,y])=>p.mouse.click(rect.x+rect.width/2+x,rect.y+rect.height/2+y);
  const key=k=>p.keyboard.press(k);
  const box=[[-120,-90],[120,-90],[120,90],[-120,90]];
  async function draw(points){for(const a of points)await point(a)}
  // A shoreline is a real exclusion. A refused forest must be editable
  // without leaving a paused scatter draft or an empty history step.
  await add('lake');await draw(box);await key('e');assert((await info()).apply);
  await p.click('#nw-apply');
  const wet=await snapshot();assert(wet.world.entities.length>initial.world.entities.length);
  await add();await draw(box);await key('e');
  const blocked=await info();console.log('inside lake',blocked);
  assert.match(blocked.status,/No trees fit/);assert(!blocked.apply&&!blocked.paused);assert.deepEqual(await snapshot(),wet);
  await key('Backspace');assert.match((await info()).label,/3 vertices/);await key('Escape');
  // Undo restores the pre-lake map while reserving the issued lake ID.
  assert.equal(wet.world.allocation.namespaces[0].highWater,initial.world.allocation.namespaces[0].highWater+1);
  initial.world.allocation=structuredClone(wet.world.allocation);
  await p.click('#nw-undo');assert.deepEqual(await snapshot(),initial);
  await add();console.log('opened',await info());
  assert.equal((await info()).focus,'nw-map');assert(!(await info()).panel);
  await draw(box.slice(0,2));await key('e');console.log('short',await info());
  assert(!(await info()).apply);assert.deepEqual(await snapshot(),initial);
  await point(box[1]);await point(box[2]);await key('Backspace');
  assert.match((await info()).label,/2 vertices/);
  await draw(box.slice(2));await key('e');const checked=await info();console.log('review',checked);
  assert(checked.apply);assert.match(checked.review,/Review forest/);
  assert.deepEqual(await snapshot(),initial);
  await key('Escape');assert.deepEqual(await snapshot(),initial);assert(!(await info()).paused);
  await add();await draw(box.slice().reverse());await key('e');assert.equal((await info()).review,checked.review);
  await key('e');const planted=await snapshot(),trees=planted.canvas.decorations.slice(original.length);
  console.log('applied',trees.length,trees[0],await info());
  assert(trees.length>0);assert(checked.review.includes('· '+trees.length+' tree'));
  assert.deepEqual(planted.world,initial.world);assert.deepEqual(planted.scatter,initial.scatter);
  assert.deepEqual(planted.canvas.decorations.slice(0,original.length),original);
  assert(trees.every(t=>['oak','spruce'].includes(t.kind)&&t.x>560&&t.x<640&&t.y>420&&t.y<480));
  await p.click('#nw-undo');assert.deepEqual(await snapshot(),initial);
  await p.click('#nw-redo');assert.deepEqual(await snapshot(),planted);
  await p.evaluate(()=>Mappo.world.importArchive({text:Mappo.world.exportArchive(),replace:true}));
  assert.deepEqual(await snapshot(),planted);
  await add();await draw(box.slice(0,3));await key('Escape');
  assert.deepEqual(await snapshot(),planted);assert(!(await info()).paused);
  await add();await draw([box[0],box[2],box[1],box[3]]);await key('e');assert(!(await info()).apply);
  await key('Escape');assert.deepEqual(await snapshot(),planted);
  for(const id of ['lock-decor','eye-decor','isolate-building']){
   const toggle=()=>p.evaluate(id=>document.getElementById('nw-layer-'+id).click(),id);
   await toggle();await add();const state=await info();console.log(id,state.status);
   assert(!state.panel&&!state.apply);assert.match(state.status,/Unlock|Show Decor|isolation/);
   await toggle();
  }
  await add('lake');await draw(box);await key('Backspace');await point(box[3]);await key('e');
  console.log('lake',await info());assert((await info()).apply);await key('Escape');
  assert.deepEqual(await snapshot(),planted);assert.deepEqual(errors,[]);
  console.log('PASS',engine,b.version(),'forest outline, validation, review, cancel, planting, history, reopening, layers and lake workflow');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
