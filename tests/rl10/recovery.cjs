'use strict';
const fs=require('node:fs'),pw=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const [file,map,engine='firefox']=process.argv.slice(2);
const input=JSON.parse(fs.readFileSync(map)),url=pathToFileURL(file).href;
const sha=s=>createHash('sha256').update(s).digest('hex');
const errors=[];
async function open(c){
 const p=await c.newPage();p.setDefaultTimeout(45000);
 p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 await p.goto(url);await p.waitForFunction(()=>window.Mappo&&!document.getElementById('nw-startup'));
 await panel(p);
 assert(!await p.locator('#nw-recovery-enable').isChecked());
 return p;
}
async function panel(p){
 if(!await p.locator('#nw-settings-panel').isVisible())await p.locator('#nw-settings').click();
 if(!await p.locator('#nw-recovery-enable').isVisible())await p.locator('#nw-backups summary').click();
 await p.locator('#nw-recovery-enable').waitFor();
}
async function wait(p,part){
 try{await p.waitForFunction(part=>document.getElementById('nw-recovery-status').textContent.includes(part),part)}
 catch(e){console.log(await p.locator('#nw-recovery-status').textContent());throw e}
}
const row=p=>p.locator('#nw-recovery-status').textContent();
const read=p=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project);
const load=(p,d)=>p.evaluate(s=>Mappo.world.importArchive({text:s,replace:true})&&true,JSON.stringify(d));
async function db(p,op){
 return p.evaluate(op=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('mappo.local.checkpoints.v1');
  r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{
   const handle=r.result,t=handle.transaction('slots',op?'readwrite':'readonly'),s=t.objectStore('slots');
   const all=s.getAll();
   all.onsuccess=()=>{if(op==='corrupt')s.put('corrupted newest record',1)};
   t.oncomplete=()=>{handle.close();resolve(all.result.map(x=>x.length))};t.onabort=()=>reject(t.error);
  };
 }),op);
}
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 console.log(engine,b.version(),sha(fs.readFileSync(file)));
 const fresh=()=>b.newContext({offline:true,viewport:{width:1366,height:768},deviceScaleFactor:1.25});
 try{
  const c=await fresh();
  let p=await open(c);
  await load(p,input);await panel(p);
  await p.locator('#nw-recovery-enable').check();
  await wait(p,'Local checkpoint saved');
  assert.match(await row(p),/protected by checkpoint 1/);
  const lengths=await db(p);assert(lengths.length===1&&lengths[0]>1048576);
  console.log('PASS accepted large checkpoint',lengths);
  const next=structuredClone(input);next.project.world.name='Second edited map';
  await load(p,next);
  await wait(p,'protected by checkpoint 2');
  assert.equal((await db(p)).length,2);
  console.log('PASS second generation');
  await p.close();p=await open(c);
  await wait(p,'Previous');
  await p.locator('#nw-recovery-consent').check();
  await p.locator('#nw-recovery-previous').click();
  await wait(p,'Previous checkpoint restored');
  assert.deepEqual(await read(p),input.project);
  await panel(p);
  await p.locator('#nw-recovery-consent').check();
  await p.locator('#nw-recovery-restore').click();
  await p.locator('#nw-replace-cancel').click();
  assert.deepEqual(await read(p),input.project);
  await panel(p);
  await p.locator('#nw-recovery-consent').check();
  await p.locator('#nw-recovery-restore').click();
  await p.locator('#nw-replace-discard').click();
  await wait(p,'Latest checkpoint restored');
  assert.deepEqual(await read(p),next.project);
  console.log('PASS reopen, previous, cancel and latest');
  await panel(p);await p.locator('#nw-recovery-consent').check();
  await db(p,'corrupt');await p.locator('#nw-recovery-restore').click();
  await wait(p,'unreadable checkpoint');
  assert.deepEqual(await read(p),next.project);
  await p.close();p=await open(c);await wait(p,'unreadable checkpoint');
  assert(await p.locator('#nw-recovery-previous').isDisabled());
  await p.locator('#nw-recovery-consent').check();await p.locator('#nw-recovery-restore').click();
  await wait(p,'Recovered surviving checkpoint');
  assert.deepEqual(await read(p),input.project);
  console.log('PASS stale restore refusal and damaged-latest fallback');
  await panel(p);
  p.once('dialog',d=>d.dismiss());await p.locator('#nw-recovery-clear').click();
  assert.equal((await db(p)).length,2);
  p.once('dialog',d=>d.accept());await p.locator('#nw-recovery-clear').click();
  await wait(p,'Local checkpoints cleared');assert.deepEqual(await db(p),[]);
  assert.deepEqual(await read(p),input.project);
  console.log('PASS clear confirmation and open map retained');
  await c.close();
  const limited=await fresh();
  await limited.addInitScript(()=>Object.defineProperty(window,'indexedDB',{value:null}));
  p=await open(limited);await p.locator('#nw-recovery-enable').check();await wait(p,'Local checkpoint saved');
  await load(p,input);await wait(p,'Exceeds the 1 MiB');
  assert(await p.locator('#nw-recovery-warning').isVisible());
  assert.deepEqual(await read(p),input.project);
  console.log('PASS limited storage and visible warning');
  await limited.close();
  const upgrade=await fresh();
  p=await open(upgrade);
  const old=await p.evaluate(()=>{
   const text=Mappo.world.exportArchive();
   localStorage.setItem('mappo.native.recovery.v1',text);
   return JSON.parse(text).project;
  });
  await p.close();p=await open(upgrade);
  await wait(p,'checkpoint 0');
  await p.locator('#nw-recovery-enable').check();
  await wait(p,'Existing checkpoints retained');
  assert.deepEqual(await db(p),[]);
  await load(p,input);
  await wait(p,'protected by checkpoint 1');
  const copied=await db(p);assert.equal(copied.length,2);
  console.log('PASS legacy generation retained on first database write',copied);
  await p.evaluate(()=>{
   const put=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(...args){
    if(this.name==='slots')throw new DOMException('Quota test','QuotaExceededError');
    return put.apply(this,args);
   };
  });
  await load(p,next);await wait(p,'Local storage is full');
  assert.deepEqual(await db(p),copied);assert.deepEqual(await read(p),next.project);
  assert(await p.locator('#nw-recovery-warning').isVisible());
  const download=p.waitForEvent('download');
  await p.locator('#nw-recovery-warning button').click();
  const saved=JSON.parse(fs.readFileSync(await (await download).path()));
  assert.deepEqual(saved.project,next.project);
  console.log('PASS failed transaction retained both slots and manual save');
  await p.close();p=await open(upgrade);await wait(p,'Previous');
  await p.locator('#nw-recovery-consent').check();
  await p.locator('#nw-recovery-previous').click();
  await wait(p,'Previous checkpoint restored');
  assert.deepEqual(await read(p),old);
  console.log('PASS pre-versioned checkpoint restored after quota failure');
  await upgrade.close();
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,600),e.stack?.split('\n').slice(-4));process.exitCode=1});
