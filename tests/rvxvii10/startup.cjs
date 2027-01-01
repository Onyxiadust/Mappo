'use strict';
// Isolate the lower bound of cold worker startup. Use only local editor
// code verified against the current build. No runtime code injection.
const fs=require('node:fs'),previewBrowser=require('../../scripts/development/preview-browser.cjs'),assert=require('node:assert/strict');
const {sha}=require('../rco01/common.cjs');
const [file,engine='chromium',mode]=process.argv.slice(2);
assert(process.argv.length<=4||process.argv.length===5&&mode==='--current');
assert.equal(engine,'chromium');
const pin=mode==='--current'?require('../../scripts/development/current-preview.cjs').currentPreview().reference:require('./reference.json');
assert.equal(sha(fs.readFileSync(file)),pin.sha256);
(async()=>{
 const b=await previewBrowser.launch(engine);
 try{
  const p=await b.newPage({offline:true});
  await p.goto(require('node:url').pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  const times=await p.evaluate(async()=>{
   const url=URL.createObjectURL(new Blob([document.querySelector('script').textContent],{type:'text/javascript'}));
   const workers=[];
   try{
    const times=[];
    for(let i=0;i<2;i++){
     const start=performance.now();
     const worker=new Worker(url,{name:'Mappo Generation Studio'});
     workers.push(worker);
     await new Promise((resolve,reject)=>{
      worker.onmessage=e=>{if(e.data.ready)resolve()};
      worker.onerror=e=>reject(Error(e.message));
     });
     times.push(Math.round(performance.now()-start));
    }
    return times;
   }finally{for(const worker of workers)worker.terminate();URL.revokeObjectURL(url)}
  });
  console.log('Chromium',b.version(),'ready in ms, first and additional isolated worker',times);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
