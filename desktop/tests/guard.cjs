'use strict';
// Test-only host. The packaged renderer has no test bridge.
const {app,dialog,BrowserWindow}=require('electron');
const assert=require('node:assert/strict'),path=require('node:path');
const [archive,folder]=process.platform==='win32'?process.argv.slice(-3):process.argv.slice(-1);
const fs=require('node:fs');
if(process.platform==='win32'){
 const profile=path.join(folder,'profile');
 fs.mkdirSync(profile,{recursive:true});app.setPath('appData',profile);
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let opened=0;const queue=[],observed=[],errors=[];
function fail(err){console.error('FAIL',err.stack||err);app.exit(1)}
setTimeout(()=>fail(Error('Timed out')),60000);
dialog.showErrorBox=(title,message)=>fail(Error(title+' '+message));
dialog.showMessageBoxSync=(_win,o)=>{
 const [title,response]=queue.shift()||[];
 observed.push(o.title);
 if(o.title!==title)errors.push(o.title);
 return response??0;
};
dialog.showMessageBox=async(_win,o)=>{observed.push(o.title);return {response:0}};
app.on('browser-window-created',(_,win)=>{
 ++opened;
 const page=win.webContents;
 const run=s=>page.executeJavaScript(s,true);
 const until=async f=>{for(let i=0;i<150;i++){if(await f())return;await sleep(80)}throw Error('Timeout '+f)};
 const ready=()=>until(()=>run('!!window.Mappo&&!document.querySelector("#nw-startup")'));
 const get=()=>run('JSON.parse(Mappo.world.exportArchive()).project');
 // Exercise the real listeners beyond Chromium's native unload deadline,
 // without a debugger or a change to the packaged editor.
 async function slowStay(leave){
  await run(`window.addEventListener('beforeunload',()=>{
   const end=performance.now()+850;
   while(performance.now()<end){}
  },{once:true});true`);
  const n=observed.length,start=performance.now();
  queue.push(['Unsaved work',0]);leave();
  await until(()=>observed.length>n);
  assert(performance.now()-start>=800);
  await sleep(300);
  assert(!win.isDestroyed());assert.deepEqual(observed.slice(n),['Unsaved work']);
 }
 const home='mappo://editor/index.html';
 const test=async()=>{
  await ready();const base=await get();
  const prefs=page.getLastWebPreferences();
  assert(prefs.sandbox&&prefs.contextIsolation&&prefs.webSecurity&&!prefs.devTools&&!prefs.nodeIntegration&&!prefs.nodeIntegrationInWorker&&!prefs.nodeIntegrationInSubFrames&&!prefs.webviewTag);
  assert.deepEqual(await run('Object.keys(window.mappoFiles).sort()'),['bind','desktopReport','exportAsset','importAsset','open','recent','save','timing']);
  assert.deepEqual(await run('[typeof ipcRenderer,typeof mappoFiles.readFile,typeof mappoFiles.writeFile]'),['undefined','undefined','undefined']);
  assert.deepEqual(await run('[typeof process,typeof require,typeof module,typeof Buffer,location.origin]'),['undefined','undefined','undefined','undefined','mappo://editor']);
  const res=await run('navigator.permissions.query({name:"geolocation"}).then(r=>r.state)');
  assert.equal(res,'denied');
  console.log('PASS isolated renderer, permission denial and isolated preload');
  await run('window.open("about:blank");location.href="mappo://editor/other";true');
  await sleep(200);assert.equal(page.getURL(),home);assert.equal(opened,1);
  app.emit('second-instance',{},['ignored','about:blank'],'/nonexistent',{});
  await sleep(100);assert.equal(opened,1);assert.deepEqual(await get(),base);
  console.log('PASS window creation and navigation refused, second launch signal retained project');
  await run('(()=>{const id=JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.kind==="building").id;const r=Mappo.edit.preview({operation:"building-label",targetId:id,label:"RST-04"});Mappo.edit.apply(r.reviewId,[id]);return true})()');
  const edited=await get();assert.notDeepEqual(edited,base);
  for(const keyCode of ['F5','R']){
   for(const type of ['keyDown','keyUp'])page.sendInputEvent({type,keyCode,modifiers:keyCode==='R'?['control']:[]});
  }
  await sleep(250);assert.deepEqual(observed,[]);assert.deepEqual(await get(),edited);
  await slowStay(()=>app.quit());assert.deepEqual(await get(),edited);
  console.log('PASS reload shortcuts protected and Quit → Stay retained unsaved change');
  await run('document.querySelector("#nw-generation-studio").click();true');
  const file='((function find(r){return r.querySelector("#earth-file")||[...r.querySelectorAll("*")].map(t=>t.shadowRoot).filter(Boolean).map(find).find(Boolean)})(document))';
  await until(()=>run('!!'+file));
  const fixture=require('./seed.json');fixture.width=360;fixture.height=300;fixture.regionPlan.count=6;
  const target={...fixture,formatVersion:32,characterBase:28,settlementCharacter:{seed:456,locked:true}};
  await run('(()=>{const file='+file+';const dt=new DataTransfer();dt.items.add(new File(['+JSON.stringify(JSON.stringify(target))+'],"draft.mountain.json",{type:"application/json"}));file.files=dt.files;file.dispatchEvent(new Event("change",{bubbles:true}));return true})()');
  await until(()=>run('!'+file+'.getRootNode().getElementById("earth-use").disabled'));
  await slowStay(()=>win.close());assert.deepEqual(await get(),edited);
  assert(await run('document.querySelector("#nw-studio").open'));
  assert.deepEqual(observed,['Unsaved work','Unsaved work']);
  console.log('PASS simultaneous draft and editor change prompted once and Stay preserved both');
  await until(()=>run('document.querySelector("#nw-recovery-status").textContent.includes("Local checkpoint saved")'));
  // Terminate this disposable renderer through Electron's lifecycle test API.
  const reloaded=new Promise(r=>page.once('did-finish-load',r));
  queue.push(['Editor stopped',0]);page.forcefullyCrashRenderer();await reloaded;await ready();
  assert.deepEqual(observed,['Unsaved work','Unsaved work','Editor stopped']);
  assert.deepEqual(errors,[]);assert.equal(queue.length,0);
  assert.equal(page.getURL(),home);assert.equal((await get()).world.name,'High Pass');
  assert.equal(BrowserWindow.getAllWindows().length,1);
  console.log('PASS renderer loss, explicit reopen and one verified editor');
  await until(()=>run('!!document.querySelector("#nw-resume")'));
  await run('document.querySelector("#nw-resume button").click()');
  await run('document.querySelector("#nw-recovery-consent").click();document.querySelector("#nw-recovery-restore").click()');
  await until(()=>run('document.querySelector("#nw-recovery-status").textContent.includes("Latest checkpoint restored")'));
  assert.deepEqual(await get(),edited);
  console.log('PASS crash reminder, explicit restore and only applied map changes');
  if(process.platform==='win32')fs.writeFileSync(path.join(folder,'guard.result'),
   JSON.stringify({mode:'guard',platform:'win32',electron:process.versions.electron}),{flag:'wx'});
  console.log('SUCCESS guard');app.exit(0);
 };
 page.once('did-finish-load',()=>test().catch(fail));
});
require(path.join(archive,'main.cjs'));
