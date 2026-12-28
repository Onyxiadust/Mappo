'use strict';
// Standalone comparisons in isolated, offline Chromium contexts. Heap
// samples describe the page only. Worker memory is accounted separately.
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
async function exercise(browser,file,index){
 const pin=require(index===1?'./reference.json':'../rvxvi10/reference.json');
 assert.equal(sha(fs.readFileSync(file)),pin.sha256);
 const page=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 page.setDefaultTimeout(90000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('crash'));
 const dev=await page.context().newCDPSession(page),sizes=[];
 async function sample(){
  await dev.send('HeapProfiler.collectGarbage');
  sizes.push(Math.round((await dev.send('Runtime.getHeapUsage')).usedSize/1024));
 }
 try{
  // Test identities only. Use the original unmodified worker URL, with
  // repeatable namespaces for visual comparisons across isolated opens.
  if(!process.env.RANDOM_IDS)await page.addInitScript(()=>{
   function ids(){
    const gen=crypto.getRandomValues.bind(crypto);
    let id=0;
    crypto.getRandomValues=a=>{
     if(a instanceof Uint8Array&&a.length===16){
      a.fill(0);new DataView(a.buffer,a.byteOffset,16).setUint32(12,++id);return a;
     }
     return gen(a);
    };
   }
   ids();
   window.Worker=class extends Worker{
    constructor(url,options){
     if(options?.name!=='Mappo Generation Studio'){super(url,options);return;}
     const script='('+ids.toString()+')();importScripts('+JSON.stringify(url)+');';
     const bootstrap=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
     super(bootstrap,options);
     this.addEventListener('message',()=>URL.revokeObjectURL(bootstrap),{once:true});
    }
   };
  });
  await page.goto(pathToFileURL(file).href);
  await page.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const snapshot=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project.world);
  const current=await snapshot();
  await page.evaluate(()=>{
   const draw=crypto.getRandomValues.bind(crypto);
   let roll=47219;
   crypto.getRandomValues=function(v){
    if(v instanceof Uint32Array&&v.length===1){
     v[0]=roll=(Math.imul(1664525,roll)+1013904223)>>>0;
     return v;
    }
    return draw(v);
   };
  });
  await sample();
  const studio=page.locator('#nw-studio');
  const el=id=>studio.locator('#earth-'+id);
  const ready=async()=>{
   await el('use:enabled').waitFor();
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
  };
  await page.click('#nw-generation-studio');
  if(!process.env.PIXELS){
  await ready();await sample();
  for(let n=0;n<2;n++){
   await el('generate').click();await ready();await sample();
  }
  }
  await el('file').setInputFiles(require.resolve('../rdensity01/world.json'));
  await ready();
  assert((await el('centers').textContent()).includes('197 homes'));
  const map=el('map');
  const pixels=async()=>sha(Buffer.from(await map.evaluate(c=>c.toDataURL())));
  // A newly requested frame may still be in flight during a busy run.
  // Observe the actual pixel change and require two matching frames.
  async function changed(before){
   const start=Date.now();
   let prior;
   while(Date.now()-start<15000){
    await page.waitForTimeout(350);
    const next=await pixels();
    if(next!==before&&next===prior){
     console.log(pin.milestone,'changed frame observed twice after ms',Date.now()-start);
     return next;
    }
    prior=next;
   }
   assert.fail('No stable changed frame after camera input');
  }
  await page.waitForTimeout(750);
  const first=await pixels();
  if(process.env.OUTPUT)fs.writeFileSync(process.env.OUTPUT+index+'.png',Buffer.from((await map.evaluate(c=>c.toDataURL())).split(',')[1],'base64'));
  console.log(pin.milestone,'overview',first);
  if(process.env.PIXELS)return first;
  await el('in').click();
  const zoom=await changed(first);
  const box=await map.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+66,y+28,{steps:4});await page.mouse.up();
  assert.notEqual(zoom,await changed(zoom));
  await el('generate').click();
  await el('close').click();
  await studio.waitFor({state:'hidden'});
  await page.waitForTimeout(500);
  await sample();
  assert.deepEqual(await snapshot(),current);
  assert.deepEqual(errors,[]);
  console.log(pin.milestone,'main page heap KiB at startup, open, rerolls and close',sizes,'overview',first);
  return first;
 }finally{await page.close();}
}
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--disable-accelerated-2d-canvas']});
 try{
  const images=await Promise.all(process.argv.slice(2).map((f,i)=>exercise(b,f,i)));
  if(process.env.PIXELS){
   assert.equal(images.length,3);assert.equal(images[0],images[2]);assert.equal(images[0],images[1]);
   console.log('PASS reference repeat and candidate overview');return;
  }
  assert.equal(images.length,2);assert.equal(images[0],images[1]);
  console.log('PASS same preset overview pixels, zoom, pan, repeated rolls, interrupted close and unchanged editor');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
