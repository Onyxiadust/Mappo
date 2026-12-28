'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,out]=process.argv.slice(2),prior=file.includes('RVXI-10');
const hash=sha(fs.readFileSync(file));
assert.equal(hash,require(prior?'../rvxi10/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:2046,height:998},deviceScaleFactor:1.25});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const result=await p.evaluate(async()=>{
   const el=s=>document.getElementById('nw-'+s),sleep=ms=>new Promise(ok=>setTimeout(ok,ms)),read=()=>JSON.parse(Mappo.world.exportArchive());
   const doc=read(),ts=doc.project.world.entities.filter(e=>e.kind==='terrainBand');
   doc.workspace.view.camera={x:-19,y:-31,zoom:1.23};
   Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
   const frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now())));
   const map=el('map'),key=k=>map.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
   const select=async n=>{
    el('entity').value=ts[n].id;el('entity').dispatchEvent(new Event('change',{bubbles:true}));
    await sleep(450);if(el('entity').value!==ts[n].id)throw Error('selection failed');
    el('nudge-step').value='0.01';
   };
   const pixels={},world={},times={},frames=[],marks={};
   function record(k){
    const u=new Uint32Array(map.getContext('2d').getImageData(0,0,map.width,map.height).data.buffer);
    let h=2166136261;for(const x of u)h=Math.imul(h^x,16777619);
    pixels[k]=h;world[k]=JSON.stringify(read().project.world.entities);
   }
   async function ready(){
    const start=performance.now();
    while(el('apply').disabled&&performance.now()-start<7000)await frame();
    if(el('apply').disabled)throw Error(el('status').textContent);
    return performance.now()-start;
   }
   async function action(name,run){
    await frame();marks[name]=Date.now();const start=performance.now();run();await frame();await frame();
    times[name]=performance.now()-start;record(name);
   }
   await sleep(650);await select(8);record('initial');
   const d=el('lag-threshold');d.value='20';d.dispatchEvent(new Event('change'));
   const trials=[],start=Date.now();
   for(let i=0;i<10;i++){
    await sleep(100);const t=await frame();key('ArrowRight');await frame();
    if(!el('apply').disabled)throw Error('premature Apply');
    await ready();trials.push(performance.now()-t);
    if(Math.round(+el('dx').value*100)!==i+1)throw Error('lost tap');
    record(i);
   }
   key('Escape');await frame();await frame();record('cancel');await sleep(650);
   const rows=Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k])).filter(x=>x.at>=start&&x.cache.nudgeReviews&&x.render.state==='review');
   return {pixels,world,trials,rows};
  });
  for(const k in result.world)result.world[k]=sha(result.world[k]);
  fs.writeFileSync(out,JSON.stringify({engine,version:b.version(),hash,result},null,2));
  assert.deepEqual(errors,[]);
  assert.equal(new Set(Object.values(result.world)).size,1);
  assert.equal(result.rows.length,10);
  const median=v=>{v.sort((a,b)=>a-b);return (v[4]+v[5])/2};
  console.log(engine,'10 discrete taps, medians in ms',median([...result.trials]),'review frames',median(result.rows.map(r=>r.durationMs)),'shading',median(result.rows.map(r=>r.selfMs['elevation-shade']??0)));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
