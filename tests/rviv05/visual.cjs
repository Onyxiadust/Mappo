'use strict';
const assert=require('node:assert/strict'),{launch}=require('./setup.cjs'),{prepare}=require('./perf.cjs');
const [file,side,engine,list='width,bridge,slope,vertex,Small,settlement,lake,Aurelis']=process.argv.slice(2);
(async()=>{
 const r=await launch(file,side,engine,true);
 const {p,ui,settle,ready,pin,close}=r;
 try{
  await p.evaluate(()=>{
   window.snap=async()=>{
    await two();
    const c=document.querySelector('#nw-map'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(c=>c.toString(16).padStart(2,'0')).join('');
    const frame=await digest(d);
    const a=JSON.parse(Mappo.world.exportArchive());
    const project=await digest(new TextEncoder().encode(JSON.stringify([a.project,a.canvas,a.scatter,a.palette])));
    const s=info(),data={...s,frame,project,zoom:document.querySelector('#nw-zoom').textContent,
     live:document.querySelector('#nw-live-feedback').textContent,frames:samples.map(({captures,restores,full})=>({captures,restores,full}))};
    window.samples=[];
    return data;
   };
  });
  for(const map of list.split(',')){
   // Complete an actual viewport transition before importing. Otherwise
   // resize and archive import can race over the first camera fit.
   if(map==='Small'){
    await p.setViewportSize({width:1440,height:900});await settle();await settle();
   }
   const {id,x,y,slider}=await prepare(r,map);
   const read=async action=>{
    const s=await p.evaluate(()=>snap());
    console.log(JSON.stringify({engine,side,pin,map,action,...s}));return s;
   };
   await p.mouse.move(4,4);await settle();
   const init=await read('start');
   if(slider){
    const rc=await slider.boundingBox();
    const move=a=>p.mouse.move(rc.x+a*rc.width,rc.y+rc.height/2);
    const low=map==='bridge'?.47:.28;
    await move(low);await p.mouse.down();
    const draft=await read('live');assert.deepEqual(draft.history,init.history);
    await move(.79);const high=await read('high');assert.equal(high.project,init.project);
    await move(low);const back=await read('reverse');assert.equal(back.frame,draft.frame);
    await p.mouse.up();await p.mouse.move(4,4);
    const final=await read('apply');
    assert.equal(final.revision,init.revision+1);assert.equal(final.history.undo,init.history.undo+1);
    assert.notEqual(final.project,init.project);
    await p.evaluate(()=>{Mappo.edit.undo()});const undo=await read('undo');
    assert.equal(undo.project,init.project);assert.equal(undo.selected,init.selected);
    await p.evaluate(()=>{Mappo.edit.redo()});const redo=await read('redo');
    assert.equal(redo.project,final.project);assert.equal(redo.selected,final.selected);
    if(map==='width'){
     // A public request with the very same operation must stay pending.
     const pending=await p.evaluate(()=>Mappo.edit.preview({operation:'road-width',targetId:id,width:3,wholeRoad:true}));
     const explicit=await read('public');assert(explicit.apply);assert.notEqual(explicit.frame,redo.frame);
     await p.evaluate(r=>Mappo.edit.cancel(r.reviewId),pending);
     const canceled=await read('cancel');assert.equal(canceled.frame,redo.frame);assert.deepEqual(canceled.history,redo.history);
    }
    continue;
   }
   if(map==='vertex'){
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+28,y-21,{steps:5});
    const live=await read('live');assert.match(live.live,/unvalidated/);
    await p.mouse.up();const review=await read('review');assert(review.apply);assert.equal(review.project,init.project);
    await p.keyboard.press('Escape');const esc=await read('escape');assert(!esc.apply);assert.deepEqual(esc.history,init.history);
    continue;
   }
   const preview=label=>p.evaluate(({map,label})=>{
    const q=map==='lake'?auto(road):map==='settlement'?{operation:'container-reshape',targetId:id,minX:8,minY:9,maxX:18,maxY:19}:{operation:'building-label',targetId:id,label};
    const r=Mappo.edit.preview(q);return {token:r.reviewId,effects:r.effects.map(t=>t.id)};
   },{map,label});
   const cancel=q=>p.evaluate(token=>Mappo.edit.cancel(token),q.token);
   const q=await preview('Willow');const pending=await read('public');
   assert(pending.apply);assert.deepEqual(pending.history,init.history);
   assert.equal(pending.project,init.project);
   await cancel(q);const restored=await read('cancel');
   assert(!restored.apply);assert.deepEqual(restored.history,init.history);
   assert.equal(restored.project,init.project);
   // A compact camera may require one ordinary repaint. Exercise the
   // same review again after that frame, and require the exact hit.
   const repeat=await preview('Willow');await read('warm draft');await cancel(repeat);
   const warm=await read('warm cancel');
   assert.equal(warm.frame,restored.frame);assert.deepEqual(warm.history,init.history);
   if(side==='B')assert(warm.frames.some(f=>f.restores>0),'missing cancel restore '+map);
   if(map==='Small'){
    const one=await preview('Juniper'),two=await preview('Cedar');await read('replace');
    const message=await p.evaluate(token=>{try{Mappo.edit.apply(token,[]);return null}catch(e){return e.message}},one.token);
    assert.match(message,/stale|current|expired/i);
    await cancel(two);const undo=await read('stale');assert.equal(undo.frame,restored.frame);assert.deepEqual(undo.history,init.history);
   }
   if(map==='lake'||map==='Small'){
    const t=await preview('Aspen');
    await p.mouse.move(300,300);await p.mouse.wheel(0,-106);
    await p.waitForFunction(z=>document.querySelector('#nw-zoom').textContent!==z,restored.zoom);
    await p.waitForTimeout(400);await p.mouse.move(4,4);await read('zoom draft');
    await cancel(t);const z=await read('zoom cancel');assert.notEqual(z.zoom,restored.zoom);
    assert.notEqual(z.frame,restored.frame);assert.deepEqual(z.history,init.history);assert.equal(z.project,restored.project);
    await ready();
   }
   if(map!=='Aurelis'){
    const a=await preview('Hawthorn');
    await p.evaluate(q=>{Mappo.edit.apply(q.token,q.effects)},a);
    const result=await read('applied');assert.equal(result.revision,init.revision+1);assert.notEqual(result.project,init.project);
    await p.evaluate(()=>{Mappo.edit.undo()});const u=await read('undo');
    if(map==='lake'){
     // Created IDs stay reserved after undo. Compare the exact project
     // with only the allocator high-water mark advanced by those IDs.
     const doc=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
     const original=structuredClone(require('./cases.json').lake.doc.project);
     const seq=original.world.allocation.namespaces[0];
     seq.highWater=Math.max(seq.highWater,...a.effects.map(k=>Number(k.split(':').at(-1))).filter(Number.isFinite));
     assert.deepEqual(doc.project,original);
    }else assert.equal(u.project,init.project);
   }
  }
 }finally{await close()}
 console.log('PASS',engine,side,'visual');
})();
