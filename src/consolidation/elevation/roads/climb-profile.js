// climb profile · world-transformation.js
import {
  NW_LIMITS, nwBoundedStraightInterior, nwCreateAuthority, nwDiagnosticCodeIs, nwGeoBox, nwGeoBoxesMeet,
  nwGeoFail, nwGeoInRing, nwGeoPointNearSegment, nwGeoPolyBox, nwGeoSegment, nwGeoSegmentsNear, nwGeometryPathHitsPolygons,
  nwGeometryWorldPolygons, nwNormalizeCoordinated, nwRequireAuthority, nwRoadCentreline, nwRoadEditFail,
  nwRoadReshapePlan, nwRoadSegmentLength, nwRoadTerminalDegrees, nwValidateRelationships, nwValidateRoadCorridorContact,
} from "mappo:native";
import {
  automaticJunction, landingToken,
} from "./automatic-landings.js";
import {
  bridgeApproach,
} from "../bridges/approach.js";
import {
  climbOptions,
} from "./climb-draft.js";
import {
  nwBuildGroupTranslation,
} from "../editing/group-movement.js";
import {
  nwBuildJunctionWeld,
} from "./crossroads.js";
import {
  nwBuildPathPointEdit,
} from "../editing/path-vertices.js";
import {
  nwBuildRoadEdit, nwReserveRoadEdit, nwRoadCreationRoot,
} from "./reconstruction.js";
import {
  nwBuildRoadMerge, nwBuildRoadReshape, nwRoadMergePlan,
} from "./split-merge.js";
import {
  nwBuildRoadWidth, nwRoadWidthPlan, wholeWidth,
} from "./width.js";
import {
  nwBuildRotation,
} from "../editing/rotation.js";
import {
  nwBuildTranslation,
} from "../editing/translation.js";
import {
  roadCliffs,
} from "./cliffs.js";
import {
  verifyClimb,
} from "../validation/terrain-occupancy.js";

export function climbBypass(road,es,cliffs,m){
 const ps=nwRoadCentreline(road,es),width=road.payload.width,r=width/2;
 const bands=cliffs.map(e=>{
  m.spend();const ring=e.geometry.polygons[0].outer;
  return {id:e.id,ring,box:nwGeoBox(ring,m),rise:Math.abs(e.payload.deltaMm)/1000};
 });
 const layers=bands.filter(b=>{
  m.spend();
  return (nwGeoInRing(ps[0],b.ring,m)==='inside')!==(nwGeoInRing(ps.at(-1),b.ring,m)==='inside');
 });
 if(layers.length!==1)return;
 const step=layers[0],required=step.rise*4;
 const length=ps.slice(1).reduce((s,p,k)=>s+nwRoadSegmentLength(ps[k],p),0);
 const paths=[],areas=[],roads=[],box=nwGeoBox(ps,m);
 const reach=Math.max(required,4*width)+r;
 for(const e of es.values()){
  m.spend();if(e.id===road.id)continue;
  if(e.kind==='road'){
   if(nwGeoBoxesMeet(box,nwGeoBox(nwRoadCentreline(e,es),m),reach+e.payload.width/2))roads.push(e);
  }else if(e.kind==='building'||e.kind==='waterBody'){
   const shape=nwGeometryWorldPolygons(e,m);
   if(nwGeoBoxesMeet(box,nwGeoPolyBox(shape,m),reach))areas.push(shape);
  }else if(e.kind==='accessPath'&&nwGeoBoxesMeet(box,nwGeoBox(e.geometry.points,m),reach+e.payload.width/2))paths.push(e);
 }
 const degrees=nwRoadTerminalDegrees(es,m);
 const fail=reason=>nwGeoFail(reason,'GEOMETRIC_CONFLICT');
 function clear(points){
  const candidate={...road,geometry:{...road.geometry,interior:points.slice(1,-1)}};
  try{
   verifyClimb(points,r,{bandId:step.id},bands,step.rise,.25,fail,m);
   if(areas.some(area=>nwGeometryPathHitsPolygons(points,r,area,m)))return false;
   for(const path of paths){
    const qs=path.geometry.points;
    for(let k=1;k<qs.length;k++)for(let j=1;j<points.length;j++){
     if(nwGeoSegmentsNear(qs[k-1],qs[k],points[j-1],points[j],r+path.payload.width/2,m))return false;
    }
   }
   for(const other of roads)nwValidateRoadCorridorContact(candidate,other,es,m,degrees);
   return true;
  }catch(e){if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;return false}
 }
 if(clear(ps))return;
 const spans=ps.slice(1).map((b,k)=>({a:ps[k],b,k,len:nwRoadSegmentLength(ps[k],b)}));
 spans.sort((x,y)=>{m.spend();return y.len-x.len||x.k-y.k});
 for(const {a,b,k,len} of spans){
  if(len<=width)continue;
  const u=(b.x-a.x)/len,v=(b.y-a.y)/len;
  const point=(t,h)=>({x:a.x+u*len*t-v*h||0,y:a.y+v*len*t+u*h||0,z:0});
  const options=climbOptions(a,b,len+Math.max(0,required-length),width,m);
  for(const scale of [.35,.65,1,1.5,2,3,4])for(const side of [-1,1]){
   const h=side*width*scale;
   for(const [s,t] of [[.23,.77],[.12,.63],[.37,.88]]){
    options.push({interior:[point(s,h),point(t,h)]},{interior:[point(s,h),point(t,-h)]});
   }
  }
  for(const {interior} of options){
   m.spend();
   if(interior.some(p=>![p.x,p.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=NW_LIMITS.coordinate)))continue;
   const points=ps.slice();points.splice(k+1,0,...interior);
   if(points.length<=NW_LIMITS.path&&clear(points))return points.slice(1,-1);
  }
 }
}

