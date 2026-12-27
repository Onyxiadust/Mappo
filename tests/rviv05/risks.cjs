'use strict';
const assert=require('node:assert/strict'),{launch}=require('./setup.cjs'),{prepare}=require('./perf.cjs');
const [file,side,engine]=process.argv.slice(2);
(async()=>{
 const r=await launch(file,side,engine,true),{p,ui,settle,close,pin}=r;
 try{
  const record=(test,data)=>console.log(JSON.stringify({test,side,pin,engine,data}));
  await p.evaluate(()=>{
   window.failure=q=>{
    const e=Mappo.edit,before=info(),original=Mappo.world.exportArchive();let reason;
    try{const r=e.preview(q,e.vertexReference());e.cancel(r.reviewId)}
    catch(err){reason=err.message}
    const same=JSON.stringify(JSON.parse(original).project)===JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project);
    return {reason,same,before,after:info()};
   };
  });
  const refused=async(test,fn)=>{
   const o=await p.evaluate(fn);record(test,o);
   assert(o.reason&&o.same&&!o.after.apply);assert.equal(o.before.revision,o.after.revision);
   assert.deepEqual(o.before.history,o.after.history);
  };
  await prepare(r,'bridge');
  await refused('clearance',()=>failure({operation:'bridge-reshape',targetId:id,intervals:[{carrierId:last('bridgeSpan').geometry.intervals[0].carrierId,fromDistance:42,toDistance:44}],name:'Short',deckWidth:2}));
  const b=await p.evaluate(()=>{
   const carrier=last('bridgeSpan').geometry.intervals[0].carrierId;
   const q={operation:'road-width',targetId:carrier,width:2.5,wholeRoad:true};
   return failure(q);
  });record('bridge width review',b);assert(b.same);assert.deepEqual(b.before.history,b.after.history);
  const v=await prepare(r,'vertex');
  await refused('vertex',()=>failure({operation:'path-point-move',targetId:id,pointIndices:[1],dx:-50,dy:-2}));
  await ui('geometry-snap').evaluate(s=>{s.value='all';s.dispatchEvent(new Event('change',{bubbles:true}))});
  await p.mouse.move(v.x,v.y);await p.mouse.down();await p.mouse.move(v.x+40,v.y+15,{steps:4});await settle();
  const live=await ui('live-feedback').textContent();record('snapping',{live,mode:await ui('geometry-snap').inputValue()});
  assert.match(live,/unvalidated/);await p.mouse.up();await settle();
  const placed=await p.evaluate(()=>info());assert(placed.apply);
  await p.keyboard.press('Escape');await settle();assert.deepEqual((await p.evaluate(()=>info())).history,placed.history);
  await prepare(r,'Small');
  const actions=await p.evaluate(()=>{
   const e=Mappo.edit,road=Mappo.world.getEntities('road')[0],q={operation:'road-width',targetId:road.id,width:5.75,wholeRoad:true};
   const before=info(),review=e.preview(q),during=info();
   const effects=review.effects.map(o=>[o.kind,o.actor,o.action]);
   e.apply(review.reviewId,review.effects.map(o=>o.id));const after=info();
   const width=Mappo.world.getEntity(road.id).payload.width;
   e.undo();return {effects,before,during,after,width,restored:Mappo.world.getEntity(road.id).payload.width};
  });
  record('buildings',actions);assert(actions.during.apply);assert.equal(actions.width,5.75);assert.equal(actions.restored,6);
  assert(actions.effects.some(x=>x[0]==='accessPath'));
  await prepare(r,'slope');
  const result=await p.evaluate(()=>{
   const w=Mappo.world,e=Mappo.edit,markers=()=>w.getEntities('junction').filter(j=>j.payload.automaticLanding).map(j=>j.geometry.position);
   const q={operation:'road-draw',width:2,nodes:[{x:-15,y:70},{x:145,y:70}]};
   const review=e.preview(q),pending=info(),effects=review.effects.map(o=>[o.kind,o.action]);
   e.apply(review.reviewId,review.effects.map(x=>x.id));
   const accepted=markers(),text=w.exportArchive();e.undo();const undo=markers();e.redo();const redo=markers();
   w.importArchive({text,replace:true});return {pending,effects,accepted,undo,redo,reopened:markers()};
  });record('landing',result);assert(result.pending.apply);assert(result.accepted.length);assert.deepEqual(result.undo,[]);
  assert.deepEqual(result.accepted,result.redo);assert.deepEqual(result.accepted,result.reopened);
 }finally{await close()}
 console.log('PASS',engine,side,'risks');
})();
