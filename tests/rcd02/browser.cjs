'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2);
assert.equal(sha(fs.readFileSync(file)),require('./reference.json').sha256);
(async()=>{
 const browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 p.setDefaultTimeout(60000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const large=process.argv.includes('--large');
 await p.addInitScript(()=>{
  window.jobs=[];
  // Observe paint operations on the live sketch independently from the
  // status text and the full draft image on the underlying map.
  const proto=CanvasRenderingContext2D.prototype;
  for(const op of ['clearRect','stroke','fillRect','fill']){
   const original=proto[op];
   proto[op]=function(...args){
    if(this.canvas.id==='earth-street-sketch'){
     if(op==='clearRect')window.inks=[];
     else window.inks.push(op==='stroke'?this.strokeStyle:this.fillStyle);
    }
    return original.apply(this,args);
   };
  }
  window.Worker=class extends Worker{
   constructor(...args){
    super(...args);
    this.addEventListener('message',({data:d})=>{
     if(d.streetSurvey&&d.plan)window.ready=d.plan.character?.sites.length;
     if(d.id&&d.result?.city&&d.metrics)window.trace=[d.result.streets,d.metrics.admissions,Math.round(d.metrics.total)];
    });
   }
   postMessage(d,...rest){
    if(d.request?.kind==='settlement')jobs.push(d.request.settings);
    super.postMessage(d,...rest);
   }
  };
 });
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 await p.click('#nw-generation-studio');
 const studio=p.locator('#nw-studio'),map=studio.locator('#earth-map');
 const rec=structuredClone(require('../rdensity01/world.json'));
 if(!large){rec.width=360;rec.height=300;rec.regionPlan.count=6;}
 await studio.locator('#earth-file').setInputFiles({name:'preset.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rec))});
 await studio.locator('#earth-use:enabled').waitFor();
 const homes=()=>studio.locator('#earth-centers').evaluate(el=>Array.from(el.children,e=>e.textContent.match(/\d+ homes?/)[0]));
 const original=await homes();
 const position=await map.evaluate((c,large)=>{
  const z=Math.min((c.width-64)/(large?1200:360),(c.height-64)/(large?960:300));
  return {x:c.clientWidth/2+(large?448.5:-66)*z*c.clientWidth/c.width,y:c.clientHeight/2-(large?260:96)*z*c.clientHeight/c.height};
 },large);
 await p.evaluate(()=>{
  const gen=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?a.fill(3726):gen(a);
 });
 await map.click({position});
 assert.equal(await studio.locator('#earth-local-title').textContent(),'Settlement '+(1));
 await p.waitForFunction(()=>window.ready>0,null,{timeout:6000});
 const sketch=studio.locator('#earth-street-sketch'),apply=studio.locator('#earth-local-apply');
 const compare=studio.locator('#earth-local-compare');
 const image=async()=>sha(await map.evaluate(e=>e.toDataURL()));
 const status=studio.locator('#earth-local-status');
 assert.equal(await studio.locator('#earth-local-farms').count(),0);
 const labels={commerce:'Striped awnings',wealth:'average roof height',roads:'streets added',density:'home'};
 const probe=process.argv.includes('--before');
 const read=async key=>{
  const inks=await p.evaluate(()=>[...new Set(window.inks??[])]);
  const text=await status.textContent();
  console.log(key,text,inks.join(' '));
  if(probe)return;
  assert(text.includes(labels[key]),text);
  for(const [k,word] of Object.entries(labels))if(k!==key)assert(!text.includes(word),text);
  assert.equal(inks.includes('#cc6331'),key==='commerce','awnings on '+key);
  assert.equal(inks.includes('#f8f1db'),key==='wealth','roof outlines on '+key);
  assert.equal(inks.includes('#ffe1a7'),key==='roads','road lines on '+key);
  assert.equal(inks.includes('#ffd0bd'),key==='density','home removals on '+key);
 };
 const drag=async(key,t)=>{
  const slider=studio.locator('#earth-local-'+key);
  await slider.scrollIntoViewIfNeeded();
  const n=await p.evaluate(()=>jobs.length);
  const box=await slider.boundingBox();
  const x=Number(await slider.inputValue())/100;
  const move=f=>p.mouse.move(box.x+box.width*f,box.y+box.height/2);
  await move(Math.max(.02,Math.min(.98,x)));await p.mouse.down();await move(t);
  await sketch.waitFor({state:'visible',timeout:4000});
  await p.waitForTimeout(165);
  await read(key);
  assert.equal(await p.evaluate(()=>jobs.length),n);
  await p.mouse.up();
  await apply.filter({hasText:/Apply preview|Preview unavailable/}).waitFor({timeout:20000});
  assert.equal(await apply.textContent(),'Apply preview',await status.textContent());
  assert(await sketch.isHidden());
  assert.equal(await p.evaluate(()=>jobs.length),n+1);
 };
 await drag('commerce',.999);
 await drag('wealth',.999);
 await drag('roads',.999);
 if(!probe){
  await drag('density',.5);
  const last=await p.evaluate(()=>jobs.at(-1));
  assert.deepEqual([last.commerce,last.wealth,last.roads],[100,100,100]);
  assert(Math.abs(last.density-50)<2);
  const next=await image();
  await compare.click();assert.notEqual(next,await image());
  await compare.click();assert.equal(next,await image());
  await apply.click();
  for(const k of Object.keys(labels))assert.equal(Number(await studio.locator('#earth-local-'+k).inputValue()),last[k]);
  await studio.locator('#earth-local-close').click();
  await studio.locator('#earth-undo-boundary').click();
  assert.deepEqual(await homes(),original);
  console.log('PASS four pending values, isolated sketches, compare, apply, undo',engine);
 }
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
