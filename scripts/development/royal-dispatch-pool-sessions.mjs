import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// Only the pinned Actions job runs the browser/benchmark matrix.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import os from 'node:os';
import {waters2kInputs} from './royal-waters-2k-browser.mjs';
import {rdEditorBuild} from './royal-dispatch-editor.mjs';
import {rdPoolSource} from './royal-dispatch-pool.mjs';
const env=process.env,[engine,mode]=process.argv.slice(2),out='artifacts/rd08';
assert(env.GITHUB_ACTIONS==='true'&&env.GITHUB_REPOSITORY==='Onyxiadust/Mappo'&&env.GITHUB_REF==='refs/heads/feature/new-world-native-foundation'&&env.GITHUB_RUN_ID);
assert(SUPPORTED_BROWSERS.includes(engine)&&/^pool-(scale[0-3]|controls|editor|memory)$/.test(mode));
mkdirSync(out,{recursive:true});
const hash=x=>createHash('sha256').update(x).digest('hex');
const log=x=>appendFileSync(out+'/events.jsonl',JSON.stringify(x)+'\n');
const source=readFileSync('artifacts/native-preview/mappo-new-world.html','utf8');
const city=waters2kInputs().document,entities=city.project.world.entities;
const buildings=entities.filter(e=>e.kind==='building');assert.equal(buildings.length,2048);
const sample=JSON.stringify(city),code=rdPoolSource();
const read=path=>{try{return readFileSync(path,'utf8').trim();}catch{return null;}};
const browser=await (await import('playwright')).chromium.launch({headless:true});
const faults=[];
async function tab(f){
 const p=await browser.newPage({viewport:{width:1600,height:1000},offline:true});
 p.on('pageerror',e=>faults.push(e.stack?.slice(0,550)||e.message));
 p.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))faults.push(r.url().slice(0,100));});
 p.on('dialog',d=>d.accept());
 await p.goto(pathToFileURL(resolve(f)).href);return p;
}
const meta={engine,mode,run:env.GITHUB_RUN_ID,source:env.GITHUB_SHA,standard:hash(source),version:browser.version(),fixture:hash(sample),module:hash(code),
 cpu:os.cpus()[0]?.model,logical:os.cpus().length,available:os.availableParallelism(),quota:read('/sys/fs/cgroup/cpu.max'),memory:read('/sys/fs/cgroup/memory.max')};
