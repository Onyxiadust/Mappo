import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// RD-03D is run only on the approved GitHub Actions branch.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {waters2kInputs} from './royal-waters-2k-browser.mjs';
import {nwReadMountedArchive} from './native-browser-helpers.mjs';
import {rdBaseline} from './royal-dispatch.mjs';
import {rdApplyBuild} from './royal-dispatch-apply.mjs';

import {rdAuthorityBuild} from './royal-dispatch-authority.mjs';
import {runAuthority} from './royal-dispatch-authority-session.mjs';
const authority=process.argv[4]==='authority';
const env=process.env;
assert(env.GITHUB_ACTIONS==='true'&&env.GITHUB_REPOSITORY==='Onyxiadust/Mappo'&&
 env.GITHUB_REF==='refs/heads/feature/new-world-native-foundation'&&env.GITHUB_RUN_ID);
const [engine,mode]=process.argv.slice(2);
assert(SUPPORTED_BROWSERS.includes(engine)&&['direct','edit'].includes(mode));
const hash=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');
const out=authority?'artifacts/rd04d':'artifacts/rd03d';
mkdirSync(out,{recursive:true});
const log=row=>appendFileSync(out+'/events.jsonl',JSON.stringify(row)+'\n');
const entry='artifacts/native-preview/mappo-new-world.html',pilot=out+'/MappoStudio-RD03D.html';
const source=readFileSync(entry,'utf8');
assert.equal(hash(source),rdBaseline);
const html=rdApplyBuild(source);
writeFileSync(pilot,html);
const doc=waters2kInputs().document;
assert.equal(hash(doc),'f5248c847a8bad66dc87418fd80d8da3bac0ddafea5477f8a2ee4b4516bcd518');
const buildings=doc.project.world.entities.filter(e=>e.kind==='building');
assert.equal(buildings.length,2048);
const ids=[1,2,3,4,6,8].map(n=>buildings.at(-n).id);
const sequence=[
 [0,'fit',.25],[0,'stay',.25],[0,'stay',.5],[1,'focus-selection',.25],
 [2,'zoom-out',.25],[3,'pan',.25],[4,'fit',.25],[5,'zoom-in',.25],
 [0,'fit',.25,true],[1,'focus-selection',.25,true],[2,'pan',.25,true],
 [3,'zoom-out',.25,true],[4,'fit',.25,true],[5,'zoom-in',.25,true]
];
const browser=await (await import('playwright')).chromium.launch({headless:true});
const meta={source:env.GITHUB_SHA,run:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,
 engine,mode,version:browser.version(),standard:rdBaseline,pilot:hash(html),fixture:hash(doc),ids};
