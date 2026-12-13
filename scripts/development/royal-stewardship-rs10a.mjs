// Opt-in offline regression. Pass the RS-08 fixture directory and built HTML.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {chromium,firefox} from 'playwright';
import {hash,loadScene} from './royal-stewardship-rs08-fixtures.mjs';

const [dir,file,origin='chromium']=process.argv.slice(2);
const {bytes}=loadScene(dir,'illustrated'),url=pathToFileURL(file).href;
const targetId='e:00000000000000000000000000000002:72';
const lake={operation:'automatic-crossing',edit:{operation:'container-create',containerKind:'waterBody',
 waterKind:'lake',name:'Lake 0',minX:5000,minY:5000,maxX:5010,maxY:5010}};
const browsers={chromium,firefox},other=origin==='chromium'?'firefox':'chromium';
let browser,page;
async function open(engine,buffer){
 await browser?.close();
 browser=await browsers[engine].launch();
 page=await browser.newPage({offline:true,viewport:{width:1600,height:1000}});
 await page.goto(url);
 await page.locator('#nw-open').setInputFiles({name:'city.mappo.json',mimeType:'application/json',buffer});
 await page.waitForFunction(()=>document.querySelector('#nw-status').textContent.includes('archive opened'));
 assert.equal(await page.evaluate(()=>Mappo.edit.history().undo),0);
}
async function save(){
 const event=page.waitForEvent('download');
 await page.locator('#nw-save').click();
 return readFile(await (await event).path());
}
async function state(){
 return page.evaluate(async id=>{
  const doc=JSON.parse(Mappo.world.exportArchive());
  delete doc.savedAt;delete doc.workspace;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(doc)));
  return {hash:Array.from(new Uint8Array(digest)).join('.'),y:doc.project.world.entities.find(e=>e.id===id).geometry.transform.y,
   lakes:doc.project.world.entities.filter(e=>e.kind==='waterBody').length};
 },targetId);
}
async function move(label,operation,dy=1){
 const before=await state();
 const row=await page.evaluate(q=>{
  const edit=Mappo.edit,r=edit.preview(q),ids=r.effects.map(e=>e.id),review=edit.lastAttempt().work;
  edit.apply(r.reviewId,ids);
  return {ids,review,apply:edit.lastAttempt().work,history:edit.history()};
 },{operation,targetId,dx:0,dy});
 console.log(JSON.stringify({origin,label,operation,version:browser.version(),input:hash(before),...row}));
 assert.deepEqual(row.ids,[targetId,targetId.replace(/72$/,'73')]);
 assert(row.review.success&&row.apply.success&&row.review.spent<=2000000&&row.apply.spent<=4000000);
 const after=await state();
 assert.equal(after.y,before.y+dy);
 assert.equal(after.lakes,label==='original'?4:5);
 await page.evaluate(()=>Mappo.edit.undo());
 assert.deepEqual(await state(),before);
 await page.evaluate(()=>Mappo.edit.redo());
 assert.deepEqual(await state(),after);
 return after;
}
try{
 for(const mode of ['translate-access','translate-direct','translate']){
  await open(origin,bytes);
  await move('original',mode);
  await open(origin,bytes);
  await page.evaluate(q=>{const r=Mappo.edit.preview(q);Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id));},lake);
  const source=await state(),five=await save(),live=await move('live',mode);
  await open(origin,five);
  assert.deepEqual(await state(),source);
  assert.deepEqual(await move('reopened',mode),live);
  const second=await save();
  await open(other,five);
  assert.deepEqual(await state(),source);
  assert.deepEqual(await move('other-browser',mode),live);
  await open(origin,second);
  assert.deepEqual(await state(),live);
  assert.deepEqual(await move('second-open',mode,-1),source);
 }
}finally{await browser?.close();}
