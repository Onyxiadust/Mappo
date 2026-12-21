// The offline compiler emits one classic script. Capture it while it is
// executing, before any preset or editor content can change the page.
// No document data or user-supplied text becomes executable source.
export const nwStudioBundle=globalThis.document?.currentScript?.textContent;

export function nwStudioRunner(receive){
 let worker=null,blocked=false,pending=null,serial=0,url=null,watch=null;
 function release(){
  clearTimeout(watch);
  if(url)URL.revokeObjectURL(url);
  url=null;
 }
 function close(){
  release();
  worker?.terminate();worker=null;
  const task=pending;pending=null;
  task?.reject(new Error('Superseded preview'));
 }
 function unavailable(){
  const task=pending;pending=null;blocked=true;close();
  task?.resolve(null);
 }
 function open(){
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
   if(data.ready){release();return;}
   const task=pending;
   if(!task||data.id!==task.id){data.image?.close();return;}
   if(data.stage){task.job.report(...data.stage);return;}
   pending=null;
   if(data.error)task.reject(new Error(data.error));
   else{
    if(data.image)receive(task.scene??data.result.city??data.result,data.image,task.view);
    task.resolve(data.result);
   }
  };
 }
 async function run(job,request,fallback,scene=null){
  if(!job.current())throw Error('Superseded preview');
  if(!blocked&&nwStudioBundle&&typeof Worker==='function'){
   const result=await new Promise((resolve,reject)=>{
    const id=++serial;
    pending={id,resolve,reject,job,scene,view:request.view};
    try{
     if(!worker)open();
     worker.postMessage({id,request});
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
 return {run,overview,close,abort(){if(pending)close();}};
}

export function nwServeStudio(run,render){
 const cache={};
 let recent=null;
 function send(id,result,scene,view){
  // Rendering is optional. A failed transfer must never lose the draft.
  if(scene&&view&&render&&typeof OffscreenCanvas==='function'){
   let image;
   try{
    image=render(scene,view);
    globalThis.postMessage({id,result,image},[image]);
    return;
   }catch{image?.close();}
  }
  globalThis.postMessage({id,result});
 }
 globalThis.onmessage=({data:{id,request}})=>{
  try{
   const previous=recent;recent=null;
   if(request.kind==='overview'){
    if(previous?.id===id-1)return send(id,undefined,previous.scene,request.view);
    return send(id);
   }
   const steps=run(request,cache);
   for(;;){
    const part=steps.next();
    if(part.done){
     const result=part.value;
     // The final legend determines the viewport. Keep the draft for
     // one follow-up render so the UI only needs to send dimensions.
     if(request.kind==='regional')recent={id,scene:result};
     if(request.view?.camera)globalThis.postMessage({id,stage:[96,'Drawing the edited map']});
     send(id,result,request.view?.camera?result.city:result,request.view);break;
    }
    globalThis.postMessage({id,stage:part.value});
   }
  }catch(error){
   globalThis.postMessage({id,error:error.message||'Generation failed.'});
  }
 };
 globalThis.postMessage({ready:true});
}
