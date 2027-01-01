import {SUPPORTED_BROWSERS, chromiumExecutable, browserArgument} from './native-browser-policy.mjs';
// Run against the ordinary, offline playable. Messages are observed only
// for timing and lifecycle checks. No worker or generated data is stubbed.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
if(import.meta.main)browserArgument();
const require=createRequire(new URL('./native-browser-deps/package.json',import.meta.url));
const {chromium}=require('playwright');
const url=pathToFileURL(resolve('artifacts/native-preview/mappo-new-world.html')).href;
for(const engine of SUPPORTED_BROWSERS){
 const b=await chromium.launch(chromiumExecutable(process.env.CHROME_BIN)?
  {executablePath:process.env.CHROME_BIN,args:['--disable-gpu']}:{});
 try{
  const page=await b.newPage({viewport:{width:1600,height:945},offline:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(120000);
  await page.addInitScript(()=>{
   const data=window.probe={created:0,terminated:0,results:0,images:[],draws:[],frames:[],phases:[]};
   const Original=window.Worker;
   window.Worker=class extends Original{
    constructor(url,opts){
     super(url,opts);data.created++;
     this.addEventListener('message',({data:packet})=>{
      if(packet.stage)data.phases.push(packet.stage[0]);
      if(packet.image)data.images.push([packet.image.width,packet.image.height]);
      if(packet.result){data.results++;data.last=performance.now();}
     });
    }
    terminate(){data.terminated++;data.stop=performance.now();super.terminate();}
   };
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
   proto.drawImage=function(image,...args){
    if(this.canvas.id==='earth-map'&&(image instanceof HTMLCanvasElement||image instanceof ImageBitmap)&&args.length===4)data.draws.push(args);
    return draw.call(this,image,...args);
   };
   requestAnimationFrame(function frame(){data.frames.push(performance.now());requestAnimationFrame(frame);});
  });
  await page.goto(url);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const el=id=>page.locator('#earth-'+id),ready=()=>el('use').click({trial:true});
  const open=page.locator('#nw-generation-studio');
  await open.evaluate(btn=>btn.addEventListener('click',()=>{probe.start=performance.now();},{capture:true}));
  await open.click();await ready();
  const first=await el('map').evaluate(map=>{
   const frames=probe.frames.filter(t=>t>=probe.start&&t<probe.last);
   return {images:probe.images,expected:[map.width,map.height],workers:probe.created,results:probe.results,frames:frames.length,
    maxGap:Math.max(...frames.slice(1).map((v,i)=>v-frames[i])),workerResultMs:probe.last-probe.start};
  });
  assert.equal(first.workers,1);assert.equal(first.results,2);assert(first.frames>10);
  assert.equal(first.images.length,2);assert.deepEqual(first.images.at(-1),first.expected);
  const stats=await el('stats').innerText();
  assert.match(stats,/222 buildings/);
  await el('cancel').evaluate(btn=>btn.addEventListener('click',()=>{probe.click=performance.now();},{capture:true}));
  async function restart(){
   await page.evaluate(()=>{probe.phases=[];probe.draws=[];});
   await el('reset').click();
   await page.waitForFunction(()=>probe.phases.includes(19));
  }
  await restart();
  const map=el('map'),box=await map.boundingBox();
  await page.mouse.move(box.x+100,box.y+100);await page.mouse.down();
  await page.mouse.move(box.x+150,box.y+135,{steps:5});await page.mouse.up();
  await page.mouse.wheel(0,-100);
  await page.waitForFunction(()=>probe.draws.length>=2&&probe.draws[0][2]!==probe.draws.at(-1)[2]);
  assert(await el('use').isDisabled());
  const movements=await page.evaluate(()=>probe.draws.slice());
  await el('cancel').click();await ready();
  const middle=await page.evaluate(()=>({stopMs:probe.stop-probe.click,terminated:probe.terminated}));
  middle.pan=movements.some(a=>a[0]>0);middle.zoom=movements.at(-1)[2]>movements[0][2];
  assert.equal(middle.terminated,1);assert(middle.pan&&middle.zoom);
  assert.equal(await el('stats').innerText(),stats);
  // Interrupt full regional planning with two changes. Only the latest
  // request should publish. Then check survey state after worker transfer.
  await restart();
  await el('build').selectOption('2');await el('build').selectOption('1');await ready();
  assert.equal(await el('build').inputValue(),'1');
  assert.match(await el('stats').innerText(),/planned regions/);
  await el('build').selectOption('0');await el('find').click();
  assert((await el('survey-status').innerText()).length>0);
  await restart();await el('close').click();
  await page.waitForFunction(()=>probe.terminated===probe.created);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({engine,first,middle,latest:true,survey:true,closed:true}));
 }finally{await b.close();}
}
