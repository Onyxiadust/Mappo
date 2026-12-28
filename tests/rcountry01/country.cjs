'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,before,after]=process.argv.slice(2);
async function capture(browser,file,prior){
 assert.equal(sha(fs.readFileSync(file)),require(prior?'./reference.json':'../rdensity01/reference.json').sha256);
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 p.setDefaultTimeout(75000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 await p.click('#nw-generation-studio');
 const studio=p.locator('#nw-studio');
 await studio.locator('#earth-file').setInputFiles(require.resolve('../rvxiv01/farms.json'));
 await studio.locator('#earth-use:enabled').waitFor();
 const summary=await studio.locator('#earth-centers').evaluate(el=>Array.from(el.children,e=>e.textContent));
 assert(summary.length&&summary.every(row=>row.includes('100%')));
 assert.equal(await studio.locator('#earth-farms').count(),prior?0:1);
 if(prior){
  assert.equal(await studio.locator('#earth-cover').count(),1);
  const pending=p.waitForEvent('download');
  await studio.locator('#earth-save').click();
  const preset=JSON.parse(fs.readFileSync(await (await pending).path(),'utf8'));
  assert.equal(preset.wild.cover,0);
  assert.equal(preset.wild.farms,0);
 }
 await studio.locator('#earth-use').click();
 if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
 await studio.waitFor({state:'hidden'});
 const archive=await p.evaluate(()=>Mappo.world.exportArchive());
 const doc=JSON.parse(archive),world=doc.project.world;
 const paint=doc.palette?.paintLayers.find(e=>e.key==='wild')?.operations??[];
 const sources=doc.scatter?.sources??[];
 const oaks=(doc.canvas?.decorations??[]).filter(row=>row.kind==='oak');
 const counts={};
 for(const op of paint){const k=op.binding.recipeKey;counts[k]=(counts[k]??0)+1}
 console.log(engine,prior?'after':'before',counts,'committed oaks',oaks.length);
 if(prior){
  assert.equal(paint.length,0);
  assert(oaks.length<prior.oaks.length);
  assert(!sources.some(s=>/^orchard /.test(s.name)));
  assert(!doc.palette?.libraries.some(l=>l.key==='wild'));
  const restored=await p.evaluate(text=>{
   Mappo.world.importArchive({text,replace:true});
   const doc=JSON.parse(Mappo.world.exportArchive());
   return {paint:doc.palette.paintLayers.find(l=>l.key==='wild').operations,oaks:doc.canvas.decorations.filter(e=>e.kind==='oak')};
  },prior.archive);
  assert.deepEqual(restored.paint,prior.paint);
  assert.deepEqual(restored.oaks,prior.oaks);
  console.log('PASS existing archive retains original paint and trees');
 }else{
  assert(counts.orchard>0&&counts.pasture>0);
  assert(oaks.length>0);
 }
 const keys=new Map(world.entities.map((e,i)=>[e.id,i]));
 const geometry=sha(Buffer.from(JSON.stringify(world.entities.map(e=>[e.kind,e.geometry]),(k,v)=>keys.has(v)?keys.get(v):v)));
 assert.deepEqual(errors,[]);
 await p.close();
 return {geometry,archive,summary,paint,oaks};
}
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const a=await capture(b,before),z=await capture(b,after,a);
  assert.equal(a.geometry,z.geometry);
  assert.deepEqual(a.summary,z.summary);
  console.log('PASS',engine,b.version(),'legacy preset, Nature, export, unchanged geometry and settlement summaries');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
