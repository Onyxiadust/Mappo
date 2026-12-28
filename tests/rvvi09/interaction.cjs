'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2);
assert.equal(sha(fs.readFileSync(file)),require('./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1366,height:768},deviceScaleFactor:1.25});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 const m=p.mouse,k=p.keyboard,frame=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 const initial=await p.evaluate(()=>{
  const d=JSON.parse(Mappo.world.exportArchive());
  d.workspace.view.camera={x:-19,y:-31,zoom:12};
  Mappo.world.importArchive({text:JSON.stringify(d),replace:true});
  const threshold=document.querySelector('#nw-lag-threshold');
  threshold.value=20;threshold.dispatchEvent(new Event('change'));
  return d.project.world.entities.find(e=>e.kind==='building').id;
 });
 const world=async()=>sha(await p.evaluate(()=>JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world.entities)));
 const before=await world();
 const preview=()=>p.evaluate(targetId=>Mappo.edit.preview({operation:'translate-access',targetId,dx:.1,dy:0}),initial);
 const render=async enabled=>p.evaluate(value=>{
  const box=document.querySelector('#nw-adaptive-navigation');
  box.checked=value;box.dispatchEvent(new Event('change'));
  // Force an incident for this functional check only.
  const deadline=performance.now()+32;while(performance.now()<deadline){}
 },enabled);
 const pixels=async()=>p.evaluate(()=>{
  const canvas=document.querySelector('#nw-map'),c=canvas.getContext('2d');
  const d=new Uint32Array(c.getImageData(0,0,canvas.width,canvas.height).data.buffer);
  let h=2166136261;for(const x of d)h=Math.imul(h^x,16777619);
  return h;
 });
 const parity=async step=>{
  await frame();await render(true);await frame();const fast=await pixels();
  await render(false);await frame();const direct=await pixels();
  console.log(engine,step,fast,direct);assert.equal(fast,direct,step);
  await render(true);await frame();return fast;
 };
 await frame();
 const r=await preview();await frame();const first=await parity('review');
 const rect=await p.locator('#nw-map').boundingBox(),x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
 await m.move(x+160,y+50);await frame();await m.move(x,y);await parity('hover');
 await m.down({button:'middle'});await m.move(x-120,y+10,{steps:5});await frame();
 await render(true);await m.up({button:'middle'});await p.waitForTimeout(750);
 const moved=await pixels();assert.notEqual(moved,first);
 assert.equal(moved,await parity('pan settled'));
 await m.wheel(0,-80);await p.waitForTimeout(900);await parity('wheel settled');
 await p.setViewportSize({width:2560,height:800});await p.waitForTimeout(400);await parity('wide resize');
 await p.evaluate(token=>Mappo.edit.cancel(token),r.reviewId);assert.equal(await world(),before);
 const rr=await preview();
 await p.evaluate(r=>Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),rr);
 const after=await world();assert.notEqual(after,before);
 await p.evaluate(()=>Mappo.edit.undo());assert.equal(await world(),before);
 await p.evaluate(()=>Mappo.edit.redo());assert.equal(await world(),after);
 await p.evaluate(()=>Mappo.edit.undo());
 await p.setViewportSize({width:1366,height:768});
 await p.evaluate(()=>{
  const d=JSON.parse(Mappo.world.exportArchive());d.workspace.view.camera={x:-19,y:-31,zoom:12};
  Mappo.world.importArchive({text:JSON.stringify(d),replace:true});
 });
 await frame();await m.click(x,y);await frame();await k.down('q');await m.move(x,y);await m.down();
 await m.move(x+31,y+14,{steps:3});await frame();
 // The placement worker replaces the amber pending outline asynchronously.
 // Compare the same checked state on both paths, including the motion guides.
 await p.waitForFunction(()=>{
  const tip=document.querySelector('#nw-placement-tip');
  return !tip.hidden&&(['valid','invalid'].includes(tip.dataset.state)||tip.textContent.includes('Release to check'));
 });
 const drag=await parity('live drag');
 await m.move(x+84,y+14,{steps:3});await frame();assert.notEqual(await pixels(),drag);
 await k.press('Escape');await m.up();await k.up('q');await frame();assert.equal(await world(),before);
 await p.waitForTimeout(700);
 const rows=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k])));
 const counts={};for(const r of rows)for(const [key,n] of Object.entries(r.cache))counts[key]=(counts[key]||0)+n;
 console.log(engine,counts,'fault',await p.evaluate(()=>Mappo.edit.lastFault()));
 assert(rows.some(r=>r.render?.state==='review'&&r.render.edit==='move'&&r.render.path==='replay'&&!r.cache.terrainRebuilt));
 assert(rows.some(r=>r.cache.draftDisabled));assert(counts.dragReplay);assert(counts.draftCapture);
 assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>Mappo.edit.lastFault()),null);
 console.log(engine,'PASS review, pan, wheel, hover, resize, cancellation, apply, undo/redo, drag, recovery');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
