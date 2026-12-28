'use strict';
// Use ordinary editor controls. Delay a file read and a PNG callback to exercise
// races without depending on the speed of a particular machine.
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [file,engine='firefox']=process.argv.slice(2);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 console.log(engine,b.version(),sha(fs.readFileSync(file)));
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  p.setDefaultTimeout(20000);
  await p.addInitScript(()=>{
   window.steps=[];
   new MutationObserver(rows=>{
    for(const row of rows)if(['nw-startup-status','nw-operation-label','nw-png-status'].includes(row.target.id)){
     for(const n of row.addedNodes)steps.push(n.textContent);
    }
   }).observe(document,{childList:true,subtree:true});
  });
  const id=name=>p.locator('#nw-'+name),click=name=>id(name).click();
  const payload=text=>({name:'sample.json',mimeType:'application/json',buffer:Buffer.from(text)});
  const state=()=>p.evaluate(()=>JSON.stringify([JSON.parse(Mappo.world.exportArchive()).project,Mappo.edit.history()]));
  const idle=()=>p.waitForFunction(()=>!document.getElementById('nw-open').hasAttribute('aria-busy'));
  const visit=async()=>{
   await p.goto(pathToFileURL(file).href);
   await p.waitForFunction(()=>window.Mappo&&!document.getElementById('nw-startup'));
  };
  await visit();
  const steps=await p.evaluate(()=>steps.filter(s=>s.startsWith('Step ')));
  assert.deepEqual(steps.map(s=>s.slice(0,11)),['Step 1 of 3','Step 2 of 3','Step 3 of 3']);
  console.log('PASS',steps.join(' / '));
  const initial=await state();
  await p.evaluate(()=>{
   const picker=document.getElementById('nw-open'),bag=new DataTransfer();
   bag.items.add(new File(['{}'],'late.json'));picker.files=bag.files;
   Object.defineProperty(picker.files[0],'arrayBuffer',{value:()=>new Promise(resolve=>{window.finishRead=()=>resolve(new ArrayBuffer(0))})});
   picker.dispatchEvent(new Event('change',{bubbles:true}));
  });
  assert(await id('operation').isVisible());
  assert.match(await id('operation').innerText(),/Reading map/);
  const old=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));old.project.schemaVersion=11;
  for(const [text,expected] of [[JSON.stringify(old),/Schema 12/],['{',/finished downloading/],['',/empty/],['{"format":"mappo-mountain-preset"}',/Generation Studio/]]){
   await id('open').setInputFiles(payload(text));await idle();
   assert(!await id('operation').isVisible());
   assert.match(await id('feedback').innerText(),expected);
   assert(await id('blocked-banner').isVisible());
   assert.match(await id('blocked-banner').innerText(),expected);
   assert(!await id('blocked-banner').locator('button').isVisible());
   assert.equal(await state(),initial);
  }
  await p.evaluate(()=>finishRead());
  assert.match(await id('feedback').innerText(),/Generation Studio/);
  assert((await p.evaluate(()=>steps)).includes('Checking the map…'));
  console.log('PASS stale read, empty, malformed, wrong type and incompatible schema. Map and history intact');
  await visit();
  const before=await state();
  await p.evaluate(()=>{
   const proto=HTMLCanvasElement.prototype,encode=proto.toBlob;
   proto.toBlob=function(done,...args){
    if(this.id==='nw-png-preview'&&!window.oldEncode){window.oldEncode=done;return;}
    return encode.call(this,done,...args);
   };
  });
  const png=async()=>{await click('file');await click('file-png-open')};
  await png();
  await p.waitForFunction(()=>window.oldEncode!==undefined);
  assert(await id('png-progress').isVisible()&&await id('png-save').isDisabled());
  assert.match(await id('png-status').innerText(),/Creating the PNG/);
  await click('png-close');await id('png-dialog').waitFor({state:'hidden'});
  await png();
  await id('png-width').fill('63');await click('png-render');
  await p.waitForFunction(()=>document.querySelector('#nw-png-status').dataset.error==='true');
  assert.match(await id('png-status').innerText(),/64 to 4,096/);
  assert(await id('png-save').isDisabled()&&!await id('png-progress').isVisible());
  await id('png-width').fill('400');await id('png-height').fill('300');await click('png-render');
  await p.locator('#nw-png-save:enabled').waitFor();
  await p.evaluate(()=>oldEncode(null));
  assert.match(await id('png-status').innerText(),/PNG ready · 400 × 300/);
  assert((await p.evaluate(()=>steps)).includes('Drawing the map for your PNG…'));
  assert(!await id('png-progress').isVisible());await click('png-close');
  assert.equal(await state(),before);
  console.log('PASS PNG stages, close during encoding, invalid size, successful retry, late callback ignored');
  await click('generation-studio');
  const load=p.locator('#earth-load'),note=p.locator('#studio-feedback');
  await p.locator('#earth-file').setInputFiles(payload('{"not":'));
  await note.waitFor();assert.match(await note.innerText(),/World preset/);
  assert.equal(await load.innerText(),'Load preset');assert(await load.isEnabled());
  assert(!await p.locator('#studio-earth').evaluate(e=>e.inert));
  assert.equal(await state(),before);
  console.log('PASS invalid preset feedback and restored controls');
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
