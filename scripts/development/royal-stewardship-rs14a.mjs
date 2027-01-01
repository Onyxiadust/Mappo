import {browserArgument} from './native-browser-policy.mjs';
// Offline replay of the six preservation failures on a built standalone.
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {verifyNativePreview} from './native-playable.mjs';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';

browserArgument();
const build=await verifyNativePreview();
const url=new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href;
const engine=chromium,browser=await engine.launch();
async function test(name,run,width=1600,height=1000){
 const p=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width,height}});
 const errors=[],get=id=>p.locator('#nw-'+id),click=id=>get(id).click();
 const save=async()=>{
  const event=p.waitForEvent('download');
  await click('save');
  return readFile(await (await event).path());
 };
 const open=async buffer=>{
  await get('open').setInputFiles({name:'test.mappo.json',mimeType:'application/json',buffer});
  await p.waitForFunction(()=>document.querySelector('#nw-status').textContent==='Native archive opened');
 };
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(30000);
 try{
  await p.goto(url);
  await p.waitForFunction(()=>window.Mappo?.world.getSnapshot().revision===1);
  const draw=async points=>{for(const [x,y] of points)await p.mouse.click(x,y);};
  await run({p,get,click,draw,open,save,key:k=>p.keyboard.press(k),snapshot:()=>p.evaluate(()=>Mappo.world.getSnapshot().project.world)});
  assert.deepEqual(errors,[]);
  console.log(engine.name(),browser.version(),build.sha256,name,'passed');
 }finally{await p.close();}
}
try{
 await test('stamp',async({p,get,click,save,open})=>{
  await click('selection-picker summary');
  await get('entity').selectOption({label:'building · 49'},{force:true});
  await click('stamps-toggle');await click('stamp-capture');
  const bytes=await save();await p.reload();await open(bytes);
  await click('stamps-toggle');
  const card=p.locator('.nw-stamp-card').first();
  await card.click();await p.keyboard.press('d');await p.keyboard.press('w');await click('map');
  assert.match(await get('status').innerText(),/Choose frontage/);
  await save();assert.match(await get('status').innerText(),/Pending edits were excluded/);
  await click('generate');assert(await get('replace').isVisible());
  await p.keyboard.press('Escape');await get('replace').waitFor({state:'hidden'});
  assert.equal(await card.getAttribute('aria-pressed'),'true');
  await click('generate');await click('replace-cancel');assert.equal(await card.getAttribute('aria-pressed'),'true');
  await click('generate');await click('replace-discard');assert.equal(await card.count(),0);
 },1610,950);
 await test('road',async({click,draw,key,get,snapshot})=>{
  const before=await snapshot();
  await click('draw-road');await draw(Array.from({length:8},(_,i)=>[90+50*(i%2),400+40*i]));
  await click('allow-access-loss');assert.match(await get('live-feedback').innerText(),/8 nodes/);
  await key('e');assert(await get('apply').isEnabled());await key('e');
  assert((await snapshot()).entities.length>before.entities.length);
  await click('undo');assert.equal((await snapshot()).entities.length,before.entities.length);
 },1500,900);
 await test('footprint',async({p,get,click,draw,key,snapshot})=>{
  await p.getByText('Find or filter selection',{exact:true}).click();
  await get('entity').selectOption({label:'building · 49'});
  const before=await snapshot(),png=await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=c.height=16;
   c.getContext('2d').fillRect(0,0,16,16);return c.toDataURL().split(',')[1];
  });
  await click('stamps-toggle');
  await get('image-file').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await p.waitForFunction(()=>document.querySelector('#nw-image-info').innerText.includes('Ready'));
  await click('image-draw');await draw([[46,533],[100,533],[100,460],[46,460]]);
  await key('Delete');assert(await get('apply').isDisabled());
  await key('e');assert(await get('apply').isEnabled());assert.deepEqual(await snapshot(),before);
  await key('Escape');assert.deepEqual(await snapshot(),before);
 },1500,900);
 await test('brush',async({click,get,draw,p})=>{
  await click('scatter-toggle');await click('scatter-new');
  for(const [radius,x] of [['12',420],['-2',470],['',500],['0',520],['101',550],['15',620]]){
   await get('scatter-radius').fill(radius);await click('scatter-paint');await draw([[x,500]]);
   if(!radius||+radius<=0||+radius>100)assert.match(await get('scatter-message').innerText(),/brush radius/);
   await click('scatter-stop');
  }
  await click('scatter-review');await click('scatter-apply');
  const ops=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).scatter.sources[0].operations);
  assert.deepEqual(ops.map(o=>o.shape.radius),[12,15]);
 });
 await test('river',async({get,click,draw,key,snapshot})=>{
  await click('all-controls');for(let i=0;i<3;i++)await click('zoom-out');
  await get('live-snap').uncheck();await get('geometry-snap').selectOption('off');
  await click('water-toggle');await click('water-route');
  await draw([[102,330],[296,412],[121,555],[266,676]]);
  for(const id of ['land-draw-hole','land-draw-part'])assert(await get(id).isDisabled());
  await key('e');assert(await get('apply').isEnabled());await key('e');
  const parts=(await snapshot()).entities.find(e=>e.kind==='waterBody').geometry.polygons;
  assert.equal(parts.length,1);assert.equal(parts[0].outer.length,8);
 });
 await test('water',async({p,get,click,draw,key,snapshot,save,open})=>{
  const lake=async()=>(await snapshot()).entities.find(e=>e.kind==='waterBody').geometry.polygons;
  await click('all-controls');for(let i=0;i<3;i++)await click('zoom-out');
  await get('live-snap').uncheck();await get('geometry-snap').selectOption('off');
  await click('water-toggle');await click('water-outline');
  await draw([[90,315],[320,315],[320,677],[92,677]]);await click('land-draw-part');
  await draw([[100,720],[180,720],[180,760],[100,760]]);await key('e');await key('e');
  const prior=await lake();
  await get('kind').selectOption('waterBody');await p.mouse.click(111,350);
  await click('water-toggle');await click('water-reshape');
  await draw([[82,302],[342,302],[342,700],[82,700]]);await click('land-draw-hole');
  await draw([[150,425],[250,425],[250,563],[150,563]]);await key('e');
  assert.deepEqual(await lake(),prior);await key('e');const next=await lake();
  assert.equal(next.length,2);assert.deepEqual(next[1],prior[1]);assert.equal(next[0].holes.length,1);assert.notDeepEqual(next[0].outer,prior[0].outer);
  await click('undo');assert.deepEqual(await lake(),prior);
  await click('redo');assert.deepEqual(await lake(),next);
  const bytes=await save();await p.reload();await open(bytes);assert.deepEqual(await lake(),next);
 });
 await test('fit',async({p,get,click,save})=>{
  await p.setViewportSize({width:768,height:432});
  await p.waitForFunction(()=>document.querySelector('#nw-map').getBoundingClientRect().height===0);
  await click('fit');const {camera}=JSON.parse(await save()).workspace.view;
  assert([camera.x,camera.y,camera.zoom].every(Number.isFinite)&&camera.zoom>0);
  await p.setViewportSize({width:1536,height:864});await save();
 },1536,864);
 await test('recovery',async({p,get,open})=>{
  const digest=async()=>createHash('sha256').update(await p.evaluate(()=>
   JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project))).digest('hex');
  const toggle=id=>get(id).evaluate(el=>el.click()),expected=[];
  for(const count of [360,400]){
   const {document}=buildUnitedCityDocument(count/8,{columns:5});
   document.project.world.name='Lantern '+count;
   await open(Buffer.from(JSON.stringify(document)));expected.push(await digest());
   if(count===360)await toggle('recovery-enable');
   await p.waitForFunction(n=>document.querySelector('#nw-recovery-status').textContent.includes('protected by generation '+n),expected.length);
  }
  for(const i of [0,1]){
   await toggle('recovery-consent');await toggle(i?'recovery-restore':'recovery-previous');
   if(await get('replace').isVisible())await get('replace-discard').click();
   assert.equal(await digest(),expected[i]);
  }
 });
}finally{await browser.close();}
