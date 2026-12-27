'use strict';
const {pin,launch,page,assert,fixtures}=require('./common.cjs');
const [a,b,engine]=process.argv.slice(2);
(async()=>{
 const br=await launch(engine),viewport={width:1366,height:768};
 try{
  for(const side of ['A','B']){
   const file=side==='A'?a:b,hash=pin(file,side),p=await page(br,file,viewport);
   const point=await p.evaluate(()=>{
    const map=el('map'),r=map.getBoundingClientRect(),z=Math.min((r.width-64)/218,(r.height-64)/222);
    const all=Mappo.world.getSnapshot().project.world.entities.filter(e=>e.kind==='building');
    // This fixture's unrotated 9 m square starts at the local origin.
    // The transform is a corner, so hit the interior of the roof.
    const b=all.find(e=>e.id==='e:f6b0abcd7d2d323c3ab79bdba9dda909:607');
    const pos=b.geometry.transform,ring=b.geometry.polygons[0].outer;
    if(pos.rotation!==0||ring.length!==4||ring[2].x!==9||ring[2].y!==9)throw Error('Unexpected house');
    const x=r.left+r.width/2+(pos.x+4.5+243)*z,y=r.top+r.height/2+(33-pos.y-4.5)*z;
    window.pendingSelection=null;
    map.addEventListener('pointerdown',e=>window.pendingSelection=e.isTrusted&&map.dataset.rwReady==='false',{once:true,capture:true});
    return {x,y,id:b.id,zoom:el('zoom').textContent};
   });
   await p.mouse.click(point.x,point.y);
   const picked=await p.evaluate(async()=>{await frames();return {id:el('selected-id').textContent.trim(),visible:!!el('editor-card').getClientRects().length,during:pendingSelection,buttons:el('view-back').disabled}});
   console.log(JSON.stringify({engine,side,hash,viewport,point,picked}));
   assert(picked.during&&picked.visible);assert.equal(picked.id,point.id);
   await p.mouse.move(4,4);
   await p.keyboard.press('Escape');
   await p.locator('#nw-map').focus();
   await p.keyboard.press('[');
   await p.waitForFunction(z=>sharp()&&el('zoom').textContent!==z,point.zoom,{timeout:20000});
   const fit=await p.locator('#nw-zoom').textContent();
   await p.keyboard.press(']');
   await p.waitForFunction(z=>sharp()&&el('zoom').textContent===z,point.zoom,{timeout:20000});
   const view=await p.locator('#nw-map').boundingBox();
   await p.mouse.move(view.x+view.width/2,view.y+view.height/2);
   await p.evaluate(()=>{
    window.deltas=[];
    window.addEventListener('wheel',e=>{if(e.isTrusted)window.deltas.push(e.deltaY)},true);
   });
   for(const dy of [-60,60,-60,60,-60]){
    await p.mouse.wheel(0,dy);
    await p.evaluate(()=>frames());
   }
   await p.waitForFunction(()=>el('map').dataset.rwMotion==='true',{timeout:5000});
   const interrupted=await p.evaluate(text=>{
    const before=el('map').dataset.rwMotion;
    Mappo.world.importArchive({text,replace:true});
    return {before,deltas};
   },fixtures('Small').toString());
   assert.equal(interrupted.before,'true');
   assert.deepEqual(interrupted.deltas,[-60,60,-60,60,-60]);
   await p.mouse.move(4,4);
   await p.waitForFunction(()=>sharp()&&el('map').dataset.rwReady==='true'&&+el('revision').textContent===2);
   const final=await p.evaluate(async()=>{
    await frames();const c=el('map'),doc=Mappo.world.getSnapshot();
    const pixels=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',c.getContext('2d').getImageData(0,0,c.width,c.height).data)),x=>x.toString(16).padStart(2,'0')).join('');
    return {id:doc.project.world.id,pixels,source:c.dataset.rwSource,history:Mappo.edit.history(),rev:+el('revision').textContent};
   });
   assert.equal(final.id,JSON.parse(fixtures('Small')).project.world.id);assert.equal(final.history.bytes,0);
   assert.equal(final.source,'worker');assert.equal(final.rev,2);
   console.log(JSON.stringify({engine,side,hash,viewport,fit,interrupted,final}));
   await p.close();p.check();
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
