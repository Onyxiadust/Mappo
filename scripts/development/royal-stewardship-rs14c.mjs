import {browserArgument} from './native-browser-policy.mjs';
// Royal Siege water, focus and draw order checks on the offline standalone.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {verifyNativePreview} from './native-playable.mjs';
import {automaticBridgesInputs} from './royal-automatic-bridges-browser.mjs';

browserArgument();
const build=await verifyNativePreview();
const url=new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href;
const engine=chromium,browser=await engine.launch();
async function test(name,run,width=1600,height=1000){
 const p=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width,height}});
 const errors=[],get=id=>p.locator('#nw-'+id),click=id=>get(id).click();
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
  await run({p,get,click,draw,open,key:k=>p.keyboard.press(k),snapshot:()=>p.evaluate(()=>Mappo.world.getSnapshot().project.world)});
  assert.deepEqual(errors,[]);
  console.log(engine.name(),browser.version(),build.sha256,name,'passed');
 }finally{await p.close();}
}
try{
 const image=async p=>({name:'square.png',mimeType:'image/png',buffer:Buffer.from(await p.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
  canvas.getContext('2d').fillRect(0,0,16,16);return canvas.toDataURL().split(',')[1];
 }),'base64')});
 await test('S16',async({p,get,click,key,draw,snapshot})=>{
  await click('stamps-toggle');await get('image-file').setInputFiles(await image(p));
  await p.waitForFunction(()=>document.querySelector('#nw-image-info').innerText.includes('Ready'));
  const before=await snapshot();
  await click('image-draw');await click('zoom-in');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'nw-map');
  await draw([[46,533],[100,533],[100,460],[46,460]]);await key('e');
  assert(await get('apply').isEnabled());await key('Escape');assert.deepEqual(await snapshot(),before);
  await click('image-draw');await click('zoom-out');await key('Escape');await p.waitForFunction(()=>!document.querySelector('#nw-image-draw').disabled);
 },1500,900);
 await test('S17',async({p,key})=>{
  await p.mouse.click(175,515,{button:'right'});
  for(const k of ['End','Home','ArrowRight','End','Home','End']){
   await key(k);
   const bounds=await p.evaluate(()=>{
    const menu=document.querySelector('#nw-context-menu').getBoundingClientRect(),item=document.activeElement.getBoundingClientRect();
    return {visible:item.top>=menu.top&&item.bottom<=menu.bottom&&menu.bottom<=innerHeight&&menu.top>=0,id:document.activeElement.id};
   });
   assert(bounds.visible,JSON.stringify(bounds));if(k==='End')assert.equal(bounds.id,'nw-context-fit');
  }
  await key('Escape');assert.equal(await p.evaluate(()=>document.activeElement.id),'nw-map');
 },1366,768);
 await test('S18',async({open,click,get,key,snapshot})=>{
  await open(Buffer.from(JSON.stringify(automaticBridgesInputs().repairDocument)));
  const before=await snapshot(),water=before.entities.find(e=>e.kind==='waterBody');
  await click('all-controls');await get('allow-access-loss').check();
  if(!await get('entity').isVisible())await click('selection-picker summary');await get('entity').selectOption(water.id);
  await get('dx').fill('1');await get('dy').fill('0');await click('preview');
  assert(await get('apply').isEnabled());assert.deepEqual(await snapshot(),before);
  await get('map').focus();await key('Escape');await key('ArrowRight');
  assert(await get('apply').isEnabled());await key('e');
  assert(await get('allow-access-loss').isChecked());
  const others=w=>w.entities.filter(e=>e.kind!=='waterBody');
  assert.deepEqual(others(await snapshot()),others(before));assert.notDeepEqual(await snapshot(),before);
 });
 const setupWater=async({click,get})=>{
  await click('all-controls');for(let i=0;i<3;i++)await click('zoom-out');
  await get('live-snap').uncheck();await get('geometry-snap').selectOption('off');await click('water-toggle');
 };
 await test('S22',async t=>{
  const {click,draw,p,key,snapshot}=t;await setupWater(t);
  await p.evaluate(()=>{
   const ctx=document.querySelector('#nw-map').getContext('2d');let closed=false,lines=0;
   // Observe only the dashed route on this test canvas, leaving the drawing calls intact.
   for(const method of ['beginPath','lineTo','closePath','stroke']){
    const native=ctx[method];ctx[method]=function(...args){
     if(method==='beginPath'){closed=false;lines=0;}
     if(method==='lineTo')lines++;
     if(method==='closePath')closed=true;
     if(method==='stroke'&&this.getLineDash().join(',')==='5,3')window.routeGuide={closed,lines};
     return native.apply(this,args);
    };
   }
  });
  await click('water-route');await draw([[102,330],[296,412],[121,555],[266,676]]);
  await p.waitForFunction(()=>window.routeGuide?.lines>=3);
  assert.equal(await p.evaluate(()=>window.routeGuide.closed),false);
  await key('e');await key('e');assert((await snapshot()).entities.some(e=>e.payload.waterKind==='river'));
 });
 await test('S23',async t=>{
  const {click,draw,p,key,get,snapshot}=t;await setupWater(t);
  await click('water-outline');await draw([[90,315],[320,315],[320,677],[92,677]]);
  await click('land-draw-part');await draw([[980,315],[1210,315],[1210,677],[980,677]]);
  await key('e');await key('e');await get('kind').selectOption('waterBody');await p.mouse.click(111,350);
  await click('water-toggle');await get('water-ring').selectOption('1:0');await click('water-island');
  await draw([[1040,425],[1140,425],[1140,563],[1040,563]]);await key('e');await key('e');
  const holes=async()=> (await snapshot()).entities.find(e=>e.kind==='waterBody').geometry.polygons.map(poly=>poly.holes.length);
  assert.deepEqual(await holes(),[0,1]);await click('undo');assert.deepEqual(await holes(),[0,0]);
 });
 await test('S24',async({p})=>{
  const original=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
  const render=async doc=>p.evaluate(async text=>{
   Mappo.world.importArchive({text,replace:true});
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const canvas=document.querySelector('#nw-map'),data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)));
  },JSON.stringify(doc));
  const first=await render(original),world=original.project.world,parcels=world.entities.filter(e=>e.kind==='parcel');
  assert(parcels.length>1);world.entities=world.entities.map(e=>e.kind==='parcel'?parcels.pop():e);
  assert.deepEqual(await render(original),first);
  assert.deepEqual(await render(await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()))),first);
 });
}finally{await browser.close();}
