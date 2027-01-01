import {browserArgument} from './native-browser-policy.mjs';
// Opt-in offline checks for the public movement API in the distributed HTML.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {verifyNativePreview} from './native-playable.mjs';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {waters2kCanonicalProject as canonical} from './royal-waters-2k-browser.mjs';

if(import.meta.main)browserArgument();
const build=await verifyNativePreview();
const url=new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href;
const fixture=n=>buildUnitedCityDocument(n,{capacityAudit:true}).document;
const target=d=>d.project.world.entities.find(e=>e.kind==='building');
const request=d=>({operation:'translate-direct',targetId:target(d).id,dx:0,dy:1});
const open=(page,doc)=>page.evaluate(text=>Mappo.world.importArchive({text,replace:true}).revision,JSON.stringify(doc));
const archive=async page=>JSON.parse(await page.evaluate(()=>Mappo.world.exportArchive()));
const project=async page=>canonical((await archive(page)).project);
async function movement(page,doc,direct){
 const q=request(doc);
 if(!direct)Object.assign(q,{operation:'translate',allowClearance:false,allowReconstruction:false});
 const before=canonical(doc.project),expected=structuredClone(before);
 const building=target(doc),binding=before.world.relations.find(r=>r.sourceId===building.id&&r.kind==='access-binding');
 assert.equal(building.payload.functionalClass,'access-required');
 const ids=[building.id,binding.targetId];
 expected.world.entities.find(e=>e.id===ids[0]).geometry.transform.y++;
 expected.world.entities.find(e=>e.id===ids[1]).geometry.points[0].y++;
 await open(page,doc);
 const result=await page.evaluate(q=>{
  const edit=Mappo.edit,first=edit.preview(q),cold=edit.lastAttempt().work;
  edit.cancel(first.reviewId);
  const review=edit.preview(q),repeat=edit.lastAttempt().work;
  edit.apply(review.reviewId,review.effects.map(e=>e.id));
  return {cold,repeat,apply:edit.lastAttempt().work,first,review,undo:edit.history().undo};
 },q);
 const {cold,repeat,apply,first,review,undo}=result;
 assert.ok(cold.success&&repeat.success&&apply.success);
 assert.ok(cold.spent<=2e6&&repeat.spent<=2e6&&apply.spent<=4e6);
 assert.equal(undo,1);
 assert.notEqual(review.reviewId,first.reviewId);
 assert.deepEqual(review.effects,first.effects);
 assert.deepEqual(review.effects.map(e=>e.id),ids);
 if(direct)assert.deepEqual(review.intent,{targetId:q.targetId,dx:0,dy:1});
 assert.deepEqual(await project(page),expected);
 await page.evaluate(()=>Mappo.edit.undo().revision);
 assert.deepEqual(await project(page),before);
 await page.evaluate(()=>Mappo.edit.redo().revision);
 const saved=await archive(page);
 assert.deepEqual(canonical(saved.project),expected);
 await open(page,saved);
 assert.deepEqual(await project(page),expected);
 console.log(q.operation,ids.join(' '),cold.spent,repeat.spent,apply.spent);
}
async function refusals(page){
 const doc=fixture(1),q=request(doc);
 await open(page,doc);
 const codes=await page.evaluate(q=>{
  const {edit,world}=Mappo,errors=[];
  function refuse(fn){
   const state=()=>JSON.stringify([world.getSnapshot(),edit.history()]);
   const before=state();
   try{fn();}catch(error){
    if(before!==state())throw Error('refusal changed accepted state');
    errors.push(error.diagnostic.code);return;
   }
   throw Error('expected refusal');
  }
  refuse(()=>edit.preview({...q,dy:-6}));
  refuse(()=>edit.preview({...q,dx:22,dy:2}));
  refuse(()=>edit.preview({...q,dx:1,dy:0}));
  refuse(()=>edit.preview({...q,allowClearance:true}));
  const first=edit.preview(q),ids=first.effects.map(e=>e.id);
  refuse(()=>edit.apply(first.reviewId,[...ids].reverse()));
  edit.cancel(first.reviewId);
  refuse(()=>edit.apply(first.reviewId,ids));
  const intervening=edit.preview({...q,dy:2});
  edit.apply(intervening.reviewId,ids);
  refuse(()=>edit.apply(first.reviewId,ids));
  const next=edit.preview(q);
  edit.cancel(next.reviewId);
  const other=JSON.parse(world.exportArchive());
  other.project.world.id='w:00000000000000000000000000000004';
  world.importArchive({text:JSON.stringify(other),replace:true});
  refuse(()=>edit.apply(next.reviewId,ids));
  const legal=edit.preview(q);
  edit.apply(legal.reviewId,ids);
  return errors;
 },q);
 assert.deepEqual(codes,['GEOMETRIC_CONFLICT','GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','INVALID_INPUT','CONSENT_REQUIRED','STALE_REVIEW','STALE_REVIEW','STALE_REVIEW']);
 const result=await archive(page);
 assert.equal(result.project.world.id,'w:00000000000000000000000000000004');
 assert.equal(result.project.world.entities.find(e=>e.id===q.targetId).geometry.transform.y,target(doc).geometry.transform.y+3);
 console.log('Refusals and recovery',codes.join(' '));
}
for(const engine of [chromium]){
 const browser=await engine.launch();
 try{
  console.log(engine.name(),browser.version(),build.sha256);
  const page=await browser.newPage({offline:true,viewport:{width:1600,height:1000}}),faults=[];
  page.on('pageerror',e=>faults.push(e.message));
  await page.goto(url);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  await refusals(page);
  for(const n of [16,64,256])for(const direct of [true,false])await movement(page,fixture(n),direct);
  assert.deepEqual(faults,[]);
 }finally{await browser.close();}
}
