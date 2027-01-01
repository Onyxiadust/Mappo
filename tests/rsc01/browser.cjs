'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),previewBrowser=require('../../scripts/development/preview-browser.cjs');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [engine,file,mode]=process.argv.slice(2);
assert(process.argv.length===4||process.argv.length===5&&mode==='--current');
const pin=mode?require('../../scripts/development/current-preview.cjs').currentPreview().reference:require('./reference.json');
assert.equal(sha(fs.readFileSync(file)),pin.sha256);
(async()=>{
 const b=await previewBrowser.launch(engine);
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:860}});
  const errors=[];
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  await p.addInitScript(()=>{
   window.log=[];
   window.Worker=class extends Worker{
    constructor(...args){
     super(...args);
     this.addEventListener('message',({data:d})=>{
      if(d.error)console.error(d.error);
      const c=d.result;
      if(!c?.summary?.buildings)return;
      window.last=c;
      log.push([...(c.settlementSettings?.values()??[])].map(({density,roads,commerce,wealth})=>[density,roads,commerce,wealth]));
     });
    }
   };
  });
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  await p.click('#nw-generation-studio');
  const studio=p.locator('#nw-studio'),el=id=>studio.locator('#earth-'+id);
  const fresh=await el('character-seed').inputValue();
  assert(/^\d+$/.test(fresh));
  const ready=async()=>{
   await studio.locator('#earth-use:enabled,#studio-feedback:visible,#earth-stats:text-is("Preview out of date")').first().waitFor({timeout:65000});
   assert(await el('use').isEnabled(),await el('message').textContent());
  };
  const load=async recipe=>{
   await el('file').setInputFiles({name:'world.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(recipe))});
   await ready();
  };
  const save=async()=>{
   const pending=p.waitForEvent('download');
   await el('save').click();
   return JSON.parse(fs.readFileSync(await (await pending).path(),'utf8'));
  };
  const base=structuredClone(require('../rdensity01/world.json'));
  base.width=360;base.height=300;base.regionPlan.count=6;
  await load(base);
  await el('open-seeds').click();
  const seed=el('character-seed');
  assert.equal(await seed.inputValue(),'');
  assert(await seed.isVisible());
  assert.equal((await save()).formatVersion,28);
  console.log('PASS fresh seed and legacy load');
  await seed.fill('123');await ready();
  const profiles=await p.evaluate(()=>log.at(-1));
  console.log(profiles);
  assert.equal(profiles.length,6);
  assert(await el('page-seeds').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await el('character-lock').check();
  assert(await seed.isDisabled());
  assert(await el('character-roll').isDisabled());
  const saved=await save();
  assert.equal(saved.formatVersion,32);
  assert.deepEqual(saved.settlementCharacter,{seed:123,locked:true});
  console.log('PASS character lock, save and layout');
  const inspected=await p.evaluate(saved=>{
   const api=Mappo.world,text=JSON.stringify(saved);
   const info=api.inspectLandscapePreset({text});
   const reject=fn=>{try{fn();return false;}catch{return true;}};
   const invalid=[{seed:1.2,locked:true},{seed:4294967296,locked:false},{seed:-1,locked:false},{seed:1,locked:0},{seed:2,locked:true,extra:3},null];
   const unlocked=JSON.stringify({...saved,settlementCharacter:{seed:123,locked:false}});
   const rerolled=api.rerollLandscapePreset({text:unlocked,layer:'character'}).preset;
   if(rerolled.settlementCharacter.seed===123||rerolled.regionPlan.seed!==saved.regionPlan.seed)throw Error('character reroll');
   return [api.getLandscapeContract().versions.at(-1),info.effectiveSeeds.character,
    reject(()=>api.rerollLandscapePreset({text,layer:'character'})),
    invalid.every(settlementCharacter=>reject(()=>api.inspectLandscapePreset({text:JSON.stringify({...saved,settlementCharacter})})))];
  },saved);
  assert.deepEqual(inspected,[32,123,true,true]);
  await el('character-lock').uncheck();
  await seed.fill('0');await ready();
  assert.notDeepEqual(await p.evaluate(()=>log.at(-1)),profiles);
  await load(saved);
  assert.deepEqual(await p.evaluate(()=>log.at(-1)),profiles);
  assert(await seed.isDisabled());
  assert.equal(await seed.inputValue(),'123');
  const position=await el('map').evaluate(c=>{
   const {x,y}=last.summary.regionPlan.centers[3],z=Math.min((c.width-64)/360,(c.height-64)/300);
   return {x:c.clientWidth/2+x*z*c.clientWidth/c.width,y:c.clientHeight/2-y*z*c.clientHeight/c.height};
  });
  await el('map').click({position});
  const values=async()=>Promise.all(['density','roads','commerce','wealth'].map(k=>el('local-'+k).evaluate(e=>e.valueAsNumber)));
  assert.deepEqual(await values(),profiles[3]);
  console.log('PASS preset validation, reload and town controls');
  {
   const range=el('local-wealth');
   await range.evaluate(e=>{
    e.value='78';
    for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}));
   });
   const apply=el('local-apply');
   await apply.filter({hasText:'Apply preview'}).click();
   assert.deepEqual(await values(),[...profiles[3].slice(0,3),78]);
   await el('local-reset').click();
   assert.deepEqual(await values(),profiles[3]);
   await apply.filter({hasText:'Apply preview'}).click();
   assert.deepEqual(await values(),profiles[3]);
   console.log('PASS manual wealth override and seeded defaults');
  }
  await el('local-close').click();
  {
   const result=await p.evaluate(saved=>{
    const api=Mappo.world,preview=api.previewLandscape({text:JSON.stringify(saved)});
    const w=JSON.parse(preview.archive).project.world;
    const counts=world=>['building','road','settlement'].map(k=>world.entities.filter(e=>e.kind===k).length);
    return [counts(w),counts(JSON.parse(new TextDecoder().decode(last.bytes)).project.world)];
   },saved);
   console.log('Public preview and Studio',result);
   assert.deepEqual(result[0],result[1]);
  }
  await el('use').click();
  if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
  await studio.waitFor({state:'hidden'});
  assert(await p.evaluate(()=>{
   const text=Mappo.world.exportArchive(),w=JSON.parse(text).project.world;
   Mappo.world.importArchive({text,replace:true});
   return JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world)===JSON.stringify(w);
  }));
  assert.deepEqual(errors,[]);
  console.log('PASS Use world and reopen',engine,b.version());
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
