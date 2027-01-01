'use strict';
// Offline Windows WebView2 acceptance check. No installed app, store directory,
// user profile, external browser or developer port on the supplied binary.
const fs=require('node:fs');
const path=require('node:path');
const net=require('node:net');
const {spawn,execFileSync}=require('node:child_process');
const {once}=require('node:events');
const {setTimeout:pause}=require('node:timers/promises');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const [exeName,fixtureName,outName,mode='rust',test='full']=process.argv.slice(2);
assert(['rust','js','fallback'].includes(mode));
assert(['full','launch'].includes(test));
assert.equal(process.platform,'win32','Needs Windows and WebView2');
const source=path.resolve(exeName), fixture=path.resolve(fixtureName), out=path.resolve(outName);
assert.equal(path.basename(source),'mappostudio-rox.exe');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const input=fs.readFileSync(fixture),doc=JSON.parse(input);
assert.equal(sha(input),'6c342d0f5db29a1504ee0ca42280d19ad9d29861b5b47c3de1c785f485b1d3bd');
const proof={schema:1,mode,test,exe:sha(fs.readFileSync(source)),fixture:sha(input),events:[],errors:[]};
assert(!fs.existsSync(out),'Choose a new test folder');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'.rox-test-folder'),'Temporary ROX Lab verification\n');
const dest=path.join(out,path.basename(source));
const downloads=path.join(out,'downloads'), profile=path.join(out,'rox-webview');
fs.mkdirSync(downloads);
fs.copyFileSync(source,dest);
assert.equal(sha(fs.readFileSync(dest)),proof.exe);
for(const name of ['WebView2Loader.dll','libwinpthread-1.dll','libgcc_s_seh-1.dll']){
  const dep=path.join(path.dirname(source),name);
  if(fs.existsSync(dep))fs.copyFileSync(dep,path.join(out,name));
}
function note(action,details={}){
  proof.events.push({action,...details});console.log(action,JSON.stringify(details).slice(0,390));
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(proof,null,2)+'\n');
}
async function wait(fn,label,ms=45000){
  const end=performance.now()+ms;
  do {
    const result=await fn();
    if(result)return result;
    await pause(170);
  }while(performance.now()<end);
  throw new Error('Timed out at '+label);
}
async function newPort(){
  const s=net.createServer();
  s.listen(0,'127.0.0.1');
  await once(s,'listening');
  const port=s.address().port;
  await new Promise(resolve=>s.close(resolve));
  return port;
}
async function launch(){
  const port=await newPort(),addr='http://127.0.0.1:'+port;
  const args=[
    '--remote-debugging-port='+port,'--remote-debugging-address=127.0.0.1',
    '--no-first-run','--disable-background-networking','--disable-component-update',
    '--disable-background-timer-throttling','--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows','--force-device-scale-factor=1',
    '--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE localhost"'
  ];
  // Diagnostic control only, to separate WebView2 rendering variance
  // from a change to the map. Normal launches retain runtime defaults.
  proof.softwareCanvas=process.env.ROX_SOFTWARE_CANVAS==='1';
  if(proof.softwareCanvas)args.push('--disable-accelerated-2d-canvas','--disable-gpu');
  const env={...process.env,ROX_LAB_HIDDEN:'1',WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:args.join(' ')};
  delete env.WEBVIEW2_USER_DATA_FOLDER;
  delete env.WEBVIEW2_BROWSER_EXECUTABLE_FOLDER;
  const proc=spawn(dest,mode==='js'?[]:['--'+mode],{cwd:out,env,windowsHide:true,stdio:'pipe'});
  let err='';
  proc.stdout.on('data',b=>{err+=String(b).slice(0,1024)});
  proc.stderr.on('data',b=>{err+=String(b).slice(0,1024)});
  proc.on('error',e=>{err+=e.message});
  const completed=once(proc,'exit');
  let browser;
  async function stop(requireClean=true){
    try{
      if(proc.exitCode===null)execFileSync(process.env.PYTHON||'python',['-B',path.join(__dirname,'close_lab.py'),String(proc.pid),dest],{windowsHide:true,stdio:'pipe',timeout:15000});
      const [code,signal]=await Promise.race([completed,pause(20000,null,{ref:false}).then(()=>{throw new Error('No normal exit')})]);
      note('exit',{code,signal});
      if(requireClean){assert.equal(code,0);assert.equal(signal,null)}
    }finally{
      if(proc.exitCode===null)proc.kill();
      await browser?.close().catch(()=>{});
    }
  }
  try{
    await wait(async()=>{
      if(proc.exitCode!==null)throw new Error('Lab exited '+proc.exitCode+' '+err.slice(0,300));
      try{
        const pages=await (await fetch(addr+'/json/list',{signal:AbortSignal.timeout(1150)})).json();
        return pages.some(p=>p.type==='page'&&/^https?:\/\/tauri\.localhost\//.test(p.url));
      }catch{return false}
    },'own local WebView2 target',60000);
    browser=await chromium.connectOverCDP(addr,{timeout:30000,noDefaults:true});
    const page=await wait(()=>browser.contexts().flatMap(c=>c.pages()).find(p=>/^https?:\/\/tauri\.localhost\//.test(p.url())),'local document');
    page.setDefaultTimeout(45000);
    page.on('pageerror',e=>proof.errors.push(e.message));
    page.on('request',r=>{if(!/^(?:blob:|data:|https?:\/\/(?:tauri|ipc)\.localhost\/)/.test(r.url()))proof.errors.push('Unexpected page request '+new URL(r.url()).origin)});
    page.on('websocket',()=>proof.errors.push('Unexpected socket'));
    page.on('crash',()=>proof.errors.push('crash'));
    await page.waitForFunction(()=>globalThis.Mappo&&!document.getElementById('nw-startup')&&document.getElementById('nw-map')?.dataset.rwPrimed==='true',undefined,{polling:150});
    const status=await page.evaluate(()=>globalThis.__ROX.stats());
    assert.equal(status.mode,mode);
    assert.equal(status.wasmReady,mode==='rust');
    assert.equal(Boolean(status.loadError),mode==='fallback');
    assert(fs.existsSync(profile),'WebView data must be beside the test copy');
    note('launch',{version:browser.version(),url:page.url(),mode:status.mode,wasmReady:status.wasmReady,localProfile:true});
    return {page,browser,stop};
  }catch(e){
    await stop(false).catch(()=>{});throw e;
  }
}

const readMap=async page=>JSON.parse(await page.evaluate(()=>Mappo.world.exportArchive()));
const same=(actual,expected)=>{
  for(const field of ['project','canvas','palette','scatter','requiredDomains','documentId']) {
    assert.deepEqual(actual[field],expected[field],field+' changed');
  }
};
const panel=async p=>{
  if(!await p.locator('#nw-settings-panel').isVisible())await p.locator('#nw-settings').click();
  if(!await p.locator('#nw-recovery-enable').isVisible())await p.locator('#nw-backups summary').click();
  await p.locator('#nw-recovery-enable').waitFor();
};
const status=async(p,part)=>p.waitForFunction(t=>document.getElementById('nw-recovery-status').textContent.includes(t),part,{polling:250});
async function openFile(page,file){
  const raw=readFile(file);
  const expected=JSON.parse(raw);
  await page.locator('#nw-open').setInputFiles(file);
  await page.waitForFunction(()=>!document.getElementById('nw-open').hasAttribute('aria-busy'),undefined,{polling:150});
  if(await page.locator('#nw-replace-discard').isVisible())await page.locator('#nw-replace-discard').click();
  await page.waitForFunction(id=>JSON.parse(Mappo.world.exportArchive()).documentId===id,expected.documentId,{polling:250});
  await page.waitForTimeout(1000);
  same(await readMap(page),expected);
}
function readFile(file){return fs.readFileSync(file)}
async function enableDownloads(browser,page){
  const session=await browser.newBrowserCDPSession();
  await session.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads,eventsEnabled:true});
  return async (id,ext)=>{
    const old=new Set(fs.readdirSync(downloads));
    await page.locator('#nw-'+id).click();
    const name=await wait(()=>fs.readdirSync(downloads).find(f=>!old.has(f)&&f.toLowerCase().endsWith(ext)),'download of '+ext);
    const file=path.join(downloads,name);
    const bytes=await wait(()=>{
      try{
        const data=fs.readFileSync(file);
        if(ext==='.json')JSON.parse(data);
        else if(data.length<50000||!data.subarray(-12).includes('IEND'))return false;
        return data;
      }catch{return false}
    },'completed download');
    note('download',{name,extension:ext,bytes:bytes.length,sha256:sha(bytes)});
    return {bytes,file};
  };
}
async function exercise({browser,page}){
  const download=await enableDownloads(browser,page);
  const uri=page.url().split('#')[0];
  const html=await page.evaluate(async url=>{
    const response=await fetch(url);if(!response.ok)throw new Error('Embedded editor not readable');return await response.text();
  },uri);
  const ref=JSON.parse(fs.readFileSync(path.join(__dirname,'../../rox/trial-lock.json')));
  const body=sha(html);
  note('local asset',{sha256:body,bytes:Buffer.byteLength(html)});
  assert.equal(body,ref.trial.sha256);
  await openFile(page,fixture);
  note('open',{project:sha(JSON.stringify((await readMap(page)).project))});
  const stats=await page.evaluate(()=>globalThis.__ROX.stats().operations.householdVacancy);
  assert.equal(stats.errors,0);
  assert.equal(stats.nativeBatches,stats.rust);
  if(mode==='rust'){
    assert(stats.rust>0);assert.equal(stats.js,0);assert.equal(stats.fallback,0);
  }else{
    assert.equal(stats.rust,0);assert(stats.js>0);assert.equal(stats.fallback,mode==='fallback'?stats.js:0);
  }
  note('engine',stats);
  const copy=await download('save','.json');
  same(JSON.parse(copy.bytes),doc);
  const parsed=JSON.parse(copy.bytes);
  assert(Number.isFinite(Date.parse(parsed.savedAt)));
  delete parsed.savedAt;
  note('archive without save time',{sha256:sha(JSON.stringify(parsed))});
  await page.reload();
  await page.waitForFunction(()=>globalThis.Mappo&&!document.getElementById('nw-startup'),undefined,{polling:180});
  assert.notEqual((await readMap(page)).documentId,doc.documentId);
  await openFile(page,copy.file);
  same(await readMap(page),doc);
  note('reopened saved file',{idPreserved:true});
  await page.locator('#nw-file').click();
  await page.locator('#nw-file-png-open').click();
  await page.locator('#nw-png-preview').waitFor({state:'visible'});
  const png=await download('png-save','.png');
  assert.equal(png.bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([png.bytes.readUInt32BE(16),png.bytes.readUInt32BE(20)],[1920,1080]);
  await page.locator('#nw-png-close').click();
  same(await readMap(page),doc);
  note('export verified',{width:1920,height:1080});
  await panel(page);
  assert(!await page.locator('#nw-recovery-enable').isChecked());
  await page.locator('#nw-recovery-enable').check();
  await status(page,'Local checkpoint saved');
  note('checkpoint written',{isolated:true});
}
async function recover({page}){
  await panel(page);
  assert(!await page.locator('#nw-recovery-enable').isChecked());
  assert.notEqual((await readMap(page)).documentId,doc.documentId);
  // A restart loads the inventory asynchronously. The editor intentionally
  // clears approval if the checkpoint list changes while it is being read.
  await status(page,'Latest recoverable map');
  assert(await page.locator('#nw-recovery-restore').isEnabled());
  await page.locator('#nw-recovery-consent').check();
  await page.locator('#nw-recovery-restore').click();
  if(await page.locator('#nw-replace-discard').isVisible())await page.locator('#nw-replace-discard').click();
  await page.waitForFunction(id=>JSON.parse(Mappo.world.exportArchive()).documentId===id,doc.documentId,{polling:250});
  same(await readMap(page),doc);
  note('recovery after process restart',{project:sha(JSON.stringify(doc.project))});
}
(async()=>{
  const lab=await launch();
  try{
    if(test==='full')await exercise(lab);
    else await lab.page.screenshot({path:path.join(out,'startup.png')});
  }finally{await lab.stop()}
  if(test==='full'){
    const next=await launch();
    try{await recover(next)}finally{await next.stop()}
  }
  assert.deepEqual(proof.errors,[]);
  assert.equal(sha(fs.readFileSync(fixture)),proof.fixture);
  proof.passed=true;
  note('pass');
})().catch(e=>{proof.passed=false;note('failure',{message:e.message.slice(0,700)});console.error(e);process.exitCode=1});
