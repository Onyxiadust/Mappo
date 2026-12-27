// Diagnostic only. Time the real cache separately from full tile readback.
'use strict';
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {pin,fixtures:read}=require('./common.cjs');
const [file,side,engine,map,mode='time']=process.argv.slice(2);
const input=pin(file,side),high=map==='High Pass',target=high?1:2;
(async()=>{
 const browser=await require('playwright')[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1280,height:800},deviceScaleFactor:1});
  p.setDefaultTimeout(150000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.addInitScript(({inspect,target})=>{
   window.el=id=>document.querySelector('#nw-'+id);
   window.frames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   window.hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),n=>n.toString(16).padStart(2,'0')).join('');
   const events=[],tiles=[],clocks={};
   let scene=0,workers=0,start,surface,lastCamera;
   const log=type=>events.push({type,scene,t:performance.now()});
   window.mark=key=>{clocks[key]??=performance.now()-start};
   window.track=()=>{
    start=performance.now();
    const state=el('map').dataset;
    const watch=new MutationObserver(()=>{
     if(state.rwOverview==='true')mark('overview');
     if(state.rwReady==='true'){mark('complete');watch.disconnect()}
    });
    watch.observe(el('map'),{attributes:true,attributeFilter:['data-rw-overview','data-rw-ready']});
   };
   window.finish=async()=>{
    const c=el('map'),state=c.dataset,doc=JSON.parse(Mappo.world.exportArchive());
    delete doc.savedAt;
    return {workers,clocks,events:events.map(e=>({...e,t:e.t-start})),tiles:await Promise.all(tiles),
     base:state.rwBase,source:state.rwSource,zoom:el('zoom').textContent,revision:+el('revision').textContent,
     history:Mappo.edit.history(),saved:await hash(new TextEncoder().encode(JSON.stringify(doc))),
     frame:await hash(c.getContext('2d').getImageData(0,0,c.width,c.height).data)};
   };
   window.Worker=class extends Worker{
    constructor(u,o){
     super(u,o);this.monitor=o?.name==='Mappo Map Cache';
     if(!this.monitor)return;
     workers++;
     this.addEventListener('error',()=>log('error'));
     this.addEventListener('messageerror',()=>log('error'));
     this.addEventListener('message',({data:d})=>{
      if(d.error)log('error');
      if(d.released)log('released');
      else if(d.prepared)log('prepared');
      else if(d.id!=null)log('restored');
      else if(d.bitmap){
       log('bitmap');
       if(!inspect||scene<target)return;
       surface??=document.createElement('canvas');
       const b=d.bitmap,camera=lastCamera;
       surface.width=b.width;surface.height=b.height;
       const ctx=surface.getContext('2d',{willReadFrequently:true});
       ctx.drawImage(b,0,0);
       tiles.push(hash(ctx.getImageData(0,0,b.width,b.height).data).then(sha=>({w:b.width,h:b.height,sha,camera})));
      }
     });
    }
    postMessage(data,...extra){
     if(this.monitor){
      if(data.job){scene++;log('job')}
      if(data.part)lastCamera={...data.part.camera};
      if(data.part)log(data.part.pad?'detail':data.job?'initial':'grant');
      else log(data.restore?'restore':data.release?'release':'stop');
     }
     return super.postMessage(data,...extra);
    }
   };
  },{inspect:mode==='pixels',target});
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!el('startup')&&el('map').dataset.rwPrimed==='true');
  if(!high)await p.evaluate(text=>{window.sourceText=text;return frames()},read(map).toString());
  const b=await p.locator('#nw-zoom-in').boundingBox();
  await p.mouse.move(b.x+b.width/2,b.y+b.height/2);
  const initial=await p.evaluate(async()=>{
   track();if(window.sourceText)Mappo.world.importArchive({text:sourceText,replace:true});
   await frames();
   while(el('map').dataset.rwPrimed!=='true'||el('open').disabled||el('zoom-in').disabled)await frames();
   mark('usable');
   el('zoom-in').addEventListener('click',async e=>{
    if(e.isTrusted){mark('click');await frames();mark('response')}
   },{once:true,capture:true});
   return el('zoom').textContent;
  });
  await p.mouse.down();await p.mouse.up();
  await p.waitForFunction(()=>el('map').dataset.rwReady==='true'&&el('map').dataset.rwPrimed==='true'&&el('map').dataset.rwMotion!=='true');
  await p.evaluate(()=>frames());
  const record=await p.evaluate(()=>finish());
  const count=(type,which=target)=>record.events.filter(e=>e.scene===which&&e.type===type).length;
  console.log(JSON.stringify({pin:input,side,engine,map,mode,version:browser.version(),errors,...record}));
  assert.deepEqual(errors,[]);assert.equal(record.workers,1);
  assert(!record.events.some(e=>e.type==='error'));
  assert.equal(record.source,'worker');assert.notEqual(record.zoom,initial);
  assert.equal(record.revision,target);assert.equal(record.history.bytes,0);
  assert.equal(record.events.filter(e=>e.type==='job').length,target);
  assert.equal(count('job'),1);assert.equal(count('released',1),target-1);
  assert.equal(count('prepared'),1);
  assert.equal(count('grant'),1);
  assert(record.clocks.response>=record.clocks.click);
  assert(record.clocks.complete>record.clocks.overview);
  const [w,h]=record.base.split('x').map(Number),detail=Math.ceil(w/2048)*Math.ceil(h/2048);
  assert.equal(count('detail'),detail);assert.equal(count('bitmap'),detail+1);
  assert.equal(record.tiles.length,mode==='pixels'?detail+1:0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
