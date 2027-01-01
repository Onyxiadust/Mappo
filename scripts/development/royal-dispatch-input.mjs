import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// RD-04D. External driver on GitHub Actions only. Both test copies report
// the camera actually presented. No probes enter the distributed HTML.
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync,mkdirSync,appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {setTimeout as wait} from 'node:timers/promises';
import {waters2kInputs} from './royal-waters-2k-browser.mjs';
import {rdAuthorityBuild} from './royal-dispatch-authority.mjs';
const env=process.env,[engine,mode]=process.argv.slice(2);
assert(env.GITHUB_ACTIONS==='true'&&env.GITHUB_REPOSITORY==='Onyxiadust/Mappo'&&
 env.GITHUB_REF==='refs/heads/feature/new-world-native-foundation'&&env.GITHUB_RUN_ID);
assert(SUPPORTED_BROWSERS.includes(engine)&&/^(preview|apply)-(wheel|pan)$/.test(mode));
const [op,input]=mode.split('-'),out='artifacts/rd04d';
mkdirSync(out,{recursive:true});
const log=x=>appendFileSync(out+'/events.jsonl',JSON.stringify(x)+'\n');
const standard=readFileSync('artifacts/native-preview/mappo-new-world.html','utf8'),authority=rdAuthorityBuild(standard);
const hash=s=>createHash('sha256').update(s).digest('hex');
const doc=waters2kInputs().document,city=out+'/city.json',target=doc.project.world.entities.filter(e=>e.kind==='building').at(-1).id;
writeFileSync(city,JSON.stringify(doc));
const browser=await (await import('playwright')).chromium.launch({headless:true});
const meta={engine,mode,version:browser.version(),source:env.GITHUB_SHA,run:env.GITHUB_RUN_ID,
 standard:hash(standard),authority:hash(authority),fixture:hash(JSON.stringify(doc))};
log({phase:'meta',...meta});
const rows=[],faults=[];
async function session(worker,round){
 const build=worker?'authority':'standard',file=out+'/'+build+'-probe.html';
 const anchor=worker?"get('zoom').textContent=camera.zoom.toFixed(2)+' px/m';":"el('nw-zoom').textContent=camera.zoom.toFixed(2)+' px/m';";
 let code=worker?authority:standard;
 assert.equal(code.split(anchor).length,2);
 code=code.replace(anchor,anchor+'window.recordCamera?.(camera,true);');
 if(worker)code=code.replace('settle=setTimeout(paint,120);','settle=setTimeout(paint,120);window.recordCamera?.(camera,false);');
 writeFileSync(file,code);
 const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1,offline:true});
 page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))faults.push(r.url().slice(0,80));});
 let signal;
 await page.exposeFunction('announce',()=>signal());
 await page.addInitScript(()=>{
  window.el=k=>document.getElementById('nw-'+k);
  window.recordCamera=(camera,full)=>{
   window.pose={...camera};
   const r=window.sample;
   if(!r?.trusted)return;
   if(r.input==='wheel'?camera.zoom===r.base.zoom:camera.x===r.base.x)return;
   const mark=k=>{
    if(r[k+'Queued'])return;
    r[k+'Queued']=true;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{r[k]=Date.now();}));
   };
   mark('first');
   if(full){r.final={...camera};mark('settled');}
  };
  for(const name of ['pointermove','wheel'])window.addEventListener(name,e=>{
   const r=window.sample;
   if(r&&e.isTrusted&&(r.input==='pan'?name==='pointermove'&&e.buttons===4:name==='wheel'))r.trusted=Date.now();
  },true);
 });
 const ready=async k=>{
  await page.waitForFunction(({worker,k})=>{
   if(worker&&el('status').dataset.phase==='failed')throw Error(el('status').textContent);
   if(worker&&el('status').dataset.phase!=='ready')return false;
   return k==='preview'?!el('apply').disabled:el('apply').disabled;
  },{worker,k},{timeout:15000});
 };
 const click=async k=>{await page.evaluate(k=>el(k).click(),k);await ready(k);};
 try{
  await page.goto(pathToFileURL(resolve(file)).href);
  if(worker){await page.setInputFiles('#nw-open',city);await ready('open');}
  else{
   await page.waitForFunction(()=>el('status').textContent==='Native city generated');
   await page.evaluate(text=>{
    Mappo.world.importArchive({text,replace:true});el('tool-select').click();
    if(el('all-controls').getAttribute('aria-expanded')!=='true')el('all-controls').click();
    for(const k of ['adaptive','reconstruct','access-repair','allow-access-loss'])if(el(k).checked)el(k).click();
   },JSON.stringify(doc));
  }
  await page.evaluate(target=>{
   if(el('unified').checked)el('unified').click();
   el('entity').value=target;el('entity').dispatchEvent(new Event('change',{bubbles:true}));
   el('dx').value='0';el('dy').value='0.25';el('fit').click();
  },target);
  const box=await page.locator('#nw-map').boundingBox(),x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
  await page.mouse.move(x,y);
  for(let i=0;i<10;i++){
   log({phase:'start',build,round,i});
   await page.evaluate(()=>{window.sample=null;el('fit').click();});
   if(op==='apply')await click('preview');
   await wait(250);
   const ack=new Promise(resolve=>{signal=resolve;});
   const job=page.evaluate(({op,input})=>{
    if(!window.pose||el(op).disabled)throw Error(op+' unavailable '+el('status').textContent);
    window.sample={input,base:window.pose,start:Date.now()};
    window.announce();el(op).click();
   },{op,input});
   await Promise.race([ack,job.then(()=>ack)]);
   await wait(45);
   const sent=Date.now();
   if(input==='wheel')await page.mouse.wheel(0,-48);
   else{
    await page.mouse.down({button:'middle'});
    await page.mouse.move(x+34,y+16);await page.mouse.up({button:'middle'});
   }
   await job;await ready(op);
   await page.waitForFunction(()=>sample.settled&&sample.first,null,{timeout:8000});
   const r=await page.evaluate(()=>({...sample,history:window.Mappo?Mappo.edit.history():JSON.parse(el('history').dataset.value),
    effects:el('effects').textContent}));
   assert.equal(r.history.undo,op==='apply'?1:0);
   if(op==='preview')assert(r.effects.includes(target));
   assert(r.trusted>=sent-5&&r.first>=r.trusted&&r.settled>=r.first);
   const row={phase:'response',build,round,i,sent,...r,offset:sent-r.start,delay:r.first-sent,redraw:r.settled-sent};
   log(row);rows.push(row);
   await click(op==='apply'?'undo':'cancel');
   if(input==='pan')await page.mouse.move(x,y);
  }
 }catch(e){
  log({phase:'error',message:e.message.slice(0,300),faults,state:await page.evaluate(()=>[el('status').textContent,window.sample]).catch(()=>null)});
  throw e;
 }finally{await page.close();}
}
try{
 for(const [round,order] of [[0,[true,false]],[1,[false,true]]])for(const worker of order)await session(worker,round);
 assert.deepEqual(faults,[]);assert.equal(rows.length,40);
 const stats={};
 for(const build of ['standard','authority']){
  const group=rows.filter(x=>x.build===build);
  const p=k=>group.map(x=>x[k]).sort((a,b)=>a-b)[18];
  stats[build]={n:group.length,response95:p('delay'),redraw95:p('redraw'),offset95:p('offset')};
 }
 console.log(JSON.stringify(stats));writeFileSync(out+'/summary.json',JSON.stringify({...meta,stats}));
}finally{await browser.close();}