export function reconstructClimbs(project,effects,m,repairBridges=false){
 const es=new Map(),blocked=new Set(),rows=new Map(effects.map(e=>[e.id,e]));
 const cliffs=roadCliffs(project.world,m);
 if(!cliffs.length)return;
 for(const e of project.world.entities){
  m.spend();es.set(e.id,e);
  if(e.kind==='bridgeSpan')for(const span of e.geometry.intervals)blocked.add(span.carrierId);
 }
 const auth=nwCreateAuthority(project.world,m);
 let rerouted=0;
 for(const row of effects){
  m.spend();const e=es.get(row.id);
  if(e?.kind!=='road'||e.payload.class!=='ramp')continue;
  const interior=blocked.has(e.id)?repairBridges&&bridgeApproach(e,es,cliffs,m):climbBypass(e,es,cliffs,m);
  if(!interior)continue;
  if(row.action!=='create')nwRequireAuthority(auth,{id:e.id,actor:'automated',action:'reshape'},{defaultAllowed:true});
  const q={operation:'road-reshape',targetId:e.id,interior},plan=nwRoadReshapePlan(project,q,m);
  const next=nwBuildRoadReshape(project,q,plan.reservation,plan,m,landingToken);
  project=next.project;rerouted++;
  for(const a of next.effects)if(rows.get(a.id)?.action!=='create')rows.set(a.id,a);
  for(const item of project.world.entities){m.spend();es.set(item.id,item)}
 }
 if(!rerouted)return;
 return {project,effects:[...rows.values()],rerouted,evidence:nwValidateRelationships(project,m)};
}

