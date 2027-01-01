import {SUPPORTED_BROWSERS, chromiumExecutable} from './native-browser-policy.mjs';
// Opt-in diagnostics. Never imported by the application or a CI worker.
import assert from 'node:assert/strict';
import {readFileSync,appendFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cpus,availableParallelism,totalmem,freemem,loadavg,release} from 'node:os';
import {hash,loadScene} from './royal-stewardship-rs08-fixtures.mjs';
// Paired Review, Apply and history follow-up. Use the frozen RS-08 connected input and
// the same trusted click and second-frame observer for both standalone builds.
const [dir,engine,kind,entry,candidate,out,limit='10']=process.argv.slice(2);
const builds=[entry,candidate].map(file=>({file:resolve(file),sha256:hash(readFileSync(file))}));
const count=Number(limit);
assert(Number.isSafeInteger(count)&&count>0&&['direct','edit'].includes(kind));
assert(SUPPORTED_BROWSERS.includes(engine)&&!existsSync(out));
const viewport={width:1600,height:1000};
const engineType=(await import('playwright')).chromium;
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
async function fresh({file:html,sha256},dpr=1){
 const page=await browser.newPage({offline:true,viewport,deviceScaleFactor:dpr});
 page.setDefaultTimeout(25000);
 const faults=[];page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
 await page.addInitScript(probe);
 const start=performance.now();
 await page.goto(pathToFileURL(html).href);
 await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
 write({phase:'startup',sha256,dpr,driver:performance.now()-start,...await page.evaluate(()=>{
  const gl=document.createElement('canvas').getContext('webgl'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
  return {navigation:performance.getEntriesByType('navigation')[0].loadEventEnd,heap:performance.memory?.usedJSHeapSize??null,
   renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,dpr:devicePixelRatio};
 })});
 return {page,close:async()=>{await page.close();assert.deepEqual(faults,[]);}};
}
async function edit(){
 const pages=[];
 const {record,bytes}=loadScene(dir,'connected'),doc=JSON.parse(bytes);
 const {targetId,dx,dy}=record.actions[0];
 const q=kind==='direct'?{operation:'translate-direct',targetId,dx,dy}:record.actions[0];
 const position=doc.project.world.entities.find(e=>e.id===q.targetId).geometry.transform;
 doc.workspace.view.camera={x:position.x,y:position.y,zoom:4};
 const approved=[q.targetId,q.targetId.replace(/9998$/,'9999')];
 const plan={q,approved,camera:doc.workspace.view.camera,order:['import','select','preview','apply','undo','redo','verify']};
 write({phase:'plan',input:hash(doc),plan,actions:hash(plan)});
 for(const build of builds){
  const {page,close}=await fresh(build);
  await page.evaluate(text=>{window.scene=text;},JSON.stringify(doc));
  pages.push({page,close,build});
 }
 let expected;const workByBuild=new Map();
 for(let i=-3;i<count;i++)for(const {page,build} of i%2?[...pages].reverse():pages){
  await page.bringToFront();
  const get=id=>page.locator('#nw-'+id);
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
  const digestProject=()=>page.evaluate(async()=>{
   const bytes=new TextEncoder().encode(JSON.stringify(Mappo.world.getSnapshot().project));
   const digest=await crypto.subtle.digest('SHA-256',bytes);
   return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  });
  const project=await digestProject();
  const undo=await listen(page,'click','undo',()=>get('undo').click());
  const undone=await digestProject();
  assert.equal(await page.evaluate(()=>Mappo.edit.history().redo),1);
  assert.notEqual(undone,project);
  const redo=await listen(page,'click','redo',()=>get('redo').click());
  assert.equal(await digestProject(),project);
  assert.equal(await page.evaluate(()=>Mappo.edit.history().undo),1);
  assert(after.work.spent<=4000000);
  if(!workByBuild.has(build.sha256))workByBuild.set(build.sha256,after.work.spent);
  assert.equal(after.work.spent,workByBuild.get(build.sha256));
  const witness={project,undone,effects:info.effects,reviewWork:info.work.spent};
  expected??=witness;assert.deepEqual(witness,expected);
  write({phase,i,sha256:build.sha256,project,status:'success',open,review,apply,undo,redo,undone,reviewWork:info.work.spent,applyWork:after.work.spent,heap:after.heap});
  if(i%5===0)console.log(engine,kind,i,review.handler,apply.handler);
 }
 for(const {close} of pages)await close();
}
write({phase:'machine',engine,kind,builds:builds.map(b=>b.sha256),version:browser.version(),viewport,cpu:cpus()[0].model,
 cores:availableParallelism(),os:release(),totalmem:totalmem(),free:freemem(),load:loadavg(),at:new Date()});
try{
 await edit();
 write({phase:'end',at:new Date(),free:freemem(),load:loadavg()});
}catch(e){write({phase:'failure',status:e.name==='TimeoutError'?'timeout':'error',message:e.message.slice(0,400)});throw e;}
finally{await browser.close();}
