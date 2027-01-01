// construction · world-land.js
import {
  NW_ACCESS_TREASURY, NW_CONSTRUCTION_FACES, nwAccessProviderRows, nwAssetBuild, nwAssetReserve,
  nwAssetVerifyDelta, nwBuildAccessService, nwBuildingPlacementPose, nwConstructRoadSplitPoint, nwConstructionEffects,
  nwConstructionPort, nwCreateAuthority, nwDiagnosticCodeIs, nwGeoPointNearSegment, nwGeoSegment,
  nwIsEngineRefusal, nwLandBounds, nwLandContainerBuild, nwLandContainerReserve, nwLandContainerVerify,
  nwLandFail, nwLandId, nwPosePoint, nwRequireAuthority, nwRoadCentreline, nwRoadSegmentLength, nwValidateRelationships,
  nwVerifyAccessServiceDelta,
} from "mappo:native";
import {
  landingToken,
} from "../roads/automatic-landings.js";
import {
  nwBuildRoadEdit, nwReserveRoadEdit,
} from "../roads/reconstruction.js";
import {
  nwChooseAccessService,
} from "./access.js";
import {
  nwVerifyRoadEditDelta,
} from "../validation/road-edit.js";
import {
  roadCliffs,
} from "../roads/cliffs.js";

export function nwConstructionStage(base,i,face,res,m,checkFootprint=true){
 if(i.operation==='asset-instantiate'){if(face!=='asset')nwLandFail('invalid stamp construction plan','INTERNAL_VERIFICATION_DEFECT');const stage=nwAssetBuild(base,i,res,m,false);return {resolved:i,stage,accessIntent:{operation:'access-reconnect',targetId:nwLandId(res,'asset')}};}
 if(!NW_CONSTRUCTION_FACES.includes(face)||i.frontage!=='auto'&&i.frontage!==face)nwLandFail('invalid reviewed construction frontage','INTERNAL_VERIFICATION_DEFECT');
 const resolved={...i,frontage:face},stage=nwLandContainerBuild(base,resolved,res,m,checkFootprint);
 return {resolved,stage,accessIntent:{operation:'access-reconnect',targetId:nwLandId(res,'building')}};
}

export function roadsideSplit(base,cut,m,search=false){
 const es=new Map();
 for(const e of base.world.entities){m.spend();es.set(e.id,e)}
 const road=es.get(cut.targetId);
 if(road?.kind!=='road'||road.payload.class!=='ramp'||road.payload.rights!=='public'||cut.operation!=='road-split')
  nwLandFail('Expected a public hillside road','INTERNAL_VERIFICATION_DEFECT');
 const auth=nwCreateAuthority(base.world,m);
 for(const action of ['reshape','connect','detach'])nwRequireAuthority(auth,{id:road.id,action,actor:'automated'},{defaultAllowed:true,guard:true});
 for(const id of [road.payload.startId,road.payload.endId])for(const action of ['connect','detach'])
  nwRequireAuthority(auth,{id,action,actor:'automated'},{defaultAllowed:true,guard:true});
 const res=nwReserveRoadEdit(base,cut,m),split=nwBuildRoadEdit(base,cut,res,m,landingToken);
 if(split.effects.length!==3)nwLandFail('This section already has attachments.','CANDIDATE_UNAVAILABLE');
 const ends=[];
 for(const e of split.project.world.entities){
  m.spend();if(e.id===road.id||e.id===res.addresses[1].id)ends.push(e);
 }
 const level=ends.find(r=>r.payload.class==='ordinary');
 if(!level||!ends.some(r=>r.payload.class==='ramp'))nwLandFail('No level section here.','GEOMETRIC_CONFLICT');
 if(!search)nwValidateRelationships(split.project,m);
 return {...split,res,level:level.id};
}

