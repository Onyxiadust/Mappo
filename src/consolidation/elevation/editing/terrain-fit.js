// terrain fit · world-land.js
import {
  NW_LIMITS, nwCreateAuthority, nwDiagnosticCodeIs, nwGeoBox, nwGeoBoxesMeet, nwGeoFail, nwGeoPointNearSegment,
  nwGeoPolyBox, nwGeoSegmentsNear, nwGeometryWorldPolygons, nwLandFail, nwLandId, nwPlanAddresses,
  nwRequireAuthority, nwRoadCentreline, nwRoadEditEq, nwRoadSegmentLength, nwTerrainAddition, nwTerrainAreaInside,
  nwTerrainEdgeIndex, nwTerrainEffect, nwTerrainEqual, nwTerrainLineInside, nwTerrainPassenger, nwTerrainPassengerEffect,
  nwValidateRelationships,
} from "mappo:native";
import {
  automaticJunction, landingToken,
} from "../roads/automatic-landings.js";
import {
  continuousRoadBand, verifyClimb,
} from "../validation/terrain-occupancy.js";
import {
  drawnRoadClass,
} from "../roads/climb-draft.js";
import {
  hillsideRuns, landingCuts, profileLandingCuts, reconstructClimbs,
} from "../roads/climb-profile.js";
import {
  nwBuildRoadEdit,
} from "../roads/reconstruction.js";
import {
  nwBuildRoadMerge, nwRoadMergePlan,
} from "../roads/split-merge.js";
import {
  nwTerrainChange, nwTerrainEditGuard, nwTerrainScope,
} from "../validation/terrain-edit.js";
import {
  partitionHillside,
} from "../roads/refit.js";
import {
  roadCliffs, terrainRoad,
} from "../roads/cliffs.js";

export function terrainClimbCuts(seed,points,cliffs,m,allowBend){
 const hits=[];
 try{
  const cuts=profileLandingCuts(seed,points,cliffs,m,hits);
  if(allowBend&&cuts.length){
   const parts=partitionHillside({points,cuts,pins:cuts},m);
   const tight=parts?.slice(0,-1).some(({position})=>hits.some(({band})=>{
    const ring=band.geometry.polygons[0].outer;
    return ring.some((p,j)=>nwGeoPointNearSegment(position,p,ring[(j+1)%ring.length],seed.payload.width/2,m));
   }));
   if(tight)return profileLandingCuts(seed,points,cliffs,m,[],seed.payload.width*.1);
  }
  return cuts;
 }
 catch(error){
  if(!allowBend||hits.length<3||!nwDiagnosticCodeIs(error,'GEOMETRIC_CONFLICT'))throw error;
  const w=seed.payload.width;
  const bands=cliffs.map(b=>{
   m.spend();const ring=b.geometry.polygons[0].outer;
   return {id:b.id,ring,box:nwGeoBox(ring,m)};
  });
  const reject=reason=>nwGeoFail(reason,'GEOMETRIC_CONFLICT');
  for(let k=1;k<hits.length-1;k++){
   m.spend();
   const left=hits[k-1],middle=hits[k],right=hits[k+1];
   if(right.station-left.station-w>=middle.min||left.segment!==right.segment)continue;
   const j=middle.segment,a=points[j-1],b=points[j],len=nwRoadSegmentLength(a,b);
   const u=(b.x-a.x)/len,v=(b.y-a.y)/len;
   const at=(d,h)=>({x:(a.x+u*d-v*h)||0,y:(a.y+v*d+u*h)||0,z:0});
   const s=(left.station+middle.station)/2-middle.prefix;
   const t=(middle.station+right.station)/2-middle.prefix;
   for(const scale of [1/3,.5,2/3,.8,1,1.25,1.5])for(const sign of [1,-1]){
    const offset=sign*w*scale,p=at(s,offset),q=at(t,-offset);
    if([p.x,p.y,q.x,q.y].some(x=>!Number.isFinite(x)||Math.abs(x)>NW_LIMITS.coordinate))continue;
    const trial=points.slice(),steps=[];
    trial.splice(j,0,p,q);
    try{
     const cuts=profileLandingCuts(seed,trial,cliffs,m,steps,.1*w);
     if(steps.length!==hits.length||steps.some((e,n)=>e.band.id!==hits[n].band.id))continue;
     const parts=partitionHillside({points:trial,cuts,pins:cuts},m);
     if(!parts)continue;
     for(let n=0;n<parts.length;n++){
      const start=n?parts[n-1].position:trial[0],end=parts[n].position??trial.at(-1);
      const band=steps[n].band;
      verifyClimb([start,...parts[n].interior,end],w/2,{bandId:band.id},bands,Math.abs(band.payload.deltaMm)/1000,.25,reject,m);
     }
     points.splice(j,0,p,q);
     return cuts;
    }catch(e){if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e}
   }
  }
  throw error;
 }
}

