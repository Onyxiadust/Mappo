// translation · world-transformation.js
import {
  NwDiagnosticError, nwBridgeJunctionFollowers, nwCreateAuthority, nwCreateStructureMeter, nwDiagnosticCodeIs,
  nwMoveAlternate, nwMoveAlternateGeometry, nwMoveBentStation, nwMoveFail, nwMoveIntent, nwMovePoint,
  nwMovePolicy, nwMoveRoadEnds, nwMoveSorted, nwMoveStation, nwMoveValidatedRepair, nwPosePoint,
  nwPreflightMovementTerminal, nwRepairMovedRoadBridges, nwRequireAuthority, nwValidateRelationships,
} from "mappo:native";
import {
  dragCliffs, draggedPayload,
} from "../roads/cliffs.js";
import {
  landingToken,
} from "../roads/automatic-landings.js";

export function nwBuildTranslation(base,request,m=nwCreateStructureMeter(),repairRoadAccess=false,alternate=null,allowNoRepair=false,researchTerminalPreflight=false,landingStage=null){
 const intent=nwMoveIntent(request),{dx,dy}=intent,w=base.world,es=new Map(),changed=new Map(),relations=new Map(),effects=new Map();
 let hasBridges=false;for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='bridgeSpan'||e.kind==='waterBody')hasBridges=true;}
 const reassignments=[],reviewed=new Map();
 if(alternate&&!repairRoadAccess)nwMoveFail('alternate requires road repair','INTERNAL_VERIFICATION_DEFECT');
 if(alternate&&!alternate.discover){
  if(!Array.isArray(alternate.reassignments))nwMoveFail('invalid reviewed alternate list','INTERNAL_VERIFICATION_DEFECT');
  for(const row of alternate.reassignments){m.spend();if(!row||typeof row.connectionId!=='string'||reviewed.has(row.connectionId))nwMoveFail('duplicate reviewed alternate','INTERNAL_VERIFICATION_DEFECT');reviewed.set(row.connectionId,row);}
 }
 const target=es.get(intent.targetId);
 if(repairRoadAccess&&!['road','junction'].includes(target?.kind))nwMoveFail('road repair requires a road or junction','INTERNAL_VERIFICATION_DEFECT');
 if(!target||!['parcel','building','junction','road','region','settlement'].includes(target.kind))nwMoveFail('select a parcel, building, junction or road','INVALID_INPUT');
 function effect(id,kind,action){effects.set(id,{id,kind,action});}
 function replace(e,g,action){m.spend();changed.set(e.id,{...e,geometry:g});effect(e.id,e.kind,action);}
 function translatePoint(e){replace(e,{...e.geometry,position:nwMovePoint(e.geometry.position,dx,dy,target.id)},'translate');}
 const g=target.geometry;
 if(['parcel','region','settlement'].includes(target.kind)){
  const ring=ps=>ps.map(p=>{m.spend();return nwMovePoint(p,dx,dy,target.id);});
  replace(target,{...g,polygons:g.polygons.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}))},'translate');
 }else if(target.kind==='building'){
  replace(target,{...g,transform:nwMovePoint(g.transform,dx,dy,target.id)},'translate');
  for(const r of w.relations){
   m.spend();if(r.kind!=='access-binding'||r.sourceId!==target.id)continue;
   const path=es.get(r.targetId);
   if(path.kind!=='accessPath')nwMoveFail('unsupported building provider','CANDIDATE_UNSUPPORTED');
   const points=[...path.geometry.points],i=r.payload.providerPort.end==='start'?0:points.length-1;
   const port=target.payload.ports.find(p=>{m.spend();return p.key===r.payload.entrance.key;});
   if(!port)nwMoveFail('missing entrance port','INTERNAL_VERIFICATION_DEFECT');
   points[i]={...points[i],...nwPosePoint(port.point,changed.get(target.id).geometry.transform)};
   replace(path,{...path.geometry,points},'reshape');
  }
 }else{
  if(target.kind==='junction')translatePoint(target);
  else{
   if(g.interior.length){
    const authority=nwCreateAuthority(w,m);
    nwRequireAuthority(authority,{id:target.id,actor:'manual',action:'reshape'},{defaultAllowed:true});
    replace(target,{...g,interior:g.interior.map(p=>{m.spend();return nwMovePoint(p,dx,dy,target.id);})},'translate');
   }else effect(target.id,'road','translate');
   for(const id of [target.payload.startId,target.payload.endId])translatePoint(es.get(id));
  }
  const movedJunctions=new Set(changed.keys());
  const stubFollowers=nwBridgeJunctionFollowers(w,movedJunctions,new Set([target.id]),m,es),followerRoads=new Set(stubFollowers.map(f=>f.roadId)),followerAuthority=stubFollowers.length?nwCreateAuthority(w,m):null;
  for(const f of stubFollowers){for(const id of [f.roadId,f.junctionId]){m.spend();nwRequireAuthority(followerAuthority,{id,actor:'automated',action:'translate'},{defaultAllowed:true,guard:true});}translatePoint(es.get(f.junctionId));movedJunctions.add(f.junctionId);}
  const after=new Map(es);for(const [id,e] of changed)after.set(id,e);
  const cliffs=dragCliffs(target,w,m);
  const affectedRoads=new Set();
  for(const road of w.entities){
   m.spend();if(road.kind!=='road'||(!movedJunctions.has(road.payload.startId)&&!movedJunctions.has(road.payload.endId)))continue;
   const payload=draggedPayload(road,target,after,cliffs,m);
   if(payload!==road.payload)changed.set(road.id,{...after.get(road.id),payload});
   affectedRoads.add(road.id);if(road.id!==target.id)effect(road.id,'road',followerRoads.has(road.id)?'translate':'reshape');
  }
  for(const r of w.relations){
   m.spend();if(r.kind!=='connection'||!affectedRoads.has(r.targetId))continue;
   const road=es.get(r.targetId),path=es.get(r.sourceId);
   const p=path.geometry.points[r.payload.sourcePort.end==='start'?0:path.geometry.points.length-1];
   const [a,b]=nwMoveRoadEnds(road,after),old=r.payload.targetPort;
   let distance,roadId=road.id,side=old.side;
   try{distance=road.geometry.interior.length||a.x!==b.x&&a.y!==b.y?nwMoveBentStation(after.get(road.id),after,p,old,m):nwMoveStation(a,b,p,road.payload.width,old.side);}
   catch(e){
    if(!repairRoadAccess||!nwDiagnosticCodeIs(e,'MOVE_STATION_CONFLICT')){
     if(nwDiagnosticCodeIs(e,'MOVE_STATION_CONFLICT')){
      const ids=[road.id,path.id,r.id];for(const edge of w.relations){m.spend();if(edge.kind==='access-binding'&&edge.targetId===path.id)ids.push(edge.id,edge.sourceId);}
      throw new NwDiagnosticError(e.diagnostic.code,e.message,{affectedRecordIds:ids},'move');
     }
     throw e;
    }
    let repair;
    try{repair=nwMoveValidatedRepair(w,es,after,road,path,r,m);}
    catch(error){
     if(!alternate||!nwMoveAlternateGeometry(error))throw error;
     const row=reviewed.get(r.id);
     if(!alternate.discover&&!row)nwMoveFail('missing reviewed alternate','INTERNAL_VERIFICATION_DEFECT');
     repair=nwMoveAlternate(w,es,after,path,r,m,row);
     roadId=repair.roadId;side=repair.side;
     reassignments.push({connectionId:r.id,roadId,side});
    }
    distance=repair.distance;
    if(JSON.stringify(repair.points)!==JSON.stringify(path.geometry.points))replace(path,{...path.geometry,points:repair.points},'reshape');
   }
   if(distance!==old.distance||roadId!==road.id||side!==old.side){relations.set(r.id,{...r,targetId:roadId,payload:{...r.payload,targetPort:{...old,distance,side}}});effect(r.id,r.kind,'rebind');}
  }
 }
 if(alternate){
  if(!reassignments.length)nwMoveFail('no alternate provider required');
  if(!alternate.discover&&JSON.stringify(reassignments)!==JSON.stringify(alternate.reassignments))nwMoveFail('reviewed alternate inventory differs','INTERNAL_VERIFICATION_DEFECT');
 }else if(repairRoadAccess&&!allowNoRepair&&![...effects.values()].some(e=>e.kind==='accessPath'))nwMoveFail('no access route requires repair');
 const list=nwMoveSorted(effects.values());
 nwMovePolicy(w,list,intent.targetId,m);
 if(repairRoadAccess)for(const e of list){m.spend();e.actor=e.id===intent.targetId?'manual':'automated';}
 if(researchTerminalPreflight&&!repairRoadAccess&&target.kind==='building')nwPreflightMovementTerminal(w,target,changed,es,m);
 // Exact bounded copy-on-write replacement: identity, ownership, policies
 // and all untouched entities are preserved. No create/retire/reconstruction.
 const entities=w.entities.map(e=>{m.spend();return changed.get(e.id)||e;});
 const edges=w.relations.map(e=>{m.spend();return relations.get(e.id)||e;});
 let project={...base,world:{...w,entities,relations:edges}},actual=list;
 if(hasBridges&&['road','junction','building'].includes(target.kind)){
  const completion=nwRepairMovedRoadBridges(base,project,m,intent);project=completion.project;
  if(completion.effects.length){
   // Retired bridges were guarded against the original accepted world by
   // completion; surviving/created companions still use destination scope.
   nwMovePolicy(project.world,completion.effects.filter(e=>{m.spend();return e.action!=='retire';}),intent.targetId,m);actual=nwMoveSorted([...list,...completion.effects.map(e=>repairRoadAccess?{...e,actor:'automated'}:e)]);
  }
 }
 const evidence=landingStage===landingToken?null:nwValidateRelationships(project,m);
 return {project,intent,effects:actual,evidence,...(alternate?{reassignments}:{})};
}
