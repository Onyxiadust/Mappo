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
     if(d.streetSurvey&&d.plan)window.ready=d.plan.character?.sites.length;
     if(d.id&&d.result?.city&&d.metrics)window.trace=[d.result.streets,d.metrics.admissions,Math.round(d.metrics.total)];
    });
   }
   postMessage(d,...rest){
    if(d.request?.kind==='settlement')jobs.push([d.request.settings.commerce,d.request.settings.wealth]);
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
  return {x:c.clientWidth/2+(large?448.5:-66)*z*c.clientWidth/c.width,y:c.clientHeight/2-(large?260:96)*z*c.clientHeight/c.height};
 },large);
 await p.evaluate(()=>{
  const gen=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3726):gen(a);
 });
 await map.click({position});
 assert.equal(await studio.locator('#earth-local-title').textContent(),'Settlement '+(1));
 await p.waitForFunction(()=>window.ready>0,null,{timeout:6000});
 const sketch=studio.locator('#earth-street-sketch'),apply=studio.locator('#earth-local-apply');
 const compare=studio.locator('#earth-local-compare');
 const image=async()=>{
  // Compare settled artwork. A projected preview can still be visible
  // while the exact detail frame is being prepared.
  await studio.locator('#earth-map[aria-busy="true"]').waitFor({state:'detached'});
  return sha(await map.evaluate(e=>e.toDataURL()));
 };
 const status=studio.locator('#earth-local-status');
 assert.equal(await studio.locator('#earth-local-farms').count(),0);
 const initial=await image();
 for(const [i,key] of ['commerce','wealth'].entries()){
  const slider=studio.locator('#earth-local-'+key);
  await slider.scrollIntoViewIfNeeded();
  const before=await image();
  await slider.evaluate(e=>{
   window.delay=[];
   e.addEventListener('input',()=>{
    const start=performance.now();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
     if(!e.getRootNode().querySelector('#earth-street-sketch').hidden)delay.push(Math.round(performance.now()-start));
    }));
   });
  });
  const box=await slider.boundingBox(),move=t=>p.mouse.move(box.x+box.width*t,box.y+box.height/2);
  await move(.5);await p.mouse.down();
  await move(.67);await sketch.waitFor({state:'visible',timeout:3000});
  const one=await sketch.evaluate(e=>e.toDataURL());
  await move(.999);await p.waitForTimeout(200);
  assert.notEqual(await sketch.evaluate(e=>e.toDataURL()),one);
  assert.equal(await slider.inputValue(),'100');
  assert.equal(await p.evaluate(()=>jobs.length),i);
  assert(await apply.isDisabled());
  console.log(key,'sketch',await status.textContent(),await p.evaluate(()=>delay));
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+key+'.png'});
  const t=Date.now();
  await p.mouse.up();
  await apply.filter({hasText:/Apply preview|Preview unavailable/}).waitFor({timeout:15000});
  console.log(key,'release',Date.now()-t,await status.textContent(),await p.evaluate(()=>jobs));
  assert.equal(await apply.textContent(),'Apply preview');
  assert(await sketch.isHidden());
  assert.equal(await p.evaluate(()=>jobs.length),i+1);
  const after=await image();assert.notEqual(after,before);
  await compare.click();assert.notEqual(after,await image());
  await compare.click();assert.equal(after,await image());
  await apply.click();
  assert.equal(await slider.inputValue(),'100');
  assert.deepEqual(await homes(),original);
 }
 await studio.locator('#earth-local-close').click();
 if(journey==='handoff'){
  await studio.locator('#earth-use').click();
  if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
  await studio.waitFor({state:'hidden'});
  const ok=await p.evaluate(()=>{
   const text=Mappo.world.exportArchive(),doc=JSON.parse(text);
   Mappo.world.importArchive({text,replace:true});
   const next=JSON.parse(Mappo.world.exportArchive());
   return JSON.stringify(next.project.world)===JSON.stringify(doc.project.world)&&JSON.stringify(next.canvas)===JSON.stringify(doc.canvas);
  });
  assert(ok);console.log('PASS editor handoff and archive round trip');
 }else{
  const undo=studio.locator('#earth-undo-boundary');
  await undo.click();await undo.click();assert.deepEqual(await homes(),original);
  assert(await undo.isHidden()||await undo.isDisabled());
  console.log('PASS undo both changes');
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
