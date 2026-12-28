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
  d.workspace.view.camera={x:-60,y:-42,zoom:7.5};
  Mappo.world.importArchive({text:JSON.stringify(d),replace:true});
  const threshold=document.querySelector('#nw-lag-threshold');
  threshold.value=20;threshold.dispatchEvent(new Event('change'));
  return d.project.world.entities.find(e=>e.kind==='region').id;
 });
 const world=async()=>sha(await p.evaluate(()=>JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world.entities)));
 const before=await world();
 const rect=await p.locator('#nw-map').boundingBox();
 const x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
 const drag=async auto=>{
  await p.evaluate(({id,auto})=>{
   const el=k=>document.querySelector('#nw-'+k),entity=el('entity');
   entity.value=id;entity.dispatchEvent(new Event('change',{bubbles:true}));
   for(const key of ['adaptive','unified','access-repair','reconstruct','live-snap'])el(key).checked=false;
   el('auto-commit-gesture').checked=auto;
  },{id:initial,auto});
  await frame();await m.move(x,y);await k.down('q');await m.down();
  await m.move(x+12,y,{steps:3});await frame();await m.up();await k.up('q');await frame();
  const state=await p.evaluate(()=>{
   const el=k=>document.querySelector('#nw-'+k);
   return {status:el('status').textContent,disabled:el('apply').disabled,dx:el('dx').value};
  });
  console.log(engine,auto,state);
  assert.equal(state.disabled,auto);
 };
 await drag(false);assert.equal(await world(),before);
 await k.press('Escape');await frame();assert.equal(await world(),before);
 await drag(true);const moved=await world();assert.notEqual(moved,before);
 await p.evaluate(()=>Mappo.edit.undo());assert.equal(await world(),before);
 await p.evaluate(()=>Mappo.edit.redo());assert.equal(await world(),moved);
 await p.waitForTimeout(700);
 const rows=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k])));
 const folded=rows.filter(r=>r.cache.gestureFold);
 assert.equal(folded.length,1);assert.equal(folded[0].cache.moveApply,1);
 assert.deepEqual(errors,[]);
 console.log(engine,'PASS manual review, Escape, automatic release, one application, Undo and Redo');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