export function roadsideOptions(base,i,m){
 const b=nwLandBounds(i),pose=nwBuildingPlacementPose(b,i.angleDegrees??0);
 const candidates=[],es=new Map();
 for(const e of base.world.entities){m.spend();es.set(e.id,e)}
 const cliffs=roadCliffs(base.world,m);
 if(!cliffs.length)return [];
 const faces=i.frontage==='auto'?NW_CONSTRUCTION_FACES:[i.frontage];
 for(const face of faces){
  const p=nwPosePoint(nwConstructionPort(face,b.maxX-b.minX,b.maxY-b.minY),pose);
  const rows=nwAccessProviderRows(es,p,m);
  for(const {road,proximity} of rows.slice(0,8)){
   if(road.payload.class!=='ramp')continue;
   const path=nwRoadCentreline(road,es);
   let length=0,station=0,nearest=Infinity,projection=null;
   for(let k=1;k<path.length;k++){
    m.spend();const a=path[k-1],z=path[k],dx=z.x-a.x,dy=z.y-a.y,L=Math.hypot(dx,dy);
    if(!L)continue;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(L*L)));
    const distance=Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);
    if(distance<nearest){nearest=distance;station=length+t*L;projection={x:a.x+t*dx,y:a.y+t*dy}}
    length+=L;
   }
   // A level driveway and its road contact must occupy the same terrace.
   // Reject paths through rock before solving an access route.
   if(!projection||cliffs.some(c=>{
    const ring=c.geometry.polygons[0].outer;
    return ring.some((v,j)=>nwGeoSegment(p,projection,v,ring[(j+1)%ring.length],m)==='cross');
   }))continue;
   // Keep both the service point and the transition away from the end cap.
   const pad=road.payload.width/2+1;
   for(const distance of [Math.max(station+pad,2*pad),Math.min(station-pad,length-2*pad)]){
    if(distance<=.001||length-distance<=.001)continue;
    let offset=0,point;
    for(let k=1;k<path.length;k++){
     m.spend();const a=path[k-1],b=path[k],l=nwRoadSegmentLength(a,b);
     if(offset+l>=distance){point=offset+l===distance?b:nwConstructRoadSplitPoint(a,b,distance-offset,m)?.p;break}
     offset+=l;
    }
    if(!point||cliffs.some(c=>{
     const ring=c.geometry.polygons[0].outer;
     return ring.some((v,j)=>nwGeoPointNearSegment(point,v,ring[(j+1)%ring.length],road.payload.width/2,m)||
      nwGeoSegment(point,projection,v,ring[(j+1)%ring.length],m)==='cross');
    }))continue;
    const cut={operation:'road-split',targetId:road.id,distance};
    candidates.push({cut,proximity,face});
   }
  }
 }
 return candidates.sort((a,b)=>{m.spend();return a.proximity-b.proximity});
}

