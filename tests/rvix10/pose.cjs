'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,out]=process.argv.slice(2);
const prior=file.includes('RVVIII-10'),hash=sha(fs.readFileSync(file));
assert.equal(hash,require(prior?'../rvviii10/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1364,height:998},deviceScaleFactor:1.25,reducedMotion:"reduce"});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 await p.evaluate(()=>{
  const doc=JSON.parse(Mappo.world.exportArchive());
  doc.workspace.view.camera={x:-19,y:-31,zoom:7.6};
  Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
  const threshold=document.querySelector('#nw-lag-threshold');
  threshold.value=20;threshold.dispatchEvent(new Event('change'));
 });
 await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwPrimed==='true',null,{timeout:12000});
 await p.waitForTimeout(600);
 const run=await p.evaluate(async()=>{
  const map=document.querySelector('#nw-map'),rect=map.getBoundingClientRect();
  const frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now())));
  const intervals=[],poses=[];
  let prev=await frame();
  for(let i=0;i<60;i++){
   map.dispatchEvent(new WheelEvent('wheel',{clientX:rect.x+rect.width*.54,clientY:rect.y+rect.height*.46,
    deltaY:i<15||i>=46?-42:42,bubbles:true,cancelable:true}));
   const t=await frame();intervals.push(t-prev);prev=t;
   poses.push(document.querySelector('#nw-zoom').textContent);
  }
  return {intervals,poses};
 });
 await p.waitForTimeout(1000);
 await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwMotion==='false');
 const data=await p.evaluate(()=>{
  const rows=Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k]));
  const map=document.querySelector('#nw-map');
  const img=map.getContext('2d').getImageData(0,0,map.width,map.height);
  let pixels=2166136261;for(const x of new Uint32Array(img.data.buffer))pixels=Math.imul(pixels^x,16777619);
  const cam=JSON.parse(Mappo.world.exportArchive()).workspace.view.camera;
  return {cam,pixels,rows:rows.map(({durationMs,action,cache,selfMs,render})=>({durationMs,action,cache,selfMs,render}))};
 });
 const a=run.intervals.slice().sort((a,b)=>a-b);
 const stats={median:(a[29]+a[30])/2,p95:a[56],over50:a.filter(x=>x>=50).length,worst:a.at(-1)};
 const counts={};for(const row of data.rows)for(const [key,n] of Object.entries(row.cache))counts[key]=(counts[key]||0)+n;
 console.log(engine,stats,data.cam,data.pixels,new Set(run.poses).size,counts);
 assert.deepEqual(errors,[]);assert(new Set(run.poses).size>=10);
 fs.writeFileSync(out,JSON.stringify({engine,version:b.version(),hash,run,stats,...data},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
