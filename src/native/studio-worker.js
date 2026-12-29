import {nwLedgerMeasure} from './engine/world-ledger.js';
// The offline compiler emits one classic script. Capture it while it is
// executing, before any preset or editor content can change the page.
// No document data or user-supplied text becomes executable source.
export const nwStudioBundle=globalThis.document?.currentScript?.textContent;

export function nwStudioRunner(receive,observe=null){
 let worker=null,blocked=false,pending=null,serial=0,url=null,watch=null;
 // Generation and camera requests have separate reply channels. At most one
 // bitmap is in flight and one newer view can wait. Never queue a pan trail.
 let streetTask=null;
 let resident=null,flight=null,latest=null,sequence=0;
 // A prepared archive is detached data, never editor authority. Match every
 // source byte and every appearance setting before giving it to normal open.
 let retryWarm=null,pendingWarm=null,warm=null,warmTimer,warmFrame=null,terrain=null,firstOverview=true;
 function same(a,b){
  if(!a||!b||a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
 }
 const settings=view=>[view.density,view.detail,view.coverage];
 function discard(){
  if(warmFrame!==null)cancelAnimationFrame(warmFrame);
  warmFrame=null;clearTimeout(warmTimer);retryWarm=pendingWarm=warm=null;
 }
 function prepare(scene,view,owner){
  if(!scene?.bytes||!view||scene.forestDrafts?.size||!scene.summary?.buildings)return;
  // Starting the timer on worker delivery can put a long, speculative
  // decoration pass ahead of the very first input on the painted map.
  // Let the browser present it first, then allow an immediate reroll.
  // The first map on a fresh port also pays for editor startup and
  // canvas upload. Give it a longer input window than subsequent maps.
  warm={scene,owner,values:settings(view),original:scene.bytes.slice()};
  const grace=firstOverview?950:650;
  firstOverview=false;
  function arm(){
   warmFrame=null;
   warmTimer=setTimeout(build,grace);
  }
  if(typeof requestAnimationFrame==='function'){
   warmFrame=requestAnimationFrame(()=>{warmFrame=requestAnimationFrame(arm);});
  }else arm();
  function build(){
   if(!worker||pending||resident?.id!==owner||resident.scene!==scene)return;
   // A camera request owns the port until the newest frame completes.
   // Retain just this draft's timer, never queue work behind a pan.
   if(flight){retryWarm=arm;return;}
   if(!warm||warm.scene!==scene||!same(warm.original,scene.bytes))return;
   const task=warm;
   task.start=performance.now();
   try{
    pendingWarm=task;
    worker.postMessage({prepare:owner,view:{...view,prepare:true}});
   }catch{pendingWarm=null;}
  }
 }
 function take(scene,view,capture=null){
  const ready=warm;
  discard();
  if(!ready||!view||scene!==ready.scene||scene.forestDrafts?.size||
     !settings(view).every((v,i)=>v===ready.values[i])||!same(ready.original,scene.bytes))return null;
  if(ready.hint)capture?.(ready.hint);
  return ready.bytes??null;
 }
 function cancelFrame(keepBackdrop=false){
  latest=null;
  // A whole-map image is independent of the camera. Let an already
  // dispatched draw finish across pans, but not across draft changes.
  if(flight&&!(keepBackdrop&&flight.view.backdrop))flight.done=null;
 }
 function pump(){
  if(!latest||flight)return;
  const task=flight=latest;latest=null;
  try{
   // Rebind once after Undo or Discard. A queued view can be superseded
   // before dispatch, so ownership only changes when the clone succeeds.
   const source=resident?.scene===task.scene?undefined:task.scene;
   const owner=source?-task.id:resident.id;
   worker.postMessage({frame:task.id,owner,view:task.view,source});
   if(source)resident={id:owner,scene:source};
  }
  catch{flight=null;resident=null;queueMicrotask(()=>task.done?.(null));}
 }
 function refine(scene,view,done,restore=false){
  if(!worker||pending||!scene||resident?.scene!==scene&&!(restore&&scene.plan))return false;
  if(view.backdrop&&(flight||latest||pendingWarm))return false;
  cancelFrame(flight?.scene===scene);
  latest={id:++sequence,scene,view,done};
  pump();return true;
 }
 // Read-only sketches never replace the active preview, its saved
 // terrain or a pending handoff. Only the latest open card can use one.
 function surveyStreets(source,entity,seed,done){
  if(!worker||pending)return false;
  const token=++sequence;
  const owner=resident?.scene===source?resident.id:null;
  try{
   worker.postMessage({streetSurvey:token,owner,source:owner?undefined:source,entity,seed});
   streetTask={token,done};return true;
  }catch{return false;}
 }
 function release(){
  clearTimeout(watch);
  if(url)URL.revokeObjectURL(url);
  url=null;
 }
 function close(){
  streetTask=null;
  if(pendingWarm)nwLedgerMeasure.watch?.studio('discarded',{wait:performance.now()-pendingWarm.start});
  if(pending)nwLedgerMeasure.watch?.studio('cancelled',{wait:performance.now()-pending.start});
  discard();terrain=null;release();cancelFrame();resident=flight=null;
  worker?.terminate();worker=null;
  const task=pending;pending=null;
  task?.reject(new Error('Superseded preview'));
 }
 function unavailable(){
  const resume=latest?.done??flight?.done;
  const task=pending;pending=null;blocked=true;close();resume?.(null);
  task?.resolve(null);
 }
 function open(){
  firstOverview=true;
  url=URL.createObjectURL(new Blob([nwStudioBundle],{type:'text/javascript'}));
  const port=worker=new Worker(url,{name:'Mappo Generation Studio'});
  watch=setTimeout(()=>{if(worker===port)unavailable();},8000);
  port.onerror=e=>{
   if(worker!==port)return;
   e.preventDefault();unavailable();
  };
  port.onmessageerror=()=>{if(worker===port)unavailable();};
  port.onmessage=({data})=>{
   if(worker!==port){data.image?.close();return;}
   if(data.streetSurvey){
    if(streetTask?.token===data.streetSurvey){
     const task=streetTask;streetTask=null;task.done(data.plan);
    }
    return;
   }
   if(data.ready){release();return;}
   if(data.survey){
    if(warm?.owner===data.survey&&resident?.id===data.survey)warm.hint=data.hint;
    return;
   }
   if(data.prepared){
    if(pendingWarm?.owner===data.prepared&&resident?.id===data.prepared){
     if(data.bytes instanceof Uint8Array)warm={...pendingWarm,bytes:data.bytes};
     pendingWarm=null;
     nwLedgerMeasure.watch?.studio('prepare',{total:data.ms,bytes:data.bytes?.length??0});
    }
    return;
   }
   if(data.frame){
    if(flight?.id!==data.frame){data.image?.close();return;}
    const done=flight.done;flight=null;
    if(done){
     if(!data.image)resident=null;
     done(data.image??null,data.timing);
    }else data.image?.close();
    pump();
    if(!flight&&retryWarm){
     const retry=retryWarm;retryWarm=null;retry();
    }
    return;
   }
   const task=pending;
   if(!task||data.id!==task.id){data.image?.close();return;}
   if(data.stage){task.job.report(...data.stage);return;}
   pending=null;
   if(data.metrics){
    const wait=performance.now()-task.start;
    nwLedgerMeasure.watch?.studio(task.kind==='overview'?'delivery':task.kind,
     {...data.metrics,wait,delivery:Math.max(0,wait-(data.metrics.total??0)-(data.timing?.total??0))});
   }
   if(data.error)task.reject(new Error(data.error));
   else{
    const scene=task.scene??data.result?.city??data.result;
    if(data.owner&&scene)resident={scene,id:data.owner};
    if(data.image){
     observe?.(data.timing);
     receive(scene,data.image,task.view);
    }
    if(task.kind==='terrain'&&scene?.bytes)terrain={scene,bytes:scene.bytes.slice()};
    if(data.owner&&data.image&&(task.kind==='overview'||data.result?.city===scene))
     prepare(scene,task.view,data.owner);
    task.resolve(data.result);
   }
  };
 }
 async function run(job,request,fallback,scene=null){
  if(!job.current())throw Error('Superseded preview');
  if(!blocked&&nwStudioBundle&&typeof Worker==='function'){
   const result=await new Promise((resolve,reject)=>{
    if(pendingWarm)nwLedgerMeasure.watch?.studio('discarded',{wait:performance.now()-pendingWarm.start});
    cancelFrame();discard();resident=null;
    const id=++serial;
    if(request.kind==='terrain')terrain=null;
    pending={id,resolve,reject,job,scene,view:request.view,kind:request.kind,start:performance.now()};
    try{
     if(!worker)open();
     // Only the first regional request after a terrain response can omit
     // its immutable input. A new port, a changed shoreline or a missing
     // acknowledgement always sends the complete draft.
     if(request.kind==='regional'&&terrain){
      if(request.source===terrain.scene&&same(terrain.bytes,request.source.bytes))
       request={...request,source:null,fromTerrain:true};
      terrain=null;
     }
     worker.postMessage({id,request,measure:!!nwLedgerMeasure.watch});
    }catch{unavailable();}
   });
   if(!job.current())throw Error('Superseded preview');
   if(result!==null)return result;
  }
  // Restricted browsers retain the cooperative, same-thread implementation.
  return fallback();
 }
 async function overview(job,scene,view){
  if(worker)await run(job,{kind:'overview',view},()=>null,scene);
 }
 return {run,overview,take,close,surveyStreets,refine,cancelFrame,abort(){if(pending)close();}};
}

export function nwServeStudio(run,render,survey){
 const cache={};
 let recent=null;
 let metrics=null;
 function send(id,result,scene,view){
  const owner=recent?.id;
  // Rendering is optional. A failed transfer must never lose the draft.
  if(scene&&view&&render&&typeof OffscreenCanvas==='function'){
   let image;
   try{
    const timing={};
    const handoff=result===undefined||result?.city===scene;
    image=render(scene,handoff?{...view,handoff}:view,timing);
    const hint=timing.hint;delete timing.hint;
    globalThis.postMessage({id,result,image,owner,timing,metrics},[image]);
    if(hint&&owner&&handoff&&recent.scene===scene){
     try{globalThis.postMessage({survey:owner,hint});}catch{/* The editor recomputes missing survey rows. */}
    }
    return;
   }catch{image?.close();}
  }
  globalThis.postMessage({id,result,owner,metrics});
 }
 globalThis.onmessage=({data:{id,request,frame,owner,view,source,prepare,measure,streetSurvey,entity,seed}})=>{
  if(streetSurvey){
   let plan;
   try{
    const base=source??(owner===recent?.id?recent.scene:null);
    if(base)plan=survey(base,entity,seed);
   }catch{/* The normal validation path will explain a rejected layout. */}
   globalThis.postMessage({streetSurvey,plan});return;
  }
  if(prepare){
   if(!render||recent?.id!==prepare||!recent.scene.bytes||!view?.prepare)return;
   const start=performance.now();
   try{
    const bytes=render(recent.scene,view);
    globalThis.postMessage({prepared:prepare,bytes,ms:performance.now()-start},[bytes.buffer]);
   }catch{globalThis.postMessage({prepared:prepare,ms:performance.now()-start});}
   return;
  }
  if(frame){
   let image;
   try{
    if(source?.plan&&owner===-frame)recent={id:owner,scene:source};
    if(!recent||owner!==recent.id||!render||typeof OffscreenCanvas!=='function')return globalThis.postMessage({frame});
    const timing={};
    image=render(recent.scene,view,timing);
    globalThis.postMessage({frame,image,timing},[image]);
   }catch{image?.close();globalThis.postMessage({frame});}
   return;
  }
  const start=measure?performance.now():0;
  metrics=measure?{candidates:[],admissions:0,encode:0,open:0,probe:0,encoded:0,hits:0,misses:0,omitted:0}:null;
  nwLedgerMeasure.generation=metrics;
  let last=start,phase='setup';
  function mark(code){
   if(!metrics)return;
   const now=performance.now();
   metrics[phase]=(metrics[phase]??0)+now-last;last=now;
   metrics.phase=code;
   phase=code<12?'land':code<30?'sites':code<47?'centers':code<52?'streets':
    code<60?'lots':code<79?'hills':code<85?'districts':code<94?'vegetation':'finish';
  }
  try{
   if(request.kind==='overview'){
    if(metrics)metrics={};
    if(recent?.id===id-1)return send(id,undefined,recent.scene,request.view);
    recent=null;return send(id);
   }
   recent=null;
   if(request.kind==='regional'&&request.fromTerrain){
    if(!cache.base)throw Error('Terrain preview expired.');
    request.source=cache.base;
    if(metrics)metrics.omitted=cache.base.bytes.length;
   }
   const steps=run(request,cache);
   for(;;){
    const part=steps.next();
    if(part.done){
     mark(100);
     const result=part.value;
     if(metrics){
      metrics.total=last-start;
      metrics.bytes=(result?.city??result)?.bytes?.length??0;
     }
     // Retain the exact immutable generation for later camera renders.
     // Replacements get a new owner even when the world ID is unchanged.
     const scene=result?.city??result;
     if(scene?.plan)recent={id,scene};
     if(request.view?.camera)globalThis.postMessage({id,stage:[96,'Drawing the edited map']});
     send(id,result,request.view?.camera?result.city:result,request.view);break;
    }
    mark(part.value[0]);
    globalThis.postMessage({id,stage:part.value});
   }
  }catch(error){
   globalThis.postMessage({id,error:error.message||'Generation failed.',metrics});
  }finally{nwLedgerMeasure.generation=null;metrics=null;}
 };
 globalThis.postMessage({ready:true});
}
