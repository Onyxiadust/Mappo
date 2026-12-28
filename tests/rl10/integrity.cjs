'use strict';
// RL-01, RL-03 and RL-04. Run in a fresh, offline browser profile.
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const [file,mapFile,engine='firefox']=process.argv.slice(2);
const html=fs.readFileSync(file),fixture=fs.readFileSync(mapFile),data=JSON.parse(fixture);
const payload=text=>({name:'fixture.mappo.json',mimeType:'application/json',buffer:Buffer.isBuffer(text)?text:Buffer.from(text)});
const hash=x=>createHash('sha256').update(x).digest('hex');
const clean=d=>{const {savedAt,...rest}=d;return rest};
(async()=>{
 const browser=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const open=async()=>{
   const p=await browser.newPage({offline:true,viewport:{width:1366,height:768},acceptDownloads:true});
   p.setDefaultTimeout(45000);
   p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
   await p.goto(pathToFileURL(file).href);
   await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
   return p;
  };
  const errors=[],p=await open();
  console.log(engine,browser.version(),'candidate',hash(html),'fixture',hash(fixture));
  const state=async page=>JSON.parse(await page.evaluate(()=>Mappo.world.exportArchive()));
  const guard=()=>p.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
  const pick=async(page,input)=>{
   await page.locator('#nw-open').setInputFiles(payload(input));
   await page.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
  };
  const save=async(page,button='#nw-save')=>{
   const waiting=page.waitForEvent('download');await page.locator(button).click();
   const download=await waiting;assert.match(download.suggestedFilename(),/\.mappo\.json$/);
   return fs.readFileSync(await download.path());
  };
  const edit=label=>p.evaluate(label=>{
   const id=JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.kind==='building').id;
   const r=Mappo.edit.preview({operation:'building-label',targetId:id,label});
   return {id,reviewId:r.reviewId};
  },label);
  const original=await state(p);
  assert.equal(await guard(),false);
  const pending=await edit('Unsaved alpha');
  assert.equal(await guard(),true,'pending edit should guard navigation');
  const before=await save(p);
  assert.deepEqual(JSON.parse(before).project,original.project,'pending edit leaked into download');
  await pick(p,fixture);assert.deepEqual((await state(p)).project,original.project);
  await p.evaluate(r=>Mappo.edit.cancel(r.reviewId),pending);
  assert.equal(await guard(),false,'cancel should release clean navigation');
  const r=await edit('Accepted alpha');
  await p.evaluate(r=>Mappo.edit.apply(r.reviewId,[r.id]),r);
  const accepted=await state(p);
  assert.equal(await guard(),true);assert.notDeepEqual(accepted.project,original.project);
  await p.evaluate(()=>Mappo.edit.undo());assert.equal(await guard(),false,'undo to initial project');
  await p.evaluate(()=>Mappo.edit.redo());assert.equal(await guard(),true,'redo dirty project');
  console.log('PASS navigation guard, pending Save exclusion, blocked replacement, cancellation, undo and redo');
  const originalFile=JSON.stringify(original);
  const same=async()=>{
   assert.deepEqual(clean(await state(p)),clean(accepted),'open project or metadata changed');
   assert.equal(await p.locator('#nw-replace').evaluate(d=>d.open),false);
   assert.equal(await p.evaluate(()=>!!globalThis.untrustedAlpha),false);
  };
  const withSchema=schemaVersion=>JSON.stringify({...original,project:{...original.project,schemaVersion}});
  const broken=structuredClone(original);broken.project.world.entities.push(broken.project.world.entities[0]);
  const invalid=[
   ['truncation',originalFile.slice(0,-21)],['old Schema 11',withSchema(11)],['unknown Schema 99',withSchema(99)],
   ['bad UTF-8',Buffer.from([0x7b,0xff,0x7d])],['script text','<script>globalThis.untrustedAlpha=true</script>'],
   ['duplicate key','{"format":"bad",'+originalFile.slice(1)],['duplicate record',JSON.stringify(broken)],
   ['unknown domain',JSON.stringify({...original,requiredDomains:[...original.requiredDomains,'mappo.future/99']})],
   ['deep nesting','['.repeat(80)+']'.repeat(80)],['empty',Buffer.alloc(0)]
  ];
  for(const [name,input] of invalid){
   await pick(p,input);await same();console.log('PASS refused',name);
  }
  // Avoid transferring 20 MiB across the driver. A real, oversized File
  // enters the normal file picker handler in the isolated page.
  const refused=await p.evaluate(()=>{
   const picker=document.getElementById('nw-open'),dt=new DataTransfer();
   dt.items.add(new File([new Uint8Array(20*1024*1024+1)],'large.mappo.json'));
   picker.files=dt.files;picker.dispatchEvent(new Event('change',{bubbles:true}));
   return document.getElementById('nw-status').textContent;
  });
  assert.match(refused,/byte limit|too large|exceeds/i);await same();
  console.log('PASS 20 MiB + 1 byte refused',refused);
  // A subsequent input invalidates a pending asynchronous file read.
  await p.evaluate(async text=>{
   const picker=document.getElementById('nw-open'),dt=new DataTransfer();
   dt.items.add(new File([text],'old.mappo.json'));picker.files=dt.files;
   const f=picker.files[0],bytes=await f.arrayBuffer();let settle;
   Object.defineProperty(f,'arrayBuffer',{value:()=>new Promise(r=>{settle=r})});
   picker.dispatchEvent(new Event('change',{bubbles:true}));
   document.getElementById('nw-map').dispatchEvent(new Event('input',{bubbles:true}));
   settle(bytes);await Promise.resolve();
  },originalFile);
  await p.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
  await same();
  await pick(p,originalFile);await p.locator('#nw-replace-cancel').click();await same();
  await pick(p,originalFile);
  const copy=await save(p,'#nw-replace-save');
  assert.deepEqual(JSON.parse(copy).project,accepted.project);await same();
  await pick(p,originalFile);
  await p.evaluate(()=>document.getElementById('nw-map').dispatchEvent(new Event('input',{bubbles:true})));
  await p.locator('#nw-replace-discard').click();await same();
  console.log('PASS stale read, canceled replacement, Save a copy and expired discard consent');
  await pick(p,fixture);await p.locator('#nw-replace-discard').click();
  assert.equal(await guard(),false,'file import is a clean reference');
  const first=await save(p);assert(first.length>1024*1024);
  assert.deepEqual(JSON.parse(first).project,data.project);
  const secondPage=await open();await pick(secondPage,first);
  const second=await save(secondPage);
  assert.deepEqual(clean(JSON.parse(first)),clean(JSON.parse(second)),'archive round trip');
  assert.deepEqual(errors,[]);
  console.log('PASS approved replacement, fresh profile file reopen and second download',first.length,'bytes',data.project.world.entities.length,'records, all domains and workspace equal except savedAt');
 }finally{await browser.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1200));process.exitCode=1});
