'use strict';
// Cancel at the start of handoff, before committing the prepared candidate.
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [file,engine='firefox']=process.argv.slice(2);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 console.log(engine,b.version(),sha(fs.readFileSync(file)));
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  p.setDefaultTimeout(90000);
  const faults=[];p.on('pageerror',e=>faults.push(e.message));p.on('crash',()=>faults.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.getElementById('nw-startup'));
  const state=()=>p.evaluate(()=>JSON.stringify([JSON.parse(Mappo.world.exportArchive()).project,Mappo.edit.history()]));
  const before=await state();
  await p.click('#nw-generation-studio');
  const recipe=structuredClone(require('../rdensity01/world.json'));
  recipe.width=360;recipe.height=300;recipe.regionPlan.count=6;
  const world={...recipe,formatVersion:32,characterBase:28,settlementCharacter:{seed:123,locked:true}};
  await p.locator('#earth-file').setInputFiles({name:'small.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(world))});
  await p.locator('#earth-use:enabled').waitFor();
  const use=p.locator('#earth-use');
  const flags=await use.evaluate(btn=>{
   const get=name=>btn.getRootNode().getElementById('earth-'+name);
   btn.click();
   const result={label:get('progress-stage').innerText,busy:get('progress').parentElement.getAttribute('aria-busy'),
    estimate:get('progress-track').getAttribute('aria-valuenow'),visible:!get('progress').hidden};
   get('cancel').click();
   return {...result,cleared:get('progress').hidden&&!get('progress').parentElement.hasAttribute('aria-busy')};
  });
  assert.deepEqual(flags,{label:'Preparing your map',busy:'true',estimate:null,visible:true,cleared:true});
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(done,20)))));
  assert(!await p.locator('#nw-replace').isVisible());
  assert.match(await p.locator('#earth-message').innerText(),/Opening cancelled/);
  assert.equal(await state(),before);
  console.log('PASS preparing stage, no invented estimate, cancellation leaves the editor and history intact');
  await use.click();
  await p.locator('#nw-studio').waitFor({state:'hidden'});
  assert.notEqual(await state(),before);assert.deepEqual(faults,[]);
  console.log('PASS same preview can be used after cancellation');
 }finally{await b.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
