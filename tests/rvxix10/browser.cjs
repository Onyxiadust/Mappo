'use strict';
const fs=require('node:fs'),pw=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,mapFile,width='1707',height='1020',ratio='1.5',samples='12']=process.argv.slice(2);
const pin=require(file.includes('RVXVIII-10')?'../rvxviii10/reference.json':'./reference.json');
assert.equal(sha(fs.readFileSync(file)),pin.sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true,viewport:{width:+width,height:+height},deviceScaleFactor:+ratio});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const setup=await p.evaluate(async doc=>{
   const el=id=>document.getElementById('nw-'+id);
   const water=doc.project.world.entities.find(e=>e.payload?.waterKind==='river'),pt=water.geometry.polygons[0].outer[1];
   doc.workspace=JSON.parse(Mappo.world.exportArchive()).workspace;doc.workspace.view={...doc.workspace.view,fitOnLoad:false,camera:{...pt,zoom:10.74}};
   Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
   await new Promise(ok=>setTimeout(ok,550));
   el('entity').value=water.id;el('entity').dispatchEvent(new Event('change',{bubbles:true}));
   el('auto-commit-gesture').checked=false;
   el('vertex-mode').value='points';el('vertex-mode').dispatchEvent(new Event('change',{bubbles:true}));
   window.readRiver=()=>JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.id===water.id).geometry);
   window.before=readRiver();
   return [el('vertex-mode').value,el('zoom').textContent,water.id,pt];
  },JSON.parse(fs.readFileSync(mapFile)));
  await p.waitForTimeout(600);
  console.log(pin.milestone,engine,b.version(),width,height,ratio,setup);
  const box=await p.locator('#nw-map').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  const point=()=>p.evaluate(()=>['status','live-feedback','preview-label','vertex-mode','zoom'].map(k=>{const el=document.getElementById('nw-'+k);return k==='vertex-mode'?el.value:el?.textContent?.slice(0,140)}));
  console.log(await point());
  const pixels=()=>p.evaluate(()=>{
   const c=document.getElementById('nw-map');
   const px=new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
   let hash=2166136261;for(const v of px)hash=Math.imul(hash^v,16777619);
   return hash;
  });
  if(process.env.DRAW)await p.evaluate(()=>{
   document.getElementById('nw-render-diagnostics').checked=true;
   window.draws=[];
   const stats=document.getElementById('nw-render-stats');
   window.observer=new MutationObserver(()=>{
    const ms=stats.textContent.match(/Scene draw ([0-9.]+) ms/);
    if(ms)draws.push(Number(ms[1]));
   });
   observer.observe(stats,{childList:true});
  });
  await p.mouse.move(x,y);await p.mouse.down();
  if(process.env.DRAW)await p.evaluate(()=>draws.length=0);
  const frame=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now()))));
  const times=[];
  for(let i=0;i<+samples;i++){
   const start=await frame();await p.mouse.move(x+7+i%13,y-4-i%5);times.push(Math.round(await frame()-start));
  }
  if(process.env.DRAW){
   const draw=await p.evaluate(()=>{observer.disconnect();return draws});
   console.log('Scene draw ms',draw);
   assert(draw.length>=10);
  }
  const sorted=times.slice().sort((a,b)=>a-b);
  const middle=Math.floor(times.length/2);
  console.log('drag',times,await point());
  if(times.length>=10)console.log('median interval',(sorted[middle]+sorted[Math.ceil(times.length/2)-1])/2);
  assert.match((await point())[2],/unvalidated/i);
  const draft=await pixels();
  assert(await p.evaluate(()=>readRiver()===before));
  const start=await frame();await p.mouse.up();await frame();
  console.log('release',Math.round(await frame()-start),await point());
  assert.equal(await p.locator('#nw-apply').isEnabled(),true);
  const reviewed=await pixels();assert.notEqual(reviewed,draft);
  if(process.env.FALLBACK)await p.evaluate(()=>{
   document.getElementById('nw-adaptive-navigation').checked=false;
  });
  const result=await p.evaluate(async()=>{
   const el=id=>document.getElementById('nw-'+id),now=performance.now();
   el('apply').click();const apply=performance.now()-now;
   await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
   const after=readRiver(),count=el('counts').textContent;
   const map=el('map'),px=new Uint32Array(map.getContext('2d').getImageData(0,0,map.width,map.height).data.buffer);
   window.acceptedFrame=px;
   let appliedPixels=2166136261;for(const v of px)appliedPixels=Math.imul(appliedPixels^v,16777619);
   await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
   Mappo.edit.undo();const undo=readRiver()===before;
   Mappo.edit.redo();const redo=readRiver()===after;
   return {apply,count,appliedPixels,changed:after!==before,undo,redo};
  });
  console.log(result);assert(result.changed&&result.undo&&result.redo);assert.deepEqual(errors,[]);
  console.log('pixels',draft,reviewed,await pixels());
  console.log('redo differences',await p.evaluate(()=>{const c=document.getElementById('nw-map'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,a=new Uint8Array(acceptedFrame.buffer);let count=0,max=0,total=0;for(let i=0;i<a.length;i++)if(d[i]!==a[i]){count++;const delta=Math.abs(d[i]-a[i]);max=Math.max(max,delta);total+=delta}return {count,max,total}}));
  if(process.env.EXERCISE){
   await p.evaluate(id=>{
    const el=id=>document.getElementById('nw-'+id);
    el('entity').value=id;el('entity').dispatchEvent(new Event('change',{bubbles:true}));
    el('vertex-mode').value='off';el('vertex-mode').dispatchEvent(new Event('change',{bubbles:true}));
    el('nudge-step').value='0.01';
    window.saved=readRiver();
   },setup[2]);
   await p.waitForTimeout(400);
   const ns=await p.evaluate(async()=>{
    const el=id=>document.getElementById('nw-'+id);
    const map=el('map'),key=k=>map.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
    const frame=()=>new Promise(ok=>requestAnimationFrame(()=>ok(performance.now())));
    const times=[];
    for(let i=0;i<12;i++){
     const t=await frame();key('ArrowRight');times.push(Math.round(await frame()-t));
    }
    const moved=el('live-feedback').textContent;
    key('Escape');await frame();await frame();
    return {times,moved,cancelled:readRiver()===saved&&el('apply').disabled};
   });
   console.log('nudge',ns);assert(ns.cancelled);assert.match(ns.moved,/0.12/);
  }
  if(process.env.TRACE){
   await p.waitForTimeout(350);const waiting=p.waitForEvent("download");await p.evaluate(()=>document.getElementById("nw-lag-export").click());
   const raw=fs.readFileSync(await (await waiting).path(),'utf8'),d=JSON.parse(raw);assert.equal(d.build,pin.milestone);
   assert(!raw.includes(setup[2]));
   if(!file.includes('RVXVIII-10')){
    const checks=d.incidents.find(i=>i.cache.riverLocal&&i.cache.yardReuse);console.log('review cache',checks?.cache);
    assert(checks?.cache.bankFold===1&&checks.cache.renders===1&&checks.cache.riverSkipped>0&&checks.cache.shoreReuse>0);
    if(process.env.FALLBACK){
     assert(d.incidents.some(i=>i.cache.riverCanvas&&i.cache.bankFallback&&!i.cache.bankArtwork));
    }else assert(d.incidents.some(i=>i.cache.bankArtwork===1&&i.cache.riverCanvas===1));
    assert(d.incidents.some(i=>i.render.edit==='river-vertex'&&i.cache.yardReuse));
    assert(!d.incidents.some(i=>i.render.edit==='river-vertex'&&i.render.state==='draft'&&i.cache.yardSurvey));
    console.log('diagnostics verified');
   }
   fs.writeFileSync(process.env.TRACE,raw);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
