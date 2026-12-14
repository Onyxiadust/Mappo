// RD-04E — only GitHub Actions launches a browser or builds these contenders.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {waters2kInputs} from './royal-waters-2k-browser.mjs';
import {rdEditorBuild} from './royal-dispatch-editor.mjs';
const env=process.env,[engine,route]=process.argv.slice(2),out='artifacts/rd04e';
assert(env.GITHUB_ACTIONS==='true'&&env.GITHUB_REPOSITORY==='Onyxiadust/Mappo'&&env.GITHUB_REF==='refs/heads/feature/new-world-native-foundation'&&env.GITHUB_RUN_ID);
const mode=route.replace('editor-','');
const actions={move:'preview',direct:'preview',group:'preview',rotate:'rotate',resize:'resize',delete:'retire',copy:'duplicate',cache:'preview',recover:'preview',wheel:'preview'};
assert(['firefox','chromium'].includes(engine)&&Object.hasOwn(actions,mode));
mkdirSync(out,{recursive:true});
const log=x=>appendFileSync(out+'/events.jsonl',JSON.stringify(x)+'\n');
const file='artifacts/native-preview/mappo-new-world.html',source=readFileSync(file,'utf8');
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const html=rdEditorBuild(source),candidate=out+'/MappoStudio-RD04E.html';
writeFileSync(candidate,html);
const warm=out+'/test-warm.html';
if(mode==='cache')writeFileSync(warm,rdEditorBuild(source,true));
const city=waters2kInputs().document,buildings=city.project.world.entities.filter(e=>e.kind==='building');
const target=buildings.at(-1),id=target.id,t=target.geometry.transform,dx=t.x>350?-200:200;
const other=buildings.filter(e=>e.id!==id&&e.geometry.transform.y===t.y).sort((a,b)=>Math.abs(a.geometry.transform.x-t.x)-Math.abs(b.geometry.transform.x-t.x))[0];
let text=JSON.stringify(city);
const meta={source:env.GITHUB_SHA,run:env.GITHUB_RUN_ID,engine,mode,standard:hash(source),worker:hash(html),fixture:hash(text)};
const browser=await (await import('playwright'))[engine].launch({headless:true});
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
   return {elapsed,native:+info()?.dataset.workerMs||0};
  };
 },worker);
 await p.goto(pathToFileURL(resolve(worker?build==='warm'?warm:candidate:file)).href);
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
  const setup=w?await p.evaluate(()=>act('rd-switch')):null;
  const prepared=w?await p.evaluate(()=>JSON.parse(info().dataset.prepared)):null;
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
  const base=await digest(p);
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
  const first=mode==='wheel'?await p.evaluate(()=>window.pending):await act(actions[mode]);
  let repeat=null;
  if(mode==='cache'){
   await act('cancel');repeat=await act('preview');
  }
  const effects=await p.evaluate(()=>el('effects').textContent.trim().split('\n').map(x=>x.split(' ').at(-1)));
  assert(effects.length&&effects.every(Boolean));
  const apply=await act('apply');
  const history=await p.evaluate(()=>Mappo.edit.history());assert.equal(history.undo,1,await p.evaluate(()=>problem()));
  const project=await digest(p);assert.notEqual(project,base);
  const inspector=await p.evaluate(()=>[el('selected-kind').textContent,el('selected-id').textContent,el('selection-count').textContent,el('counts').textContent]);
  if(mode==='recover'&&w){
   await act('rd-restart');assert.equal(await digest(p),project);
   await act('save');assert.equal(hash(await p.evaluate(async()=>JSON.parse(await saved.text()).project)),project);
  }
  await act('undo');const undo=await digest(p);
  await act('redo');assert.equal(await digest(p),project);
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
  const witness={base,project,undo,history,inspector,effects,branch};
  log({phase:'result',build,round,setup,prepared,first,repeat,apply,wheel,witness});count++;
  return witness;
 }finally{await p.close();}
}
try{
 log(meta);
 if(mode==='copy'){
  const vacancy=buildings.find(e=>e.geometry.transform.x===t.x+dx&&e.geometry.transform.y===t.y);
  const p=await open('standard');
  text=await p.evaluate(targetId=>{Mappo.edit.preview({operation:'retire',targetId});el('apply').click();return Mappo.world.exportArchive();},vacancy.id);
  await p.close();
 }
 writeFileSync(out+'/city.json',text);
 const builds=mode==='cache'?['worker','warm']:['standard','worker'];
 const rounds=mode==='recover'?2:mode==='wheel'?10:6;
 for(let i=0;i<rounds;i++){
  const a=await sample(builds[i%2],i),b=await sample(builds[1-i%2],i);
  assert.deepEqual(a,b);
 }
 assert.deepEqual(errors,[]);
 writeFileSync(out+'/summary.json',JSON.stringify({...meta,version:browser.version(),rounds,count}));
}catch(e){log({phase:'failure',message:e.stack.slice(0,1100),errors:errors.slice(0,3)});throw e;}
finally{await browser.close();}
