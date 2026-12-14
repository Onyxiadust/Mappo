// Additional single-building routes. Use the native editor as an independent
// oracle, including the allocation high-water marks retained by Undo.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {waters2kInputs} from './royal-waters-2k-browser.mjs';
import {rdAuthorityBuild} from './royal-dispatch-authority.mjs';
const env=process.env,[engine,mode]=process.argv.slice(2),out='artifacts/rd04b';
assert(env.GITHUB_ACTIONS==='true'&&env.GITHUB_REPOSITORY==='Onyxiadust/Mappo'&&
 env.GITHUB_REF==='refs/heads/feature/new-world-native-foundation'&&env.GITHUB_RUN_ID);
assert(['firefox','chromium'].includes(engine)&&['resize','copy','delete'].includes(mode));
mkdirSync(out,{recursive:true});
const log=row=>appendFileSync(out+'/events.jsonl',JSON.stringify(row)+'\n');
const entry='artifacts/native-preview/mappo-new-world.html',standard=readFileSync(entry,'utf8');
const html=rdAuthorityBuild(standard),candidate=out+'/pilot.html';writeFileSync(candidate,html);
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const browser=await (await import('playwright'))[engine].launch({headless:true});
const doc=waters2kInputs().document,buildings=doc.project.world.entities.filter(e=>e.kind==='building');
const target=buildings.at(-1),id=target.id,t=target.geometry.transform;
const meta={engine,mode,version:browser.version(),source:env.GITHUB_SHA,run:env.GITHUB_RUN_ID,
 standard:hash(standard),authority:hash(html),fixture:hash(doc),id};
log({phase:'meta',...meta});
const faults=[],rows=[],reference=new Map();
async function open(worker){
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true});
 page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))faults.push(r.url().slice(0,80));});
 await page.addInitScript(()=>{
  window.el=k=>document.getElementById('nw-'+k);
  const create=URL.createObjectURL.bind(URL);
  URL.createObjectURL=b=>{if(b.type==='application/json')window.saved=b;return create(b);};
  HTMLAnchorElement.prototype.click=function(){if(!this.download)throw Error('Unexpected link');};
 });
 await page.goto(pathToFileURL(resolve(worker?candidate:entry)).href);
 if(!worker)await page.waitForFunction(()=>el('status').textContent==='Native city generated');
 return page;
}
const load=(page,text)=>page.evaluate(text=>Mappo.world.importArchive({text,replace:true})&&true,text);
async function sample(worker,round,text,q){
 const build=worker?'authority':'standard',page=await open(worker);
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
   count:el('entity').options.length,proof:worker?JSON.parse(s.dataset.costs):null};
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
   await page.evaluate(({mode,id,q})=>{
    el('entity').value=id;el('entity').dispatchEvent(new Event('change'));
    el('operation').value=mode;el('operation').dispatchEvent(new Event('input'));
    el('dx').value=String(q.dx??0);el('dy').value=String(q.dy??0);el('factor').value=String(q.factor??1);
   },{mode,id,q});
  }else await load(page,text);
  const base=await digest(),review=await action('preview'),applied=await action('apply');
  assert.equal(applied.history.undo,1);
  const project=await digest();assert.notEqual(project,base);
  if(worker){
   const n=review.count+(mode==='copy'?1:mode==='delete'?-1:0);
   assert.equal(applied.count,n);
   const restored=await action('recover');assert.deepEqual(restored.history,applied.history);assert.equal(await digest(),project);
  }
  const undo=await action('undo'),prior=await digest();
  assert.equal(undo.history.redo,1);
  if(worker)assert.equal(undo.count,review.count);
  const redo=await action('redo');assert.equal(await digest(),project);
  if(worker)assert.equal(redo.count,applied.count);
  const witness={base,project,prior,effects:review.effects,history:applied.history,undo:undo.history,redo:redo.history};
  if(!reference.has(round))reference.set(round,witness);
  assert.deepEqual(witness,reference.get(round));
  const row={phase:'operation',build,round,review:review.ms,apply:applied.ms,total:review.ms+applied.ms,costs:applied.proof,...witness};
  log(row);rows.push(row);
 }finally{await page.close();}
}
try{
 let text=JSON.stringify(doc),q=mode==='resize'?{operation:'scale',mode:'resize',targetIds:[id],factor:.95}:{operation:'retire',targetId:id};
 if(mode==='copy'){
  // Vacate an equivalent spot one tile away through a real native deletion.
  const other=buildings.find(e=>e.geometry.transform.y===t.y&&Math.abs(e.geometry.transform.x-t.x)===200);
  assert(other);
  const prep=await open(false);await load(prep,text);
  text=await prep.evaluate(targetId=>{
   Mappo.edit.preview({operation:'retire',targetId});el('apply').click();
   if(Mappo.edit.history().undo!==1)throw Error(el('status').textContent);
   return Mappo.world.exportArchive();
  },other.id);
  await prep.close();
  q={operation:'replicate',mode:'copy',targetIds:[id],dx:other.geometry.transform.x-t.x,dy:0};
 }
 log({phase:'request',q});
 for(let i=0;i<6;i++)for(const worker of (i%2?[true,false]:[false,true]))await sample(worker,i,text,q);
 assert.deepEqual(faults,[]);assert.equal(rows.length,12);
 writeFileSync(out+'/summary.json',JSON.stringify({...meta,q,count:rows.length}));
}catch(e){log({phase:'failure',message:e.stack.slice(0,700),faults});throw e;}
finally{await browser.close();}
