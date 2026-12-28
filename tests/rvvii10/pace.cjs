'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,out]=process.argv.slice(2);
const prior=file.includes('RVVI-09'),hash=sha(fs.readFileSync(file));
assert.equal(hash,require(prior?'../rvvi09/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
 const runs=[];
 for(const gap of [90,190]){
 const p=await b.newPage({offline:true,viewport:{width:1364,height:998},deviceScaleFactor:1.25});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 const id=await p.evaluate(()=>{
  const doc=JSON.parse(Mappo.world.exportArchive());
  doc.workspace.view.camera={x:-19,y:-31,zoom:7.6};
  Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
  document.querySelector('#nw-nudge-step').value='0.01';
  return doc.project.world.entities.find(e=>e.kind==='building').id;
 });
 const box=await p.locator('#nw-map').boundingBox();
 await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
 await p.waitForTimeout(350);
 assert.equal(await p.inputValue('#nw-entity'),id);
 const result=await p.evaluate(async gap=>{
  const el=s=>document.querySelector('#nw-'+s),sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
  const start=performance.now(),at=[],avail=[];
  for(let n=0;n<8;n++){
   if(n)await sleep(gap);
   at.push(performance.now()-start);avail.push(!el('apply').disabled);
   el('map').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
  }
  while(el('apply').disabled&&performance.now()-start<18000)await sleep(10);
  const ready=performance.now()-start,dx=+el('dx').value,validated=!el('apply').disabled;
  await sleep(800);
  const t=performance.now();
  el('map').dispatchEvent(new KeyboardEvent('keydown',{key:'e',bubbles:true,cancelable:true}));
  const apply=performance.now()-t;
  await sleep(750);
  const rows=Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k]));
  const totals={};
  for(const r of rows.filter(r=>r.action==='nudge'||r.cache.nudgeReviews||r.cache.nudgeTaps))
   for(const k of ['nudgeReviews','reviewedTaps','terrainRebuilt','draftCold','draftSourceChanged','countryHit','countryMiss','habitatHits','roofHits','roofMisses'])totals[k]=(totals[k]||0)+(r.cache[k]||0);
  return {gap,at,avail,ready,dx,validated,apply,totals,rows:rows.map(({action,cache,durationMs,selfMs})=>({action,cache,durationMs,selfMs}))};
 },gap);
 console.log(engine,{...result,rows:undefined});
 assert.equal(result.dx,.08);assert(result.validated);assert.deepEqual(errors,[]);
 if(!prior)assert(result.totals.nudgeReviews<=2,'excess reviews');
 runs.push(result);await p.close();
 }
 fs.writeFileSync(out,JSON.stringify({engine,version:b.version(),hash,runs},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
