'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,before,after]=process.argv.slice(2);
async function capture(browser,file,current){
 assert.equal(sha(fs.readFileSync(file)),require(current?'./reference.json':'../rgs02/reference.json').sha256);
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 p.setDefaultTimeout(90000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 await p.click('#nw-generation-studio');
 const studio=p.locator('#nw-studio'),map=studio.locator('#earth-map');
 await studio.locator('#earth-file').setInputFiles(require.resolve('./world.json'));
 await studio.locator('#earth-use:enabled').waitFor();
 const snap=()=>map.evaluate(c=>{
  const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  const chunks=[];for(let i=0;i<d.length;i+=32768)chunks.push(String.fromCharCode(...d.subarray(i,i+32768)));
  return btoa(chunks.join(''));
 }).then(s=>Buffer.from(s,'base64'));
 const settled=async()=>{
  await p.waitForTimeout(380);
  await studio.locator('#earth-map:not([aria-busy=true])').waitFor();
  if(current)assert(await studio.locator('#earth-motion').isHidden());
 };
 const fit=await snap();
 await studio.locator('#earth-in').click();await settled();
 const zoom=await snap();assert(!zoom.equals(fit));
 if(current){
  await studio.locator('#earth-in').click();await settled();
  await studio.locator('#earth-out').click();await settled();
  assert(zoom.equals(await snap()),'return to the same zoom');
  await studio.locator('#earth-out').click();await settled();
  assert(fit.equals(await snap()),'return to overview');
  await studio.locator('#earth-out').click();
  await studio.locator('#earth-map[aria-busy=true]').waitFor();
  await studio.locator('#earth-fit').click();
  await p.waitForTimeout(1200);
  assert(fit.equals(await snap()),'late reply after Fit');
  console.log('PASS zoom return, Fit and pending render cancellation');
 }
 await studio.locator('#earth-use').click();
 if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
 await studio.waitFor({state:'hidden'});
 const world=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project.world);
 const keys=new Map(world.entities.map((e,i)=>[e.id,i]));
 const rows=world.entities.map(e=>JSON.stringify([e.kind,e.geometry],(k,v)=>keys.has(v)?keys.get(v):v));
 assert(rows.length>0);assert.deepEqual(errors,[]);
 const geometry=sha(Buffer.from(JSON.stringify(rows)));
 console.log(engine,current?'candidate':'baseline',rows.length,geometry);
 await p.close();
 return {geometry,fit,zoom};
}
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const a=await capture(b,before,false),z=await capture(b,after,true);
  assert.equal(a.geometry,z.geometry);
  for(const key of ['fit','zoom']){
   const left=a[key],right=z[key];assert.equal(left.length,right.length);
   let sum=0,large=0;
   for(let i=0;i<left.length;i+=4){
    let delta=0;
    for(let k=i;k<i+4;k++)delta=Math.max(delta,Math.abs(left[k]-right[k]));
    sum+=delta;if(delta>15)large++;
   }
   const mean=sum*4/left.length,share=large*4/left.length;
   console.log(key,{mean,share});
   // Water textures vary by world ID even on two imports in one build.
   assert(mean<1&&share<.01,'unexpected visual differences');
  }
  console.log('PASS',engine,'geometry and rendered views');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
