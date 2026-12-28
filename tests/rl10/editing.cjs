'use strict';
// Royal Launch 05, 06 and 10. Drive the unmodified, offline preview in
// a disposable browser profile. The blank fixture is derived in memory.
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs');
const {createHash}=require('node:crypto'),pw=require('playwright');
const [file]=process.argv.slice(2),engine=process.env.ENGINE||(process.env.CHROMIUM?'chromium':'firefox');
const seed=Number(process.env.EDIT_SEED||27122026);
assert(Number.isSafeInteger(seed));
(async()=>{
 const chromium=process.env.CHROMIUM;
 const opts=engine==='chromium'&&chromium?{executablePath:chromium}:{};
 const browser=await pw[engine].launch(opts);
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
  console.log('Editing',engine,browser.version(),createHash('sha256').update(fs.readFileSync(file)).digest('hex'),'seed',seed);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  p.on('console',m=>{if(m.text().startsWith('RL '))console.log(m.text())});
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.getElementById('nw-map').dataset.rwMotion==='false');
  await p.evaluate(()=>{
   const d=JSON.parse(Mappo.world.exportArchive());
   d.workspace={schemaVersion:2,view:{fitOnLoad:false,camera:{x:-19,y:-31,zoom:12}}};
   Mappo.world.importArchive({text:JSON.stringify(d),replace:true});
   document.getElementById('nw-auto-commit-gesture').checked=false;
  });
  const frame=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const current=()=>p.evaluate(()=>{
   const {workspace,savedAt,...map}=JSON.parse(Mappo.world.exportArchive());
   return JSON.stringify([map,Mappo.edit.history()]);
  });
  const before=await current(),m=p.mouse,k=p.keyboard;
  const rect=await p.locator('#nw-map').boundingBox(),x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
  await m.click(x,y);await frame();await k.down('q');await m.down();
  await m.move(x+31,y+14,{steps:3});await frame();
  await p.waitForFunction(()=>!document.querySelector('#nw-placement-tip').hidden);
  await m.move(x+84,y+14,{steps:3});await k.press('Escape');await m.up();await k.up('q');await frame();
  await m.down({button:'middle'});await m.move(x-45,y+15,{steps:4});await m.up({button:'middle'});
  await m.wheel(0,-80);await p.setViewportSize({width:1160,height:760});await p.waitForTimeout(750);
  assert.equal((await current())===before,true,'interruption changed accepted project or history');
  assert(await p.locator('#nw-apply').isDisabled());
  console.log('PASS interrupted Q-drag, Escape, pan, wheel and resize');
  await p.evaluate(seed=>{
   const {edit,world}=Mappo,read=()=>JSON.parse(world.exportArchive());
   const initial=read(),w=initial.project.world;
   w.entities=[];w.relations=[];initial.formatVersion=1;
   delete initial.requiredDomains;delete initial.palette;delete initial.canvas;
   initial.workspace={schemaVersion:2,view:{fitOnLoad:false,camera:{x:20,y:20,zoom:4}}};
   world.importArchive({text:JSON.stringify(initial),replace:true});
   const box=(x,y,width,height)=>({minX:x,minY:y,maxX:x+width,maxY:y+height});
   let state=seed,commits=0,rejections=0,cancelled=0,undo=0,redo=0;
   const pick=n=>((state=(Math.imul(1664525,state)+1013904223)>>>0)%n);
   const check=(ok,msg)=>{if(!ok)throw Error(msg+' after '+commits+' commits, RNG '+state)};
   // Allocation high water must never decrease on undo. Compare it
   // separately from the rest of the entire canonical document.
   function snapshot(){
    const {workspace,savedAt,...d}=read(),a=d.project.world.allocation;
    const marks=a.namespaces.map(n=>n.highWater);
    for(const n of a.namespaces)n.highWater=0;
    return {data:JSON.stringify(d),marks,history:edit.history()};
   }
   function stable(prev,msg){
    const now=snapshot();
    check(JSON.stringify(now)===JSON.stringify(prev),msg);
   }
   function reject(fn,msg){
    const before=snapshot();let refused=false;
    try{fn()}catch(e){
     if(/INTERNAL_VERIFICATION_DEFECT|internal verification|TypeError|RangeError/i.test(e.code+' '+e.diagnostic?.code+' '+e))throw e;
     refused=true;
    }
    check(refused,msg+' unexpectedly accepted');stable(before,msg+' changed world/history');rejections++;
   }
   const ids=r=>r.effects.map(e=>e.id);
   function review(q){
    const before=snapshot(),r=edit.preview(q);
    stable(before,'preview '+q.operation);
    return r;
   }
   const journal=[snapshot()];let cursor=0;
   function apply(r){
    const before=snapshot(),receipt=edit.apply(r.reviewId,ids(r)),now=snapshot();
    check(!receipt.presentationFault&&now.data!==before.data,'apply changed no data or failed presentation');
    check(now.history.redo===0&&now.history.undo===Math.min(before.history.undo+1,now.history.limit),'wrong history depth');
    check(now.history.bytes<=now.history.byteLimit,'history capacity');
    journal.splice(++cursor);journal.push(now);commits++;
    return r.effects;
   }
   const commit=q=>apply(review(q));
   function replay(step){
    const prior=snapshot();
    if(step<0){edit.undo();undo++}else{edit.redo();redo++}
    const current=snapshot(),expected=journal[cursor+=step];
    check(current.data===expected.data,step<0?'undo content':'redo content');
    check(current.marks.length===prior.marks.length&&current.marks.every((v,i)=>v>=prior.marks[i]),'allocation regression');
    check(current.history.undo===prior.history.undo+step&&current.history.redo===prior.history.redo-step,'history cursor');
   }
   const plot=commit({operation:'land-create',...box(0,0,20,20)})[0].id;
   const house=commit({operation:'building-create',...box(2,2,8,6),height:8})[0].id;
   const label=i=>({operation:'building-label',targetId:house,label:'Test '+i});
   commit(label(0));
   commit({operation:'building-height',targetId:house,height:12});
   commit({operation:'property-use',targetId:house,use:'smith'});
   commit({operation:'property-use',targetId:plot,use:'temple'});
   commit({operation:'translate-direct',targetId:house,dx:.1,dy:0});
   const road=commit({operation:'road-draw',nodes:[{x:0,y:-10},{x:80,y:-10}],width:2}).find(e=>e.kind==='road').id;
   commit({operation:'road-width',targetId:road,width:3});
   const river={operation:'container-create',containerKind:'waterBody',waterKind:'river',name:'Stream',...box(40,-16,6,12)};
   reject(()=>edit.preview(river),'unbridged crossing');
   const r=review({operation:'automatic-crossing',edit:river});
   check(r.effects.some(e=>e.kind==='bridgeSpan'),'missing bridge');
   reject(()=>edit.apply(r.reviewId,ids(r).slice(1)),'partial consent');
   reject(()=>edit.apply(r.reviewId,ids(r).reverse()),'reordered consent');
   const water=apply(r).find(e=>e.kind==='waterBody').id;
   commit({operation:'automatic-crossing',edit:{operation:'container-reshape',targetId:water,...box(40,-16,9,12)}});
   const hill=commit({operation:'terrain-create',name:'Hill',parentId:null,deltaMm:2400,polygons:[{outer:[{x:42,y:10},{x:53,y:10},{x:53,y:37},{x:42,y:37}],holes:[]}]})[0].id;
   commit({operation:'terrain-height',targetId:hill,deltaMm:2500});
   commit({operation:'container-create',containerKind:'region',...box(-10,-25,80,80)});
   commit({operation:'canvas-appearance-edit',expectedRevision:world.getSnapshot().revision,text:JSON.stringify({format:'mappo-canvas-state',formatVersion:1,requiredDomains:['mappo.canvas-appearance/1'],defaults:{},regions:[],objects:[],groundDetail:65})});
   const end=cursor;
   while(cursor)replay(-1);
   reject(()=>edit.undo(),'empty undo');
   while(cursor<end)replay(1);
   reject(()=>edit.redo(),'empty redo');
   console.log('RL PASS full mixed history cycle, '+end+' edits');
   const replaced=review(label('obsolete')),fresh=review(label('current'));
   reject(()=>edit.apply(replaced.reviewId,ids(replaced)),'replaced review');
   apply(fresh);
   reject(()=>edit.apply(fresh.reviewId,ids(fresh)),'double apply');
   replay(-1);commit(label('branch'));reject(()=>edit.redo(),'abandoned branch');
   const bad=[
    {operation:'building-height',targetId:house,height:-1},
    {operation:'road-width',targetId:road,width:0},
    {operation:'translate-direct',targetId:house,dx:NaN,dy:0},
    {operation:'terrain-height',targetId:hill,deltaMm:0},
    {operation:'property-use',targetId:plot,use:'unregistered'},
    {operation:'building-create',...box(3,3,4,3),height:4}
   ];
   for(const q of bad)reject(()=>edit.preview(q),q.operation);
   for(let i=0;i<48;i++){
    const n=pick(11);
    if(n<3){reject(()=>edit.preview(bad[pick(bad.length)]),'random invalid');continue}
    if(n===3&&edit.history().undo>1){replay(-1);continue}
    if(n===4&&edit.history().redo){replay(1);continue}
    const q=n===5?{operation:'building-height',targetId:house,height:20+i}:
     n===6?{operation:'terrain-height',targetId:hill,deltaMm:3200+i}:
     n===7?{operation:'road-width',targetId:road,width:3.5+i/100}:label(i+1);
    const old=snapshot(),token=review(q);
    if(n===8||n===9){
     edit.cancel(token.reviewId);stable(old,'cancel');cancelled++;
     reject(()=>edit.apply(token.reviewId,ids(token)),'cancelled review');
    }else apply(token);
   }
   // Force eviction of old entries without changing the engine limits.
   const bound=edit.history().limit;
   check(Number.isSafeInteger(bound)&&bound>0&&bound<=128,'unexpected history limit');
   for(let i=0;i<bound+2;i++)commit(label('rollover '+i));
   check(edit.history().undo===bound,'oldest entry was not evicted');
   const last=cursor;
   const expired=review(label('expired by undo'));
   replay(-1);
   reject(()=>edit.apply(expired.reviewId,ids(expired)),'history-expired review');
   while(edit.history().undo)replay(-1);
   check(cursor===last-bound,'wrong oldest retained state');
   reject(()=>edit.undo(),'evicted history');
   while(edit.history().redo)replay(1);
   check(cursor===last,'wrong state after rollover');
   console.log('RL PASS history rollover, '+bound+' retained entries');
   const test=review(label('session')),t=world.exportArchive();
   world.importArchive({text:t,replace:true});
   reject(()=>edit.apply(test.reviewId,ids(test)),'prior session');
   check(!edit.history().undo&&!edit.history().redo&&snapshot().data===journal[cursor].data,'reopen or history isolation');
   check(edit.lastFault()===null,'runtime fault');
   console.log('RL PASS '+JSON.stringify({commits,undo,redo,cancelled,rejections,randomized:48}));
  },seed);
  await frame();assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
