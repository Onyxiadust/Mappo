'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,out]=process.argv.slice(2),prior=file.includes('RVVIII-10');
const hash=sha(fs.readFileSync(file));
assert.equal(hash,require(prior?'../rvviii10/reference.json':'./reference.json').sha256);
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
   doc.workspace.view.camera={x:-19,y:-31,zoom:3.09};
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
   await sleep(650);await select(1);record('initial');
   let prev=await frame();marks.live=Date.now();
   for(let i=0;i<60;i++){
    key((i%2===0||i===1)?'ArrowRight':'ArrowLeft');
    const now=await frame();frames.push(now-prev);prev=now;
   }
   times.ready=await ready();const delta=+el('dx').value;record('review');
   await action('apply',()=>key('e'));
   await action('undo',()=>Mappo.edit.undo());
   await action('redo',()=>Mappo.edit.redo());
   Mappo.edit.undo();await select(1);
   marks.next=Date.now();key('ArrowRight');await ready();record('next');
   key('ArrowRight');await ready();record('continued');
   await action('cancel',()=>key('Escape'));
   await select(0);marks.invalid=Date.now();key('ArrowRight');const until=performance.now()+10000;
   while(el('status').textContent.includes('awaiting validation')&&performance.now()<until)await frame();
   await frame();await frame();
   const status=el('status').textContent,disabled=el('apply').disabled;
   record('invalid');await sleep(700);
   const rows=Object.keys(localStorage).filter(k=>k.startsWith('mappo.royal-watch.v1.')).flatMap(k=>JSON.parse(localStorage[k])).filter(x=>x.at>=marks.live).map(({at,render,action,cache,durationMs,selfMs})=>({at,render,action,cache,durationMs,selfMs}));
   return {pixels,world,frames,times,marks,delta,status,disabled,rows};
  });
  for(const k in result.world)result.world[k]=sha(result.world[k]);
  const {world,frames,times,pixels,delta,status,disabled}=result,a=frames.slice().sort((x,y)=>x-y);
  const stats={first:frames[0],median:(a[29]+a[30])/2,p95:a[56],worst:a.at(-1),over50:a.filter(x=>x>=50).length};
  fs.writeFileSync(out,JSON.stringify({engine,version:b.version(),hash,stats,result},null,2));
  console.log(engine,hash,stats,times,pixels,delta,status);
  assert.deepEqual(errors,[]);assert.equal(delta,.02);assert(disabled);assert.match(status,/river crosses this cliff/i);
  for(const k of ['review','undo','next','continued','cancel','invalid'])assert.equal(world[k],world.initial,k);
  assert.notEqual(world.apply,world.initial);assert.equal(world.redo,world.apply);
  assert.notEqual(pixels.initial,pixels.review);assert.notEqual(pixels.next,pixels.continued);
  console.log('PASS terrain nudges, validation, Apply, Undo, Redo, continuation, Escape, rejection');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
