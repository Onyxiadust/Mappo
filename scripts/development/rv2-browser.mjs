import {SUPPORTED_BROWSERS, chromiumExecutable, browserArgument} from './native-browser-policy.mjs';
// Offline UI-10 default World. Load test dependencies from the browser QA package.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
if(import.meta.main)browserArgument();
const require=createRequire(new URL('./native-browser-deps/package.json',import.meta.url));
const {chromium}=require('playwright');
const file=resolve('artifacts/native-preview/mappo-new-world.html');
const html=createHash('sha256').update(readFileSync(file)).digest('hex');
const viewport={width:1600,height:945};
const repeats=Number(process.env.REPEATS||3);
assert(Number.isSafeInteger(repeats)&&repeats>0);
for(let run=1;run<=repeats;run++)for(const engine of SUPPORTED_BROWSERS){
 const custom=chromiumExecutable(process.env.CHROME_BIN);
 const browser=await chromium.launch(custom?{executablePath:custom,args:['--disable-gpu']}:{});
 try{
  const page=await browser.newPage({viewport,offline:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(150000);
  if(process.env.BLOCK_WORKER)await page.addInitScript(()=>{window.Worker=undefined;});
  await page.goto(pathToFileURL(file).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  await page.evaluate(()=>{
   const probe=window.rv={frames:[],draws:[],t:0};
   const width=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width');
   Object.defineProperty(HTMLCanvasElement.prototype,'width',{...width,set(v){
    if(this.id==='earth-map')probe.t=performance.now();
    width.set.call(this,v);
   }});
   const proto=CanvasRenderingContext2D.prototype,stroke=proto.strokeRect;
   proto.strokeRect=function(...a){
    const value=stroke.apply(this,a);
    if(this.canvas.id==='earth-map'&&Math.abs(a[2]/a[3]-1.25)<1e-6)
     probe.draws.push(performance.now()-probe.t);
    return value;
   };
   requestAnimationFrame(function pulse(){probe.frames.push(performance.now());requestAnimationFrame(pulse);});
   document.getElementById('nw-generation-studio').addEventListener('click',()=>{probe.start=performance.now();},{capture:true});
  });
  await page.locator('#nw-generation-studio').click();
  const map=page.locator('#earth-map');
  const opening=await map.evaluate(async c=>{
   const r=window.rv,root=c.getRootNode(),frame=()=>new Promise(done=>requestAnimationFrame(done));
   const use=root.getElementById('earth-use');
   while((!r.draws.length||use.disabled)&&performance.now()-r.start<140000)await frame();
   if(!r.draws.length||use.disabled)throw Error('No usable preview');
   const ready=performance.now();
   await frame();await frame();
   const frames=[r.start,...r.frames.filter(t=>t>=r.start)];
   const gaps=frames.slice(1).map((t,i)=>t-frames[i]);
   return {ready:ready-r.start,maxFrameGap:Math.max(...gaps),gapsOver100:gaps.filter(d=>d>100),draws:r.draws.slice(),stats:root.getElementById('earth-stats').textContent};
  });
  const box=await map.boundingBox();
  const pt=(x,y)=>[box.x+box.width*x,box.y+box.height*y];
  const reset=()=>page.evaluate(()=>{rv.draws=[];rv.frames=[];});
  async function sample(){
   return page.evaluate(async()=>{
    for(let i=0;i<2;i++)await new Promise(done=>requestAnimationFrame(done));
    return {draws:rv.draws,gaps:rv.frames.slice(1).map((t,i)=>t-rv.frames[i])};
   });
  }
  if(process.env.DRAG){
   // Track actual handles on the default UI-10 map, not simulated geometry.
   const click=await map.evaluate(c=>{
    const ctx=CanvasRenderingContext2D.prototype;
    const arc=ctx.arc,clear=ctx.clearRect;
    rv.handles=[];
    ctx.clearRect=function(...a){
     if(this.canvas.id==='earth-highlight')rv.handles=[];
     return clear.apply(this,a);
    };
    ctx.arc=function(x,y,r,...a){
     if(this.canvas.id==='earth-highlight'&&r===10)rv.handles.push([x/c.width,y/c.height]);
     return arc.call(this,x,y,r,...a);
    };
    const scale=Math.min((c.width-64)/1200,(c.height-64)/960);
    return [.5+277.8158563*scale/c.width,.5+368.0029068*scale/c.height];
   });
   await page.mouse.click(...pt(...click));
   const original=await page.evaluate(()=>rv.handles);
   const vertex=original.reduce((a,b)=>a[1]<b[1]?a:b);
   assert.match(await page.locator('#earth-selection').innerText(),/Lake 1.*20 vertices/);
   const [x,y]=pt(...vertex);
   await page.mouse.move(x,y);await page.mouse.down();
   await map.evaluate(c=>{
    rv.moves=[];
    window.addEventListener('pointermove',()=>{
     const t=performance.now();queueMicrotask(()=>requestAnimationFrame(()=>rv.moves.push(performance.now()-t)));
    },{capture:true});
    window.addEventListener('pointerup',()=>{
     rv.up=performance.now();requestAnimationFrame(()=>{rv.release=performance.now()-rv.up;});
    },{capture:true,once:true});
   });
   await reset();
   await page.mouse.move(x+9,y-19,{steps:24});
   const drag=await sample();
   await page.mouse.up();
   await page.waitForFunction(()=>rv.release!==undefined);
   await page.waitForFunction(()=>{
    const root=document.querySelector('#nw-studio').firstElementChild.shadowRoot;
    if(!/Vertex moved|Outline unchanged/.test(root.getElementById('earth-message').textContent))return false;
    rv.done=performance.now();return true;
   });
   const result=await page.evaluate(()=>{
    const frames=[rv.up,...rv.frames.filter(t=>t>=rv.up&&t<rv.done),rv.done];
    return {moves:rv.moves,release:rv.release,complete:rv.done-rv.up,
     maxGap:Math.max(...frames.slice(1).map((v,i)=>v-frames[i])),frames:frames.length-2};
   });
   assert.equal(drag.draws.length,0);
   assert.match(await page.locator('#earth-message').innerText(),/Vertex moved/);
   assert(result.moves.length);
   assert.notDeepEqual(await page.evaluate(()=>rv.handles),original);
   const undo=page.locator('#earth-undo-boundary');
   await undo.click();
   assert.deepEqual(await page.evaluate(()=>rv.handles),original);
   // Cancel the next edit during validation. It cannot enter history or
   // publish a late result over the restored outline.
   await page.locator('#earth-progress-stage').evaluate(title=>{
    const observer=new MutationObserver(()=>{
     if(!title.textContent.includes('shoreline and crossings'))return;
     observer.disconnect();
     title.getRootNode().getElementById('earth-cancel').click();
    });
    observer.observe(title,{childList:true});
   });
   await page.mouse.move(x,y);await page.mouse.down();
   await page.mouse.move(x+9,y-19,{steps:3});await page.mouse.up();
   await page.locator('#earth-message').filter({hasText:/Edit cancelled|Vertex moved|Outline unchanged/}).waitFor({timeout:15000});
   assert.match(await page.locator('#earth-message').innerText(),/Edit cancelled/);
   assert(await undo.isHidden());
   assert.deepEqual(await page.evaluate(()=>rv.handles),original);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({engine,run,version:browser.version(),viewport,html,drag,...result}));
   continue;
  }
  await page.mouse.move(...pt(.13,.45));await page.mouse.down();await reset();
  await page.mouse.move(...pt(.27,.6),{steps:24});await page.mouse.up();
  const pan=await sample();
  await page.locator('#earth-fit').click();
  await page.mouse.move(...pt(.5,.5));await reset();
  for(let i=0;i<12;i++)await page.mouse.wheel(0,i<6?-100:100);
  const zoom=await sample();
  assert(pan.draws.length&&zoom.draws.length);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({engine,run,version:browser.version(),viewport,html,opening,pan,zoom}));
 }finally{await browser.close();}
}
