'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2);
assert.equal(sha(fs.readFileSync(file)),require('./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:860}});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const studio=p.locator('#nw-studio'),map=studio.locator('#earth-map');
  const snapshot=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project.world);
  const before=await snapshot();
  const open=async()=>{await p.click('#nw-generation-studio');await map.waitFor()};
  const close=studio.getByRole('button',{name:'Close Generation Studio',exact:true});
  const ready=()=>studio.locator('#earth-use:enabled').waitFor({timeout:90000});
  const layout=async(width,height)=>{
   await p.setViewportSize({width,height});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   assert.equal(await studio.locator('#earth-display,#earth-focus,#earth-population,#earth-population-reset,#earth-growth-hint,#studio-toggle').count(),0);
   assert.equal(await studio.locator('#earth-close').count(),1);
   assert.equal(await close.textContent(),'×');
   const [x,r,c,side,view,t]=await Promise.all([close,studio.locator('#earth-generate'),map,studio.locator('.side:visible'),studio.locator('.view'),studio.locator('.tools')].map(e=>e.boundingBox()));
   console.log(width,{x,r,c,side,view,t});
   assert(x.x>=r.x+r.width&&x.x+x.width<=width&&Math.abs((x.y+x.height/2)-(r.y+r.height/2))<=1);
   assert(side.width>180&&side.height>100&&c.height>100);
   assert.equal(t?.height??0,0);
   assert(Math.abs(c.y-view.y)<1);
  };
  await open();
  await ready();
  console.log(await studio.locator('#earth-message').textContent());
  const preset=async()=>{
   const pending=p.waitForEvent('download');
   await studio.locator('#earth-save').click();
   const download=await pending;
   return JSON.parse(fs.readFileSync(await download.path(),'utf8'));
  };
  const recipe=await preset();
  console.log('density',recipe.regionPlan.density);
  await layout(690,820);
  await layout(1366,860);
  await p.waitForTimeout(350);
  const town=await map.evaluate(canvas=>{
   const b=canvas.getBoundingClientRect(),label=canvas.getRootNode().getElementById('earth-selection');
   for(let y=12;y<b.height-12;y+=12)for(let x=12;x<b.width-12;x+=12){
    const clientX=Math.round(b.x+x),clientY=Math.round(b.y+y);
    canvas.dispatchEvent(new PointerEvent('pointermove',{clientX,clientY}));
    if(!label.hidden&&/^Settlement \d+ ·/.test(label.textContent))return {clientX,clientY,label:label.textContent};
   }
  });
  console.log(town);
  assert(town);
  await p.mouse.click(town.clientX,town.clientY);
  await studio.locator('#earth-local-name').waitFor();
  await studio.locator('#earth-local-close').click();
  recipe.regionPlan.density={0:82,1:13};
  await studio.locator('#earth-file').setInputFiles({name:'world.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(recipe))});
  await ready();
  assert.deepEqual((await preset()).regionPlan.density,recipe.regionPlan.density);
  console.log('PASS preset density round trip');
  await close.click();
  await studio.waitFor({state:'hidden'});
  assert.deepEqual(await snapshot(),before);
  await open();
  await close.focus();
  await p.keyboard.press('Enter');
  await studio.waitFor({state:'hidden'});
  assert.deepEqual(await snapshot(),before);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,'Studio controls, map selection, settings, close and reopen');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
