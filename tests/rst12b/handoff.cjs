'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2),baseline=file.endsWith('RST-12.html');
assert.equal(sha(fs.readFileSync(file)),require(baseline?'../rst12/reference.json':'./reference.json').sha256);
(async()=>{
 const browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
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
     if(d.prepared&&d.bytes)window.prepared=d.prepared;
     if(d.streetSurvey&&d.plan)window.ready=true;
     if(d.result?.city&&d.result.streets!==undefined){
      window.owner=d.owner;
      const city=d.result.city;
      window.expected=JSON.parse(new TextDecoder().decode(city.bytes)).project.world;
      window.count=city.summary.buildings.counts[1];
     }
    });
   }
   postMessage(d,...rest){
    if(d.request?.kind==='settlement'){
     jobs.push([d.request.settings.roads,d.request.settings.density]);
     window.before=JSON.parse(new TextDecoder().decode(d.request.source.bytes)).project.world;
     window.initial=[...d.request.source.streetGroups.get(2)];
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

 const point=(x,y)=>map.evaluate((c,[x,y])=>{
  const z=Math.min((c.width-64)/600,(c.height-64)/480);
  return {x:c.clientWidth/2+x*z*c.clientWidth/c.width,y:c.clientHeight/2-y*z*c.clientHeight/c.height};
 },[x,y]);

 await p.evaluate(()=>{
  const gen=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3726):gen(a);
 });

 await studio.locator('#earth-fit').click();
 await map.click({position:await point(-186,138)});
 assert.equal(await studio.locator('#earth-local-title').textContent(),'Settlement 2');
 await p.waitForFunction(()=>window.ready);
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
  const state=await p.evaluate(()=>[count,before.entities.filter(e=>e.kind==='road').length,expected.entities.filter(e=>e.kind==='road').length,jobs]);
  console.log(engine,key,state);
  assert.equal(state[0],1);
  if(key==='density')assert(state[1]-state[2]>20);
  assert.equal(await studio.locator('#earth-local-density').inputValue(),'0');
  assert.equal(await studio.locator('#earth-local-roads').inputValue(),key==='density'?'50':'0');
 }
 await studio.locator('#earth-local-close').click();
 assert.deepEqual(await p.evaluate(()=>jobs),[[50,0],[0,0]]);
 if(!baseline)await p.waitForFunction(()=>window.prepared===window.owner&&window.owner>0,null,{timeout:15000});
 else await p.waitForTimeout(1600);
 await studio.locator('#earth-use').click();
 if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
 await studio.waitFor({state:'hidden'});
 assert(await p.evaluate(()=>JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world)===JSON.stringify(window.expected)));
 await p.click('#nw-settings');
 if(!await p.locator('#nw-lag[open]').count())await p.click('#nw-lag summary');
 const download=p.waitForEvent('download');await p.click('#nw-lag-export');
 const {studio:stats}=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
 console.log('handoff',JSON.stringify(stats.handoff));
 assert.equal(stats.handoff.count,1);
 assert.equal(stats.handoff.reuse.sum,baseline?0:1);
 assert.equal(stats.handoff.yardReuse.sum,baseline?0:1);
 assert.deepEqual(errors,[]);
 console.log('PASS edited world identity and both handoff counters');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