export function landingRoot(base,kind,i,m,repair=false){
 const t=landingToken;
 if(kind==='coordinated'||kind==='move'){
  const root=nwBuildTranslation(base,i,m,repair,null,false,false,t);
  return kind==='coordinated'?{...root,intent:nwNormalizeCoordinated(i)}:root;
 }
 if(kind==='group')return nwBuildGroupTranslation(base,i,m,repair?'same-provider':'direct',base,null,false,t);
 if(kind==='rotation')return nwBuildRotation(base,i,m,'direct',null,false,t);
 if(kind==='vertex')return nwBuildPathPointEdit(base,i,m,t);
 if(kind==='road'&&i.operation==='junction-weld')return {...nwBuildJunctionWeld(base,{sourceId:i.sourceId,targetId:i.targetId},m,t),intent:i};
 if(kind==='road'&&i.operation==='road-reshape'){
  const plan=nwRoadReshapePlan(base,i,m);
  return nwBuildRoadReshape(base,i,plan.reservation,plan,m,t);
 }
 if(kind==='road'){
  if(i.operation==='road-create'||i.operation==='road-create-crossroads')return nwRoadCreationRoot(base,i,m);
  if(i.operation==='road-width'){
   if(i.wholeRoad)return wholeWidth(base,i,nwReserveRoadEdit(base,i,m),m,t);
   const plan=nwRoadWidthPlan(base,i,m);
   return nwBuildRoadWidth(base,i,plan.reservation,plan,m,t);
  }
  if(i.operation==='road-merge'){
   const plan=nwRoadMergePlan(base,i,m);
   return nwBuildRoadMerge(base,i,plan.reservation,plan,m,t);
  }
  if(i.operation==='road-split')return nwBuildRoadEdit(base,i,nwReserveRoadEdit(base,i,m),m,t,true);
 }
 nwRoadEditFail('Unsupported landing request','INTERNAL_VERIFICATION_DEFECT');
}

export function landingCuts(road,es,cliffs,m){
 const points=nwRoadCentreline(road,es);
 try{return profileLandingCuts(road,points,cliffs,m)}
 catch(e){
  if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;
  return profileLandingCuts(road,points,cliffs,m,[],road.payload.width*.1,true);
 }
}

