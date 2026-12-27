// Start with fully primed worlds and repeat clicks after two frames and state checks. No profiling, snapshots or screen reads
// inside the scored interval. Each side has its own browser process.
'use strict';
const pw=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{opened}=require('../rco01/common.cjs');
const [ref,app,engine,first,map]=process.argv.slice(2);
const small=map==='Small';
const doc=map==='Fernford'?require('../rrs/fixtures/Fernford-RDA-20.mappo.json'):require('../rrs/fixtures/Westmarch-RV5-06.mappo.json');
const b=doc.project.world.entities.find(e=>e.kind==='building'&&!e.payload.label);
const a=b.geometry.transform,points=b.geometry.polygons[0].outer;
const dx=points.reduce((s,p)=>s+p.x,0)/points.length,dy=points.reduce((s,p)=>s+p.y,0)/points.length;
doc.workspace={schemaVersion:2,view:{camera:{x:a.x+Math.cos(a.rotation)*dx-Math.sin(a.rotation)*dy,y:a.y+Math.cos(a.rotation)*dy+Math.sin(a.rotation)*dx,zoom:14},fitOnLoad:false}};
const inputs={A:[ref,require('../rviv01/reference.json').sha256],B:[app,require('./reference.json').sha256]};
const log=v=>console.log(JSON.stringify({engine,first,map,...v})),instances=[],errors=[];
async function start(side){
 const [file,pin]=inputs[side];assert.equal(opened(file).sha256,pin);
 const br=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 instances.push(br);
 const p=await br.newPage({offline:true,viewport:small?{width:1440,height:900}:{width:1280,height:800}});
 p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 p.setDefaultTimeout(125000);
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
 if(small)await p.evaluate(()=>{Mappo.world.generate({preset:'small',seed:42,name:'Audit',replace:true})});
 else await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(doc));
 const idle=()=>p.waitForFunction(()=>{const d=document.querySelector('#nw-map').dataset;return d.rwReady==='true'&&d.rwMotion==='false'&&d.rwOverview==='true'&&d.rwPrimed==='true'});
 await idle();
 const box=await p.locator('#nw-map').boundingBox();
 if(small)await p.mouse.click(315,285);
 else await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
 const field=p.getByPlaceholder('Add a map label');
 await field.waitFor();
 const id=await p.locator('#nw-selected-id').textContent();
 assert.equal(id,small?await p.evaluate(()=>Mappo.world.getEntities('building')[0].id):b.id);
 const slider=p.locator('#nw-building-height-range');
 const value=()=>small?slider.inputValue():p.evaluate(id=>Mappo.world.getEntity(id).payload.label??'',id);
 const prior=await value();
 if(small){await slider.focus();await p.keyboard.press('ArrowRight')}
 else {await field.fill('Birch 1');await p.keyboard.press('Tab')}
 await idle();
 const after=await value();assert.notEqual(prior,after);
 const history=()=>p.evaluate(()=>Mappo.edit.history());
 assert.equal((await history()).undo,1);
 log({side,pin,id,version:br.version(),prior,after});
 return async i=>{
  await p.bringToFront();
  for(const task of ['undo','redo']){

   await p.evaluate(()=>{
    window.end=new Promise(resolve=>window.addEventListener('click',e=>{
     const t=performance.now();let work;
     window.addEventListener('click',()=>work=performance.now()-t,{once:true});
     requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({trusted:e.isTrusted,ms:performance.now()-t,work})));
    },{capture:true,once:true}));
   });
   await p.locator('#nw-'+task).click();
   const r=await p.evaluate(()=>window.end);
   assert(r.trusted);assert(Number.isFinite(r.work));
   const h=await history(),undo=task==='undo';
   assert.deepEqual([h.undo,h.redo],undo?[0,1]:[1,0]);
   assert.equal(await value(),undo?prior:after);
   log({i,side,task,...r});
  }
 };
}
(async()=>{
 const order=first==='A'?['A','B']:['B','A'],edit={};
 try{
  await Promise.all(order.map(async side=>{edit[side]=await start(side)}));
  for(let i=0;i<=10;i++)for(const side of i%2?order:order.slice().reverse())await edit[side](i);
  assert.deepEqual(errors,[]);log({pass:true});
 }finally{for(const br of instances)await br.close()}
})();
