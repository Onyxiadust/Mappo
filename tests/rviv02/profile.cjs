// Diagnostic sampling only. Never mix this run with scored timings.
'use strict';
const previewBrowser=require('../../scripts/development/preview-browser.cjs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{opened}=require('../rco01/common.cjs');
const [file]=process.argv.slice(2),pin=require('./reference.json').sha256;
assert.equal(opened(file).sha256,pin);
(async()=>{
 const browser=await previewBrowser.launch('chromium');
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1280,height:800}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  p.setDefaultTimeout(135000);await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  const text=JSON.stringify(require('../rrs/fixtures/Westmarch-RV5-06.mappo.json'));
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},text);
  const c=await p.context().newCDPSession(p);
  await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:450});
  for(const operation of ['building-label','building-height']){
   await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwReady==='true');
   await p.evaluate(operation=>{
    const {world:w,edit:e}=Mappo,b=w.getEntities('building').find(b=>!b.payload.label),targetId=b.id;
    const q=operation==='building-label'?{operation,targetId,label:'Market'}:
     {operation,targetId,height:b.payload.height===11?12:11};
    const r=e.preview(q,e.vertexReference());e.apply(r.reviewId,[targetId]);
   },operation);
   await c.send('Profiler.start');
   await p.evaluate(()=>{for(let i=0;i<3;i++){Mappo.edit.undo();Mappo.edit.redo()}});
   const {profile:v}=await c.send('Profiler.stop');
   const parent={},name={};
   for(const n of v.nodes){
    name[n.id]=n.callFrame.functionName||'(anonymous)';
    for(const ch of n.children||[])parent[ch]=n.id;
   }
   const stacks=new Map(),counts={};
   for(const id of v.samples){
    const a=[];for(let j=id;j;j=parent[j])a.push(name[j]);
    const k=a.reverse().join(' > ');stacks.set(k,(stacks.get(k)||0)+1);
    const phase=a.includes('nwHistoryMatchesBytes')||a.includes('nwUnpackHistoryBytes')||a.includes('matches')?'manifest':
     a.includes('nwRenderPlan')?'plan':a.includes('historyProof')?'proof':
     a.includes('replayEntry')?'otherEngine':a.includes('finishAccepted')?'presentation':'other';
    counts[phase]=(counts[phase]||0)+1;
   }
   console.log(JSON.stringify({pin,operation,version:browser.version(),counts,samples:v.samples.length,stacks:[...stacks]}));
  }
  await c.detach();assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
