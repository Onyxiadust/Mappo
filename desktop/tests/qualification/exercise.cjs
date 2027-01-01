'use strict';
// Test host only. Use public editor commands and the shipped main-process file bridge.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
function fixture(){
 const {world,edit}=Mappo;
 const doc=JSON.parse(world.exportArchive());
 doc.project.world.entities=[];doc.project.world.relations=[];
 doc.formatVersion=1;delete doc.requiredDomains;delete doc.palette;delete doc.canvas;
 doc.workspace={schemaVersion:2,view:{fitOnLoad:false,camera:{x:20,y:20,zoom:4}}};
 world.importArchive({text:JSON.stringify(doc),replace:true});
 const apply=q=>{
  const r=edit.preview(q),receipt=edit.apply(r.reviewId,r.effects.map(e=>e.id));
  if(receipt.presentationFault)throw Error('Presentation fault');
  return r.effects[0].id;
 };
 const house=apply({operation:'building-create',minX:2,minY:2,maxX:10,maxY:8,height:8});
 const hill=apply({operation:'terrain-create',name:'Hill',parentId:null,deltaMm:2400,
  polygons:[{outer:[{x:42,y:10},{x:53,y:10},{x:53,y:37},{x:42,y:37}],holes:[]}]});
 function bank(dx){return [{outer:[{x:30,y:-8},{x:40,y:-8},{x:40+dx,y:8},{x:30,y:8}],holes:[]}]}
 const river=apply({operation:'container-create-polygon',containerKind:'waterBody',waterKind:'river',polygons:bank(0),name:'Stream'});
 const state=()=>JSON.stringify(JSON.parse(world.exportArchive()).project.world.entities);
 const step=(i,replay)=>{
  apply({operation:'building-label',targetId:house,label:'House '+i});
  apply({operation:'translate-direct',targetId:house,dx:i%2?-.1:.1,dy:0});
  if(!replay)return;
  apply({operation:'terrain-height',targetId:hill,deltaMm:i%2?2400:2600});
  const before=state();
  apply({operation:'container-reshape-polygon',targetId:river,polygons:bank(i%2?0:1)});
  const after=state();
  if(before===after)throw Error('River unchanged');
  edit.undo();if(state()!==before)throw Error('Undo mismatch');
  edit.redo();if(state()!==after)throw Error('Redo mismatch');
 };
 // Local to the disposable test document. The production renderer has no test API.
 window.runCycle=step;
}
module.exports=async function exercise({app,mode,editor,win,page,debug,folder,run,wait,get,dialog,click,sleep,workers,errors}){
 const started=Date.now(),samples={},counts={},resources=[],id=randomUUID();
 const out=path.join(folder,mode+'.json');
 const info={mode,id,platform:process.platform,electron:process.versions.electron,editor,counts,samples,resources,
   startToDriverMs:Math.round(process.uptime()*1000),complete:false};
 const log=()=>fs.writeFileSync(out,JSON.stringify(info,null,2));
 const mark=(key,n=1)=>{counts[key]=(counts[key]||0)+n};
 const measure=async(key,fn)=>{
  const start=performance.now();await fn();
  (samples[key]??=[]).push(performance.now()-start);
 };
 function resourcesNow(){
  const processes=app.getAppMetrics(),mem={};
  for(const p of processes)mem[p.type]=(mem[p.type]||0)+p.memory.workingSetSize;
  resources.push({elapsedMs:Date.now()-started,workingKiB:mem,processes:processes.length,
   cpu:processes.reduce((s,p)=>s+p.cpu.percentCPUUsage,0),workersSeen:[...workers].sort()});
  assert.deepEqual(errors,[]);log();
 }
 const frame=()=>run('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
 const mouse=(type,x,y,extra={})=>debug.sendCommand('Input.dispatchMouseEvent',{type,x,y,button:'middle',clickCount:1,...extra});
 const file=path.join(folder,'Reopen 東京.mappo.json');
 let dest=file;
 const priorMessage=dialog.showMessageBox;
 dialog.showMessageBox=async(owner,options)=>{
  if(options.title==='Replace existing file?'&&options.message.includes(path.basename(file))&&dest===file)return {response:1};
  return priorMessage(owner,options);
 };
 dialog.showSaveDialog=async()=>({filePath:dest});
 dialog.showOpenDialog=async()=>({filePaths:[file]});
 const check=async()=>assert.deepEqual(await get(),JSON.parse(fs.readFileSync(file)).project);
 async function confirmed(id,text){
  const done=await run('('+function(id,text){
   const node=document.querySelector('#nw-status');
   return new Promise(resolve=>{
    const timer=setTimeout(()=>finish(false),20000);
    function finish(ok){clearTimeout(timer);observer.disconnect();resolve(ok)}
    const observer=new MutationObserver(()=>{if(node.textContent.includes(text))finish(true)});
    observer.observe(node,{childList:true,subtree:true,characterData:true});
    document.querySelector('#nw-'+id).click();
   });
  }.toString()+')('+JSON.stringify(id)+','+JSON.stringify(text)+')');
  assert(done,'Missing completion for '+id);
 }
 async function save(){
  dest=file;
  await measure('save',async()=>{
   await confirmed('save','Saved revision');
  });
  await check();
 }
 async function open(){
  await measure('open',async()=>{await click('file');await confirmed('file-open','Native archive opened')});
  await check();
 }
 async function png(i){
  dest=path.join(folder,'photo-'+i+'.png');
  await measure('png',async()=>{
   await click('file');await click('file-png-open');await wait('!document.querySelector("#nw-png-save").disabled');
   await click('png-save');
   for(let k=0;k<400&&!fs.existsSync(dest);k++)await sleep(80);
   assert.equal(fs.readFileSync(dest).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
   await click('png-close');
  });mark('png');
 }
 async function camera(n){
  for(let j=0;j<n;j++){
   const x=630,y=397,sign=j%2?-1:1;
   await mouse('mouseWheel',x,y,{button:'none',deltaX:0,deltaY:sign*80});
   await mouse('mousePressed',x,y);
   await mouse('mouseMoved',x+sign*30,y+sign*5,{buttons:4});
   await mouse('mouseReleased',x+sign*30,y+sign*5);mark('camera',2);
   await frame();
  }
 }
 async function label(i){
  const code='(()=>{const r=Mappo.edit.preview({operation:"building-label",targetId:window.benchId,label:"Trial '+i+'"});return !Mappo.edit.apply(r.reviewId,[window.benchId]).presentationFault})()';
  await measure('labelThroughFrame',async()=>{assert(await run(code));await frame()});
  assert((await get()).world.entities.some(e=>e.id&&e.payload?.label==='Trial '+i));
 }
 async function body(){
  resourcesNow();
  info.viewport=await run('[innerWidth,innerHeight,devicePixelRatio]');
  if(mode==='upgradeOpen'){await open();mark('reopened');return}
  if(mode==='idle'){
   const before=await get();
   while(Date.now()-started<8*3600000){
    await sleep(60000);resourcesNow();
    assert(await run('document.querySelector("#nw-map").width>0'));
   }
   assert.deepEqual(await get(),before);return;
  }
  if(mode==='warm'){
   const center=await run(`(()=>{
    const doc=JSON.parse(Mappo.world.exportArchive());
    const house=doc.project.world.entities.find(e=>e.kind==='building'&&e.geometry.polygons.length===1&&
     e.geometry.polygons[0].outer.length===4&&!e.geometry.polygons[0].holes.length);
    const t=house.geometry.transform,a=t.rotation,ring=house.geometry.polygons[0].outer;
    const q=ring.reduce((p,v)=>({x:p.x+v.x/ring.length,y:p.y+v.y/ring.length}),{x:0,y:0});
    doc.workspace={schemaVersion:2,view:{fitOnLoad:false,camera:{x:t.x+q.x*Math.cos(a)-q.y*Math.sin(a),y:t.y+q.y*Math.cos(a)+q.x*Math.sin(a),zoom:12}}};
    Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});window.benchId=house.id;
    const r=document.querySelector('#nw-map').getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)];
   })()`);
   await wait('document.querySelector("#nw-map").dataset.rwMotion==="false"');
   await sleep(900);
   for(let i=-1;i<40;i++){
    await measure('selectionThroughFrame',async()=>{
     await mouse('mousePressed',...center,{button:'left'});
     await mouse('mouseReleased',...center,{button:'left'});
     await frame();
    });
    assert(await run('document.querySelector("#nw-entity").value===benchId&&document.querySelector("#nw-property-use").getBoundingClientRect().width>0'));
    await label(i);
    for(const type of ['keyDown','keyUp'])await debug.sendCommand('Input.dispatchKeyEvent',{type,key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await frame();
    assert(await run('!document.querySelector("#nw-property-use")?.getBoundingClientRect().width'));
    if(i===-1)for(const key of Object.keys(samples))samples[key]=[];
   }
   return;
  }
  if(mode==='bench'||mode==='upgradeSave'){
   await run('window.benchId=JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.kind==="building").id');
   await label(-1);await save();await open();Object.keys(samples).forEach(k=>delete samples[k]);
   if(mode==='upgradeSave'){await label(0);await save();return}
   for(let i=0;i<40;i++){await label(i);await save();await open()}
   for(const gesture of ['pan','zoom']){
    const before=await get();
    await run('(()=>{window.gaps=[];window.moving=true;let last;requestAnimationFrame(function tick(t){if(last&&t>last)gaps.push(t-last);last=t;if(moving)requestAnimationFrame(tick)})})()');
    if(gesture==='pan')await mouse('mousePressed',600,400);
    for(let i=0;i<100;i++){
     if(gesture==='pan')await mouse('mouseMoved',600+Math.round(100*Math.sin(i/9)),400,{buttons:4});
     else await mouse('mouseWheel',600,400,{button:'none',deltaX:0,deltaY:i%16<8?-25:25});
     await run('new Promise(resolve=>requestAnimationFrame(()=>resolve(true)))');
    }
    samples[gesture]=await run('window.moving=false;gaps');
    if(gesture==='pan')await mouse('mouseReleased',500,400);
    assert(samples[gesture].length>=60);assert.deepEqual(await get(),before);
   }
   return;
  }
  const cycles=mode==='cycles',soak=mode==='mixed';
  const total=cycles?100:soak?Infinity:2;
  for(let i=0;i<total;i++){
   if(i%2===0){
    await measure('generate',()=>run('Mappo.world.generate({name:"Exercise",preset:"small",replace:true,seed:'+(i+41)+'});true'));
    assert((await get()).world.entities.length>0);mark('worlds');
   }
   await run('('+fixture.toString()+')();true');
   const steps=cycles?10:2;
   for(let j=0;j<steps;j++){
    await measure('editSet',()=>run('runCycle('+j+','+(j<steps/2)+');true'));
    mark('objectEdits',2);
    if(j<steps/2){mark('riverVertex');mark('elevation');mark('history',2)}
   }
   await save();await open();mark('roundTrips');
   const before=await get();
   await camera(cycles?25:3);assert.deepEqual(await get(),before);
   if(i%2===0){
    await png(i);
    if(soak)fs.unlinkSync(dest);
   }
   resourcesNow();
   if(soak){
    if(Date.now()-started>=4*3600000)break;
    await sleep(6000);
   }
  }
  if(cycles)assert.deepEqual(counts,{worlds:50,objectEdits:2000,riverVertex:500,elevation:500,history:1000,roundTrips:100,camera:5000,png:50});
 }
 try{
  await body();resourcesNow();
  info.complete=true;log();console.log('PASS',mode,JSON.stringify(counts));
 }catch(err){info.failed=true;log();throw err}
};
