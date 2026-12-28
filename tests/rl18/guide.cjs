'use strict';
const assert = require('node:assert/strict');
const pw = require('playwright');
const {pathToFileURL} = require('node:url');
const {join} = require('node:path');
const [editor,guide,engine,output] = process.argv.slice(2);
(async()=>{
 const options = engine==='chromium' && process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {};
 const browser = await pw[engine].launch(options);
 try {
  const page = await browser.newPage({offline:true,viewport:{width:1366,height:800}});
  page.setDefaultTimeout(10000);
  const faults = [];
  page.on('pageerror',e=>faults.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())) faults.push(r.url())});
  await page.goto(pathToFileURL(editor).href);
  await page.waitForFunction(()=>window.Mappo && !document.querySelector('#nw-startup'));
  const labels = await page.evaluate(()=>['file-open','file-save','file-png-open','file-samples','report-bug',
   'recovery-restore','recovery-previous','recovery-clear','lag-export','lag-clear','generation-studio']
   .map(key=>document.getElementById('nw-'+key)?.textContent.trim()));
  assert(labels.every(Boolean),JSON.stringify(labels));
  assert(await page.isChecked('#nw-lag-enabled'));
  assert.equal(await page.inputValue('#nw-lag-threshold'),'50');
  for(const id of ['lag-intensive','recovery-enable','recovery-consent']) assert(!await page.isChecked('#nw-'+id));
  await page.goto(pathToFileURL(guide).href);
  const text = await page.locator('main').textContent();
  for(const label of labels.concat(['Attach map at last failure','Include failed actions','Copy error report','20 MiB','8,388,608','Schema 11','500 lag spikes'])) assert(text.includes(label),label);
  assert.equal(await page.locator('section').count(),4);
  assert.equal(await page.locator('script,iframe,form').count(),0);
  assert.equal(await page.locator('img').count(),4);
  await page.evaluate(()=>Promise.all(Array.from(document.images,img=>img.decode())));
  for(const [width,height] of [[1366,800],[390,844],[320,640]]){
   await page.setViewportSize({width,height});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(output) await page.screenshot({path:join(output,engine+'-'+width+'.png')});
   const links=page.locator('nav a');
   assert.equal(await links.count(),5);
   for(const link of await links.all()){
    const hash=await link.getAttribute('href');
    await link.click();
    await page.waitForFunction(h=>location.hash===h && document.querySelector(h)?.getBoundingClientRect().top>=0 &&
     document.querySelector(h).getBoundingClientRect().top<innerHeight,hash);
    await page.locator(hash.startsWith('#report')?'#privacy .back':hash+' .back').click();
    await page.waitForFunction(()=>location.hash==='#top' && scrollY===0);
   }
  }
  assert.deepEqual(faults,[]);
  console.log('PASS',engine,browser.version(),'offline editor labels and defaults, guide limits, 4 sample images, all links at 1366, 390 and 320 px, no HTTP or page errors');
 } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1});
