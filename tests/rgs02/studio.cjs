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
  let before=await snapshot();
  const open=async()=>{await p.click('#nw-generation-studio');await map.waitFor()};
  const close=studio.getByRole('button',{name:'Close Generation Studio',exact:true});
  const ready=async()=>{await studio.locator('#earth-use:enabled,#studio-feedback:visible,#earth-stats:text-is("Preview out of date")').first().waitFor({timeout:90000});assert(await studio.locator('#earth-use').isEnabled(),await studio.locator('#earth-message').textContent());};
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
  const el=id=>studio.locator('#earth-'+id);
  const names=['seed','water-seed','region-seed','street-seed','parcel-seed','building-seed','wild-seed'];
  const values=()=>el('page-seeds').locator('input[type=number]:visible').evaluateAll(fields=>fields.map(f=>f.valueAsNumber));
  const seeds=r=>[r.seed,r.water.seed,r.regionPlan.seed,r.regionPlan.streetSeed,r.regionPlan.parcelSeed,r.regionPlan.buildingSeed,r.wild.seed];
  const first=await preset();
  const pixels=async()=>sha(Buffer.from(await map.evaluate(c=>c.toDataURL())));
  const initial=await pixels();
  console.log('Opening',seeds(first),initial);
  assert.equal(await studio.locator('#earth-open-advanced,#earth-page-advanced,#earth-sculpt,#earth-grade-goal,#earth-contour,#earth-protect,#earth-grove,#earth-grove-roll,#earth-grove-reset').count(),0);
  await el('open-nature').click();
  assert(await el('cover').isVisible());
  await el('quick').click();
  await el('open-seeds').click();
  assert.deepEqual(await values(),seeds(first));
  for(const id of names){
   assert.equal(await studio.locator('#earth-'+id).count(),1);
   assert(await el(id).isEditable());
  }
  assert.equal(await el('page-seeds').locator('button:visible').count(),7);
  assert(await el('page-seeds').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  console.log('PASS unified seeds and removed controls');
  const load=async recipe=>{
   await el('file').setInputFiles({name:'world.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(recipe))});
   await ready();
  };
  // Every accepted world gets a fresh namespace, which also varies surface
  // textures. Compare all generated geometry with local entity references.
  const accept=async()=>{
   await el('use').click({timeout:60000});
   if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard',{timeout:60000});
   await studio.waitFor({state:'hidden',timeout:60000});
   const world=await snapshot();
   assert.notEqual(world.id,before.id);
   const keys=new Map(world.entities.map((e,i)=>[e.id,i]));
   const rows=world.entities.map(e=>JSON.stringify([e.kind,e.geometry],(k,v)=>keys.has(v)?keys.get(v):v));
   assert(rows.length>0);
   console.log('Geometry',rows.length,sha(Buffer.from(JSON.stringify(rows))));
   before=world;
   return rows;
  };
  const geometry=await accept();
  await open();
  await load(first);
  assert.deepEqual(await preset(),first);
  assert.deepEqual(await accept(),geometry);
  console.log('PASS preset replay, identical generated geometry');
  await open();
  await ready();
  const second=await preset(),after=await pixels();
  console.log('Reopening',seeds(second),after);
  assert.notEqual(initial,after);
  assert(seeds(first).every((n,i)=>n!==seeds(second)[i]));
  assert.deepEqual(await snapshot(),before);
  await el('open-seeds').click();
  for(const id of ['lock','water-lock','region-lock'])await el(id).check();
  for(const id of names.slice(0,3))assert(await el(id).isDisabled());
  const previous=await values();
  await el('generate').click();
  const rolled=await values();
  assert.deepEqual(rolled.slice(0,3),previous.slice(0,3));
  assert(rolled.slice(3).every((v,i)=>v!==previous[i+3]));
  await el('reset').click();
  await el('open-seeds').click();
  await ready();
  assert.deepEqual(await values(),previous);
  assert.deepEqual(await preset(),second);
  console.log('PASS random maps, locks, reroll, reset');
  const manual=[0,4294967295,101,102,103,104,105];
  await el('page-seeds').evaluate((e,{names,manual})=>{
   for(const i of [2,3,4,5,6,1,0]){
    const input=e.querySelector('#earth-'+names[i]);
    input.value=manual[i];input.dispatchEvent(new Event('input',{bubbles:true}));
   }
  },{names,manual});
  await ready();
  assert.deepEqual(seeds(await preset()),manual);
  await el('wild-roll').click();
  const single=await values();
  assert.deepEqual(single.slice(0,6),manual.slice(0,6));
  assert.notEqual(single[6],manual[6]);
  console.log('PASS seven edits, seed bounds, countryside reroll');
  const recipe=structuredClone(first);
  recipe.seed=recipe.water.seed=recipe.regionPlan.seed=recipe.regionPlan.streetSeed=recipe.regionPlan.parcelSeed=recipe.regionPlan.buildingSeed=recipe.wild.seed=42;
  recipe.regionPlan.density={0:82,1:13};
  recipe.sculptBase=28;recipe.formatVersion=29;
  recipe.sculpt={grade:6,water:false,area:0,height:0,protect:[],groves:{w1:182}};
  await load(recipe);
  const preserved=await preset();
  assert.deepEqual(preserved.regionPlan.density,recipe.regionPlan.density);
  assert.deepEqual(preserved.sculpt,recipe.sculpt);
  console.log('PASS legacy preset round trip');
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
