import {SUPPORTED_BROWSERS, chromiumExecutable} from './native-browser-policy.mjs';
// Opt-in diagnostics. Never imported by the application or a CI worker.
import assert from 'node:assert/strict';
import {readFileSync,appendFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cpus,availableParallelism,totalmem,freemem,loadavg,release} from 'node:os';
import {hash,loadScene} from './royal-stewardship-rs08-fixtures.mjs';
import {verifyNativePreview} from './native-playable.mjs';
const [dir,engine,kind,index,limit]=process.argv.slice(2);
const session=Number(index),out=resolve(dir,[kind,engine,index].join('-')+'.jsonl');
const html=resolve('artifacts/native-preview/mappo-new-world.html');
const manifest=await verifyNativePreview();
const viewport={width:1600,height:1000};
const engineType=(await import('playwright')).chromium;
assert(SUPPORTED_BROWSERS.includes(engine)&&[0,1,2].includes(session));
assert(!existsSync(out),'use a clean output directory');
const browser=await engineType.launch({headless:true,...(chromiumExecutable(process.env.RS08_CHROMIUM)?{executablePath:process.env.RS08_CHROMIUM}:{})});
const write=row=>appendFileSync(out,JSON.stringify(row)+'\n');
const probe=()=>{
 // Capture before the application listener, bubble after synchronous submission.
 // A second animation frame is only an opportunity for presentation.
 window.arm=(type,id,observe=true)=>{
  window.sample=null;
  const target=document.getElementById('nw-'+id);
  const event=e=>e.target===target||target.contains(e.target);
  let start,change=null;
  const observer=observe&&type==='click'?new MutationObserver(()=>{
   if(start!==undefined&&change===null)change=performance.now()-start;
  }):null;
  function begin(e){
   if(!event(e))return;
   document.removeEventListener(type,begin,true);
   observer?.observe(document.getElementById('nw-status'),{childList:true,subtree:true,characterData:true});
   start=performance.now();
  }
  function end(e){
   if(!event(e))return;
   const handler=performance.now()-start;
   document.removeEventListener(type,end,false);
   const trusted=e.isTrusted,prevented=e.defaultPrevented;
   requestAnimationFrame(()=>{
    const opportunity=performance.now()-start;
    observer?.disconnect();
    requestAnimationFrame(()=>{
     window.sample={handler,opportunity,proxy:performance.now()-start,change,trusted,prevented};
    });
   });
  }
  document.addEventListener(type,begin,true);
  document.addEventListener(type,end,false);
 };
};
async function listen(page,type,id,trigger,observe=true){
 await page.evaluate(args=>window.arm(...args),[type,id,observe]);
 const t=performance.now();await trigger();
 await page.waitForFunction(()=>window.sample!==null,null,{timeout:15000});
 const row=await page.evaluate(()=>window.sample);
 assert(row.trusted);if(type==='wheel')assert(row.prevented);
 return {...row,driver:performance.now()-t};
}
async function fresh(dpr=1){
 const page=await browser.newPage({offline:true,viewport,deviceScaleFactor:dpr});
 page.setDefaultTimeout(25000);
 const faults=[];page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
 await page.addInitScript(probe);
 const start=performance.now();
 await page.goto(pathToFileURL(html).href);
 await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
 write({phase:'startup',dpr,driver:performance.now()-start,...await page.evaluate(()=>{
  const gl=document.createElement('canvas').getContext('webgl'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
  return {navigation:performance.getEntriesByType('navigation')[0].loadEventEnd,heap:performance.memory?.usedJSHeapSize??null,
   renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,dpr:devicePixelRatio};
 })});
 return {page,close:async()=>{await page.close();assert.deepEqual(faults,[]);}};
}
async function edit(){
 const {page,close}=await fresh(),get=id=>page.locator('#nw-'+id);
 const {record,bytes}=loadScene(dir,'connected'),doc=JSON.parse(bytes);
 const {targetId,dx,dy}=record.actions[0];
 const q=kind==='direct'?{operation:'translate-direct',targetId,dx,dy}:record.actions[0];
 const position=doc.project.world.entities.find(e=>e.id===q.targetId).geometry.transform;
 doc.workspace.view.camera={x:position.x,y:position.y,zoom:4};
 const approved=[q.targetId,q.targetId.replace(/9998$/,'9999')];
 const plan={q,approved,camera:doc.workspace.view.camera,order:['import','select','preview','apply','verify']};
 write({phase:'plan',input:hash(doc),plan,actions:hash(plan)});
 await page.evaluate(text=>{window.scene=text;},JSON.stringify(doc));
 const count=limit?Number(limit):[34,33,33][session];
 for(let i=-3;i<count;i++){
  const phase=i===-3?'cold':i<0?'warmup':'measured';
  const open=await page.evaluate(({targetId,dx,dy,operation})=>{
   const t=performance.now();Mappo.world.importArchive({text:window.scene,replace:true});
   const open=performance.now()-t,get=k=>document.getElementById('nw-'+k);
   get('tool-select').click();
   if(get('all-controls').getAttribute('aria-expanded')!=='true')get('all-controls').click();
   const select=get('entity');select.value=targetId;select.dispatchEvent(new Event('change',{bubbles:true}));
   for(const field of ['dx','dy']){const el=get(field);for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;el.value=String(field==='dx'?dx:dy);}
   const unified=operation!=='translate-direct';
   const flags={unified,adaptive:false,reconstruct:false,...(!unified?{'access-repair':false}:{})};
   for(const [id,checked] of Object.entries(flags))if(get(id).checked!==checked)get(id).click();
   if(Mappo.edit.history().undo!==0||select.value!==targetId||Object.entries(flags).some(([id,checked])=>get(id).checked!==checked))throw Error('invalid setup');
   return open;
  },q);
  const review=await listen(page,'click','preview',()=>get('preview').click());
  const info=await page.evaluate(()=>({work:Mappo.edit.lastAttempt().work,effects:document.getElementById('nw-effects').textContent,status:document.getElementById('nw-status').textContent}));
  if(!await get('apply').isEnabled()){write({phase,i,status:'refusal',info});throw Error(info.status);}
  assert.deepEqual(info.effects.match(/e:[a-f0-9]{32}:\d+/g)?.sort(),[...approved].sort(),info.effects);
  const apply=await listen(page,'click','apply',()=>get('apply').click());
  const after=await page.evaluate(targetId=>{
   const e=Mappo.world.getSnapshot().project.world.entities.find(x=>x.id===targetId);
   return {position:e.geometry.transform,undo:Mappo.edit.history().undo,work:Mappo.edit.lastAttempt().work,heap:performance.memory?.usedJSHeapSize??null};
  },q.targetId);
  assert.equal(after.undo,1);assert.deepEqual(after.position,{...position,y:position.y+1});
  assert(info.work.success&&after.work.success);
  write({phase,i,status:'success',open,review,apply,reviewWork:info.work.spent,applyWork:after.work.spent,heap:after.heap});
  if(i%5===0)console.log(engine,session,i,review.handler,apply.handler);
 }
 await close();
}
write({phase:'machine',engine,kind,session,version:browser.version(),viewport,manifest,cpu:cpus()[0].model,
 cores:availableParallelism(),os:release(),totalmem:totalmem(),free:freemem(),load:loadavg(),at:new Date()});
try{
 if(kind==='edit'||kind==='direct')await edit();
 else if(['nav','stress'].includes(kind))await navigate();
 else throw Error('unknown series');
 write({phase:'end',at:new Date(),free:freemem(),load:loadavg()});
}catch(e){write({phase:'failure',status:e.name==='TimeoutError'?'timeout':'error',message:e.message.slice(0,400)});throw e;}
finally{await browser.close();}

async function navigate(){
 const {nwReadMountedArchive}=await import('./native-browser-helpers.mjs');
 const details=['ground','water','road','roof','scatter'];
 const cases=[['connected','local'],['connected','fit'],['illustrated','local'],['illustrated','fit'],
  ['flat','local'],['flat','fit'],['illustrated','fit','physical'],
  ...details.map(d=>['illustrated','fit',d]),['illustrated','fit','artistic',2]];
 const matrix=kind==='stress'?[['citywide','local'],['citywide','fit']]:cases;
 for(const [scene,camera,mode='artistic',dpr=1] of matrix){
  const id=[scene,camera,mode,dpr].join('-');
  const {record,bytes}=loadScene(dir,scene),{page,close}=await fresh(dpr);
  const get=id=>page.locator('#nw-'+id);
  const input=JSON.parse(bytes);
  const openStart=performance.now();
  await get('open').setInputFiles({name:scene+'.json',mimeType:'application/json',buffer:bytes});
  await page.waitForFunction(()=>!document.getElementById('nw-open').hasAttribute('aria-busy'));
  assert.equal(await get('status').textContent(),'Native archive opened');
  const open=performance.now()-openStart;
  const settings=await page.evaluate(({camera,mode,details})=>{
   const el=k=>document.getElementById('nw-'+k);
   if(camera==='fit')el('fit').click();
   const select=el('display-mode');select.value=mode==='physical'?'physical':'artistic';
   select.dispatchEvent(new Event('change'));
   if(details.includes(mode))el(mode+'-detail').click();
   return {mode:select.value,enabled:details.filter(k=>el(k+'-detail').checked)};
  },{camera,mode,details});
  assert.deepEqual(settings.enabled,details.filter(k=>k!==mode));
  assert.equal(settings.mode,mode==='physical'?'physical':'artistic');
  const canvas=get('map'),r=await canvas.boundingBox();
  const x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);
  const save=()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true});
  const before=await save();
  const action={id,x,y,delta:[-60,60],warm:4,frames:limit?Number(limit):kind==='stress'?2:100,settings,camera:before.workspace.view.camera};
  write({phase:'plan',id,input:record.sha256,action,actions:hash(action),open,save:before.harness});
  await page.mouse.move(x,y);
  const n=limit?Number(limit):kind==='stress'?2:100;
  for(let i=-4;i<n;i++){
   const delta=action.delta[i&1];
   const sample=await listen(page,'wheel','map',()=>page.mouse.wheel(0,delta));
   write({phase:i===-4?'cold':i<0?'warmup':'measured',id,i,status:'success',...sample});
  }
  // Observer overhead is isolated from the trusted wheel series. Alternate
  // instrumented and plain synthetic pairs and time the same JS dispatch.
  const diagnostic=await page.evaluate(async({x,y})=>{
   const c=document.getElementById('nw-map'),rows=[];
   const settle=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
   for(const observed of [false,true,true,false]){
    for(const deltaY of [-60,60]){
     if(observed)window.arm('wheel','map');
     const ev=new WheelEvent('wheel',{clientX:x,clientY:y,deltaY,bubbles:true,cancelable:true});
     const t=performance.now();c.dispatchEvent(ev);
     rows.push({observed,trusted:ev.isTrusted,ms:performance.now()-t});
     await settle();
    }
   }
   const t=performance.now(),pixel=c.getContext('2d').getImageData(0,0,1,1).data;
   return {synthetic:rows,forcedReadback:performance.now()-t,rgba:[...pixel],heap:performance.memory?.usedJSHeapSize??null,undo:Mappo.edit.history().undo};
  },{x,y});
  const after=await save(),end=after.workspace.view.camera;
  write({phase:'diagnostic',id,...diagnostic,end,save:after.harness});
  assert.equal(diagnostic.undo,0);
  for(const key of ['x','y','zoom'])assert(Math.abs(end[key]-action.camera[key])<.001,'unbalanced wheel pair '+id+' '+key);
  if(scene==='illustrated'&&camera==='local'){
   const roof=input.project.world.entities.find(e=>e.id===record.actions[0]);
   assert.deepEqual(action.camera,record.camera);
   await get('tool-select').click();
   const rect=await canvas.boundingBox();
   const hit=await listen(page,'click','map',()=>page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2));
   assert.equal(await get('selected-id').textContent(),roof.id);
   const saved=await page.evaluate(nwReadMountedArchive);
   const authored=({savedAt,workspace,...v})=>v;
   assert.deepEqual(authored(saved),authored(input));
   const reopen=await page.evaluate(text=>{
    const start=performance.now();Mappo.world.importArchive({text,replace:true});
    return performance.now()-start;
   },JSON.stringify(saved));
   assert.deepEqual(authored(await page.evaluate(nwReadMountedArchive)),authored(input));
   write({phase:'replay',id,roof:roof.id,hit,reopen,authored:hash(authored(input))});
  }
  console.log(engine,session,id,action.camera);
  await close();
 }
}
