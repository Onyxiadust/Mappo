'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),previewBrowser=require('../../scripts/development/preview-browser.cjs');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,...options]=process.argv.slice(2);
const allowed=['--current','--large'];
assert(options.every(key=>allowed.includes(key))&&new Set(options).size===options.length);
const pin=options.includes('--current')?require('../../scripts/development/current-preview.cjs').currentPreview().reference:require('./reference.json');
assert.equal(sha(fs.readFileSync(file)),pin.sha256);
async function exercise(journey){
 const browser=await previewBrowser.launch(engine);
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 p.setDefaultTimeout(60000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const large=options.includes('--large');
 await p.addInitScript(()=>{
  window.jobs=[];
  window.Worker=class extends Worker{
   constructor(...args){
    super(...args);
    this.addEventListener('message',({data:d})=>{
     if(d.streetSurvey&&d.plan)window.ready=d.plan.chosen.length;
     if(d.id&&d.result?.city&&d.metrics)window.trace=[d.result.streets,d.metrics.admissions,Math.round(d.metrics.total)];
    });
   }
   postMessage(d,...rest){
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
 const slider=studio.locator('#earth-local-roads');
 const sketch=studio.locator('#earth-street-sketch');
 const apply=studio.locator('#earth-local-apply');
 const image=async()=>{
  // Compare settled artwork. A projected preview can still be visible
  // while the exact detail frame is being prepared.
  await studio.locator('#earth-map[aria-busy="true"]').waitFor({state:'detached'});
  return sha(await map.evaluate(e=>e.toDataURL()));
 };
 const set=async v=>{
  const result=await slider.evaluate(async(e,v)=>{
   const start=performance.now(),root=e.getRootNode();
   e.value=String(v);
   for(const type of ['input','change'])e.dispatchEvent(new Event(type,{bubbles:true}));
   const handler=performance.now()-start;
   const btn=root.querySelector('#earth-local-apply');
   do{await new Promise(r=>requestAnimationFrame(r));}while(!['Apply preview','Preview unavailable'].includes(btn.textContent)&&performance.now()-start<20000);
   return [Math.round(handler),Math.round(performance.now()-start),btn.textContent,root.querySelector('#earth-local-status').textContent,window.jobs,window.trace];
  },v);
  console.log('Value',v,JSON.stringify(result));assert.equal(result[2],'Apply preview');
 };
 await set(55);
 if(!large)assert.deepEqual(await p.evaluate(()=>jobs),[]);
 const low=await image();
 await slider.evaluate(e=>{
  const root=e.getRootNode(),sketch=root.querySelector('#earth-street-sketch');
  e.addEventListener('input',()=>{
   const start=performance.now();
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!sketch.hidden)(window.visibleSketch??=[]).push(Math.round(performance.now()-start));
   }));
  });
 });
 await slider.scrollIntoViewIfNeeded();
 const box=await slider.boundingBox();
 const move=t=>p.mouse.move(box.x+t*box.width,box.y+box.height/2);
 await move(.55);await p.mouse.down();
 await move(.75);
 await sketch.waitFor({state:'visible',timeout:2500});
 const sketch1=await sketch.evaluate(e=>e.toDataURL());
 await move(.999);
 await p.waitForTimeout(190);
 assert.notEqual(await sketch.evaluate(e=>e.toDataURL()),sketch1);
 assert.equal(await slider.inputValue(),'100');
 assert.deepEqual(await p.evaluate(()=>jobs),large?[55]:[]);
 assert(await apply.isDisabled());
 console.log('Visible sketch after input (ms)',await p.evaluate(()=>window.visibleSketch));
 const start=Date.now();
 await p.mouse.up();
 await apply.filter({hasText:'Apply preview'}).waitFor({timeout:20000});
 console.log('Release',Date.now()-start,await p.evaluate(()=>[jobs,trace]));
 assert.deepEqual(await p.evaluate(()=>jobs),large?[55,100]:[100]);
 assert(await sketch.isHidden());
 const high=await image();
 assert.notEqual(low,high);
 if(!large){
  await set(99);
  assert.equal(await image(),high);
  await set(0);
  assert.notEqual(await image(),high);
  await set(99);
  assert.equal(await image(),high);
  assert.deepEqual(await p.evaluate(()=>jobs),[100,0]);
 }
 const compare=studio.locator('#earth-local-compare');
 await compare.click();assert.notEqual(await image(),high);
 await compare.click();assert.equal(await image(),high);
 let exact=high;
 if(large&&options.includes('--current')){
  // Current capitals return a viewport-sized preview and Apply uses the
  // worker's padded detail image. Re-render the proposal at the same pixel
  // grid as Apply. Keep the original comparison above and require both
  // unmodified views to survive a compare round trip byte for byte.
  const width=await map.evaluate(c=>c.width);
  for(const delta of [-2,0]){
   await p.setViewportSize({width:1366+delta,height:768});
   await studio.locator('#earth-map[width="'+(width+2*delta)+'"]:not([aria-busy="true"])').waitFor();
  }
  exact=await image();
  assert.notEqual(exact,low);
  await compare.click();assert.notEqual(await image(),exact);
  await compare.click();assert.equal(await image(),exact);
 }
 await apply.click();
 assert.equal(await slider.inputValue(),large?'100':'99');
 assert.equal(await image(),exact);
 await studio.locator('#earth-local-close').click();
 if(journey==='handoff'){
  await studio.locator('#earth-use').click();
  if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
  await studio.waitFor({state:'hidden'});
  const roads=await p.evaluate(()=>{
   const text=Mappo.world.exportArchive(),world=JSON.parse(text).project.world;
   const id=world.entities.find(e=>e.kind==='building').id,e=Mappo.edit;
   const r=e.preview({operation:'building-label',targetId:id,label:'Street check'});
   e.apply(r.reviewId,[id]);e.undo();e.redo();e.undo();
   Mappo.world.importArchive({text,replace:true});
   if(JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world)!==JSON.stringify(world))throw Error('World changed on reopen');
   return world.entities.filter(e=>e.kind==='road').length;
  });
  // Current survey totals were independently checked on RST-14C.
  assert.equal(roads,options.includes('--current')?(large?268:45):(large?131:39));
  console.log('PASS Use world, edit, undo/redo, save and reopen',roads);
 }else{
  await studio.locator('#earth-undo-boundary').click();
  assert.deepEqual(await homes(),original);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS',engine,browser.version(),journey,large?'capital':'village','drag sketch, one job, compare and apply');
 }finally{await browser.close()}
}
(async()=>{
 // Each journey starts with its own browser, Studio and worker history.
 await exercise('undo');
 await exercise('handoff');
})().catch(e=>{console.error(e);process.exitCode=1});
