'use strict';
const {launch}=require('./setup.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const [file,side,engine,n='10',list='width,bridge,slope,vertex,Small,settlement,lake,Aurelis',mode='timing']=process.argv.slice(2);
const count=+n;
async function prepare(r,map){
 const {p,ui,ready,settle,center}=r;
 await p.mouse.move(4,4);
 const card=['width','bridge','slope','vertex'].includes(map);
 await p.setViewportSize(card?{width:1280,height:800}:{width:1440,height:900});
 const row=map==='Aurelis'?{doc:require('./Aurelis.mappo.json')}:require('./cases.json')[map];
 const id=await p.evaluate(({text,expected})=>{
  Mappo.world.importArchive({text,replace:true});
  const bs=Mappo.world.getEntities('building');
  return window.id=expected??(bs.find(e=>!e.payload.label)||bs[0]).id;
 },{text:JSON.stringify(row.doc),expected:row.id});
 await ready();await settle();
 assert(await p.evaluate(()=>Mappo.world.getEntity(id).id===id));
 const [x,y]=await center();
 if(card){
  await p.mouse.click(x,y);await settle();assert.equal((await p.evaluate(()=>info())).selected,id);
  if(map==='vertex'){await p.keyboard.press('v');await settle();assert.notEqual(await ui('vertex-mode').inputValue(),'off')}
 }
 const label={width:'Road width in metres',bridge:'Length in metres',slope:'Slope'}[map];
 const slider=label?p.getByRole('slider',{name:label,exact:true}):null;
 if(slider){await slider.waitFor({timeout:3500});await slider.focus();await settle()}
 return {id,x,y,slider};
}
module.exports={prepare};
if(require.main===module)(async()=>{
 const r=await launch(file,side,engine,mode==='trace'),{p,ui,ready,settle,close,pin,version}=r;
 try{
 for(const map of list.split(',')){
  const {id,x,y,slider}=await prepare(r,map);
  const log=data=>console.log(JSON.stringify({engine,version,side,pin,map,id,...data}));
  const state=()=>p.evaluate(()=>info());
  const start=type=>p.evaluate(type=>{
   window.samples=[];
   window.finished=new Promise(resolve=>window.addEventListener(type,e=>{
    const start=performance.now();let work;
    window.addEventListener(type,()=>work=performance.now()-start,{once:true});
    requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({trusted:e.isTrusted,ms:performance.now()-start,work})));
   },{capture:true,once:true}));
  },type);
  const frames=async()=>mode==='trace'?p.evaluate(()=>samples):undefined;
  const end=async(task,i)=>{
   const m=await p.evaluate(()=>finished);assert(m.trusted);
   const after=await state();log({task,i,...m,after,frames:await frames()});
   assert.equal(after.selected,id);return after;
  };
  log({task:'start',s:await state(),zoom:await ui('zoom').textContent()});
  if(slider){
   const initial=+(await slider.inputValue());
   for(let i=-1;i<count;i++){
    const before=await state();assert.equal(before.selected,id);
    const right=map==='slope'?i%2===0:i%2!==0;
    await slider.focus();await start('keydown');await p.keyboard.press(right?'ArrowRight':'ArrowLeft');
    const after=await end('step',i);
    assert.equal(after.revision,before.revision+1);
    assert.equal(after.history.undo,before.history.undo+1);assert(!after.apply);
   }
   assert.notEqual(initial,+(await slider.inputValue()));
  }
  if(!slider&&map!=='vertex'){
   for(const kind of ['cancel','apply','refuse']){
    if(map==='Aurelis'&&kind!=='cancel'||map!=='Small'&&kind==='refuse')continue;
    for(let i=-1;i<count;i++){
     const out=await p.evaluate(async({map,kind,i,trace})=>{
      const e=Mappo.edit,request=map==='lake'?auto(road):map==='settlement'?{operation:'container-reshape',targetId:id,minX:8,minY:9,maxX:18,maxY:19}:{operation:'building-label',targetId:id,label:kind==='refuse'?'x'.repeat(5000):'Willow'};
      const before=info();window.samples=[];let r,code;
      const t=performance.now();try{r=e.preview(request)}catch(err){if(kind!=='refuse')throw err;code=err.code||err.message}
      const u=performance.now();await two();const v=performance.now(),pending=info();
      const first={task:'preview-'+kind,work:u-t,ms:v-t,code,pending,frames:trace?samples.slice():undefined};
      if(!r)return {first,before};
      const ids=r.effects.map(t=>t.id);window.samples=[];
      const a=performance.now();
      if(kind==='apply')e.apply(r.reviewId,ids);else e.cancel(r.reviewId);
      const b=performance.now();await two();const finish=performance.now();
      const second={task:kind,ms:finish-a,work:b-a,after:info(),effects:r.effects.map(x=>[x.kind,x.action]),frames:trace?samples.slice():undefined};
      if(kind==='apply'){e.undo();await two()}
      return {first,second,before};
     },{map,kind,i,trace:mode==='trace'});
     const {first,second,before}=out;log({i,...first});
     assert.deepEqual(first.pending.history,before.history);
     if(kind==='refuse'){assert(first.code&&!first.pending.apply);continue}
     assert(first.pending.apply);log({i,...second});
     assert(!second.after.apply);assert.equal(second.after.revision,before.revision+Number(kind==='apply'));
     if(kind==='apply')assert.equal(second.after.history.undo,before.history.undo+1);
     else assert.deepEqual(second.after.history,before.history);
     if(map==='lake')assert(second.effects.some(([k])=>k==='bridgeSpan'));
    }
   }
  }
  if(map==='vertex'||slider){
   const vertex=map==='vertex';
   const box=slider&&await slider.boundingBox();
   const point=a=>vertex?[x+a*50,y+8*a]:[box.x+box.width*(map==='bridge'?.4+a*.4:.2+a*.6),box.y+box.height/2];
   const move=a=>p.mouse.move(...point(a));
   let before=await state();
   const gesture=async(i,long)=>{
    if(vertex)await p.mouse.move(x,y);else await move(i%2?1:0);
    await settle();await p.mouse.down();
    await p.evaluate(()=>{window.samples=[];window.drag={t:[],input:[],active:true};
     const on=e=>{if(drag.active)drag.input.push([performance.now(),e.isTrusted])};
     window.addEventListener('pointermove',on,{capture:true});
     requestAnimationFrame(function tick(t){if(drag.active){drag.t.push(t);requestAnimationFrame(tick)}else window.removeEventListener('pointermove',on,true)});
    });
    const steps=long?(count>=10?76:5):3;
    for(let k=1;k<=steps;k++)await move(!vertex&&i%2?1-k/steps:k/steps);
    if(long&&count>=10){
     for(let j=0;j<80&&await p.evaluate(()=>drag.t.length<62);j++)await move(j%2?.98:.96);
     await move(1);
    }
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>{drag.active=false;done()})));
    const data=await p.evaluate(()=>drag);
    assert(data.input.every(i=>i[1]));assert(data.input.length>0);
    if(long){
     log({task:'drag',i,...data,frames:await frames(),feedback:await ui('live-feedback').textContent()});
     if(count>=10)assert(data.t.length>=61,'short drag '+data.t.length);
    }
    const last=slider&&+(await slider.inputValue());
    await start('pointerup');await p.mouse.up();
    const a=await end('release',i);
    if(vertex){
     assert(a.apply);assert.deepEqual(a.history,before.history);
     await start('keydown');await p.keyboard.press('Escape');const b=await end('escape',i);
     assert(!b.apply);assert.deepEqual(b.history,before.history);
    }else{
     assert.equal(a.revision,before.revision+1);assert.equal(a.history.undo,before.history.undo+1);
     assert.equal(+(await slider.inputValue()),last);
    }
   };
   await gesture(0,true);
   for(let i=1;i<count;i++){before=await state();await gesture(i,false)}
  }
  log({task:'end',pass:true});
 }
 }finally{await close()}
})();
