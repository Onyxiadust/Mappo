import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// Single-building and batch routes. Use the native editor as an independent
// oracle, including the allocation high-water marks retained by Undo.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {waters2kCanonicalProject,waters2kInputs} from './royal-waters-2k-browser.mjs';
import {rdAuthorityBuild} from './royal-dispatch-authority.mjs';
const env=process.env,[engine,route]=process.argv.slice(2),out='artifacts/rd04d';
assert(env.GITHUB_ACTIONS==='true'&&env.GITHUB_REPOSITORY==='Onyxiadust/Mappo'&&
 env.GITHUB_REF==='refs/heads/feature/new-world-native-foundation'&&env.GITHUB_RUN_ID);
const large=route.startsWith('rotate-'),batch=large||route.startsWith('batch-'),mode=large?'rotate':route.replace(/^batch-/,'');
assert(SUPPORTED_BROWSERS.includes(engine)&&(batch?['move','rotate','resize','copy','delete']:['resize','copy','delete']).includes(mode));
mkdirSync(out,{recursive:true});
const log=row=>appendFileSync(out+'/events.jsonl',JSON.stringify(row)+'\n');
const entry='artifacts/native-preview/mappo-new-world.html',standard=readFileSync(entry,'utf8');
const html=rdAuthorityBuild(standard),candidate=out+'/pilot.html';writeFileSync(candidate,html);
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const browser=await (await import('playwright')).chromium.launch({headless:true});
const doc=waters2kInputs().document,buildings=doc.project.world.entities.filter(e=>e.kind==='building');
const target=buildings.at(-1),id=target.id,t=target.geometry.transform;
const meta={engine,mode,version:browser.version(),source:env.GITHUB_SHA,run:env.GITHUB_RUN_ID,
 standard:hash(standard),authority:hash(html),fixture:hash(doc),id};
