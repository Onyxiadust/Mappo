'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,out]=process.argv.slice(2);
const prior=file.includes('RVVII-10'),hash=sha(fs.readFileSync(file));
assert.equal(hash,require(prior?'../rvvii10/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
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
 console.log(engine,await p.evaluate(()=>['nw-entity','nw-nudge-step','nw-preview','nw-apply','nw-selected-kind','nw-zoom'].map(s=>{const e=document.getElementById(s);return [s,e?.value||e?.textContent?.slice(0,45),e?.disabled]})));
 assert.equal(await p.inputValue('#nw-entity'),id);
 const world=()=>p.evaluate(()=>JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world.entities));
 const before=await world();
 const result=await p.evaluate(async()=>{
  const frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now()))),el=s=>document.querySelector('#nw-'+s);
  const steps=[],intervals=[];let prev=await frame();
  for(let i=0;i<60;i++){
   const start=performance.now();
   el('map').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
   steps.push(performance.now()-start);
   const now=await frame();intervals.push(now-prev);prev=now;
  }
  const displacement=el('dx').value;
  const until=performance.now()+3000;
  while(el('apply').disabled&&performance.now()<until)await frame();
  return {steps,intervals,displacement,readyMs:performance.now()-prev,final:el('dx').value,disabled:el('apply').disabled,status:el('status').textContent.slice(0,100)};
 });
 const a=result.intervals.slice().sort((a,b)=>a-b);
 const stats={median:(a[29]+a[30])/2,p95:a[56],over50:a.filter(x=>x>=50).length,worst:a.at(-1)};
 console.log(engine,stats,result.displacement,result.final,result.disabled,result.readyMs,result.status,errors);
 assert.deepEqual(errors,[]);assert.equal(+result.final,.6);assert(!result.disabled);
 await p.waitForTimeout(650);
 const rows=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k])).map(({action,cache,durationMs,selfMs,render})=>({action,cache,durationMs,selfMs,render})));
 if(!prior){
  assert.equal(await world(),before);
  const time=await p.evaluate(()=>{
   const start=performance.now();
   document.querySelector('#nw-map').dispatchEvent(new KeyboardEvent('keydown',{key:'e',bubbles:true,cancelable:true}));
   return performance.now()-start;
  });
  const changed=await world();assert.notEqual(changed,before,'Apply failed');
  await p.evaluate(()=>Mappo.edit.undo());assert.equal(await world(),before);
  await p.evaluate(()=>Mappo.edit.redo());assert.equal(await world(),changed);
  await p.evaluate(()=>Mappo.edit.undo());assert.equal(await world(),before);
  result.applyMs=time;
  console.log('Apply',time,'ms, undo/redo PASS');
  const select=async()=>{
   await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
   assert.equal(await p.inputValue('#nw-entity'),id);
   await p.evaluate(()=>document.querySelector('#nw-nudge-step').value='0.01');
  };
  const taps=(...keys)=>p.evaluate(keys=>{
   const el=s=>document.querySelector('#nw-'+s);
   for(const key of keys)el('map').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
   return [+el('dx').value,+el('dy').value,el('apply').disabled];
  },keys);
  await select();
  assert.deepEqual(await taps('ArrowRight','ArrowLeft'),[0,0,true]);
  assert.deepEqual(await taps('ArrowRight','ArrowRight','ArrowUp','ArrowLeft','ArrowDown'),[.01,0,true]);
  await taps('Escape');await p.waitForTimeout(330);
  assert(await p.isDisabled('#nw-apply'));assert.equal(await world(),before);
  assert.deepEqual(await taps(...Array(14).fill('ArrowRight'),'ArrowLeft'),[.13,0,true]);
  await p.waitForFunction(()=>!document.querySelector('#nw-apply').disabled);
  // Keep a trace of an otherwise fast frame after a completed review.
  // This deliberate wait is outside the measured keyboard sample.
  await p.evaluate(()=>{
   const t=document.getElementById('nw-lag-threshold');
   t.value='20';t.dispatchEvent(new Event('change'));
   return new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())));
  });
  assert.deepEqual(await p.evaluate(()=>new Promise(ok=>{
   const el=id=>document.getElementById('nw-'+id);
   el('map').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}));
   const total=[+el('dx').value,+el('dy').value,el('apply').disabled];
   // The input and replay counters can land in separate intervals.
   const end=performance.now()+55;while(performance.now()<end){}
   requestAnimationFrame(()=>{const t=performance.now()+55;while(performance.now()<t){}ok(total)});
  })),[.12,0,true]);
  await p.waitForFunction(()=>!document.querySelector('#nw-apply').disabled);
  await p.evaluate(()=>{
   document.getElementById('nw-preview').click();
   const t=performance.now()+55;while(performance.now()<t){}
  });
  await p.waitForTimeout(630);
  const log=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k])).map(r=>r.cache));
  console.log('continuation',log.filter(x=>x.continuedNudge||x.validatedReuse||x.keyboardReplay).slice(-3));
  assert(log.some(x=>x.continuedNudge),'missing preserved movement');
  assert(log.some(x=>x.keyboardReplay&&!x.terrainRebuilt),'missing background hit');
  assert(log.some(x=>x.validatedReuse),'identical Preview repeated validation');
  await taps('Escape');await p.waitForTimeout(300);
  assert.equal(await world(),before);
  await taps('ArrowRight','e');
  if(await world()===before){
   assert(!(await p.isDisabled('#nw-apply')),'Early E lost its review');
   await taps('e');
  }
  assert.notEqual(await world(),before,'Early E failed');
  await p.evaluate(()=>Mappo.edit.undo());assert.equal(await world(),before);
  await p.waitForTimeout(300);assert(await p.isDisabled('#nw-apply'));
  assert.deepEqual(errors,[]);
  console.log('PASS zero, mixed directions, Escape, burst, continued displacement and early E');
 }
 fs.writeFileSync(out,JSON.stringify({engine,version:b.version(),hash,result,stats,rows},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
