// node --expose-internals tests/rw17/studio.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {opened}=require('../rco01/common.cjs');
const [file,hash,engine]=process.argv.slice(2);
assert.equal(process.argv.length,5);
assert(['firefox','chromium'].includes(engine));
const app=opened(file);
assert.equal(app.sha256,hash);

async function run(){
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config);
 const errors=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1600,height:1000}});
  page.setDefaultTimeout(45000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  const earth=id=>page.locator('#earth-'+id);
  // Let input handlers finish. The companion browser test exercises native reload dialogs.
  const guarded=()=>page.evaluate(async()=>{
   await new Promise(resolve=>setTimeout(resolve,0));
   return !window.dispatchEvent(new Event('beforeunload',{cancelable:true}));
  });
  const accepted=()=>page.evaluate(()=>({revision:Mappo.world.getSnapshot().revision,history:Mappo.edit.history()}));
  await page.goto(pathToFileURL(app.path).href);
  await page.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true',null,{timeout:60000});
  await page.locator('#nw-startup').waitFor({state:'detached'});
  const original=await accepted(),clean=await guarded();
  await page.locator('#nw-generation-studio').click();
  await earth('use:enabled').waitFor({state:'visible',timeout:100000});
  const opening=await guarded();
  await earth('file').setInputFiles(require('../batch04/world42.cjs'));
  await earth('use:enabled').waitFor({state:'visible',timeout:100000});
  assert.match(await earth('stats').textContent(),/\b538 buildings/);
  assert(await earth('undo-boundary').isHidden());
  const preview=await guarded();

  // Seed 42, Settlement 3. Apply only inside Studio, keeping the accepted map clean.
  await earth('fit').click();
  const position=await earth('map').evaluate(c=>{
   const z=Math.min((c.width-64)/1200,(c.height-64)/960);
   return {x:c.clientWidth*(.5-6.5*z/c.width),y:c.clientHeight*(.5+65*z/c.height)};
  });
  // Click the third settlement marker in the fitted seed 42 world.
  await earth('map').click({position});
  assert.equal(await earth('local-title').textContent(),'Settlement 3');
  await earth('local-density').fill('0');
  await earth('local-apply:enabled').waitFor({state:'visible'});
  await earth('local-apply').click();
  await earth('undo-boundary').waitFor({state:'visible'});
  assert.match(await earth('stats').textContent(),/\b353 settlement parcels · 3 rural · \b448 buildings/);
  const edited=await guarded();
  assert.deepEqual(await accepted(),original);
  await earth('undo-boundary').click();
  await earth('undo-boundary').waitFor({state:'hidden'});
  assert.match(await earth('stats').textContent(),/\b538 buildings/);
  const undone=await guarded();
  // Undo restored the loaded preset. That preset still differs from the
  // random opening, so closing must offer to discard it.
  const prompt=page.waitForEvent('dialog');
  const close=earth('close').click();
  const dialog=await prompt;
  assert.match(dialog.message(),/Discard your Generation Studio changes/);
  await dialog.accept();await close;
  await page.locator('#nw-studio').waitFor({state:'hidden'});
  const closed=await guarded();
  assert.deepEqual(await accepted(),original);
  const warnings={clean,opening,preview,edited,undone,closed};
  console.log(JSON.stringify({engine,id:'HIS-03',warnings,errors}));
  assert.deepEqual(errors,[]);
  assert.deepEqual(warnings,{clean:false,opening:false,preview:true,edited:true,undone:true,closed:false});
 }finally{await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
