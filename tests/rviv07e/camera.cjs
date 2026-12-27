// Compare settled pixels within one browser. Exercise real cache handoff and
// the idle fallback independently. Invoke once per pinned input and browser.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {read,pin}=require('./maps.cjs'),{sha}=require('../rco01/common.cjs');
const [file,side,engine,mode='normal']=process.argv.slice(2),input=pin(file,side);
const fallback=mode==='idle',wide=mode==='wide';
const viewport=wide?{width:2560,height:720}:fallback?{width:1440,height:900}:{width:1280,height:800};
(async()=>{
 const br=await require('playwright')[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
 const p=await br.newPage({offline:true,viewport,deviceScaleFactor:1,reducedMotion:'reduce'});
 const errors=[];
 p.on('crash',()=>errors.push('crash'));p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 p.setDefaultTimeout(120000);
 await p.addInitScript(fail=>{
  window.cacheStarts=0;window.wheelEvents=[];
  window.addEventListener('wheel',e=>window.wheelEvents.push(e.deltaY),true);
  window.Worker=class extends Worker{
   constructor(u,o){
    if(o?.name==='Mappo Map Cache'){
     window.cacheStarts++;
     if(fail)throw new DOMException('Browser policy simulation','SecurityError');
    }
    super(u,o);
    if(o?.name==='Mappo Map Cache')window.liveCache=this;
   }
  };
  window.el=id=>document.querySelector('#nw-'+id);
  window.frames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 },fallback);
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!el('startup')&&el('map').dataset.rwPrimed==='true');
 const ready=async()=>{
  await p.mouse.move(4,4);
  await p.evaluate(()=>frames());
  await p.waitForFunction(()=>el('map').dataset.rwMotion!=='true'&&el('map').dataset.rwPrimed==='true'&&!document.querySelector('.nw-camera-layer,.nw-pan-ink,.nav-drag'));
  await p.evaluate(()=>frames());
 };
 let rev=1;
 const open=async name=>{
  const text=read(name).toString();
  await p.evaluate(t=>{Mappo.world.importArchive({text:t,replace:true})},text);
  rev++;
  await ready();
  await p.waitForFunction(want=>el('map').dataset.rwSource===want,fallback?'idle':'worker');
  assert.equal(await p.evaluate(()=>Mappo.world.getSnapshot().project.world.id),JSON.parse(text).project.world.id);
 };
 const capture=async label=>{
  await ready();
  const state=await p.evaluate(async()=>{
   const c=el('map'),doc=JSON.parse(Mappo.world.exportArchive());delete doc.savedAt;
   const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
   const px=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   return {pixel:await hash(px),project:await hash(new TextEncoder().encode(JSON.stringify(doc))),size:[c.width,c.height],
    rev:+el('revision').textContent,history:Mappo.edit.history(),zoom:el('zoom').textContent,source:c.dataset.rwSource,starts:cacheStarts};
  });
  const event=p.waitForEvent('download');await p.evaluate(()=>el('save').click());
  const saved=JSON.parse(fs.readFileSync(await (await event).path()));
  state.camera=saved.workspace.view.camera;
  assert.equal(state.rev,rev);assert.equal(state.history.bytes,0);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pin:input.sha256,side,engine,mode,label,...state}));return state;
 };
 const zoom=async dir=>{
  const before=await p.locator('#nw-zoom').textContent();
  await p.locator('#nw-zoom-'+dir).click();
  await p.waitForFunction(before=>el('zoom').textContent!==before,before);
 };
 const pan=async(dx,dy)=>{
  const box=await p.locator('#nw-map').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  await p.mouse.move(x,y);await p.mouse.down({button:'middle'});
  await p.mouse.move(x+dx,y+dy,{steps:5});await p.evaluate(()=>frames());await p.mouse.up({button:'middle'});
  await p.waitForTimeout(450);await ready();
 };
 const equalPose=(x,y)=>{for(const key of ['x','y','zoom'])assert(Math.abs(x.camera[key]-y.camera[key])<1e-7,key)};
 const map=fallback?'Trails':'Aurelis';
 await open(map);
 if(!fallback)await p.waitForFunction(()=>el('map').dataset.rwReady==='true');
 else await p.waitForFunction(()=>el('map').dataset.rwSource==='idle');
 const start=await capture('opened');
 assert.equal(start.source,fallback?'idle':'worker');
 await zoom('in');const first=await capture('in');
 assert.notEqual(start.pixel,first.pixel);assert.equal(start.project,first.project);
 if(!fallback){
  await zoom('in');const second=await capture('in-again');
  assert.notEqual(second.pixel,first.pixel);
  await zoom('out');equalPose(first,await capture('back'));
  await pan(55,-21);const moved=await capture('pan');
  assert.notEqual(first.pixel,moved.pixel);assert.notDeepEqual(first.camera,moved.camera);
  await pan(-55,21);equalPose(first,await capture('pan-back'));
  if(!wide){
   const box=await p.locator('#nw-map').boundingBox();
   for(const dy of [-80,80]){
    await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await p.mouse.wheel(0,dy);await p.waitForTimeout(650);
    const wheel=await capture(dy<0?'wheel-in':'wheel-back');
    if(dy<0)assert(wheel.camera.zoom>first.camera.zoom);else equalPose(first,wheel);
   }
   assert.deepEqual(await p.evaluate(()=>wheelEvents),[-80,80]);
  }
 }
 await zoom('out');equalPose(start,await capture('out'));
 await open('Small');const small=await capture('replace');assert.notEqual(small.project,start.project);
 await open(map);const returned=await capture('return');equalPose(start,returned);
 assert.equal(start.project,returned.project);assert.equal(start.pixel,returned.pixel);
 if(!fallback)assert.equal(returned.starts,1);
 if(mode==='normal'){
  await p.waitForFunction(()=>el('map').dataset.rwReady==='true');
  // A live failure must give control back locally. A replacement should
  // start a new cache worker and render the original project again.
  // Some Chromium versions accept an onmessageerror expando without
  // dispatching its handler. Inject a supported worker failure there.
  await p.evaluate(()=>{
   const failure='onmessageerror' in Worker.prototype
    ?new MessageEvent('messageerror')
    :new ErrorEvent('error',{cancelable:true,message:'Simulated cache failure'});
   liveCache.dispatchEvent(failure);
  });
  await p.waitForFunction(()=>el('map').dataset.rwSource==='idle');
  await zoom('in');const idle=await capture('after-failure');
  equalPose(idle,first);assert.equal(idle.project,first.project);
  await open('Small');await open(map);
  await p.waitForFunction(()=>el('map').dataset.rwReady==='true');
  const recovered=await capture('new-worker');
  assert.equal(recovered.starts,2);assert.equal(recovered.source,'worker');
  equalPose(start,recovered);assert.equal(start.pixel,recovered.pixel);
  assert.equal(start.project,recovered.project);
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({pin:input.sha256,side,engine,mode,pass:true}));
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
