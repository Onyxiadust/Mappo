// rotation · world-rotation-edit.js
import {
  landingToken,
} from "../roads/automatic-landings.js";
import {
  nwAccessGroupReassign, nwAccessGroupReviewed, nwAccessGroupSameProvider, nwCreateAuthority, nwGeometryWorldPolygons,
  nwPlanRotationClearance, nwPosePoint, nwRequireAuthority, nwRequireSupportedBridgeTransform, nwRotatePoint,
  nwRotatedRootGeometry, nwRotationAuthority, nwRotationEditContext, nwRotationEditEqual, nwRotationEditFail,
  nwRotationEffect, nwRotationGeometry, nwTransformRouteAdmission, nwValidateExclusiveAccessRoute,
  nwValidateRelationships,
} from "mappo:native";
import {
  roadCliffs, terrainRoad,
} from "../roads/cliffs.js";

export function rotatedSurfaces(records,context,w,m){
 if(!context.endpoints.size)return records;
 const cliffs=roadCliffs(w,m);
 if(!cliffs.length)return records;
 const index=new Map(records.map(e=>{m.spend();return [e.id,e]}));
 return records.map(e=>{
  m.spend();
  return e.kind==='road'&&(context.endpoints.has(e.payload.startId)||context.endpoints.has(e.payload.endId))?
   terrainRoad(e,index,cliffs,m):e;
 });
}