export function checkNewCliff(world,target,m){
 const ring=target.geometry.polygons[0].outer,box=nwGeoBox(ring,m);
 const band={ring,box,index:nwTerrainEdgeIndex(ring,box,m)};
 for(const kind of ['building','accessPath','parcel'])for(const e of world.entities){
  m.spend();
  if(e.kind!==kind)continue;
  function conflict(){
   nwGeoFail(kind+' touches or crosses a cliff. Keep the entire footprint on one surface.','GEOMETRIC_CONFLICT',{affectedRecordIds:[target.id,e.id]});
  }
  if(kind==='accessPath'){
   const ps=e.geometry.points,r=e.payload.width/2;
   if(nwGeoBoxesMeet(nwGeoBox(ps,m),box,r))nwTerrainLineInside(ps,r,band,m,conflict);
  }else{
   const ps=nwGeometryWorldPolygons(e,m);
   if(nwGeoBoxesMeet(nwGeoPolyBox(ps,m),box,0))nwTerrainAreaInside(ps,band,m,conflict);
  }
 }
}

export function fitTerrainRoads(base,raw,i,m){
 if(i.operation==='terrain-ramp')return raw;
 if(i.operation==='terrain-slope'&&i.slopePercent>70){
  const old=base.world.entities.find(e=>{m.spend();return e.id===i.targetId});
  if(!continuousRoadBand(old))return raw;
  checkNewCliff(base.world,old,m);
 }
 const w=raw.project.world,es=new Map(),changed=new Set(),blocked=new Set(),rows=[];
 const effects=new Map(raw.effects.map(e=>[e.id,e]));
 const rims=[];
 for(const e of raw.effects)if(e.kind==='terrainBand')changed.add(e.id);
 for(const world of [base.world,w])for(const e of world.entities){
  m.spend();
  if(world===w){
   es.set(e.id,e);
   if(e.kind==='bridgeSpan')for(const a of e.geometry.intervals)blocked.add(a.carrierId);
  }
  if(changed.has(e.id)&&!continuousRoadBand(e)){
   const ring=e.geometry.polygons[0].outer;
   rims.push({ring,box:nwGeoBox(ring,m)});
  }
 }
 if(!rims.length)return raw;
 const touched=new Set();
 for(const road of es.values()){
  m.spend();if(road.kind!=='road'||!['ordinary','ramp'].includes(road.payload.class))continue;
  const points=nwRoadCentreline(road,es),radius=road.payload.width/2;
  const box=nwGeoBox(points,m);
  rows.push({id:road.id,points});
  if(effects.has(road.id)&&i.operation==='terrain-transform')touched.add(road.id);
  outer:for(const {ring,box:b} of rims){
   m.spend();if(!nwGeoBoxesMeet(box,b,radius))continue;
   for(let k=1;k<points.length;k++)for(let j=0;j<ring.length;j++){
    m.spend();
    if(nwGeoSegmentsNear(points[k-1],points[k],ring[j],ring[(j+1)%ring.length],radius,m)){
     touched.add(road.id);break outer;
    }
   }
  }
 }
 if(!touched.size)return raw;
 const cliffs=roadCliffs(w,m),auth=nwCreateAuthority(w,m);
 let project=raw.project;
 function record(row){
  const old=effects.get(row.id);
  if(!old||row.action==='retire'||row.action==='translate'&&old.action==='reshape')effects.set(row.id,row);
 }
 function update(e,action,force=false){
  const old=es.get(e.id);
  if(!force&&nwRoadEditEq(e,old,m))return;
  nwRequireAuthority(auth,{id:e.id,actor:'automated',action},{defaultAllowed:true});
  es.set(e.id,e);record({id:e.id,kind:e.kind,actor:'automated',action});
 }
 function sync(){
  project={...project,world:{...project.world,entities:project.world.entities.map(e=>{m.spend();return es.get(e.id)??e})}};
 }
 function classify(road){
  if(!cliffs.length&&road.payload.class==='ramp')return {...road,payload:{...road.payload,class:'ordinary'}};
  return terrainRoad(road,es,cliffs,m);
 }
 const runs=hillsideRuns(rows,es,w,[],m);
 for(const group of runs){
  if(!group.some(r=>touched.has(r.id)))continue;
  const runsHere=group.some(r=>blocked.has(r.id))?group.map(r=>[r]):[group];
  for(const run of runsHere){
   const seed=es.get(run[0].id),points=[run[0].points[0]];
   for(const row of run){
    m.spend(row.points.length);
    points.push(...row.points.slice(1,-1));
   }
   points.push(run.at(-1).points.at(-1));
   const allowBend=i.operation==='terrain-slope'&&run.length>1&&!run.some(r=>blocked.has(r.id));
   let cuts;
   try{cuts=terrainClimbCuts(seed,points,cliffs,m,allowBend)}
   catch(e){
    if(i.operation==='terrain-height'||!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;
    cuts=profileLandingCuts(seed,points,cliffs,m,[],seed.payload.width*.1,true);
   }
   // No movement is needed when each current section can still carry its step.
   if(i.operation==='terrain-height'&&run.length>1&&cuts.length===run.length-1&&run.every(row=>{
    const road=es.get(row.id),ps=row.points;
    const onStep=cliffs.filter(band=>{
     m.spend();
     return ps.some((p,j)=>j&&drawnRoadClass(ps[j-1],p,[band],m)==='ramp');
    });
    if(onStep.length!==1||profileLandingCuts(road,ps,cliffs,m).length)return false;
    const length=ps.slice(1).reduce((sum,p,j)=>sum+nwRoadSegmentLength(ps[j],p),0);
    if(length<Math.abs(onStep[0].payload.deltaMm)/250)return false;
    return [ps[0],ps.at(-1)].every(p=>cliffs.every(b=>{
     const ring=b.geometry.polygons[0].outer;
     return !ring.some((a,k)=>nwGeoPointNearSegment(p,a,ring[(k+1)%ring.length],road.payload.width/2,m));
    }));
   }))continue;
   // Retire excess pins from the tail so the original head stays selected.
   while(run.length>cuts.length+1){
    const last=run.pop(),prev=run.at(-1),q={operation:'road-merge',targetId:prev.to};
    for(const id of [prev.to,last.id])nwRequireAuthority(auth,{id,actor:'automated',action:'retire'},{defaultAllowed:true});
    const plan=nwRoadMergePlan(project,q,m,prev.id);
    if(plan.drop.id!==last.id||!automaticJunction(es.get(prev.to)))nwLandFail('Road connection changed','GEOMETRIC_CONFLICT');
    const next=nwBuildRoadMerge(project,q,plan.reservation,plan,m,landingToken);
    project=next.project;
    es.delete(last.id);es.delete(prev.to);es.set(prev.id,plan.retained);
    for(const e of next.effects)record(e);
   }
   const pins=run.slice(0,-1).map(r=>r.to);
   if(pins.length){
    const parts=partitionHillside({points,pins,cuts},m);
    if(!parts)nwLandFail('No room for a landing here.','GEOMETRIC_CONFLICT');
    const moved=new Set();
    pins.forEach((id,k)=>{
     const e=es.get(id);
     if(!nwRoadEditEq(e.geometry.position,parts[k].position,m))moved.add(id);
     update({...e,geometry:{...e.geometry,position:parts[k].position}},'translate');
    });
    run.forEach(({id,reverse},k)=>{
     const road=es.get(id),interior=parts[k].interior;
     if(reverse)interior.reverse();
     update(classify({...road,geometry:{...road.geometry,interior}}),'reshape',moved.has(road.payload.startId)||moved.has(road.payload.endId));
    });
   }else update(classify(es.get(seed.id)),'reshape');
   if(cuts.length>pins.length){
    sync();
    const id=run.at(-1).id;
    const extra=landingCuts(es.get(id),es,cliffs,m);
    for(const distance of extra.reverse()){
     m.spend();
     const a=project.world.allocation,res=nwPlanAddresses(a,a.namespaces[0].namespace,['junction','road'],m);
     const next=nwBuildRoadEdit(project,{operation:'road-split',targetId:id,distance},res,m,landingToken);
     project=next.project;
     for(const e of next.effects)record(e);
     for(const e of project.world.entities){m.spend();es.set(e.id,e)}
    }
   }
  }
 }
 sync();
 return {...raw,project,effects:[...effects.values()].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0})};
}

