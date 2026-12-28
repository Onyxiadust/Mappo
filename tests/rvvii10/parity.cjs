'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,prior,file]=process.argv.slice(2);
(async()=>{
 const browser=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 async function inspect(html,reference){
  assert.equal(sha(fs.readFileSync(html)),reference.sha256);
  const p=await browser.newPage({offline:true,viewport:{width:1364,height:998},deviceScaleFactor:1.25,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(html).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  await p.evaluate(()=>{
   const doc=JSON.parse(Mappo.world.exportArchive());
   doc.workspace.view.camera={x:-19,y:-31,zoom:7.6};
   Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
   document.querySelector('#nw-nudge-step').value='0.1';
  });
  const pixels=async()=>{
   await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwMotion==='false');
   return p.evaluate(()=>{
    const map=document.querySelector('#nw-map'),c=map.getContext('2d');
    const u=new Uint32Array(c.getImageData(0,0,map.width,map.height).data.buffer);
    let h=2166136261;for(const x of u)h=Math.imul(h^x,16777619);
    return [h,document.querySelector('#nw-zoom').textContent];
   });
  };
  const box=await p.locator('#nw-map').boundingBox();
  await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
  const initial=await pixels();
  await p.keyboard.press('ArrowRight');
  await p.waitForFunction(()=>!document.querySelector('#nw-apply').disabled);
  const preview=await pixels();assert.notDeepEqual(initial,preview);
  await p.keyboard.press('e');
  await p.waitForFunction(()=>document.querySelector('#nw-apply').disabled);
  const applied=await pixels();
  const entities=sha(await p.evaluate(()=>JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world.entities)));
  await p.evaluate(()=>Mappo.edit.undo());
  const undo=await pixels();
  await p.waitForTimeout(600);
  for(let i=0;i<4;i++)await p.mouse.wheel(0,-120);
  await p.waitForTimeout(1300);
  const zoom=await pixels();assert.notEqual(zoom[1],initial[1]);
  assert.deepEqual(errors,[]);await p.close();
  const result={initial,preview,applied,undo,zoom,entities};
  console.log(engine,reference.milestone,result);
  return result;
 }
 try{
  const before=await inspect(prior,require('../rvvi09/reference.json'));
  const after=await inspect(file,require('./reference.json'));
  assert.deepEqual(after,before);
  console.log(engine,'PASS matched camera, reviewed and accepted pixels, world, undo and zoom');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