export function nwRotationStage(base,context,m,strategy,reviewed=null,preferBetter=false){
 if(!['direct','same-provider','alternate-provider'].includes(strategy))nwRotationEditFail('unknown reviewed strategy');
 const entities=rotatedSurfaces(base.world.entities.map(old=>{
  m.spend();const geometry=nwRotationGeometry(old,context,m);return geometry===old.geometry?old:{...old,geometry};
 }),context,base.world,m);
 const after=new Map(entities.map(e=>{m.spend();return [e.id,e];})),replacements=new Map();
 const reassignments=[],rows=new Map();
 if(reviewed!==null){
  if(strategy!=='alternate-provider'||!Array.isArray(reviewed))nwRotationEditFail('invalid reviewed reassignment list');
  for(const row of reviewed){m.spend();if(!row||rows.has(row.connectionId))nwRotationEditFail('duplicate reviewed connection');rows.set(row.connectionId,row);}
 }
 if(strategy!=='direct'){
  const authority=nwCreateAuthority(base.world,m);
  for(const old of base.world.entities){
   m.spend();if(old.kind!=='accessPath')continue;
   const bs=context.bindings.get(old.id)||[],cs=context.connections.get(old.id)||[];
   const movingBuilding=bs.some(r=>{m.spend();return context.selected.has(r.sourceId);});
   const movingRoad=cs.some(r=>{m.spend();const road=after.get(r.targetId);return context.endpoints.has(road.payload.startId)||context.endpoints.has(road.payload.endId);});
   if(!movingBuilding&&!movingRoad)continue;
   if(bs.length!==1||cs.length!==1)nwRotationEditFail('exclusive complete access route required','CANDIDATE_UNSUPPORTED',old.id);
   // Fully co-rotated anchors already retain their original route/station.
   if(movingBuilding&&context.rigidRoads.has(cs[0].targetId))continue;
   let source=old;
   const consumer=after.get(bs[0].sourceId),bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
   for(const polygon of nwGeometryWorldPolygons(consumer,m))for(const p of polygon.outer){m.spend();bounds.minX=Math.min(bounds.minX,p.x);bounds.minY=Math.min(bounds.minY,p.y);bounds.maxX=Math.max(bounds.maxX,p.x);bounds.maxY=Math.max(bounds.maxY,p.y);}
   if(movingBuilding){
    const building=after.get(bs[0].sourceId),port=building.payload.ports.find(p=>{m.spend();return p.key===bs[0].payload.entrance.key;});
    if(!port)nwRotationEditFail('missing entrance port');
    const points=old.geometry.points.map(p=>nwRotatePoint(p,context.rotation,m)),end=bs[0].payload.providerPort.end==='start'?0:points.length-1;
    points[end]={...points[end],...nwPosePoint(port.point,building.geometry.transform)};
    source={...old,geometry:{...old.geometry,points}};
   }
   for(const id of [bs[0].id,cs[0].targetId]){m.spend();nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
   const connection=cs[0],road=after.get(connection.targetId),row=rows.get(connection.id);
   const allowBent=movingBuilding&&!movingRoad||strategy==='same-provider'&&road.geometry.interior.length>0;
   const {validateRoutes,stagedFace,farFace}=nwTransformRouteAdmission(context.intent,old,consumer,movingBuilding&&!movingRoad&&context.selected.size===1);
   // A manual rotation of one building may repair that building's own
   // exclusive authored connector, just like manual footprint recovery.
   // Group/network transforms retain their existing automatic origin policy.
   const manualConsumerId=old.origin==='authored'&&movingBuilding&&!movingRoad&&context.selected.size===1&&context.selected.has(consumer.id)?consumer.id:null;
   if(manualConsumerId)for(const r of base.world.relations){
    m.spend();if((r.sourceId===old.id||r.targetId===old.id)&&r.id!==bs[0].id&&r.id!==connection.id)
     nwRotationEditFail('authored connector has other dependencies','CANDIDATE_UNSUPPORTED',old.id);
   }
   const directional={bounds,stagedFace,farFace,manualConsumerId};
   const repair=strategy==='same-provider'?nwAccessGroupSameProvider(source,bs[0],connection,road,after,0,0,m,directional,allowBent,validateRoutes):reviewed===null?nwAccessGroupReassign(source,bs[0],connection,road,after,0,0,authority,m,directional,allowBent,preferBetter,validateRoutes):nwAccessGroupReviewed(source,bs[0],connection,road,after,0,0,row,m,directional,allowBent,true,validateRoutes);
   if(row)rows.delete(connection.id);
   const roadId=repair.roadId||connection.targetId;
   if(roadId!==connection.targetId||validateRoutes&&repair.station.side!==connection.payload.targetPort.side){
    const override={...connection,targetId:roadId,payload:{...connection.payload,targetPort:repair.station}};
    nwRequireAuthority(authority,{id:roadId,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
    nwRequireAuthority(authority,{id:connection.id,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:override});
    reassignments.push({connectionId:connection.id,roadId,side:repair.station.side,distance:repair.station.distance});
   }
   after.set(old.id,{...old,geometry:{...old.geometry,points:repair.points}});
   replacements.set(connection.id,{...connection,targetId:roadId,payload:{...connection.payload,targetPort:repair.station}});
  }
 }
 if(rows.size)nwRotationEditFail('unused reviewed reassignment');
 if(strategy==='alternate-provider'&&!reassignments.length)nwRotationEditFail('no alternate provider required','CANDIDATE_UNAVAILABLE');
 return {reassignments,entities:entities.map(e=>{m.spend();return after.get(e.id);}),relations:base.world.relations.map(r=>{m.spend();return replacements.get(r.id)||r;})};
}

export function nwRotationRecoveryStage(base,request,m){
 const c=nwRotationEditContext(base,request,m);
 return {...base,world:{...base.world,entities:rotatedSurfaces(base.world.entities.map(e=>{
  m.spend();
  if(c.endpoints.has(e.id))return {...e,geometry:{...e.geometry,position:nwRotatePoint(e.geometry.position,c.rotation,m)}};
  if(c.selected.has(e.id))return {...e,geometry:nwRotatedRootGeometry(e,c.rotation,m)};
  return e;
 }),c,base.world,m)}};
}

export function nwBuildRotation(base,request,m,strategy='direct',reviewed=null,preferBetter=false,landingStage=null){
 const context=nwRotationEditContext(base,request,m),staged=nwRotationStage(base,context,m,strategy,reviewed,preferBetter),effects=[],bridges=[];
 for(let i=0;i<base.world.entities.length;i++){
  m.spend();if(base.world.entities[i].kind==='bridgeSpan')bridges.push(base.world.entities[i]);const effect=nwRotationEffect(base.world.entities[i],staged.entities[i],context,m);if(effect)effects.push(effect);
 }
 for(let i=0;i<base.world.relations.length;i++){
  m.spend();const old=base.world.relations[i];if(!nwRotationEditEqual(old,staged.relations[i],m))effects.push({id:old.id,kind:old.kind,action:'rebind'});
 }
 effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 nwRequireSupportedBridgeTransform(bridges,effects,m);nwRotationAuthority(base,effects,context.selected,m);
 const project={...base,world:{...base.world,entities:staged.entities,relations:staged.relations}};
 if(nwRotationEditEqual(project,base,m))nwRotationEditFail('no representable rotation','GEOMETRIC_CONFLICT');
 if(strategy==='direct'&&context.selected.size===1&&context.endpoints.size===0&&context.entities.get(context.intent.targetIds[0])?.kind==='building'){
     const es=new Map();for(const e of staged.entities){m.spend();es.set(e.id,e);}
     for(const path of staged.entities){m.spend();if(path.kind!=='accessPath')continue;const bs=context.bindings.get(path.id)||[],cs=context.connections.get(path.id)||[];
      if(bs.length===1&&cs.length===1&&context.selected.has(bs[0].sourceId))nwValidateExclusiveAccessRoute(path,bs[0],cs[0],es,m);
     }
    }
    const evidence=landingStage===landingToken?null:nwValidateRelationships(project,m);
 return {project,intent:context.intent,effects,evidence,reassignments:staged.reassignments};
}

export function nwRotationClearancePlan(base,request,m){
 const context=nwRotationEditContext(base,request,m),protectedIds=new Set([...context.selected,...context.endpoints]);
 for(const r of base.world.relations){
  m.spend();if(r.kind==='access-binding'&&context.selected.has(r.sourceId)){
   protectedIds.add(r.id);protectedIds.add(r.targetId);
   for(const c of context.connections.get(r.targetId)||[]){m.spend();protectedIds.add(c.id);}
  }
 }
 const destination=rotatedSurfaces(base.world.entities.map(e=>{m.spend();return {...e,geometry:nwRotationGeometry(e,context,m)};}),context,base.world,m);
 return nwPlanRotationClearance(base,destination,protectedIds,m);
}
