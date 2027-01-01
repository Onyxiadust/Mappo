// Private lossless canonical-byte storage. Never a validation receipt.
// Unique top-level names preserve module semantics in the flat offline bundle.
import {NwDiagnosticError} from './world-diagnostic.js';
import {nwIsNativeWorkMeter} from './world-structure.js';
import {NW_ARCHIVE_LIMITS,nwProjectRecordEnds} from './world-archive.js';
const NW_HISTORY_MANIFEST_LINKS=new WeakMap();
const NW_HISTORY_BYTE_PAIRS=new WeakMap(),NW_HISTORY_BYTE_MAX=NW_ARCHIVE_LIMITS.bytes;
const NW_HISTORY_BYTE_GEAR=Array.from({length:256},(_,i)=>{let x=(i+1)*2654435761|0;x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;});
function nwHistoryBytesFail(){throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Invalid private history byte storage');}
function nwHistoryBytesCheck(m){if(!nwIsNativeWorkMeter(m))nwHistoryBytesFail();}
function nwHistoryBytesData(pair){const p=NW_HISTORY_BYTE_PAIRS.get(pair);if(!p)nwHistoryBytesFail();return p;}
function nwHistoryBytesEqualRange(a,b,start,end,m){if(a.length!==end-start)return false;m.spend(Math.max(1,Math.ceil(a.length/64)));for(let i=0;i<a.length;i++)if(a[i]!==b[start+i])return false;return true;}
// Canonical projects use record boundaries. Other binary inputs keep the
// content-defined codec. Hash collisions always receive
// exact byte comparison. There is no global strong pool or cross-world cache.
export function nwPackHistoryBytes(before,after,retained,m,fluent=false){
 return nwPackSnapshots(before,after,retained,m,fluent,null);
}
// The private manifest owns all bytes. Never retain the caller's buffer.
// Split work between revision preparation and Review without carrying
// geometry facts or approvals across meters.
const NW_MOVE_BASES=new WeakMap();
export function nwPreparePackedBase(bytes,retained,m){
 const base=nwPackSnapshots(bytes,bytes,retained,m,true,null,true);
 const manifest=nwHistoryBytesData(base).manifests[0];
 const offsets=new Map(),anchors=new Map(),pool=new Map();
 let offset=0;
 for(const chunk of manifest.chunks){
  m.spend(3);
  if(!offsets.has(chunk)){
   offsets.set(chunk,offset);
   const list=pool.get(chunk.key)??[];
   list.push(chunk);pool.set(chunk.key,list);
  }
  // A short tail may not be a reset boundary. Hash it afresh.
  if(offset+chunk.bytes.length<manifest.length||chunk.bytes.length===2048)anchors.set(offset,chunk);
  offset+=chunk.bytes.length;
 }
 NW_MOVE_BASES.set(base,{manifest,offsets,anchors,pool});
 return base;
}
export function nwPackPreparedMove(base,after,m){
 const index=NW_MOVE_BASES.get(base);
 if(!index)nwHistoryBytesFail();
 return nwPackSnapshots(index.manifest,after,[],m,true,index);
}
function nwPackSnapshots(before,after,retained,m,fluent,prepared,baseOnly=false){
 nwHistoryBytesCheck(m);const pool=new Map(),seen=new Set(),seenManifests=new Set();
 // A bounded newest-pair dictionary avoids rescanning the whole Undo stack.
 // Older sharing is preserved transitively;cache misses store owned bytes.
 for(const pair of retained.length?[retained.at(-1)]:[]){m.spend();for(const manifest of nwHistoryBytesData(pair).manifests){m.spend();if(seenManifests.has(manifest))continue;seenManifests.add(manifest);for(const chunk of manifest.chunks){m.spend();if(seen.has(chunk))continue;seen.add(chunk);const key=chunk.key,list=pool.get(key)||[];list.push(chunk);pool.set(key,list);}}}
 function pack(bytes,previous=null,anchors=null){
  if(!(bytes instanceof Uint8Array)||bytes.byteLength>NW_HISTORY_BYTE_MAX)nwHistoryBytesFail();
  if(previous&&previous.length===bytes.length){m.spend(Math.max(1,Math.ceil(bytes.length/64)));let offset=0,same=true;for(const chunk of previous.chunks){m.spend();for(let i=0;i<chunk.bytes.length;i++)if(bytes[offset+i]!==chunk.bytes[i]){same=false;break;}offset+=chunk.bytes.length;if(!same)break;}if(same&&offset===bytes.length)return previous;}
  if(!fluent)m.spend(Math.max(1,Math.ceil(bytes.length/64)));
  const chunks=[];
  // A move can change several nonadjacent records by different lengths.
  // Remember the displacement of the last verified chunk. It proposes
  // the next match only. Every hit requires exact byte equality.
  let displacement=0;
  function emit(start,end,hash){
   m.spend();const key=(end-start)+':'+(hash>>>0),list=pool.get(key)||[];
   let chunk;for(const candidate of list)if(nwHistoryBytesEqualRange(candidate.bytes,bytes,start,end,m)){chunk=candidate;break;}
   if(!chunk&&prepared){
    for(const candidate of prepared.pool.get(key)??[]){
     if(nwHistoryBytesEqualRange(candidate.bytes,bytes,start,end,m)){
      chunk=candidate;displacement=start-prepared.offsets.get(chunk);break;
     }
    }
   }
   if(!chunk){m.spend(Math.max(1,Math.ceil((end-start)/64)));chunk=Object.freeze({key,bytes:new Uint8Array(bytes.subarray(start,end))});list.push(chunk);pool.set(key,list);}
   chunks.push(chunk);
  }
  const ends=fluent&&nwProjectRecordEnds(bytes);
  let start=0,record=0;
  while(start<bytes.length){
   // Exact private bytes at a known reset boundary can replace rehashing.
   // This table belongs to this packing call;it grants no validation authority.
   if(anchors){
    m.spend();const known=anchors.get(start-displacement),end=start+(known?.bytes.length??0);
    if(known&&end<=bytes.length&&nwHistoryBytesEqualRange(known.bytes,bytes,start,end,m)){
     m.spend();chunks.push(known);start=end;continue;
    }
    // An insertion/deletion often shifts an otherwise identical suffix.
    // File-length delta only proposes an old reset-boundary chunk; exact
    // byte equality still proves every reused byte. Multiple edits, wrong
    // offsets or collisions fall back to the original rolling hash path.
    const shift=bytes.length-before.length;
    if(!prepared&&shift!==0){m.spend();const shifted=anchors.get(start-shift),shiftedEnd=start+(shifted?.bytes.length??0);if(shifted&&shifted!==known&&shiftedEnd<=bytes.length&&nwHistoryBytesEqualRange(shifted.bytes,bytes,start,shiftedEnd,m)){m.spend();chunks.push(shifted);start=shiftedEnd;continue;}}
   }
   let end=start,rolling=0,hash=2166136261;
   if(ends){
    // Group adjacent small records, splitting oversized ones at 2 KiB.
    // A shifted record boundary can restore sharing after insert/delete.
    // It only suggests a cut. The next anchor still compares every byte.
    const limit=Math.min(bytes.length,start+2048),shift=bytes.length-before.length;
    while(record<ends.length&&ends[record]<=start)record++;
    while(record<ends.length&&ends[record]<=limit){
     end=ends[record++];
     if(end-start>=1024||anchors&&shift&&anchors.has(end-shift))break;
    }
    if(end===start||record===ends.length&&bytes.length<=limit)end=limit;
    for(let i=start;i<end;i++)hash=Math.imul(hash^bytes[i],16777619);
   }else while(end<bytes.length){const value=bytes[end++];rolling=((rolling<<1)+NW_HISTORY_BYTE_GEAR[value])>>>0;hash=Math.imul(hash^value,16777619);const n=end-start;if(n>=2048||n>=128&&(rolling&511)===0)break;}
   if(fluent)m.spend(Math.max(1,Math.ceil((end-start)/64)));
   emit(start,end,hash);start=end;
  }
  const manifest=Object.freeze({length:bytes.length,chunks:Object.freeze(chunks)});
  if(fluent){
   // Retention walks newest first. Record which parent slots are absent
   // here so those are the only chunks to add when extending the window.
   // Never hold a parent, or any dropped bytes, through this metadata.
   const base=previous??(anchors?beforeManifest:null),link=base&&NW_HISTORY_MANIFEST_LINKS.get(base);
   let removed=null;
   if(link){
    m.spend(1+chunks.length+base.chunks.length);
    const present=new Set(chunks);
    removed=[];
    for(let i=0;i<base.chunks.length;i++)if(!present.has(base.chunks[i]))removed.push(i);
    Object.freeze(removed);
   }
   NW_HISTORY_MANIFEST_LINKS.set(manifest,{key:Symbol(),base:link?.key??null,removed});
  }
  return manifest;
 }
 const previous=retained.length?nwHistoryBytesData(retained.at(-1)).manifests[1]:null;
 const beforeManifest=prepared?.manifest??pack(before,previous),anchors=prepared?.anchors??new Map();
 if(!(after instanceof Uint8Array)||after.byteLength>NW_HISTORY_BYTE_MAX)nwHistoryBytesFail();
 let offset=0;
 for(let i=0;!baseOnly&&!prepared&&i<beforeManifest.chunks.length;i++){m.spend();const chunk=beforeManifest.chunks[i];
  // A last short chunk is a document tail,not necessarily a reset boundary.
  if(i<beforeManifest.chunks.length-1||chunk.bytes.length===2048||before.length===after.length)anchors.set(offset,chunk);offset+=chunk.bytes.length;
 }
 const manifests=Object.freeze([beforeManifest,baseOnly?beforeManifest:pack(after,null,anchors)]),pair=Object.freeze({version:1,beforeLength:before.length,afterLength:after.length});NW_HISTORY_BYTE_PAIRS.set(pair,{manifests});return pair;
}
export function nwPackFluentHistoryBytes(before,after,retained,m){return nwPackHistoryBytes(before,after,retained,m,true);}
// Skip assembling a second contiguous copy. Every chunk is checked in order.
export function nwHistoryMatchesBytes(pair,side,bytes,m){
 nwHistoryBytesCheck(m);
 if((side!==0&&side!==1)||!(bytes instanceof Uint8Array))nwHistoryBytesFail();
 const manifest=nwHistoryBytesData(pair).manifests[side];
 m.spend();
 if(bytes.length!==manifest.length)return false;
 let at=0;
 for(const chunk of manifest.chunks){
  m.spend();
  const end=at+chunk.bytes.length;
  if(end>manifest.length)nwHistoryBytesFail();
  if(!nwHistoryBytesEqualRange(chunk.bytes,bytes,at,end,m))return false;
  at=end;
 }
 if(at!==manifest.length)nwHistoryBytesFail();
 return true;
}
export function nwUnpackHistoryBytes(pair,side,m){
 nwHistoryBytesCheck(m);if(side!==0&&side!==1)nwHistoryBytesFail();const manifest=nwHistoryBytesData(pair).manifests[side],out=new Uint8Array(manifest.length);m.spend(Math.max(1,Math.ceil(out.length/64)));let at=0;
 for(const chunk of manifest.chunks){m.spend();if(at+chunk.bytes.length>out.length)nwHistoryBytesFail();out.set(chunk.bytes,at);at+=chunk.bytes.length;}
 if(at!==out.length)nwHistoryBytesFail();return out;
}
// Encoded-storage model includes chunk payloads/headers,manifest reference
// tables and pair headers. It is not a JS-heap measurement. Count only actual
// shared private chunk objects,never hashes or merely equal unshared buffers.
export function nwHistoryStorage(entries,m,exhaustive=false){
 return nwHistoryInventory(entries,m,exhaustive,null);
}
// Take the largest suffix that fits. Each older entry adds only its own
// references and the chunks dropped by a child already in the window.
// Local scratch only: cancellation, a failed meter or a discarded Redo
// branch cannot mutate the committed inventory.
export function nwRetainHistory(entries,m,limit,byteLimit){
 const first=Math.max(0,entries.length-limit);
 return nwHistoryInventory(entries.slice(first),m,false,byteLimit);
}
function nwHistoryInventory(entries,m,exhaustive,byteLimit){
 nwHistoryBytesCheck(m);
 const appearances=new Map(),chunks=new Set(),buffers=new Set(),scribes=new Set(),manifests=new Set(),departures=new Map();
 let manifestBytes=0,chunkBytes=0,rawBytes=0,scribeBytes=0;
 const total=()=>manifestBytes+chunkBytes+rawBytes+scribeBytes;
 function raw(n){
  if(!Number.isSafeInteger(n)||n<0)nwHistoryBytesFail();
  rawBytes+=n;
 }
 function appearance(value,n){
  m.spend();
  if(!value){raw(n);return;}
  if(!Object.isFrozen(value)||!Number.isSafeInteger(n)||n<=0)nwHistoryBytesFail();
  if(appearances.has(value)){
   if(appearances.get(value)!==n)nwHistoryBytesFail();
   return;
  }
  appearances.set(value,n);raw(n);
 }
 function visit(chunk){
  m.spend();
  if(!chunks.has(chunk)){chunks.add(chunk);chunkBytes+=32+chunk.bytes.byteLength;}
 }
 function addManifest(manifest){
  m.spend();
  if(manifests.has(manifest))return;
  manifests.add(manifest);
  const link=NW_HISTORY_MANIFEST_LINKS.get(manifest);
  manifestBytes+=32+8*manifest.chunks.length+(link?96+8*(link.removed?.length??0):0);
  const slots=!exhaustive&&link&&departures.get(link.key);
  if(slots){for(const i of slots)visit(manifest.chunks[i]);}
  else for(const chunk of manifest.chunks)visit(chunk);
  if(link?.base&&!exhaustive)departures.set(link.base,link.removed);
 }
 function addPair(packed){
  const pair=nwHistoryBytesData(packed).manifests;
  manifestBytes+=32;
  addManifest(pair[1]);addManifest(pair[0]);
 }
 function add(entry){
  m.spend();
  if(entry.packedBrush){
   if(!entry.themeEdit||entry.before||entry.after||entry.packedCanvas)nwHistoryBytesFail();
   // entry.bytes is the Review forecast. Charge only retained blocks here.
   addPair(entry.packedBrush);return;
  }
  if(entry.packedCanvas){
   if(!entry.canvasEdit||entry.appearancePairs||entry.beforeCanvas||entry.afterCanvas)nwHistoryBytesFail();
   addPair(entry.packedCanvas);
  }
  if(entry.appearancePairs){
   for(const [before,after,a,b] of entry.appearancePairs){
    appearance(before,a);appearance(after,b);
   }
  }
  if(entry.sharedCanvasBytes!==undefined){
   if(!entry.beforeCanvas||entry.beforeCanvas!==entry.afterCanvas)nwHistoryBytesFail();
   appearance(entry.beforeCanvas,entry.sharedCanvasBytes);
  }
  if(entry.matchingBytes){m.spend();raw(entry.matchingBytes);}
  if(entry.artworkBytes){m.spend();raw(entry.artworkBytes);}
  if(entry.canvasBytes){m.spend();raw(entry.canvasBytes);}
  if(entry.themeEdit||entry.artworkUpdateEdit||entry.presetEdit||entry.matchingEdit||
     entry.artworkEdit||entry.canvasEdit||entry.scatterEdit||entry.paletteEdit){
   raw(entry.bytes);return;
  }
  if(entry.packed)addPair(entry.packed);
  else for(const b of [entry.beforeBytes,entry.afterBytes]){
   m.spend();if(!(b instanceof Uint8Array))nwHistoryBytesFail();
   if(!buffers.has(b.buffer)){buffers.add(b.buffer);raw(b.buffer.byteLength);}
  }
  if(entry.scribe&&!scribes.has(entry.scribe)){scribes.add(entry.scribe);scribeBytes+=entry.scribe.retainedBytes;}
 }
 for(let i=entries.length-1;i>=0;i--){
  const prior=total();
  add(entries[i]);
  if(byteLimit!==null&&total()>byteLimit){
   if(i===entries.length-1)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','History capacity exceeded');
   return {history:entries.slice(i+1),total:prior};
  }
 }
 if(byteLimit!==null)return {history:entries,total:total()};
 return Object.freeze({bytes:total(),manifestBytes,chunkBytes,rawBytes,scribeBytes,chunks:chunks.size,scribes:scribes.size});
}
