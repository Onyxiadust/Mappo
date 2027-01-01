import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// RD-04E — only GitHub Actions launches a browser or builds these contenders.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {waters2kInputs} from './royal-waters-2k-browser.mjs';
import {rdEditorBuild} from './royal-dispatch-editor.mjs';
const env=process.env,[engine,route]=process.argv.slice(2),transfer=route.startsWith('transfer-'),reuse=transfer||route.startsWith('reuse-'),profile=route.startsWith('profile-'),batch=route.startsWith('parallel-'),series=reuse||profile||batch||route.startsWith('series-'),out=transfer?'artifacts/rd19':reuse?'artifacts/rd15':profile?'artifacts/rd12':batch?'artifacts/rd11':series?'artifacts/rd04i':'artifacts/rd04e';
assert(env.GITHUB_ACTIONS==='true'&&env.GITHUB_REPOSITORY==='Onyxiadust/Mappo'&&env.GITHUB_REF==='refs/heads/feature/new-world-native-foundation'&&env.GITHUB_RUN_ID);
const arm=route.replace(/^(editor|series|parallel|profile|reuse|transfer)-/,'');
const trial=reuse&&/^(small|layout|pair|start|bytes|shape)[0-3]$/.test(arm);
const version=transfer?(arm.startsWith('start')?'rd16':arm.startsWith('bytes')?'rd17':arm.startsWith('shape')?'rd18':'rd19'):null;
const reuseMode=reuse?(arm.startsWith('small')?'rd13':arm.startsWith('layout')?'rd14':'rd15'):null;
const verifyReuse=reuse&&arm==='audit';
const isolated=['idle','delta','inspector','cache'].includes(arm)&&series;
const variant=isolated?arm:series?'combined':'legacy';
const contention=batch&&/^interrupt[0-3]$/.test(arm);
const compare=batch&&/^compare[0-3]$/.test(arm);
const audit=batch&&['audit','unavailable','sequence','recover','group','copy','delete','rotate','resize','direct'].includes(arm);
const mode=trial||contention||compare||['audit','unavailable'].includes(arm)||isolated||['pause','sequence','boundary'].includes(arm)?'move':arm;
const actions={move:'preview',direct:'preview',group:'preview',rotate:'rotate',resize:'resize',delete:'retire',copy:'duplicate',cache:'preview',recover:'preview',wheel:'preview'};
assert(SUPPORTED_BROWSERS.includes(engine)&&Object.hasOwn(actions,mode));
mkdirSync(out,{recursive:true});
const log=x=>appendFileSync(out+'/events.jsonl',JSON.stringify(x)+'\n');
const file='artifacts/native-preview/mappo-new-world.html',source=readFileSync(file,'utf8');
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const html=rdEditorBuild(source,false,variant,{transfer:version,reuse:reuseMode,verifyReuse,profile,audit,unavailable:arm==='unavailable'}),candidate=out+(reuse?'/'+(verifyReuse?'audit':'MappoStudio-'+(version??reuseMode).toUpperCase())+'.html':profile?'/profile.html':batch?'/MappoStudio-RD11.html':series?'/MappoStudio-RD04I.html':'/MappoStudio-RD04E.html');
const prior=out+'/previous.html';
if(transfer){
 const old=rdEditorBuild(source,false,'combined',{reuse:'rd15'});
 assert.equal(hash(old),'a74ddc8c1bbe3913c6e35f9bfbf4ce3e555e100df0c88dcb8f0f63e9af05e25f');
 writeFileSync(prior,old);
}else if(profile||reuse){
 const old=rdEditorBuild(source);
 assert.equal(hash(old),'4cdb46f8f94fe4f4322c7e2ccf9ff2ec72c6ab1567615d086c849d2562aaad9c');
 writeFileSync(prior,old);
}else if(batch){
 const old=(await import('../../artifacts/rd08-source/scripts/development/royal-dispatch-editor.mjs')).rdEditorBuild(source);
 assert.equal(hash(old),'943437568372987f338e78e8032abd361565a337662bfe8cbab056c3e49bc7c5');
 writeFileSync(prior,old);
}else if(series){
 const old=(await import('../../artifacts/rd04e-source/scripts/development/royal-dispatch-editor.mjs')).rdEditorBuild(source);
 assert.equal(hash(old),'d891314b84e9b633073cca987b4cb79b833b7e85693da48c819396ce137278a8');
 writeFileSync(prior,old);
}
writeFileSync(candidate,html);
const warm=out+'/test-warm.html';
if(mode==='cache')writeFileSync(warm,rdEditorBuild(source,true,'legacy'));
const city=waters2kInputs().document,buildings=city.project.world.entities.filter(e=>e.kind==='building');
const target=buildings.at(-1),id=target.id,t=target.geometry.transform,dx=t.x>350?-200:200;
const other=buildings.filter(e=>e.id!==id&&e.geometry.transform.y===t.y).sort((a,b)=>Math.abs(a.geometry.transform.x-t.x)-Math.abs(b.geometry.transform.x-t.x))[0];
let text=JSON.stringify(city);
const meta={source:env.GITHUB_SHA,run:env.GITHUB_RUN_ID,engine,mode,arm,variant,reuseMode,transferVersion:version,verifyReuse,standard:hash(source),worker:hash(html),fixture:hash(text)};
const browser=await (await import('playwright')).chromium.launch({headless:true});
const errors=[];let count=0;
async function open(build){
 const p=await browser.newPage({viewport:{width:1600,height:1000},offline:true});
 p.on('pageerror',e=>errors.push(e.stack?.slice(0,480)||e.message));
 p.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))errors.push(r.url().slice(0,90));});
 p.on('dialog',d=>d.accept());
 const worker=build!=='standard';
 await p.addInitScript(worker=>{
  window.el=k=>document.getElementById('nw-'+k);
  window.info=()=>document.getElementById('rd-info');
  window.frames2=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
  window.problem=()=>[info()?.textContent,el('status')?.textContent,el('diagnostic')?.textContent?.slice(0,180)].join(' / ');
  const create=URL.createObjectURL.bind(URL);
  URL.createObjectURL=b=>{if(b.type==='application/json')window.saved=b;return create(b);};
  HTMLAnchorElement.prototype.click=function(){if(!this.download)throw Error('Unexpected link');};
  window.act=async k=>{
   const begin=performance.now(),b=k.startsWith('rd-')?document.getElementById(k):el(k);
   if(!b||b.disabled)throw Error('Disabled '+k+' '+problem());
   b.click();if(k==='apply')b.click();
   const synchronous=performance.now()-begin;
   if(worker){
    while(!['failed','ready','standard'].includes(info().dataset.phase)){
     if(performance.now()-begin>60000)throw Error('Timeout '+k+' '+problem());
     await new Promise(requestAnimationFrame);
    }
    if(info().dataset.phase!=='ready')throw Error('Failed '+k+' '+problem());
   }
   await frames2();
   const elapsed=performance.now()-begin;
   if(['preview','rotate','resize','retire','duplicate'].includes(k)&&el('apply').disabled)throw Error('No proposal '+k+' '+problem());
   const d=info()?.dataset;
   return {elapsed,synchronous,handoff:d?.handoff,native:+d?.workerMs||0,fast:d?.fast,compact:d?.compact,
    metrics:JSON.parse(d?.metrics??'null'),idle:JSON.parse(d?.idle??'null')};
  };
 },worker);
 await p.goto(pathToFileURL(resolve(worker?build==='previous'?prior:build==='warm'?warm:candidate:file)).href);
 await p.waitForFunction(()=>el('status')?.textContent==='Native city generated',null,{timeout:12000}).catch(()=>{throw Error('Startup '+JSON.stringify(errors));});
 await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true});},text);
 return p;
}
const digest=async p=>hash(await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project));
async function sample(build,round){
 const w=build!=='standard',p=await open(build);
 log({phase:'start',build,round});
 try{
  await p.evaluate(async({id,second,mode,dx})=>{
   if(mode==='group'){
    Mappo.edit.preview({operation:'group-translate',targetIds:[id,second],dx:0,dy:.25});
    el('cancel').click();
   }else{
    el('entity').value=id;el('entity').dispatchEvent(new Event('change',{bubbles:true}));
    if(el('selected-kind').textContent!=='building')throw Error('Selection failed '+problem());
   }
   await frames2();
  },{id,second:other.id,mode,dx});
  const original=series?await digest(p):null;
  const setup=w?await p.evaluate(()=>act('rd-switch')):null;
  if(batch&&['worker','packed'].includes(build))await p.evaluate(build=>document.getElementById('rd-parallel').value=build==='worker'?'parallel':'packed',build);
  const prepared=w?await p.evaluate(()=>JSON.parse(info().dataset.prepared)):null;
  if(transfer&&build==='worker'&&['rd16','rd19'].includes(version))assert.equal(setup.handoff,'canonical');
  if(build==='warm')assert(prepared?.success);
  await p.evaluate(({mode,dx})=>{
   el('dx').value='0';el('dy').value='.25';el('unified').checked=mode!=='direct';
   el('angle').value='.25';el('scale-factor').value='.95';
   el('copy-dx').value=String(dx);el('copy-dy').value='0';
  },{mode,dx});
  const act=k=>p.evaluate(k=>act(k),k);
  // Selecting the pair above prepared standard's first group review.
  // The fresh worker has no such state. Give it the same preview/cancel.
  if(mode==='group'&&w){await act('preview');await act('cancel');}
  const base=original??await digest(p);
  if(series&&['pause','idle','boundary'].includes(arm)){
   await p.waitForTimeout(arm==='boundary'?735:1800);
  }
  if(mode==='recover'&&w){
   await p.evaluate(async id=>{
    let denied=false;
    try{Mappo.edit.preview({operation:'translate-direct',targetId:id,dx:0,dy:.25});}catch{denied=true;}
    if(!denied)throw Error('Synchronous write path available');
    el('preview').click();el('cancel').click();
    while(info().dataset.phase==='review')await new Promise(requestAnimationFrame);
    if(!el('apply').disabled)throw Error('Late review remained usable');
   },id);
   await act('preview');
   await p.evaluate(()=>{el('dy').value='.5';el('dy').dispatchEvent(new Event('input',{bubbles:true}));el('apply').click();el('dy').value='.25';});
   assert.equal(await digest(p),base);
  }
  let wheel=null;
  if(mode==='wheel'){
   const box=await p.locator('#nw-map').boundingBox();assert(box);
   await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
   await p.evaluate(()=>{
    const z=el('zoom').textContent;
    window.addEventListener('wheel',e=>{
     if(!e.isTrusted)return;
     const check=()=>{if(el('zoom').textContent!==z)requestAnimationFrame(()=>window.feedback=Date.now());else requestAnimationFrame(check);};
     requestAnimationFrame(check);
    },{once:true,capture:true});
    window.pending=new Promise(resolve=>setTimeout(()=>{window.started=Date.now();resolve(act('preview'));},60));
   });
   await new Promise(r=>setTimeout(r,105));
   const sent=Date.now();await p.mouse.wheel(0,-400);
   await p.waitForFunction(()=>window.feedback,null,{timeout:10000});
   wheel=await p.evaluate(sent=>({first:feedback-sent,offset:sent-started}),sent);
   assert(wheel.offset>=0&&wheel.first>=0);
  }
  const interrupt=contention&&['queued','running','previous'].includes(build);
  const first=interrupt?await p.evaluate(async build=>{
   const summary=document.getElementById('rd-summary');
   const begin=performance.now();
   document.getElementById('rd-detail').value='1024';
   document.getElementById('rd-report').click();
   if(build==='running'){
    await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('No dispatch '+summary.textContent)),4000);
     const observer=new MutationObserver(()=>{
      if(summary.dataset.phase==='running'){observer.disconnect();clearTimeout(timer);resolve();}
     });
     observer.observe(summary,{attributes:true});
    });
   }
   const phase=summary.dataset.phase;
   if(phase!==(build==='previous'?'busy':build))throw Error('Unexpected interruption '+phase);
   const wait=performance.now()-begin,result=await act('preview');
   if(summary.dataset.phase!=='idle')throw Error('Late report');
   return {...result,phase,wait};
  },build):mode==='wheel'?await p.evaluate(()=>window.pending):await act(actions[mode]);
  let repeat=null;
  if(mode==='cache'){
   await act('cancel');repeat=await act('preview');
  }
  const effects=await p.evaluate(()=>el('effects').textContent.trim().split('\n').map(x=>x.split(' ').at(-1)));
  assert(effects.length&&effects.every(Boolean));
  const apply=await act('apply');
  if(reuse&&build==='worker'){
   const c=apply.metrics;
   if(verifyReuse)assert(c.probes,'Missing rejection probes');
   if(transfer&&verifyReuse)assert(c.rangeProbes,'Missing comparison probes');
   if(transfer&&['rd18','rd19'].includes(version))assert(c.projectionHits>0,'No imported geometry reused');
   if(reuseMode!=='rd14')assert(c.addressHits>0&&c.orderHits>0,'Missing address or writer reuse '+JSON.stringify(c));
   if(reuseMode!=='rd13')assert(c.recordHits>0&&c.arrayHits>0,'Missing frozen layout reuse '+JSON.stringify(c));
  }
  if(profile&&build==='worker')for(const step of [first,apply])assert(step.metrics.spans.nwHostFreeze&&step.metrics.costs.native>0);
  if(batch&&build==='worker'){
   const expected=arm==='unavailable'?'fallback':['copy','delete'].includes(mode)?'serial':'parallel';
   for(const step of [first,apply]){
    assert.equal(step.metrics.drawing,expected,JSON.stringify(step.metrics));
    if(expected!=='serial')assert.equal(step.metrics.packedRows,4608);
   }
  }
  if(build==='packed')for(const step of [first,apply])assert.equal(step.metrics.drawing,'packed',JSON.stringify(step.metrics));
  if(batch&&['serial','queued','running'].includes(build))assert.equal(first.metrics.drawing,'serial');
  if(batch&&arm==='audit'&&build==='worker'){
   await p.evaluate(async()=>{
    const s=document.getElementById('rd-summary'),start=performance.now();
    document.getElementById('rd-report').click();
    while(s.dataset.phase!=='ready'){
     if(performance.now()-start>5000)throw Error(s.textContent);
     await new Promise(requestAnimationFrame);
    }
    if(!s.textContent.startsWith('2048 buildings'))throw Error(s.textContent);
   });
  }
  if(series&&build==='worker'){
   if(['idle','pause'].includes(arm))assert(first.idle?.success,'No successful preparation during idle window');
   if(['delta','combined'].includes(variant))assert(first.compact==='true'&&apply.compact==='true','Missing compact edit');
   if(['inspector','combined'].includes(variant))assert.equal(apply.fast,String(!['copy','delete'].includes(mode)));
  }
  const history=await p.evaluate(()=>Mappo.edit.history());assert.equal(history.undo,1,await p.evaluate(()=>problem()));
  const project=await digest(p);assert.notEqual(project,base);
  const inspector=await p.evaluate(()=>[el('selected-kind').textContent,el('selected-id').textContent,el('selection-count').textContent,el('counts').textContent]);
  if(mode==='recover'&&w){
   await act('rd-restart');assert.equal(await digest(p),project);
   await act('save');assert.equal(hash(await p.evaluate(async()=>JSON.parse(await saved.text()).project)),project);
  }
  const follow=[],states=[];
  const trace=async stage=>{
   await p.evaluate(()=>{el('dx').value='0';el('dy').value='-.25';el('unified').checked=true;});
   const preview=await act('preview');await act('cancel');
   follow.push({stage,preview});
  };
  if(['cache','sequence'].includes(arm)&&series)await trace('after-apply');
  const back=await act('undo');const undo=await digest(p);
  if(['cache','sequence'].includes(arm)&&series)await trace('after-undo');
  const forward=await act('redo');assert.equal(await digest(p),project);
  if(transfer&&build==='worker'&&['rd17','rd19'].includes(version)){
   assert(back.metrics.wordRanges>apply.metrics.wordRanges&&forward.metrics.wordRanges>back.metrics.wordRanges,'No word comparison during replay');
  }
  if(['cache','sequence'].includes(arm)&&series){
   await trace('after-redo');
   await p.evaluate(other=>{
    el('entity').value=other;el('entity').dispatchEvent(new Event('change',{bubbles:true}));
    el('dy').value='.25';el('unified').checked=true;el('zoom-in').click();
   },other.id);
   const preview=await act('preview'),commit=await act('apply');
   follow.push({stage:'next-building',preview,commit});
   states.push(await digest(p));
   assert.notEqual(states[0],project);
   await act('undo');assert.equal(await digest(p),project);
   await act('redo');assert.equal(await digest(p),states[0]);
   if(build==='worker')assert(follow.some(x=>x.preview.metrics.hits>0),'No immutable record reuse');
  }
  let branch=null;
  if(mode==='recover'){
   // Another building, same city. Restore a nonempty redo branch before
   // handing control back. All exports come from the normal public reader.
   await p.evaluate(second=>{
    el('entity').value=second;el('entity').dispatchEvent(new Event('change',{bubbles:true}));
    el('dx').value='0';el('dy').value='.25';el('unified').checked=true;
   },other.id);
   await act('preview');await act('apply');
   const second=await digest(p);assert.notEqual(second,project);
   await act('undo');assert.equal(await digest(p),project);
   if(w)await act('rd-restart');
   const pending=await p.evaluate(()=>Mappo.edit.history());assert.equal(pending.redo,1);
   await act('redo');assert.equal(await digest(p),second);
   branch={second,pending};
  }
  if(mode==='recover'&&w){
   await p.evaluate(()=>document.getElementById('rd-switch').click());
   assert.equal(await p.evaluate(()=>info().dataset.phase),'standard');assert.equal(await digest(p),branch.second);
   assert.equal(await p.evaluate(()=>Mappo.edit.history().undo),0);
   await p.evaluate(()=>{el('preview').click();if(el('apply').disabled)throw Error(problem());el('cancel').click();});
  }
  const witness={base,project,undo,history,inspector,effects,branch,states};
  if(transfer&&verifyReuse){
   const saved=await p.evaluate(()=>Mappo.world.exportArchive());
   const reopened=await browser.newPage({offline:true});
   try{
    await reopened.goto(pathToFileURL(resolve(file)).href);
    const check=await reopened.evaluate(text=>{
     Mappo.world.importArchive({text,replace:true});
     return JSON.parse(Mappo.world.exportArchive()).project;
    },saved);
    assert.equal(hash(check),project);
   }finally{await reopened.close();}
  }
  log({phase:'result',build,round,setup,prepared,first,repeat,apply,wheel,follow,back,forward,witness});count++;
  return witness;
 }finally{await p.close();}
}
try{
 log(meta);
 if(transfer&&verifyReuse){
  // Truncate a disposable copy of the initial packet. The original UI
  // host must remain usable when worker admission rejects the input.
  const page=await open('worker');
  try{
   const before=await digest(page);
   await page.evaluate(()=>{
    const send=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(msg,...more){
     if(msg?.kind==='open'){
      window.truncated=true;
      msg={...msg,input:{...msg.input,bytes:msg.input.bytes.slice(0,32)}};
     }
     return send.call(this,msg,...more);
    };
    document.getElementById('rd-switch').click();
   });
   await page.waitForFunction(()=>window.truncated&&info().dataset.phase==='standard');
   assert.equal(await digest(page),before);
   assert.equal(await page.evaluate(()=>Mappo.edit.history().undo),0);
   log({phase:'rejected-handoff',preserved:before});
  }finally{await page.close();}
 }
 if(mode==='copy'){
  const vacancy=buildings.find(e=>e.geometry.transform.x===t.x+dx&&e.geometry.transform.y===t.y);
  const p=await open('standard');
  text=await p.evaluate(targetId=>{Mappo.edit.preview({operation:'retire',targetId});el('apply').click();return Mappo.world.exportArchive();},vacancy.id);
  await p.close();
 }
 writeFileSync(out+'/city.json',text);
 const builds=reuse?(verifyReuse||mode==='recover'?['standard','previous','worker']:['previous','worker']):profile?['previous','worker']:contention?['serial','queued','running','previous']:compare?['serial','packed','worker']:batch?['standard','previous','worker']:series?(isolated?['previous','worker']:['standard','previous','worker']):mode==='cache'?['worker','warm']:['standard','worker'];
 const rounds=reuse?(trial?6:verifyReuse||mode==='recover'?2:4):profile?3:batch?(contention?4:compare?6:2):mode==='recover'?2:series?(['cache','sequence'].includes(arm)?4:6):mode==='wheel'?10:6;
 for(let i=0;i<rounds;i++){
  const offset=(i+((trial||compare||contention)?Number(arm.at(-1)):0))%builds.length;
  const order=builds.slice(offset).concat(builds.slice(0,offset));
  if(builds.length===3&&i>=3)order.reverse();
  const reference=await sample(order[0],i);
  for(const name of order.slice(1))assert.deepEqual(await sample(name,i),reference);
 }
 assert.deepEqual(errors,[]);
 writeFileSync(out+'/summary.json',JSON.stringify({...meta,version:browser.version(),rounds,count}));
}catch(e){log({phase:'failure',message:e.stack.slice(0,1100),errors:errors.slice(0,3)});throw e;}
finally{await browser.close();}
