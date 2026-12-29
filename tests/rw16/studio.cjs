// node tests/rw16/studio.cjs HTML SHA256 firefox|chromium
// Drive the offline editor and its public controls. No private draft hooks.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const {opened}=require('../rco01/common.cjs');
const [file,expected,engine]=process.argv.slice(2);
assert.equal(process.argv.length,5);
assert(['chromium','firefox'].includes(engine));
const app=opened(file);
assert.equal(app.sha256,expected);
const failures=[],passed=[];
function report(id,evidence,ok){
 console.log(JSON.stringify({engine,id,ok,...evidence}));
 (ok?passed:failures).push(id);
}
async function run(){
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config);
 const errors=[];
 try{
  let page;
  const ui=id=>page.locator('#nw-'+id),earth=id=>page.locator('#earth-'+id);
  const download=async button=>{
   const [d]=await Promise.all([page.waitForEvent('download'),button.click()]);
   return JSON.parse(readFileSync(await d.path(),'utf8'));
  };
  const open=async(viewport={width:1600,height:1000})=>{
   // Discard the first editor's render surfaces before the startup test.
   if(page)await page.close();
   page=await browser.newPage({offline:true,acceptDownloads:true,viewport});
   page.setDefaultTimeout(45000);
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
   await page.goto(pathToFileURL(app.path).href);
   await page.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
   await ui('startup').waitFor({state:'detached'});
  };
  const snapshot=()=>page.evaluate(()=>({map:Mappo.world.getSnapshot(),history:Mappo.edit.history()}));
  const ready=()=>page.locator('#earth-use:enabled').waitFor({state:'visible',timeout:100000});
  const settled=()=>page.waitForFunction(()=>!document.querySelector('#nw-studio').firstElementChild.shadowRoot.querySelector('.stage[aria-busy=true]'),null,{timeout:100000});
  const draft=()=>ui('studio').evaluate(dialog=>{
   const root=dialog.firstElementChild.shadowRoot,get=id=>root.getElementById('earth-'+id);
   return {open:dialog.open,stage:get('build').value,stats:get('stats').textContent,legend:get('legend').textContent,
    undo:!!get('undo-boundary').offsetWidth,density:get('local-density').value,use:!get('use').disabled};
  });
  const edit=async()=>{
   await ready();
   assert.match((await draft()).stats,/\b538 buildings/);
   await earth('fit').click();
   const position=await earth('map').evaluate(c=>{
    const z=Math.min((c.width-64)/1200,(c.height-64)/960);
    return {x:c.clientWidth*(.5-6.5*z/c.width),y:c.clientHeight*(.5+65*z/c.height)};
   });
   // Click the third settlement marker in the fitted seed 42 world.
   await earth('map').click({position});
   assert.equal(await earth('local-title').textContent(),'Settlement 3');
   await earth('local-density').fill('0');
   await earth('local-apply:enabled').waitFor({state:'visible'});
   await earth('local-apply').click();
   assert(retained(await draft()),'Local regeneration must produce 448 buildings');
  };
  const retained=d=>d.open&&d.stage==='5'&&d.use&&d.undo&&d.density==='0'&&/\b353 settlement parcels · 3 rural · \b448 buildings/.test(d.stats);
  async function prompt(){
   await earth('use').click();
   await ui('replace').waitFor({state:'visible'});
  }
  async function undo(){
   await earth('undo-boundary').click();
   const result=await draft();
   assert.match(result.stats,/\b538 buildings/);
   assert(!result.undo);
  }
  await open();
  // A different, unsaved city forces explicit replacement consent.
  await page.evaluate(()=>Mappo.world.generate({preset:'small',seed:42,name:'Other city',replace:true}));
  const old=await snapshot(),archive=await page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
  await ui('generation-studio').click();
  await ready();await earth('file').setInputFiles(require('../batch04/world42.cjs'));
  await edit();
  const exits=[];
  for(const action of ['save','cancel','escape']){
   await prompt();
   if(action==='save'){
    const copy=await download(ui('replace-save'));
    assert.deepEqual(copy.project,archive.project);
    assert.deepEqual(copy.canvas,archive.canvas);
   }else if(action==='escape')await page.keyboard.press('Escape');
   else await ui('replace-cancel').click();
   await ui('replace').waitFor({state:'hidden'});
   assert.deepEqual(await snapshot(),old);
   const resumed=await draft();
   exits.push({action,...resumed});
   if(!retained(resumed)){
    // Continue collecting independent failures on an older build.
    if(!resumed.open)await ui('generation-studio').click();
    await ready();
    const reopened=await draft();
    exits.at(-1).reopened=reopened.stats;
    if(!retained(reopened))await edit();
    break;
   }
  }
  report('GEN-10',{exits},exits.length===3&&exits.every(retained));
  await earth('open-seeds').click();
  // RST-14A asks before replacing local edits. Playwright otherwise
  // dismisses the prompt and the invalid seed never reaches validation.
  async function replaceDraft(change){
   const prompts=[];
   const confirm=dialog=>{
    prompts.push([dialog.type(),dialog.message()]);
    return dialog.accept();
   };
   page.on('dialog',confirm);
   try{await change();}finally{page.off('dialog',confirm);}
   assert.equal(prompts.length,1);
   assert.equal(prompts[0][0],'confirm');
   assert.match(prompts[0][1],/local edits and their Undo history/);
  }
  await replaceDraft(()=>earth('building-seed').fill('4294967296'));
  await settled();
  const rejected=await earth('message').innerText(),unavailable=await earth('use').isDisabled();
  await replaceDraft(()=>earth('building-seed').fill('42'));
  await ready();
  const corrected=await draft();
  let resumed=null;
  if(retained(corrected)){
   await replaceDraft(()=>earth('parcel-seed').fill('4294967296'));
   await settled();
   assert.match(await earth('message').innerText(),/Restore last preview/);
   assert(await earth('parcel-seed').evaluate(f=>f.validity.rangeOverflow));
   await earth('resume').click();
   await ready();
   assert.equal(await earth('parcel-seed').inputValue(),'42');
   assert(await earth('resume').isHidden());
   resumed=await draft();
   await undo();
  }
  report('GEN-12',{rejected,unavailable,corrected,resumed},unavailable&&retained(corrected)&&retained(resumed));
  if(await earth('quick').isVisible())await earth('quick').click();
  await edit();
  await replaceDraft(()=>earth('build').selectOption('0'));
  await ready();
  const firstTerrain=await draft();
  if(firstTerrain.undo)await earth('undo-boundary').click();
  const terrain=await draft(),recipe=await download(earth('save'));
  const terrainOnly=!recipe.regionPlan&&!recipe.founding;
  if(terrainOnly){
   await earth('build').selectOption('5');
   await ready();
   assert.match((await draft()).stats,/\b538 buildings/);
   await earth('build').selectOption('0');
   await ready();
  }
  await prompt();
  assert.deepEqual(await snapshot(),old);
  await ui('replace-discard').click();
  await ui('studio').waitFor({state:'hidden'});
  const current=await snapshot(),entities=current.map.project.world.entities;
  const count=kind=>entities.filter(e=>e.kind===kind).length;
  const counts={buildings:count('building'),settlements:count('settlement')};
  const stageOK=!firstTerrain.undo&&terrain.stage==='0'&&/\b0 buildings/.test(terrain.legend)&&terrainOnly;
  report('GEN-09',{terrain,terrainOnly,...counts},stageOK&&!counts.buildings&&!counts.settlements&&current.map.revision!==old.map.revision);
  // Reroll immediately after opening, before the initial regional
  // worker has returned. Compare the controls with the downloaded recipe.
  await open({width:1280,height:800});
  const seeds=()=>ui('studio').evaluate(dialog=>{
   const root=dialog.firstElementChild.shadowRoot;
   return ['seed','water-seed','region-seed','street-seed','parcel-seed','building-seed']
    .map(id=>root.getElementById('earth-'+id).valueAsNumber);
  });
  const readRecipe=async()=>{
   const p=await download(earth('save'));
   return [p.seed,p.water.seed,p.regionPlan.seed,p.regionPlan.streetSeed,p.regionPlan.parcelSeed,p.regionPlan.buildingSeed];
  };
  async function reroll(lock=-1,opening=false){
   if(opening){
    await ui('generation-studio').click();
    assert(await earth('use').isDisabled(),'First reroll must happen before the initial preview completes');
   }
   const before=await seeds();
   await earth('generate').click();
   const assigned=await seeds();
   // The first two generations complete. For each lock, capture the actual
   // six assignments, then cancel to exercise restoration and lock retention.
   if(lock!==-1){
    // Exercise an active job. A visible Cancel can precede actual work.
    await page.locator('#earth-progress-track[aria-valuenow]:not([aria-valuenow="0"]):not([aria-valuenow="100"])')
     .waitFor({state:'visible'});
    await earth('cancel').click();
   }
   await ready();
   const completed=await seeds(),saved=await readRecipe();
   const accepted=lock===-1?assigned:before;
   const valid=assigned.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=4294967295&&
    (i===lock?v===before[i]:v!==before[i])&&accepted[i]===completed[i]&&accepted[i]===saved[i]);
   const evidence={lock,before,assigned,completed,saved,valid};
   console.log(JSON.stringify({engine,reroll:evidence}));
   return valid;
  }
  const rolls=[await reroll(-1,true),await reroll()];
  for(const [index,section,lock] of [[0,'seeds','lock'],[1,'seeds','water-lock'],[2,'seeds','region-lock']]){
   await earth('open-'+section).click();
   await earth(lock).check();
   rolls.push(await reroll(index));
   if(await earth('open-'+section).isVisible())await earth('open-'+section).click();
   assert(await earth(lock).isChecked());
   await earth(lock).uncheck();
   await earth('quick').click();
  }
  report('GEN-13',{rolls},rolls.every(Boolean));

  // Keep rerolls random, then isolate field validation and founding from
  // the terrain and water chosen by the final random roll.
  await earth('file').setInputFiles(require('../batch04/world42.cjs'));
  await ready();
  assert.match((await draft()).stats,/\b538 buildings/);
  const validation=[],guards=[];
  async function invalid(id,label,value='4294967296'){
   const field=earth(id),original=await field.inputValue();
   await field.fill(value);
   await settled();
   const message=await earth('message').innerText();
   const named=await field.evaluate((f,label)=>f.labels[0].textContent.toLowerCase().includes(label.toLowerCase()),label);
   const range=await field.evaluate(f=>!f.checkValidity()&&(f.validity.rangeUnderflow||f.validity.rangeOverflow&&f.min==='0'&&f.max==='4294967295'));
   validation.push({id,message,ok:named&&range&&await earth('use').isDisabled()&&await earth('save').isDisabled()});
   return async()=>{await field.fill(original);await ready();};
  }
  async function guard(id,lock,seed,roll,value,label){
   const field=earth(id),original=await field.inputValue(),prior=await earth(seed).inputValue();
   const beforeErrors=errors.length;
   if(label)await invalid(id,label,value);
   else{await field.fill(value);await settled();}
   const switchPage=!await earth(lock).isVisible();
   if(switchPage){
    if(await earth('quick').isVisible())await earth('quick').click();
    await earth('open-seeds').click();
   }
   await earth(lock).check();
   await earth(lock).uncheck();
   const disabled=await earth(roll).isDisabled(),globalOff=await earth('generate').isDisabled();
   // Dispatch once through the actual UI handler as a second line of defense.
   await earth(roll).dispatchEvent('click');
   const intact=await earth(seed).inputValue()===prior&&await field.inputValue()===value;
   if(switchPage){
    await earth('quick').click();
    if(id==='width')await earth('open-world').click();
   }
   await field.fill(original);
   await ready();
   const restored=await earth(roll).isEnabled();
   guards.push({id,disabled,globalOff,intact,restored,errors:errors.slice(beforeErrors)});
  }
  await earth('open-seeds').click();
  for(const [id,name] of [['region-seed','Plan'],['street-seed','Local street'],['parcel-seed','Parcel'],['building-seed','Building']]){
   const restore=await invalid(id,name+' seed');
   await restore();
  }
  await earth('quick').click();
  await guard('places','region-lock','region-seed','region-roll','0','Settlement count');
  await earth('open-seeds').click();
  const restoreWild=await invalid('wild-seed','Countryside seed');
  await restoreWild();
  await earth('quick').click();
  await earth('build').selectOption('0');
  await ready();
  await earth('open-seeds').click();
  const restoreLand=await invalid('seed','Land seed');
  await restoreLand();
  await earth('quick').click();await earth('open-world').click();
  await earth('size').selectOption('Custom');
  await ready();
  await guard('width','lock','seed','roll','239');
  await earth('quick').click();
  await earth('open-seeds').click();
  const restoreWater=await invalid('water-seed','Water seed');
  await restoreWater();
  await earth('quick').click();
  await earth('find').click();
  await earth('found').click();
  await ready();
  const restoreTown=await invalid('town-seed','Settlement seed');
  await restoreTown();
  await guard('homes','town-lock','town-seed','town-roll','0','Buildings');
  report('GEN-16',{guards},guards.every(g=>g.disabled&&g.globalOff&&g.intact&&g.restored&&!g.errors.length));
  report('GEN-20',{validation},validation.every(v=>v.ok));
  assert.deepEqual(errors,[]);
  assert.equal(passed.length+failures.length,6);
  assert.equal(opened(file).sha256,expected);
  assert.deepEqual(failures,[]);
  console.log(JSON.stringify({engine,version:browser.version(),sha256:expected,passed}));
 }finally{await browser.close();}
}
const timer=setTimeout(()=>{console.error(engine,'Studio deadline exceeded');process.exit(1);},720000);
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>clearTimeout(timer));
