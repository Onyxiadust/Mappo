import {roxKernel} from "./kernel.js";

// This source profile is selected only by the ROX build. It never writes
// project settings, presets, browser storage or a desktop preference.
export const roxEngine=(()=>{
 const fragment=globalThis.__roxWorkerMode??globalThis.location?.hash?.slice(1)??'';
 const fields=fragment.split('&');
 const mode=fields.includes('rox=rust')?'rust':fields.includes('rox=fallback')?'fallback':'js';
 const trace=fields.includes('trace=1');
 const time=()=>globalThis.performance.now();
 const counter={rust:0,js:0,fallback:0,prepared:0,points:0,bytesIn:0,bytesOut:0,
   packMs:0,kernelMs:0,readMs:0,errors:0};
 const started=trace?time():0;
 let api=null,loadError=null,generation=0;
 if(mode!=='js'){
  try{
   const bytes=mode==='fallback'?new Uint8Array(4):
    Uint8Array.fromBase64?Uint8Array.fromBase64(roxKernel):
      Uint8Array.from(globalThis.atob(roxKernel),v=>v.charCodeAt(0));
   const module=new WebAssembly.Module(bytes);
   if(WebAssembly.Module.imports(module).length)throw new Error('Unexpected ROX module imports');
   const wasm=new WebAssembly.Instance(module,{}).exports;
   if(wasm.rox_abi()!==1)throw new Error('Incompatible ROX module');
   api=wasm;
  }catch(error){
   loadError=String(error.message??error);
   if(mode==='rust')throw error;
  }
 }
 const loadMs=trace?time()-started:null;
 function stats(){
  return {mode,trace,wasmReady:!!api,loadError,loadMs,
   wasmBytes:api?.memory.buffer.byteLength??0,
   operations:{householdVacancy:{...counter,
    nativeBatches:api?.rox_batches()??0,nativePrepared:api?.rox_prepared()??0}}};
 }
 Object.defineProperty(globalThis,'__ROX',{value:Object.freeze({mode,stats}),configurable:true});
 function fail(code){
  counter.errors++;
  throw new Error('ROX household vacancy failed ('+code+')');
 }
 function prepareLot(data,packStart=0){
  if(!api)fail('not initialized');
  const copyStart=trace?time():0;
  const handle=++generation;
  const address=api.rox_reserve(data.length)>>>0;
  if(!address)fail('reserve');
  new Float64Array(api.memory.buffer,address,data.length).set(data);
  const ready=trace?time():0;
  const problem=api.rox_prepare();
  if(problem!==0)fail(problem);
  const offset=api.rox_flags()>>>0,capacity=api.rox_capacity()>>>0;
  const flags=new Uint8Array(api.memory.buffer,offset,capacity);
  counter.prepared++;
  counter.bytesIn+=data.byteLength;
  if(trace){
   counter.packMs+=ready-(packStart||copyStart);
   counter.kernelMs+=time()-ready;
  }
  return {batch(width,radius){
   if(handle!==generation)fail('stale lot');
   const start=trace?time():0;
   const count=api.rox_batch(width,radius);
   const done=trace?time():0;
   if(count<0||count>capacity||flags.buffer!==api.memory.buffer)fail(count);
   // A batch is consumed synchronously, before another household item can
   // reuse its output. Limit the view to the actual number of candidates.
   const result=count===capacity?flags:flags.subarray(0,count);
   counter.rust++;
   counter.points+=count;
   counter.bytesIn+=16;
   counter.bytesOut+=count;
   if(trace){
    counter.kernelMs+=done-start;
    counter.readMs+=time()-done;
   }
   return result;
  }};
 }
 return Object.freeze({
  trace,
  prepareLot,
  useRust(){
   if(api)return true;
   if(mode==='rust')fail('strict Rust unavailable');
   counter.js++;
   if(mode==='fallback')counter.fallback++;
   return false;
  },
  workerSource(source){
   if(!source||mode==='js'&&!trace)return source;
   // Never splice a URL, map, or user-controlled text into worker code.
   const constant=mode==='rust'?'rox=rust':mode==='fallback'?'rox=fallback':'rox=js';
   return "globalThis.__roxWorkerMode='"+constant+(trace?'&trace=1':'')+"';\n"+source;
  }
 });
})();
