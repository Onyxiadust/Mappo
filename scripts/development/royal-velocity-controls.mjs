import {requireSupportedBrowser, chromiumExecutable} from './native-browser-policy.mjs';
// Exercise motion decisions on the real mounted app. Synthetic wheel sequence
// is for state assertions only. Latency is measured by royal-velocity.mjs.
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [engine,html,save]=process.argv.slice(2);
requireSupportedBrowser(engine);
const density=Number(process.env.RV_DPR||1);
const browser=await chromium.launch({executablePath:chromiumExecutable(process.env.RV_BROWSER)});
try{
 const p=await browser.newPage({offline:true,deviceScaleFactor:density,viewport:{width:1440,height:960}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(html).href);
 await p.evaluate(text=>{
  Mappo.world.importArchive({text,replace:true});
  window.field=id=>document.getElementById('nw-'+id);
  window.setField=(id,value)=>{
   const f=field(id);if(typeof value==='boolean')f.checked=value;else f.value=value;
   f.dispatchEvent(new Event('change'));
  };
  setField('render-diagnostics',true);
  window.trace=async n=>{
   const c=field('map'),b=c.getBoundingClientRect(),steps=[];
   for(let i=0;i<n;i++){
    c.dispatchEvent(new WheelEvent('wheel',{clientX:b.left+b.width/2,clientY:b.top+b.height/2,deltaY:i%2?10:-10,bubbles:true,cancelable:true}));
    await new Promise(ok=>requestAnimationFrame(ok));
    steps.push(field('render-stats').dataset.motion);
   }
   return steps;
  };
 },readFileSync(save,'utf8'));
 const rows=[];
 for(const [mode,on,count] of [['artistic',true,16],['hybrid',true,14],['physical',true,4],['artistic',false,10]]){
  const row=await p.evaluate(async({mode,on,count})=>{
   field('fit').click();setField('display-mode',mode);setField('adaptive-navigation',on);
   const snapshot=()=>{const d=JSON.parse(Mappo.world.exportArchive());delete d.savedAt;delete d.workspace;return JSON.stringify(d);};
   const width=()=>field('map').width;
   const native=width(),before=snapshot(),steps=await trace(count),moving=width();
   const immediate=snapshot()===before;
   const exportPng=async()=>{
    field('png-extent').value='view';field('png-open').click();
    for(let i=0;i<120&&field('png-save').disabled;i++)await new Promise(ok=>requestAnimationFrame(ok));
    if(field('png-save').disabled)throw Error(field('png-status').textContent);
    const png=field('png-preview').toDataURL();field('png-close').click();return png;
   };
   const probe=mode==='artistic'&&on;
   const image=probe?await exportPng():null;
   await new Promise(ok=>setTimeout(ok,350));
   await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
   const final=width(),settled=field('map').toDataURL(),restored=field('render-stats').dataset.motion;
   const pngExact=!probe||image===await exportPng();
   setField('render-quality','balanced');
   const pixels=settled===field('map').toDataURL();
   field('zoom-in').click();
   await new Promise(ok=>requestAnimationFrame(ok));
   field('zoom-out').click();
   await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
   return {mode,on,native,moving,final,steps,restored,pixels,immediate,pngExact,button:field('render-stats').dataset.motion,unchanged:snapshot()===before};
  },{mode,on,count});
  console.log(JSON.stringify(row));rows.push(row);
  assert.equal(row.final,row.native,'restore the original backing size');
  if(density===2&&row.steps.at(-1)!=='full'){
   assert(Math.abs(row.native-2*row.moving)<=1,'temporary 1x backing');
  }else assert.equal(row.moving,row.native);
  assert.equal(row.button,'full');
  assert(row.immediate&&row.pngExact&&row.pixels&&row.unchanged&&row.restored==='full');
  assert(row.steps.slice(0,8).every(x=>x==='full'));
  if(mode==='physical'||!on)assert(row.steps.every(x=>x==='full'));
 }
 assert(rows[0].steps.includes('textures'),'Capital should trigger measured simplification');
 await p.evaluate(async()=>{
  setField('adaptive-navigation',true);await trace(12);
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  document.dispatchEvent(new Event('visibilitychange'));
  delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
  await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
  if(field('render-stats').dataset.motion!=='full')throw Error('tab restore');
  await trace(12);window.dispatchEvent(new Event('blur'));
 });
 await p.setViewportSize({width:1234,height:812});
 await p.waitForFunction(()=>field('render-stats').dataset.motion==='full');
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
