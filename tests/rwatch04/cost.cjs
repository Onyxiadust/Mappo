// Single-browser, foreground-only cost probe. Paired High Pass label
// previews and a separate recorder microbenchmark with a 60 Hz budget.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{sha,script}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2),bytes=fs.readFileSync(file);
assert.equal(sha(bytes),require('./reference.json').sha256);
const {source}=script(bytes.toString());
const code=source.slice(source.indexOf('function watchStorage('),source.indexOf('function watchPanel('))+
 source.slice(source.indexOf('const royalWatch=(()=>'),source.indexOf('})();',source.indexOf('const royalWatch=(()=>'))+5);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const result=await p.evaluate(async()=>{
   const checkbox=document.querySelector('#nw-lag-enabled');
   const label=JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.kind==='building').id;
   const frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now())));
   const rows=[];
   // Same work in each condition. Reverse ordering after every pair.
   for(const enabled of [true,false,false,true,true,false,false,true]){
    if(checkbox.checked!==enabled)checkbox.click();
    await frame();let prior=await frame();
    const work=[],intervals=[];
    for(let i=-3;i<15;i++){
     const start=performance.now();
     const r=Mappo.edit.preview({operation:'building-label',targetId:label,label:'Calibration '+(i+4)});
     Mappo.edit.cancel(r.reviewId);
     const ms=performance.now()-start,now=await frame();
     if(i>=0){work.push(ms);intervals.push(now-prior)}
     prior=now;
    }
    rows.push({enabled,work,intervals});
   }
   return rows;
  });
  console.log(JSON.stringify({engine,version:b.version(),result}));
  const median=values=>{const a=values.slice().sort((a,b)=>a-b);return (a[a.length/2-1]+a[a.length/2])/2};
  for(const enabled of [false,true]){
   const items=result.filter(r=>r.enabled===enabled);
   console.log(engine,{enabled,workMedianMs:median(items.flatMap(r=>r.work)),intervalMedianMs:median(items.flatMap(r=>r.intervals))});
  }
  // Time the actual isolated recorder hooks, independently from the editor.
  // A clock offset simulates one 75 ms incident per 120 frames. No sleep
  // enters the timed interval. Exercise real storage in an isolated context.
  await p.close();
  const test=await b.newPage({offline:true});
  await test.goto(pathToFileURL(file).href);
  await test.waitForFunction(()=>!!document.querySelector('#nw-lag-enabled'));
  const costs=await test.evaluate(code=>{
   const el=document.querySelector('#nw-lag-enabled');if(el.checked)el.click();
   const factory=new Function('doc','win','host','watchPanel','nwLedgerMeasure','canvas','camera','lastSize','nwPaletteRenderBounds','const gesture={cameraPan:true};'+code+';return royalWatch;');
   const listeners={},doc={addEventListener(){}};
   let tick,offset=0,store,job=null;
   const win={localStorage,navigator,innerWidth,innerHeight,devicePixelRatio,queueMicrotask:f=>f(),
    addEventListener:(k,f)=>listeners[k]=f,performance:{now:()=>offset+performance.now()},
    requestAnimationFrame:f=>{tick=f;return 1},cancelAnimationFrame(){},setTimeout:f=>{job=f;return 1},clearTimeout(){}};
   const points=[{x:1,y:1},{x:20,y:20},{x:2,y:20},{x:0,y:18}];
   const view={document:{project:{world:{entities:Array(4000),relations:Array(5000)}}},plan:{
    areas:Array(2500).fill({polygons:[{outer:points}]}),roads:Array(700).fill({points}),paths:Array(800).fill({points})}};
   const bounds=pts=>{let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(const p of pts){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
    return {x0,x1,y0,y1}};
   const canvas={},camera={x:0,y:0,zoom:10};
   const api=factory(doc,win,{view:()=>view},(s,change)=>{store=s;s.state.enabled=true;change();return ()=>{}},{},canvas,camera,null,bounds);
   const input={type:'pointermove',target:canvas,buttons:1};
   const run=()=>{
    const t=performance.now();
    for(let i=0;i<6000;i++){
     offset+=i%120===0?75:16;camera.x++;
     for(let j=0;j<3;j++)listeners.pointermove(input);
     const outer=api.begin('review');
     for(const k of ['geometry','relationships','render-plan','review-proof','transaction','history-review'])api.end(api.begin(k));
     api.end(outer);
     const draw=api.begin('scene');
     for(const k of ['presentation','terrain','wildlife','water','roads','buildings','decorations','overlays','labels'])api.step(draw,k);
     api.count('stillMiss');api.count('roofHits',150);api.end(draw);
     tick();if(job){const run=job;job=null;run()}
    }
    return (performance.now()-t)/6000;
   };
   run();const samples=Array.from({length:10},run);
   return {samples,available:store.available(),kept:store.history().length};
  },code);
  const cost=median(costs.samples),pct=cost*6;
  console.log(JSON.stringify({engine,...costs,msPerFrame:cost,pctOf60HzBudget:pct}));
  assert(costs.available);assert.equal(costs.kept,500);assert(pct<1);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
