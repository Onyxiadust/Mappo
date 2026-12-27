'use strict';
const {pin,launch,page,assert}=require('./common.cjs');
const [a,b,engine,width='1280',height='800',mode='worker']=process.argv.slice(2);
const viewport={width:+width,height:+height};
(async()=>{
 const br=await launch(engine);
 try{
  for(const side of ['A','B']){
   const file=side==='A'?a:b,hash=pin(file,side);
   const p=await page(br,file,viewport,false,mode);
   const capture=async(action,start)=>{
    await p.waitForFunction(()=>sharp());
    const r=await p.evaluate(async()=>{
     await frames();
     const t=performance.now(),map=el('map'),d=map.dataset;
     const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
     const pixels=await digest(map.getContext('2d').getImageData(0,0,map.width,map.height).data);
     const doc=JSON.parse(Mappo.world.exportArchive());delete doc.savedAt;
     return {t,pixels,archive:await digest(new TextEncoder().encode(JSON.stringify(doc))),zoom:el('zoom').textContent,
      rev:+el('revision').textContent,back:!el('view-back').disabled,forward:!el('view-forward').disabled,
      source:d.rwSource,ready:d.rwReady,overview:d.rwOverview,restore:d.rwRestore,reuse:d.rwReuse,history:Mappo.edit.history()};
    });
    assert.equal(r.rev,1);assert.equal(r.history.bytes,0);p.check();
    console.log(JSON.stringify({engine,viewport,mode,side,pin:hash,action,...r,elapsed:r.t-start}));
    return r;
   };
   const first=await capture('first',0);assert(first.back);assert(!first.forward);
   async function go(id,name,prev){
    const t=await p.evaluate(()=>performance.now());
    await p.locator('#nw-'+id).click();
    await p.waitForFunction(old=>el('zoom').textContent!==old&&sharp(),prev.zoom);
    return capture(name,t);
   }
   const world=await go('view-back','world',first);assert(world.forward);
   const again=await go('view-forward','return',world);assert.equal(again.zoom,first.zoom);
   const plus=await go('zoom-in','in',again);
   const back=await go('zoom-out','reverse',plus);assert.equal(back.zoom,again.zoom);
   if(mode==='worker'){
    await p.waitForFunction(()=>el('map').dataset.rwReady==='true');
    const done=await capture('complete',0);assert.equal(done.source,'worker');assert.equal(done.pixels,back.pixels);
   }
   await p.close();p.check();
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
