'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [file,engine='firefox']=process.argv.slice(2);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 console.log(engine,b.version(),sha(fs.readFileSync(file)));
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:720},deviceScaleFactor:1.25});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  const guide=p.locator('#nw-guide-panel'),open=p.locator('#nw-guide');
  for(const [width,height] of [[1280,720],[3440,1440],[1024,640],[800,600],[540,480],[390,560]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(250);
   const visible=await p.evaluate(()=>['nw-file','nw-guide','nw-generation-studio','nw-settings'].map(id=>{
    const el=document.getElementById(id),r=el.getBoundingClientRect();
    return r.left>=0&&r.right<=innerWidth+1&&r.height>=24&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }));
   assert(visible.every(Boolean),'header at '+width+' '+visible);
   await open.click();await guide.waitFor();
   const info=await guide.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return {inView:r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,overflow:el.scrollWidth-el.clientWidth,vertical:el.scrollHeight-el.clientHeight};
   });
   assert(info.inView&&info.overflow<=1,JSON.stringify(info));
   if(height>=720)assert(info.vertical<=1);
   await guide.locator('p').last().scrollIntoViewIfNeeded();
   await p.click('#nw-guide-close',{timeout:4000});
   assert(!await guide.isVisible());
   console.log('PASS',width,height,info);
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,500));process.exitCode=1});
