// node --expose-internals tests/batch04/browser.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {opened,sha}=require('../rco01/common.cjs');
const {pathToFileURL}=require('node:url');
const [file,pin,engine]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
assert(['firefox','chromium'].includes(engine));
(async()=>{
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config);
 const errors=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:800}});
  page.setDefaultTimeout(50000);
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('dialog',async d=>{console.log(d.message());await d.accept()});
  const sel=k=>page.locator('#earth-'+k),btn=k=>sel(k).click();
  const ready=()=>sel('use:enabled').waitFor({state:'visible',timeout:90000});
  const open=async()=>{
   await page.goto(pathToFileURL(input.path).href);
   await page.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
   await page.locator('#nw-startup').waitFor({state:'detached'});
   await page.locator('#nw-generation-studio').click();
  };
  const pick=async(x,y)=>{
   if(await sel('local-close').isVisible())await btn('local-close');
   await btn('fit');
   const at=await sel('map').evaluate((c,[x,y])=>{
    const r=c.getBoundingClientRect(),z=Math.min((c.width-64)/1200,(c.height-64)/960);
    return [r.left+r.width*(.5+x*z/c.width),r.top+r.height*(.5-y*z/c.height)];
   },[x,y]);
   await page.mouse.click(...at);
  };
  const apply=async()=>{
   await page.waitForFunction(()=>{
    const root=document.querySelector('#nw-studio div').shadowRoot;
    return /Apply preview|Preview unavailable/.test(root.getElementById('earth-local-apply').innerText);
   });
   assert.equal(await sel('local-apply').innerText(),'Apply preview',await sel('local-status').innerText());
   await btn('local-apply');await ready();
   console.log(await sel('undo-boundary').innerText(),await sel('wild-result').innerText());
  };
  const use=async()=>{
   if(await sel('local-close').isVisible())await btn('local-close');
   await ready();await btn('use');
   const discard=page.locator('#nw-replace-discard');
   if(await discard.isVisible())await discard.click();
   await page.locator('#nw-studio').waitFor({state:'hidden'});
  };
  console.log(engine,browser.version(),pin);
  const read=async(preview=false)=>page.evaluate(preview=>{
   const w=Mappo.world,text=w.getGenerationPreset();
   const c=JSON.parse(preview?w.previewLandscape({text}).archive:w.exportArchive()).canvas;
   return {text,coverage:c.groundCoverage,detail:c.groundDetail,density:c.decorationDensity,
    plants:c.decorations.filter(r=>['spruce','oak','shrub','birch'].includes(r.kind)).map(r=>[r.kind,r.x,r.y,r.turn,r.scale,r.size]).sort()};
  },preview);
  const mode=process.argv[5]??'all';
  assert(['all','edits','reset'].includes(mode));
  if(mode!=='reset'){
   await open();await ready();await sel('file').setInputFiles(require('./world42.cjs'));await ready();
   await pick(277.816,-368.003);await sel('lake-size').fill('90');await apply();
   await pick(-32,-92.3);await btn('road-tone-sand');await apply();
   await pick(-58.882,363.081);
   const previous=await sel('wild-result').innerText();
   await sel('forest-density').press('Home');await apply();
   assert.notEqual(previous,await sel('wild-result').innerText());
   if(await sel('local-close').isVisible())await btn('local-close');
   await btn('undo-boundary');await ready();
   assert.equal(await sel('wild-result').innerText(),previous);
   await use();
   assert((await read()).plants.length>0);
   console.log('Passed edits, Undo and Use world');
  }
  if(mode!=='edits')for(const density of [35,70]){
   await open();
   await sel('file').setInputFiles({name:'plateaus.mountain.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(require('./plateaus.json')))});
   await ready();
   if(density!==70){
    await btn('open-nature');
    await sel('decoration-density').fill(String(density));
    await sel('coverage').fill('60');
    await sel('verge').fill('65');
   }
   await use();
   const installed=await read();
   const recipe=JSON.parse(installed.text);
   assert.equal(recipe.form,'plateaus');assert.equal(recipe.width,720);
   assert.equal(installed.density,density);assert.equal(installed.coverage,density===70?75:60);
   if(density===35)assert.equal(installed.detail,65);
   assert(installed.plants.length>300);
   const digest=x=>sha(JSON.stringify(x));
   if(density===70)assert.equal(digest(await read(true)),digest(installed),'public preview');
   await page.evaluate(()=>{Mappo.world.reset({replace:true})});
   const reset=await read();
   console.log({density,installed:installed.plants.length,reset:reset.plants.length,resetDensity:reset.density});
   assert.equal(digest(reset),digest(installed),'reset');
   // Reset returns before the replacement camera has finished drawing.
   await page.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,mode);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
