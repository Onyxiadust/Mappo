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
 const large=false;
 await p.addInitScript(()=>{
  window.jobs=[];
  window.Worker=class extends Worker{
   constructor(...args){
    super(...args);
    this.addEventListener('message',({data:d})=>{
     if(d.result?.city?.expansion){
      window.growth=d.result.city.expansion;
      window.expected=JSON.parse(new TextDecoder().decode(d.result.city.bytes)).project.world;
     }
     if(d.streetSurvey&&d.plan)window.ready=d.plan.chosen.length;
     if(d.id&&d.result?.city&&d.metrics)window.trace=[d.result.streets,d.metrics.admissions,Math.round(d.metrics.total)];
    });
   }
   postMessage(d,...rest){
    if(d.request?.kind==="town-outline")jobs.push("boundary");if(d.view?.camera)window.cam=d.view.camera;
    if(d.request?.kind==='settlement')jobs.push(d.request.settings.roads);
    super.postMessage(d,...rest);
   }
  };
 });
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 await p.click('#nw-generation-studio');
 const studio=p.locator('#nw-studio'),map=studio.locator('#earth-map');
 const rec=structuredClone(require('../rdensity01/world.json'));
 if(!large){rec.width=360;rec.height=300;rec.regionPlan.count=6;}
 await studio.locator('#earth-file').setInputFiles({name:'preset.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rec))});
 await studio.locator('#earth-use:enabled').waitFor();
 const homes=()=>studio.locator('#earth-centers').evaluate(el=>Array.from(el.children,e=>e.textContent.match(/\d+ homes?/)[0]));
 const original=await homes();
 const position=await map.evaluate((c,large)=>{
  const z=Math.min((c.width-64)/(large?1200:360),(c.height-64)/(large?960:300));
  return {x:c.clientWidth/2+(large?448.5:30)*z*c.clientWidth/c.width,y:c.clientHeight/2-(large?260:84)*z*c.clientHeight/c.height};
 },large);
 await p.evaluate(()=>{
  const gen=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3726):gen(a);
 });
 await map.click({position});
 assert.equal(await studio.locator('#earth-local-title').textContent(),'Settlement '+(large?1:4));
 await p.waitForFunction(()=>window.ready>0,null,{timeout:6000});
 await studio.locator('#earth-local-close').click();
 const where=await map.evaluate(c=>{
  const r=c.getBoundingClientRect(),{x,y,zoom}=window.cam??{x:30,y:84,zoom:(Math.min(c.width,c.height)-64)/(2*23.046*1.12)};
  const z=zoom*r.width/c.width;
  return {cx:r.left+r.width/2+(15.5-x)*z,cy:r.top+r.height/2-(86-y)*zoom*r.height/c.height,z};
 });
 console.log(engine,where,await p.evaluate(()=>window.cam),original);
 const {cx,cy,z}=where;
 const message=studio.locator('#earth-message');
 await p.mouse.move(cx,cy);await p.mouse.down();
 await p.mouse.move(cx-39.5*z,cy,{steps:10});
 assert.deepEqual(await p.evaluate(()=>jobs),[]);
 const start=Date.now();
 await p.mouse.up();
 await p.waitForFunction(()=>window.growth,null,{timeout:12000}).catch(async e=>{console.log(await message.textContent(),await p.evaluate(()=>jobs));throw e});
 const undo=studio.locator('#earth-undo-boundary');
 await undo.waitFor();
 const grown=await homes(),result=await p.evaluate(()=>growth);
 console.log(engine,Date.now()-start,'ms',result,grown,await message.textContent());
 assert(result.homes>0);
 assert.equal(parseInt(grown[3]),parseInt(original[3])+result.homes);
 assert.deepEqual(await p.evaluate(()=>jobs),['boundary']);
 if(journey==='handoff'){
  await studio.locator('#earth-use').click();
  if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
  await studio.waitFor({state:'hidden'});
  const checked=await p.evaluate(()=>{
   const text=Mappo.world.exportArchive(),world=JSON.parse(text).project.world;
   if(JSON.stringify(world)!==JSON.stringify(window.expected))throw Error('Expansion changed on handoff');
   const id=world.entities.find(e=>e.kind==='building').id,e=Mappo.edit;
   const r=e.preview({operation:'building-label',targetId:id,label:'Expansion check'});
   e.apply(r.reviewId,[id]);e.undo();e.redo();e.undo();
   Mappo.world.importArchive({text,replace:true});
   return JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world)===JSON.stringify(world);
  });
  assert(checked);
  console.log('PASS Use world, edit, Undo/Redo, export and reopen');
 }else{
 await undo.click();
 assert.deepEqual(await homes(),original);
 assert(await undo.isHidden()||await undo.isDisabled());
 console.log('PASS one release, automatic growth, single undo');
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
