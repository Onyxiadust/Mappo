// preparation · world-terrain.js
import {crossingGroundMm} from "../validation/terrain-occupancy.js";
import {
  NW_NATIVE_ADDRESS_PATTERN, NW_NATIVE_LIMITS, NwDiagnosticError, nwCreateStructureMeter, nwIsNativeWorkMeter, nwBeginLabelChecks,
} from "mappo:native";

export const nwTerrainModel=(()=>{
const ELEVATION_MAX_MM=NW_NATIVE_LIMITS.coordinate*1000;
const ELEVATION_DEPTH=16;
const fail=(message,code='INVALID_INPUT')=>{throw new NwDiagnosticError(code,'Native terrain: '+message,{},'terrain');};
function record(value,keys,m){
 m.spend(1+keys.length);
 if(!value||![Object.prototype,null].includes(Object.getPrototypeOf(value)))fail('expected plain record');
 const own=Reflect.ownKeys(value);if(own.length!==keys.length)fail('record fields');
 const out={};for(const key of keys){const d=Object.getOwnPropertyDescriptor(value,key);if(!d||!d.enumerable||!Object.hasOwn(d,'value'))fail('record field '+key);out[key]=d.value;}return out;
}
function array(value,min,max,m){
 m.spend();if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length<min||value.length>max)fail('array limit');
 m.spend(1+value.length);if(Reflect.ownKeys(value).length!==value.length+1)fail('array fields');
 const out=[];for(let i=0;i<value.length;i++){const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!d.enumerable||!Object.hasOwn(d,'value'))fail('array entry');out.push(d.value);}return out;
}
function address(value){const match=typeof value==='string'&&value.length<=51&&NW_NATIVE_ADDRESS_PATTERN.exec(value);if(!match||!Number.isSafeInteger(Number(match[2])))fail('invalid terrain address');return value;}
function height(value){if(!Number.isSafeInteger(value)||Math.abs(value)>ELEVATION_MAX_MM||Object.is(value,-0))fail('height outside millimetre bounds');return value;}
function nwTerrainMetres(text){
 if(typeof text!=='string'||text.length>20||!/^[-+]?\d+(?:\.\d{1,3})?$/.test(text))fail('enter metres with at most three decimal places');
 const sign=text[0]==='-'?-1:1;const [whole,fraction='']=text.replace(/^[-+]/,'').split('.');
 const n=Number(whole)*1000+Number(fraction.padEnd(3,'0'));return height(n===0?0:sign*n);
}
function nwTerrainRelativeMm(absoluteMm,parentMm){return height(height(absoluteMm)-height(parentMm));}
function point(value,m){const p=record(value,['x','y'],m);for(const k of ['x','y'])if(typeof p[k]!=='number'||!Number.isFinite(p[k])||Math.abs(p[k])>NW_NATIVE_LIMITS.coordinate)fail('coordinate outside envelope');return Object.freeze(p);}
// RV2-04. Keep two roster orders (draft and canonical archive) only for
// synchronous work inside one generator. No scope survives a yield to UI code.
// Each predicate factory owns its entries. Never retain an editor or a meter.
let active=null;
// Review, Apply and replay have distinct private meters. The two geometry
// passes within Apply may share detached ring arithmetic just like replay.
// Re-read each band and compare the full inputs below, even on a hit.
const terrainMeters=new WeakMap();
function register(m,label){
 if(nwIsNativeWorkMeter(m)&&!terrainMeters.has(m))terrainMeters.set(m,{label,cache:new WeakMap()});
}
function replayMeter(m){register(m,false);}
function landMeter(m,qualified,intent,base){
 if(qualified&&intent.operation==='building-label'){
  register(m,true);
  if(base)nwBeginLabelChecks(m,base,intent.targetId);
 }
 return m;
}
function labelMeter(m){return terrainMeters.get(m)?.label===true;}
function* nwTerrainDraftSteps(steps){
 const cache=new WeakMap();
 for(;;){
  const previous=active;
  let step;
  try{active=cache;step=steps.next();}
  finally{active=previous;}
  if(step.done)return step.value;
  yield step.value;
 }
}
// Only an opaque identity is shared with other draft calculations.
function nwTerrainDraftKey(){
 if(!active)return null;
 if(!active.has(nwTerrainDraftKey))active.set(nwTerrainDraftKey,Object.freeze({}));
 return active.get(nwTerrainDraftKey);
}
function sameRing(a,b){
 if(a.length!==b.length)return false;
 for(let i=0;i<a.length;i++)if(!Object.is(a[i].x,b[i].x)||!Object.is(a[i].y,b[i].y))return false;
 return true;
}
// Replay only successful pure checks. If a budget is tight, run the original
// predicates so even the failing charge and its diagnostic remain identical.
function reuse(m,cost){
 if(!cost||m.snapshot().remaining<cost)return false;
 m.spend(cost);return true;
}
// Geometry binds its predicates once, keeping terrain independent of its caller.
function nwCreateTerrainPreparation({nwTerrainRowLocator,nwValidateAreaShape,nwGeometryPointLocation,nwGeometryPolygonsContact,nwSegmentRelation}){
function band(value,m,entries,index,costs){
 const r=record(value,['id','kind','origin','geometry','payload'],m),g=record(r.geometry,['kind','z','polygons'],m),p=record(r.payload,Object.hasOwn(r.payload,'slopePercent')?['name','parentId','deltaMm','slopePercent']:['name','parentId','deltaMm'],m);
 if(Object.hasOwn(p,'slopePercent')&&(!Number.isInteger(p.slopePercent)||p.slopePercent<0||p.slopePercent>=100))fail('invalid slope');
 address(r.id);if(r.kind!=='terrainBand'||!['generated','authored','imported','duplicated','reconstructed'].includes(r.origin))fail('terrain kind or origin');
 if(g.kind!=='area'||g.z!==0)fail('planar area required');if(typeof p.name!=='string'||!p.name.trim()||p.name.length>256)fail('terrain name');if(p.parentId!==null)address(p.parentId);height(p.deltaMm);if(p.deltaMm===0)fail('nonzero rise required');
 const poly=record(array(g.polygons,1,1,m)[0],['outer','holes'],m);array(poly.holes,0,0,m);
 const outer=Object.freeze(array(poly.outer,3,NW_NATIVE_LIMITS.vertices,m).map(v=>point(v,m)));
 const geometry=Object.freeze({kind:'area',z:0,polygons:Object.freeze([Object.freeze({outer,holes:Object.freeze([])})])});
 const entity=Object.freeze({id:r.id,kind:r.kind,origin:r.origin,geometry,payload:Object.freeze(p)});
 if(!entries){nwValidateAreaShape(entity,m);return entity;}
 const prior=entries.find(e=>e.rings[index]&&sameRing(outer,e.rings[index]));
 const before=m.snapshot().spent;
 if(!reuse(m,prior?.costs[index]))nwValidateAreaShape(entity,m);
 costs.push(m.snapshot().spent-before);
 return entity;
}
// Both rings are already detached, finite and individually validated.
// nwSegmentRelation charges one unit before the identical strict box test.
// Together with the pair visit that makes two units per disjoint pair.
// Near exhaustion preserve the exact failing unit and diagnostic.
function meteredBoundaryContact(a,b,m){
 let pending=0,remaining=m.snapshot().remaining;
 for(let i=0;i<a.length;i++){
  const u=a[i],v=a[(i+1)%a.length];
  const left=Math.min(u.x,v.x),right=Math.max(u.x,v.x);
  const low=Math.min(u.y,v.y),high=Math.max(u.y,v.y);
  for(let j=0;j<b.length;j++){
   const p=b[j],q=b[(j+1)%b.length];
   if(remaining>=2&&(right<Math.min(p.x,q.x)||left>Math.max(p.x,q.x)||
      high<Math.min(p.y,q.y)||low>Math.max(p.y,q.y))){
    pending+=2;remaining-=2;continue;
   }
   if(pending){m.spend(pending);pending=0;}
   m.spend();
   if(nwSegmentRelation(u,v,p,q,m)!=='disjoint')return true;
   remaining=m.snapshot().remaining;
  }
 }
 if(pending)m.spend(pending);
 return false;
}
function boundaryContact(a,b,m){
 if(!active&&terrainMeters.has(m))return meteredBoundaryContact(a,b,m);
 // A validated child ring can only touch parent edges that reach its box.
 // Strict comparisons retain every tangent edge for exact testing.
 // Keep standalone terrain and older town planners on their original work schedule.
 if(active&&a.length*b.length>=256){
  let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity;
  for(const v of b){
   m.spend();
   left=Math.min(left,v.x);right=Math.max(right,v.x);
   low=Math.min(low,v.y);high=Math.max(high,v.y);
  }
  for(let i=0;i<a.length;i++){
   m.spend();
   const u=a[i],v=a[(i+1)%a.length];
   if(Math.max(u.x,v.x)<left||Math.min(u.x,v.x)>right||
      Math.max(u.y,v.y)<low||Math.min(u.y,v.y)>high)continue;
   for(let j=0;j<b.length;j++){
    m.spend();
    if(nwSegmentRelation(u,v,b[j],b[(j+1)%b.length],m)!=='disjoint')return true;
   }
  }
  return false;
 }
 for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){m.spend();if(nwSegmentRelation(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length],m)!=='disjoint')return true;}return false;
}
function nwPrepareTerrainBands(values,m=nwCreateStructureMeter(),{scanRows=false}={}){
 const cache=nwIsNativeWorkMeter(m)?terrainMeters.get(m)?.cache??active:null;
 const entries=cache?cache.get(nwPrepareTerrainBands)??[]:null;
 const costs=[];
 const rows=array(values,0,NW_NATIVE_LIMITS.entities,m).map((v,i)=>band(v,m,entries,i,costs));
 const byId=new Map(),info=new Map();for(const row of rows){m.spend();if(byId.has(row.id))fail('duplicate terrain ID');byId.set(row.id,row);}
 // Iterative bounded parent walk, no unbounded recursion or hidden meter.
 for(const row of rows){
  m.spend();const ancestors=new Set([row.id]);let cursor=row,depth=1,absolute=row.payload.deltaMm;
  while(cursor.payload.parentId!==null){m.spend();const id=cursor.payload.parentId;if(ancestors.has(id))fail('terrain parent cycle');cursor=byId.get(id);if(!cursor)fail('missing terrain parent');ancestors.add(id);if(++depth>ELEVATION_DEPTH)fail('terrain nesting depth');absolute+=cursor.payload.deltaMm;}
  height(absolute);ancestors.delete(row.id);info.set(row.id,{depth,absolute,ancestors});
 }
 // IDs, parent chains and elevations are always validated above. Pair tests
 // depend only on ordered rings and ancestry. Compare detached values exactly.
 const prior=entries?.find(e=>e.rings.length===rows.length&&rows.every((r,i)=>
  r.id===e.ids[i]&&r.payload.parentId===e.parents[i]&&sameRing(r.geometry.polygons[0].outer,e.rings[i])));
 if(!reuse(m,prior?.pairs)){
  const before=entries?m.snapshot().spent:0;
  // Exact boundaries plus an interior witness prove strict containment for simple rings.
  // All ancestor pairs are checked; unrelated polygons may not touch or contain one another.
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
   m.spend();const a=rows[i],b=rows[j];const ai=info.get(a.id),bi=info.get(b.id);
   const parent=ai.ancestors.has(b.id)?b:bi.ancestors.has(a.id)?a:null;
   if(parent){const child=parent===a?b:a,pr=parent.geometry.polygons[0].outer,cr=child.geometry.polygons[0].outer;
    if(boundaryContact(pr,cr,m)||nwGeometryPointLocation(cr[0],parent.geometry.polygons,m)!=='inside')fail('child must be strictly contained','GEOMETRIC_CONFLICT');
   }else if(nwGeometryPolygonsContact(a.geometry.polygons,b.geometry.polygons,m))fail('unrelated bands must be disjoint','GEOMETRIC_CONFLICT');
  }
  if(entries&&!prior&&rows.length){
   entries.unshift({rings:rows.map(r=>r.geometry.polygons[0].outer),ids:rows.map(r=>r.id),
    parents:rows.map(r=>r.payload.parentId),costs,pairs:m.snapshot().spent-before});
   if(entries.length>2)entries.pop();
   cache.set(nwPrepareTerrainBands,entries);
  }
 }
 rows.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 const locate=scanRows&&nwTerrainRowLocator?nwTerrainRowLocator():nwGeometryPointLocation;
 return Object.freeze({bands:Object.freeze(rows),surface(value,queryMeter=nwCreateStructureMeter(),withCrossing=false){
  const p=point(value,queryMeter);let deepest=null;
  // Internal contour consumers retain their exact raw records and cost.
  const result=raw=>Object.freeze(withCrossing?{...raw,effectiveHeightMm:crossingGroundMm(p,rows,queryMeter)}:raw);
  for(const row of rows){queryMeter.spend();const loc=locate(p,row.geometry.polygons,queryMeter),i=info.get(row.id);
   if(loc==='boundary'){const parent=row.payload.parentId;return result({kind:'cliff',bandId:row.id,parentId:parent,parentHeightMm:parent===null?0:info.get(parent).absolute,bandHeightMm:i.absolute});}
   if(loc==='inside'&&(!deepest||i.depth>info.get(deepest.id).depth))deepest=row;
  }
  return result({kind:'surface',bandId:deepest?.id??null,heightMm:deepest?info.get(deepest.id).absolute:0});
 }});
}
 return nwPrepareTerrainBands;
}
 return Object.freeze({landMeter,labelMeter,replayMeter,nwTerrainDraftKey,nwTerrainDraftSteps,nwCreateTerrainPreparation,nwTerrainRelativeMm,nwTerrainMetres});
})();
