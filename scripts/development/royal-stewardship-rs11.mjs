import {requireSupportedBrowser} from './native-browser-policy.mjs';
// Offline comparison of the standalone build. No editor test hooks.
import assert from 'node:assert/strict';
import {appendFileSync,readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadScene,hash} from './royal-stewardship-rs08-fixtures.mjs';
import {rs11ActiveDraw} from './royal-stewardship-rs11-frames.mjs';
import {nwReadMountedArchive} from './native-browser-helpers.mjs';

const [dir,html,engine,output,mode='check']=process.argv.slice(2);
requireSupportedBrowser(engine);
assert(!existsSync(output),'Choose a fresh observation file for each run');
const browser=await (await import('playwright')).chromium.launch();
const log=row=>appendFileSync(output,JSON.stringify(row)+'\n');
const errors=[];
log({engine,version:browser.version(),sha256:hash(readFileSync(html)),mode});
const probe=()=>{
 window.addEventListener('pointerdown',e=>{window.lastPointer=e.pointerId;},true);
 const surfaces=new Set(),times=[],fills=[];
 const get=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(...args){
  if(args[0]==='2d')surfaces.add(this);
  return get.apply(this,args);
 };
 const fill=CanvasRenderingContext2D.prototype.fillRect;
 CanvasRenderingContext2D.prototype.fillRect=function(...args){
  if(this.canvas.id==='nw-map'&&this.fillStyle==='#e6e5d8'&&args[0]===0&&args[1]===0)fills.push(performance.now());
  return fill.apply(this,args);
 };
 // Record the exact timer created by a drawing callback, and tag only
 // animation callbacks requested during that timer. Do not change its delay.
 const raf=requestAnimationFrame.bind(window),timeout=window.setTimeout.bind(window);
 let current=null,firing=null,generation=0;
 window.setTimeout=(fn,delay,...args)=>{
  if(!Number.isInteger(delay)||delay<80||delay>240||typeof fn!=='function'||!current||fills.length===current.n)
   return timeout(fn,delay,...args);
  const id=timeout(function(...values){
   firing={id,at:performance.now(),generation};
   try{fn.apply(this,values);}finally{firing=null;}
   // Deliver input after the timer queues the full draw, before the frame.
   const interrupt=window.afterIdleRequest;window.afterIdleRequest=null;
   interrupt?.();
  },delay,...args);
  if(current.idle!==null)throw Error('duplicate camera timer');
  current.idle=id;current.armedAt=performance.now();
  return id;
 };
 window.requestAnimationFrame=fn=>{
  const source=firing;
  return raf(t=>{
   const start=performance.now(),n=fills.length;
   current={n,idle:null};
   try{fn(t);}finally{
    // New input can upgrade a queued restoration to a moving frame.
    // Require a fresh quiet timer as proof of that upgrade.
    const upgraded=source&&source.generation!==generation&&current.idle!==null;
    if(fills.length>n)times.push({t,start,ms:performance.now()-start,count:fills.length-n,
     idle:current.idle,armedAt:current.armedAt,upgraded:upgraded?source.id:undefined,fromIdle:upgraded?null:source?.id??null,firedAt:source?.at});
    current=null;
   }
  });
 };
 const el=id=>document.getElementById('nw-'+id);
 window.surfaces=()=>[...surfaces].map(c=>[c.id,c.width,c.height]);
 window.framesReady=()=>new Promise(done=>raf(()=>raf(()=>done())));
 window.resetDraws=()=>{generation++;times.length=fills.length=0;};
 window.wheels=events=>{
  const c=el('map'),{left,top,width,height}=c.getBoundingClientRect();
  window.resetDraws();
  const start=performance.now(),inputs=[];
  for(const [deltaY,deltaMode,x,y] of events){
   const e=new WheelEvent('wheel',{clientX:left+width/2+x,clientY:top+height/2+y,deltaY,deltaMode,bubbles:true,cancelable:true});
   inputs.push([e.clientX-left,e.clientY-top,e.deltaY,e.deltaMode]);
   if(c.dispatchEvent(e))throw Error('unhandled wheel');
  }
  return {width,height,inputs,ms:performance.now()-start,sync:fills.length};
 };
 window.draws=()=>({paints:fills.length,times:[...times]});
 window.pixels=async()=>{
  const c=el('map'),ctx=c.getContext('2d'),t=performance.now();
  const p=ctx.getImageData(0,0,c.width,c.height),read=performance.now()-t;
  const digest=await crypto.subtle.digest('SHA-256',p.data);
  return {read,hash:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')};
 };
};
async function fresh(dpr=1,path=html){
 const p=await browser.newPage({offline:true,viewport:{width:1600,height:1000},deviceScaleFactor:dpr});
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(probe);
 await p.goto(pathToFileURL(resolve(path)).href);
 await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
 return p;
}
const burst=[[-60,0,13,-9],[2,1,-21,15],[-.05,2,12,7],[72,0,-10,-10],[-36,0,3,-15]];
const camera=async p=>(await p.evaluate(nwReadMountedArchive,{cameraOnly:true})).workspace.view.camera;
function sequential(c,{width,height,inputs}){
 const anchors=[];
 for(const [px,py,dy,unit] of inputs){
  const dx=px-width/2,y=py-height/2;
  const x0=c.x+dx/c.zoom,y0=c.y-y/c.zoom;
  const delta=dy*(unit===1?16:unit===2?height:1);
  const zoom=Math.min(10000,Math.max(.0001,c.zoom*Math.exp(Math.max(-1,Math.min(1,-delta*.002)))));
  c={x:x0-dx/zoom,y:y0+y/zoom,zoom};
  anchors.push([x0,y0]);
 }
 return {c,anchors};
}
async function series(scene,dpr=1){
 const p=await fresh(dpr);
 const {bytes,record}=loadScene(dir,scene);
 const start=performance.now();
 await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}).revision,bytes.toString());
 await p.evaluate(()=>framesReady());
 log({scene,dpr,open:performance.now()-start,input:record.sha256});
 for(const view of scene==='flat'?['local','fit']:['local','fit','physical','reduced']){
  await p.evaluate(view=>{
   const el=id=>document.getElementById('nw-'+id);
   if(view!=='local')el('fit').click();
   const select=el('display-mode');select.value=view==='physical'?'physical':'artistic';select.dispatchEvent(new Event('change'));
   if(view==='reduced')for(const id of ['ground','road','roof'])el(id+'-detail').click();
  },view);
  await p.evaluate(()=>framesReady());
  const before=await camera(p);
  const input=await p.evaluate(events=>wheels(events),burst);
  await p.evaluate(()=>framesReady());
  const overview=view==='fit'||view==='reduced';
  // Force a late observer in the RS-14 repro without stalling the app.
  const late=mode==='late'&&view==='reduced';
  if(late)await p.waitForFunction(()=>draws().paints>=2);
  const observed=await p.evaluate(()=>draws());
  await p.waitForTimeout(300);await p.evaluate(()=>framesReady());
  const end=await p.evaluate(()=>draws()),pixels=await p.evaluate(()=>window.pixels());
  const after=await camera(p),{c,anchors}=sequential(before,input);
  const surfaces=await p.evaluate(()=>window.surfaces());
  const row={scene,dpr,view,before,input,anchors,after,observed,end,pixels,surfaces};
  let active=observed;
  try{
   if(mode!=='entry'){
    active=rs11ActiveDraw(observed,{overview});
    assert.deepEqual(rs11ActiveDraw(end,{overview,settled:true}),active);
    if(late)assert.equal(observed.paints,2);
   }
  }finally{log({...row,active});}
  console.log(scene,dpr,view,Math.round(input.ms),active.paints,end.paints,active.times.map(r=>Math.round(r.ms)),after.zoom);
  for(const key in c)assert(Math.abs(c[key]-after[key])<.001,key+' '+JSON.stringify([c,after]));
  if(mode!=='entry'){
   assert.equal(input.sync,0);assert.equal(active.paints,1);assert.equal(active.times[0].count,1);
   assert.equal(await p.evaluate(()=>Mappo.edit.history().undo),0);
  }
 }
 await p.close();
}
async function profile(session){
 const p=await fresh();
 const {bytes,record}=loadScene(dir,'illustrated');
 await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}).revision,bytes.toString());
 await p.evaluate(()=>framesReady());
 const r=await p.locator('#nw-map').boundingBox();
 const header={session,input:record.sha256,at:new Date(),load:(await import('node:os')).loadavg()};
 for(const view of ['local','fit']){
  if(view==='fit')await p.evaluate(()=>document.getElementById('nw-fit').click());
  const before=await camera(p);
  await p.mouse.move(Math.round(r.x+r.width/2),Math.round(r.y+r.height/2));
  await p.evaluate(()=>framesReady());
  const count=100;
  for(let i=-4;i<count;i++){
   await p.evaluate(()=>{
    const canvas=document.getElementById('nw-map');
    window.sample=null;
    let start;
    document.addEventListener('wheel',e=>{
     if(e.target!==canvas||!e.isTrusted)throw Error('expected trusted map event');
     // The previous idle restoration can finish between arming the probe
     // and delivery of a trusted wheel. Start the window at capture.
     window.resetDraws();
     start=performance.now();
    },{capture:true,once:true});
    document.addEventListener('wheel',e=>{
     const handler=performance.now()-start;
     if(!e.defaultPrevented)throw Error('unhandled event');
     requestAnimationFrame(()=>requestAnimationFrame(()=>{
      window.sample={handler,proxy:performance.now()-start,...window.draws()};
     }));
    },{once:true});
   });
   await p.mouse.wheel(0,i&1?60:-60);
   await p.waitForFunction(()=>window.sample!==null,null,{timeout:15000});
   const {handler,proxy,...observed}=await p.evaluate(()=>window.sample);
   let active;
   try{active=rs11ActiveDraw(observed,{overview:view==='fit'});}
   finally{log({session,view,i,handler,proxy,observed,...active});}
   assert.equal(active.paints,1);assert.equal(active.times.length,1);
  }
  await p.waitForTimeout(350);await p.evaluate(()=>framesReady());
  const end=await camera(p),surfaces=await p.evaluate(()=>window.surfaces());
  log({...header,view,before,end,surfaces});
  for(const k in end)assert(Math.abs(before[k]-end[k])<.001);
  console.log(engine,session,view,count);
 }
 await p.close();
}
async function interruptions(){
 const p=await fresh(),{bytes,record}=loadScene(dir,'illustrated');
 const get=k=>p.locator('#nw-'+k),render=()=>p.evaluate(()=>framesReady());
 const open=async data=>{
  await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}).revision,data.toString());
  await render();
 };
 const same=(a,b)=>{for(const k in a)assert(Math.abs(a[k]-b[k])<.001,JSON.stringify([a,b]));};
 await open(bytes);
 // The hover callback used to paint twice in the same animation frame.
 const hover=await p.evaluate(async()=>{
  const c=document.getElementById('nw-map'),r=c.getBoundingClientRect();
  wheels([[-60,0,0,0]]);
  c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
  await framesReady();
  return {...draws(),text:document.getElementById('nw-hover').textContent};
 });
 assert.equal(hover.paints,1);assert.match(hover.text,/building/);
 await open(bytes);
 // A real Save immediately after the last wheel, before the frame runs.
 await p.evaluate(events=>document.getElementById('nw-save').addEventListener('click',()=>{
  window.instant=wheels(events);
 },{capture:true,once:true}),burst);
 const saved=await camera(p),instant=await p.evaluate(()=>window.instant);
 same(sequential(record.camera,instant).c,saved);assert.equal(instant.sync,0);
 await render();
 await open(bytes);
 // Under the old camera this screen position misses the roof by 16 m.
 // Zoom around the opposite anchor during capture of a real primary click.
 const rect=await get('map').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;
 await p.evaluate(()=>window.addEventListener('pointerdown',()=>{
  window.instant=wheels([[-500,0,-37,0]]);
 },{capture:true,once:true}));
 await p.mouse.click(x+64,y);
 assert.equal(await get('selected-id').textContent(),record.actions[0]);
 assert.equal((await p.evaluate(()=>window.instant)).sync,0);
 const picked=await camera(p);
 const selected=await p.evaluate(()=>window.pixels());
 await p.evaluate(()=>wheels([[-60,0,0,0],[60,0,0,0]]));await render();
 assert.equal(await get('selected-id').textContent(),record.actions[0]);
 assert.equal((await p.evaluate(()=>window.pixels())).hash,selected.hash);
 await get('zoom-in').focus();await p.keyboard.press('Enter');await render();
 same({...picked,zoom:picked.zoom*1.25},await camera(p));
 await get('zoom-out').focus();await p.keyboard.press('Space');await render();
 same(picked,await camera(p));
 await p.mouse.move(x,y);await p.mouse.down({button:'middle'});
 const blocked=await p.evaluate(()=>{
  const c=document.getElementById('nw-map');
  return c.dispatchEvent(new WheelEvent('wheel',{deltaY:500,cancelable:true}));
 });
 assert.equal(blocked,true);
 await p.mouse.move(x+22,y-13,{steps:4});
 await p.evaluate(()=>{
  const c=document.getElementById('nw-map');
  c.releasePointerCapture(window.lastPointer);
 });
 await p.mouse.move(x+25,y-13);await p.mouse.up({button:'middle'});await render();
 const pan=await camera(p);
 same({x:picked.x-22/picked.zoom,y:picked.y-13/picked.zoom,zoom:picked.zoom},pan);
 await p.evaluate(()=>document.getElementById('nw-fit').click());await render();
 const fit=await camera(p);
 await p.evaluate(events=>{wheels(events);document.getElementById('nw-fit').click();},burst);
 await render();same(fit,await camera(p));
 await p.evaluate(events=>{
  wheels(events);
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  document.dispatchEvent(new Event('visibilitychange'));
 },burst);
 await render();assert.equal((await p.evaluate(()=>draws())).paints,0);
 await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
 await render();assert.equal((await p.evaluate(()=>draws())).paints,1);
 const hidden=await camera(p);
 await p.evaluate(()=>{
  const c=document.getElementById('nw-map');c.style.display='none';
  dispatchEvent(new Event('resize'));
 });
 await render();
 await p.evaluate(()=>{document.getElementById('nw-map').style.display='';dispatchEvent(new Event('resize'));});
 await render();same(hidden,await camera(p));
 await open(bytes);
 // Exercise a logical density change without requiring a second monitor.
 const densities=[];
 for(const dpr of [4,2,1]){
  await p.evaluate(dpr=>{
   Object.defineProperty(window,'devicePixelRatio',{value:dpr,configurable:true});
   dispatchEvent(new Event('resize'));
  },dpr);
  await render();
  const sizes=await p.evaluate(()=>window.surfaces());
  assert(sizes.every(([,w,h])=>w*h<=8388608&&w<=8192&&h<=8192));
  const main=sizes.find(([id])=>id==='nw-map');
  assert.equal(await get('map-quality').isVisible(),dpr===4);
  assert(main[1]>0&&main[2]>0);
  await p.mouse.click(x,y);
  assert.equal(await get('selected-id').textContent(),record.actions[0]);
  same(record.camera,await camera(p));densities.push(main);
 }
 const {buildUnitedCityDocument}=await import('./royal-connected-fixture.mjs');
 const other=buildUnitedCityDocument(1,{capacityAudit:true}).document;
 other.project.world.id='w:00000000000000000000000000000004';
 other.workspace={schemaVersion:2,view:{camera:{x:13,y:12,zoom:8},fitOnLoad:false}};
 const targetId=other.project.world.entities.find(e=>e.kind==='building').id;
 await p.evaluate(({text,burst})=>{
  wheels(burst);Mappo.world.importArchive({text,replace:true});
 },{text:JSON.stringify(other),burst});
 await render();same(other.workspace.view.camera,await camera(p));
 const replacement=await p.evaluate(()=>window.pixels());
 await p.waitForTimeout(300);assert.equal((await p.evaluate(()=>window.pixels())).hash,replacement.hash);
 const result=await p.evaluate(({targetId,burst})=>{
  const {edit,world}=Mappo,q={operation:'translate-direct',targetId,dx:0,dy:1};
  const r=edit.preview(q);wheels(burst);edit.cancel(r.reviewId);
  const v=edit.preview(q);edit.apply(v.reviewId,v.effects.map(e=>e.id));
  wheels(burst);edit.undo();
  const w=world.getSnapshot().project.world;
  return [w.id,w.entities.find(e=>e.id===targetId).geometry.transform,edit.history().redo];
 },{targetId,burst});
 await render();
 assert.deepEqual(result,[other.project.world.id,{x:10,y:8,z:0,rotation:0},1]);
 log({saved,picked,pan,fit,hidden,densities,hover,result});
 console.log(engine,'interruptions passed',densities);
 await p.close();
}
// A second hover callback used to draw the whole map again in the same
// frame on tab return and on idle. Also exercise a newer wheel overtaking
// a queued restore. Keep the complete failing traces before asserting.
async function interleaved(){
 const p=await fresh(),{bytes,record}=loadScene(dir,'illustrated');
 await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}).revision,bytes.toString());
 await p.evaluate(()=>framesReady());
 const results=[];
 for(const kind of ['showHover','idleHover','control','newWheel']){
  const before=await camera(p);
  await p.evaluate(kind=>{
   const hover=()=>{
    const c=document.getElementById('nw-map'),r=c.getBoundingClientRect();
    c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));
   };
   window.inputs=[];window.interrupted=false;
   if(kind==='showHover'){
    resetDraws();
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));hover();
   }else{
    if(kind==='idleHover')window.afterIdleRequest=hover;
    if(kind==='newWheel')window.afterIdleRequest=()=>{
     window.first=draws();inputs.push(wheels([[-5,0,1,-1]]));window.interrupted=true;
    };
    inputs.push(wheels(kind==='idleHover'?Array(3).fill([500,0,0,0]):[[20,0,0,0]]));
   }
  },kind);
  if(kind!=='showHover')await p.waitForFunction(k=>(k!=='newWheel'||window.interrupted)&&draws().paints>=2,kind);
  await p.evaluate(()=>framesReady());
  const state=await p.evaluate(async()=>({observed:draws(),inputs:window.inputs,first:window.first,
   text:document.getElementById('nw-hover').textContent,undo:Mappo.edit.history().undo,pixels:await window.pixels()}));
  const row={kind,input:record.sha256,before,after:await camera(p),...state};
  results.push(row);log(row);
 }
 for(const {kind,before,after,inputs,observed,first,text,undo} of results){
  let target=before;
  for(const input of inputs){assert.equal(input.sync,0);target=sequential(target,input).c;}
  for(const k in target)assert(Math.abs(target[k]-after[k])<.001,kind+' '+k);
  assert.equal(undo,0);
  if(kind==='showHover')assert.match(text,/Hover: building/);
  if(kind==='idleHover')assert.match(text,/Hover: junction/);
  if(kind==='newWheel'){
   rs11ActiveDraw(first,{overview:true});assert.equal(first.paints,1);
   assert.equal(observed.times[0].upgraded,first.times[0].idle);
  }
  rs11ActiveDraw(observed,{overview:kind!=='showHover',settled:true});
 }
 await p.close();
}
async function stress(){
 const p=await fresh(),{bytes,record}=loadScene(dir,'citywide');
 await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}).revision,bytes.toString());
 await p.evaluate(()=>framesReady());
 await p.evaluate(()=>document.getElementById('nw-fit').click());
 await p.evaluate(()=>framesReady());
 const start=await camera(p),initial=await p.evaluate(()=>window.pixels());
 const before=await p.evaluate(()=>window.surfaces());
 const samples=[];
 for(let i=0;i<6;i++){
  const input=await p.evaluate(()=>wheels([[-60,0,0,0],[60,0,0,0]]));
  await p.evaluate(()=>framesReady());
  if(mode==='late'&&i===5)await p.waitForFunction(()=>draws().paints>=2);
  const observed=await p.evaluate(()=>draws());
  log({scene:'citywide',burst:i,input,observed});
  const active=rs11ActiveDraw(observed,{overview:true});
  if(mode==='late'&&i===5)assert.equal(observed.paints,2);
  assert.equal(active.paints,1);assert.equal(input.sync,0);
  samples.push(active.times[0].ms);
 }
 await p.waitForFunction(()=>draws().paints>=2,null,{timeout:90000});
 const final=await p.evaluate(()=>window.pixels()),end=await camera(p),draw=await p.evaluate(()=>draws());
 const after=await p.evaluate(()=>window.surfaces());
 log({scene:'citywide',input:record.sha256,start,end,initial,final,samples,draw,before,after});
 rs11ActiveDraw(draw,{overview:true,settled:true});
 assert.equal(draw.paints,2);
 assert.equal(await p.evaluate(()=>Mappo.edit.history().undo),0);
 assert.equal(final.hash,initial.hash);
 for(const k in start)assert(Math.abs(start[k]-end[k])<.001);
 assert.deepEqual(after,before);
 console.log(engine,'citywide',samples,draw.times[1].ms);
 await p.close();
}
// Compare the entire full-detail frame, including the small edge transfers,
// against the entry renderer. Keep forced readback outside the click timer.
async function compareEdges(entry){
 const {record,bytes}=loadScene(dir,'citywide');
 assert.equal(hash(readFileSync(entry)),'b4a1480c6ff0498aec84496195d0941184361c54a218a5838472ca620d9b18e0');
 const pages=[];
 for(const path of [entry,html]){
  const page=await fresh(1,path);
  await page.evaluate(text=>Mappo.world.importArchive({text,replace:true}).revision,bytes.toString());
  await page.evaluate(()=>framesReady());pages.push(page);
 }
 for(let i=0;i<4;i++){
  const pair=[];
  for(const variant of i%2?[1,0]:[0,1]){
   const p=pages[variant];await p.bringToFront();
   const ms=await p.evaluate(()=>{
    const t=performance.now();
    document.getElementById('nw-fit').click();
    return performance.now()-t;
   });
   await p.evaluate(()=>framesReady());
   pair[variant]={ms,pixels:await p.evaluate(()=>window.pixels())};
  }
  log({input:record.sha256,i,pair});
  assert.equal(pair[0].pixels.hash,pair[1].pixels.hash);
  console.log(engine,i,pair.map(r=>Math.round(r.ms)));
 }
 for(const p of pages)await p.close();
}
try{
 if(mode==='compare')await compareEdges(process.argv[7]);
 else if(mode==='race')await interleaved();
 else if(mode==='stress')await stress();
 else if(mode==='late'){await series('illustrated',2);await stress();}
 else if(mode==='interrupt')await interruptions();
 else if(mode==='profile')await profile(Number(process.argv[7]));
 else{
  await series('illustrated');
  await series('flat');
  await series('illustrated',2);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
