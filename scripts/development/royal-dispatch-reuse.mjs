// RD-13/14. Compiled into the opt-in worker only. No host receipts,
// candidate outcomes, allocation limits or permission decisions are cached.
function rdSameKeys(a,b){
 if(!a||a.length!==b.length)return false;
 for(let i=0;i<b.length;i++)if(a[i]!==b[i])return false;
 return true;
}

// Private to a single worker. Current allocator membership is always checked.
function rdAddressParts(id){
 let parts=rdAddresses.get(id);
 if(parts){
  rdMetrics.addressHits++;
  if(rdAuditReuse){
   const fresh=nwParseAddress(id);
   if(parts.namespace!==fresh.namespace||parts.sequence!==fresh.sequence)throw Error('Address mismatch');
  }
 }else{
  parts=nwParseAddress(id);
  if(rdAddresses.size<NW_LIMITS.entities+NW_LIMITS.relations)rdAddresses.set(id,parts);
 }
 return parts;
}

// Many fragments have exactly the same sequence of input keys. The first
// field is a lookup hint only. Recheck every key and replay the sort charges.
// Special-purpose canonical writers still take precedence.
function rdKeyOrder(v,orders,m){
 const input=Object.keys(v),hint=input[0];
 if(!orders||input.length<2||input.length>16)return input.sort((a,b)=>nwArchiveOrder(a,b,m));
 const old=orders.get(hint);
 if(old&&rdSameKeys(old.input,input)){
  for(let i=0;i<old.charges;i++)m.spend();
  rdMetrics.orderHits++;
  if(rdAuditReuse&&!rdSameKeys(old.sorted,input.sort()))throw Error('Key order mismatch');
  return old.sorted;
 }
 let charges=0;
 const sorted=input.slice().sort((a,b)=>{charges++;return nwArchiveOrder(a,b,m);});
 if(orders.size<64||old)orders.set(hint,{input,sorted,charges});
 return sorted;
}

function rdDescriptorChecks(s,one){
 // Only stage()'s post-freeze, full admission traversal can populate this
 // index. Review cannot prime Apply. New, changed and replayed objects with
 // different identities go through the ordinary descriptor checks.
 const stage='if(imported)admissionProof(m,()=>nwValidateRelationships(detached.project,m));';
 s=one(s,stage,`if(imported){
   const incoming={records:new WeakMap(),arrays:new WeakSet(),layouts:new Map()};
   rdCollect=incoming;
   try{admissionProof(m,()=>nwValidateRelationships(detached.project,m));}
   finally{rdCollect=null;}
   rdLayout=incoming;
  }`);
 const record='function nwRecord(v,keys,label,m){';
 s=one(s,record,`let rdLayout=null,rdCollect=null;
 ${record}
 if(rdLayout&&rdSameKeys(rdLayout.records.get(v),keys)){
  rdMetrics.recordHits++;
  if(!rdAuditReuse){m.spend(1+keys.length);return nwOwnedStructureFreeze(v,m);}
 }
 const result=rdFullRecord(v,keys,label,m);
 if(rdCollect&&Object.isFrozen(v)){
  let layout=rdCollect.layouts.get(label);
  if(!rdSameKeys(layout,keys)){
   layout=Object.freeze(keys.slice());
   rdCollect.layouts.set(label,layout);
  }
  rdCollect.records.set(v,layout);
 }
 return result;
}
function rdFullRecord(v,keys,label,m){`);
 // Keep length, prototype, min/max, freeze and the original work charges.
 const check="if(Reflect.ownKeys(v).length!==v.length+1)nwFail(label+' extra keys');";
 s=one(s,check,`if(rdLayout?.arrays.has(v)){
  rdMetrics.arrayHits++;
  if(!rdAuditReuse)return nwOwnedStructureFreeze(v,m);
 }
 ${check}`);
 const end="if(!d||!Object.hasOwn(d,'value')||!d.enumerable)nwFail(label+' sparse or accessor');\n }\n return nwOwnedStructureFreeze(v,m);";
 return one(s,end,end.replace('return nwOwnedStructureFreeze','if(rdCollect&&Object.isFrozen(v))rdCollect.arrays.add(v);\n return nwOwnedStructureFreeze'));
}

