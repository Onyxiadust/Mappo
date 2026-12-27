'use strict';
const {pin,read}=require('./maps.cjs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const [file,side,engine]=process.argv.slice(2),input=pin(file,side);
(async()=>{
 const br=await require('playwright')[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
 const ctx=await br.newContext({offline:true,viewport:{width:1280,height:800}}),p=await ctx.newPage();
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 const cdp=engine==='chromium'?await ctx.newCDPSession(p):null;
 p.setDefaultTimeout(90000);
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
 await p.evaluate(data=>{window.inputs=data},Object.fromEntries(['Small','Trails'].map(k=>[k,read(k).toString()])));
 for(let n=0;n<12;n++){
  const map=n%2?'Small':'Trails';
  const state=await p.evaluate(async map=>{
   Mappo.world.importArchive({text:inputs[map],replace:true});
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const el=id=>document.querySelector('#nw-'+id);
   return {rev:+el('revision').textContent,nodes:document.querySelectorAll('*').length,canvases:document.querySelectorAll('canvas').length,history:Mappo.edit.history()};
  },map);
  await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwPrimed==='true');
  await p.requestGC();
  const heap=cdp?await cdp.send('Runtime.getHeapUsage'):null;
  const counters=cdp?await cdp.send('Memory.getDOMCounters'):null;
  console.log(JSON.stringify({pin:input.sha256,engine,side,map,n,...state,heap,counters}));
  assert.equal(state.rev,2+n);assert.equal(state.history.bytes,0);assert.deepEqual(errors,[]);
 }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
