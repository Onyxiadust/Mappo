const pw=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url'),assert=require('assert/strict');
const {sha}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2);
assert.equal(sha(fs.readFileSync(file)),require('./reference.json').sha256);
const key='mappo.royal-watch.v1';
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1366,height:768},acceptDownloads:true});
 p.setDefaultTimeout(18000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 const ready=async()=>{await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-lag-enabled')&&document.querySelector('#nw-map').dataset.rwMotion==='false');await frame()};
 const frame=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 const settings=async()=>{
  if(!await p.locator('#nw-settings-panel:popover-open').count())await p.click('#nw-settings');
  if(!await p.locator('#nw-lag[open]').count())await p.click('#nw-lag summary');
 };
 const read=async()=>{
  await settings();const download=p.waitForEvent('download');await p.click('#nw-lag-export');
  const d=await download;assert(d.suggestedFilename().endsWith('.json'));
  const raw=fs.readFileSync(await d.path(),'utf8');
  assert(!/SecretHouse|High Pass|e:f6b0|file:\/\/|\.html|worldId|targetId|\bseed\b/.test(raw));
  const data=JSON.parse(raw);assert.equal(data.build,'RDENSITY-01');
  return data;
 };
 const stall=async ms=>{await p.evaluate(n=>{const stop=performance.now()+n;while(performance.now()<stop){}},ms);await frame()};
 await p.goto(pathToFileURL(file).href);await ready();await settings();
 assert(await p.isChecked('#nw-lag-enabled'));assert.equal(await p.inputValue('#nw-lag-threshold'),'50');
 await p.fill('#nw-lag-threshold','85');await p.press('#nw-lag-threshold','Tab');
 await p.check('#nw-lag-intensive');await p.click('#nw-lag-clear');
 await p.evaluate(()=>document.querySelector('#nw-settings-panel').hidePopover());await frame();
 await stall(140);
 const one=await read();assert.equal(one.settings.thresholdMs,85);
 assert(one.incidents.some(r=>r.durationMs>=135&&r.unaccountedMs>=120));
 console.log(engine,b.version(),'PASS uninstrumented stall, file export and threshold');
 await p.evaluate(()=>document.querySelector('#nw-settings-panel').hidePopover());
 await p.setViewportSize({width:1920,height:1080});await ready();
 await p.evaluate(()=>{
  const map=JSON.parse(Mappo.world.exportArchive());
  const id=map.project.world.entities.find(e=>e.kind==='building').id;
  const e=Mappo.edit,r=e.preview({operation:'building-label',targetId:id,label:'SecretHouse'});
  e.apply(r.reviewId,[id]);e.undo();e.redo();
  const end=performance.now()+110;while(performance.now()<end){}
 });
 await frame();
 await p.setViewportSize({width:2560,height:800});await ready();
 await p.evaluate(()=>{
  const doc=JSON.parse(Mappo.world.exportArchive());doc.workspace.view.camera={x:138,y:102,zoom:14};
  Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
  const end=performance.now()+110;while(performance.now()<end){}
 });
 await frame();await p.mouse.move(980,400);await p.mouse.wheel(0,-120);await frame();
 const data=await read(),rows=data.incidents;
 const times=Object.assign({},...rows.map(r=>r.selfMs)),cache=Object.assign({},...rows.map(r=>r.cache));
 const acts=new Set(rows.flatMap(r=>r.recent.map(a=>a.action)));
 console.log('Measured phases',Object.keys(times).join(','),'cache',Object.keys(cache).join(','),'actions',[...acts].join(','));
 for(const k of ['review','transaction','undo','redo','open','scene','presentation','labels','overlays'])assert(k in times,k);
 assert(acts.has('label'));assert(rows.some(r=>r.trace.length>0&&r.map.entities>0&&r.map.visibleAreas>0));
 for(const r of rows)assert(Math.abs(r.durationMs-Object.values(r.selfMs).reduce((a,v)=>a+v,0)-r.unaccountedMs)<.3);
 assert(Object.keys(cache).length);
 const saved=rows.find(r=>r.trace.length>0);
 await p.reload();await ready();
 const restored=await read();assert.deepEqual(restored.incidents.find(r=>r.index===saved.index),saved);
 await p.uncheck('#nw-lag-enabled');await p.click('#nw-lag-clear');await stall(130);
 assert.equal((await read()).incidents.length,0);await p.reload();await ready();
 const off=await read();assert.equal(off.settings.enabled,false);assert.equal(off.incidents.length,0);
 assert.equal(await p.evaluate(k=>Object.keys(localStorage).filter(x=>x.startsWith(k+'.')).length,key),0);
 await p.check('#nw-lag-enabled');await p.uncheck('#nw-lag-intensive');
 await stall(125);assert((await read()).incidents.some(r=>!r.intensive&&r.trace.length===0));
 assert.deepEqual(errors,[]);
 console.log(engine,'PASS label, undo, redo, import, cache, exclusive times, privacy, recovery, clear, disable, re-enable');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
