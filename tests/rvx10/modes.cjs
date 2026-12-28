'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,out]=process.argv.slice(2),prior=file.includes('RVIX-10');
const hash=sha(fs.readFileSync(file));
assert.equal(hash,require(prior?'../rvix10/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:2046,height:998},deviceScaleFactor:1.25});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const result=await p.evaluate(async()=>{
   const el=s=>document.getElementById('nw-'+s),sleep=ms=>new Promise(ok=>setTimeout(ok,ms)),read=()=>JSON.parse(Mappo.world.exportArchive());
   const doc=read(),ts=doc.project.world.entities.filter(e=>e.kind==='terrainBand');
   doc.workspace.view.camera={x:-19,y:-31,zoom:1.23};
   Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
   const frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now())));
   const map=el('map'),key=k=>map.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
   const select=async n=>{
    el('entity').value=ts[n].id;el('entity').dispatchEvent(new Event('change',{bubbles:true}));
    await sleep(450);if(el('entity').value!==ts[n].id)throw Error('selection failed');
    el('nudge-step').value='0.01';
   };
   const pixels={},world={},times={},frames=[],marks={};
   function record(k){
    const u=new Uint32Array(map.getContext('2d').getImageData(0,0,map.width,map.height).data.buffer);
    let h=2166136261;for(const x of u)h=Math.imul(h^x,16777619);
    pixels[k]=h;world[k]=JSON.stringify(read().project.world.entities);
   }
   async function ready(){
    const start=performance.now();
    while(el('apply').disabled&&performance.now()-start<7000)await frame();
    if(el('apply').disabled)throw Error(el('status').textContent);
    return performance.now()-start;
   }
   async function action(name,run){
    await frame();marks[name]=Date.now();const start=performance.now();run();await frame();await frame();
    times[name]=performance.now()-start;record(name);
   }
   el('lag-threshold').value='20';el('lag-threshold').dispatchEvent(new Event('change'));
   await sleep(650);await select(1);
   const check=async name=>{await frame();await frame();record(name)};
   await check('relief');
   for(const name of ['cartographic','elevation','relief']){
    el('display-terrain').value=name;
    if(el('display-terrain').value!==name)throw Error(name);
    el('display-terrain').dispatchEvent(new Event('change'));await check('mode-'+name);
   }
   // This shelf carries a junction. Both consequences must be reviewed.
   document.querySelector('button[aria-label="Increase Elevation"]').click();
   await check('multi');
   if(el('apply').disabled||!el('undo').disabled||!el('effects').textContent.includes('junction'))throw Error('missing multi-effect review');
   key('Escape');await check('abandoned');
   await select(2);
   const button=document.querySelector('button[aria-label="Increase Elevation"]');
   if(!button||button.disabled)throw Error('Missing step control');
   button.click();await check('increased');
   Mappo.edit.undo();await check('undo');
   Mappo.edit.redo();await check('redo');
   await select(2);
   const slider=document.querySelector('input[aria-label="Slope"]');
   slider.value='82';slider.dispatchEvent(new Event('input'));await check('preview');
   slider.dispatchEvent(new Event('change'));await check('slope');
   Mappo.edit.undo();await check('unslope');
   await sleep(750);
   const rows=Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k]));
   return {pixels,world,folded:rows.filter(r=>r.cache.heightFold).map(r=>r.cache)};
  });
  for(const k in result.world)result.world[k]=sha(result.world[k]);
  const {world:w,pixels:x}=result;
  console.log(engine,hash,x,result.folded);
  fs.writeFileSync(out,JSON.stringify({engine,hash,...result},null,2));
  assert.deepEqual(errors,[]);
  assert.notEqual(x['mode-cartographic'],x['mode-elevation']);
  assert.equal(w.multi,w.relief);assert.equal(w.abandoned,w.relief);
  assert.notEqual(w.increased,w.relief);assert.equal(w.undo,w.relief);assert.equal(w.redo,w.increased);
  assert.notEqual(w.slope,w.redo);assert.equal(w.unslope,w.redo);
  if(!prior){
   assert.equal(result.folded.length,1);assert.equal(result.folded[0].renders,1);
   const expected=JSON.parse(fs.readFileSync(out.replace('-verified-','-before-')));
   assert.equal(expected.hash,require('../rvix10/reference.json').sha256);
   assert.deepEqual(w,expected.world);assert.deepEqual(x,expected.pixels);
  }
  console.log('PASS modes, height, slope, Undo and Redo');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
