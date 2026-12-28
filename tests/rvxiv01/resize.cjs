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
  console.log('Centers',await studio.locator('#earth-centers').evaluateAll(els=>els.map(el=>el.textContent)));
  const stats=await map.evaluate(async c=>{
   const root=c.getRootNode(),control=id=>root.getElementById('earth-'+id);
   const frame=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())));
   const stage=c.parentElement,original=stage.getBoundingClientRect().height;
   const stats=[];
   async function step(action,fn){
    const gaps=[];let t=await frame(),start=t;
    fn();
    do{
     const now=await frame();gaps.push(now-t);t=now;
     if(t-start>30000)throw Error('Camera never settled');
    }while(t-start<400||c.getAttribute('aria-busy')==='true');
    stats.push({action,w:c.width,h:c.height,peak:Math.round(Math.max(...gaps)),gaps});
   }
   await frame();await frame();
   await step('zoom',()=>control('in').click());
   await step('resize',()=>{stage.style.height=(original-39)+'px'});
   await step('zoom after resize',()=>control('in').click());
   await step('change decorations',()=>{
    const slider=control('decoration-density');slider.value=45;slider.dispatchEvent(new Event('input',{bubbles:true}));
   });
   await step('zoom after change',()=>control('out').click());
   await step('restore height',()=>stage.style.height='');
   await step('fit',()=>control('fit').click());
   await step('zoom after fit',()=>control('in').click());
   await step('reverse',()=>control('out').click());
   if(stats[0].h-stats[1].h!==78)throw Error('Resize did not exercise a 78-pixel height change');
   return stats;
  });
  console.log('Steps',JSON.stringify(stats));
  console.log('Worst intervals',stats.map(s=>s.peak).join(' '));
  await studio.locator('#earth-map:not([aria-busy=true])').waitFor();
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
   if(fallback)assert(data.studio.local.count>0);
   else{
    assert(!data.studio.local,'interactive scene rebuilt on foreground thread');
    assert(data.studio.worker.count>=4);
    assert(data.studio.worker.reuse.sum>=2);
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,mode);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
