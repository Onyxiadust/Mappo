'use strict';
const assert=require('node:assert/strict'),{launch}=require('./setup.cjs');
const [file,side,browser]=process.argv.slice(2);
(async()=>{
 const {p,ui,ready,settle,center,close,pin}=await launch(file,side,browser);
 try{
  const {doc,id}=structuredClone(require('./cases.json').vertex);
  doc.workspace.view.camera={x:50,y:30,zoom:9};
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(doc));
  await ready();const [x,y]=await center();
  await p.mouse.click(x,y-198);await settle();
  assert.equal((await ui('selected-id').textContent()),id);
  await p.keyboard.press('v');await settle();
  await p.evaluate(()=>{
   for(const [key,v] of [['geometry-snap','all'],['snap-radius','2'],['snap-pixel-cap','16']]){
    const field=document.querySelector('#nw-'+key);field.value=v;field.dispatchEvent(new Event('change',{bubbles:true}));
   }
  });
  const before=await p.evaluate(()=>info());
  await p.mouse.move(x,y-198);await p.mouse.down();await p.mouse.move(x-17,y+268,{steps:6});await settle();
  const on=await ui('live-feedback').textContent();
  await p.mouse.move(x+58,y-178,{steps:5});await settle();const off=await ui('live-feedback').textContent();
  await p.mouse.up();await settle();const pending=await p.evaluate(()=>info());
  await p.keyboard.press('Escape');await settle();
  const after=await p.evaluate(()=>info());
  console.log(JSON.stringify({pin,side,browser,on,off,before,pending,after}));
  assert.match(on,/geometry snap:/);assert.doesNotMatch(off,/geometry snap:/);
  assert(pending.apply&&!after.apply);assert.deepEqual(before.history,after.history);assert.equal(after.revision,before.revision);
 }finally{await close()}
 console.log('PASS',browser,side,'snapping');
})();