export function terrainCopies(w,i,res,m){
 const source=new Map(),dest=new Map();
 for(const e of w.entities){m.spend();if(e.kind==='terrainBand')source.set(e.id,e)}
 for(const {key,id} of res.addresses){m.spend();dest.set(key==='terrain'?i.targetId:key.slice(8),id)}
 const rows=[];
 for(const [old,id] of dest){
  m.spend();
  const e=source.get(old),parentId=old===i.targetId?i.parentId:dest.get(e.payload.parentId);
  if(parentId===undefined)nwLandFail('Missing copied parent','INTERNAL_VERIFICATION_DEFECT');
  rows.push(nwTerrainAddition({...i,parentId},e,id,m));
 }
 return rows;
}

export function terrainStage(base,i,res,m){
 const w=base.world,{target,ids,carried}=nwTerrainScope(w,i,m),entities=[],effects=[],id=nwLandId(res,'terrain');
 for(const e of w.entities){
  m.spend();
  const part=carried?.get(e.id);
  if(part){
   entities.push(nwTerrainPassenger(e,i,part,m));effects.push(nwTerrainPassengerEffect(e,i,part));continue;
  }
  if(id||!ids.has(e.id)){entities.push(e);continue;}
  const next=nwTerrainChange(e,i,m);
  if(e===target&&nwTerrainEqual(e,next,m))nwLandFail('no terrain change');
  if(next)entities.push(next);
  effects.push(nwTerrainEffect(e.id,next?'reshape':'retire'));
 }
 if(i.operation==='terrain-copy'){
  for(const e of terrainCopies(w,i,res,m)){entities.push(e);effects.push(nwTerrainEffect(e.id,'create',i))}
 }else if(id){entities.push(nwTerrainAddition(i,target,id,m));effects.push(nwTerrainEffect(id,'create',i));}
 effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 const project={...base,world:{...w,entities,allocation:id?res.allocation:w.allocation}};
 nwTerrainEditGuard(w,project.world,ids,id,m,carried,i);
 return {project,intent:i,effects};
}

export function fittedTerrain(base,raw,i,m){
 let out=raw;
 try{
  out=fitTerrainRoads(base,raw,i,m);
  return {...out,evidence:nwValidateRelationships(out.project,m)}
 }
 catch(e){
  if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;
  if(out===raw&&i.operation!=='terrain-height')throw e;
  const staged=i.operation==='terrain-height'?raw:out;
  const fixed=reconstructClimbs(staged.project,staged.effects,m,i.operation==='terrain-height');
  if(!fixed)throw e;
  return {...fixed,intent:i};
 }
}

export function nwTerrainProposal(base,i,res,m){
 return fittedTerrain(base,terrainStage(base,i,res,m),i,m);
}
