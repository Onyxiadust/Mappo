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
     if(d.result?.city?.expansion){
      window.growth=d.result.city.expansion;
      window.expected=JSON.parse(new TextDecoder().decode(d.result.city.bytes)).project.world;
     }
     if(d.streetSurvey&&d.plan)window.ready=d.plan.chosen.length;
     if(d.id&&d.result?.city&&d.metrics)window.trace=[d.result.streets,d.metrics.admissions,Math.round(d.metrics.total)];
    });
   }
   postMessage(d,...rest){
    if(d.request?.kind==="town-outline"){
     jobs.push("boundary");
     window.before=JSON.parse(new TextDecoder().decode(d.request.source.bytes)).project.world;
    }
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
 rec.width=360;rec.height=300;rec.regionPlan.count=6;
 await studio.locator('#earth-file').setInputFiles({name:'preset.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rec))});
 await studio.locator('#earth-use:enabled').waitFor();
 const homes=()=>studio.locator('#earth-centers').evaluate(el=>Array.from(el.children,e=>e.textContent.match(/\d+ homes?/)[0]));
 const original=await homes();
 const point=(x,y)=>map.evaluate((c,[x,y])=>{
  const z=Math.min((c.width-64)/360,(c.height-64)/300);
  return {x:c.clientWidth/2+x*z*c.clientWidth/c.width,y:c.clientHeight/2-y*z*c.clientHeight/c.height};
 },[x,y]);
 await map.click({position:await point(-157,-121)});
 assert.equal(await studio.locator('#earth-local-title').textContent(),'Settlement 6');
 await studio.locator('#earth-local-close').click();
 const undo=studio.locator('#earth-undo-boundary'),message=studio.locator('#earth-message');
 async function drag(from,to){
  await studio.locator('#earth-fit').click();
  const r=await map.boundingBox(),a=await point(...from),b=await point(...to);
  const count=await p.evaluate(()=>{window.growth=null;return jobs.length});
  await p.mouse.move(r.x+a.x,r.y+a.y);await p.mouse.down();
  await p.mouse.move(r.x+b.x,r.y+b.y,{steps:12});
  assert.equal(await p.evaluate(()=>jobs.length),count);
  await p.mouse.up();
  await p.waitForFunction(()=>window.growth,null,{timeout:18000}).catch(async e=>{console.log(await message.textContent(),await p.evaluate(()=>jobs));throw e});
  await undo.waitFor();
  console.log(engine,from,to,await p.evaluate(()=>growth),await message.textContent());
 }
 await drag([-137,-127.5],[-10,-130]);
 const interim=await homes();
 // Current survey retains the next town-outline vertex at (-142, -109.5).
 await drag(options.includes('--current')?[-142,-109.5]:[-137,-123],[-10,-75]);
 const grown=await homes(),result=await p.evaluate(()=>growth);
 assert(result.homes>0);
 assert.equal(parseInt(grown[5]),parseInt(interim[5])+result.homes);
 assert.deepEqual(await p.evaluate(()=>jobs),['boundary','boundary']);
 const ramps=await p.evaluate(()=>{
  const old=new Set(before.entities.map(e=>e.id));
  return expected.entities.filter(e=>!old.has(e.id)&&e.kind==='road'&&e.payload.class==='ramp').length;
 });
 console.log('New ramps',ramps);
 assert(ramps>=2);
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
 assert.deepEqual(await homes(),interim);
 await undo.click();
 assert.deepEqual(await homes(),original);
 assert(await undo.isHidden()||await undo.isDisabled());
 console.log('PASS one job per release and two separate undo steps');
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
