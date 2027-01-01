'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {launch}=require('./browser.cjs');
const {checkTownExamples}=require('../rst17/generation.cjs');
assert.equal(process.argv.length,4);
const [engine,file]=process.argv.slice(2);
(async()=>{
 const {browser}=await launch(engine,file);
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 p.setDefaultTimeout(60000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));

 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 const project=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project);
 const original=await project();
 await checkTownExamples(p);
 await p.click('#nw-generation-studio');
 const studio=p.locator('#nw-studio'),map=studio.locator('#earth-map');
 const rec=structuredClone(require('../rdensity01/world.json'));
 rec.width=600;rec.height=480;rec.regionPlan.count=2;rec.regionPlan.pin=[-174,-150];
 await studio.locator('#earth-file').setInputFiles({name:'preset.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rec))});
 await studio.locator('#earth-use:enabled').waitFor();

 const point=(x,y)=>map.evaluate((c,[x,y])=>{
  const z=Math.min((c.width-64)/600,(c.height-64)/480);
  return {x:c.clientWidth/2+x*z*c.clientWidth/c.width,y:c.clientHeight/2-y*z*c.clientHeight/c.height};
 },[x,y]);

 await p.evaluate(()=>{
  const gen=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3726):gen(a);
 });

 async function inspectSecond(){
  await studio.locator('#earth-fit').click();
  await map.click({position:await point(-186,138)});
  assert.equal(await studio.locator('#earth-local-title').textContent(),'Settlement 2');
 }
 await inspectSecond();

 const apply=studio.locator('#earth-local-apply');
 for(const key of ['density','roads']){
  const slider=studio.locator('#earth-local-'+key);
  await slider.evaluate(e=>{
   e.value='0';
   for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}));
  });
  await apply.filter({hasText:/Apply preview|Preview unavailable/}).waitFor({timeout:20000});
  assert.equal(await apply.textContent(),'Apply preview');
  await apply.click();
  assert.equal(await slider.inputValue(),'0');
  assert.equal(await studio.locator('#earth-local-density').inputValue(),'0');
  assert.equal(await studio.locator('#earth-local-roads').inputValue(),key==='density'?'50':'0');
 }
 await studio.locator('#earth-local-close').click();
 const undo=studio.locator('#earth-undo-boundary'),rough=studio.locator('#earth-roughness');
 const prompts=[];
 let consent=false;
 p.on('dialog',async d=>{prompts.push(d.message());if(consent)await d.accept();else await d.dismiss();});
 const check=async n=>{
  await studio.locator('#earth-use:enabled').waitFor();
  assert.equal(prompts.length,n);
  assert.deepEqual(await project(),original);
  assert.match(prompts.at(-1),/local edits and their Undo history/);
  assert.equal(await rough.inputValue(),'55');
  assert(await undo.isVisible()&&await undo.isEnabled());
 };
 const change=cancel=>rough.evaluate((field,cancel)=>{
  for(const value of ['56','57','56']){
   field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));
  }
  field.dispatchEvent(new Event('change',{bubbles:true}));
  if(cancel)field.getRootNode().getElementById('earth-cancel').click();
 },cancel);
 await change(false);await check(1);
 await studio.locator('#earth-reset').click();await check(2);
 await studio.locator('#earth-generate').click();await check(3);
 await studio.locator('#earth-file').setInputFiles({name:'other.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...rec,roughness:63}))});
 await studio.locator('#earth-load:enabled').waitFor();await check(4);
 consent=true;
 await change(true);await check(5);
 await studio.locator('#earth-seed').evaluate(e=>{e.value='-1';e.dispatchEvent(new Event('input',{bubbles:true}));});
 await studio.locator('#earth-resume').click();await check(6);
 await inspectSecond();
 assert.equal(await studio.locator('#earth-local-density').inputValue(),'0');
 assert.equal(await studio.locator('#earth-local-roads').inputValue(),'0');
 await studio.locator('#earth-local-close').click();
 await undo.click();
 assert(await undo.isVisible());
 await studio.locator('#earth-reset').click();
 await studio.locator('#earth-use:enabled').waitFor();
 assert.equal(prompts.length,7);
 assert.equal(await rough.inputValue(),'55');
 assert(await undo.isHidden());
 assert.deepEqual(await project(),original);
 assert.deepEqual(errors,[]);
 console.log('PASS',engine,'Studio protects edits and Undo through declined, cancelled and failed replacements. Confirmed reset clears history.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
