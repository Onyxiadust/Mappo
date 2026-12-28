'use strict';
// Isolate the lower bound of cold worker startup. Use only local editor
// code verified against the current build. No runtime code injection.
const fs=require('node:fs'),pw=require('playwright'),assert=require('node:assert/strict');
const {sha}=require('../rco01/common.cjs');
const file=process.argv[2];
assert.equal(sha(fs.readFileSync(file)),require('./reference.json').sha256);
(async()=>{
 const b=await pw.firefox.launch();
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
  console.log('Firefox',b.version(),'ready in ms, first and additional isolated worker',times);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
