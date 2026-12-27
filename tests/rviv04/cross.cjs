// Identical rotated target, decorated neighbourhood and pose on both builds.
// Hold each draft through a frame and compare before and after release.
'use strict';
const assert=require('node:assert/strict'),{launch}=require('./browser.cjs');
const [ref,app,engine]=process.argv.slice(2);
async function exercise(file,side,snapshot=false){
 const {p,slider,ui,id,button,settle,state,pin,close}=await launch(file,side,engine,'Fernford');
 const readings=[];
 async function read(action){
  await settle();
  const image=await ui('map').evaluate(async c=>{
   const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d))).map(v=>v.toString(16).padStart(2,'0')).join('');
  });
  const s=await state();assert.equal(s.selected,id);
  assert.equal(await p.evaluate(()=>!!Mappo.edit.lastFault()),false,action);
  const r={action,image,roof:s.roof,history:s.history,physical:s.physical,id};
  console.log(JSON.stringify({engine,side,pin,snapshot,...r}));readings.push(r);return r;
 }
 try{
  // Chromium can round antialiasing differently when a canvas is copied
  // between passes. In a third session, ask the pinned reference to take
  // a disposable snapshot before shadows. Never use it to draw anything.
  const boundary=async enabled=>{
   if(!snapshot)return;
   await p.evaluate(enabled=>{
    const c=document.querySelector('#nw-map'),g=c.getContext('2d');
    if(!enabled){delete g.save;return}
    const save=g.save;
    g.save=function(){
     if(new Error().stack.split('\n')[2]?.includes(':25484:')){
      window.snapshots=(window.snapshots||0)+1;
      const copy=document.createElement('canvas');
      copy.width=c.width;copy.height=c.height;copy.getContext('2d').drawImage(c,0,0);
     }
     return save.call(this);
    };
   },enabled);
  };
  const start=await read('original');
  await boundary(true);
  await button('Hipped').hover();const hover=await read('hover');assert.deepEqual(start.history,hover.history);
  await boundary(false);await button('Hipped').click();await p.mouse.move(4,4);await read('hipped');
  await button('Flat').click();await p.mouse.move(4,4);await read('flat');
  await slider.press('ArrowRight');const key=await read('key');
  const b=await slider.boundingBox(),move=x=>p.mouse.move(b.x+x*b.width,b.y+b.height/2);
  await boundary(true);await move(.2);await p.mouse.down();const low=await read('low');
  await move(.85);const high=await read('high');assert.notEqual(low.image,high.image);
  await move(.2);const back=await read('reverse');assert.equal(back.image,low.image);
  assert.deepEqual(back.history,key.history);
  await boundary(false);
  if(snapshot)assert((await p.evaluate(()=>window.snapshots))>=4);
  await p.mouse.up();const accepted=await read('release');assert.equal(accepted.history.undo,key.history.undo+1);
  await ui('undo').click();assert.equal((await read('undo')).image,key.image);
  await ui('redo').click();assert.equal((await read('redo')).image,accepted.image);
  // Reload the unnormalized fixture to exercise its original combined
  // change. This first card request must not bypass explicit consent.
  const doc=structuredClone(require('../rrs/fixtures/Fernford-RDA-20.mappo.json'));
  const t=doc.project.world.entities.find(e=>e.id===id).geometry;
  const a=t.transform,v=t.polygons[0].outer,dx=v.reduce((s,p)=>s+p.x,0)/v.length,dy=v.reduce((s,p)=>s+p.y,0)/v.length;
  doc.workspace={schemaVersion:2,view:{camera:{x:a.x+Math.cos(a.rotation)*dx-Math.sin(a.rotation)*dy,y:a.y+Math.cos(a.rotation)*dy+Math.sin(a.rotation)*dx,zoom:14},fitOnLoad:false}};
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(doc));
  await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true');
  const box=await ui('map').boundingBox();await p.mouse.click(box.x+box.width/2,box.y+box.height/2);await slider.waitFor();
  const original=await read('reopened');
  await button('Hipped').click();await p.mouse.move(4,4);await settle();
  assert(await ui('apply').isEnabled());
  assert.deepEqual(await p.evaluate(()=>Mappo.edit.history()),original.history);
  assert.match(await ui('preview-label').textContent(),/REVIEW/);
  await ui('cancel').evaluate(el=>el.click());
  const restored=await read('canceled');assert.equal(restored.image,original.image);
  return readings;
 }finally{await close()}
}
(async()=>{
 const a=await exercise(ref,'A'),b=await exercise(app,'B');
 if(engine==='chromium'){
  const split=await exercise(ref,'A',true);
  // Match every live and final pixel with equivalent raster boundaries.
  assert.deepEqual(b,split);
  for(const [i,r] of a.entries()){
   if(['hover','low','high','reverse'].includes(r.action)){
    assert.deepEqual({...b[i],image:r.image},r);
    console.log('Live preview',r.action,'identical to uninstrumented A',b[i].image===r.image);
   }else assert.deepEqual(b[i],r);
  }
 }else assert.deepEqual(b,a);
 console.log('PASS',engine,'matched Fernford');
})();
