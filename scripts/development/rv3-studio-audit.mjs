import {SUPPORTED_BROWSERS, chromiumExecutable, browserArgument} from './native-browser-policy.mjs';
// Disposable offline map. Observe the existing worker protocol, including
// draft replacement and undo state after a seed-lock change.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
if(import.meta.main)browserArgument();
const require=createRequire(new URL('./native-browser-deps/package.json',import.meta.url));
const {chromium}=require('playwright');
const url=pathToFileURL(resolve('artifacts/native-preview/mappo-new-world.html'));
const html=createHash('sha256').update(readFileSync(url)).digest('hex');
for(const engine of SUPPORTED_BROWSERS){
 const browser=await chromium.launch(chromiumExecutable(process.env.CHROME_BIN)?
  {executablePath:process.env.CHROME_BIN,args:['--disable-gpu']}:{});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1600,height:945}});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   window.jobs=[];window.terrain=[];
   window.Worker=class extends Worker{
    constructor(...args){
     super(...args);
     this.addEventListener('message',({data})=>{
      const row=jobs.at(-1);
      if(!row)return;
      if(row.kind==='terrain'&&data.result)terrain.push({bands:JSON.stringify(data.result.bands),seed:data.result.recipe.water.seed});
      if(data.stage)row.stages.push(data.stage[0]);
      const plan=(data.result?.city??data.result)?.plan;
      if(plan)row.lake=JSON.stringify(plan.areas.find(a=>a.waterKind==='lake')?.polygons);
     });
    }
    postMessage(packet,...rest){
     const {kind,token}=packet.request;
     jobs.push({kind,token,stages:[]});
     super.postMessage(packet,...rest);
    }
   };
  });
  await page.goto(url.href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const el=id=>page.locator('#earth-'+id),map=el('map');
  await page.locator('#nw-generation-studio').click();
  const ready=()=>el('use').click({trial:true});
  await ready();
  const box=await map.boundingBox();
  const pt=(x,y)=>[box.x+box.width*x,box.y+box.height*y];
  const click=await map.evaluate(c=>{
   const ctx=CanvasRenderingContext2D.prototype,arc=ctx.arc,clear=ctx.clearRect;
   window.handles=[];
   ctx.clearRect=function(...args){
    if(this.canvas.id==='earth-highlight')window.handles=[];
    return clear.apply(this,args);
   };
   ctx.arc=function(x,y,r,...args){
    if(this.canvas.id==='earth-highlight'&&r===10)handles.push([x/c.width,y/c.height]);
    return arc.call(this,x,y,r,...args);
   };
   const scale=Math.min((c.width-64)/1200,(c.height-64)/960);
   return [.5+277.8158563*scale/c.width,.5+368.0029068*scale/c.height];
  });
  await page.mouse.click(...pt(...click));
  const vertex=await page.evaluate(()=>handles.reduce((a,b)=>a[1]<b[1]?a:b));
  const [x,y]=pt(...vertex);
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x+9,y-19,{steps:6});await page.mouse.up();
  await el('message').filter({hasText:/Vertex moved/}).waitFor();
  assert(await el('undo-boundary').isVisible());
  async function change(id,value){
   const before=await page.evaluate(()=>jobs.length);
   await el(id).evaluate((input,v)=>{
    if(v===null)input.click();
    else{input.value=String(v);input.dispatchEvent(new Event('input',{bubbles:true}));}
   },value);
   await ready();
   return page.evaluate(n=>jobs.slice(n).map(({lake,...rest})=>rest),before);
  }
  const edited=await page.evaluate(()=>handles);
  const lock=await change('region-lock',null);
  const undo=await el('undo-boundary').isVisible();
  const lake=await page.evaluate(()=>{
   const original=jobs.find(j=>j.kind==='regional').lake;
   const edit=jobs.find(j=>j.kind==='lake-outline').lake;
   const current=jobs.filter(j=>j.lake).at(-1).lake;
   return {changed:edit!==original,retained:current===edit,restoredOriginal:current===original};
  });
  assert.deepEqual(lock,[]);
  assert(undo&&lake.changed&&lake.retained);
  for(const id of ['lock','water-lock'])assert.deepEqual(await change(id,null),[]);
  for(const id of ['seed','water-seed','region-seed','roll','water-roll','region-roll'])assert(await el(id).isDisabled(),id);
  assert.deepEqual(await page.evaluate(()=>handles),edited);
  async function preset(){
   const [file]=await Promise.all([page.waitForEvent('download'),el('save').click()]);
   const p=JSON.parse(readFileSync(await file.path(),'utf8'));
   assert(p.locked&&p.regionPlan.locked&&p.water.locked);
   return p;
  }
  let warning='';
  page.once('dialog',async d=>{warning=d.message();await d.dismiss();});
  assert.deepEqual(await change('tune-treeDensity',25),[]);
  assert.match(warning,/discard/);
  assert.equal(await el('tune-treeDensity').inputValue(),'0');
  assert.deepEqual(await page.evaluate(()=>handles),edited);
  await el('undo-boundary').click();
  await el('undo-boundary').waitFor({state:'hidden'});
  const token=await page.evaluate(()=>jobs.find(j=>j.kind==='regional').token);
  const results={};
  for(const [id,value] of [['cover',80],['tune-treeDensity',25],['tune-groveSize',-20],['tune-joining',35],['default-woods',null]]){
   const jobs=await change(id,value);
   results[id]=jobs;
   assert.deepEqual(jobs.filter(j=>j.kind==='regional'),[{kind:'regional',token,stages:[85,94]}],JSON.stringify(jobs));
   if(id==='tune-treeDensity')assert.equal((await preset()).adjustments.treeDensity,25);
  }
  assert.equal((await preset()).formatVersion,28);
  const buildings=await change('building-seed',43);
  const stages=buildings[0].stages;
  assert.equal(buildings[0].token,token);
  assert(!stages.includes(12)&&!stages.includes(19)&&stages.includes(47)&&stages.includes(52));
  const restore=await change('building-seed',42);
  assert.deepEqual(restore[0].stages,[79,85,94]);
  assert.equal((await preset()).regionPlan.buildingSeed,42);
  const town=await el('focus').evaluate(input=>{
   input.selectedIndex=input.options.length-1;input.onchange();return input.value;
  });
  assert(Number(town)>0);
  const localChange=await change('population',70);
  assert(localChange[0].stages.includes(12));
  const levels=(await preset()).regionPlan.density;
  assert.equal(levels[town],70);assert.equal(levels[0],100);
  await change('population-reset',null);
  assert.equal((await preset()).regionPlan.density[town],undefined);
  const start=await page.evaluate(()=>jobs.length);
  await el('tune-spacing').evaluate(input=>{
   input.value='25';input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await page.waitForFunction(n=>jobs.slice(n).some(j=>j.stages.includes(12)),start);
  await el('region-lock').evaluate(input=>input.click());
  await ready();
  const spacing=await page.evaluate(n=>jobs.slice(n).map(({lake,...rest})=>rest),start);
  assert.equal(spacing.filter(j=>j.kind==='regional').length,1);
  assert.equal(await el('region-lock').isChecked(),false);
  await change('region-lock',null);
  await preset();
  assert(spacing[0].token!==token&&spacing[0].stages.includes(12));
  await change('water-lock',null);
  const initial=Number(await el('water-seed').inputValue());
  const newSeed=(initial+1)>>>0;
  await change('water-seed',newSeed);
  const check=await page.evaluate(()=>{
   const first=terrain[0],last=terrain.at(-1);
   return {sameLand:first.bands===last.bands,original:first.seed,updated:last.seed,
    changed:jobs.find(j=>j.kind==='terrain').lake!==jobs.filter(j=>j.kind==='terrain').at(-1).lake};
  });
  assert.deepEqual(check,{sameLand:true,original:initial,updated:newSeed,changed:true});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({html,engine,lock,undo,lake,results,buildings,restore,localChange,spacing,check}));
 }finally{await browser.close();}
}
