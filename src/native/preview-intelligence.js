// RP-2: bounded observational evidence and opt-in two-generation recovery.
// No world authority, network, persistent journal, or untrusted error prose.
import { nwGetDiagnostic,nwGetDiagnosticCauses } from './world-diagnostic.js';
import { nwCreateEditorHost } from './preview-host.js';
// Match normal Open with a fresh, isolated editor. No candidate may publish
// into the active session or inherit a previous generation's verification.
function nwRecoveryOpen(bytes){return nwCreateEditorHost().open(bytes);}
export const NW_JOURNAL_LIMITS=Object.freeze({records:64,bytes:131072});
export const NW_CHECKPOINT_LIMIT=1024*1024;
export const NW_CHECKPOINT_KEY='mappo.native.recovery.v1';
export const NW_CHECKPOINT_ALTERNATE_KEY='mappo.native.recovery.alternate.v2';
const NW_CHECKPOINT_PREFIX='mappo-recovery-v2:',NW_CHECKPOINT_KEYS=[NW_CHECKPOINT_KEY,NW_CHECKPOINT_ALTERNATE_KEY];
const stages=new Set(['review','apply','api','command','render','runtime','unhandled-rejection','presentation','presentation-repair','notification','subscriber','cleanup','generate','open','undo','redo','checkpoint']);
const operations=new Set(['translate','coordinated-move','adaptive-move','access-move','group-translate','formation','replicate','rotate','scale','frontage','vertex-frontage','vertex-insert','vertex-delete','vertex-move','edge-move','path-point-insert','path-point-delete','path-point-move','road-create','road-retire','road-split','junction-create','junction-retire','retire','policy','generate','open','undo','redo','apply']);
const encoder=new TextEncoder();
function diagnostic(d){
 if(!d)return null;
 return {code:d.code,category:d.category,recoverability:d.recoverability,affectedRecordIds:[...d.affectedRecordIds],...(d.geometryRefs?{geometryRefs:d.geometryRefs.map(r=>({...r}))}:{}),...(d.work?{work:{...d.work}}:{})};
}
function work(w){
 if(!w||!Number.isSafeInteger(w.spent)||w.spent<0)return null;
 const limit=w.limit??w.budget;return {spent:w.spent,...(Number.isSafeInteger(limit)&&limit>=w.spent?{limit}:{}),...(typeof w.success==='boolean'?{success:w.success}:{})};
}
function nwJournalFreeze(v){if(v&&typeof v==='object'){for(const x of Object.values(v))nwJournalFreeze(x);Object.freeze(v);}return v;}
export function nwCreateDiagnosticJournal(){
 let entries=[],bytes=0,sequence=0;
 return Object.freeze({
  record({stage,operation,revision,session,success,committed,error,work:meter}){
   const d=nwGetDiagnostic(error),causes=nwGetDiagnosticCauses(error);
   const entry=nwJournalFreeze({sequence:++sequence,stage:stages.has(stage)?stage:'runtime',operation:operations.has(operation)?operation:null,revision:Number.isSafeInteger(revision)?revision:null,session:typeof session==='string'&&/^[a-f0-9]{32}$/.test(session)?session:null,success:success===true,committed:committed===true,diagnostic:diagnostic(d),causes:causes.slice(0,16).map(diagnostic),work:work(meter)});
   const size=encoder.encode(JSON.stringify(entry)).length+1;
   if(size>NW_JOURNAL_LIMITS.bytes)return;
   while(entries.length&&(entries.length>=NW_JOURNAL_LIMITS.records||bytes+size>NW_JOURNAL_LIMITS.bytes))bytes-=entries.shift().size;
   entries.push({entry,size});bytes+=size;
  },
  snapshot(){return nwJournalFreeze({version:1,entries:entries.map(x=>x.entry),bytes,limits:NW_JOURNAL_LIMITS});},
  clear(){entries=[];bytes=0;},
  report({apiVersion,revision,session,archive}){
   return nwJournalFreeze({format:'mappo-bug-report',version:1,apiVersion,schemaVersion:12,revision,session,journal:this.snapshot(),...(archive?{archive}: {})});
  }
 });
}
// Each key is an independently validated archive. One atomic setItem
// replaces only the older/invalid slot, leaving the latest good slot intact.
// No separate mutable pointer, clock ordering, or trust in stored metadata.
export function nwCreateRecoverySlot(storage,options=null){
 function decode(raw,key,limit=NW_CHECKPOINT_LIMIT){
  if(typeof raw!=='string'||raw.length>limit+64)throw Error('Recovery checkpoint exceeds local limit');
  let generation=0,text=raw;
  if(raw.startsWith(NW_CHECKPOINT_PREFIX)){
   const newline=raw.indexOf('\n');
   if(newline<0||newline>63)throw Error('Invalid recovery generation');
   const label=raw.slice(NW_CHECKPOINT_PREFIX.length,newline);
   if(!/^[1-9][0-9]{0,15}$/.test(label))throw Error('Invalid recovery generation');
   generation=Number(label);
   if(!Number.isSafeInteger(generation))throw Error('Invalid recovery generation');
   text=raw.slice(newline+1);
  }else if(key!==NW_CHECKPOINT_KEY)throw Error('Invalid alternate checkpoint');
  const bytes=encoder.encode(text);
  if(bytes.length>limit)throw Error('Recovery checkpoint exceeds local limit');
  const {document}=nwRecoveryOpen(bytes);
  return {key,generation,bytes,name:document.project.world.name,text};
 }
 function inventory(store){
  const valid=[];let present=0,damaged=0;
  for(const key of NW_CHECKPOINT_KEYS){
   // Storage access errors are not corruption: never write after a failed read.
   const raw=store.getItem(key);
   if(raw===null)continue;present++;
   try{valid.push(decode(raw,key));}catch{damaged++;}
  }
  valid.sort((a,b)=>b.generation-a.generation);
  if(valid.length===2&&valid[0].generation===valid[1].generation)throw Error('Ambiguous recovery generations');
  return {valid,present,damaged};
 }
 // The legacy two-key store remains bounded to 1 MiB. The editor can
 // request two larger generations in a single transactional object store.
 // No saved-map format changes. Never overwrite a good generation until
 // the complete candidate has passed the same isolated Open as before.
 if(options){
  const {win,limit}=options;
  const legacy=nwCreateRecoverySlot(storage);
  let connecting=null,db=null,mode='pending',channel=null,cache=[];
  const name='mappo.local.checkpoints.v1';
  function connect(){
   if(db||mode==='legacy')return Promise.resolve(db);
   if(connecting)return connecting;
   connecting=new Promise((resolve,reject)=>{
    let open;
    try{
     if(!win.indexedDB){mode='legacy';resolve(null);return}
     open=win.indexedDB.open(name,1);
    }catch(error){
     if(error.name==='SecurityError'){mode='legacy';resolve(null);return}
     reject(error);return;
    }
    let blocked=false;
    open.onblocked=()=>{blocked=true;reject(Error('Checkpoint database blocked'))};
    open.onupgradeneeded=()=>open.result.createObjectStore('slots');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
     const handle=open.result;
     if(blocked){handle.close();return}
     db=handle;mode='database';
     handle.onversionchange=handle.onclose=()=>{handle.close();if(db===handle)db=null};
     resolve(handle);
    };
   }).finally(()=>{connecting=null});
   return connecting;
  }
  // Compare both raw slots inside the write transaction. Validation runs
  // outside it so a slow map cannot hold another tab's transaction open.
  function transact(handle,update=null){
   return new Promise((resolve,reject)=>{
    const tx=handle.transaction('slots',update?'readwrite':'readonly');
    const store=tx.objectStore('slots'),raw=[null,null];
    let pending=2,failure;
    tx.onabort=()=>reject(failure||tx.error||Error('Checkpoint transaction aborted'));
    tx.oncomplete=()=>resolve(raw);
    for(let i=0;i<2;i++){
     const read=store.get(i);
     read.onsuccess=()=>{
      raw[i]=read.result===undefined?null:read.result;
      if(!--pending&&update)try{update(store,raw)}catch(error){failure=error;tx.abort()}
     };
    }
   });
  }
  function inspectSlots(raw){
   const valid=[];let present=0,damaged=0;
   for(let i=0;i<2;i++){
    if(raw[i]===null)continue;
    present++;
    try{
     const prior=cache.find(row=>row.raw===raw[i]);
     const row=prior||decode(raw[i],i===1?NW_CHECKPOINT_KEY:NW_CHECKPOINT_ALTERNATE_KEY,limit);
     valid.push({raw:raw[i],slot:i,generation:row.generation,name:row.name,text:row.text});
    }catch{damaged++}
   }
   valid.sort((a,b)=>b.generation-a.generation);
   if(valid.length===2&&valid[0].generation===valid[1].generation)throw Error('Ambiguous recovery generations');
   cache=valid;
   return {present,damaged,rows:valid.map(({generation,name,text})=>({generation,name,text}))};
  }
  function snapshot(raw){
   if(raw.every(x=>x===null)){
    try{return legacy.checkpoints()}
    catch(error){if(error.name!=='SecurityError')throw error}
   }
   return inspectSlots(raw);
  }
  function notify(){try{channel?.postMessage('changed')}catch{}}
  return Object.freeze({
   mode:()=>mode,
   observe(fn){
    try{
     channel=new win.BroadcastChannel(name);
     channel.onmessage=()=>fn();
    }catch{}
   },
   async checkpoints(){
    const handle=await connect();
    return handle?snapshot(await transact(handle)):legacy.checkpoints();
   },
   async write(bytes,current){
    const handle=await connect();
    if(!current())return null;
    if(!handle)return legacy.write(bytes);
    if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>limit)throw Error('Recovery checkpoint exceeds local limit');
    const raw=await transact(handle);
    if(!current())return null;
    const state=snapshot(raw),latest=state.rows[0];
    const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
    const {document}=nwRecoveryOpen(bytes);
    const generation=(latest?.generation??0)+1;
    if(!Number.isSafeInteger(generation))throw Error('Recovery generation exhausted');
    const legacyOnly=raw.every(x=>x===null);
    const slot=legacyOnly||!latest?0:1-cache[0].slot;
    const value=NW_CHECKPOINT_PREFIX+generation+'\n'+text;
    let written=false;
    await transact(handle,(store,now)=>{
     if(!current())return;
     if(now.some((v,i)=>v!==raw[i]))throw Error('Checkpoint changed in another tab');
     if(legacyOnly&&latest){
      // A pre-versioned raw checkpoint has generation zero. Preserve
      // that identity in the first slot by using the original raw form.
      const original=latest.generation?NW_CHECKPOINT_PREFIX+latest.generation+'\n'+latest.text:latest.text;
      store.put(original,1);
     }
     store.put(value,slot);written=true;
    });
    if(!written)return null;
    notify();
    const verified=await transact(handle);
    if(verified[slot]!==value)throw Error('Recovery verification failed');
    cache=[{raw:value,generation,text,name:document.project.world.name},...cache.slice(0,1)];
    return {generation};
   },
   async clear(){
    const handle=await connect();
    // Clear the older format first so clearing the database cannot make
    // old checkpoints unexpectedly reappear.
    try{legacy.clear()}catch(error){if(!handle||error.name!=='SecurityError')throw error}
    if(handle)await transact(handle,store=>store.clear());
    cache=[];notify();
   }
  });
 }
 function readInfo(previous=false){
  const {valid,present,damaged}=inventory(storage());
  if(!present)return null;
  if(!valid.length)throw Error('No valid recovery checkpoint');
  if(previous&&valid.length<2)throw Error('No previous valid checkpoint');
  const row=valid[previous?1:0];
  return {bytes:row.bytes,generation:row.generation,source:previous?'previous':damaged?'fallback':'latest',damaged};
 }
 return Object.freeze({
  present(){const store=storage();return NW_CHECKPOINT_KEYS.some(key=>store.getItem(key)!==null);},
  // Detached and validated. The exact payload identifies a generation even
  // after a clear or a different tab reuses the same generation number.
  checkpoints(){
   const {valid,present,damaged}=inventory(storage());
   return {present,damaged,rows:valid.map(({generation,name,text})=>({generation,name,text}))};
  },
  inspect(){const {valid,present,damaged}=inventory(storage());return {present,valid:valid.length,damaged};},
  write(bytes){
   if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>NW_CHECKPOINT_LIMIT)throw Error('Recovery checkpoint exceeds local limit');
   nwRecoveryOpen(bytes);
   const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
   const store=storage(),{valid}=inventory(store),latest=valid[0];
   const generation=(latest?.generation??0)+1;
   if(!Number.isSafeInteger(generation))throw Error('Recovery generation exhausted');
   const key=latest?NW_CHECKPOINT_KEYS.find(k=>k!==latest.key):NW_CHECKPOINT_KEY;
   // The only publication write. If it throws, both prior records remain
   // unchanged under the Storage API's atomic failure semantics.
   const raw=NW_CHECKPOINT_PREFIX+generation+'\n'+text;
   store.setItem(key,raw);
   if(store.getItem(key)!==raw)throw Error('Recovery verification failed');
   return {generation,valid:latest?2:1};
  },
  read(){return readInfo()?.bytes??null;},
  readInfo,
  clear(){const store=storage();for(const key of NW_CHECKPOINT_KEYS)store.removeItem(key);}
 });
}
