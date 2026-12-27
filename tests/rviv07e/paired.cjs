'use strict';
const pw=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {read,pin}=require('./maps.cjs'),{sha}=require('../rco01/common.cjs');
// Alternate every world pair, and counterbalance the first build between
// fresh launches. Keep this diagnosis separate from the two scored series.
const [a,b,engine,order,repeat='5',map='Aurelis']=process.argv.slice(2);
const inputs={A:pin(a,'A'),B:pin(b,'B')};
(async()=>{
 const br=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
 for(let i=0;i<+repeat;i++)for(const side of (i%2?order[1]+order[0]:order)){
  const file=side==='A'?a:b,input=inputs[side],round=order;
  const p=await br.newPage({offline:true,viewport:{width:1280,height:800},deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  p.setDefaultTimeout(90000);
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  const bytes=read(map);
  await p.evaluate(text=>{
   window.sourceText=text;
   window.el=id=>document.querySelector('#nw-'+id);
   window.frames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   return frames();
  },bytes.toString());
  const box=await p.locator('#nw-zoom-in').boundingBox();
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
  for(const pass of ['first','reopen']){
   const d=await p.evaluate(async()=>{
    const t=performance.now();
    const result=Mappo.world.importArchive({text:sourceText,replace:true});
    const sync=performance.now()-t;
    await frames();
    while(el('map').dataset.rwPrimed!=='true'||el('open').disabled||el('zoom-in').disabled)await frames();
    const ms=performance.now()-t;
    const zoom=el('zoom').textContent;
    window.response=new Promise(resolve=>el('zoom-in').addEventListener('click',async event=>{
     const a=performance.now();
     let delivered;
     await new Promise(done=>requestAnimationFrame(()=>{delivered=performance.now()-a;requestAnimationFrame(done)}));
     resolve({response:performance.now()-a,delivered,elapsed:a-t-ms,before:zoom,after:el('zoom').textContent,trusted:event.isTrusted});
    },{once:true,capture:true}));
    return {sync,ms,revision:+el('revision').textContent,history:Mappo.edit.history()};
   });
   await p.mouse.down();await p.mouse.up();
   const z=await p.evaluate(()=>response);
   const row={pin:input.sha256,side,engine,version:br.version(),round,i,map,sha:sha(bytes),pass,...d,...z,errors};
   console.log(JSON.stringify(row));
   assert(z.trusted);assert.notEqual(z.before,z.after);assert.deepEqual(errors,[]);
   await p.waitForFunction(()=>el('map').dataset.rwMotion!=='true'&&el('map').dataset.rwPrimed==='true');
   await p.evaluate(()=>frames());
  }
  await p.close();
 }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
