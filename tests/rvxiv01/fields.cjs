'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,before,after]=process.argv.slice(2);
async function capture(browser,file,current,prior){
 assert.equal(sha(fs.readFileSync(file)),require(current?'./reference.json':'../rvxiii10/reference.json').sha256);
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 p.setDefaultTimeout(90000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 await p.click('#nw-generation-studio');
 const studio=p.locator('#nw-studio'),map=studio.locator('#earth-map');
 await studio.locator('#earth-file').setInputFiles(require.resolve('./farms.json'));
 await studio.locator('#earth-use:enabled').waitFor();
 const summary=await studio.locator('#earth-centers').evaluate(el=>Array.from(el.children,e=>e.textContent));
 console.log('100% settlement details',summary);
 assert(summary.length&&summary.every(row=>row.includes('100%')));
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
 const archive=await p.evaluate(()=>Mappo.world.exportArchive());
 const doc=JSON.parse(archive),world=doc.project.world;
 const paint=doc.palette.paintLayers.find(x=>x.key==='wild');
 const rowsByName={};
 for(const op of paint.operations){
  const key=op.binding.recipeKey;rowsByName[key]=(rowsByName[key]??0)+1;
 }
 const recipes=doc.palette.libraries.find(x=>x.key==='wild').pack.recipes.map(r=>r.key);
 console.log('Countryside',JSON.stringify(rowsByName),recipes.join(','));
 if(current){
  for(const key of ['grain','furrow']){
   assert(!rowsByName[key]&&!recipes.includes(key));
  }
  assert(recipes.includes('pasture')&&recipes.includes('orchard'));
  const restored=await p.evaluate(text=>{
   Mappo.world.importArchive({text,replace:true});
   return JSON.parse(Mappo.world.exportArchive()).palette.paintLayers.find(l=>l.key==='wild').operations;
  },prior.archive);
  assert.deepEqual(restored,prior.paint);
  console.log('PASS existing archive retains original authored paint');
 }
 const keys=new Map(world.entities.map((e,i)=>[e.id,i]));
 const rows=world.entities.map(e=>JSON.stringify([e.kind,e.geometry],(k,v)=>keys.has(v)?keys.get(v):v));
 assert(rows.length>0);assert.deepEqual(errors,[]);
 const geometry=sha(Buffer.from(JSON.stringify(rows)));
 console.log(engine,current?'candidate':'baseline',rows.length,geometry);
 await p.close();
 return {geometry,archive,summary,paint:paint.operations,rowsByName};
}
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const a=await capture(b,before,false),z=await capture(b,after,true,a);
  assert.equal(a.geometry,z.geometry);
  assert.deepEqual(a.summary,z.summary);
  assert(a.rowsByName.grain>0&&a.rowsByName.furrow===a.rowsByName.grain*3);
  console.log('PASS',engine,'grain and furrow generation removed, unchanged entity geometry and settlement counts');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
