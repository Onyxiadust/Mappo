import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {route,launch,fixture,build,source,lab,worker,act,state,rotate,footprint,errors} from './royal-dispatch-lab.mjs';
const guard=route.startsWith('guard-'),finalist=route.startsWith('rank-');
const [,layout,mode,part]=route.match(/^(?:screen|guard|rank)-([cs]|8|128|512|1024|2304)([a-z]+)([0-2]?)$/);
const keys={move:'preview',direct:'preview',group:'preview',rotate:'rotate',resize:'resize',copy:'duplicate',delete:'retire'};
const input=!Object.hasOwn(keys,mode),primary=mode==='move';
const f=fixture(layout,input?'move':mode);
const variants=finalist?{standard:source,rd27:build('rd27')}:{standard:source,rd23:build('rd23')};
if(guard)variants.rd27=build('rd27');
if(!input&&!finalist)variants.rd19=build('rd19');
if(primary&&!finalist)variants.rd15=build('rd15');
const {open,prepare,files,meta,log,finish}=lab(finalist?'rd31':guard?'rd27':'rd23',f,variants,input);
if(!input&&!finalist)assert.equal(meta.digests.rd19,'4316c5f4b18c4a409940aed800aabd6177d10645431d64842ac98efc6fe71fdf');
if(primary&&!finalist)assert.equal(meta.digests.rd15,'a74ddc8c1bbe3913c6e35f9bfbf4ce3e555e100df0c88dcb8f0f63e9af05e25f');
const names=Object.keys(variants);if(!input&&!finalist)names.push('off');
if(finalist)assert.equal(meta.digests.rd27,'0512ee923c347e8cfc90c99ac0442cf488f972b61a850c6506b2e1bb70a9aed8');
const rounds=finalist?(Number(layout)?10:25):primary?8:10;
let browser;
async function quiet(p,name,audit){
 const preview=await act(p,keys[mode]);
 const effects=await p.evaluate(()=>{
  if(Mappo.edit.history().undo||el('apply').disabled)throw Error('Unconfirmed state');
  return el('effects').textContent.trim().split('\n');
 });
 assert(effects.length&&effects.every(Boolean));
 const apply=await act(p,'apply');
 const inspector=await p.evaluate(()=>['selected-kind','selected-id','selection-count','counts'].map(k=>el(k).textContent));
 const after=await state(p);assert.equal(after.history.undo,1);
 if(name==='rd23'||name==='rd27')await p.evaluate(()=>{
  const m=JSON.parse(el('rd-info').dataset.metrics);
  if(!m.projectionHits||m.wordRanges!==0||el('rd-info').dataset.handoff!=='canonical')throw Error('Wrong candidate');
 });
 const undo=await act(p,'undo'),back=await state(p);
 assert.equal(back.history.redo,1);
 const redo=await act(p,'redo');assert.deepEqual(await state(p),after);
 await p.evaluate(async id=>{select(id);fields('move',0);await frames2();},f.second);
 const nextReview=await act(p,'preview'),nextApply=await act(p,'apply'),next=await state(p);
 assert.notEqual(next.project,after.project);
 if(audit){
  // Stale consent and an impossible displacement must never change the city.
  await p.evaluate(async()=>{
   fields('move',0);await act('preview');
   el('dy').value='.5';el('dy').dispatchEvent(new Event('input',{bubbles:true}));
   el('apply').click();await frames2();
   if(!el('apply').disabled)throw Error('Stale consent');
   el('dy').value='1000000000';await act('preview',false);
   if(!el('apply').disabled)throw Error('Invalid move offered');
  });
  assert.deepEqual(await state(p),next);
  const bytes=await p.evaluate(()=>Mappo.world.exportArchive());
  await p.goto(files.standard);
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true});},bytes);
  const reopened=await state(p);assert.equal(reopened.project,next.project);assert.equal(reopened.save,next.save);
  assert.equal(reopened.history.undo,0);
 }
 return {preview,apply,undo,redo,nextReview,nextApply,witness:{effects,after,inspector,back,next,audit}};
}
async function interact(p,name){
 const op=mode.startsWith('a')?'apply':'preview',pan=mode.endsWith('pan'),escape=mode==='escape';
 await p.evaluate(async()=>{el('fit').click();el('map').focus();await frames2();});
 if(op==='apply')await act(p,'preview');
 const box=await p.locator('#nw-map').boundingBox(),x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
 await p.mouse.move(x,y);await wait(80);
 let signal;
 const ack=new Promise(resolve=>{signal=resolve;});
 await p.exposeFunction('started',()=>signal());
 const job=p.evaluate(({op,pan,escape,w})=>{
  if(!window.pose||el(op).disabled)throw Error(problem());
  const s=window.trial={base:window.pose,start:Date.now(),gap:0};
  let last=s.start;
  function frame(){
   const now=Date.now();s.gap=Math.max(s.gap,now-last);last=now;
   if(!s.first||!s.completed)requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const event=escape?'keydown':pan?'pointermove':'wheel';
  const mark=()=>{
   if(s.marked)return;
   s.marked=Date.now();
   frames2().then(()=>s.first=Date.now());
  };
  window.present=()=>{
   if(!s.trusted||escape)return;
   if(pan?pose.x!==s.base.x:pose.zoom!==s.base.zoom){s.final=pose;mark();}
  };
  const observe=e=>{
   if(!e.isTrusted||(pan&&e.buttons!==4)||(escape&&e.key!=='Escape'))return;
   s.trusted=Date.now();
   if(escape){
    // Chromium can run a microtask between capture listeners. Observe
    // the actual status mutation even when it occurs after that checkpoint.
    if(w){
     const observer=new MutationObserver(()=>{
      if(el('rd-info').textContent.startsWith('Preview canceled')){mark();observer.disconnect();}
     });
     observer.observe(el('rd-info'),{childList:true,subtree:true,characterData:true});
    }
    const ready=async()=>{
     if(!el('apply').disabled||el('effects').textContent||w&&phase()!=='ready')return requestAnimationFrame(ready);
     s.free=Date.now();mark();await frames2();
     s.dispatched=Date.now();el('dy').value='.5';el('preview').click();
     s.accepted=w?phase()==='review':!el('apply').disabled;
    };
    queueMicrotask(()=>{
     if(w&&el('rd-info').textContent.startsWith('Preview canceled'))mark();
     requestAnimationFrame(ready);
    });
   }
  };
  if(escape)window.escapeProbe=observe;else window.addEventListener(event,observe,true);
  window.started();el(op).click();
  const check=()=>{
   if(w&&phase()==='failed')throw Error(problem());
   if(!w||phase()==='ready')s.completed=Date.now();
   else requestAnimationFrame(check);
  };
  check();
 },{op,pan,escape,w:worker(name)});
 await Promise.race([ack,job.then(()=>ack)]);await wait(45);
 const sent=Date.now();
 if(escape)await p.keyboard.press('Escape');
 else if(pan){
  await p.mouse.down({button:'middle'});await p.mouse.move(x+34,y+16);await p.mouse.up({button:'middle'});
 }else await p.mouse.wheel(0,-120);
 await job;
 await p.waitForFunction(({w,escape})=>trial.first&&trial.completed&&(!w||phase()==='ready')&&(!escape||trial.accepted&&!el('apply').disabled),
  {w:worker(name),escape},{timeout:15000}).catch(async e=>{throw Error(e.message+JSON.stringify(await p.evaluate(()=>[trial,problem()])));});
 const s=await p.evaluate(()=>({...trial,effects:el('effects').textContent}));
 assert(s.trusted>=sent-5&&s.first>=s.trusted);
 const final=await state(p);
 assert.equal(final.history.undo,+(op==='apply'));
 if(op==='preview')assert(s.effects.includes(f.id));
 return {input:{...s,sent,delay:s.first-sent,completion:s.completed-s.start,offset:sent-s.start,during:sent<s.completed,release:escape?s.free-sent:null},witness:{final,effects:s.effects}};
}
let count=0;
try{
 for(let i=-3;i<rounds;i++){
  const order=rotate(names,i+3+Number(part));
  let reference;
  for(const name of order){
   const cold=i===-3;if(!browser)browser=await launch();
   const stage=cold?'cold':i<0?'warmup':'measured';
   log({phase:'start',name,i,stage});
   const memory=[];
   const timer=cold?setInterval(()=>memory.push(footprint()),100):null;
   const {p,map,generated}=await open(browser,name);
   try{
    const setup=await prepare(p,name);
    const result=input?await interact(p,name):await quiet(p,name,cold);
    log({phase:'result',name,i,stage,map,generated,setup,...result,...(cold?{memory}:{})});
    reference??=result.witness;assert.deepEqual(result.witness,reference);count++;
   }finally{
    clearInterval(timer);await p.close();
    if(cold){await browser.close();browser=null;}
   }
  }
 }
 finish({version:browser.version(),count,rounds,names});
}catch(e){log({phase:'failure',message:e.stack.slice(0,1800),errors:errors.slice(0,3)});throw e;}
finally{await browser?.close();}
