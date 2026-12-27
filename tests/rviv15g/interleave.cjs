// Run only idle, matched worlds. No profiling, snapshots or screen reads
// inside the scored interval. Each side has its own browser process.
'use strict';
const pw=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{opened}=require('../rco01/common.cjs');
const [ref,app,engine,first,map='West']=process.argv.slice(2);
const doc=require('../rrs/fixtures/'+({West:'Westmarch-RV5-06',Fernford:'Fernford-RDA-20'})[map]+'.mappo.json');
const b=doc.project.world.entities.find(e=>e.kind==='building'&&!e.payload.label);
const a=b.geometry.transform,points=b.geometry.polygons[0].outer;
const dx=points.reduce((s,p)=>s+p.x,0)/points.length,dy=points.reduce((s,p)=>s+p.y,0)/points.length;
doc.workspace={schemaVersion:2,view:{camera:{x:a.x+Math.cos(a.rotation)*dx-Math.sin(a.rotation)*dy,y:a.y+Math.cos(a.rotation)*dy+Math.sin(a.rotation)*dx,zoom:14},fitOnLoad:false}};
const inputs={A:[ref,require('../rviv15f/reference.json').sha256],B:[app,require('./reference.json').sha256]};
const log=v=>console.log(JSON.stringify({engine,first,map,...v})),instances=[],errors=[];
async function start(side){
 const [file,pin]=inputs[side];assert.equal(opened(file).sha256,pin);
 const br=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 instances.push(br);
 const p=await br.newPage({offline:true,viewport:{width:1280,height:800}});
 p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 p.setDefaultTimeout(125000);
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
 await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(doc));
 const idle=()=>p.waitForFunction(()=>{const d=document.querySelector('#nw-map').dataset;return d.rwReady==='true'&&d.rwMotion==='false'&&d.rwOverview==='true'&&d.rwPrimed==='true'});
 await idle();
 const box=await p.locator('#nw-map').boundingBox();
 await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
 const field=p.getByPlaceholder('Add a map label');
 await field.waitFor();
 assert.equal(await p.locator('#nw-selected-id').textContent(),b.id);
 log({side,pin,id:b.id,version:br.version()});
 return async i=>{
  await p.bringToFront();
  const text='Birch '+i;await field.fill(text);
  await p.evaluate(()=>{
   window.end=new Promise(resolve=>window.addEventListener('keydown',e=>{
    const t=performance.now();let change;
    window.addEventListener('change',()=>change=performance.now()-t,{once:true});
    requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({trusted:e.isTrusted,ms:performance.now()-t,change})));
   },{capture:true,once:true}));
  });
  await p.keyboard.press('Tab');const r=await p.evaluate(()=>window.end);
  assert(r.trusted);assert(Number.isFinite(r.change));assert.deepEqual(await p.evaluate(id=>[Mappo.world.getEntity(id).payload.label,Mappo.edit.history().undo],b.id),[text,Math.min(i,32)]);
  log({i,side,...r});
 };
}
(async()=>{
 const order=first==='A'?['A','B']:['B','A'],edit={};
 try{
  await Promise.all(order.map(async side=>{edit[side]=await start(side)}));
  for(let i=1;i<=40;i++)for(const side of i%2?order:order.slice().reverse())await edit[side](i);
  assert.deepEqual(errors,[]);log({pass:true});
 }finally{for(const br of instances)await br.close()}
})();
