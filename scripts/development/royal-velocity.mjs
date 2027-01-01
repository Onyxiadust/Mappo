import {requireSupportedBrowser, chromiumExecutable} from './native-browser-policy.mjs';
// node scripts/development/royal-velocity.mjs chromium fixtures out.jsonl 10 entry.html candidate.html
// Fixtures are the eight frozen chromium-*.json saves from RCV-12.
import assert from 'node:assert/strict';
import {appendFileSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const [engine,fixtures,out,count,...files]=process.argv.slice(2);
requireSupportedBrowser(engine);
const hash=x=>createHash('sha256').update(x).digest('hex');
const builds=files.map(file=>({url:pathToFileURL(resolve(file)).href,sha:hash(readFileSync(file))}));
assert(builds.length>=1&&builds.length<=2&&Number.isInteger(+count)&&+count>0);
const browser=await chromium.launch({executablePath:chromiumExecutable(process.env.RV_BROWSER)});
const scenes=['capital','hamlet','township','metropolis','sparse','irregular','connected','illustrated'];
function observe(){
 const map=()=>document.getElementById('nw-map'),raf=requestAnimationFrame.bind(window);
 let pending=null,paint=0,peakPixels=0,peakHeap=0;
 const surfaces=new Set(),get=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(...args){
  if(args[0]==='2d')surfaces.add(this);
  return get.apply(this,args);
 };
 const fill=CanvasRenderingContext2D.prototype.fillRect;
 CanvasRenderingContext2D.prototype.fillRect=function(...args){
  if(this.canvas===map()&&this.fillStyle==='#e6e5d8'&&args[0]===0&&args[1]===0)paint++;
  return fill.apply(this,args);
 };
 window.rv={events:[],frames:[],snapshot(){
  return {pixels:peakPixels,heap:peakHeap||null,image:map().toDataURL().split(',')[1]};
 }};
 for(const type of ['pointermove','wheel'])window.addEventListener(type,event=>{
  if(!event.isTrusted||event.target!==map()||type==='pointermove'&&!(event.buttons&4))return;
  pending={type,t:event.timeStamp,start:performance.now()};
  rv.events.push(pending);
 },true);
 window.requestAnimationFrame=fn=>raf(t=>{
  const before=paint,start=performance.now();
  try{fn(t);}finally{
   if(paint!==before){
    const end=performance.now();
    rv.frames.push({start,end});
    if(pending){pending.end=end;pending=null;}
    let pixels=0;
    for(const c of surfaces)pixels+=c.width*c.height;
    peakPixels=Math.max(peakPixels,pixels);
    peakHeap=Math.max(peakHeap,performance.memory?.usedJSHeapSize||0);
   }
  }
 });
}
async function open(build,text,dpr){
 const p=await browser.newPage({offline:true,viewport:{width:1440,height:960},deviceScaleFactor:dpr});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('external request');});
 await p.addInitScript(observe);
 await p.goto(build.url);
 await p.evaluate(text=>{
  Mappo.world.importArchive({text,replace:true});
  document.querySelector('#nw-fit').click();
  const quality=document.querySelector('#nw-render-quality');
  quality.value='balanced';quality.dispatchEvent(new Event('change'));
 },text);
 return {p,errors,build:build.sha};
}
async function run({p,errors,build},id,dpr,round,input){
 await p.bringToFront();
 const {x:left,y:top,width,height}=await p.locator('#nw-map').boundingBox();
 const x=Math.round(left+width/2),y=Math.round(top+height/2);
 await p.mouse.move(x,y);
 await p.evaluate(async()=>{
  document.querySelector('#nw-fit').click();
  await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
  rv.events=[];rv.frames=[];
 });
 let index=0;
 async function drawn(){
  await p.waitForFunction(n=>window.rv.events[n]?.end!==undefined,index++,{timeout:10000});
 }
 await p.mouse.down({button:'middle'});
 for(const dx of [16,32,48,64,48,32,16,0]){
  await p.mouse.move(x+dx,y+dx/2);
  await drawn();
 }
 await p.mouse.up({button:'middle'});
 for(const delta of [-48,-48,48,48]){
  await p.mouse.wheel(0,delta);await drawn();
 }
 await p.waitForTimeout(320);
 const result=await p.evaluate(async()=>{
  await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
  return {...rv.snapshot(),events:rv.events,frames:rv.frames};
 });
 assert.deepEqual(errors,[]);assert.equal(result.events.length,12);
 const {events,frames,image,...memory}=result;
 if(process.env.RV_IMAGES&&round===0){
  const phase=build===builds[0].sha?'before':'after';
  writeFileSync(resolve(process.env.RV_IMAGES,[engine,id,dpr,phase].join('-')+'.png'),Buffer.from(image,'base64'));
 }
 const last=events.at(-1);
 const rows=events.map(e=>({kind:e.type,ms:e.end-e.t,handlerMs:e.end-e.start}));
 assert(rows.every(e=>Number.isFinite(e.ms)&&e.ms>=0));
 return {engine,version:browser.version(),build,input,id,dpr,round,rows,memory,
  frameMs:frames.map(f=>f.end-f.start),settleMs:frames.at(-1).end-last.t,
  afterInput:frames.filter(f=>f.start>=last.end).length,png:hash(Buffer.from(image,'base64'))};
}
try{
 for(const id of process.env.RV_SCENES?.split(',')??scenes){
  const text=readFileSync(resolve(fixtures,'chromium-'+id+'.json'),'utf8');
  for(const dpr of process.env.RV_DPR?[Number(process.env.RV_DPR)]:[1,2]){
   assert([1,2].includes(dpr));
   const pages=[];
   try{
    for(const build of builds)pages.push(await open(build,text,dpr));
    let expected;
    for(let round=0;round<+count;round++){
     for(const page of round%2?[...pages].reverse():pages){
      const row=await run(page,id,dpr,round,hash(text));
      appendFileSync(out,JSON.stringify(row)+'\n');
      expected??=row.png;assert.equal(row.png,expected,'settled image mismatch '+id);
     }
    }
    console.log(engine,id,dpr,'passed');
   }finally{for(const {p} of pages)await p.close();}
  }
 }
}finally{await browser.close();}
