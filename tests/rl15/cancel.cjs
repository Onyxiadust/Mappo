'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [file,engine='firefox']=process.argv.slice(2);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  console.log(engine,b.version(),sha(fs.readFileSync(file)));
  const p=await b.newPage({offline:true,viewport:{width:1100,height:720}});
  p.setDefaultTimeout(10000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  const state=()=>p.evaluate(()=>JSON.stringify([JSON.parse(Mappo.world.exportArchive()).project,Mappo.edit.history()]));
  const original=await state();
  const choose=async()=>{
   await p.click('#nw-file');await p.click('#nw-file-samples');
   await p.locator('#nw-samples section button').first().press('Enter');
  };
  await p.evaluate(()=>{
   const read=Response.prototype.arrayBuffer;
   Response.prototype.arrayBuffer=async function(){
    Response.prototype.arrayBuffer=read;
    const bytes=await read.call(this);
    await new Promise(resolve=>{window.finishRead=resolve;});
    return bytes;
   };
  });
  await choose();await p.waitForFunction(()=>!!window.finishRead);
  await p.keyboard.press('Escape');await p.locator('#nw-samples').waitFor({state:'hidden'});
  await p.evaluate(async()=>{window.finishRead();await new Promise(r=>setTimeout(r,0));});
  assert.deepEqual(await state(),original);
  await p.evaluate(()=>{window.DecompressionStream=undefined;});
  await choose();await p.locator('#nw-samples output').filter({hasText:'Examples folder'}).waitFor();
  await p.getByRole('button',{name:'Close sample worlds'}).click();
  assert.deepEqual(await state(),original);assert.deepEqual(errors,[]);
  console.log('PASS cancelled delayed read and missing decoder leave map and history unchanged');
 }finally{await b.close();}
})().catch(error=>{console.error(error.message.slice(0,500));process.exitCode=1;});
