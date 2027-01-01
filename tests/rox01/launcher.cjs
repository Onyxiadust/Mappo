'use strict';
const {readFileSync:read,mkdirSync,writeFileSync:write}=require('node:fs');
const {join,resolve}=require('node:path');
const {createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const previewBrowser=require('./browser.cjs');
const {control,trial}=require('../../rox/trial-lock.json');
const assert=require('node:assert/strict');
const [dir,engine,out,level='all',...other]=process.argv.slice(2);
assert.equal(other.length,0);
assert(['all','layout'].includes(level));
const root=resolve(dir),sha=data=>createHash('sha256').update(data).digest('hex');
assert.equal(engine,'chromium','Chromium is required');
const folder=resolve(out);
mkdirSync(folder,{recursive:true});
const url=pathToFileURL(join(root,'Open ROX.html')).href;
const candidate=join(root,'Editor/MappoStudio-ROX-01.html');
const reference=join(root,'Reference/MappoStudio-RST-17.html');
assert.equal(sha(read(candidate)),trial.sha256);
assert.equal(sha(read(reference)),control.sha256);
(async()=>{
 const b=await previewBrowser.launch(engine);
 const results={version:b.version(),engine,launcher:sha(read(join(root,'Open ROX.html'))),layout:[],opened:[],maps:[],errors:[]};
 try{
   const context=await b.newContext({offline:true,serviceWorkers:'block',viewport:{width:1366,height:900},deviceScaleFactor:1});
   const page=await context.newPage();
   const attach=p=>{
     p.setDefaultTimeout(60000);
     p.on('pageerror',e=>results.errors.push(e.message));
     p.on('websocket',()=>results.errors.push('Unexpected websocket'));
     p.on('console',m=>{if(m.type()==='error')results.errors.push(m.text().slice(0,201))});
   };
   attach(page);
   context.on('page',attach);
   context.on('request',r=>{if(!/^(file|blob|data|about):/.test(r.url()))results.errors.push('External request')});
   await page.goto(url);
   await page.waitForFunction(()=>Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0));
   for(const [width,height] of [[1366,900],[1024,768],[768,1024],[390,844],[320,720]]){
     await page.setViewportSize({width,height});
     const row=await page.evaluate(()=>({width:innerWidth,height:document.body.scrollHeight,
       overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
       linkCount:document.querySelectorAll('a.launch').length,route:getComputedStyle(document.querySelector('#route')).display}));
     assert.equal(row.overflow,0,'Overflow at '+width);
     assert.equal(row.linkCount,4);assert.equal(row.route,'none');
     results.layout.push(row);
     if([1366,390].includes(width))await page.screenshot({path:join(folder,'launch-'+width+'.png'),fullPage:true});
   }
   await page.setViewportSize({width:1366,height:900});
   const input=page.locator('#split'),pathButton=page.locator('#path');
   await input.focus();await input.press('End');assert.equal(await input.inputValue(),'100');
   await input.press('Home');assert.equal(await input.inputValue(),'0');
   await pathButton.click();assert.equal(await pathButton.getAttribute('aria-pressed'),'true');
   assert(await page.locator('#route').isVisible());
   assert.equal(await input.inputValue(),'37');
   await page.locator('#compare').screenshot({path:join(folder,'route.png')});
   await pathButton.click();
   const box=await input.boundingBox();
   await page.mouse.move(box.x+box.width*.37,box.y+box.height/2);await page.mouse.down();
   await page.mouse.move(box.x+box.width*.74,box.y+box.height/2,{steps:10});await page.mouse.up();
   assert(Math.abs(Number(await input.inputValue())-74)<=2);
   await page.locator('summary').click();
   assert(await page.locator('details[open]').isVisible());
   for(const a of await page.locator('a[download]').all()){
     const name=await a.getAttribute('download');
     assert(['01 River crossing.mappo.json','02 With bridge.mappo.json'].includes(name));
     assert.equal(await a.getAttribute('href'),'Maps/'+encodeURIComponent(name));
     results.maps.push({name,sha256:sha(read(join(root,'Maps',name)))});
   }
   if(level==='all'){
    for(const mode of ['rust','js','fallback','original']){
      // Wait for the launcher to regain focus after closing the previous tab.
      await page.bringToFront();
      await page.waitForFunction(()=>document.visibilityState==='visible'&&document.hasFocus());
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      console.log('Opening',mode);
      const [editor]=await Promise.all([context.waitForEvent('page',{timeout:60000}),page.locator('[data-mode='+mode+']').click()]);
      await editor.waitForFunction(()=>globalThis.Mappo&&!document.getElementById('nw-startup')&&document.getElementById('nw-map')?.dataset.rwPrimed==='true',undefined,{polling:250});
      const info=await editor.evaluate(()=>({mode:globalThis.__ROX?.mode??'original',opener:!!window.opener,wasm:globalThis.__ROX?.stats().wasmReady??false,loadError:Boolean(globalThis.__ROX?.stats().loadError)}));
      assert.equal(info.mode,mode);assert.equal(info.opener,false);assert.equal(info.wasm,mode==='rust');assert.equal(info.loadError,mode==='fallback');
      assert.equal(editor.url(),pathToFileURL(mode==='original'?reference:candidate).href+(mode==='original'?'':'#rox='+mode));
      results.opened.push(info);
      await editor.close();
    }
   }
   assert.deepEqual(results.errors,[]);
   results.passed=true;console.log(engine,'passed',results.layout.length,'viewports and',results.opened.length,'launches');
 }finally{write(join(folder,'launch.json'),JSON.stringify(results,null,2)+'\n');await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