export function nwChooseFunctionalConstruction(base,i,m){
 try{return ordinaryConstruction(base,i,m)}
 catch(original){
  if(i.operation!=='building-create'||!nwDiagnosticCodeIs(original,'CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED')||
   !nwIsEngineRefusal(original,'access-service','access'))throw original;
  const seen=new Set();
  for(const {cut,face} of roadsideOptions(base,i,m)){
   const key=JSON.stringify([cut,face]);if(seen.has(key))continue;
   if(seen.size>=8)break;
   seen.add(key);
   try{
    const split=roadsideSplit(base,cut,m,true);
    const chosen=ordinaryConstruction(split.project,{...i,frontage:face},m,split.level);
    if(chosen.plan.access?.roadId!==split.level)continue;
    return {plan:{roadside:cut,building:chosen.plan},proposal:{...chosen.proposal,intent:i,effects:[...split.effects,...chosen.proposal.effects]}};
   }catch(e){
    if(nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','AUTHORITY_RESTRICTION','CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED','UNSUPPORTED_CAPABILITY'))continue;
    throw e;
   }
  }
  throw original;
 }
}

export function nwBuildFunctionalConstruction(base,i,plan,m){
 if(!plan.roadside)return buildOrdinaryConstruction(base,i,plan,m);
 const split=roadsideSplit(base,plan.roadside,m);
 if(plan.building.access.roadId!==split.level)nwLandFail('Driveway target changed','INTERNAL_VERIFICATION_DEFECT');
 const building=buildOrdinaryConstruction(split.project,i,plan.building,m);
 return {...building,effects:[...split.effects,...building.effects]};
}

export function nwVerifyFunctionalConstruction(base,after,i,plan,reported,m){
 if(!plan.roadside)return verifyOrdinaryConstruction(base,after,i,plan,reported,m);
 const split=roadsideSplit(base,plan.roadside,m,true);
 if(i.operation!=='building-create'||plan.building.access.roadId!==split.level)nwLandFail('Driveway verification failed','INTERNAL_VERIFICATION_DEFECT');
 const n=split.effects.length;
 const roads=nwVerifyRoadEditDelta(base,split.project,plan.roadside,split.res,reported.slice(0,n),m,landingToken);
 const building=verifyOrdinaryConstruction(split.project,after,i,plan.building,reported.slice(n),m);
 return [...roads,...building];
}

export function ordinaryConstruction(base,i,m,requiredRoad=null){
 if(i.operation==='asset-instantiate'){const res=nwAssetReserve(base,i,m),{stage,accessIntent}=nwConstructionStage(base,i,'asset',res,m),chosen=nwChooseAccessService(stage.project,accessIntent,m);return {plan:{land:res,face:'asset',access:chosen.plan},proposal:{...chosen.proposal,intent:i,effects:nwConstructionEffects(stage.effects,chosen.proposal.effects,accessIntent.targetId,m)}};}
 const res=nwLandContainerReserve(base,i,m),es=new Map();
 for(const entity of base.world.entities){m.spend();es.set(entity.id,entity);}
 const b=nwLandBounds(i),w=b.maxX-b.minX,h=b.maxY-b.minY,pose=nwBuildingPlacementPose(b,i.angleDegrees??0);
 const faces=(i.frontage==='auto'?NW_CONSTRUCTION_FACES:[i.frontage]).map((face,index)=>{
  const p=nwConstructionPort(face,w,h),rows=nwAccessProviderRows(es,nwPosePoint(p,pose),m);
  return {face,index,proximity:rows[0]?.proximity??Infinity};
 }).sort((a,b)=>{m.spend();return a.proximity-b.proximity||a.index-b.index;});
 let last=null;
 for(const {face} of faces){
  m.spend();const {stage,accessIntent}=nwConstructionStage(base,i,face,res,m,!requiredRoad&&face===faces[0].face);
  try{
   const chosen=nwChooseAccessService(stage.project,accessIntent,m,null,NW_ACCESS_TREASURY,true,requiredRoad);
   return {plan:{land:res,face,access:chosen.plan},proposal:{...chosen.proposal,intent:i,effects:nwConstructionEffects(stage.effects,chosen.proposal.effects,accessIntent.targetId,m)}};
  }catch(error){
   if(!nwIsEngineRefusal(error,'access-service','access','geometry','relationships'))throw error;
   last=error;
  }
 }
 if(last)throw last;
 nwLandFail('no eligible road access for functional construction','CANDIDATE_UNAVAILABLE');
}

export function buildOrdinaryConstruction(base,i,plan,m){
 const {stage,accessIntent}=nwConstructionStage(base,i,plan.face,plan.land,m),connection=nwBuildAccessService(stage.project,accessIntent,plan.access,m);
 return {...connection,intent:i,effects:nwConstructionEffects(stage.effects,connection.effects,accessIntent.targetId,m)};
}

export function verifyOrdinaryConstruction(base,after,i,plan,reported,m){
 if(!plan||Object.keys(plan).sort().join(',')!=='access,face,land')nwLandFail('invalid construction plan','INTERNAL_VERIFICATION_DEFECT');
 const {resolved,stage,accessIntent}=nwConstructionStage(base,i,plan.face,plan.land,m);
 const creation=i.operation==='asset-instantiate'?nwAssetVerifyDelta(base,stage.project,resolved,plan.land,stage.effects,m):nwLandContainerVerify(base,stage.project,resolved,plan.land,stage.effects,m);
 const id=accessIntent.targetId;
 const serviceEffects=[{id,kind:'building',action:'connect',actor:'manual'},...reported.filter(e=>{m.spend();return e.id!==id;})].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 const connection=nwVerifyAccessServiceDelta(stage.project,after,accessIntent,plan.access,serviceEffects,m);
 const expected=nwConstructionEffects(creation,connection,id,m);
 const a=JSON.stringify(expected),b=JSON.stringify(reported);m.spend(1+Math.ceil((a.length+b.length)/32));
 if(a!==b)nwLandFail('construction effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 return expected;
}