// Approximate the browser tree footprint via proportional set size of the
// Playwright descendants. Unavailable measurements stay null.
function footprint(){
 const pids=new Map();
 for(const d of readdirSync('/proc').filter(s=>/^\d+$/.test(s))){
  const status=read('/proc/'+d+'/status');
  if(status)pids.set(+d,Number(status.match(/^PPid:\s+(\d+)/m)?.[1]));
 }
 const selected=new Set([process.pid]);
 for(let prev=-1;prev!==selected.size;){
  prev=selected.size;for(const [pid,parent] of pids)if(selected.has(parent))selected.add(pid);
 }
 selected.delete(process.pid);
 let kb=0,n=0;
 for(const id of selected){
  const k=Number(read('/proc/'+id+'/smaps_rollup')?.match(/^Pss:\s+(\d+)/m)?.[1]);
  if(k){kb+=k;n++;}
 }
 return {kb:n?kb:null,n,processes:selected.size};
}
async function lab(){
 writeFileSync(out+'/lab.html','<!doctype html><title>RD-08 controls</title><script>'+code+'</script>');
 const p=await tab(out+'/lab.html');
 const hints=await p.evaluate(input=>{
  window.input=input;window.pack=rdPack(input,16*1024*1024);
  window.references={};
  for(const angles of [0,128,1024]){
   const total={count:0,area:0,perimeter:0,span:0};
   for(const [a,b] of pack.blocks){
    const v=rdMeasure(pack.data.subarray(a,b),angles);
    for(const key in total)total[key]+=v[key];
   }
   references[angles]=total;
  }
  return {cores:navigator.hardwareConcurrency,ram:navigator.deviceMemory??null,bytes:pack.data.byteLength,blocks:pack.blocks.length,references};
 },buildings);
 Object.assign(meta,hints);log({phase:'lab',...hints});
 const check=(v,a)=>{const {revision,...result}=v;assert.equal(revision,12);assert.deepEqual(result,hints.references[a]);};
 const start=async(width,transfer)=>{
  const r=await p.evaluate(async({width,transfer})=>{
   // Forced laboratory sizes measure oversubscription, including where the
   // UI would cap the request. No browser CPU or security setting is changed.
   const config=rdGovernor(width,navigator.hardwareConcurrency,8);
   const begin=performance.now();
   window.pool=rdPool(config,{transfer});
   const value=await pool.submit(pack,12,0).promise;
   const cold=performance.now()-begin;
   while(pool.stats().live!==width){
    if(performance.now()-begin>15000||pool.stats().failures)throw Error(JSON.stringify(pool.stats()));
    await new Promise(resolve=>setTimeout(resolve,5));
   }
   return {cold,value,ready:performance.now()-begin};
  },{width,transfer});
  check(r.value,0);log({phase:'start',width,transfer,...r});
 };
 if(mode==='pool-controls'){
  const result=await p.evaluate(async()=>{
   const ok=(v,m)=>{if(!v)throw Error(m);};
   for(const [cores,ram,expected] of [[1,1,1],[4,8,2],[6,4,4],[24,8,8],[32,1,1],[undefined,undefined,1]]){
    ok(rdGovernor(0,cores,ram).width===expected,'Governor');
   }
   const cfg=rdGovernor(1,2,2);
   const fixture=rdPack([{kind:'building',geometry:{polygons:[{outer:[{x:0,y:0},{x:6,y:0},{x:6,y:6},{x:0,y:6}],holes:[[{x:1,y:1},{x:1,y:3},{x:3,y:3},{x:3,y:1}]]}]}}],4096);
   const simple=rdMeasure(fixture.data,0);
   ok(simple.area===32&&simple.perimeter===32,'Hole accounting');
   const pool=rdPool(cfg),order=[];
   const low=pool.submit(pack,12,1024,0),high=pool.submit(fixture,12,0,2);
   await Promise.all([low.promise.then(()=>order.push('low')),high.promise.then(()=>order.push('high'))]);
   ok(order.join()==='high,low','Priority');
   const aborted=pool.submit(pack,13,1024),caught=aborted.promise.catch(e=>e.name);
   aborted.cancel();ok(await caught==='AbortError','Cancel');
   const next=await pool.submit(pack,14).promise;
   ok(next.revision===14&&next.count===2048&&!pool.stats().reserved,'Fresh revision');
   const queued=Array.from({length:8},()=>pool.submit(pack,15,128));
   const waiting=queued.map(x=>x.promise.catch(e=>e.name));
   let refused=false;try{pool.submit(pack,15);}catch(e){refused=e instanceof RangeError;}
   ok(refused,'Queue overflow');pool.close();
   ok((await Promise.all(waiting)).every(s=>s==='AbortError'),'Close pending');
   const small=rdPool({...cfg,bufferLimit:8});
   refused=false;try{small.submit(pack,2);}catch(e){refused=e instanceof RangeError;}
   ok(refused&&!small.stats().reserved,'Byte budget');small.close();
   const fallback=rdPool(cfg,{create(){throw Error('Construction refused');}});
   const restored=await fallback.submit(pack,12).promise;
   ok(fallback.stats().failures===1&&restored.area===references[0].area,'Fallback');fallback.close();
   let bad=true;
   const retry=rdPool(rdGovernor(2,4,4),{create(url){
    if(!bad)return new Worker(url);
    bad=false;
    const fake={terminate(){},postMessage({id,index,revision}){setTimeout(()=>fake.onmessage({data:{id,index,revision:revision-1}}),0);}};
    setTimeout(()=>fake.onmessage({data:{ready:true}}),0);return fake;
   }});
   const retried=await retry.submit(pack,12,128).promise;
   ok(retried.span===references[128].span&&retry.stats().failures===1&&retry.stats().live===1,'Stale retry');
   const stats=retry.stats();retry.close();
   const stalled=rdPool(cfg,{create:()=>({terminate(){}}),timeout:30});
   ok((await stalled.submit(fixture,1).promise).area===32&&stalled.stats().failures===1,'Timeout fallback');stalled.close();
   return {order,stats,restored,aborted:pool.stats().canceled};
  });
  log({phase:'controls',...result});return;
 }
 if(mode==='pool-memory'){
  for(const width of [1,2,4,8]){
   await p.waitForTimeout(300);const before=footprint();
   await start(width,true);
   const value=await p.evaluate(()=>pool.submit(pack,12,1024).promise);check(value,1024);
   await p.waitForTimeout(250);const active=footprint();
   const stats=await p.evaluate(()=>{const stats=pool.stats();pool.close();return stats;});
   await p.waitForTimeout(500);
   log({phase:'memory',width,before,active,after:footprint(),stats});
  }
  return;
 }
 const index=Number(mode.at(-1)),sizes=[1,2,4,8],order=sizes.slice(index).concat(sizes.slice(0,index));
 for(const transfer of index%2?[false,true]:[true,false]){
  for(const width of order){
   await start(width,transfer);
   for(const angles of [0,128,1024]){
    const rows=await p.evaluate(async angles=>{
     const times=[];
     for(let i=0;i<10;i++){
      const begin=performance.now(),fresh=rdPack(input,16*1024*1024),packed=performance.now();
      const value=await pool.submit(fresh,12,angles).promise;
      const end=performance.now();
      if(i)times.push({pack:packed-begin,compute:end-packed,total:end-begin,value});
     }
     return {times,stats:pool.stats()};
    },angles);
    for(const v of rows.times)check(v.value,angles);
    assert.equal(rows.stats.live,width);assert.equal(rows.stats.failures,0);assert.equal(rows.stats.reserved,0);
    assert.equal(rows.stats.detached,transfer?rows.stats.dispatched:0);
    log({phase:'scale',width,angles,transfer,...rows});
   }
   await p.evaluate(()=>pool.close());
  }
 }
}
async function editor(){
 const html=rdEditorBuild(source),candidate=out+'/MappoStudio-RD08.html';
 const old=(await import('../../artifacts/rd04i-source/scripts/development/royal-dispatch-editor.mjs')).rdEditorBuild(source);
 meta.worker=hash(html);meta.previous=hash(old);
 assert.equal(meta.previous,'7b97ce957bd664e9a4cc5a3a49e5dc29a6af3bbc9e009b886f8d26dda8f030fa');
 writeFileSync(out+'/prior.html',old);writeFileSync(candidate,html);writeFileSync(out+'/Mappo-RD08-City.mappo.json',sample);
 async function session(current,round){
  const p=await tab(current?candidate:out+'/prior.html');
  try{
   await p.waitForFunction(()=>document.getElementById('nw-status')?.textContent==='Native city generated');
   await p.evaluate(({sample,target})=>{
    window.el=id=>document.getElementById(id);
    window.act=async id=>{
     if(el(id).disabled)throw Error('Disabled '+id);
     const start=performance.now();el(id).click();
     while(el('rd-info').dataset.phase!=='ready'){
      if(['standard','failed'].includes(el('rd-info').dataset.phase)||performance.now()-start>45000)throw Error(id+' '+el('rd-info').textContent);
      await new Promise(requestAnimationFrame);
     }
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
     return performance.now()-start;
    };
    Mappo.world.importArchive({text:sample,replace:true});
    el('nw-entity').value=target;el('nw-entity').dispatchEvent(new Event('change',{bubbles:true}));
   },{sample,target:buildings.at(-1).id});
   const digest=async()=>hash(await p.evaluate(()=>JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project)));
   const before=await digest();
   if(current)assert(await p.evaluate(()=>el('rd-pool').style.display==='none'));
   const setup=await p.evaluate(()=>act('rd-switch'));
   await p.evaluate(()=>{el('nw-dx').value='0';el('nw-dy').value='.25';el('nw-unified').checked=true;});
   if(current){
    await p.evaluate(()=>{
     el('rd-detail').value='1024';el('rd-report').click();
     if(el('rd-summary').dataset.phase!=='queued')throw Error('Report did not start');
    });
   }
   const first=await p.evaluate(()=>act('nw-preview'));
   if(current)assert.equal(await p.evaluate(()=>el('rd-summary').dataset.phase),'idle');
   const apply=await p.evaluate(()=>act('nw-apply'));
   const project=await digest();assert.notEqual(project,before);
   const history=await p.evaluate(()=>Mappo.edit.history());assert.equal(history.undo,1);
   if(current){
    const report=await p.evaluate(async()=>{
     const rows=[];
     for(const n of ['0','1','2','4','8']){
      el('rd-width').value=n;el('rd-width').dispatchEvent(new Event('change'));
      el('rd-detail').value=n==='0'?'0':'128';
      const begin=performance.now();el('rd-report').click();
      while(['queued','busy','running'].includes(el('rd-summary').dataset.phase)){
       if(performance.now()-begin>30000)throw Error('Report timeout');
       await new Promise(requestAnimationFrame);
      }
      const s=el('rd-summary');
      if(s.dataset.phase!=='ready'||s.dataset.revision!==el('nw-revision').textContent||!s.textContent.startsWith('2048 buildings'))throw Error('Report '+s.textContent);
      rows.push({n,ms:performance.now()-begin,text:s.textContent});
     }
     return rows;
    });
    assert.equal(new Set(report.slice(1).map(r=>r.text.split(' · ').slice(0,4).join())).size,1);
    assert.equal(await digest(),project);log({phase:'reports',round,report});
   }
   await p.evaluate(()=>act('nw-undo'));assert.equal(await digest(),before);
   await p.evaluate(()=>act('nw-redo'));assert.equal(await digest(),project);
   await p.evaluate(()=>act('rd-restart'));assert.equal(await digest(),project);
   if(current){
    await p.evaluate(()=>el('rd-switch').click());
    assert(await p.evaluate(()=>el('rd-info').dataset.phase==='standard'&&el('rd-pool').style.display==='none'));
    assert.equal(await digest(),project);
   }
   const witness={before,project,history};
   log({phase:'edit',current,round,setup,first,apply,witness});return witness;
  }finally{await p.close();}
 }
 for(let i=0;i<4;i++)assert.deepEqual(await session(!!(i%2),i),await session(!(i%2),i));
}
try{
 log({phase:'meta',...meta});
 if(mode==='pool-editor')await editor();else await lab();
 assert.deepEqual(faults,[]);
 writeFileSync(out+'/summary.json',JSON.stringify(meta));
}catch(e){log({phase:'failure',message:e.stack.slice(0,1300),faults:faults.slice(0,3)});throw e;}
finally{await browser.close();}
