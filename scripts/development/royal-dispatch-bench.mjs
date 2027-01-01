import {requireSupportedBrowser, chromiumExecutable} from './native-browser-policy.mjs';
// External driver. Usage: fixtureDir baseline.html pilot.html browser mode output pairs
import {readFileSync,appendFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {hash,loadScene} from './royal-stewardship-rs08-fixtures.mjs';
import {rdBaseline,rdBuild} from './royal-dispatch.mjs';
import {rdDisplayBuild} from './royal-dispatch-display.mjs';
import {rdRegionBuild} from './royal-dispatch-region.mjs';
import {rdCombinedBuild} from './royal-dispatch-combined.mjs';
const combined=process.argv[9]==='combined',regional=process.argv[12];
const region=combined||process.argv[9]==='region';
const follow=region||process.argv[9]==='display',prior=process.argv[10];
const [dir,entry,pilot,engine,mode,out,n='10']=process.argv.slice(2);
requireSupportedBrowser(engine);
const art=region&&process.argv[11]==='art';
const {record,bytes}=loadScene(dir,art?'illustrated':'connected'),doc=JSON.parse(bytes);
const q=art?{targetId:record.actions[0],dx:0,dy:0.5}:record.actions[0],target=doc.project.world.entities.find(e=>e.id===q.targetId).geometry.transform;
doc.workspace.view.camera={x:target.x,y:target.y,zoom:4};
assert.equal(hash(readFileSync(entry)),rdBaseline);
if(follow)assert.equal((region?rdDisplayBuild:rdBuild)(readFileSync(entry,'utf8')),readFileSync(prior,'utf8'));
if(combined)assert.equal(rdRegionBuild(readFileSync(entry,'utf8')),readFileSync(regional,'utf8'));
assert.equal((combined?rdCombinedBuild:region?rdRegionBuild:follow?rdDisplayBuild:rdBuild)(readFileSync(entry,'utf8')),readFileSync(pilot,'utf8'));
assert(!existsSync(out)&&['direct','edit'].includes(mode)&&Number.isInteger(+n)&&+n>0);
const log=row=>appendFileSync(out,JSON.stringify(row)+'\n');
const type=(await import('playwright')).chromium;
const browser=await type.launch({headless:true,...(chromiumExecutable(process.env.RS08_CHROMIUM)?{executablePath:process.env.RS08_CHROMIUM}:{})});
const faults=[],pages={};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const time=()=>performance.now();
async function fresh(id){
 const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1,offline:true});
 page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))faults.push(r.url());});
 const t=time();
 await page.goto(pathToFileURL(resolve(id==='A'?entry:follow&&id==='B'?prior:combined&&id==='C'?regional:pilot)).href+(id==='B'&&!follow?'#sync':''));
 await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
 const start=time()-t;
 const opened=await page.evaluate(({text,q,mode})=>{
  const t=performance.now();Mappo.world.importArchive({text,replace:true});
  const open=performance.now()-t;
  window.el=k=>document.getElementById('nw-'+k);
  el('tool-select').click();
  if(el('all-controls').getAttribute('aria-expanded')!=='true')el('all-controls').click();
  const select=el('entity');select.value=q.targetId;select.dispatchEvent(new Event('change',{bubbles:true}));
  for(const k of ['dx','dy']){
   const e=el(k);for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
   e.value=String(q[k]);
  }
  for(const [k,v] of Object.entries({unified:mode==='edit',adaptive:false,reconstruct:false,'access-repair':false,'allow-access-loss':false})){
   if(el(k).checked!==v)el(k).click();
  }
  return open;
 },{text:JSON.stringify(doc),q,mode});
 if(id==='C'||id==='D'||follow&&id==='B')await page.waitForFunction(()=>rdPilot.read().state==='ready');
 log({phase:'startup',id,start,opened,ready:time()-t,worker:await page.evaluate(()=>window.rdPilot?.read())});
 return page;
}
async function clock(page){
 const samples=[];
 for(let i=0;i<5;i++){
  const a=time(),b=await page.evaluate(()=>performance.now()),c=time();
  samples.push({error:(c-a)/2,offset:b-(a+c)/2});
 }
 return samples.sort((a,b)=>a.error-b.error)[0];
}
async function trial(id,i,condition){
 const page=pages[id];
 if(follow)await page.evaluate(v=>el('dy').value=String(v),condition==='varied'?0.5+i/32:1);
 await page.bringToFront();
 const button=page.locator('#nw-preview');
 await button.scrollIntoViewIfNeeded();
 const pos=await page.evaluate(()=>{
  const point=k=>{const r=el(k).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};};
  const map=point('map'),btn=point('preview');
  if(document.elementFromPoint(map.x,map.y)!==el('map'))throw Error('map is covered');
  return {map,btn};
 });
 await page.mouse.move(pos.btn.x,pos.btn.y);
 await wait(100);
 const {offset,error}=await clock(page);
 await page.evaluate(()=>{
  const row=window.obs={zoom:el('zoom').textContent,gap:0};
  const now=()=>performance.now(),frame=fn=>requestAnimationFrame(()=>requestAnimationFrame(fn));
  let last=now();
  function tick(){const t=now();row.gap=Math.max(row.gap,t-last);last=t;if(!row.done)requestAnimationFrame(tick);}
  el('preview').addEventListener('click',e=>{row.click=last=now();row.trusted=e.isTrusted;requestAnimationFrame(tick);},{capture:true,once:true});
  const wheel=e=>{row.wheel=now();row.wheelTrusted=e.isTrusted;};
  el('map').addEventListener('wheel',wheel,{capture:true,once:true});
  const observer=new MutationObserver(()=>{
   if(!row.click)return;
   const z=el('zoom').textContent;
   if(z!==row.zoom&&!row.changed){row.changed=z;frame(()=>row.camera=now());}
   if(!row.result&&el('effects').textContent&&(!el('apply').disabled||el('status').textContent.startsWith('Worker Review ready'))){
    row.result=now();frame(()=>row.done=now());
   }
  });
  for(const k of ['zoom','effects','status'])observer.observe(el(k),{subtree:true,childList:true,characterData:true});
  window.cleanProbe=()=>{observer.disconnect();el('map').removeEventListener('wheel',wheel,true);};
 });
 await page.mouse.down();
 const dispatch=time()+offset;
 const releasing=page.mouse.up();
 let sent;
 if(condition==='wheel'){
  await wait(70);
  const moving=page.mouse.move(pos.map.x,pos.map.y);
  await wait(70);sent=time()+offset;
  await Promise.all([moving,page.mouse.wheel(0,-60)]);
 }
 await releasing;
 await page.waitForFunction(w=>obs.done&&(!w||obs.camera),condition==='wheel',{timeout:10000});
 const row=await page.evaluate(()=>{
  cleanProbe();return {...obs,effects:el('effects').textContent,disabled:el('apply').disabled,spent:window.rdPilot?.spent()??Mappo.edit.lastAttempt().work.spent,worker:window.rdPilot?.read(),undo:Mappo.edit.history().undo};
 });
 assert(row.trusted&&row.undo===0&&row.disabled===(id==='C'||id==='D'||follow&&id==='B'));
 assert.deepEqual(row.effects.match(/e:[a-f0-9]{32}:\d+/g)?.sort(),[q.targetId,q.targetId.replace(/9998$/,'9999')].sort());
 if(sent)assert(row.wheelTrusted&&row.changed!==row.zoom&&sent>row.click&&sent<row.result);
 const key=i+condition;
 if(!cost.has(key))cost.set(key,row.spent);
 assert.equal(row.spent,cost.get(key));
 const witness=id==='A'?null:hash(await page.evaluate(()=>rdPilot.inspect()));
 if(witness){const k=condition==='varied'?i:'fixed';if(!plans.has(k))plans.set(k,witness);assert.equal(witness,plans.get(k));}
 effects??=row.effects;assert.equal(row.effects,effects);
 const result={phase:i<0?'setup':'measured',condition,id,i,error,dispatch,sent,...row,witness,
  completion:row.done-row.click,input:sent?row.camera-sent:null,queue:sent?row.wheel-sent:null};
 if(combined)result.cancel=await page.evaluate(async()=>{
  const t=performance.now();el('cancel').click();
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  if(el('effects').textContent||Mappo.edit.history().undo!==0)throw Error('Cancel failed');
  return performance.now()-t;
 });
 log(result);
 console.log(i,id,condition,Math.round(result.completion),Math.round(result.input??0));
 if(!combined)await page.evaluate(()=>el('cancel').click());
 if(sent){
  await page.mouse.move(pos.map.x,pos.map.y);await page.mouse.wheel(0,60);
  await page.waitForFunction(z=>el('zoom').textContent===z,row.zoom,{timeout:3000});
  await wait(230);
 }
}
// Optional independent cancellation series. Send Escape from the driver
// while the synchronous application is unable to run a page timer.
async function escapeTrial(id,i){
 const page=pages[id];await page.bringToFront();
 if(id==='C'&&i>0){
  // Re-prime a disposable worker. Recovery is separately timed in probes.
  await page.evaluate(()=>el('preview').click());
  await page.waitForFunction(()=>el('effects').textContent.length>0);
  await page.evaluate(()=>el('cancel').click());
 }
 const button=page.locator('#nw-preview');await button.scrollIntoViewIfNeeded();
 const r=await button.boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);
 const {offset,error}=await clock(page);
 await page.evaluate(()=>{
  const row=window.escapeObs={};
  el('preview').addEventListener('click',e=>{row.click=performance.now();row.trusted=e.isTrusted;},{capture:true,once:true});
  document.addEventListener('keydown',e=>{row.key=performance.now();row.trustedKey=e.isTrusted&&e.key==='Escape';},{capture:true,once:true});
  const observer=new MutationObserver(()=>{
   if(el('effects').textContent)row.review??=performance.now();
   if(row.key&&el('status').textContent==='Move canceled'&&!el('effects').textContent){
    observer.disconnect();requestAnimationFrame(()=>requestAnimationFrame(()=>row.ack=performance.now()));
   }
  });
  observer.observe(el('status'),{subtree:true,childList:true,characterData:true});
 });
 await page.mouse.down();const up=page.mouse.up();
 await wait(140);const sent=time()+offset;
 await Promise.all([up,page.keyboard.press('Escape')]);
 await page.waitForFunction(()=>escapeObs.ack,null,{timeout:6000});
 const row=await page.evaluate(()=>({...escapeObs,undo:Mappo.edit.history().undo,disabled:el('apply').disabled}));
 assert(row.trusted&&row.trustedKey&&row.click<sent&&row.undo===0&&row.disabled);
 if(id==='C')assert(!row.review);
 else assert(row.review>sent);
 log({phase:'escape',i,id,sent,error,...row,input:row.ack-sent});
}
// Separate untimed check. Compare exact plans and backing canvas bytes
// within a browser, including a close camera and a zoom transition.
async function visuals(){
 for(const fit of [true,false]){
  doc.workspace.view.fitOnLoad=fit;
  const refs=[];
  for(const id of combined?'BD':'BC'){
   const page=await fresh(id);
   if(!fit)await page.evaluate(()=>el('focus-selection').click());
   for(const [index,dy] of (art?[0.5,0.25]:[1,1,1,0.5,0.5,0.5,0.5,0.5]).entries()){
    if(index===5)await page.evaluate(k=>el(k).click(),fit?'zoom-in':'zoom-out');
    await page.evaluate(v=>{el('dy').value=String(v);el('preview').click();},dy);
    await page.waitForFunction(()=>el('status').textContent.startsWith('Worker Review ready'));
    await wait(250);
    const r=await page.evaluate(()=>({
     pixels:el('map').toDataURL(),zoom:el('zoom').textContent,
     plan:rdPilot.inspect(),display:rdPilot.read().display,disabled:el('apply').disabled
    }));
    assert(r.disabled&&r.plan&&r.pixels.length>1000);
    const item={pixels:hash(r.pixels),plan:hash(r.plan),zoom:r.zoom};
    log({phase:'visual',id,fit,index,dy,...item,display:r.display});
    if(id==='B')refs.push(item);
    else{
     assert.deepEqual(item,refs[index]);
     if(combined){
      const partial=[1,1,1,2,2,3,3,3][index];
      assert.equal(r.display.partial,fit&&!art?partial:0);
      assert.equal(r.display.hits,fit&&!art?index+1-partial:0);
      assert.equal(r.display.fullDraw,fit&&!art?0:index+1);
     }else if(art){
      assert.equal(r.display.partial,0);
      assert.equal(r.display.full,index+1);
     }else if(region)assert.equal(r.display.partial,fit?index+1:0);
     else assert.equal(r.display.hits,[0,0,1,1,1,1,1,2][index]);
     assert(r.display.bytes<=8388608);
    }
    await page.evaluate(()=>el('cancel').click());
   }
   if(!art)assert.notEqual(refs[4].zoom,refs[5].zoom);
   assert.notEqual(refs[1].plan,refs[art?0:3].plan);
   if(!fit)assert.notEqual(refs[1].pixels,refs[art?0:3].pixels);
   await page.close();
  }
 }
}
let effects;const plans=new Map();const cost=new Map();
try{
 log({phase:'machine',regional:combined?hash(readFileSync(regional)):null,engine,mode,version:browser.version(),prior:follow?hash(readFileSync(prior)):null,baseline:rdBaseline,candidate:hash(readFileSync(pilot)),scene:hash(doc),n:+n});
 if(art||follow&&process.argv[11]==='visual')await visuals();
 else{
 for(const id of combined?'ABCD':'ABC')pages[id]=await fresh(id);
 const orders=combined?['ABDC','BCAD','CDBA','DACB']:['ABC','CBA','BCA','ACB','CAB','BAC'];
 if(process.argv[9]==='escape'){
  for(let i=0;i<+n;i++)for(const id of orders[i%orders.length])await escapeTrial(id,i);
 }else for(let i=-3;i<+n;i++){
  for(const condition of i===-3?['quiet']:i%2?['wheel','quiet']:['quiet','wheel']){
   for(const id of orders[(i+6+(condition==='wheel'?1:0))%orders.length])await trial(id,i,condition);
  }
 }
 if(follow)for(let i=0;i<+n;i++)for(const id of orders[i%orders.length])await trial(id,i,'varied');
 }
 assert.deepEqual(faults,[]);log({phase:'end'});
}catch(e){
 log({phase:'failure',message:e.message,faults});
 for(const [id,p] of Object.entries(pages))console.error(id,await p.evaluate(()=>[window.obs,el('status').textContent,window.rdPilot?.read()]));
 throw e;
}finally{await browser.close();}
