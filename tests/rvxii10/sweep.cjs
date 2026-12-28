'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,out]=process.argv.slice(2);
const prior=file.includes('RVXI-10'),hash=sha(fs.readFileSync(file));
assert.equal(hash,require(prior?'../rvxi10/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
 const p=await b.newPage({offline:true,viewport:{width:2046,height:998},deviceScaleFactor:1.25,reducedMotion:"reduce"});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 await p.evaluate(()=>{
  const doc=JSON.parse(Mappo.world.exportArchive());
  doc.workspace.view.camera={x:385,y:-31,zoom:3.84};
  Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
  const threshold=document.querySelector('#nw-lag-threshold');
  threshold.value=20;threshold.dispatchEvent(new Event('change'));
 });
 await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwPrimed==='true',null,{timeout:12000});
 await p.waitForTimeout(600);
 const initial=await p.evaluate(()=>{
  const m=document.querySelector('#nw-map');let h=2166136261;
  for(const x of new Uint32Array(m.getContext('2d').getImageData(0,0,m.width,m.height).data.buffer))h=Math.imul(h^x,16777619);
  return h;
 });
 const box=await p.locator('#nw-map').boundingBox();
 const x=box.x+box.width*.9,y=box.y+box.height*.6;
 await p.evaluate(()=>document.querySelector('#nw-map').addEventListener('pointerdown',e=>window.testPointer=e.pointerId,{once:true}));
 await p.mouse.move(x,y);await p.mouse.down({button:'middle'});
 const run=await p.evaluate(async({x,y,width,initial})=>{
  const map=document.querySelector('#nw-map'),frames=[],intervals=[];
  const frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now())));
  const start=Date.now();let prev=await frame();
  for(let i=1;i<=60;i++){
   const phase=i%24,d=(phase<=12?phase:24-phase)/12;
   const clientX=x-width*d*.68,clientY=y+Math.sin(i*Math.PI/12)*45;
   map.dispatchEvent(new PointerEvent('pointermove',{clientX,clientY,pointerId:window.testPointer,
    pointerType:'mouse',isPrimary:true,button:-1,buttons:4,bubbles:true,cancelable:true}));
   const t=await frame();intervals.push(t-prev);prev=t;
   frames.push(map.dataset.rwMotion);
  }
  return {intervals,frames,start,initial};
 },{x,y,width:box.width,initial});
 assert(run.frames.includes('true'));
 const {intervals}=run;
 await p.mouse.move(x-box.width*.68,y);
 await p.mouse.up({button:'middle'});
 await p.waitForTimeout(1000);
 await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwMotion==='false');
 const data=await p.evaluate(()=>{
  const rows=Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k]));
  const map=document.querySelector('#nw-map');
  const img=map.getContext('2d').getImageData(0,0,map.width,map.height);
  let pixels=2166136261;for(const x of new Uint32Array(img.data.buffer))pixels=Math.imul(pixels^x,16777619);
  const cam=JSON.parse(Mappo.world.exportArchive()).workspace.view.camera;
  return {cam,pixels,rows:rows.map(({at,durationMs,action,cache,selfMs,render})=>({at,durationMs,action,cache,selfMs,render}))};
 });
 const a=run.intervals.slice().sort((a,b)=>a-b);
 const stats={median:(a[29]+a[30])/2,p95:a[56],over50:a.filter(x=>x>=50).length,worst:a.at(-1)};
 const counts={};for(const row of data.rows)for(const [key,n] of Object.entries(row.cache))counts[key]=(counts[key]||0)+n;
 console.log(engine,stats,data.cam,data.pixels,run.intervals.length,counts);
 assert.deepEqual(errors,[]);assert.equal(run.intervals.length,60);assert.notEqual(data.pixels,initial);
 fs.writeFileSync(out,JSON.stringify({engine,version:b.version(),hash,run,stats,...data},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