export function profileLandingCuts(road,points,cliffs,m,hits=[],reserve=0,detour=false){
 const bends=[];
 let length=0;
 for(let k=1;k<points.length;k++){
  m.spend();
  const a=points[k-1],b=points[k],u=b.x-a.x,v=b.y-a.y,L=Math.hypot(u,v);
  for(const band of cliffs){
   m.spend();const ring=band.geometry.polygons[0].outer;
   for(let j=0;j<ring.length;j++){
    const c=ring[j],d=ring[(j+1)%ring.length];
    if(nwGeoSegment(a,b,c,d,m)!=='cross')continue;
    const dx=d.x-c.x,dy=d.y-c.y;
    const station=length+L*((c.x-a.x)*dy-(c.y-a.y)*dx)/(u*dy-v*dx);
    hits.push({station,min:detour?0:Math.abs(band.payload.deltaMm)/250+(reserve ? .01 : 0),band,segment:k,prefix:length});
   }
  }
  length+=L;if(k<points.length-1)bends.push(length);
 }
 if(hits.length<2)return [];
 const fail=()=>nwRoadEditFail('There is no room for a landing here. Try a longer route.','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id]});
 hits.sort((a,b)=>{m.spend();return a.station-b.station});
 const pad=road.payload.width/2+1e-6+reserve;
 let cap=length;
 for(let j=hits.length-1;j>0;j--){
  m.spend();const h=hits[j];
  if(cap<h.station+pad)fail();
  cap=h.latest=Math.min(cap-h.min,h.station-pad);
 }
 const cuts=[];let prev=0;
 for(let j=1;j<hits.length;j++){
  m.spend();const p=hits[j-1],q=hits[j],low=Math.max(prev+p.min,p.station+pad);
  if(low>q.latest||prev>p.station-pad)fail();
  let s=Math.min(q.latest,Math.max(low,(p.station+q.station)/2));
  for(const bend of bends){
   m.spend();if(bend>=low&&bend<=q.latest&&Math.abs(bend-s)<.001)s=bend;
  }
  if(!Number.isFinite(s))fail();
  cuts.push(s);prev=s;
 }
 return cuts;
}

export function hillsideRuns(rows,es,w,selected,m,displayOnly=false){
 const links=new Map(),available=new Map(),fixed=new Set(selected.filter(id=>es.get(id)?.kind==='junction'));
 for(const e of es.values()){
  m.spend();if(e.kind!=='road')continue;
  for(const j of [e.payload.startId,e.payload.endId]){
   if(!links.has(j))links.set(j,[]);
   links.get(j).push(e.id);
  }
 }
 for(const r of w.relations){m.spend();fixed.add(r.sourceId);fixed.add(r.targetId)}
 for(const r of [...w.policies.locks,...w.policies.rules]){m.spend();fixed.add(r.targetId)}
 for(const row of rows){
  m.spend();const e=es.get(row.id);
  if(e?.kind==='road'&&['ordinary','ramp'].includes(e.payload.class))available.set(e.id,row);
 }
 const joins=new Map();
 for(const [j,pair] of links){
  m.spend();
  if(displayOnly&&pair.length===2&&automaticJunction(es.get(j))&&pair.every(id=>available.has(id))){joins.set(j,pair);continue}
  if(pair.length!==2||fixed.has(j)||!automaticJunction(es.get(j))||
     pair.some(id=>!available.has(id)||fixed.has(id)))continue;
  const [l,r]=pair.map(id=>es.get(id).payload);
  if(l.width!==r.width||l.rights!==r.rights)continue;
  const legs=pair.map(id=>{
   const ps=available.get(id).points;
   return es.get(id).payload.startId===j?[ps[0],ps[1]]:[ps.at(-1),ps.at(-2)];
  });
  // A hand-adjusted corner remains an anchor even if originally generated.
  if(!nwBoundedStraightInterior(legs[0][1],legs[1][1],legs[0][0],m))continue;
  joins.set(j,pair);
 }
 const runs=[],seen=new Set();
 function walk(id,from){
  const run=[];
  while(available.has(id)&&!seen.has(id)){
   m.spend();seen.add(id);
   const row=available.get(id),p=es.get(id).payload,reverse=p.endId===from;
   const to=reverse?p.startId:p.endId;
   run.push({...row,reverse,to,points:reverse?row.points.slice().reverse():row.points});
   const pair=joins.get(to);if(!pair)break;
   from=to;id=pair[0]===id?pair[1]:pair[0];
  }
  runs.push(run);
 }
 for(const key of ['startId','endId'])for(const id of available.keys()){
  m.spend();const j=es.get(id).payload[key];
  if(!seen.has(id)&&!joins.has(j))walk(id,j);
 }
 // A closed loop has no unique beginning. Leave its layout unchanged.
 for(const [id,row] of available)if(!seen.has(id))runs.push([row]);
 return runs;
}

export function refitStations(rows,es,cliffs,m){
 if(rows.length<2)return null;
 const first=rows[0],seed=es.get(first.id),points=[first.points[0]],pins=[];
 let blocked=false;
 for(const row of rows){
  m.spend(row.points.length);
  for(let i=1;i<row.points.length-1;i++)points.push(row.points[i]);
  const p=row.points.at(-1);
  if(row===rows.at(-1)){points.push(p);break}
  pins.push(row.to);
  if(!blocked)blocked=cliffs.some(c=>{
   const ring=c.geometry.polygons[0].outer;
   return ring.some((v,i)=>nwGeoPointNearSegment(p,v,ring[(i+1)%ring.length],seed.payload.width/2,m));
  });
 }
 const cuts=profileLandingCuts(seed,points,cliffs,m);
 if(cuts.length<pins.length)return {simplify:true,points};
 if(!blocked&&!rows.some(r=>profileLandingCuts(es.get(r.id),r.points,cliffs,m).length))return null;
 return {points,cuts,pins};
}
