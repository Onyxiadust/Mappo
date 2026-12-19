// The offline compiler emits one classic script. Capture it while it is
// executing, before any preset or editor content can change the page.
// No document data or user-supplied text becomes executable source.
const nwStudioBundle=globalThis.document?.currentScript?.textContent;

export function nwStudioRunner(){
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
   if(worker!==port)return;
   if(data.ready){release();return;}
   const task=pending;
   if(!task||data.id!==task.id)return;
   if(data.stage){task.job.report(...data.stage);return;}
   pending=null;
   if(data.error)task.reject(new Error(data.error));
   else task.resolve(data.result);
  };
 }
 async function run(job,request,fallback){
  if(!job.current())throw Error('Superseded preview');
  if(!blocked&&nwStudioBundle&&typeof Worker==='function'){
   const result=await new Promise((resolve,reject)=>{
    const id=++serial;
    pending={id,resolve,reject,job};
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
 return {run,close,abort(){if(pending)close();}};
}

export function nwServeStudio(run){
 const cache={};
 globalThis.onmessage=({data:{id,request}})=>{
  try{
   const steps=run(request,cache);
   for(;;){
    const part=steps.next();
    if(part.done){globalThis.postMessage({id,result:part.value});break;}
    globalThis.postMessage({id,stage:part.value});
   }
  }catch(error){
   globalThis.postMessage({id,error:error.message||'Generation failed.'});
  }
 };
 globalThis.postMessage({ready:true});
}
