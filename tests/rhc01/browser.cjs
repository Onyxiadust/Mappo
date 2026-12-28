// node browser.cjs before.html candidate.html firefox|chromium new-output-directory
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{join}=require('node:path');
const [before,after,engine,out]=process.argv.slice(2);
const src=fs.readFileSync(join(__dirname,'../../src/consolidation/elevation/examples/high-pass.js'),'utf8');
const original=JSON.parse(Buffer.from(src.split("'")[1],'base64'));
const ramp=original.project.world.entities.filter(e=>e.kind==='road'&&e.payload.class==='ramp');
const paved=structuredClone(original);
for(const r of ramp)paved.canvas.objects.push({targetId:r.id,settings:{roadFinish:{surface:'dressed',weathering:28}}});
fs.mkdirSync(out,{recursive:true});
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
async function run(br,file,id){
 const pin=require('../'+(id==='before'?'rviv15h':'rhc01')+'/reference.json');
 assert.equal(sha(fs.readFileSync(file)),pin.sha256);
 const p=await br.newPage({offline:true,viewport:{width:1366,height:768}});
 p.setDefaultTimeout(45000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 await p.goto(pathToFileURL(file).href);
 const ready=async()=>{await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true'&&document.querySelector('#nw-map').dataset.rwMotion==='false');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
 await ready();
 const samples={};
 for(const [name,doc,x,y,zoom,w,h]of [['earth',original,138,102,14,1366,768],['paved',paved,138,102,14,1366,768],['vertical',original,-207,46,10,1920,1080],['flat',original,-73,-43,16,1920,1080],['wide',original,138,102,18,2560,800]]){
  if(id==='before'&&name==='wide')continue;
  await p.setViewportSize({width:w,height:h});
  doc.workspace.view.camera={x,y,zoom};
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(doc));
  await ready();
  const buf=Buffer.from(await p.evaluate(()=>document.querySelector('#nw-map').toDataURL().split(',')[1]),'base64');
  samples[name]=sha(buf);
  fs.writeFileSync(join(out,id+'-'+name+'.png'),buf);
  console.log(engine,id,name,samples[name]);
  if(name==='wide'){
   const box=await p.locator('#nw-map').boundingBox();
   await p.mouse.click(box.x+box.width/2-120,box.y+box.height/2);
   const selected=await p.locator('#nw-selected-id').textContent();
   assert(ramp.some(e=>e.id===selected),selected);
   await p.keyboard.press('Escape');await p.mouse.move(box.x+box.width*.4,box.y+box.height*.42);
   await p.mouse.wheel(0,110);await ready();
   await p.mouse.wheel(0,-110);await ready();
   console.log(engine,'road selected, Escape and wheel zoom',selected);
  }
 }
 assert.deepEqual(errors,[]);await p.close();return samples;
}
(async()=>{
 const br=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const a=await run(br,before,'before'),b=await run(br,after,'after');
  for(const key of ['earth','paved','vertical'])assert.notEqual(a[key],b[key],key);
  assert.equal(a.flat,b.flat,'unchanged flat road');console.log(engine,'PASS');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
