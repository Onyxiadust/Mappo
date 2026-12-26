// Batch VI. Faults are supplied by the test browser, never by the artifact.
import assert from 'node:assert/strict';
import {route,launch,fixture,build,source,lab,act,state,hash,errors} from './royal-dispatch-lab.mjs';
const frozen=route.startsWith('rank-');
const [,layout,test]=route.match(/^(?:guard-|rank-g)([cstq])([a-z]+)$/);
const f=fixture(layout==='t'?'32':layout==='q'?'2304':layout,layout==='t'?'copy':'move');
const {log,open,prepare,finish,files,meta}=lab(frozen?'rd31':'rd27',f,{standard:source,rd23:build('rd23'),rd27:build('rd27')});
if(frozen)assert.equal(meta.digests.rd27,'0512ee923c347e8cfc90c99ac0442cf488f972b61a850c6506b2e1bb70a9aed8');
const browser=await launch();
function inject(){
 window.records=[];window.damage='';
 const create=URL.createObjectURL.bind(URL);
 URL.createObjectURL=b=>{if(b.type==='application/json')window.saved=b;return create(b);};
 HTMLAnchorElement.prototype.click=function(){if(!this.download)throw Error('Unexpected link');};
 window.Worker=class extends Worker{
  constructor(...args){
   if(window.damage==='blocked'){window.damage='';throw Error('Worker disabled by policy');}
   super(...args);
   this.addEventListener('message',e=>{
    const m=e.data;
    if(m.kind!=='apply'||m.error)return;
    if(damage==='reply'){damage='';m.result.proof.hash='bad';}
    if(damage==='before'){
     e.stopImmediatePropagation();damage='';this.terminate();this.onerror();
    }else if(damage==='after'){
     damage='';setTimeout(()=>{this.terminate();this.onerror();},0);
    }
   });
  }
  postMessage(m,...rest){
   if(m.kind!=='warm')records.push({kind:m.kind,job:m.tag.job,base:m.tag.revision,dy:m.input?.q?.dy,
    generation:m.tag.generation,at:performance.now(),checkpoint:!!m.input?.checkpoint});
   if(m.kind==='open'&&damage==='truncate'){
    damage='';m={...m,input:{...m.input,bytes:m.input.bytes.slice(0,32)}};
   }else if(m.kind==='apply'&&damage==='consent'){
    damage='';m={...m,input:{...m.input,ids:[]}};
   }else if(m.kind==='open'&&damage==='checkpoint'){
    damage='';m=structuredClone(m);m.input.checkpoint.state.commands[0].hash='bad';
   }
   super.postMessage(m,...rest);
  }
 };
}
const waitPhase=(p,k)=>p.waitForFunction(k=>phase()===k,k,{timeout:120000});
const same=(x,y)=>{
 assert(x.history.bytes<=x.history.byteLimit);
 assert.deepEqual({...x,history:{...x.history,bytes:y.history.bytes}},y);
};
async function replay(p){
 const {p:native}=await open(browser,'standard');await prepare(native,'standard');
 const small=layout==='t';
 let audit=0;
 for(let i=1;i<=66;i++){
  const key=small?(i<=54||i===57?'preview':i===55?'duplicate':i%2?'redo':'undo'):i===1?'preview':i%2?'redo':'undo';
  const advance=async page=>page.evaluate(async({key,i,id,dx})=>{
   if(key==='preview'||key==='duplicate'){
    select(id);fields('direct',dx);el('dy').value=i%2?'.25':'-.25';
    await act(key);await act('apply');
   }else await act(key);
   return Mappo.edit.history();
  },{key,i,id:f.id,dx:f.dx});
  const a=await advance(native),b=await advance(p);
  if(i<=64)assert.deepEqual(b,a);else same({history:b},{history:a});
  if(small&&i===54)assert.equal(b.undo,32);
  if(i===57)assert.equal(b.redo,0);
  log({phase:'history',i,key,a,b});
  if([56,57,64,66].includes(i)){
   const expected=await state(native);same(await state(p),expected);
   if(i===64){
    await p.evaluate(()=>{window.damage='checkpoint';el('rd-restart').click();});
    await waitPhase(p,'failed');same(await state(p),expected);
   }
   await act(p,'rd-restart');const restored=await state(p);same(restored,expected);
   log({phase:'restored',i,expected,restored});audit++;
  }
 }
 assert.equal(audit,4);await native.close();
}
try{
 const {p}=await open(browser,'rd27',inject);
 const base=await state(p);
 if(test==='startup'){
  for(const fault of ['blocked','truncate']){
   await p.evaluate(fault=>{window.damage=fault;el('rd-switch').click();},fault);
   await waitPhase(p,'standard');assert.deepEqual(await state(p),base);
   assert.equal(await p.evaluate(()=>window.damage),'');
  }
 }
 await prepare(p,'rd27');
 if(test==='history')await replay(p);
 else if(test==='intent'){
  await p.evaluate(async other=>{
   for(const kind of ['selection','input','cancel','replace']){
    fields('move',0);el('preview').click();
    if(phase()!=='review')throw Error(problem());
    if(kind==='selection')select(other);
    if(kind==='input'){el('dy').value='.5';el('dy').dispatchEvent(new Event('input',{bubbles:true}));}
    if(kind==='cancel')el('cancel').click();
    if(kind==='replace'){
     el('dy').value='.5';el('preview').click();el('dy').value='.125';el('preview').click();
    }
    const start=performance.now();
    while(phase()==='review'){
     if(performance.now()-start>15000)throw Error('Never released');
     await new Promise(requestAnimationFrame);
    }
    if(phase()!=='ready'||el('apply').disabled!==(kind!=='replace'))throw Error(kind+' '+problem());
    if(kind==='replace'&&records.at(-1).dy!==.125)throw Error('Wrong request');
    if(kind==='replace')await act('cancel');
   }
  },f.second);
  assert.deepEqual(await state(p),base);
 }else if(test==='tools'){
  await p.evaluate(id=>{
   let denied=false;
   try{Mappo.edit.preview({operation:'translate-direct',targetId:id,dx:0,dy:.25});}catch{denied=true;}
   if(!denied)throw Error('Public writer admitted');
   el('generate').click();
  },f.id);
  const box=await p.locator('#nw-map').boundingBox();
  await p.mouse.click(box.x+box.width/2,box.y+box.height/2,{button:'right'});
  await p.keyboard.press('Delete');await p.keyboard.press('Control+z');
  assert.deepEqual(await state(p),base);
  await act(p,'preview');await p.keyboard.press('e');await waitPhase(p,'ready');
  const confirmed=await state(p);assert.equal(confirmed.history.undo,1);
  await p.evaluate(()=>{window.confirm=()=>false;el('rd-switch').click();});
  assert.deepEqual(await state(p),confirmed);
  await p.evaluate(()=>{window.confirm=()=>true;el('rd-switch').click();});
  await waitPhase(p,'standard');const back=await state(p);
  assert.equal(back.project,confirmed.project);assert.equal(back.history.undo,0);
  await p.evaluate(async id=>{
   select(id);fields('move',0);el('preview').click();await frames2();
   if(el('apply').disabled||!el('effects').textContent.includes(id))throw Error(problem());
   el('cancel').click();await frames2();
  },f.second);
  assert.deepEqual(await state(p),back);log({phase:'explicit-return',confirmed,back});
 }else{
  await act(p,'preview');
  await p.evaluate(()=>{window.damage='consent';el('apply').click();});
  await waitPhase(p,'ready');assert.deepEqual(await state(p),base);
  await act(p,'preview');
  await p.evaluate(()=>{el('apply').click();el('apply').click();el('cancel').click();});
  await waitPhase(p,'ready');
  const good=await state(p);assert.equal(good.history.undo,1);
  await p.evaluate(id=>{select(id);fields('move',0);},f.second);
  await act(p,'preview');
  if(['before','after','reply'].includes(test)){
   await p.evaluate(test=>{window.damage=test;el('apply').click();},test);
   await waitPhase(p,'failed');
   const last=await state(p);
   if(test==='after'){assert.notEqual(last.project,good.project);assert.equal(last.history.undo,2);}
   else assert.deepEqual(last,good);
   const data=await p.evaluate(async()=>{
    el('preview').click();el('undo').click();el('apply').click();el('save').click();
    if(phase()!=='failed')throw Error('Write enabled on loss');
    return await saved.text();
   });
   assert.equal(hash(JSON.parse(data).project),last.project);
   const n=await browser.newPage({offline:true});
   await n.goto(files.standard);await n.evaluate(text=>Mappo.world.importArchive({text,replace:true})&&true,data);
   assert.equal(hash(await n.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project)),last.project);await n.close();
   await act(p,'rd-restart');assert.deepEqual(await state(p),last);
   const receipt=await p.evaluate(()=>({...el('rd-info').dataset}));
   if(test!=='after')assert(receipt.discarded);
   log({phase:'reconciled',test,last,confirmed:receipt.confirmed,discarded:receipt.discarded});
  }else await act(p,'cancel');
 }
 const records=await p.evaluate(()=>records);
 if(['before','after','reply'].includes(test))assert.equal(records.filter(x=>x.kind==='apply').length,3);
 if(test==='intent')assert.equal(records.filter(x=>x.kind==='review').length,5);
 log({phase:'result',test,records});finish({version:browser.version(),test});
}catch(e){log({phase:'failure',message:e.stack.slice(0,1500),errors});throw e;}
finally{await browser.close();}
