'use strict';
// Same endpoint and input distance on both builds. Include real wheel debounce
// and the wait for the live camera layer to disappear. No canvas readbacks.
const {pin,launch,page,load,fixtures,assert,sha}=require('./common.cjs');
const [file,side,engine,...specs]=process.argv.slice(2),digest=pin(file,side);
(async()=>{
 const br=await launch(engine);
 try{
  for(const map of specs.length?specs:['Fernford','Small']){
   const pan=map==='Small',viewport=pan?{width:3440,height:1440}:{width:1536,height:838};
   const p=await page(br,file,viewport);
   await load(p,map);
   const c=await p.locator('#nw-map').boundingBox(),x=c.x+c.width/2,y=c.y+c.height/2;
   await p.mouse.move(x,y);
   await p.evaluate(pan=>{
    window.originZoom=el('zoom').textContent;
    const canvas=el('map');
    const state=canvas.dataset;
    window.rec=null;
    for(const type of (pan?['pointermove','pointerup']:['wheel'])){
     canvas.addEventListener(type,e=>{
      if(!rec||!e.isTrusted||(type==='pointermove'&&!(e.buttons&4)))return;
      rec.first??=performance.now();
      if(type!=='pointermove')rec.release=performance.now();
     },true);
    }
    const watch=new MutationObserver(()=>{
     if(!rec||!rec.first)return;
     if(state.rwMotion==='true')rec.motion??=performance.now();
     if(rec.release&&rec.motion&&state.rwMotion==='false'&&!rec.queued){
      rec.queued=true;
      requestAnimationFrame(function tick(){
       if(!sharp())return requestAnimationFrame(tick);
       rec.end=performance.now();rec.restore=state.rwRestore;
       rec.zoom=el('zoom').textContent;
      });
     }
    });
    watch.observe(canvas,{attributes:true,attributeFilter:['data-rw-motion']});
   },pan);
   for(let i=-1;i<10;i++){
    if(i===0)await p.waitForFunction(()=>sharp()&&el('map').dataset.rwReady==='true');
    for(const dir of [1,-1]){
     if(pan)await p.mouse.down({button:'middle'});
     await p.evaluate(async()=>{await frames();window.rec={ready:el('map').dataset.rwReady}});
     if(pan){
      await p.mouse.move(x+(dir>0?60:0),y,{steps:4});
      await p.waitForFunction(()=>rec.motion,{},{timeout:8000});
      await p.mouse.up({button:'middle'});
     }else await p.mouse.wheel(0,-80*dir);
     await p.waitForFunction(()=>rec.end,null,{timeout:15000});
     const result=await p.evaluate(()=>({...rec,originZoom,rev:+el('revision').textContent,history:Mappo.edit.history()}));
     assert.equal(result.rev,2);assert.equal(result.history.bytes,0);assert(result.end>result.release);
     if(i>=0)assert.equal(result.ready,'true');
     if(pan||dir===-1)assert.equal(result.originZoom,result.zoom);
     else assert(parseFloat(result.zoom)>parseFloat(result.originZoom));
     p.check();
     console.log(JSON.stringify({map,side,engine,digest,viewport,version:br.version(),fixture:sha(fixtures(map)),i,dir,...result,
      firstMotion:result.motion-result.first,restoreMs:result.end-result.release}));
    }
   }
   await p.close();p.check();
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