const candidate=out+'/MappoStudio-RD04D.html',city=out+'/Mappo-RD04D-City.mappo.json';
const previous=out+'/MappoStudio-RD04C.html';
if(authority){
 const baseline=(await import('../../artifacts/rd04c-source/scripts/development/royal-dispatch-authority.mjs')).rdAuthorityBuild(source);
 meta.previous=hash(baseline);
 assert.equal(meta.previous,'b4783f6dfd0a519c08bfa09af6d434538f826936f97b81f191abda9d7d966079');
 writeFileSync(previous,baseline);
 const generated=rdAuthorityBuild(source);
 meta.authority=hash(generated);
 writeFileSync(candidate,generated);writeFileSync(city,JSON.stringify(doc));
}
log({phase:'meta',...meta});
const faults=[],rows=[],reference=new Map(),meters=new Map();
function compareMeter(key,work){
 assert(Number.isSafeInteger(work)&&work>0&&work<=2000000,key);
 if(!meters.has(key))meters.set(key,work);
 assert.equal(work,meters.get(key),key);
}
const frames=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))));
const ready=page=>page.waitForFunction(()=>!window.rdPilot||rdPilot.read().state==='ready',null,{timeout:30000});
async function digest(page){
 return hash(await page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project));
}
async function run(worker,round){
 const build=worker?'pilot':'standard';
 const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1,offline:true});
 page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))faults.push(r.url().slice(0,80));});
 try{
  await page.goto(pathToFileURL(resolve(worker?pilot:entry)).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  await page.evaluate(({text,mode})=>{
   Mappo.world.importArchive({text,replace:true});
   window.el=k=>document.getElementById('nw-'+k);
   el('tool-select').click();
   if(el('all-controls').getAttribute('aria-expanded')!=='true')el('all-controls').click();
   for(const [k,v] of Object.entries({unified:mode==='edit',adaptive:false,reconstruct:false,'access-repair':false,'allow-access-loss':false}))
    if(el(k).checked!==v)el(k).click();
  },{text:JSON.stringify(doc),mode});
  await ready(page);
  const states=[await digest(page)],replays=[];
  let snapshot=worker?await page.evaluate(()=>Mappo.world.exportArchive()):null;
  let undo=0;
  for(const [i,[index,camera,dy,commit=false]] of sequence.entries()){
   const target=ids[index],id={round,build,i,target,dy,camera,commit};
   log({phase:'start',...id});
   const start=performance.now();
   await page.evaluate(({target,camera,dy})=>{
    const select=el('entity');
    if(select.value!==target){
     select.value=target;select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    if(select.value!==target)throw Error('Selection failed '+target);
    el('dx').value='0';el('dy').value=String(dy);
    if(!['pan','stay'].includes(camera))el(camera).click();
   },id);
   if(camera==='pan'){
    const box=await page.locator('#nw-map').boundingBox();
    const x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);await page.mouse.down({button:'middle'});
    await page.mouse.move(x+35,y+24,{steps:3});await page.mouse.up({button:'middle'});
    await page.mouse.move(1,1);
   }
   await page.evaluate(frames);
   const selected=performance.now();
   const result=await page.evaluate(async worker=>{
    const start=performance.now();
    el('preview').click();
    while(el('apply').disabled){
     if(el('status').dataset.error==='true'||performance.now()-start>20000)throw Error('Review: '+el('status').textContent);
     await new Promise(requestAnimationFrame);
    }
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    if(worker&&!el('status').textContent.startsWith('Worker Review ready'))throw Error('Unexpected fallback');
    return {review:performance.now()-start,effects:el('effects').textContent,zoom:el('zoom').textContent,
     spent:worker?rdPilot.spent():Mappo.edit.lastAttempt().work.spent,display:window.rdPilot?.read().display};
   },worker);
   assert(result.effects.includes(target));
   const priorGeneration=worker&&commit?await page.evaluate(()=>rdPilot.read().generation):null;
   const decision=await page.evaluate(async commit=>{
    const t=performance.now();
    el(commit?'apply':'cancel').click();
    if(commit)el('apply').click(); // Immediate duplicate must do nothing.
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    return {decision:performance.now()-t,history:Mappo.edit.history(),status:el('status').textContent,
     split:commit?window.rdPilot?.commit():null,cleared:!el('effects').textContent&&el('apply').disabled};
   },commit);
   const visible=performance.now();
   if(commit)undo++;
   assert.equal(decision.history.undo,undo,decision.status);
   assert(decision.cleared,decision.status);
   if(worker&&commit)assert(decision.split&&decision.split.recheck>=0&&decision.split.apply>=0);
   await ready(page);
   const end=performance.now();
   if(worker&&commit)assert((await page.evaluate(()=>rdPilot.read().generation))>priorGeneration);
   const row={...id,...result,...decision,selection:selected-start,visible:visible-start,ready:end-start,resync:end-visible};
   // Exclude verification and the diagnostic archive from interaction timings.
   const pose=(await page.evaluate(nwReadMountedArchive,{cameraOnly:true})).workspace.view.camera;
   if(camera==='pan')assert.notDeepEqual(pose,rows.at(-1).pose);
   if(camera.startsWith('zoom'))assert.notEqual(pose.zoom,rows.at(-1).pose.zoom);
   row.pose=pose;
   const digestNow=await digest(page);
   if(commit){
    assert.notEqual(digestNow,states.at(-1));
    const y=await page.evaluate(target=>Mappo.world.getEntity(target).geometry.transform.y,target);
    assert.equal(y,buildings.find(e=>e.id===target).geometry.transform.y+dy);
    if(worker){
     replays.push({snapshot,target,dy,i,spent:result.spent,expected:digestNow});
     snapshot=await page.evaluate(()=>Mappo.world.exportArchive());
    }
    states.push(digestNow);
   }else assert.equal(digestNow,states[0]);
   row.project=digestNow;
   compareMeter(build+'-review-'+i,row.spent);
   if(worker&&commit)compareMeter('recheck-'+i,row.split.editorWork);
   // Compare like host states. A reopened worker has no warm editor history.
   const witness={effects:row.effects,project:row.project,history:row.history};
   if(!commit)witness.spent=row.spent;
   if(!reference.has(i))reference.set(i,witness);
   assert.deepEqual(witness,reference.get(i));
   rows.push(row);log({phase:'measured',...row});
  }
  for(const [op,expected] of [['undo',5],['redo',6]]){
   await page.evaluate(op=>el(op).click(),op);await ready(page);
   assert.equal(await digest(page),states[expected]);
   assert.equal(await page.evaluate(()=>Mappo.edit.history().undo),expected);
  }
  if(worker){
   await page.evaluate(()=>{el('dy').value='0.125';el('preview').click();});
   await page.waitForFunction(()=>!el('apply').disabled);
   await page.evaluate(()=>{el('dy').value='0.375';el('apply').click();});
   assert.equal(await digest(page),states[6]);
   assert(await page.evaluate(()=>el('apply').disabled&&Mappo.edit.history().undo===6));
  }
  await page.evaluate(()=>Mappo.world.importArchive({text:Mappo.world.exportArchive(),replace:true}));
  await ready(page);assert.equal(await digest(page),states[6]);
  // Independent, untimed fresh-open comparison in the same browser.
  // Run after the measured session and its Undo/Redo/reopen checks.
  for(const {snapshot,target,dy,i,spent,expected} of replays){
   const fresh=await page.evaluate(({snapshot,target,dy,mode})=>{
    Mappo.world.importArchive({text:snapshot,replace:true});
    const move={targetId:target,dx:0,dy};
    const request=mode==='edit'?{...move,operation:'translate',allowClearance:false,allowReconstruction:false}:{...move,operation:'translate-direct'};
    const result=Mappo.edit.preview(request);
    const work=Mappo.edit.lastAttempt().work.spent;
    el('apply').click();
    if(Mappo.edit.history().undo!==1)throw Error(el('status').textContent);
    return work;
   },{snapshot,target,dy,mode});
   compareMeter('fresh-'+i,fresh);
   const actual=await digest(page);
   assert.equal(actual,expected,'Reopened native Apply must reproduce the committed project');
   log({phase:'fresh',i,round,spent,fresh,actual,expected});
  }
  if(authority&&!worker&&round===0){
   const rotation=await page.evaluate(({target,text})=>{
    Mappo.world.importArchive({text,replace:true});
    Mappo.edit.preview({operation:'rotate',targetIds:[target],angleDegrees:1});
    const effects=el('effects').textContent;
    if(el('apply').disabled)throw Error(el('status').textContent);
    el('apply').click();
    return {effects,history:Mappo.edit.history()};
   },{target:ids[0],text:JSON.stringify(doc)});
   assert.equal(rotation.history.undo,1);
   reference.set('rotation',{...rotation,project:await digest(page)});
   log({phase:'rotation-control',...reference.get('rotation')});
  }
  log({phase:'verified',build,round,undoRedo:true,reopened:true,stale:worker,states});
 }catch(e){
  log({phase:'failure',build,round,message:e.message.slice(0,600),faults,ui:await page.evaluate(()=>[window.el?.('status')?.textContent,window.rdPilot?.read()]).catch(()=>null)});
  throw e;
 }finally{await page.close();}
}
try{
 for(const [round,order] of (authority?[[0,[false,true,'authority']],[1,['authority',true,false]]]:[[0,[false,true]],[1,[true,false]]]))for(const worker of order){
  if(!authority){if(worker!=='authority')await run(worker,round);continue;}
  if(!worker)await run(false,round);
  else await runAuthority({browser,round,build:worker===true?'previous':'authority',candidate:worker===true?previous:candidate,
   city,reference,mode,hash,frames,sequence,ids,log,rows,compareMeter,faults});
 }
 assert.deepEqual(faults,[]);assert.equal(rows.length,authority?84:56);
 const summary={...meta,count:rows.length,timings:{}};
 const median=values=>{const sorted=values.sort((a,b)=>a-b),n=sorted.length;return Math.round(5*(sorted[(n-1)>>1]+sorted[n>>1]))/10;};
 for(const build of Object.keys(Object.groupBy(rows,r=>r.build)))for(const commit of [false,true]){
  const group=rows.filter(r=>r.build===build&&r.commit===commit);
  const stats=summary.timings[build+(commit?'Apply':'Cancel')]={n:group.length};
  for(const metric of ['selection','review','decision','visible','resync','ready'])stats[metric]=median(group.map(x=>x[metric]));
  if(commit&&build==='pilot')for(const k of ['recheck','apply'])stats[k]=median(group.map(x=>x.split[k]));
 }
 writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2));
 console.log(JSON.stringify(summary));
 appendFileSync(env.GITHUB_STEP_SUMMARY,'### '+(authority?'RD-04D ':'RD-03D ')+engine+' '+mode+' (median ms)\n\n|Path|n|Selection + camera|Review|Decision|Visible total|Ready total|\n|---|---:|---:|---:|---:|---:|---:|\n'+Object.entries(summary.timings).map(([key,s])=>'|'+[key,s.n,s.selection,s.review,s.decision,s.visible,s.ready].join('|')+'|').join('\n')+'\n');
}finally{await browser.close();}
