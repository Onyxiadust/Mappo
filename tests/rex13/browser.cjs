'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),previewBrowser=require('../../scripts/development/preview-browser.cjs');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,...options]=process.argv.slice(2);
const allowed=['--current'];
assert(options.every(key=>allowed.includes(key))&&new Set(options).size===options.length);
const pin=options.includes('--current')?require('../../scripts/development/current-preview.cjs').currentPreview().reference:require('./reference.json');
assert.equal(sha(fs.readFileSync(file)),pin.sha256);
async function exercise(journey){
 const browser=await previewBrowser.launch(engine);
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 p.setDefaultTimeout(60000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));

 await p.addInitScript(()=>{
  window.jobs=[];
  window.Worker=class extends Worker{
   constructor(...args){
    super(...args);
    this.addEventListener('message',({data:d})=>{
     if(d.result?.city&&d.result.streets!==undefined){
      const city=d.result.city;
      window.expected=JSON.parse(new TextDecoder().decode(city.bytes)).project.world;
      window.kept=[...city.rebuiltStreets.get(1)];
     }
    });
   }
   postMessage(d,...rest){
    if(d.request?.kind==='settlement'){
     jobs.push(d.request.preserve);
     window.before=JSON.parse(new TextDecoder().decode(d.request.source.bytes)).project.world;
     window.initial=[...d.request.source.streetGroups.get(1)];
    }
    super.postMessage(d,...rest);
   }
  };
 });
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 await p.click('#nw-generation-studio');
 const studio=p.locator('#nw-studio'),map=studio.locator('#earth-map');
 const rec=structuredClone(require('../rdensity01/world.json'));
 rec.width=600;rec.height=480;rec.regionPlan.count=2;rec.regionPlan.pin=[-174,-150];
 await studio.locator('#earth-file').setInputFiles({name:'preset.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rec))});
 await studio.locator('#earth-use:enabled').waitFor();
 const homes=()=>studio.locator('#earth-centers').evaluate(el=>Array.from(el.children,e=>e.textContent.match(/\d+ homes?/)[0]));

 const point=(x,y)=>map.evaluate((c,[x,y])=>{
  const z=Math.min((c.width-64)/600,(c.height-64)/480);
  return {x:c.clientWidth/2+x*z*c.clientWidth/c.width,y:c.clientHeight/2-y*z*c.clientHeight/c.height};
 },[x,y]);
 const interim=await homes();
 await p.evaluate(()=>{
  const gen=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3726):gen(a);
 });
 const undo=studio.locator('#earth-undo-boundary'),menu=studio.locator('#earth-regenerate');
 await studio.locator('#earth-fit').click();
 for(const q of [[-165,-163],[-182,-148],[-177,-157],[-148,-140]]){
  await map.click({button:'right',position:await point(...q)});
  if(await menu.isVisible()&&await menu.textContent()==='Regenerate settlement')break;
 }
 assert(await menu.isVisible());
 assert.equal(await menu.textContent(),'Regenerate settlement');
 await menu.click();
 const message=studio.locator('#earth-message');
 await message.filter({hasText:/new street segment|Settlement unchanged/}).waitFor({timeout:25000});
 console.log(engine,interim,await homes(),await message.textContent());
 assert.match(await message.textContent(),/^Settlement 1 .*new street segment/);
 assert.deepEqual(await p.evaluate(()=>jobs),[false]);
 const ramps=await p.evaluate(()=>{
  const links=(w,ids)=>w.entities.filter(e=>ids.includes(e.id)&&e.kind==='road'&&e.payload.class==='ramp').map(e=>e.id);
  const prior=links(before,initial),after=links(expected,kept);
  return [prior.length,after.length,prior.every(id=>after.includes(id))];
 });
 console.log('Initial and regenerated local ramps',ramps);
 assert(ramps[0]>=2&&ramps[1]>ramps[0]&&ramps[2]);
 if(journey==='handoff'){
  await studio.locator('#earth-use').click();
  if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
  await studio.waitFor({state:'hidden'});
  const checked=await p.evaluate(()=>{
   const text=Mappo.world.exportArchive(),world=JSON.parse(text).project.world;
   if(JSON.stringify(world)!==JSON.stringify(window.expected))throw Error('Regenerated world changed on handoff');
   const id=world.entities.find(e=>e.kind==='building').id,e=Mappo.edit;
   const r=e.preview({operation:'building-label',targetId:id,label:'Terrace check'});
   e.apply(r.reviewId,[id]);e.undo();e.redo();e.undo();
   Mappo.world.importArchive({text,replace:true});
   return JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world)===JSON.stringify(world);
  });
  assert(checked);
  console.log('PASS Use world, edit, Undo/Redo, export and reopen');
 }else{
 await undo.click();
 assert.deepEqual(await homes(),interim);
 console.log('PASS Undo regeneration');
 }
 assert.deepEqual(errors,[]);
 console.log('PASS',engine,browser.version(),journey);
 }finally{await browser.close()}
}
(async()=>{
 // Each journey starts with its own browser, Studio and worker history.
 await exercise('undo');
 await exercise('handoff');
})().catch(e=>{console.error(e);process.exitCode=1});
