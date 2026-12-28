'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,mode='candidate',trace]=process.argv.slice(2);
const base=mode==='baseline',fallback=mode==='fallback';
assert.equal(sha(fs.readFileSync(file)),require(base?'../rvxiii10/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:2046,height:998},deviceScaleFactor:1.25});
  p.setDefaultTimeout(60000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  if(fallback)await p.evaluate(()=>{window.Worker=undefined});
  await p.click('#nw-generation-studio');
  const studio=p.locator('#nw-studio'),map=studio.locator('#earth-map');
  await studio.locator('#earth-file').setInputFiles(require.resolve('./world.json'));
  await studio.locator('#earth-use:enabled').waitFor({timeout:120000});
  console.log(engine,mode,await studio.locator('#earth-stats').textContent());
  const stats=await map.evaluate(async(c,trace)=>{
   const frame=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())));
   const rect=c.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
   const wheel=d=>c.dispatchEvent(new WheelEvent('wheel',{bubbles:true,composed:true,cancelable:true,deltaY:d,clientX:x,clientY:y}));
   const times=[];
   await frame();await frame();
   for(const step of [-1,-1,1]){
    const start=performance.now(),gaps=[];let t=start;
    wheel(step*100);
    do{
     const now=await frame();gaps.push(now-t);t=now;
     if(t-start>30000)throw Error('No settled camera image');
    }while(t-start<350||c.getAttribute('aria-busy')==='true');
    times.push({first:Math.round(gaps[0]),worst:Math.round(Math.max(...gaps)),window:Math.round(t-start),gaps:trace?gaps:undefined});
   }
   return times;
  },!!trace);
  console.log('Zoom intervals (ms)',JSON.stringify(stats));
  const box=await map.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  if(trace){
   // Drive one event per frame. Keep motion intervals separate from the
   // single-wheel windows and from the time spent waiting for refinement.
   for(const kind of ['pan','zoom']){
    if(kind==='pan'){
     await map.evaluate(c=>c.addEventListener('pointerdown',e=>{c.sampleID=e.pointerId},{once:true}));
     await p.mouse.move(x,y);await p.mouse.down();
    }
    const gaps=await map.evaluate(async(c,{kind,x,y})=>{
     const raf=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())));
     const values=[];let t=await raf();
     for(let i=0;i<72;i++){
      const dx=12*Math.min((i+1)%24,24-(i+1)%24);
      const opts={bubbles:true,composed:true,cancelable:true,clientX:x,clientY:y};
      c.dispatchEvent(kind==='pan'?
       new PointerEvent('pointermove',{...opts,pointerId:c.sampleID,pointerType:'mouse',buttons:1,isPrimary:true,clientX:x+dx}):
       new WheelEvent('wheel',{...opts,deltaY:i%8<4?-100:100}));
      const now=await raf();values.push(now-t);t=now;
     }
     return values;
    },{kind,x,y});
    if(kind==='pan')await p.mouse.up();
    assert.equal(gaps.length,72);
    console.log('Continuous',kind,JSON.stringify({over:gaps.filter(v=>v>16.7).length,peak:Math.max(...gaps),gaps}));
    await p.waitForTimeout(450);await studio.locator('#earth-map:not([aria-busy=true])').waitFor();
   }
  }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+94,y+40,{steps:8});await p.mouse.up();
  }
  await p.waitForTimeout(300);await studio.locator('#earth-map:not([aria-busy=true])').waitFor();
  await studio.locator('#earth-fit').click();
  // Deliberate isolated stall after the measured windows exercises the
  // Studio incident path even when all natural intervals are below 50 ms.
  const size=await map.evaluate(async c=>{
   const raf=()=>new Promise(r=>requestAnimationFrame(r));
   await raf();await raf();
   const stop=performance.now()+70;while(performance.now()<stop){}
   await raf();await raf();
   return {w:c.width,h:c.height};
  });
  const download=p.waitForEvent('download');await studio.locator('#earth-save').click();
  assert.deepEqual(JSON.parse(fs.readFileSync(await (await download).path(),'utf8')),require('./world.json'));
  await studio.locator('#earth-close').click();
  await p.click('#nw-settings');if(!await p.locator('#nw-lag[open]').count())await p.click('#nw-lag summary');
  const next=p.waitForEvent('download');await p.click('#nw-lag-export');
  const raw=fs.readFileSync(await (await next).path(),'utf8'),data=JSON.parse(raw);
  assert(!/e:f6b0|file:\/\/|\.html|worldId|targetId|\bseed\b/.test(raw));
  console.log('Watch',JSON.stringify(data.studio),data.incidents.length,'incidents');
  if(!base){
   assert(data.studio.motion.count>0);
   assert(data.incidents.some(r=>r.render?.surface==='studio'&&r.map.width===size.w&&r.map.height===size.h&&r.map.zoom>0));
   if(fallback){
    assert(data.studio.local.count>0);
    assert(!data.studio.worker);
   }else{
    const w=data.studio.worker;
    assert(w.count>=2&&w.wait.max>0);
    assert.equal(w.reuse.sum,w.count);
    assert(!w.yards&&!w.plant);
    assert.equal(data.studio.present.count,w.count);
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,mode);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
