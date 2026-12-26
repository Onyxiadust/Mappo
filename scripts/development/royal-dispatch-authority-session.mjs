import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export async function runAuthority({browser,round,build="authority",candidate,city,reference,mode,hash,frames,sequence,ids,log,rows,compareMeter,faults}){
 const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1,offline:true});
 page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))faults.push(r.url().slice(0,80));});
 await page.addInitScript(()=>{
  window.el=k=>document.getElementById('nw-'+k);
  const create=URL.createObjectURL.bind(URL);
  URL.createObjectURL=b=>{if(b.type==='application/json')window.saved=b;return create(b);};
  HTMLAnchorElement.prototype.click=function(){if(!this.download)throw Error('Unexpected link');};
  window.Worker=class extends Worker{
   constructor(...args){
    super(...args);
    this.addEventListener('message',e=>{
     if(!window.killAt||e.data.kind!=='undo'||e.data.error)return;
     const kill=()=>{this.terminate();this.dispatchEvent(new Event('error'));};
     if(window.killAt==='before'){e.stopImmediatePropagation();kill();}else setTimeout(kill,0);
     window.killAt=null;
    });
   }
   postMessage(m,...args){
    if(window.corrupt&&m.kind==='open'){
     m=structuredClone(m);m.input.events[0].proof[window.corrupt]='invalid';window.corrupt=null;
    }
    if(window.deny&&m.kind==='apply'){m=structuredClone(m);m.input.ids=['unapproved'];window.deny=false;}
    super.postMessage(m,...args);
   }
  };
  window.action=async k=>{
   const t=performance.now();
   if(el(k).disabled)throw Error('Disabled '+k+' '+el('status').textContent);
   el(k).click();if(k==='apply')el(k).click();
   const s=el('status');
   while(s.dataset.phase!=='ready'){
    if(s.dataset.phase==='failed'||performance.now()-t>30000)throw Error(k+' '+s.textContent);
    await new Promise(requestAnimationFrame);
   }
   await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
   return {ms:performance.now()-t,status:s.textContent,...{data:{...s.dataset}},
    effects:el('effects').textContent,history:JSON.parse(el('history').dataset.value),cleared:el('apply').disabled};
  };
 });
 const action=k=>page.evaluate(k=>action(k),k);
 const wait=async()=>{
  await page.waitForFunction(()=>['ready','failed'].includes(el('status').dataset.phase));
  assert.equal(await page.evaluate(()=>el('status').dataset.phase),'ready',await page.evaluate(()=>el('status').textContent));
 };
 const save=async()=>JSON.parse(await page.evaluate(async()=>{
  window.saved=null;await action('save');return saved.text();
 }));
 try{
  log({phase:'opening',build,round});
  await page.goto(pathToFileURL(resolve(candidate)).href);
  await page.setInputFiles('#nw-open',city);await wait();
  await page.evaluate(mode=>{el('unified').checked=mode==='edit';},mode);
  const states=[hash((await save()).project)];
  let undo=0;
  for(const [i,[index,camera,dy,commit=false]] of sequence.entries()){
   const target=ids[index],id={round,build,i,target,dy,camera,commit};
   log({phase:'start',...id});
   const start=performance.now();
   await page.evaluate(({target,camera,dy})=>{
    const select=el('entity');
    if(select.value!==target){select.value=target;select.dispatchEvent(new Event('change',{bubbles:true}));}
    if(select.value!==target)throw Error('Missing target');
    el('dx').value='0';el('dy').value=String(dy);
    if(!['pan','stay'].includes(camera))el(camera).click();
   },id);
   if(camera==='pan'){
    const box=await page.locator('#nw-map').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    await page.mouse.move(x,y);await page.mouse.down({button:'middle'});
    await page.mouse.move(x+35,y+24,{steps:3});await page.mouse.up({button:'middle'});await page.mouse.move(1,1);
   }
   await page.evaluate(frames);
   const selected=performance.now(),review=await action('preview');
   assert(!review.cleared&&review.effects.includes(target),review.status);
   const decision=await action(commit?'apply':'cancel'),visible=performance.now()-start;
   if(commit)undo++;
   assert(decision.cleared&&!decision.effects&&decision.data.error==='false',decision.status);
   assert.equal(+decision.data.generation,1);assert.equal(+decision.data.reviews,i+1);
   assert.equal(+decision.data.writes,undo);assert.equal(decision.history.undo,undo);
   let pixels=null;
   if(commit){
    pixels=await page.evaluate(()=>{
     const c=el('map'),ctx=c.getContext('2d'),read=()=>ctx.getImageData(0,0,c.width,c.height).data;
     const a=read();window.dispatchEvent(new Event('resize'));const b=read();
     let diff=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])diff++;
     return diff;
    });
    assert.equal(pixels,0,'Pixels differ on '+build+' step '+i);
   }
   const archive=await save(),project=hash(archive.project),pose=archive.workspace.view.camera;
   if(camera==='pan')assert.notDeepEqual(pose,rows.at(-1).pose);
   if(camera.startsWith('zoom'))assert.notEqual(pose.zoom,rows.at(-1).pose.zoom);
   const spent=+review.data.spent;
   compareMeter(build+'-review-'+i,spent);
   const witness={effects:review.effects,project,history:decision.history};
   if(!commit)witness.spent=spent;
   assert.deepEqual(witness,reference.get(i));
   if(commit)states.push(project);
   const row={...id,...witness,pose,spent,selection:selected-start,review:review.ms,decision:decision.ms,visible,ready:visible,
    resync:0,pixels,reused:commit&&decision.data.reused==='true',reviewCosts:JSON.parse(review.data.costs),decisionCosts:JSON.parse(decision.data.costs),
    reviewDraw:+review.data.draw,decisionDraw:+decision.data.draw,workerMs:+decision.data.ms,compact:commit&&decision.data.compact==='true'};
   rows.push(row);log({phase:'measured',...row});
  }
  const check=async n=>{
   assert.equal(hash((await save()).project),states[n]);
   const h=await page.evaluate(()=>JSON.parse(el('history').dataset.value));
   assert.deepEqual([h.undo,h.redo],[n,6-n]);
  };
  await page.evaluate(()=>{el('dy').value='0.125';});
  await action('preview');await page.evaluate(()=>{el('dy').value='0.375';});
  assert((await action('apply')).cleared);await check(6);
  await page.evaluate(()=>{el('dy').value='0.125';window.deny=true;});
  await action('preview');assert.match((await action('apply')).status,/consent/);await check(6);
  for(const [boundary,n] of [['before',6],['after',5]]){
   await page.evaluate(b=>{window.killAt=b;el('undo').click();},boundary);
   await page.waitForFunction(()=>el('status').dataset.phase==='failed');
   assert(await page.evaluate(()=>el('apply').disabled&&el('undo').disabled&&el('redo').disabled));
   await action('recover');await check(n);log({phase:'recovered',build,boundary,n,round});
  }
  await action('redo');await check(6);await action('undo');await check(5);await action('redo');await check(6);
  const copy=await save();
  await page.setInputFiles('#nw-open',{name:'copy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(copy))});
  await wait();assert.equal(hash((await save()).project),states[6]);
  assert(await page.evaluate(()=>el('undo').disabled&&el('redo').disabled));
  await page.setInputFiles('#nw-open',city);await wait();
  await page.evaluate(target=>{
   el('entity').value=target;el('entity').dispatchEvent(new Event('change'));
   el('operation').value='rotate';el('operation').dispatchEvent(new Event('input'));el('angle').value='1';
  },ids[0]);
  const rotation=await action('preview'),rotated=await action('apply');
  const witness={effects:rotation.effects,history:rotated.history,project:hash((await save()).project)};
  assert.deepEqual(witness,reference.get('rotation'));assert.notEqual(witness.project,states[0]);
  if(build==='authority'){
   await page.evaluate(key=>{window.corrupt=key;el('recover').click();},round?'orderHash':'hash');
   await page.waitForFunction(()=>el('status').dataset.phase==='failed');
   assert(await page.evaluate(()=>el('status').textContent.includes('Recovery history or project mismatch')&&
    el('undo').disabled&&el('apply').disabled&&el('save').disabled));
   log({phase:'mismatch-blocked',round});
  }
  await action('recover');assert.equal(hash((await save()).project),witness.project);
  await action('undo');assert.equal(hash((await save()).project),states[0]);
  await action('redo');assert.equal(hash((await save()).project),witness.project);
  log({phase:'rotation',build,round,...witness});
  log({phase:'verified',build,round,undoRedo:true,reopened:true,stale:true,consent:true,states});
 }catch(e){
  log({phase:'failure',build,round,message:e.stack.slice(0,800),faults,ui:await page.evaluate(()=>el('status').textContent).catch(()=>null)});
  throw e;
 }finally{await page.close();}
}
