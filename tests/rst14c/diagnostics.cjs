'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file]=process.argv.slice(2);
const {milestone}=require('../current-preview.json');
const pin=require('../'+milestone.toLowerCase().replace('-','')+'/reference.json');
(async()=>{
 assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),pin.sha256);
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}}),faults=[];
  p.setDefaultTimeout(15000);
  p.on('pageerror',e=>faults.push(e.message));
  const id=k=>p.locator('#nw-'+k),click=k=>id(k).click();
  const ready=()=>p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const project=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project);
  async function diagnostics(){
   await click('settings');
   if(!await id('lag').evaluate(e=>e.open))await p.click('#nw-lag summary');
  }
  async function download(key){
   const wait=p.waitForEvent('download');await click(key);
   const data=JSON.parse(fs.readFileSync(await (await wait).path()));
   assert.equal(data.format,'MappoStudio.RoyalWatch.1');
   assert.equal(data.build,milestone);
   assert.match(data.alpha.scriptSha256,/^[0-9a-f]{64}$/);
   for(const field of ['archive','reproduction','failedActions'])assert(!Object.hasOwn(data,field));
   return data;
  }
  await p.goto(pathToFileURL(file).href);await ready();
  const before=await project();
  await id('open').setInputFiles({name:'broken.mappo.json',mimeType:'application/json',buffer:Buffer.from('{')});
  await p.waitForFunction(()=>document.querySelector('#nw-review-state').textContent==='File operation stopped');
  assert.deepEqual(await project(),before);
  await click('cancel');
  await diagnostics();
  assert.match(await id('lag-status').innerText(),/saved in this browser.*timestamps and recent action names.*earlier sessions.*Clear/);
  assert((await id('lag').locator('.share strong').innerText()).includes(milestone));
  await click('lag-clear');
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
   const start=performance.now();while(performance.now()-start<100){}
   requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()));
  })));
  const data=await download('lag-export');
  assert(!data.feedback&&data.incidents.length>0&&data.incidents.every(row=>row.build===milestone));
  await click('report-bug');
  assert((await id('bug').locator('.share strong').innerText()).includes(milestone));
  assert.equal(await id('bug-download').innerText(),'Download report');
  await id('bug-actual').fill('Example');
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
  await click('bug-copy');await id('bug-manual').waitFor();
  assert((await id('bug-manual').inputValue()).includes(milestone));
  assert.equal((await download('bug-download')).feedback.actual,'Example');
  await click('bug-close');

  // Seed the same storage blocks used by older builds, including an unknown identifier.
  const builds=['RL-17','RL-16','RL-15','RL-14','RGS-02','RGS-01','RFOR-01','RBAR-01','RVXII-10','RVXI-10','RVX-10','RVIX-10','RVVIII-10','RVVII-10','RVVI-09','RVV-08','RWATCH-04'];
  await p.addInitScript(({row,builds})=>{
   if(location.search!=='?fixtures')return;
   const key='mappo.royal-watch.v1';
   localStorage.setItem(key,JSON.stringify({enabled:false,intensive:false,threshold:50,bins:[0,0,0,0,0,0],total:builds.length}));
   localStorage.setItem(key+'.0',JSON.stringify(builds.map((build,index)=>({...row,index,build}))));
  },{row:data.incidents[0],builds:[...builds,'Unknown']});
  await p.goto(pathToFileURL(file).href+'?fixtures');await ready();await diagnostics();
  assert.deepEqual((await download('lag-export')).incidents.map(r=>r.build),builds);
  await click('lag-clear');assert.equal(await p.evaluate(()=>localStorage.getItem('mappo.royal-watch.v1.0')),null);await p.goto(pathToFileURL(file).href);await ready();await diagnostics();
  assert.equal((await download('lag-export')).incidents.length,0);
  assert.deepEqual(faults,[]);
  console.log('PASS',milestone,'file heading, build identity, report defaults, historical incidents and clearing');
 }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
