'use strict';
// External test driver. Load the actual packaged main from its ASAR.
// File dialog destinations and close choices are automated only in this process.
const {app,dialog,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {once,EventEmitter}=require('node:events');
const prompts=new EventEmitter();
const [archive,folder,mode]=process.argv.slice(-3);
if(process.platform==='win32'){
  // The test-only host gets a disposable profile, including across restarts.
  const profile=path.join(folder,'profile');
  fs.mkdirSync(profile,{recursive:true});
  app.setPath('appData',profile);
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const errors=[],workers=new Set(),choices=[],closeEvents=[];
const hash=b=>createHash('sha256').update(b).digest('hex');
const die=e=>{console.error('FAIL',e.stack?.slice(0,1150)||e,errors,[...workers]);app.exit(1)};
const durations={cycles:7200,mixed:15300,idle:29700};
const timer=setTimeout(()=>die(Error('Timeout '+mode)),(durations[mode]||125)*1000);
dialog.showErrorBox=(title,message)=>die(Error(title+' '+message));
dialog.showMessageBox=async(_,o)=>{errors.push(o.message);console.error(o.message);return {response:0}};
dialog.showMessageBoxSync=(_,o)=>{
 if(o.defaultId!==0||o.cancelId!==0||!choices.length)errors.push(o.message);
 closeEvents.push(o.title);prompts.emit('shown');return choices.shift()??0;
};
app.on('browser-window-created',(_,win)=>{
 const page=win.webContents;
 page.on('console-message',(info)=>{if(info.level==='error'){console.error('Renderer:',info.message.slice(0,240));errors.push(info.message.slice(0,140))}});
 page.on('did-fail-load',(_,code,error)=>errors.push([code,error]));
 page.on('render-process-gone',(_,info)=>errors.push(info.reason));
 page.on('unresponsive',()=>errors.push('Window unresponsive'));
 const run=code=>page.executeJavaScript(code,true);
 const wait=async(test,limit=18000)=>{
   const end=Date.now()+limit;
   do{if(await run('!!('+test+')'))return;await sleep(100)}while(Date.now()<end);
   console.log(await run('document.querySelector("#nw-recovery-status").textContent'));throw Error('Timed out: '+test);
 };
 const click=k=>run('document.querySelector("#nw-'+k+'").click()');
 const get=()=>run('JSON.parse(Mappo.world.exportArchive()).project');
 async function take(id){
   let output;
   dialog.showSaveDialog=async(_,options)=>{
    const name=path.basename(options.defaultPath);
    assert.equal(path.extname(name),id==='png-save'?'.png':'.json');
    output=path.join(folder,name);
    return {filePath:output};
   };
   await click(id);
   for(let n=0;n<180&&(!output||!fs.existsSync(output));n++)await sleep(80);
   assert(output&&fs.existsSync(output),'Missing native export '+id);
   console.log('Saved',path.basename(output),fs.statSync(output).size);
   return fs.readFileSync(output);
 }
 async function input(id,filename,bytes){
   const code='(()=>{const find=(r)=>r.querySelector("#'+id+'")||[...r.querySelectorAll("*")].map(t=>t.shadowRoot).filter(Boolean).map(find).find(Boolean);const el=find(document);if(!el)throw Error("file input missing");const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob("'+bytes.toString('base64')+'"),c=>c.charCodeAt(0))],'+JSON.stringify(filename)+',{type:"application/json"}));el.files=dt.files;el.dispatchEvent(new Event("change",{bubbles:true}))})()';
   return run(code);
 }
 async function checkpointPanel(){
   await click('settings');await run('document.querySelector("#nw-backups").open=true');
 }
 async function confirmStay(){
    const n=closeEvents.length;
    const prompted=once(prompts,'shown',{signal:AbortSignal.timeout(6000)});
    choices.push(0);win.close();await prompted;
    assert.equal(closeEvents[n],'Unsaved work');
    assert.equal(closeEvents.length,n+1);assert(!win.isDestroyed());assert(!choices.length);
 }
 async function test(){
   win.setContentSize(1366,768);
   const debug=page.debugger; debug.attach('1.3');
   debug.on('message',(_ev,m,args)=>{
     if(m==='Target.attachedToTarget'&&args.targetInfo.type==='worker'){
       debug.sendCommand('Runtime.evaluate',{expression:'self.name',returnByValue:true},args.sessionId).then(x=>workers.add(x.result.value)).catch(()=>{});
     }
   });
   await debug.sendCommand('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:false,flatten:true});
   await wait('window.Mappo&&!document.querySelector("#nw-startup")');
   const prefs=page.getLastWebPreferences();
   assert(prefs.sandbox&&prefs.contextIsolation&&!prefs.nodeIntegration&&prefs.webSecurity);
   assert.equal(page.getURL(),'mappo://editor/index.html');
   assert.equal(BrowserWindow.getAllWindows().length,1);
   const {editor,version}=require(path.join(archive,'package.json'));
   // The historical wrapper is still exercised by the upgrade driver.
   const current=version===require('../package.json').version;
   assert.equal(win.getTitle(),current?editor.name:editor.name+' · '+editor.milestone);
   const env=await run('[location.origin,isSecureContext,typeof require,typeof process,typeof crypto.subtle,typeof indexedDB,typeof Worker,typeof OffscreenCanvas]');
   console.log('Runtime',process.versions.electron,process.versions.chrome,process.platform,mode,env);
   assert.deepEqual(env,['mappo://editor',true,'undefined','undefined','object','object','function','function']);
   if(['probe','cycles','mixed','idle','bench','warm','upgradeSave','upgradeOpen'].includes(mode)){
     await require('./qualification/exercise.cjs')({app,mode,editor,win,page,debug,folder,run,wait,get,dialog,click,sleep,workers,errors});
   }else if(mode==='labelGuard'){
    const target=path.join(folder,'Draft.mappo.json'),before=await get();
    dialog.showSaveDialog=async()=>({filePath:target});
    const label='document.getElementById("nw-card-label")';
    const dirty=()=>run('!window.dispatchEvent(new Event("beforeunload",{cancelable:true}))');
    async function typeLabel(text){
     await wait(label);
     await run(label+'.focus();'+label+'.select()');
     await debug.sendCommand('Input.insertText',{text});
    }
    for(const type of ['mousePressed','mouseReleased'])
      await debug.sendCommand('Input.dispatchMouseEvent',{type,x:505,y:242,button:'left',clickCount:1});
    await wait(label);assert(!await dirty());
    await typeLabel('Keenhouse');
    assert(await dirty());await confirmStay();
    assert.equal(await run(label+'.value'),'Keenhouse');assert.deepEqual(await get(),before);
    await run(label+'.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}))');
    assert(!await dirty());assert.deepEqual(await get(),before);
    await typeLabel('Keenhouse');
    await run('window.dispatchEvent(new KeyboardEvent("keydown",{key:"s",ctrlKey:true,bubbles:true,cancelable:true}))');
    await wait('document.querySelector("#nw-status").textContent.includes("Saved revision")');
    const saved=await get();
    assert(saved.world.entities.some(e=>e.kind==='building'&&e.payload.label==='Keenhouse'));
    assert.deepEqual(JSON.parse(fs.readFileSync(target)).project,saved);assert(!await dirty());
    await typeLabel('Northgate');
    await run(label+'.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}))');
    assert((await get()).world.entities.some(e=>e.kind==='building'&&e.payload.label==='Northgate'));
    await wait('localStorage.getItem("mappo.desktop.unsaved")');assert(await dirty());
    await run('Mappo.edit.undo();true');
    await wait('!localStorage.getItem("mappo.desktop.unsaved")');assert(!await dirty());
    const undone=await get();
    for(const p of [saved,undone])p.world.entities.sort((a,b)=>a.id.localeCompare(b.id));
    assert.deepEqual(undone,saved);
    // Repeat and leave before the next checkpoint timer can fire.
    await run('Mappo.edit.redo();true');
    await wait('localStorage.getItem("mappo.desktop.unsaved")');
    assert(await run('Mappo.edit.undo();window.dispatchEvent(new Event("beforeunload",{cancelable:true}))'));
    assert.equal(await run('localStorage.getItem("mappo.desktop.unsaved")'),null);
    console.log('PASS pending label, close/Stay, Escape, Ctrl+S, Enter and clean undo before and after checkpoint');
   }else if(mode==='cleanRestart'){
    await checkpointPanel();
    await wait('document.querySelector("#nw-recovery-status").textContent.includes("Latest recoverable map")');
    assert.equal(await run('localStorage.getItem("mappo.desktop.unsaved")'),null);
    assert(!await run('!!document.getElementById("nw-resume")'));
    console.log('PASS clean restart retains checkpoint without a false reminder');
    const closed=once(win,'closed',{signal:AbortSignal.timeout(6000)});
    app.once('window-all-closed',event=>event.preventDefault());
    win.close();await closed;assert.deepEqual(closeEvents,[]);
    console.log('PASS clean editor closes without a prompt');
   }else if(mode==='locked'){
    assert.equal(process.platform,'win32');
    const target=path.join(folder,'Locked map.mappo.json'),before=await get();
    dialog.showSaveDialog=async()=>({filePath:target});
    await click('save');await wait('document.querySelector("#nw-status").textContent.includes("locked or access was denied")');
    assert.deepEqual(await get(),before);
    const restored=path.join(folder,'Alternate.mappo.json');
    dialog.showSaveDialog=async()=>({filePath:restored});
    await click('save');await wait('document.querySelector("#nw-status").textContent.includes("Saved revision")');
    assert.deepEqual(JSON.parse(fs.readFileSync(restored)).project,before);
   }else if(mode==='compat'||mode==='reopen')
     await require('./compat.cjs')({mode,folder,run,wait,get,click,dialog});
   else if(mode==='native')await require('./native.cjs')({run,win,wait,get,dialog,folder,click,sleep});
   else if(mode==='first'){
     const img=await page.capturePage();assert(!img.isEmpty());fs.writeFileSync(path.join(folder,'first.png'),img.toPNG());
     assert.equal((await get()).world.name,'High Pass');
     for(const name of ['Cairnwick','Stonefall Crossing','Saltwind Bay','Willowmere']){
       await click('file');await click('file-samples');
       await run('Promise.all([...document.querySelectorAll("#nw-samples img")].map(i=>i.decode())).then(()=>true)');
       await run('[...document.querySelectorAll("#nw-samples section button")].find(b=>b.textContent.startsWith('+JSON.stringify(name)+')).click()');
       await wait('!document.querySelector("#nw-samples").open&&JSON.parse(Mappo.world.exportArchive()).project.world.name==='+JSON.stringify(name));
       console.log('PASS opened',name);
     }
     const original=await get();
     assert.deepEqual(await run('Object.keys(window.mappoFiles).sort()'),['bind','desktopReport','exportAsset','importAsset','open','recent','save','timing']);
     const dest=path.join(folder,'electron.json');
     dialog.showSaveDialog=async()=>({canceled:true});
     await click('file');await click('file-save');
     await wait('document.querySelector("#nw-status").textContent==="Save cancelled"');
     assert.deepEqual(await get(),original);assert(!fs.existsSync(dest));
     console.log('PASS cancelled native save retained project');
     dialog.showSaveDialog=async()=>({canceled:false,filePath:dest});
     await click('file');await click('file-save');
     await wait('document.querySelector("#nw-status").textContent.startsWith("Saved revision")');
     assert.deepEqual(JSON.parse(fs.readFileSync(dest)).project,original);
     console.log('PASS first native Save and exact project');
     await click('file');await click('file-png-open');await wait('!document.querySelector("#nw-png-save").disabled');
     const png=await take('png-save');
     assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');await click('png-close');
     console.log('PASS PNG',png.readUInt32BE(16),png.readUInt32BE(20));
     await click('settings');await run('document.querySelector("#nw-lag").open=true');
     assert.equal(await run('document.querySelector("#nw-lag .share strong").textContent'),'Diagnostics · '+editor.milestone);
     assert.match(await run('document.querySelector("#nw-lag-status").textContent'),
       /desktop profile.*timestamps and recent action names.*earlier sessions.*Clear/);
     const report=JSON.parse(await take('lag-export'));
     assert.equal(report.format,'MappoStudio.RoyalWatch.1');
     assert.equal(report.build,editor.milestone);
     assert.equal(report.alpha.scriptSha256,Buffer.from(require('../packaging/identity.cjs').identity.scriptSha256,'base64').toString('hex'));
     const reportFile=path.join(folder,'Local report.txt');
     dialog.showSaveDialog=async()=>({filePath:reportFile});
     await click('lag-desktop');
     await wait('document.querySelector("#nw-lag-output").textContent==="Desktop report saved."');
     const health=fs.readFileSync(reportFile,'utf8');
     assert.equal(health.split(/\r?\n/,1)[0],editor.name+' '+editor.version+' · '+editor.milestone+' · desktop session');
     if(current)assert.equal(health.split(/\r?\n/)[1],'Desktop '+version);
     assert(health.includes(editor.sha256)&&health.includes('Working sets')&&health.includes('publish '));
     assert(!health.includes(folder)&&!health.includes('Willowmere')&&!health.includes('electron.json'));
     console.log('PASS path-free desktop report');
     for(const field of ['archive','failedActions','reproduction'])assert(!Object.hasOwn(report,field));
     console.log('PASS diagnostics fingerprint and privacy');
     for(const [idx,ext,selector] of [[0,'.png','img'],[1,'.json','pre']]){
      const target=fs.readdirSync(folder).find(s=>s.startsWith('MappoStudio-')&&s.endsWith(ext));
      dialog.showOpenDialog=async()=>({filePaths:[path.join(folder,target)]});
      await click('file');await click('file-inspect');
      await run('document.querySelectorAll("#nw-desktop-files button")['+idx+'].click()');
      await wait('document.querySelector("#nw-desktop-files '+selector+'")');
      await click('desktop-close');await sleep(80);
      assert.deepEqual(await get(),original);
     }
     console.log('PASS native image and diagnostics preview retained open project');
     await run('document.querySelector("#nw-settings-panel").hidePopover()');
     await checkpointPanel();
     assert(await run('document.querySelector("#nw-recovery-enable").checked'));
     await click('recovery-enable');
     await click('recovery-enable');
     await wait('document.querySelector("#nw-recovery-status").textContent.includes("Local checkpoint saved")');
     console.log('PASS checkpoint saved');
   }else if(mode==='restore'){
     const recents=await run('mappoFiles.recent("list")');
     assert.equal(recents.items[0].name,'electron.json');
     await checkpointPanel(); assert.equal(await run('document.querySelector("#nw-recovery-enable").checked'),true);
     await wait('document.querySelector("#nw-recovery-status").textContent.includes("Willowmere")');await click('recovery-consent');
     await wait('!document.querySelector("#nw-recovery-restore").disabled');await click('recovery-restore');
     await wait('document.querySelector("#nw-recovery-status").textContent.includes("Latest checkpoint restored")');
     assert.deepEqual(await get(),JSON.parse(fs.readFileSync(path.join(folder,'electron.json'))).project);
     console.log('PASS restart, desktop automatic recovery, checkpoint and restored project');
   }else if(mode==='camera'){
     const mouse=(type,x,y,extra={})=>debug.sendCommand('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1,...extra});
     await mouse('mouseMoved',665,385);
     for(const deltaY of [-460,-690,440,-880]){
       await mouse('mouseWheel',665,385,{button:'none',deltaX:0,deltaY});
       await sleep(160);await mouse('mousePressed',665,385);
       for(let i=1;i<=5;i++)await mouse('mouseMoved',665+i*49,385+i*25,{buttons:1});
       await sleep(190);await mouse('mouseReleased',910,510);await sleep(370);
       if(workers.has('Mappo Ground'))break;
     }
     assert(workers.has('Mappo Ground'));assert(workers.has('Mappo Map Cache'));
     console.log('PASS camera worker activity');
   }else if(mode==='edit'){
     await run(`(()=>{const d=JSON.parse(Mappo.world.exportArchive());
        d.workspace={schemaVersion:2,view:{fitOnLoad:false,camera:{x:-19,y:-31,zoom:12}}};
        Mappo.world.importArchive({text:JSON.stringify(d),replace:true});
        document.getElementById('nw-auto-commit-gesture').checked=false;})()`);
     const before=await get();
     const {x,y}=await run('(()=>{const r=document.querySelector("#nw-map").getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}})()');
     const mouse=(type,dx=0,dy=0,extra={})=>debug.sendCommand('Input.dispatchMouseEvent',{type,x:x+dx,y:y+dy,button:'left',clickCount:1,...extra});
     await mouse('mousePressed');await mouse('mouseReleased');await sleep(160);
     const key=type=>debug.sendCommand('Input.dispatchKeyEvent',{type,key:'q',code:'KeyQ',windowsVirtualKeyCode:81});
     await key('keyDown');await mouse('mousePressed');await mouse('mouseMoved',30,5,{buttons:1});await mouse('mouseMoved',84,14,{buttons:1});
     await wait('document.querySelector("#nw-placement-tip").dataset.state==="invalid"',9000);
     await mouse('mouseReleased',84,14);await key('keyUp');await sleep(150);
     assert.match(await run('document.querySelector("#nw-status").textContent'),/too close/);assert.deepEqual(await get(),before);
     console.log('PASS Q-drag blocked on collision with unchanged project');
     await mouse('mouseWheel',0,0,{button:'none',deltaX:0,deltaY:-460});await sleep(180);
     await mouse('mousePressed');await mouse('mouseMoved',240,120,{buttons:1});await sleep(200);await mouse('mouseReleased',240,120);await sleep(500);
     assert.deepEqual(await get(),before);
     console.log('PASS zoom and pan did not edit the project');
     await run(`(()=>{const id=JSON.parse(Mappo.world.exportArchive()).project.world.entities.find(e=>e.kind==='building').id;
      const r=Mappo.edit.preview({operation:'building-label',targetId:id,label:'Prototype test'});
      Mappo.edit.apply(r.reviewId,[id])})()`);
     const edited=await get();assert.notDeepEqual(edited,before);
     await confirmStay();assert.deepEqual(await get(),edited);console.log('PASS close guard retains edited project');
     const closed=new Promise(resolve=>win.once('closed',resolve));choices.push(1);
     app.once('window-all-closed',event=>event.preventDefault());
     win.close();await closed;assert.equal(closeEvents.length,2);assert(!choices.length);
     console.log('PASS explicit discard permits close');
   }else if(mode==='studio'){
     const original=await get();
     await click('generation-studio');
     const find=id=>'((function find(r){return r.querySelector("#earth-'+id+'")||[...r.querySelectorAll("*")].map(t=>t.shadowRoot).filter(Boolean).map(find).find(Boolean)})(document))';
     const use=find('use');
     const character=find('character-seed'),save=find('save');
     const small=require('./seed.json');small.width=360;small.height=300;small.regionPlan.count=6;
     await wait(find('file'));
     for(const seed of [123,456]){
       const target={...small,formatVersion:32,characterBase:28,settlementCharacter:{seed,locked:true}};
       if(seed===123)await input('earth-file','small.mountain.json',Buffer.from(JSON.stringify(target)));
       else{
        const preset=path.join(folder,'small.mountain.json');
        fs.writeFileSync(preset,JSON.stringify(target));
        dialog.showOpenDialog=async()=>({filePaths:[preset]});
        await run(find('load')+'.click()');
       }
       // The previous preview can still be enabled until the native picker answers.
       await wait(character+'?.valueAsNumber==='+seed+' && !'+use+'.disabled && !'+save+'.disabled',55000);
     }
     const saved=path.join(folder,'saved.mountain.json');
     dialog.showSaveDialog=async()=>({filePath:saved});
     await run(save+'.click()');
     await wait(save+'.getRootNode().getElementById("studio-feedback").textContent==="Saved saved.mountain.json"',5600);
     assert.equal(JSON.parse(fs.readFileSync(saved)).settlementCharacter.seed,456);
     console.log('PASS native preset import and export');
     await confirmStay();
     console.log('PASS modified Studio draft close guard');
     await run('(()=>{const b='+use+';b.click();b.getRootNode().getElementById("earth-cancel").click()})()');
     await wait(find('message')+'.innerText.includes("Opening cancelled")');
     assert.deepEqual(await get(),original);console.log('PASS cancelled handoff left accepted project untouched');
     await wait('!'+use+'.disabled');await run(use+'.click()');await wait('!document.querySelector("#nw-studio").open',40000);
     const accepted=await get();assert.notDeepEqual(accepted,original);
     assert.equal(accepted.schemaVersion,12);assert(accepted.world.entities.length);
     console.log('PASS Use world',accepted.world.entities.length,'entities');
     assert(workers.has('Mappo Generation Studio'));
   }else if(mode==='import'){
     const initial=await get();
     await input('nw-open','bad.mappo.json',Buffer.from('{"invalid":'));
     await wait('!document.querySelector("#nw-open").hasAttribute("aria-busy")');
     assert.deepEqual(initial,await get());
     console.log('PASS truncated input retained original project');
     const content=fs.readFileSync(path.join(folder,'browser.json'));
     dialog.showOpenDialog=async()=>({canceled:false,filePaths:[path.join(folder,'browser.json')]});
     await click('file');await click('file-open');
     await wait('document.querySelector("#nw-status").textContent.includes("Native archive opened")');
     assert.deepEqual(await get(),JSON.parse(content).project);
     await run('document.querySelector("#nw-open").dispatchEvent(new Event("cancel"))');
     assert.deepEqual(await get(),JSON.parse(content).project);console.log('PASS standalone map reopened and input cancellation retained map');
   }else assert.fail('Unknown desktop test mode '+mode);
   if(mode==='edit')assert(workers.has('Mappo Placement'));
   console.log('Workers',Array.from(workers).sort());assert.deepEqual(errors,[]);
   if(process.platform==='win32')
     fs.writeFileSync(path.join(folder,mode+'.result'),JSON.stringify({mode,platform:process.platform,electron:process.versions.electron}),{flag:'wx'});
   console.log('SUCCESS',mode);clearTimeout(timer);app.exit(0);
 }
 page.once('did-finish-load',()=>test().catch(die));
});
require(path.join(archive,'main.cjs'));
