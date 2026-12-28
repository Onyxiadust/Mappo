'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,mode='candidate']=process.argv.slice(2);
assert.equal(sha(fs.readFileSync(file)),require(mode==='baseline'?'../rcountry01/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  p.setDefaultTimeout(60000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});
  if(process.env.OBSERVE){
   p.on('console',e=>{if(e.text().startsWith('Worker '))console.log(e.text())});
   await p.addInitScript(()=>{
    const log=(...args)=>console.log('Worker',Math.round(performance.now()),...args);
    window.Worker=class extends Worker{
     constructor(...args){
      super(...args);
      this.addEventListener('message',({data:d})=>{
       if(!d.stage)log('received',d.ready?'ready':d.frame?'frame':d.prepared?'prepared':'job',d.id??d.frame??d.prepared,d.metrics?.total);
      });
     }
     postMessage(d,...args){
      const v=d.request?.view??d.view;
      log('sent',d.request?.kind??(d.frame?'frame':'prepare'),d.id??d.frame??d.prepare,v?.w,v?.h);
      return super.postMessage(d,...args);
     }
    };
    let last=0;
    window.gaps=[];
    requestAnimationFrame(function sample(now){
     if(last&&now-last>100)gaps.push(Math.round(now-last));
     last=now;
     requestAnimationFrame(sample);
    });
   });
  }
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const clock=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now())))));
  const cold=await clock();
  await p.click('#nw-generation-studio');
  const studio=p.locator('#nw-studio');
  await studio.locator('#earth-use:enabled').waitFor();
  const opened=await clock();
  console.log('Random cold open ms',Math.round(opened-cold));
  if(process.env.REROLL){
   await studio.locator('#earth-generate').click();
   await studio.locator('#earth-use:enabled').waitFor();
   console.log('Random reroll ms',Math.round(await clock()-opened));
  }
  if(process.env.SETTLE)await p.waitForTimeout(Number(process.env.SETTLE));
  const start=await clock();
  await studio.locator('#earth-file').setInputFiles(require.resolve('../rdensity01/world.json'));
  await studio.locator('#earth-use:enabled').waitFor();
  const ready=await clock();
  const summary=await studio.locator('#earth-centers').textContent();
  assert(summary.includes('197 homes')&&summary.includes('62 homes')&&summary.includes('37 homes'));
  console.log(engine,b.version(),'preset to enabled Use world + two frames (ms)',Math.round(ready-start));
  if(mode!=='immediate')await p.waitForTimeout(1400);
  const use=await clock();
  await studio.locator('#earth-use').click();
  if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
  await studio.waitFor({state:'hidden'});
  await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwMotion==='false');
  const done=await clock();
  console.log('Use world to Studio hidden and editor idle + two frames (ms)',Math.round(done-use));
  if(process.env.OBSERVE)console.log('Gaps above 100 ms',JSON.stringify(await p.evaluate(()=>gaps)));
  await p.click('#nw-settings');
  if(!await p.locator('#nw-lag[open]').count())await p.click('#nw-lag summary');
  const download=p.waitForEvent('download');await p.click('#nw-lag-export');
  const raw=fs.readFileSync(await (await download).path(),'utf8');
  assert(!/file:\/\/|\.html|worldId|targetId|\bseed\b/.test(raw));
  const stats=JSON.parse(raw).studio;
  console.log(JSON.stringify(stats));
  if(mode!=='baseline'){
   assert(stats.regional?.admissions.sum>0);
   assert(stats.handoff?.count===1);
   if(mode==='candidate')assert.equal(stats.handoff.reuse.sum,1);
  }
  const doc=JSON.parse(await p.evaluate(()=>Mappo.world.exportArchive()));
  const keys=new Map(doc.project.world.entities.map((e,i)=>[e.id,i]));
  const geometry=sha(Buffer.from(JSON.stringify(doc.project.world.entities.map(e=>[e.kind,e.geometry]),(k,v)=>keys.has(v)?keys.get(v):v)));
  const trees=sha(Buffer.from(JSON.stringify(doc.canvas.decorations)));
  console.log('World',geometry,trees);
  const ok=await p.evaluate(()=>{
   const text=Mappo.world.exportArchive();
   const world=JSON.parse(text).project.world;
   const id=world.entities.find(e=>e.kind==='building').id;
   const e=Mappo.edit,r=e.preview({operation:'building-label',targetId:id,label:'Check edit'});
   e.apply(r.reviewId,[id]);e.undo();e.redo();e.undo();
   Mappo.world.importArchive({text,replace:true});
   return JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world)===JSON.stringify(world);
  });
  assert(ok);assert.deepEqual(errors,[]);
  console.log('PASS',engine,mode,'accept, edit, undo, redo, archive roundtrip and diagnostics');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