const faults=[],rows=[],reference=new Map();
const near=buildings.filter(e=>e.id!==id&&e.geometry.transform.y===t.y).sort((a,b)=>Math.abs(a.geometry.transform.x-t.x)-Math.abs(b.geometry.transform.x-t.x))[0];
let ids=batch?[id,near.id]:[id];
const previous=out+'/previous.html';
{
 const old=(await import('../../artifacts/rd04c-source/scripts/development/royal-dispatch-authority.mjs')).rdAuthorityBuild(standard);
 meta.previous=hash(old);assert.equal(meta.previous,'b4783f6dfd0a519c08bfa09af6d434538f826936f97b81f191abda9d7d966079');
 writeFileSync(previous,old);
}
meta.mode=route;log({phase:'meta',...meta});
async function open(worker,prior=false){
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true});
 page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))faults.push(r.url().slice(0,80));});
 await page.addInitScript(()=>{
  window.el=k=>document.getElementById('nw-'+k);
  const create=URL.createObjectURL.bind(URL);
  URL.createObjectURL=b=>{if(b.type==='application/json')window.saved=b;return create(b);};
  HTMLAnchorElement.prototype.click=function(){if(!this.download)throw Error('Unexpected link');};
 });
 await page.goto(pathToFileURL(resolve(prior?previous:worker?candidate:entry)).href);
 if(!worker)await page.waitForFunction(()=>el('status').textContent==='Native city generated');
 return page;
}
const load=(page,text)=>page.evaluate(text=>Mappo.world.importArchive({text,replace:true})&&true,text);
async function sample(build,round,text,q,probe=false){
 const worker=build!=='standard',page=await open(worker,build==='previous');
 log({phase:'start',build,round});
 const action=k=>page.evaluate(async({k,q,worker})=>{
  const begin=performance.now();
  if(k==='preview'&&!worker)Mappo.edit.preview(q);
  else{
   if(el(k).disabled)throw Error('Disabled '+k+' '+el('status').textContent);
   el(k).click();if(k==='apply')el(k).click();
  }
  const s=el('status');
  while(worker&&s.dataset.phase!=='ready'){
   if(s.dataset.phase==='failed'||performance.now()-begin>30000)throw Error(k+' '+s.textContent);
   await new Promise(requestAnimationFrame);
  }
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  const ms=performance.now()-begin;
  if(k==='preview'&&el('apply').disabled)throw Error(s.textContent);
  return {ms,effects:el('effects').textContent,history:worker?JSON.parse(el('history').dataset.value):Mappo.edit.history(),
   work:+s.dataset.spent,compact:s.dataset.compact,reused:s.dataset.reused,count:el('entity').options.length,proof:worker?JSON.parse(s.dataset.costs):null};
 },{k,q,worker});
 const digest=async()=>{
  if(worker)await action('save');
  const archive=await page.evaluate(async worker=>worker?await saved.text():Mappo.world.exportArchive(),worker);
  return hash(JSON.parse(archive).project);
 };
 try{
  if(worker){
   await page.setInputFiles('#nw-open',{name:'city.json',mimeType:'application/json',buffer:Buffer.from(text)});
   await page.waitForFunction(()=>['ready','failed'].includes(el('status').dataset.phase));
   await page.evaluate(({mode,ids,q})=>{
    const list=el('entity');list.value=ids[0];
    if(ids.length>1)Array.from(list.options).find(o=>o.value===ids[1]).selected=true;
    list.dispatchEvent(new Event('change'));
    window.kept=Array.from(list.options).find(o=>!ids.includes(o.value));
    el('operation').value=mode;el('operation').dispatchEvent(new Event('input'));
    el('dx').value=String(q.dx??0);el('dy').value=String(q.dy??0);el('factor').value=String(q.factor??1);
    if(q.angleDegrees)el('angle').value=String(q.angleDegrees);
   },{mode,ids,q});
  }else await load(page,text);
  const base=await digest();
  if(probe){
   // Handle the expected native refusal inside the browser. An uncaught
   // rejection of an async Playwright evaluation can also produce a pageerror.
   const result=await page.evaluate(async({q,worker})=>{
    if(!worker){
     try{Mappo.edit.preview(q);}
     catch(e){return {reason:e.message};}
    }else{
     if(el('preview').disabled)throw Error('Unavailable rotation');
     el('preview').click();
     const s=el('status'),start=performance.now();
     while(s.dataset.phase!=='ready'){
      if(s.dataset.phase==='failed'||performance.now()-start>30000)throw Error(s.textContent);
      await new Promise(requestAnimationFrame);
     }
     if(s.dataset.error==='true')return {reason:s.textContent};
    }
    return {ready:!el('apply').disabled};
   },{q,worker});
   if(result.reason){
    assert.match(result.reason,/^Native world structure: work exhausted$/);
    assert(await page.evaluate(()=>el('apply').disabled));
    assert.equal(await digest(),base);
    log({phase:'refused',build,q,base,reason:'work exhausted'});
    return false;
   }
   assert(result.ready);return true;
  }
  const review=await action('preview'),applied=await action('apply');
  if(build==='authority'){
   const pixels=await page.evaluate(()=>{
    const c=el('map'),ctx=c.getContext('2d'),read=()=>ctx.getImageData(0,0,c.width,c.height).data;
    const before=read();window.dispatchEvent(new Event('resize'));const after=read();
    return {kept:kept.isConnected,diff:before.findIndex((v,i)=>v!==after[i])};
   });
   assert.equal(pixels.diff,-1,'Committed drawing differs');
   assert(pixels.kept,'Unchanged option replaced');
   assert.equal(applied.compact,'true');
  }
  assert.equal(applied.history.undo,1);
  const project=await digest();assert.notEqual(project,base);
  if(worker){
   const n=review.count+(mode==='copy'?ids.length:mode==='delete'?-ids.length:0);
   assert.equal(applied.count,n);
   const restored=await action('recover');assert.deepEqual(restored.history,applied.history);assert.equal(await digest(),project);
  }
  const undo=await action('undo'),prior=await digest();
  assert.equal(undo.history.redo,1);
  if(worker)assert.equal(undo.count,review.count);
  const redo=await action('redo');assert.equal(await digest(),project);
  if(worker)assert.equal(redo.count,applied.count);
  if(large){
   const archive=JSON.parse(await page.evaluate(async()=>saved.text()));
   const control=await open(false);
   try{
    await load(control,JSON.stringify(archive));
    assert.equal(hash(await control.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project)),project);
    const after=archive.project.world.entities;
    for(const key of ids){
     const a=buildings.find(e=>e.id===key).geometry.transform,b=after.find(e=>e.id===key).geometry.transform;
     assert(Math.abs(Math.sin(b.rotation-a.rotation)-Math.sin(q.angleDegrees*Math.PI/180))<1e-8);
    }
   }finally{await control.close();}
  }
  const witness={base,project,prior,effects:review.effects,history:applied.history,undo:undo.history,redo:redo.history};
  if(!reference.has(round))reference.set(round,witness);
  assert.deepEqual(witness,reference.get(round));
  if(batch&&build==='authority'&&round===0){
   await action('undo');
   await page.evaluate(ids=>{
    const list=el('entity');
    for(const o of list.options)o.selected=ids.includes(o.value);
    list.dispatchEvent(new Event('change'));
   },ids);
   await action('preview');
   await page.evaluate(id=>{el('entity').value=id;el('entity').dispatchEvent(new Event('change'));el('apply').click();},ids[0]);
   await page.waitForFunction(()=>el('status').dataset.phase==='ready');
   assert(await page.evaluate(()=>el('apply').disabled));assert.equal(await digest(),prior);
   log({phase:'stale-group-blocked'});
  }
  const row={phase:'operation',build,work:review.work,compact:applied.compact,reused:applied.reused,round,review:review.ms,apply:applied.ms,total:review.ms+applied.ms,costs:applied.proof,...witness};
  log(row);rows.push(row);
 }finally{await page.close();}
}
try{
 const retire=targets=>targets.length===1?{operation:'retire',targetId:targets[0]}:{operation:'group-retire',targetIds:targets};
 let text=JSON.stringify(doc),q=retire(ids);
 if(mode==='resize')q={operation:'scale',mode:batch?'group':'resize',targetIds:ids,factor:batch ? .99 : .95};
 if(mode==='move')q={operation:'group-translate',targetIds:ids,dx:0,dy:.25};
 if(mode==='rotate'){
  q={operation:'rotate',targetIds:ids,angleDegrees:.25};
  if(large){
   if(route==='rotate-near')ids=[id,buildings.at(-3).id];
   q.targetIds=ids;meta.rotationBuildings=2048;
   for(const build of ['standard','previous'])assert.equal(await sample(build,-1,text,q,true),false);
  }else{
   const smaller=buildUnitedCityDocument(128,{columns:4}).document;
   smaller.project=waters2kCanonicalProject(smaller.project);
   const list=smaller.project.world.entities.filter(e=>e.kind==='building');
   const a=list.at(-1),at=a.geometry.transform;
   const other=list.filter(e=>e.id!==a.id).sort((l,r)=>{
    const dist=e=>Math.hypot(e.geometry.transform.x-at.x,e.geometry.transform.y-at.y);
    return dist(l)-dist(r);
   })[0];
   ids=[a.id,other.id];q.targetIds=ids;
   text=JSON.stringify(smaller);meta.rotationBuildings=list.length;meta.rotationFixture=hash(text);
   writeFileSync(out+'/rotation.json',text);
  }
 }
 if(mode==='copy'){
  const dx=batch?-400:t.x>350?-200:200;
  const vacancies=ids.map(key=>{
   const a=buildings.find(e=>e.id===key).geometry.transform;
   return buildings.find(e=>e.geometry.transform.y===a.y&&e.geometry.transform.x===a.x+dx).id;
  });
  assert.equal(new Set([...ids,...vacancies]).size,ids.length*2,'Source and vacancy overlap');
  const prep=await open(false);await load(prep,text);
  text=await prep.evaluate(request=>{
   Mappo.edit.preview(request);el('apply').click();
   if(Mappo.edit.history().undo!==1)throw Error(el('status').textContent);
   return Mappo.world.exportArchive();
  },retire(vacancies));
  await prep.close();
  q={operation:'replicate',mode:'copy',targetIds:ids,dx,dy:0};
 }
 log({phase:'request',q});
 const builds=large?['authority']:['standard','previous','authority'];
 for(let i=0;i<6;i++){
  const order=builds.slice(i%builds.length).concat(builds.slice(0,i%builds.length));
  if(i>=3)order.reverse();
  for(const build of order)await sample(build,i,text,q);
 }
 assert.deepEqual(faults,[]);assert.equal(rows.length,6*builds.length);
 writeFileSync(out+'/summary.json',JSON.stringify({...meta,q,count:rows.length}));
}catch(e){log({phase:'failure',message:e.stack.slice(0,700),faults});throw e;}
finally{await browser.close();}
