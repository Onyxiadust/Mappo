// terrain edit · world-land.js
import {
  continuousRoadBand, slopeProperty,
} from "./terrain-occupancy.js";
import {
  nwCreateAuthority, nwGeometryPointLocation, nwGeometryWorldPolygons, nwLandFail, nwLandGeometry,
  nwRequireAuthority, nwRequireEmptyTerrainEdit, nwRiverLip, nwTerrainMoved,
} from "mappo:native";

export function nwTerrainOccupants(w,target,i,auth,m,fixedProperties){
 const carried=new Map();
 if(i.operation!=='terrain-height'&&i.operation!=='terrain-transform')return carried;
 const translating=i.operation==='terrain-transform';
 // A point outside the contour bounds cannot be a passenger. Retain
 // the full polygon test for every point on or inside the bounds.
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 for(const polygon of target.geometry.polygons)for(const p of polygon.outer){
  m.spend();left=Math.min(left,p.x);right=Math.max(right,p.x);
  bottom=Math.min(bottom,p.y);top=Math.max(top,p.y);
 }
 const inside=p=>p.x>=left&&p.x<=right&&p.y>=bottom&&p.y<=top&&nwGeometryPointLocation(p,target.geometry.polygons,m)==='inside';
 for(const e of w.entities){
  m.spend();
  if(e.kind==='junction'&&inside(e.geometry.position)&&!(translating&&continuousRoadBand(target)))carried.set(e.id,'whole');
 }
 for(const e of w.entities){
  m.spend();
  if(fixedProperties&&slopeProperty(e))continue;
  if(e.kind==='building'||e.kind==='parcel'){
   if(inside(nwGeometryWorldPolygons(e,m)[0].outer[0]))carried.set(e.id,'whole');
  }else if(e.kind==='waterBody'){
   const ps=e.geometry.polygons;
   if(e.payload.waterKind==='river'&&nwRiverLip(ps,target.geometry.polygons[0].outer,m)){
    if(translating)nwLandFail('A river crosses this cliff. Move the river clear before translating the terrace.','GEOMETRIC_CONFLICT');
    carried.set(e.id,'terminal');
   }else if(inside(ps[0].outer[0]))carried.set(e.id,'whole');
  }else if(e.kind==='accessPath'){
   if(inside(e.geometry.points[0]))carried.set(e.id,'whole');
  }else if(e.kind==='road'){
   const start=carried.has(e.payload.startId),end=carried.has(e.payload.endId);
   if(start||end)carried.set(e.id,start&&end?'whole':'terminal');
  }
 }
 // Deck geometry is station based. Its carrier provides the translation.
 for(const e of w.entities){
  m.spend();if(e.kind!=='bridgeSpan')continue;
  if(e.geometry.intervals.some(a=>{m.spend();return carried.has(a.carrierId);}))carried.set(e.id,'terminal');
 }
 if(carried.size&&translating&&(i.angleDegrees||i.scaleX!==1||i.scaleY!==1))
  nwLandFail('occupied terrain supports translation only. Use Move or change the height','UNSUPPORTED_CAPABILITY');
 for(const [id,part] of carried){
  m.spend();
  const action=translating&&part==='whole'?'translate':'reshape';
  nwRequireAuthority(auth,{id,actor:'manual',action},{guard:true});
 }
 return carried;
}

export function nwTerrainScope(w,i,m){
 if(i.operation==='terrain-ramp'){
  const auth=nwCreateAuthority(w,m);
  for(const id of [i.startId,i.endId]){
   if(!w.entities.some(e=>{m.spend();return e.id===id&&e.kind==='junction';}))nwLandFail('select existing junctions');
   nwRequireAuthority(auth,{id,actor:'manual',action:'connect'},{guard:true});
  }
  return {ids:new Set()};
 }
 const byId=new Map(),children=new Map();
 for(const e of w.entities){
  m.spend();if(e.kind!=='terrainBand')continue;byId.set(e.id,e);
  const parent=e.payload.parentId;if(!children.has(parent))children.set(parent,[]);children.get(parent).push(e.id);
 }
 const create=i.operation==='terrain-create',target=byId.get(i.targetId);
 if(create?i.parentId!==null&&!byId.has(i.parentId):!target)nwLandFail('select a supporting surface or existing band');
 const ids=new Set(),auth=nwCreateAuthority(w,m);
 if(create){
  if(i.parentId!==null)nwRequireAuthority(auth,{id:i.parentId,actor:'manual',action:'create'},{guard:true});
  return {target,ids};
 }
 const copy=i.operation==='terrain-copy',retire=i.operation==='terrain-retire';
 if(retire&&children.has(target.id))nwLandFail('Remove the inner levels before deleting this one.');
 if(copy&&i.parentId!==null){
  if(!byId.has(i.parentId)||i.parentId===target.id)nwLandFail('select a different supporting surface');
  nwRequireAuthority(auth,{id:i.parentId,actor:'manual',action:'create'},{guard:true});
 }
 if(retire)for(const rows of [w.policies.rules,w.policies.locks])for(const row of rows){
  m.spend();if(row.targetId===target.id)nwLandFail('resolve band policy before retirement','AUTHORITY_RESTRICTION');
 }
 ids.add(target.id);
 for(const id of ids){
  m.spend();
  const actions=copy?['create']:retire?['retire']:['reshape'];
  if(i.operation==='terrain-transform'){
   if(i.angleDegrees)actions.push('rotate');
   if(i.dx||i.dy)actions.push('translate');
  }
  for(const action of actions)nwRequireAuthority(auth,{id,actor:'manual',action},{guard:true});
  if(copy||i.operation==='terrain-height'||i.operation==='terrain-transform')for(const child of children.get(id)??[]){m.spend();ids.add(child);}
 }
 const fixedProperties=continuousRoadBand(target)&&
  (i.operation==='terrain-transform'||i.operation==='terrain-height'&&Array.from(ids).every(id=>continuousRoadBand(byId.get(id))));
 return {target,ids,carried:nwTerrainOccupants(w,target,i,auth,m,fixedProperties)};
}

export function nwTerrainChange(e,i,m){
 switch(i.operation){
  case 'terrain-retire':return null;
  case 'terrain-reshape':return {...e,geometry:nwLandGeometry(i)};
  case 'terrain-transform':return nwTerrainMoved(e,i,m);
  case 'terrain-slope':{
   const payload={...e.payload};
   if(i.slopePercent===100)delete payload.slopePercent;
   else payload.slopePercent=i.slopePercent;
   return {...e,payload};
  }
  case 'terrain-height':return i.targetId===e.id?{...e,payload:{...e.payload,deltaMm:i.deltaMm}}:e;
  default:nwLandFail('unknown terrain change');
 }
}

export function nwTerrainEditGuard(a,b,ids,id,m,carried,i){
 if(i.operation==='terrain-ramp'||i.operation==='terrain-slope')return;
 // Height edits preserve every horizontal footprint by construction
 // and by independent delta verification. Both scans would be identical.
 if(!id&&i.operation!=='terrain-height')nwRequireEmptyTerrainEdit(a,ids,m,carried);
 nwRequireEmptyTerrainEdit(b,i.operation==='terrain-copy'?new Set(b.entities.slice(a.entities.length).map(e=>e.id)):id?new Set([id]):ids,m,carried);
}
