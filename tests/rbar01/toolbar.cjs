'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2);
assert.equal(sha(fs.readFileSync(file)),require('./reference.json').sha256);
(async()=>{
 const browser=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:860}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  for(const width of [1440,900,520,390,1366]){
   await p.setViewportSize({width,height:860});
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
   const bar=await p.evaluate(()=>{
    const row=document.querySelector('header .nw-document');
    const visible=Array.from(row.querySelectorAll(':scope > button')).filter(e=>e.getClientRects().length);
    return {ids:visible.map(e=>e.id),removed:document.querySelectorAll('#nw-png-open,#nw-inspector-toggle').length,
     clipped:visible.some((e,i)=>e.getBoundingClientRect().right>innerWidth||i&&e.getBoundingClientRect().left<visible[i-1].getBoundingClientRect().right),
     title:document.querySelector('#nw-map-name').parentElement===row};
   });
   console.log(engine,width,bar);
   assert.equal(bar.removed,0);assert(bar.title);assert(!bar.clipped);
   assert.deepEqual(bar.ids,['nw-file',...width>540?['nw-save']:[],'nw-undo','nw-redo','nw-generation-studio','nw-settings']);
  }
  await p.click('#nw-file');
  assert.deepEqual(await p.locator('#nw-file-panel button').allTextContents(),['Open map…','Save map','Export PNG…']);
  await p.click('#nw-file-png-open');await p.waitForSelector('#nw-png-dialog[open]');
  await p.keyboard.press('Escape');
  for(const mode of ['water','bridge']){
   await p.evaluate(mode=>document.querySelector('#nw-'+mode+'-toggle').click(),mode);
   assert.equal(await p.locator('#nw-editor-card').getAttribute('data-mode'),mode);
   await p.click('#nw-card-close',{timeout:4000});
  }
  await p.click('#nw-settings');await p.waitForSelector('#nw-settings-panel:popover-open');
  assert.deepEqual(errors,[]);
  console.log('PASS toolbar removal, order, responsive widths, original File actions, water, bridges and settings');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
