'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,out]=process.argv.slice(2),prior=file.includes('RVVIII-10');
const hash=sha(fs.readFileSync(file));
assert.equal(hash,require(prior?'../rvviii10/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:2046,height:998},deviceScaleFactor:1.25,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const project=await p.evaluate(()=>{
   const doc=JSON.parse(Mappo.world.exportArchive());
   doc.workspace.view.camera={x:138,y:102,zoom:3.84};
   doc.canvas.landscapeEdited=true;
   doc.canvas.decorations=[{x:138,y:102,turn:0,scale:1,independent:true,points:[],kind:'bench',size:2.15,variant:0}];
   Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
   const t=document.querySelector('#nw-lag-threshold');t.value='20';t.dispatchEvent(new Event('change'));
   return JSON.parse(Mappo.world.exportArchive()).project;
  });
  await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwPrimed==='true',null,{timeout:18000});
  const map=p.locator('#nw-map'),box=await map.boundingBox();
  await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
  await p.locator('#nw-yard-card').waitFor({state:'visible',timeout:4000});
  await p.waitForTimeout(500);
  const run=await p.evaluate(async()=>{
   const map=document.querySelector('#nw-map'),rect=map.getBoundingClientRect();
   const frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now())));
   const intervals=[],poses=[],start=Date.now();
   let prev=await frame();
   for(let i=0;i<60;i++){
    map.dispatchEvent(new WheelEvent('wheel',{clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2,
     deltaY:i<15||i>=45?-32:32,bubbles:true,cancelable:true}));
    const t=await frame();intervals.push(t-prev);prev=t;
    poses.push(document.querySelector('#nw-zoom').textContent);
    if(document.querySelector('#nw-yard-card').hidden)throw Error('selection lost at '+i);
   }
   const until=prev+10000;
   while(map.dataset.rwMotion!=='false'&&performance.now()<until)await frame();
   return {intervals,poses,start,wait:performance.now()-prev,settled:map.dataset.rwMotion==='false'};
  });
  await p.waitForTimeout(750);
  const data=await p.evaluate(start=>{
   const rows=Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k])).filter(r=>r.at>=start);
   const map=document.querySelector('#nw-map');
   const img=map.getContext('2d').getImageData(0,0,map.width,map.height);
   let pixels=2166136261;for(const x of new Uint32Array(img.data.buffer))pixels=Math.imul(pixels^x,16777619);
   const doc=JSON.parse(Mappo.world.exportArchive());
   return {cam:doc.workspace.view.camera,pixels,decoration:doc.canvas.decorations,project:doc.project,rows:rows.map(({durationMs,action,cache,selfMs,render,unaccountedMs})=>({durationMs,action,cache,selfMs,render,unaccountedMs}))};
  },run.start);
  assert.deepEqual(data.project,project);delete data.project;
  assert.deepEqual(errors,[]);assert(run.settled);assert(new Set(run.poses).size>15);
  assert(await p.locator('#nw-yard-card').isVisible());
  const a=run.intervals.slice().sort((a,b)=>a-b);
  const stats={median:(a[29]+a[30])/2,p95:a[56],over50:a.filter(x=>x>=50).length,worst:a.at(-1)};
  const counts={};for(const r of data.rows)if(r.render.stage==='navigate')for(const [k,n] of Object.entries(r.cache))counts[k]=(counts[k]||0)+n;
  console.log(engine,stats,data.cam,data.pixels,run.wait,counts);
  fs.writeFileSync(out,JSON.stringify({engine,version:b.version(),hash,run,stats,counts,...data},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
