'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file,mode='candidate',size='1366x768']=process.argv.slice(2);
const baseline=mode==='baseline',fallback=mode==='fallback';
assert.equal(sha(fs.readFileSync(file)),require(baseline?'../rpt01/reference.json':'./reference.json').sha256);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
  const [width,height]=size.split('x').map(Number),p=await b.newPage({offline:true,viewport:{width,height}});
  p.setDefaultTimeout(60000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.on('crash',()=>errors.push('crash'));
  await p.addInitScript(()=>{
   window.framesSent=0;window.backdrops=0;window.received=[];
   const rng=crypto.getRandomValues.bind(crypto);
   crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3726):rng(a);
   window.Worker=class extends Worker{
    constructor(...args){
     super(...args);
     this.addEventListener('message',({data:d})=>{
      if(d.frame===this.warming&&d.image&&d.frame)received.push([d.image.width,d.image.height]);
     });
    }
    postMessage(d,...rest){
     if(d.frame){window.framesSent++;if(d.view?.backdrop){this.warming=d.frame;window.backdrops++}}
     super.postMessage(d,...rest);
    }
   };
  });
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  if(fallback)await p.evaluate(()=>{window.Worker=undefined});
  await p.click('#nw-generation-studio');
  const studio=p.locator('#nw-studio'),el=id=>studio.locator('#earth-'+id),map=el('map');
  const recipe=structuredClone(require('../rdensity01/world.json'));
  recipe.width=600;recipe.height=480;recipe.regionPlan.count=2;recipe.regionPlan.pin=[-174,-150];
  await el('file').setInputFiles({name:'preset.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(recipe))});
  await studio.locator('#earth-use:enabled').waitFor();
  await el('fit').click();
  const settled=async()=>{
   await p.waitForTimeout(180);
   await studio.locator('#earth-map:not([aria-busy=true])').waitFor();
   await el('motion').waitFor({state:'hidden'});
  };
  await settled();
  console.log(engine,mode,size,await el('stats').textContent());
  const pt=await map.evaluate(c=>{
   const box=c.getBoundingClientRect(),menu=c.getRootNode().getElementById('earth-regenerate');
   const z=Math.min((c.width-64)/600,(c.height-64)/480)/2;
   for(let r=1;r<16;r++)for(let i=0;i<24;i++){
    const x=box.width/2+Math.round(r*13*z*Math.cos(i*Math.PI/12)),y=box.height/2+Math.round(r*13*z*Math.sin(i*Math.PI/12));
    const event=new MouseEvent('contextmenu',{clientX:box.x+x,clientY:box.y+y,bubbles:true,cancelable:true});
    if(!c.dispatchEvent(event)&&menu.textContent==='Regenerate forest')return {x,y};
   }
  });
  console.log('forest',pt);assert(pt);
  await p.keyboard.press('Escape');
  const zoom=async n=>map.evaluate(async(c,{pt,n})=>{
   const r=c.getBoundingClientRect();
   for(let i=0;i<Math.abs(n);i++)c.dispatchEvent(new WheelEvent('wheel',{clientX:r.x+pt.x,clientY:r.y+pt.y,bubbles:true,cancelable:true,deltaY:n>0?-100:100}));
   await new Promise(requestAnimationFrame);
  },{pt,n});
  await zoom(10);await settled();
  await map.click({button:'right',position:pt});
  // At a large zoom a point on the edge of the forest's hit stroke can
  // land outside. Find a nearby interior point without moving the camera.
  if(!await el('regenerate').isVisible()||await el('regenerate').textContent()!=='Regenerate forest'){
   const found=await map.evaluate((c,pt)=>{
    const box=c.getBoundingClientRect(),menu=c.getRootNode().getElementById('earth-regenerate');
    for(let r=1;r<20;r++)for(let j=0;j<12;j++){
     const x=pt.x+10*r*Math.cos(j*Math.PI/6),y=pt.y+10*r*Math.sin(j*Math.PI/6);
     const event=new MouseEvent('contextmenu',{clientX:box.x+x,clientY:box.y+y,bubbles:true,cancelable:true});
     if(!c.dispatchEvent(event)&&menu.textContent==='Regenerate forest')return true;
    }
   },pt);
   assert(found,'zoomed forest target');
  }
  assert.equal(await el('regenerate').textContent(),'Regenerate forest');
  await el('regenerate').click();
  await el('message').filter({hasText:/Forest regenerated|Forest unchanged/}).waitFor();
  console.log(await el('message').textContent());
  assert.match(await el('message').textContent(),/^Forest regenerated/);
  await settled();
  const sample=()=>map.evaluate(async(c,pt)=>{
   const box=c.getBoundingClientRect(),motion=c.getRootNode().getElementById('earth-motion');
   for(let i=0;i<9;i++)c.dispatchEvent(new WheelEvent('wheel',{clientX:box.x+pt.x,clientY:box.y+pt.y,bubbles:true,cancelable:true,deltaY:100}));
   await new Promise(requestAnimationFrame);
   const surface=motion.hidden?c:motion,ctx=surface.getContext('2d');
   const im=ctx.getImageData(0,0,surface.width,surface.height),d=im.data;
   const z=Math.min((c.width-64)/600,(c.height-64)/480)*1.15;
   let blank=0,total=0;
   for(let x=-230;x<=230;x+=10)for(let y=-180;y<=180;y+=10){
    const a=Math.floor(((c.width/2-pt.x*2)*.15+c.width/2+x*z)*im.width/c.width);
    const b=Math.floor(((c.height/2-pt.y*2)*.15+c.height/2+y*z)*im.height/c.height);
    if(a<0||a>=im.width||b<0||b>=im.height)continue;
    const i=(a+b*im.width)*4;
    if(!d[i+3]||d[i]===230&&d[i+1]===229&&d[i+2]===216)blank++;
    total++;
   }
   return {blank,total,motion:!motion.hidden,width:im.width,height:im.height};
  },pt);
  const first=await sample();console.log('Zoomed-out motion',first);
  assert(first.total>1200);
  if(!baseline&&first.motion)assert(first.width*first.height<=1250000);
  if(baseline)assert(first.blank>100);else assert.equal(first.blank,0);
  await settled();
  const box=await map.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  await p.mouse.move(x,y);
  for(const kind of ['pan','zoom']){
   if(kind==='pan'){
    await map.evaluate(c=>c.addEventListener('pointerdown',e=>{c.pid=e.pointerId},{once:true}));
    await p.mouse.down();
   }
   const stats=await map.evaluate(async(c,{x,y,kind})=>{
    const raf=()=>new Promise(r=>requestAnimationFrame(()=>r(performance.now())));
    const start=framesSent,gaps=[];let t=await raf();
    for(let i=0;i<72;i++){
     const dx=12*Math.min((i+1)%24,24-(i+1)%24);
     const opts={bubbles:true,cancelable:true,clientX:x,clientY:y};
     c.dispatchEvent(kind==='pan'?new PointerEvent('pointermove',{...opts,pointerId:c.pid,pointerType:'mouse',buttons:1,isPrimary:true,clientX:x+dx}):new WheelEvent('wheel',{...opts,deltaY:i%8<4?-100:100}));
     const now=await raf();gaps.push(now-t);t=now;
    }
    const a=gaps.slice().sort((x,y)=>x-y);
    return {median:a[35],p95:a[68],peak:a[71],over50:a.filter(v=>v>50).length,requests:framesSent-start,backdrops,gaps};
   },{kind,x,y});
   if(kind==='pan')await p.mouse.up();
   console.log(kind,JSON.stringify(stats));
   await settled();
  }
  if(!baseline&&!fallback){
   await p.waitForFunction(()=>received.length>0,null,{timeout:15000});
   const warm=await p.evaluate(()=>({backdrops,received}));
   console.log('Worker cache',warm);
   assert.equal(warm.received.length,1);
   assert(warm.received.every(([w,h])=>w*h<=1000000));
   await zoom(9);await settled();
   const second=await sample();
   assert.equal(second.blank,0);
   console.log('Warm motion',second);
   await settled();
  }
  await el('undo-boundary').click();
  await el('message').filter({hasText:'Previous forest restored'}).waitFor();
  await el('fit').click();await settled();
  await el('close').click();assert.deepEqual(errors,[]);
  console.log('PASS undo, Fit and close');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
