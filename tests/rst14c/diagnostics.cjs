'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {launch}=require('./browser.cjs');
assert([3,4].includes(process.argv.length));
const [file,engine='chromium']=process.argv.slice(2);
(async()=>{
 const {browser:b,milestone}=await launch(engine,file);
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
   assert.equal(data.alpha.environment.browser,'Chromium');
   assert.equal(data.alpha.environment.major,Number(b.version().split('.')[0]));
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
  for(const row of data.incidents){
   assert.equal(row.browser,'Chromium');
   assert.equal(row.major,data.alpha.environment.major);
   assert.notEqual(row.render.camera,'layer');
   assert(!Object.hasOwn(row.selfMs,'camera-layer'));
   assert(!Object.hasOwn(row.cache,'cameraLayer'));
  }
  await click('report-bug');
  assert((await id('bug').locator('.share strong').innerText()).includes(milestone));
  assert.equal(await id('bug-download').innerText(),'Download report');
  await id('bug-actual').fill('Example');
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
  await click('bug-copy');await id('bug-manual').waitFor();
  assert((await id('bug-manual').inputValue()).includes(milestone));
  assert.equal((await download('bug-download')).feedback.actual,'Example');
  await click('bug-close');

  // Browser names and old camera counters survive as data on recovered
  // incidents. Unknown fields and invalid records must stay out of reports.
  const builds=['RST-14C','RL-17','RL-16','RL-15','RL-14','RGS-02','RGS-01','RFOR-01','RBAR-01','RVXII-10','RVXI-10','RVX-10','RVIX-10','RVVIII-10','RVVII-10','RVVI-09','RVV-08','RWATCH-04'];
  const old={...data.incidents[0],build:'RST-14C',browser:'Firefox',major:143,
   render:{camera:'layer',custom:'private-marker'},cache:{cameraLayer:6,custom:2},
   selfMs:{'camera-layer':11.25,custom:2},private:'private-marker',
   trace:[{phase:'camera-layer',startMs:1,selfMs:11.25},{phase:'custom',startMs:2,selfMs:2}]};
  const valid=[old,...builds.slice(1).map(build=>({...data.incidents[0],build}))];
  const invalid=[{...old,build:'Unknown'},{...old,browser:'Unknown'},{...old,major:-1},
   {...old,trace:Array(97).fill(old.trace[0])}];
  await p.addInitScript(rows=>{
   if(location.search!=='?fixtures')return;
   const key='mappo.royal-watch.v1';
   localStorage.setItem(key,JSON.stringify({enabled:false,intensive:false,threshold:50,bins:[0,0,0,0,0,0],total:rows.length}));
   const records=rows.map((row,index)=>({...row,index}));
   for(let i=0;i<records.length;i+=20)localStorage.setItem(key+'.'+i/20,JSON.stringify(records.slice(i,i+20)));
  },[...valid,...invalid]);
  await p.goto(pathToFileURL(file).href+'?fixtures');await ready();await diagnostics();
  const restored=await download('lag-export');
  assert.deepEqual(restored.incidents.map(r=>r.build),builds);
  const [first]=restored.incidents;
  assert.equal(first.browser,old.browser);
  assert.equal(first.major,old.major);
  assert.deepEqual(first.render,{camera:'layer'});
  assert.deepEqual(first.cache,{cameraLayer:6});
  assert.deepEqual(first.selfMs,{'camera-layer':11.25});
  assert.deepEqual(first.trace,[old.trace[0]]);
  assert(!JSON.stringify(restored).includes('private-marker'));
  await click('lag-clear');
  assert.deepEqual(await p.evaluate(()=>[0,1].map(i=>localStorage.getItem('mappo.royal-watch.v1.'+i))),[null,null]);
  await p.goto(pathToFileURL(file).href);await ready();await diagnostics();
  assert.equal((await download('lag-export')).incidents.length,0);
  assert.deepEqual(faults,[]);
  console.log('PASS',engine,milestone,'file heading, build identity, report defaults, historical incidents and clearing');
 }finally{await b.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
