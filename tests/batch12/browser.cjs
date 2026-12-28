// node --expose-internals tests/batch12/browser.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {opened}=require('../rco01/common.cjs');
const [file,pin,engine]=process.argv.slice(2);
assert.equal(opened(file).sha256,pin);
assert(['firefox','chromium'].includes(engine));
async function run(){
 const browser=await require('playwright')[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  console.log(engine,browser.version(),pin);
  const p=await browser.newPage({offline:true}),errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',m=>{if(m.text().startsWith('OBS '))console.log(m.text().slice(4))});
  await p.goto(pathToFileURL(file).href+'?layout=full-controls');
  await p.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  await p.setViewportSize({width:1280,height:800});
  await p.evaluate(()=>{
   const {world:w,edit:e}=Mappo;
   const reset=()=>w.generate({name:'Artwork',preset:'small',seed:42,replace:true});
   const review=q=>e.preview({targetId:w.getEntities('building')[0].id,...q});
   const submit=r=>e.apply(r.reviewId,r.effects.map(x=>x.id));
   const move=()=>review({operation:'translate-direct',dx:0,dy:.1});
   const check=(ok,why)=>{if(!ok)throw Error(why)};
   const state=()=>{
    const doc=JSON.parse(w.exportArchive());delete doc.savedAt;
    return JSON.stringify([doc,e.history(),w.getSnapshot().revision]);
   };
   function refused(fn,code,re){
    const before=state();
    try{fn()}catch(err){
     check(err.diagnostic?.code===code&&re.test(err.message),err.message);
     check(state()===before,'refusal modified document or history');
     return;
    }
    throw Error('expected refusal '+code);
   }
   for(const dir of ['undo','redo']){
    reset();const r=move();
    refused(()=>e[dir](),'INVALID_INPUT',/history/i);
    check(!document.querySelector('#nw-apply').disabled,'Apply disabled after '+dir);
    submit(r);check(e.history().undo===1,'review lost');
   }
   const old=move();e.undo();
   refused(()=>submit(old),'STALE_REVIEW',/review/i);
   const pending=move();e.redo();
   refused(()=>submit(pending),'STALE_REVIEW',/review/i);
   console.log('OBS HIS-07 empty stacks retain Apply, real replay expires it');
   const placement={x:0,y:0,ux:1,uy:0,vx:0,vy:1,opacity:1,clip:true};
   const attach={operation:'building-image-attach',imagery:{format:'rgba8',width:1,height:1,rgba:['/wAA/w==']},placement};
   for(const same of [{operation:'building-image-align',placement},attach]){
    reset();submit(review(attach));submit(review({operation:'building-label',label:'The Well'}));e.undo();
    check(e.history().redo===1,'missing Redo');
    refused(()=>review(same),'INVALID_INPUT',/unchanged/i);
    e.redo();check(w.getEntities('building')[0].payload.label==='The Well','Redo lost label');
    submit(review({...attach,imagery:{...attach.imagery,rgba:['AP8A/w==']}}));
    e.undo();check(w.getEntities('building')[0].payload.imagery.rgba[0]==='/wAA/w==','undo lost artwork');
   }
   console.log('OBS HIS-05 unchanged alignment and pixels preserve revision, archive, history and Redo');
   reset();
   refused(()=>review({operation:'translate-direct',dx:1e-18,dy:0}),'GEOMETRIC_CONFLICT',/./);
   submit(move());e.undo();
   console.log('OBS HIS-09 precision refusal followed by genuine movement');
  });
  await p.setViewportSize({width:1440,height:900});
  const {readFileSync}=require('node:fs');
  const {prefix,suffix}=require('../rco06/rv4-select.cjs').select(opened(file)).cuts;
  const {nwCreateEditorHost,nwImagePlacement}=new Function(prefix+'return {nwCreateEditorHost,nwImagePlacement};'+suffix)();
 const h=nwCreateEditorHost(),project=h.generate({name:'Artwork',preset:'small',seed:42}).document.project;
 const b=project.world.entities.find(e=>e.kind==='building');
 const imagery={format:'rgba8',width:1,height:1,rgba:['AP8A/w==']},placement=nwImagePlacement({...b,payload:{...b.payload,imagery}});
 const submit=r=>h.applyMove(r,r.effects.map(x=>x.id));
 submit(h.previewLand({operation:'building-image-attach',targetId:b.id,imagery,placement}));
 submit(h.previewVertex({operation:'vertex-move',vertices:[{targetId:b.id,polygonIndex:0,ringIndex:0,vertexIndex:2}],dx:.2,dy:0}));
  h.undo();h.redo();
 const text=new TextDecoder().decode(h.save());
  const c=await p.evaluate(text=>{
   Mappo.world.importArchive({text,replace:true});
   const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#ff0000';ctx.fillRect(0,0,1,1);return canvas.toDataURL().split(',')[1];
  },text);
  const d=p.waitForEvent('download');await p.locator('#nw-save').click();
  const doc=JSON.parse(readFileSync(await(await d).path(),'utf8'));
  const {camera}=doc.workspace.view;
  const {x,y,width,height}=await p.locator('#nw-map').boundingBox();
  const t=b.geometry.transform;
  await p.mouse.click(x+width/2+(t.x+3-camera.x)*camera.zoom,y+height/2-(t.y+4-camera.y)*camera.zoom);
  const current=()=>p.evaluate(id=>Mappo.world.getEntity(id),b.id);
  const before=await current();
  assert(before.payload.imagePlacement.warp);
  assert.deepEqual(before.payload.imagery,imagery);
  await p.evaluate(id=>{
   const {world:w,edit:e}=Mappo,{imagery,imagePlacement:placement}=w.getEntity(id).payload;
   try{e.preview({operation:'building-image-attach',targetId:id,imagery,placement})}
   catch(err){if(err.diagnostic?.code==='INVALID_INPUT')return;throw err}
   throw Error('unsupported frame accepted');
  },b.id);
  assert.deepEqual(await current(),before);
  if(!await p.locator('#nw-stamps-toggle').isVisible())await p.locator('#nw-inspector-toggle').click();
  await p.locator('#nw-stamps-toggle').click();
  await p.locator('#nw-image-file').setInputFiles({name:'red.png',mimeType:'image/png',buffer:Buffer.from(c,'base64')});
  await p.waitForFunction(()=>!document.querySelector('#nw-image-attach').disabled);
  await p.locator('#nw-image-attach').click();
  await p.waitForFunction(()=>!document.querySelector('#nw-apply').disabled,null,{timeout:5000});
  assert.deepEqual(await current(),before);
  await p.locator('#nw-apply').click({timeout:5000});
  const after=await current();
  assert.deepEqual(after.payload.imagery.rgba,['/wAA/w==']);
  assert.deepEqual(after.payload.imagePlacement,before.payload.imagePlacement);
  assert.deepEqual(after.geometry,before.geometry);
  await p.evaluate(()=>Mappo.edit.undo());
  assert.deepEqual(await current(),before);
  await p.evaluate(()=>Mappo.edit.redo());
  assert.deepEqual(await current(),after);
  await p.evaluate(()=>Mappo.world.importArchive({text:Mappo.world.exportArchive(),replace:true}));
  assert.deepEqual(await current(),after);
  console.log('HIS-06 corner edit, reopen, invalid request, Tools replacement, Undo, Redo and reopen');
  assert.deepEqual(errors,[]);assert.equal(opened(file).sha256,pin);
  console.log('PASS Batch 12',engine);
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
