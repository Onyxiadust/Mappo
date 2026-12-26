// RD-28–31. Cold, retained state and compatibility trials are independent
// of the paired editing and input jobs. No production hooks.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {route,launch,fixture,build,source,lab,act,state,rotate,footprint,errors,hash} from './royal-dispatch-lab.mjs';
import {rs05Illustrated} from './royal-stewardship-rs05-city.mjs';
import {functionalAssetsFixture} from './royal-assets-fixture.mjs';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
const [,layout,test]=route.match(/^rank-([cs])(cold|life|compat|host)$/);
const f=fixture(layout,'move'),rd27=build('rd27');
assert.equal(hash(rd27),'0512ee923c347e8cfc90c99ac0442cf488f972b61a850c6506b2e1bb70a9aed8');
const {open,prepare,files,log,finish}=lab('rd31',f,{standard:source,rd27});
let browser;
async function cold(){
 let answer;
 for(let i=0;i<20;i++){
  let reference;
  for(const name of rotate(['standard','rd27'],i)){
   const start=Date.now();browser=await launch();
   const launchMs=Date.now()-start;
   const memory=[],timer=setInterval(()=>memory.push(footprint()),120);
   try{
    const {p,map,generated}=await open(browser,name);
    const setup=await prepare(p,name);
    const preview=await act(p,'preview'),apply=await act(p,'apply');
    clearInterval(timer);memory.push(footprint());
    const witness=await state(p);
    assert.equal(witness.history.undo,1);
    reference??=witness;assert.deepEqual(witness,reference);
    log({phase:'result',stage:'cold',i,name,launchMs,generated,map,setup,preview,apply,memory,witness});
   }finally{clearInterval(timer);answer=browser.version();await browser.close();browser=null;}
  }
 }
 finish({count:40,version:answer});
}
function monitor(){
 window.life={live:0,max:0,created:0,terminated:0,events:0,anchors:0,urls:0};
 const create=URL.createObjectURL.bind(URL),release=URL.revokeObjectURL.bind(URL),urls=new Set();
 URL.createObjectURL=b=>{const u=create(b);if(b.type==='text/javascript')urls.add(u);life.urls=urls.size;return u;};
 URL.revokeObjectURL=u=>{urls.delete(u);life.urls=urls.size;return release(u);};
 window.Worker=class extends Worker{
  constructor(...args){super(...args);life.created++;life.max=Math.max(life.max,++life.live);}
  terminate(){life.live--;life.terminated++;super.terminate();}
  postMessage(m,...rest){
   if(m.kind==='open'){life.events=m.input.events.length;life.anchors=Number(!!m.input.checkpoint);}
   super.postMessage(m,...rest);
  }
 };
}
async function lifetime(){
 const {p}=await open(browser,'rd27',monitor);await prepare(p,'rd27');
 await act(p,'preview');await act(p,'apply');
 const confirmed=await state(p);
 for(let i=0;i<=100;i++){
  const elapsed=i?(await act(p,'rd-restart')).ms:0;
  const live=await p.evaluate(()=>({...life,history:Mappo.edit.history()}));
  assert.equal(live.live,1);assert.equal(live.max,1);assert.equal(live.created,i+1);
  assert.equal(live.terminated,i);assert.equal(live.urls,0);
  if(i)assert.equal(live.events,1);
  assert.deepEqual(live.history,confirmed.history);
  if(i%10===0)assert.deepEqual(await state(p),confirmed);
  log({phase:'replacement',i,elapsed,live,pss:footprint()});
 }
 await p.evaluate(()=>el('rd-switch').click());
 assert.equal(await p.evaluate(()=>life.live),0);
 assert.equal((await state(p)).project,confirmed.project);
 await p.close();
}
async function hosted(){
 const server=createServer((req,res)=>{
  if(req.url!=='/map'){res.writeHead(404).end();return;}
  res.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(rd27);
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 try{
  const url='http://127.0.0.1:'+server.address().port+'/map';
  const p=await browser.newPage({viewport:{width:1600,height:1000}});
  await p.route('**/*',r=>r.request().url()===url?r.continue():r.abort());
  p.on('pageerror',e=>errors.push(e.message));await p.goto(url);
  await p.evaluate(({text,id})=>{
   Mappo.world.importArchive({text,replace:true});
   const el=window.el=k=>document.getElementById('nw-'+k);
   el('entity').value=id;el('entity').dispatchEvent(new Event('change',{bubbles:true}));
   document.getElementById('rd-switch').click();
  },{text:f.text,id:f.id});
  const wait=()=>p.waitForFunction(()=>document.getElementById('rd-info').dataset.phase==='ready');
  await wait();
  await p.evaluate(()=>{el('dx').value='0';el('dy').value='.25';el('preview').click();});
  await wait();await p.evaluate(()=>el('apply').click());await wait();
  const result=await p.evaluate(()=>({history:Mappo.edit.history(),save:Mappo.world.exportArchive()}));
  assert.equal(result.history.undo,1);
  log({phase:'loopback',hash:hash(JSON.parse(result.save).project)});await p.close();
 }finally{server.close();}
}
async function compat(){
 const art=rs05Illustrated(),doc=JSON.parse(art.bytes),h=nwCreateEditorHost();
 h.open(Buffer.from(JSON.stringify(await functionalAssetsFixture())));
 const id=h.view().document.project.world.entities.find(e=>e.kind==='building').id;
 const review=h.previewLand({operation:'asset-capture',targetId:id,name:'Dispatch test'});
 h.applyMove(review,review.effects.map(x=>x.id));
 const inputs={stamp:Buffer.from(h.save()).toString(),citywide:art.bytes.toString()};
 doc.palette.city=[];inputs.illustrated=JSON.stringify(doc);
 const roof=doc.project.world.entities.find(e=>e.id===art.roofId);
 delete roof.payload.imagePlacement.warp;
 doc.requiredDomains=doc.requiredDomains.filter(k=>k!=='mappo.image-warp/1');
 inputs.flat=JSON.stringify(doc);
 for(const [kind,text] of Object.entries(inputs)){
  f.text=text;
  const {p}=await open(browser,'rd27');
  const before=await state(p);
  await p.evaluate(()=>el('rd-switch').click());
  await p.waitForFunction(()=>['ready','standard'].includes(phase()));
  assert.equal(await p.evaluate(()=>phase()),'standard');
  assert.deepEqual(await state(p),before);
  const save=await p.evaluate(()=>Mappo.world.exportArchive());
  await p.goto(files.standard);await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true});},save);
  assert.deepEqual(await state(p),before);
  const again=await p.evaluate(()=>Mappo.world.exportArchive());
  await p.goto(files.rd27);await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true});},again);
  assert.deepEqual(await state(p),before);
  log({phase:'fallback',kind,input:hash(text),before});await p.close();
 }
 f.text=fixture('s','move').text;
 const {requests}=buildUnitedCityDocument(256,{columns:16,capacityAudit:true});
 const parcel=JSON.parse(f.text).project.world.entities.find(e=>e.kind==='parcel').id;
 for(const q of [requests.split,{operation:'rotate',targetIds:[parcel],angleDegrees:90}]){
  let witness;
  for(const name of ['standard','off']){
   const {p}=await open(browser,name);
   const before=await state(p);
   const outcome=await p.evaluate(q=>{
    try{
     const review=Mappo.edit.preview(q);
     el('apply').click();
     return {effects:review.effects,history:Mappo.edit.history()};
    }catch(e){return {refusal:e.diagnostic?.code??e.code??e.message};}
   },q);
   const after=await state(p);
   if(after.history.undo){
    await act(p,'undo');await act(p,'redo');assert.deepEqual(await state(p),after);
   }else assert.deepEqual(after,before);
   witness??={outcome,after};assert.deepEqual({outcome,after},witness);
   log({phase:'standard-tool',name,q,outcome,after});await p.close();
  }
 }
}
try{
 if(test==='cold')await cold();
 else{
  browser=await launch();
  if(test==='life')await lifetime();
  if(test==='compat')await compat();
  if(test==='host')await hosted();
  finish({test,version:browser.version()});
 }
}catch(e){log({phase:'failure',message:e.stack.slice(0,1500),errors});throw e;}
finally{await browser?.close();}
