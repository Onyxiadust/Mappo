// node --expose-internals tests/rw17/browser.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const {opened}=require('../rco01/common.cjs');
const [file,hash,engine]=process.argv.slice(2);
assert.equal(process.argv.length,5);
assert(['firefox','chromium'].includes(engine));
const app=opened(file);
assert.equal(app.sha256,hash);
const failures=[],passed=[];
function record(id,ok,evidence){
 console.log(JSON.stringify({engine,id,ok,...evidence}));
 (ok?passed:failures).push(id);
}
function artwork(){
 // One legal resource makes the saved map larger than the 1 MiB checkpoint limit.
 const raw=Buffer.alloc(512*512*4,255).toString('base64');
 return {format:'mappo-artwork-pack',formatVersion:1,requiredDomains:['mappo.artwork-pack/1','mappo.canvas-artwork/1'],
  name:'Studio artwork',metadata:{author:'',description:'',license:''},
  resources:[{key:'resource-1',imagery:{format:'rgba8',width:512,height:512,rgba:raw.match(/.{1,4092}/g)}}],
  entries:[{key:'artwork-1',name:'Added artwork',resourceKey:'resource-1',nativeWidthMetres:12,nativeDepthMetres:8,
   anchor:{u:.5,v:.5},quarterTurns:[0,1,2,3],attribution:{author:'',license:''}}]};
}
async function run(){
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const launch=()=>require('playwright')[engine].launch(config);
 let browser=await launch();
 const errors=[];
 try{
  let page;
  const ui=id=>page.locator('#nw-'+id);
  const ready=async()=>{
   await page.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true',null,{timeout:60000});
   await ui('startup').waitFor({state:'detached'});
  };
  async function fresh(){
   if(page)await page.close();
   page=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1440,height:960}});
   page.setDefaultTimeout(15000);
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
   // This suite targets the two 1 MiB fallback slots. RL-10 exercises
   // the transactional store separately with IndexedDB enabled.
   await page.addInitScript(()=>Object.defineProperty(window,'indexedDB',{value:undefined}));
   await page.goto(pathToFileURL(app.path).href+'?layout=full-controls');await ready();
  }
  async function tools(id){
   if(!await ui(id).isVisible())await ui('inspector-toggle').click();
   await ui(id).click();
  }
  async function diagnostics(){
   if(!await ui('workspace-section').isVisible())await tools('tool-workspace');
   await ui('workspace-section').selectOption('diagnostics');
   if(!await ui('report-world').isVisible())await ui('report-world').locator('xpath=ancestor::details[1]/summary').click();
  }
  async function download(id){
   const [d]=await Promise.all([page.waitForEvent('download'),ui(id).click()]);
   const data=readFileSync(await d.path());
   return {bytes:data.length,body:JSON.parse(data.toString('utf8'))};
  }
  const generated=name=>page.evaluate(name=>{
   Mappo.world.generate({preset:'small',seed:42,name,replace:true});
   return JSON.parse(Mappo.world.exportArchive());
  },name);
  const input=(name,doc)=>({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))});
  async function open(doc){
   await ui('open').setInputFiles(input('City.mappo.json',doc));
   await page.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
   if(await ui('replace').isVisible())await ui('replace-discard').click();
   assert.equal((await state()).name,doc.project.world.name);
   assert.equal(await page.evaluate(()=>Mappo.edit.history().undo),0);
  }
  const state=()=>page.evaluate(()=>{
   const map=Mappo.world.getSnapshot(),w=map.project.world;
   return {name:w.name,revision:map.revision,undo:Mappo.edit.history().undo,redo:Mappo.edit.history().redo,
    label:w.entities.find(e=>e.kind==='building')?.payload.label??'',review:document.getElementById('nw-preview-label').textContent};
  });
  const edit=(label,commit=true)=>page.evaluate(({label,commit})=>{
   const targetId=Mappo.world.getSnapshot().project.world.entities.find(e=>e.kind==='building').id;
   const r=Mappo.edit.preview({operation:'building-label',targetId,label});
   if(commit)Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id));
  },{label,commit});
  const guarded=()=>page.evaluate(()=>!dispatchEvent(new Event('beforeunload',{cancelable:true})));
  const checkpoints=()=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mappo.native.recovery.')).sort().map(k=>localStorage.getItem(k)));
  const protectedNow=()=>page.waitForFunction(()=>document.querySelector('#nw-recovery-status').textContent.includes('protected by checkpoint'));
  async function reload(){
   // A real input supplies sticky activation. Observe a browser dialog or an
   // actual navigation, never infer success from the absence of a timeout.
   await page.keyboard.press('Tab');
   assert(await page.evaluate(()=>!navigator.userActivation||navigator.userActivation.hasBeenActive));
   const before=await state();
   const dialog=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{cleanup();reject(Error('No browser reload outcome'));},25000);
    function cleanup(){clearTimeout(timer);page.off('dialog',warn);page.off('framenavigated',navigated);}
    function warn(d){cleanup();d.dismiss().then(()=>resolve(d.type()),reject);}
    function navigated(frame){if(frame===page.mainFrame()){cleanup();resolve('none');}}
    page.on('dialog',warn);page.on('framenavigated',navigated);
    page.evaluate(()=>{setTimeout(()=>location.reload(),0);}).catch(reject);
   });
   if(dialog==='none')await ready();
   const after=await state();
   if(dialog!=='none'){assert.equal(dialog,'beforeunload');assert.deepEqual(after,before);}
   return {dialog,before,after};
  }
  await fresh();
  const second=await generated('Second town'),first=await generated('First town');
  await diagnostics();
  assert(!await ui('recovery-enable').isChecked());
  assert.deepEqual(await checkpoints(),[]);
  await ui('recovery-enable').check();await protectedNow();
  await ui('recovery-consent').check();await ui('report-world').check();
  assert.equal((await download('report-download')).body.archive.project.world.name,'First town');
  // Consent granted for the older generation cannot silently retarget.
  await edit('Earlier town');await protectedNow();
  const checkpointChanged=!await ui('recovery-consent').isChecked();
  await diagnostics();await ui('recovery-consent').check();await ui('report-world').check();
  await open(second);
  const switched={checkpointChanged,report:await ui('report-world').isChecked(),restore:await ui('recovery-consent').isChecked(),
   enabled:await ui('recovery-enable').isChecked()};
  await protectedNow();await diagnostics();
  assert.equal((await checkpoints()).length,2);
  const report=(await download('report-download')).body;
  switched.included=report.archive?.project.world.name??null;
  if(!switched.report)await ui('report-world').check();
  assert.equal((await download('report-download')).body.archive.project.world.name,'Second town');
  if(await ui('recovery-previous').isEnabled())await ui('recovery-previous').click();
  switched.beforeRenewal=(await state()).name;
  if(switched.beforeRenewal==='Second town'){
   assert(!await ui('replace').isVisible());
   await ui('recovery-consent').check();await ui('recovery-previous').click();
  }
  switched.afterRenewal=(await state()).name;
  record('UI-19',checkpointChanged&&!switched.report&&!switched.restore&&switched.enabled&&!switched.included&&
   switched.beforeRenewal==='Second town'&&switched.afterRenewal==='First town'&&!await ui('report-world').isChecked(),{switched});

  await fresh();await open(first);await diagnostics();
  await ui('recovery-enable').check();await protectedNow();
  const saved=await checkpoints();
  assert.equal(saved.length,1);
  await tools('palette-open');await ui('artwork-open').click();await ui('pack-open-import').click();
  await ui('pack-file').setInputFiles(input('Artwork.mappo-artwork.json',artwork()));
  await page.locator('#nw-pack-review:enabled').waitFor({state:'visible'});
  const saves=[];
  for(const stage of ['staged','review','applied']){
   if(stage==='review')await ui('pack-review').click();
   if(stage==='applied')await ui('pack-apply').click();
   const {body,bytes}=await download('save');
   const status=await ui('status').textContent(),entries=(body.artwork?.entries??[]).map(e=>e.name);
   const prompt=await guarded();
   saves.push({stage,bytes,entries,status,prompt});
   assert.deepEqual(entries,stage==='applied'?['Added artwork']:[]);
   assert.equal((await state()).undo,stage==='applied'?1:0);
  }
  const warning=s=>/pending/i.test(s.status)&&/exclud|without/i.test(s.status);
  record('HIS-19',warning(saves[0])&&warning(saves[1])&&!warning(saves[2])&&saves.every(s=>s.prompt),{saves});
  assert(saves[2].bytes>1048576);
  await page.waitForFunction(()=>document.querySelector('#nw-recovery-status').textContent.includes('1 MiB'));
  assert.deepEqual(await checkpoints(),saved);
  const oversized=await reload();
  console.log(JSON.stringify({engine,oversized}));

  // Start unload tests in a fresh browser after the large artwork session.
  await browser.close();page=null;browser=await launch();
  await fresh();await open(first);
  const clean=await reload();
  console.log(JSON.stringify({engine,clean}));
  assert.equal(clean.dialog,'none');
  await open(first);
  await edit('Clock Tower');
  const clock=await download('save');
  assert(clock.body.project.world.entities.some(e=>e.kind==='building'&&e.payload.label==='Clock Tower'));
  const downloadGuard=await guarded();
  console.log(JSON.stringify({engine,downloadGuard}));
  await edit('Spa');
  assert(!await ui('recovery-enable').isChecked());
  const dirty=await reload();
  console.log(JSON.stringify({engine,dirty}));
  assert.equal(dirty.before.label,'Spa');assert.equal(dirty.before.undo,2);
  assert.deepEqual(await checkpoints(),[]);
  let backToClean=null;
  if(dirty.dialog==='beforeunload'){
   await ui('undo').click();
   assert.equal((await state()).label,'Clock Tower');
   await ui('redo').click();
   assert.equal((await state()).label,'Spa');
   await ui('undo').click();await ui('undo').click();
   assert.equal((await state()).undo,0);
   backToClean=!await guarded();
   console.log(JSON.stringify({engine,backToClean}));
  }
  await open(first);
  await edit('Unapplied',false);
  const draft=await reload();
  console.log(JSON.stringify({engine,draft}));
  assert.equal(draft.before.undo,0);assert.match(draft.before.review,/Review changes before applying/);
  record('HIS-03',downloadGuard&&backToClean===true&&[dirty,draft,oversized].every(r=>r.dialog==='beforeunload'),{clean,downloadGuard,dirty,backToClean,draft,oversized});
  assert.deepEqual(errors,[]);
  assert.equal(opened(file).sha256,hash);
  assert.deepEqual(failures,[]);
  console.log(JSON.stringify({engine,version:browser.version(),sha256:hash,passed}));
 }finally{await browser.close();}
}
const timer=setTimeout(()=>{console.error(engine,'browser deadline exceeded');process.exit(1);},420000);
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>clearTimeout(timer));
