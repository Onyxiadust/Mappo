'use strict';
const {readFileSync:read,writeFileSync:write,mkdirSync}=require('node:fs');
const {resolve,join}=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const previewBrowser=require('./browser.cjs');
const {control,trial}=require('../../rox/trial-lock.json');
const [folder,engine,mode,recording,sizeArg='1366x768',...other]=process.argv.slice(2);
assert.equal(other.length,0);
assert(['1366x768','1920x1080','2560x1080'].includes(sizeArg));
const [width,height]=sizeArg.split('x').map(Number);
const viewport={width,height};
const sha=data=>createHash('sha256').update(data).digest('hex');
const root=resolve(folder);
const out=resolve(recording);
const base=mode==='original';
assert(['js','rust','fallback','original'].includes(mode));
assert.equal(engine,'chromium','Chromium is required');
const editor=join(root,base?'Reference/MappoStudio-RST-17.html':'Editor/MappoStudio-ROX-01.html');
const before=join(root,'Maps/01 River crossing.mappo.json');
const after=join(root,'Maps/02 With bridge.mappo.json');
const first=JSON.parse(read(before)),second=JSON.parse(read(after));
assert.equal(sha(read(before)),'eaf5208a88bbf0b126610ed71f3551b96228dae5164060dcfb5c9fc8973524a4');
assert.equal(sha(read(after)),'260c3a344ee1e855128d545caec8d15c67e65b3777ce23731bfa61eb723203ac');
const fileHash=sha(read(editor));
assert.equal(fileHash,base?control.sha256:trial.sha256);
const river=first.project.world.entities.find(e=>e.payload?.waterKind==='river');
const extra=second.project.world.entities.filter(e=>!first.project.world.entities.some(old=>old.id===e.id));
assert.equal(extra.length,1);
assert.equal(extra[0].kind,'bridgeSpan');
assert(extra[0].id.endsWith(':8680'));
assert.equal(extra[0].payload.deckWidth,2.4);
assert.deepEqual(first.workspace.view,second.workspace.view);
const run=async()=>{
 mkdirSync(out,{recursive:true});
 const browser=await previewBrowser.launch(engine),url=pathToFileURL(editor).href+(base?'':'#rox='+mode);
 const errors=[],visits=[];
 const report={engine,version:browser.version(),mode,fileHash,viewport,extra:extra[0].id,visits};
 try{
   const p=await browser.newPage({offline:true,viewport,deviceScaleFactor:1,serviceWorkers:'block'});
   p.setDefaultTimeout(60000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push('external request')});
   p.on('websocket',()=>errors.push('socket'));
   const map=p.locator('#nw-map');
   const snapshot=async()=>JSON.parse(await p.evaluate(()=>Mappo.world.exportArchive()));
   const stats=async()=>p.evaluate(()=>globalThis.__ROX?.stats().operations.householdVacancy??null);
   async function open(file,doc,name){
     await p.goto('about:blank');
     await p.goto(url);
     await p.waitForFunction(()=>globalThis.Mappo&&!document.getElementById('nw-startup')&&document.getElementById('nw-map').dataset.rwPrimed==='true');
     if(!base)assert.equal(await p.evaluate(()=>globalThis.__ROX.mode),mode);
     await p.locator('#nw-open').setInputFiles(file);
     await p.waitForFunction(()=>!document.getElementById('nw-open').hasAttribute('aria-busy'));
     if(await p.locator('#nw-replace-discard').isVisible())await p.locator('#nw-replace-discard').click();
     await p.waitForFunction(id=>JSON.parse(Mappo.world.exportArchive()).project.world.entities.some(e=>e.id===id),river.id,{polling:450});
     await p.mouse.move(0,0);
     await p.waitForTimeout(900);
     const loaded=await snapshot();
     for(const field of ['project','palette','canvas','scatter','requiredDomains'])assert.deepEqual(loaded[field],doc[field],field);
     assert.deepEqual(loaded.workspace.view,doc.workspace.view);
     const pixels=await map.evaluate(c=>c.toDataURL('image/png'));
     const bytes=Buffer.from(pixels.split(',')[1],'base64');
     visits.push({name,fixture:sha(read(file)),png:sha(bytes),imageBytes:bytes.length});
     write(join(out,name+'.png'),bytes);
   }
   await open(before,first,'before');
   const box=await map.boundingBox(),cx=box.x+box.width/2,cy=box.y+box.height/2;
   await p.mouse.click(cx-32,cy+24);
   await p.getByRole('button',{name:'Edit banks',exact:true}).click();
   assert.equal(await p.locator('#nw-vertex-mode').inputValue(),'points');
   assert.equal(await p.locator('#nw-entity').inputValue(),river.id);
   await p.waitForTimeout(450);
   const start=await stats();
   const size=await map.evaluate(c=>[c.width,c.height]);
   await p.mouse.move(cx,cy);
   await p.mouse.down();
   for(let i=1;i<=12;i++){
     await p.mouse.move(cx+72*box.width/size[0]*i/12,cy-150*box.height/size[1]*i/12);
     await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r())));
   }
   await p.mouse.up();
   await p.waitForFunction(()=>document.getElementById('nw-status').textContent.includes('Review exact affected records'));
   const draft=await stats();
   if(!base){
     const delta=Object.fromEntries(['nativeBatches','nativePrepared','rust','js','fallback','errors','points','bytesIn','bytesOut'].map(k=>[k,draft[k]-start[k]]));
     assert.equal(delta.errors,0);
     assert.equal(delta.js,mode==='rust'?0:367);
     assert.equal(delta.fallback,mode==='fallback'?367:0);
     assert.equal(delta.rust,mode==='rust'?367:0);
     assert.equal(delta.nativeBatches,delta.rust);
     if(mode==='rust'){
       assert.equal(delta.nativePrepared,16);
       assert.equal(delta.points,21870);
     }
     report.batches=delta;
   }
   if(await p.locator('#nw-apply').isVisible())await p.locator('#nw-apply').click();
   else await p.getByRole('button',{name:'Apply',exact:true}).click();
   await p.waitForFunction(()=>Mappo.edit.history().undo===1);
   const changed=await snapshot();
   for(const field of ['project','palette','canvas','scatter','requiredDomains'])assert.deepEqual(changed[field],second[field],field);
   if(await p.locator('#nw-card-close').isVisible())await p.locator('#nw-card-close').click();
   await p.mouse.move(0,0);
   await p.waitForTimeout(1100);
   const save=async()=>{
     const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#nw-save').click()]);
     return read(await download.path());
   };
   // First prove precisely what changes with a real wall clock. Then pin
   // that one source of entropy for a distinct, exact whole-file check.
   const normal=await save();
   const observed=JSON.parse(normal);
   assert(Number.isFinite(Date.parse(observed.savedAt)));
   assert.deepEqual({...observed,savedAt:second.savedAt},second,'Only savedAt may depend on the wall clock');
   const restored=normal.toString('utf8').replace('"savedAt":"'+observed.savedAt+'"','"savedAt":"'+second.savedAt+'"');
   assert.equal(sha(restored),sha(read(after)),'Unexpected byte differences outside savedAt');
   report.wallClock={sha256:sha(normal),savedAt:observed.savedAt};
   await p.clock.setFixedTime(new Date(second.savedAt));
   const saved=await save();
   report.fixedTime=second.savedAt;
   report.saved=sha(saved);
   if(report.saved!==sha(read(after))) {
     write(join(out,'different-save.mappo.json'),saved);
     const observed=JSON.parse(saved);
     const keys=Object.keys(observed).filter(k=>JSON.stringify(observed[k])!==JSON.stringify(second[k]));
     console.error('Differing fields',keys);
     for(const key of keys)console.error(key,JSON.stringify(observed[key]).slice(0,275),JSON.stringify(second[key]).slice(0,275));
   }
   assert.equal(report.saved,sha(read(after)),'The edit did not reproduce the supplied save');
   await open(after,second,'after');
   assert.notEqual(visits[0].png,visits[1].png);
   assert.deepEqual(errors,[]);
   report.errors=errors;report.passed=true;
   write(join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
   console.log(JSON.stringify(report));
 }finally{await browser.close()}
};
run().catch(e=>{console.error(String(e.stack).slice(0,1400));process.exitCode=1});
