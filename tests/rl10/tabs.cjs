'use strict';
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),pw=require('playwright');
const {sha}=require('../rco01/common.cjs'),assert=require('node:assert/strict');
const [file,engine='firefox']=process.argv.slice(2);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  console.log(engine,b.version(),sha(fs.readFileSync(file)));
  const c=await b.newContext({offline:true,viewport:{width:1366,height:768}});
  const errors=[];
  async function open(){
   const p=await c.newPage();p.setDefaultTimeout(30000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(file).href);
   await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
   await p.click('#nw-settings');await p.click('#nw-backups summary');
   return p;
  }
  const status=(p,s)=>p.waitForFunction(s=>document.querySelector('#nw-recovery-status').textContent.includes(s),s);
  const a=await open();
  await a.check('#nw-recovery-enable');await status(a,'protected by checkpoint 1');
  const z=await open();await status(z,'Latest recoverable map');
  await z.check('#nw-recovery-consent');
  const change=(p,count)=>p.evaluate(count=>{
   const d=JSON.parse(Mappo.world.exportArchive());
   for(let i=1;i<=count;i++){
    d.project.world.name='World '+i;
    Mappo.world.importArchive({text:JSON.stringify(d),replace:true});
   }
  },count);
  await change(a,6);await status(a,'protected by checkpoint 2');
  await status(z,'World 6');
  assert(!await z.isChecked('#nw-recovery-consent'));
  console.log('PASS burst coalesced and stale approval invalidated in second tab');
  await a.uncheck('#nw-recovery-enable');
  await change(a,2);await a.waitForTimeout(1100);
  assert.match(await a.textContent('#nw-recovery-status'),/World 2.*not protected/);
  await z.check('#nw-recovery-consent');await z.click('#nw-recovery-restore');
  await status(z,'Latest checkpoint restored');
  const name=p=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project.world.name);
  assert.equal(await name(z),'World 6');assert.equal(await name(a),'World 2');
  assert.deepEqual(errors,[]);
  console.log('PASS disabling recovery stops writes and both open worlds stay independent');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
