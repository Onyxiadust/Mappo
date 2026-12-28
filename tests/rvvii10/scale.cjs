'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,out]=process.argv.slice(2);
const prior=file.includes('RVVI-09'),hash=sha(fs.readFileSync(file));
assert.equal(hash,require(prior?'../rvvi09/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 const samples=[];
 try{
 for(const [width,height,num,dpr] of [[1024,768,16,1],[2560,1080,512,1.25]]){
  const p=await b.newPage({offline:true,viewport:{width,height},deviceScaleFactor:dpr});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const id=await p.evaluate(num=>{
   const d=JSON.parse(Mappo.world.exportArchive()),w=d.project.world;
   const template=w.entities.find(e=>e.kind==='building'&&e.payload.functionalClass==='decorative');
   for(const field of ['scatter','palette','canvas','requiredDomains'])delete d[field];
   d.formatVersion=1;w.relations=[];w.policies={profile:'adaptive-clearance',rules:[],locks:[]};
   const n=w.allocation.namespaces[0];n.highWater=num;
   w.entities=Array.from({length:num},(_,i)=>{
    const e=structuredClone(template);e.id='e:'+n.namespace+':'+(i+1);
    delete e.payload.label;
    const col=i%32,row=Math.floor(i/32);
    e.geometry.transform={rotation:0,x:12*(col<16?col:col-32),y:12*(row<8?row:row-16),z:0};
    return e;
   });
   d.workspace.view.camera={x:0,y:0,zoom:7};
   Mappo.world.importArchive({text:JSON.stringify(d),replace:true});
   document.querySelector('#nw-nudge-step').value='0.01';
   return w.entities[0].id;
  },num);
  const box=await p.locator('#nw-map').boundingBox();
  await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
  assert.equal(await p.inputValue('#nw-entity'),id);
  const result=await p.evaluate(async()=>{
   const el=id=>document.querySelector('#nw-'+id),raf=()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now())));
   const snap=()=>JSON.parse(Mappo.world.exportArchive()).project.world.entities;
   const rows=[],before=JSON.stringify(snap());
   let start=await raf();
   for(let i=0;i<60;i++){
    el('map').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
    const t=await raf();rows.push(t-start);start=t;
   }
   while(el('apply').disabled&&performance.now()-start<3500)await raf();
   if(el('apply').disabled||before!==JSON.stringify(snap()))throw Error('review');
   const ready=performance.now()-start;
   el('apply').click();
   const moved=snap()[0].geometry.transform.x;
   Mappo.edit.undo();
   return {rows,moved,ready,undo:before===JSON.stringify(snap()),count:snap().length};
  });
  const sorted=result.rows.slice().sort((a,b)=>a-b);
  const stats={num,width,height,dpr,median:(sorted[29]+sorted[30])/2,p95:sorted[56],slow:sorted.filter(n=>n>=50).length};
  console.log(engine,stats,result.ready,result.moved,result.undo);
  assert.equal(result.count,num);assert.equal(result.moved,.6);assert(result.undo);assert.deepEqual(errors,[]);
  samples.push({stats,...result});
  await p.close();
 }
 fs.writeFileSync(out,JSON.stringify({engine,version:b.version(),hash,samples},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
