'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,out]=process.argv.slice(2);
const prior=file.includes('RWATCH-04');
const hash=sha(fs.readFileSync(file));
assert.equal(hash,require(prior?'../rwatch04/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
 const p=await b.newPage({offline:true,viewport:{width:2046,height:998},deviceScaleFactor:1.25});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 const start=await p.evaluate(()=>{
  const doc=JSON.parse(Mappo.world.exportArchive());
  doc.workspace.view.camera.zoom=4.76;
  Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
  const es=doc.project.world.entities;
  const id=es.find(e=>e.kind==='building').id;
  const a=Mappo.edit.preview({operation:'translate-access',targetId:id,dx:.1,dy:0});
  return {entities:es.length,token:a.reviewId,op:a.intent.operation,zoom:document.querySelector('#nw-zoom').textContent};
 });
 console.log(engine,hash,start.entities,start.op,start.zoom);assert.equal(start.entities,268);
 await p.waitForTimeout(550);await p.mouse.move(1050,490);await p.evaluate(()=>document.querySelector('#nw-map').addEventListener('pointerdown',e=>window.testPointer=e.pointerId,{once:true}));await p.mouse.down({button:'middle'});
 const pan=await p.evaluate(async()=>{
  const map=document.querySelector('#nw-map'),frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now())));
  const intervals=[];let prev=await frame();
  for(let i=-4;i<60;i++){
   const x=1050+4*(i+5);
   map.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:x,clientY:490,pointerId:window.testPointer,buttons:4,pointerType:'mouse'}));
   const t=await frame();if(i>=0)intervals.push(t-prev);prev=t;
  }
  return {intervals,recorded:window.testPointer,zoom:document.querySelector('#nw-zoom').textContent};
 });
 await p.mouse.move(1306,490);await p.mouse.up({button:'middle'});await p.waitForTimeout(850);
 const data=await p.evaluate(()=>{
  const rows=Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k]));
  const cam=JSON.parse(Mappo.world.exportArchive()).workspace.view.camera;
  return {cam,rows:rows.map(({durationMs,action,cache,selfMs,render})=>({durationMs,action,cache,selfMs,render}))};
 });
 await p.evaluate(token=>Mappo.edit.cancel(token),start.token);
 const sorted=[...pan.intervals].sort((a,b)=>a-b);
 const stats={median:(sorted[29]+sorted[30])/2,p95:sorted[56],over50:sorted.filter(x=>x>=50).length};
 console.log(engine,stats,data.cam,data.rows.length,data.rows.filter(x=>x.action==='pan').length);
 assert.deepEqual(errors,[]);assert(Number.isInteger(pan.recorded));assert(sorted[0]>0);
 fs.writeFileSync(out,JSON.stringify({engine,version:b.version(),hash,pan,stats,...data},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
