import {requireSupportedBrowser, chromiumExecutable} from './native-browser-policy.mjs';
// Additional one-shot functional checks and Linux memory diagnostics.
// Arguments: frozen directory, entry path, detached path, browser.
import {readFileSync,readdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {loadScene,hash} from './royal-stewardship-rs08-fixtures.mjs';
import {nwReadMountedArchive} from './native-browser-helpers.mjs';
import {rdBuild} from './royal-dispatch.mjs';
import {rdCombinedBuild} from './royal-dispatch-combined.mjs';
import {rdRegionBuild} from './royal-dispatch-region.mjs';
import {rdDisplayBuild} from './royal-dispatch-display.mjs';
const [dir,entry,lab,engine]=process.argv.slice(2);
requireSupportedBrowser(engine);
const html=readFileSync(lab,'utf8');
const build=new Map([['combined',rdCombinedBuild],['region',rdRegionBuild],['display',rdDisplayBuild]]).get(process.argv[6])??rdBuild;
assert.equal(build(readFileSync(entry,'utf8')),html);
const {bytes,record}=loadScene(dir,'connected');
const q=record.actions[0];
const type=(await import('playwright')).chromium;
const opts=chromiumExecutable(process.env.RS08_CHROMIUM)?{executablePath:process.env.RS08_CHROMIUM}:{};
const log=r=>console.log(JSON.stringify({engine,html:hash(html),...r}));
function rss(pid){
 const map=new Map();
 for(const name of readdirSync('/proc').filter(k=>/^\d+$/.test(k))){
  try{
   const status=readFileSync('/proc/'+name+'/status','utf8'),ppid=Number(status.match(/PPid:\s+(\d+)/)[1]);
   if(!map.has(ppid))map.set(ppid,[]);
   map.get(ppid).push([Number(name),Number(status.match(/VmRSS:\s+(\d+)/)?.[1]??0)]);
  }catch{}
 }
 const visit=id=>(map.get(id)??[]).reduce((s,[child,size])=>s+size+visit(child),0);
 return visit(pid)+Number(readFileSync('/proc/'+pid+'/status','utf8').match(/VmRSS:\s+(\d+)/)[1]);
}
const server=createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try{
 for(const id of ['A','C']){
  const bs=await type.launchServer({headless:true,...opts});
  try{
   const b=await type.connect(bs.wsEndpoint());
   const errors=[],traffic=[];
   const hosted='http://127.0.0.1:'+server.address().port+'/';
   async function mount(url,blocked=false){
    const p=await b.newPage({viewport:{width:1600,height:1000},offline:url.startsWith('file:')});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(![url,'about:blank'].includes(r.url())&&!r.url().startsWith('blob:'))traffic.push(r.url());});
    if(blocked)await p.addInitScript(()=>{window.Worker=class{constructor(){throw new Error('Blocked for test');}};});
    await p.goto(url);
    await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
    await p.evaluate(()=>{window.get=k=>document.getElementById('nw-'+k);});
    return p;
   }
   let peak=0;const sample=()=>{peak=Math.max(peak,rss(bs.process().pid));};
   const timer=setInterval(sample,125);timer.unref();
   try{
    const p=await mount(pathToFileURL(resolve(id==='A'?entry:lab)).href);
    const load=()=>p.evaluate(({text,q})=>{
     Mappo.world.importArchive({text,replace:true});
     get('tool-select').click();
     get('entity').value=q.targetId;get('entity').dispatchEvent(new Event('change',{bubbles:true}));
     get('dx').value=q.dx;get('dy').value=q.dy;
     get('unified').checked=true;get('adaptive').checked=false;get('reconstruct').checked=false;
    },{text:bytes.toString(),q});
    await load();
    if(id==='C')await p.waitForFunction(()=>rdPilot.read().state==='ready');
    const start=()=>p.evaluate(()=>get('preview').click());
    const ready=()=>p.waitForFunction(()=>!!get('effects').textContent);
    const cancel=()=>p.evaluate(()=>get('cancel').click());
    const original=await p.evaluate(()=>Mappo.world.getSnapshot().revision);
    for(let i=0;i<3;i++){await start();await ready();await cancel();}
    sample();clearInterval(timer);
    log({id,peakRssKiB:peak,phase:'process-tree',reviews:3});
    if(id==='C'){
     // A refused move must never become a usable approval.
     await p.evaluate(()=>{get('dy').value='0';get('preview').click();});
     await p.waitForFunction(()=>get('status').textContent.includes('INVALID_INPUT'));
     assert(await p.evaluate(()=>get('apply').disabled&&!get('effects').textContent));
     await p.evaluate(()=>{get('dy').value='1';});
     const before=await p.evaluate(nwReadMountedArchive,{cameraOnly:true});
     const r=await p.locator('#nw-map').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
     await p.mouse.move(x,y);await start();
     await p.mouse.down({button:'middle'});await p.mouse.move(x+35,y+24);await p.mouse.up({button:'middle'});
     await ready();await cancel();
     const after=await p.evaluate(nwReadMountedArchive,{cameraOnly:true});
     assert.notDeepEqual(before.workspace.view.camera,after.workspace.view.camera);
     log({phase:'pan-refusal',before:before.workspace.view.camera,after:after.workspace.view.camera});
     await start();
     assert.equal(await p.evaluate(()=>rdPilot.read().state),'review');
     const t=performance.now();await p.keyboard.press('Escape');
     await p.waitForFunction(()=>rdPilot.read().state==='idle'&&!get('effects').textContent);
     const ack=performance.now()-t;
     await start();await p.evaluate(()=>{get('dy').value='0.5';get('preview').click();});
     await ready();
     const check=await p.evaluate(()=>[JSON.parse(rdPilot.inspect())[0],rdPilot.read(),Mappo.world.getSnapshot().revision,Mappo.edit.history().undo]);
     assert.equal(check[0].dy,.5);assert.equal(check[2],original);assert.equal(check[3],0);
     log({phase:'cancel-replace',ack,replacementMs:performance.now()-t-ack,stats:check[1]});
     await cancel();await start();await load();
     await p.waitForFunction(()=>rdPilot.read().state==='ready');
     assert(await p.evaluate(()=>!get('effects').textContent&&get('apply').disabled));
     await p.close();
     const fallback=await mount(pathToFileURL(resolve(lab)).href,true);
     await fallback.waitForFunction(()=>rdPilot.read().state==='fallback');
     assert(await fallback.evaluate(()=>!!Mappo.world.getSnapshot().project));await fallback.close();
     const web=await mount(hosted);
     await web.waitForFunction(()=>rdPilot.read().state==='ready');await web.close();
     log({phase:'session-replacement-blocked-startup-http-ready'});
    }
    assert.deepEqual(errors,[]);assert.deepEqual(traffic,[]);
    await b.close();
   }finally{clearInterval(timer);}
  }finally{await bs.close();}
 }
}finally{server.close();}
