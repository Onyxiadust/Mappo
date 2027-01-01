// Real navigation. Run with a disposable browser and the pinned offline file.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve,join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const [file,engine,mode]=process.argv.slice(2);
assert(process.argv.length===4||process.argv.length===5&&mode==='--current');
const pin=(mode?require('../../scripts/development/current-preview.cjs').currentPreview().reference:require('./reference.json')).sha256;
const check=()=>assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),pin);
check();
assert.equal(engine,'chromium');
const fixture=join(__dirname,'../batch04/plateaus.json');
(async()=>{
 const browser=await require('../../scripts/development/preview-browser.cjs').launch(engine);
 const errors=[];
 try{
  for(const [width,height,stay] of [[1280,800,false],[1440,900,true],[3440,1440,false]]){
   const p=await browser.newPage({offline:true,viewport:{width,height}});
   p.setDefaultTimeout(90000);
   const warnings=[];
   let accept=!stay;
   p.on('dialog',d=>{warnings.push(d.type());(accept?d.accept():d.dismiss()).catch(e=>errors.push(e.message))});
   p.on('crash',()=>errors.push('crashed'));
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   await p.addInitScript(()=>{
    window.cacheStarts=0;
    window.Worker=class extends Worker{
     constructor(url,config){
      super(url,config);
      if(config?.name==='Mappo Map Cache')window.cacheStarts++;
     }
    };
   });
   const ready=()=>p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&
    document.querySelector('#nw-map').dataset.rwPrimed==='true');
   await p.goto(pathToFileURL(resolve(file)).href);await ready();
   await p.locator('#nw-generation-studio').click();
   await p.locator('#earth-file').setInputFiles(fixture);
   await p.locator('#earth-use:enabled').click();
   const discard=p.locator('#nw-replace-discard');
   if(await discard.isVisible())await discard.click();
   await p.locator('#nw-studio').waitFor({state:'hidden'});
   const before=await p.evaluate(()=>{
    Mappo.world.reset({replace:true});
    return {starts:window.cacheStarts,ready:document.querySelector('#nw-map').dataset.rwReady};
   });
   // Deliberately do not wait for the camera between reset and navigation.
   if(stay){
    const sent=p.waitForEvent('dialog');
    await p.evaluate(()=>{location.reload()});
    await sent;
    await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true');
    const after=await p.evaluate(()=>[window.cacheStarts,document.querySelector('#nw-map').dataset.rwSource,
     JSON.parse(Mappo.world.getGenerationPreset()).form,JSON.parse(Mappo.world.exportArchive()).canvas.decorations.length]);
    assert.deepEqual(after.slice(0,3),[1,'worker','plateaus']);assert(after[3]>=988);
    accept=true;
   }
   await p.reload();await ready();
   assert.equal(await p.locator('#nw-map-name').textContent(),'High Pass');
   assert.deepEqual(warnings,Array(stay?2:1).fill('beforeunload'));
   assert.equal(before.ready,'false');assert.equal(before.starts,1);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({engine,version:browser.version(),pin,width,height,stay,before,warnings,ok:true}));
   await p.close();
  }
  check();assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
