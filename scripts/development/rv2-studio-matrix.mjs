import {SUPPORTED_BROWSERS, chromiumExecutable} from './native-browser-policy.mjs';
// Load real preset files through the offline Studio, then check the worker's
// final draft independently of the progress bar and enabled Use world button.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {nwEarthPreset} from '../../src/native/earth.js';
import {NW_ARCHITECT_DEFAULTS} from '../../src/native/architecture-rules.js';
import {cases,rv2Recipe} from './rv2-recipes.mjs';
const require=createRequire(new URL('./native-browser-deps/package.json',import.meta.url));
const {chromium}=require('playwright');
const url=pathToFileURL(resolve('artifacts/native-preview/mappo-new-world.html')).href;
const html=createHash('sha256').update(readFileSync(new URL(url))).digest('hex');
const names=process.argv.slice(2);
for(const engine of SUPPORTED_BROWSERS){
 const browser=await chromium.launch(chromiumExecutable(process.env.CHROME_BIN)?
  {executablePath:process.env.CHROME_BIN,args:['--disable-gpu']}:{});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:945},offline:true});
  page.setDefaultTimeout(150000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.workerCount=0;
   window.Worker=class extends Worker{
    constructor(...args){
     super(...args);window.workerCount++;
     this.addEventListener('message',({data})=>{
      const state=window.trial;
      if(!state)return;
      if(data.error)state.error=data.error;
      if(data.stage)state.stages.push(data.stage[0]);
      if(data.result?.summary?.regionPlan)state.city=data.result;
      if(data.image)state.images++;
      if(data.image&&state.city)state.rendered=true;
     });
    }
   };
   requestAnimationFrame(function frame(){
    if(window.trial)trial.frames.push(performance.now());
    requestAnimationFrame(frame);
   });
  });
  await page.goto(url);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  await page.locator('#nw-generation-studio').click();
  const studio=page.locator('#nw-studio'),input=studio.locator('.top input[type=file]');
  await studio.locator('#earth-use').click({trial:true});
  for(const name of names.length?names:Object.keys(cases)){
   const preset=rv2Recipe(name,nwEarthPreset,NW_ARCHITECT_DEFAULTS);
   await input.evaluate(el=>el.addEventListener('change',()=>{
    window.trial={frames:[performance.now()],stages:[],images:0};
   },{capture:true,once:true}));
   await input.setInputFiles({name:name+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))});
   await page.waitForFunction(()=>{
    const root=document.querySelector('#nw-studio').firstElementChild.shadowRoot;
    return trial.error||trial.rendered&&!root.getElementById('earth-use').disabled;
   });
   const record=await page.evaluate(()=>{
    const {frames,stages,city,error,images}=trial;
    window.trial=null;
    if(error)throw Error(error);
    frames.push(performance.now());
    const {areas,roads}=city.plan;
    const root=document.querySelector('#nw-studio').firstElementChild.shadowRoot;
    return {workers:window.workerCount,images,ms:frames.at(-1)-frames[0],frames:frames.length-2,maxGap:Math.max(...frames.slice(1).map((t,i)=>t-frames[i])),
     stages:stages.length,buildings:areas.filter(a=>a.kind==='building').length,
     settlements:areas.filter(a=>a.kind==='settlement').length,roads:roads.length,trees:city.wilderness.instances.length,
     status:root.getElementById('earth-progress-track').getAttribute('aria-valuenow')};
   });
   console.log(JSON.stringify({engine,name,html,...record}));
   assert.equal(record.workers,1);assert.equal(record.images,1);
   assert.equal(record.status,'100');assert(record.stages>2&&record.frames>5);
   assert(record.settlements>0&&record.buildings>=record.settlements);
   assert.deepEqual(errors,[]);
  }
 }finally{await browser.close();}
}
