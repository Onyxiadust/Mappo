'use strict';
const pw=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{opened}=require('../rco01/common.cjs');
const fixtures={Fernford:require('../rrs/fixtures/Fernford-RDA-20.mappo.json')};
async function launch(file,side,engine,map,probe=null,dpr=1){
 const pin=(side==='A'?require('../rviv03/reference.json'):require('./reference.json')).sha256;
 assert.equal(opened(file).sha256,pin);
 const br=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
 const small=map==='Small',doc=small?null:structuredClone(fixtures[map]);
 const b=doc?.project.world.entities.find(e=>e.kind==='building'&&!e.payload.label);
 if(b){
  const a=b.geometry.transform,points=b.geometry.polygons[0].outer;
  const dx=points.reduce((s,p)=>s+p.x,0)/points.length,dy=points.reduce((s,p)=>s+p.y,0)/points.length;
  doc.workspace={schemaVersion:2,view:{camera:{x:a.x+Math.cos(a.rotation)*dx-Math.sin(a.rotation)*dy,y:a.y+Math.cos(a.rotation)*dy+Math.sin(a.rotation)*dx,zoom:14},fitOnLoad:false}};
 }
 const p=await br.newPage({offline:true,viewport:{width:1440,height:900},deviceScaleFactor:dpr});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 p.setDefaultTimeout(45000);
 if(probe)await p.addInitScript(probe);
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
 if(small)await p.evaluate(()=>{Mappo.world.generate({preset:'small',seed:42,name:'Audit',replace:true})});
 else await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(doc));
 await p.waitForFunction(()=>{const d=document.querySelector('#nw-map').dataset;return d.rwReady==='true'&&d.rwMotion==='false'&&d.rwOverview==='true'&&d.rwPrimed==='true'});
 const ui=id=>p.locator('#nw-'+id);
 // Fernford's first legacy appearance normalization also reports a
 // decorations change. Approve it explicitly on the same OTHER building
 // for both builds before scoring isolated single-scope transactions.
 if(!small){
  const scopes=await p.evaluate(()=>{
   const doc=JSON.parse(Mappo.world.exportArchive()),e=Mappo.edit;
   const row=doc.canvas.objects.find(r=>r.settings.roof);
   row.settings.roof.color='#546b7aff';
   const r=e.previewCanvasAppearance({expectedRevision:+document.querySelector('#nw-revision').textContent,text:JSON.stringify(doc.canvas)});
   e.apply(r.reviewId,[]);return r.appearance.changedScopes;
  });
  assert(scopes.includes('decorations'));
 }
 const box=await ui('map').boundingBox();
 if(small)await p.mouse.click(315,285);else await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
 const slider=ui('building-height-range');await slider.waitFor();
 const id=await ui('selected-id').textContent();
 assert.equal(id,small?await p.evaluate(()=>Mappo.world.getEntities('building')[0].id):b.id);
 const button=name=>p.getByRole('button',{name,exact:true});
 const state=()=>p.evaluate(id=>{
  const archive=JSON.parse(Mappo.world.exportArchive());
  const roof=archive.canvas?.objects?.find(r=>r.targetId===id)?.settings.roof;
  return {roof,history:Mappo.edit.history(),physical:Mappo.world.getEntity(id).payload.height,selected:document.querySelector('#nw-selected-id').textContent,focus:document.activeElement.id,slider:+document.querySelector('#nw-building-height-range')?.value,revision:+document.querySelector('#nw-revision').textContent};
 },id);
 const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const close=async()=>{const fault=await p.evaluate(()=>Mappo.edit.lastFault());await br.close();assert(!fault,JSON.stringify(fault));assert.deepEqual(errors,[])};
 await settle();
 return {p,id,ui,slider,button,state,settle,close,pin,version:br.version()};
 }catch(e){await br.close();throw e}
}
module.exports={launch};
