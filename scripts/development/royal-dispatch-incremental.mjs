// The patch covers complete ordered rosters. Never infer the write set from
// the review. A reorder, ambiguous ID or large change takes the full path.
export function rdRoster(a,b){
 const edits=[];
 let i=0,j=0,left,right;
 while(i<a.length||j<b.length){
  const old=a[i],row=b[j];
  if(old&&row&&old.id===row.id){
   if(!rdEqual(old,row))edits.push([i,old.id,row]);
   i++;j++;
  }else{
   if(!left){left=new Set(a.map(x=>x.id));right=new Set(b.map(x=>x.id));}
   if(old&&!right.has(old.id)){edits.push([i,old.id,null]);i++;}
   else if(row&&!left.has(row.id)){edits.push([i,null,row]);j++;}
   else return null;
  }
  if(edits.length>32)return null;
 }
 return {edits,length:b.length};
}
export function rdDocumentPatch(before,after){
 const a=before.project.world,b=after.project.world;
 const entities=rdRoster(a.entities,b.entities),relations=rdRoster(a.relations,b.relations);
 if(!entities||!relations||entities.edits.length+relations.edits.length>32||a.id!==b.id)return null;
 // Carry every other field including allocation counters. Preserve key order.
 return {entities,relations,header:{...after,project:{...after.project,world:{...b,entities:null,relations:null}}}};
}
export function rdMergeRows(base,{edits,length}){
 if(!Array.isArray(edits)||edits.length>32)throw Error('Invalid patch');
 if(!edits.length&&length===base.length)return base;
 const out=[];let i=0;
 for(const [index,id,row] of edits){
  if(!Number.isSafeInteger(index)||index<i||index>base.length||(!row&&!id)||
    (id!==null&&base[index]?.id!==id)||(row&&(!row.id||id!==null&&id!==row.id)))throw Error('Stale city row');
  while(i<index)out.push(base[i++]);
  if(id!==null)i++;
  if(row)out.push(row);
 }
 while(i<base.length)out.push(base[i++]);
 if(out.length!==length||new Set(out.map(e=>e.id)).size!==length)throw Error('Invalid city roster');
 return out;
}
export function rdMergeDocument(base,patch){
 const w=base.project.world,next=patch.header.project.world;
 if(w.id!==next.id)throw Error('Wrong city');
 next.entities=rdMergeRows(w.entities,patch.entities);
 next.relations=rdMergeRows(w.relations,patch.relations);
 return patch.header;
}
export function rdFreezeProjection(v){
 // Structured clones arrive unfrozen. Only previously sealed projection
 // rows are skipped; these objects are never used as admission proofs.
 if(v&&typeof v==='object'&&!Object.isFrozen(v)){
  for(const x of Object.values(v))rdFreezeProjection(x);
  Object.freeze(v);
 }
 return v;
}
export function rdStableOptions(before,after){
 const a=before.document.project.world,b=after.document.project.world;
 if(a.id!==b.id||a.name!==b.name||a.entities.length!==b.entities.length)return false;
 for(let i=0;i<a.entities.length;i++){
  const x=a.entities[i],y=b.entities[i];
  if(x.id!==y.id||x.kind!==y.kind||x.kind==='junction'&&!rdEqual(x.geometry.position,y.geometry.position))return false;
 }
 const x=before.plan.areas,y=after.plan.areas;
 return x.length===y.length&&x.every((v,i)=>v.id===y[i].id&&v.kind===y[i].kind&&v.disconnected===y[i].disconnected);
}

// Reuse only immutable single-record derivations. No road (endpoint
// dependencies), grid, validation result or approval survives a revision.
export function rdInstallCache(source,one){
 let s=one(source,'const rdAcceptedBytes=new WeakMap();',`const rdAcceptedBytes=new WeakMap();
 let rdLastGrid=null;
 const rdGeometry=new WeakMap(),rdLaw=new WeakMap(),rdFragments=new WeakMap();
 function rdMemo(map,record,make,m){
  m.spend();if(!Object.isFrozen(record))return make();
  const hit=map.get(record);
  if(hit){rdMetrics.hits++;return hit;}
  const value=make();map.set(record,value);rdMetrics.misses++;return value;
 }`);
 s=one(s,`const polygons=nwGeoPrepared(e.geometry,m);
   ordinals.set(e.id,buildings.length);buildings.push({id:e.id,polygons,box:nwGeoPolyBox(polygons,m)});`,
 `const item=rdMemo(rdGeometry,e,()=>{
    const polygons=nwGeoPrepared(e.geometry,m);
    return {id:e.id,polygons,box:nwGeoPolyBox(polygons,m)};
   },m);
   ordinals.set(e.id,buildings.length);buildings.push(item);`);
 s=one(s,`const polygons=nwGeometryWorldPolygons(e,m),box=nwLawObstructionBox(polygons.map(p=>{m.spend();return p.outer;}),m);
   buildings.push({id:e.id,box,polygons});`,
 `buildings.push(rdMemo(rdLaw,e,()=>{
    const polygons=nwGeometryWorldPolygons(e,m),box=nwLawObstructionBox(polygons.map(p=>{m.spend();return p.outer;}),m);
    return {id:e.id,box,polygons};
   },m));`);
 // The native grid builder verifies each ID and cell range before reuse.
 // Clone mutable buckets so an old district can never observe an update.
 s=one(s,'const buildingGrid=nwGeoGridBuild(buildings,m).index;',`let previousGrid=null;
  if(rdLastGrid){
   const buckets=new Map();
   for(const [key,list] of rdLastGrid.buckets){m.spend(1+list.length);buckets.set(key,list.slice());}
   previousGrid={...rdLastGrid,buckets};
  }
  const builtGrid=nwGeoGridBuild(buildings,m,previousGrid,true);
  const buildingGrid=rdLastGrid=builtGrid.index;
  rdMetrics.grid=builtGrid.mode;`);
 return one(s,'const f=previous?.get(record)??Object.freeze(writeFragment(record));',
  'const f=rdMemo(rdFragments,record,()=>previous?.get(record)??Object.freeze(writeFragment(record)),m);');
}
