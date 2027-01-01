import {browserArgument} from './native-browser-policy.mjs';
// Offline editing integrity checks for the original Royal Siege cases.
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
 await test('S10',async({get,click,key,open,snapshot})=>{
  await open(Buffer.from(JSON.stringify(automaticBridgesInputs().repairDocument)));
  const before=await snapshot(),water=before.entities.find(e=>e.kind==='waterBody');
  await click('selection-picker summary');await get('entity').selectOption(water.id);
  await get('map').focus();await key('Delete');
  assert.match(await get('preview-label').textContent(),/delete water · remove 1 bridge span/);
  assert.match(await get('effects').textContent(),/retire bridgeSpan/);
  assert.deepEqual(await snapshot(),before);
  await key('Escape');assert.deepEqual(await snapshot(),before);
  await click('water-toggle');await click('water-delete');
  assert.match(await get('preview-label').textContent(),/delete water · remove 1 bridge span/);
  await get('map').focus();await key('e');
  assert(!(await snapshot()).entities.some(e=>['waterBody','bridgeSpan'].includes(e.kind)));
  await click('undo');assert.deepEqual((await snapshot()).entities,before.entities);
 });
 await test('S12-S13',async({p,get,click})=>{
  const catalogue=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).artwork);
  const reveal=async id=>{
   const field=get(id);
   for(const parent of await field.locator('xpath=ancestor::details').all()){
    if(!await parent.evaluate(e=>e.open))await parent.locator(':scope > summary').click();
   }
   return field;
  };
  const inspect=async n=>{
   await (await reveal('entity')).selectOption({label:'building · '+n});
   await (await reveal('artwork-inspector-open')).click();
   assert.equal(await get('artwork-target').inputValue(),await get('entity').inputValue());
  };
  await click('all-controls');await inspect(49);
  await get('artwork-file').setInputFiles(await image(p));
  await p.waitForFunction(()=>!document.querySelector('#nw-artwork-review').disabled);
  await get('artwork-name').fill('First');await get('artwork-nativeWidthMetres').fill('12');
  await click('artwork-review');
  for(const id of ['name','nativeWidthMetres','allow-0','resource','duplicate','target'])assert(await get('artwork-'+id).isDisabled(),id);
  await click('cancel');
  assert(await get('artwork-apply').isDisabled());assert(await get('artwork-name').isEnabled());
  await get('artwork-name').fill('Second');await get('artwork-nativeWidthMetres').fill('27');
  await click('artwork-review');await click('artwork-apply');
  const entry=(await catalogue()).entries[0];assert.equal(entry.name,'Second');assert.equal(entry.nativeWidthMetres,27);
  await click('artwork-cancel');await inspect(50);
  const target=await get('entity').inputValue();
  await click('artwork-assign');await click('artwork-review');await click('artwork-apply');
  assert.deepEqual((await catalogue()).objects.map(o=>o.targetId),[target]);
 });
 await test('S14',async({p,get,click,key,draw,snapshot})=>{
  await click('stamps-toggle');await get('image-file').setInputFiles(await image(p));
  await p.waitForFunction(()=>document.querySelector('#nw-image-info').innerText.includes('Ready'));
  const before=await snapshot(),clockwise=[[46,460],[100,460],[100,533],[46,533]];
  await click('image-draw');await draw([...clockwise,[74,450]]);await key('e');
  assert(await get('apply').isDisabled());assert.deepEqual(await snapshot(),before);
  await key('Backspace');await key('e');assert(await get('apply').isEnabled());
  await key('e');assert.equal((await snapshot()).entities.length,before.entities.length+1);
 },1500,900);
 await test('S15',async({get,click,draw,key,snapshot})=>{
  await click('all-controls');for(let i=0;i<3;i++)await click('zoom-out');
  await get('live-snap').uncheck();await get('geometry-snap').selectOption('off');
  const before=await snapshot(),part=[[970,352],[1170,352],[1170,662],[990,650]];
  await click('water-toggle');await click('water-outline');
  await draw([[90,315],[300,635],[315,315],[100,685]]);await click('land-draw-part');await draw(part);
  await get('map').focus();await key('e');assert(await get('apply').isDisabled());
  assert.deepEqual(await snapshot(),before);
  for(let i=0;i<4;i++)await key('Backspace');
  await click('land-draw-back');assert.match(await get('live-feedback').textContent(),/4 vertices · 0 existing/);
  for(let i=0;i<3;i++)await key('Backspace');
  await draw([[315,315],[300,635],[100,685]]);await click('land-draw-part');await draw(part);
  await key('e');assert(await get('apply').isEnabled());await key('e');
  const added=(await snapshot()).entities.find(e=>!before.entities.some(b=>b.id===e.id));
  assert.deepEqual(added.geometry.polygons.map(p=>p.outer.length),[4,4]);
 });
 await test('S21',async({get,click,draw,p})=>{
  await click('scatter-toggle');await click('scatter-new');await click('scatter-new');
  const selector=get('scatter-source');await selector.selectOption('grove-1');
  await get('scatter-shape').selectOption('polygon');await click('scatter-paint');
  await draw([[420,400],[580,400],[500,560]]);
  await click('scatter-new');await click('scatter-remove');await selector.selectOption('grove-2');
  assert.equal(await selector.inputValue(),'grove-1');assert.equal(await selector.locator('option').count(),2);
  await click('scatter-finish');await click('scatter-review');await click('scatter-apply');
  const sources=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).scatter.sources);
  assert.deepEqual(sources.map(s=>[s.key,s.operations.length]),[['grove-1',1],['grove-2',0]]);
 });
}finally{await browser.close();}
