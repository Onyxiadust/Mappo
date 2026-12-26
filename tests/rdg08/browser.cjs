// node --expose-internals tests/rdg08/browser.cjs HTML SHA256 firefox|chromium [new-report-directory]
// Time real keyboard edits and toolbar clicks through the frame following the
// editor response. Assertions and archive comparisons run outside the interval.
'use strict';
const assert=require('node:assert/strict');
const {createHash,randomUUID}=require('node:crypto');
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const os=require('node:os');
const [file,expected,engine,dir]=process.argv.slice(2);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(hash(readFileSync(file)),expected);
assert(['chromium','firefox'].includes(engine));
const viewport={width:1100,height:740};
async function exercise(page){
 const ui=id=>page.locator('#nw-'+id);
 const [download]=await Promise.all([page.waitForEvent('download'),ui('save').click()]);
 const doc=JSON.parse(readFileSync(await download.path()));
 const pose=doc.workspace.view.camera,box=await ui('map').boundingBox();
 const {decorations}=doc.canvas;
 const bytes=Buffer.byteLength(JSON.stringify(doc.canvas));
 assert.equal(doc.project.world.name,'High Pass');
 assert.equal(decorations.length,227);
 assert(bytes>=16384);
 const i=decorations.findIndex(r=>r.kind==='oak'&&r.x===-314.682&&r.y===66.897);
 assert(i>=0);
 const oak=decorations[i];
 const pos=[Math.round(box.x+box.width/2+(oak.x-pose.x)*pose.zoom),
            Math.round(box.y+box.height/2-(oak.y-pose.y)*pose.zoom)];
 const card=ui('yard-card'),size=card.locator('[aria-label=Size]');
 const times={edit:[],undo:[],redo:[]},historyBytes=[];
 async function verify(depth,redo,scale){
  const {history,canvas,project}=await page.evaluate(()=>({
   history:window.Mappo.edit.history(),...window.Mappo.world.getSnapshot()
  }));
  assert.equal(history.undo,depth);
  assert.equal(history.redo,redo);
  assert(history.bytes<=history.byteLimit);
  assert.deepEqual(project,doc.project);
  assert.deepEqual(canvas,{...doc.canvas,decorations:decorations.with(i,{...oak,scale})});
  return history.bytes;
 }
 async function time(action,key){
  await page.evaluate(action=>{
   const type=action==='edit'?'keydown':'click';
   window.measureRdg08=new Promise(resolve=>{
    window.addEventListener(type,event=>{
     if(!event.isTrusted)return;
     const start=performance.now();
     requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.now()-start)));
    },{once:true,capture:true});
   });
  },action);
  if(key)await size.press(key);
  else await ui(action).click();
  const ms=await page.evaluate(()=>window.measureRdg08);
  times[action].push(ms);
 }
 assert.equal(await verify(0,0,oak.scale),0);
 let scale=oak.scale;
 for(let n=1;n<=11;n++){
  const next=n%2?.25:3;
  await page.mouse.click(...pos);
  await card.waitFor({state:'visible'});
  assert.equal(await card.locator('#yard-title').textContent(),'Tree');
  await time('edit',n%2?'Home':'End');
  const charge=await verify(n,0,next);
  assert(charge>0);
  historyBytes.push(charge);
  await time('undo');
  assert.equal(await verify(n-1,1,scale),charge);
  await time('redo');
  assert.equal(await verify(n,0,next),charge);
  scale=next;
 }
 const warmupMs={};
 for(const [key,samples] of Object.entries(times))warmupMs[key]=samples.shift();
 return {pose,bytes,times,warmupMs,historyBytes,fixture:'High Pass '+hash(JSON.stringify([doc.project,doc.canvas,pose]))};
}

async function run(){
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config);
 try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport,deviceScaleFactor:1});
  const failures=[],url=pathToFileURL(file).href;
  page.on('pageerror',err=>failures.push(err.message));
  page.on('request',r=>{if(r.url()!==url&&!/^(data|blob):/.test(r.url()))failures.push(r.url());});
  page.on('websocket',s=>failures.push(s.url()));
  await page.goto(url);
  await page.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  await page.locator('#nw-startup').waitFor({state:'detached'});
  page.setDefaultTimeout(12000);
  const {pose,bytes,warmupMs,historyBytes,fixture,times}=await exercise(page);
  assert.deepEqual(failures,[]);
  assert.equal(hash(readFileSync(file)),expected);
  const host=hash(JSON.stringify([os.platform(),os.release(),os.arch(),os.cpus()[0].model]));
  const conditions={browser:engine,version:browser.version(),host,fixture,viewport:[viewport.width,viewport.height],
   dpr:await page.evaluate(()=>devicePixelRatio),cache:'warm',kind:'latency'};
  if(dir)mkdirSync(dir);
  const reports={};
  for(const [action,samplesMs] of Object.entries(times)){
   const scenario='High Pass oak size Home/End '+action+' trusted input through second frame callback';
   const report={format:'rdg-03-v1',runId:randomUUID(),sha256:expected,conditions:{...conditions,scenario},samplesMs,failures};
   if(dir)writeFileSync(join(dir,action+'.json'),JSON.stringify(report)+'\n',{flag:'wx'});
   reports[action]=report;
  }
  console.log(JSON.stringify({engine,sha256:expected,pose,bytes,warmupMs,historyBytes,reports}));
 }finally{await browser.close();}
}
const watchdog=setTimeout(()=>{console.error(engine,'browser deadline exceeded');process.exit(1);},120000);
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>clearTimeout(watchdog));
