'use strict';
// Put the guide and the normal drawing path under identical display settings.
const assert=require('node:assert/strict'),pw=require('playwright'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2);
assert.equal(sha(fs.readFileSync(file)),require('./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:2046,height:998},deviceScaleFactor:1.25});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const checks=await p.evaluate(async()=>{
   const el=s=>document.getElementById('nw-'+s),map=el('map'),sleep=n=>new Promise(ok=>setTimeout(ok,n));
   const read=()=>JSON.parse(Mappo.world.exportArchive()),entities=()=>JSON.stringify(read().project.world.entities);
   const doc=read(),id=doc.project.world.entities.filter(e=>e.kind==='terrainBand')[1].id;
   doc.workspace.view.camera={x:-205,y:-55,zoom:5.1};
   Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});await sleep(500);
   const initial=entities();
   const change=s=>el(s).dispatchEvent(new Event('change',{bubbles:true}));
   el('entity').value=id;change('entity');el('nudge-step').value='0.1';
   el('lag-threshold').value='20';change('lag-threshold');await sleep(450);
   const key=k=>map.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
   const frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok()));
   function hash(){
    const pixels=map.getContext('2d').getImageData(0,0,map.width,map.height).data;
    let h=2166136261;for(const v of new Uint32Array(pixels.buffer))h=Math.imul(h^v,16777619);
    return h;
   }
   const start=hash();
   await frame();key('ArrowRight');await frame();
   const one=hash(),pending=el('apply').disabled;
   key('ArrowRight');await frame();
   const two=hash(),total=el('dx').value;
   // Retain this fast frame in the slow-frame recorder, outside timing tests.
   const t=performance.now()+45;while(performance.now()<t){}
   key('Escape');await sleep(700);
   const logs=()=>Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k]));
   const guide=logs().some(r=>r.cache.elevationGuide&&r.cache.keyboardReplay&&!r.cache.terrainRebuilt);
   const cancel=entities()===initial&&el('apply').disabled;
   el('adaptive-navigation').checked=false;change('adaptive-navigation');await sleep(500);
   el('nudge-step').value='0.01';key('ArrowRight');
   const until=performance.now()+12000;while(el('apply').disabled&&performance.now()<until)await frame();
   const reviewed=!el('apply').disabled&&entities()===initial;
   key('Escape');await sleep(800);
   return {pending,one:one!==start,two:two!==one,total:+total,guide,cancel,reviewed,
    fallback:logs().some(r=>r.cache.draftDisabled),intact:entities()===initial&&el('apply').disabled};
  });
  console.log(engine,checks);assert.deepEqual(errors,[]);
  assert.deepEqual(checks,{pending:true,one:true,two:true,total:.2,guide:true,cancel:true,reviewed:true,fallback:true,intact:true});
  console.log('PASS changing guide, pre-review cancellation and adaptive-off fallback');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