export function rdReuse(worker,one,mode,audit=false){
 const marker='const rdAcceptedBytes=new WeakMap();';
 const small=mode==='rd13'||mode==='rd15',descriptors=mode==='rd14'||mode==='rd15';
 if(!small&&!descriptors)throw Error('Unknown reuse variant');
 worker=one(worker,marker,`${marker}
 const rdAuditReuse=${audit};
 ${rdSameKeys}
 ${small?'const rdAddresses=new Map();\n'+rdAddressParts+'\n'+rdKeyOrder:''}`);
 const metrics="const rdMetrics={hits:0,misses:0,grid:'none'};";
 worker=one(worker,metrics,metrics+'Object.assign(rdMetrics,{addressHits:0,orderHits:0,recordHits:0,arrayHits:0});');
 if(small){
  worker=one(worker,`const match=nwAddressMatch(id),sequence=nwSafe(Number(match[2]),1,'sequence');
 const high=map.get(match[1]);`,`const {namespace,sequence}=rdAddressParts(id);
 const high=map.get(namespace);`);
  const writer='function nwArchiveWriter(m,fragmentCache,details,fragmentsOnly=false){';
  worker=one(worker,writer,writer+'\n const rdOrders=fragmentsOnly?new Map():null;');
  worker=one(worker,'nwCanvasCanonicalKeys(v)??Object.keys(v).sort((a,b)=>nwArchiveOrder(a,b,m))','nwCanvasCanonicalKeys(v)??rdKeyOrder(v,rdOrders,m)');
 }
 if(audit){
  const open='const opened=host.open(new Uint8Array(input.bytes));';
  worker=one(worker,open,open+'\n('+rdProbeReuse.toString()+')(opened.document.project);');
 }
 return descriptors?rdDescriptorChecks(worker,one):worker;
}

// CI-only probes. Exercise changes that preserve lengths or identifiers.
function rdProbeReuse(project){
 const w=project.world,e=w.entities[0],id=e.id;
 const reject=(call,code='INVALID_INPUT')=>{
  try{call();}catch(error){if(nwDiagnosticCodeIs(error,code))return;throw error;}
  throw Error('Unexpected admission in RD-15 probe');
 };
 const m=nwCreateStructureMeter();
 reject(()=>nwAddressIn(id,new Map()));
 reject(()=>nwAddressIn('e:invalid:2',new Map()));
 reject(()=>nwRecord(e,['id','kind','origin','geometry','other'],'wrong keys',m));
 reject(()=>nwRecord(e,Object.keys(e),'no budget',nwCreateStructureMeter(1)),'RESOURCE_EXHAUSTED');
 reject(()=>nwArray(w.entities,w.entities.length-1,'short roster',m));
 reject(()=>nwArray(Object.freeze(new Array(3)),3,'sparse',m));
 const bad=Object.defineProperty({...e},'payload',{get(){throw Error('Getter ran');},enumerable:true});
 reject(()=>nwRecord(Object.freeze(bad),Object.keys(e),'accessor',m));
 const changed=w.entities.slice();
 changed[0]=Object.freeze({...e,origin:'bad-origin'});
 reject(()=>nwValidateStructure({...project,world:{...w,entities:changed}},m));
 const writer=nwArchiveWriter(m,null,true,true);
 for(const row of [{z:1,a:'α'},{z:2,a:'β'},{z:1,b:3},{z:4,b:2},{a:1,z:2}]){
  const plain=nwArchiveWrite(row,m,null,true),f=writer(row);
  if(plain.text!==f.text||plain.bytes.length!==f.byteLength||plain.maxDepth!==f.maxDepth||plain.nodes!==f.nodes)throw Error('Fragment mismatch');
 }
 rdMetrics.probes=true;
}
