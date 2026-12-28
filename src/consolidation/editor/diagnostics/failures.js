// Only the latest failure pins an immutable document. No archive is encoded
// during a gesture. Raw details never enter the persisted lag recorder.
import {host,saveWorkspace,win} from 'mappo:context';
import {nwGetDiagnostic,nwGetDiagnosticCauses,nwEncodeNativeDocument} from 'mappo:native';

export function watchFailures(){
 const rows=[],identities=new WeakMap();
 let latest=null,sequence=0,used=0;
 function clear(){rows.length=0;used=0;latest=null;sequence++;}
 function current(){
  if(latest&&host.view()?.session!==latest.session)clear();
  return {count:rows.length,sequence,revision:latest?.revision,older:!!latest&&host.view()?.revision!==latest.revision,summary:latest?.entry.displayMessage??latest?.entry.code};
 }
 // Take only plain data, without invoking getters or toJSON on a failed
 // public input. Large asset imports, binary content and malformed requests
 // are evidence only. Never misrepresent a partial request as replayable.
 function copyRequest(input){
  let budget=16384,nodes=2048;
  function copy(value,depth){
   if(depth>12||--nodes<0)throw new Error();
   if(value===null||typeof value==='boolean'||Number.isFinite(value))return value;
   if(typeof value==='string'&&(budget-=value.length)>=0)return value;
   if(!value||typeof value!=='object')throw new Error();
   const list=Array.isArray(value),proto=Object.getPrototypeOf(value);
   if(list?proto!==Array.prototype:proto!==Object.prototype&&proto!==null)throw new Error();
   const result=list?[]:{},keys=Reflect.ownKeys(value);
   if(keys.length>2048||list&&keys.length!==value.length+1)throw new Error();
   for(const k of keys){
    if(list&&k==='length')continue;
    if(typeof k!=='string'||k.length>80||['__proto__','constructor','prototype','text','archive','project','dataUrl','dataURL','image','base64','bytes'].includes(k)||
       list&&k!==String(result.length))throw new Error();
    const d=Object.getOwnPropertyDescriptor(value,k);
    if(!d?.enumerable||!Object.hasOwn(d,'value'))throw new Error();
    result[k]=copy(d.value,depth+1);
   }
   return result;
  }
  return copy(input,0);
 }
 function targets(world,q){
  const request=q?.edit??q;
  if(!request?.targetIds&&!request?.targetId)return [];
  const ids=new Set(request?.targetIds??[request?.targetId]);
  const selected=[];
  for(const e of world.entities){
   if(!ids.has(e.id))continue;
   const target={id:e.id,kind:e.kind},g=e.geometry;
   const point=g.transform??g.position;
   if(Number.isFinite(point?.x)&&Number.isFinite(point?.y)){
    target.from={x:point.x,y:point.y};
   }else if(g.polygons?.length){
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const polygon of g.polygons)for(const p of polygon.outer){
     x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);
    }
    target.anchor='bounds-center';target.from={x:(x0+x1)/2,y:(y0+y1)/2};
   }
   if(target.from&&Number.isFinite(request.dx)&&Number.isFinite(request.dy))
    target.attempted={x:target.from.x+request.dx,y:target.from.y+request.dy};
   selected.push(target);
   if(selected.length>=32||selected.length===ids.size)break;
  }
  return selected;
 }
 function capture(error,method,input,indexed=false){
  const view=host.view();
  if(!view||!input||!error||typeof error!=='object'||identities.has(error))return;
  current();
  const d=nwGetDiagnostic(error);
  const entry={at:Date.now(),revision:view.revision,worldId:view.document.project.world.id,
   method,code:d?.code??'UNEXPECTED',message:d?.message??'Unexpected edit failure',diagnostic:d,
   causes:nwGetDiagnosticCauses(error).slice(0,8),indexed,request:null};
  try{
   const request=copyRequest(input);
   if(typeof request.operation==='string'&&request.operation.length<=80){
    entry.targets=targets(view.document.project.world,request);
    entry.request=request;
   }
  }catch{/* Preserve the failure code when the payload is unsafe to copy. */}
  let size=JSON.stringify(entry).length;
  if(size>32768){
   entry.request=null;entry.targets=[];entry.causes=[];entry.diagnostic=null;
   size=JSON.stringify(entry).length;
  }
  entry.previewReplay=!!entry.request&&method==='preview'&&!!d&&entry.code!=='STALE_REVIEW';
  if(!entry.request)entry.omitted='Large, malformed or embedded content';
  while(rows.length>=12||used+size>131072&&rows.length)used-=rows.shift().size;
  rows.push({entry,size});used+=size;sequence++;
  identities.set(error,sequence);
  latest={entry,document:view.document,workspace:saveWorkspace(),session:view.session,revision:view.revision};
 }
 function explain(error,reason){
  if(latest&&identities.get(error)===sequence&&typeof reason==='string')latest.entry.displayMessage=reason.slice(0,1000);
 }
 function attach(data,version,atFailure){
  const state=current();
  if(!latest||version!==state.sequence)throw new Error('Failed actions changed');
  data.failedActions={version:1,entries:rows.map(r=>r.entry),latestRevision:latest.revision,
   editorRevision:host.view().revision,archiveRevision:atFailure?latest.revision:data.archive?host.view().revision:null};
  if(atFailure){
   const bytes=nwEncodeNativeDocument({...latest.document,workspace:latest.workspace});
   data.archive=JSON.parse(new win.TextDecoder().decode(bytes));
  }
 }
 return {current,clear,capture,explain,attach};
}
