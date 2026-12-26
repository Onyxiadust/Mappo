// Batch IV is an overlay on the byte-pinned RD-15 experiment. Keep the
// synchronous editor, portable save path and existing recovery log intact.
function rdHandoff(host,view,note,audit){
 const d=view.document;
 if(d.formatVersion!==1||d.requiredDomains||!Object.isFrozen(d)||!Object.isFrozen(d.project))return host.save();
 // This is a private transport of an admitted, immutable city. Preserve
 // canonical roster order and all native writer bounds. The destination
 // decodes and admits bytes normally before the UI can relinquish its host.
 const m=nwCreateStructureMeter();
 const packet={...d,savedAt:new Date().toISOString(),project:nwArchiveCanonicalProject(d.project,m)};
 const part=nwArchiveWriter(m,null,true,true)(packet);
 const bytes=new TextEncoder().encode(part.text);
 if(bytes.length!==part.byteLength)throw Error('Handoff byte accounting');
 if(audit){
  const reference=JSON.parse(archiveText(host.save()));
  reference.savedAt=packet.savedAt;
  if(JSON.stringify(reference)!==part.text)throw Error('Handoff differs from native save');
 }
 note.dataset.handoff='canonical';
 return bytes;
}

// Unaligned chunk boundaries are common. Both DataViews use the same
// endianness. Compare the final 0–3 bytes separately. No hashing shortcut.
function rdEqualRange(a,b,start,end,m){
 if(a.length!==end-start)return false;
 m.spend(Math.max(1,Math.ceil(a.length/64)));
 if(start<0||end>b.length)return false;
 let at=0,same=true;
 if(a.length>=64){
  const x=new DataView(a.buffer,a.byteOffset,a.length);
  const y=new DataView(b.buffer,b.byteOffset+start,a.length);
  const stop=a.length-a.length%4;
  while(at<stop){
   if(x.getUint32(at,true)!==y.getUint32(at,true)){same=false;break;}
   at+=4;
  }
  rdMetrics.wordRanges++;
 }
 while(same&&at<a.length){same=a[at]===b[start+at];at++;}
 if(rdAuditReuse){
  let reference=true;
  for(let i=0;i<a.length;i++)if(a[i]!==b[start+i]){reference=false;break;}
  if(same!==reference)throw Error('History byte comparison mismatch');
 }
 return same;
}

// Only the full post-freeze import pass may create an entry. Weak keys
// follow the original immutable geometry, never an ID or a revision number.
// Leave all ring, collision, relationship and permission checks in place.
function rdProjected(g,m){
 const hit=rdProjectedRows.get(g);
 if(hit){
  rdMetrics.projectionHits++;
  if(rdAuditReuse){
   const reference=nwGeoTransformPolygons(g.polygons,g.transform,nwCreateStructureMeter());
   if(!rdEqual(hit.ps,reference))throw Error('Projection mismatch');
  }
  // Original projection charges once per point and once for the origin.
  // Keep the failure position on short meters.
  for(let i=0;i<=hit.points;i++)m.spend();
  return hit.ps;
 }
 const ps=rdFreshProjection(g,m);
 if(rdCollect?.records.has(g)&&Object.isFrozen(g)&&rdPointCount<32768){
  let points=0;
  for(const p of ps){
   points+=p.outer.length;
   for(const ring of p.holes)points+=ring.length;
  }
  if(points>0&&points<=32768-rdPointCount){
   rdPointCount+=points;
   rdProjectedRows.set(g,{points,ps:nwHostFreeze(ps)});
  }
 }
 return ps;
}

function rdChallengeRanges(){
 const meter=nwCreateStructureMeter();
 for(const n of [1,3,4,63,64,65,66,67,128,2047,2048]){
  const a=new Uint8Array(n+3).subarray(3);
  for(let i=0;i<n;i++)a[i]=17*i+5;
  for(const shift of [0,1,2,3]){
   const b=new Uint8Array(n+8).subarray(1);
   b.set(a,shift);
   const equal=()=>nwHistoryBytesEqualRange(a,b,shift,n+shift,meter);
   if(!equal())throw Error('False history mismatch');
   for(const pos of [0,n>>1,n-1]){
    b[pos+shift]^=1;
    if(equal())throw Error('Missed history mismatch');
    b[pos+shift]^=1;
   }
  }
 }
 rdMetrics.rangeProbes=true;
}

export function rdTransferWorker(worker,one,version,audit){
 const ranges=version==='rd17'||version==='rd19';
 const projections=version==='rd18'||version==='rd19'||version==='rd23'||version==='rd27';
 const init="const rdMetrics={hits:0,misses:0,grid:'none'};";
 worker=one(worker,init,init+'Object.assign(rdMetrics,{wordRanges:0,projectionHits:0});');
 if(ranges){
  const original='function nwHistoryBytesEqualRange(a,b,start,end,m){if(a.length!==end-start)return false;m.spend(Math.max(1,Math.ceil(a.length/64)));for(let i=0;i<a.length;i++)if(a[i]!==b[start+i])return false;return true;}';
  worker=one(worker,original,rdEqualRange.toString().replace('function rdEqualRange','function nwHistoryBytesEqualRange'));
  // Same 256 unsigned coefficients and reset boundaries as the scalar packer.
  worker=one(worker,'const NW_HISTORY_BYTE_GEAR=Array.from({length:256}', 'const NW_HISTORY_BYTE_GEAR=Uint32Array.from({length:256}');
  if(audit){
   const open='const opened=host.open(new Uint8Array(input.bytes));';
   worker=one(worker,open,open+'\n('+rdChallengeRanges+')();');
  }
 }
 if(projections){
  const marker='function nwGeoPrepared(g,m){';
  worker=one(worker,marker,`const rdProjectedRows=new WeakMap();
let rdPointCount=0;
${rdProjected}
${marker}return rdProjected(g,m);}
function rdFreshProjection(g,m){`);
 }
 return worker;
}

export function rdTransferPage(code,one,version,audit){
 const label=version.toUpperCase();
 code=one(code,'RD-15',label.replace('RD','RD-'));
 code=one(code,'Mappo-RD11.mappo.json','Mappo-'+label+'.mappo.json');
 if(version==='rd16'||version==='rd19'||version==='rd23'||version==='rd27'){
  code=one(code,'bytes=host.save();initial=',`bytes=rdHandoff(host,view,note,${!!audit});initial=`);
  return rdHandoff+'\n'+code;
 }
 return code;
}
