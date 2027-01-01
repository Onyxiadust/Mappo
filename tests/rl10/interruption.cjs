'use strict';
// Abruptly stop only the renderer owned by a temporary offline test context.
// Do not connect to a running browser or reuse a user's profile.
const fs=require('node:fs'),assert=require('node:assert/strict'),previewBrowser=require('../../scripts/development/preview-browser.cjs');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [file,fixture]=process.argv.slice(2),data=JSON.parse(fs.readFileSync(fixture));
(async()=>{
 const browser=await previewBrowser.launch('chromium');
 try{
  console.log('Chromium renderer interruption',browser.version(),sha(fs.readFileSync(file)));
  const c=await browser.newContext({offline:true,viewport:{width:1366,height:768}});
  const open=async()=>{
   const p=await c.newPage();
   p.setDefaultTimeout(45000);
   await p.goto(pathToFileURL(file).href);
   await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
   return p;
  };
  const panel=async p=>{
   await p.click('#nw-settings');await p.click('#nw-backups summary');
  };
  const p=await open();
  await p.evaluate(d=>!!Mappo.world.importArchive({text:JSON.stringify(d),replace:true}),data);
  await panel(p);
  await p.check('#nw-recovery-enable');
  await p.waitForFunction(()=>document.querySelector('#nw-recovery-status').textContent.includes('protected by checkpoint 1'));
  const session=await c.newCDPSession(p),crash=p.waitForEvent('crash');
  session.send('Page.crash').catch(()=>{});
  await crash;
  console.log('PASS confirmed test renderer stopped after verified checkpoint');
  const q=await open();
  await panel(q);
  assert(!await q.isChecked('#nw-recovery-enable'));
  await q.waitForFunction(()=>document.querySelector('#nw-recovery-status').textContent.includes('Latest recoverable map'));
  await q.check('#nw-recovery-consent');await q.click('#nw-recovery-restore');
  await q.waitForFunction(()=>document.querySelector('#nw-recovery-status').textContent.includes('Latest checkpoint restored'));
  const result=await q.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project);
  assert.deepEqual(result,data.project);
  console.log('PASS complete accepted project restored in a new tab',result.world.entities.length,'entities');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,500));process.exitCode=1});
