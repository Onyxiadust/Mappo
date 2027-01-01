// refit · world-transformation.js
import {
  hillsideRuns, landingCuts, landingRoot, reconstructClimbs, refitStations,
} from "./climb-profile.js";
import {
  landingToken,
} from "./automatic-landings.js";
import {
  nwBuildRoadEdit,
} from "./reconstruction.js";
import {
  nwConstructRoadSplitPoint, nwCreateAuthority, nwDiagnosticCodeIs, nwIsEngineRefusal, nwPlanAddresses,
  nwRequireAuthority, nwRoadCentreline, nwRoadSegmentLength, nwValidateRelationships,
} from "mappo:native";
import {
  roadCliffs, terrainRoad,
} from "./cliffs.js";

export function partitionHillside(fit,m){
 const {points,cuts,pins}=fit,parts=[];
 let interior=[],prefix=0;
 for(let i=1;i<points.length;i++){
  m.spend();const a=points[i-1],b=points[i],end=prefix+nwRoadSegmentLength(a,b);
  let consumed=false;
  while(parts.length<pins.length&&cuts[parts.length]<=end){
   m.spend();const d=cuts[parts.length];consumed=d===end;
   const position=consumed?b:nwConstructRoadSplitPoint(a,b,d-prefix,m)?.p;
   if(!position)return null;
   parts.push({interior,position});interior=[];
  }
  if(!consumed&&i<points.length-1)interior.push(b);
  prefix=end;
 }
 if(parts.length!==pins.length)return null;
 parts.push({interior});return parts;
}

export function refitGroup(root,es,cliffs,effects,m){
 const ids=root.intent.targetIds;
 if(ids.length<2)return null;
 const rows=[];
 for(const id of ids){
  m.spend();const e=es.get(id);
  if(e?.kind==='road'&&effects.has(id))rows.push({id,points:nwRoadCentreline(e,es)});
 }
 if(rows.length<2)return null;
 const w=root.project.world,auth=nwCreateAuthority(w,m);
 let changed=false;
 for(const run of hillsideRuns(rows,es,w,ids,m)){
  if(run.length<2)continue;
  const fit=refitStations(run,es,cliffs,m);
  if(!fit||fit.simplify||fit.pins.some(id=>!effects.has(id)))continue;
  const parts=partitionHillside(fit,m);if(!parts)continue;
  for(let j=0;j<fit.pins.length;j++){
   m.spend();const id=fit.pins[j],e=es.get(id);
   nwRequireAuthority(auth,{id,actor:'automated',action:'translate'},{defaultAllowed:true});
   es.set(id,{...e,geometry:{...e.geometry,position:parts[j].position}});
  }
  for(let j=0;j<run.length;j++){
   m.spend();const {id,reverse}=run[j],e=es.get(id),interior=parts[j].interior;
   if(reverse)interior.reverse();
   nwRequireAuthority(auth,{id,actor:'automated',action:'reshape'},{defaultAllowed:true});
   es.set(id,terrainRoad({...e,geometry:{...e.geometry,interior}},es,cliffs,m));
  }
  changed=true;
 }
 return changed?{...root.project,world:{...w,entities:w.entities.map(e=>{m.spend();return es.get(e.id)})}}:null;
}

export function landingEdit(base,kind,i,m,allowFlat=false){
 try{return landingCandidate(base,kind,i,m,allowFlat,false)}
 catch(error){
  if(!['coordinated','move','group'].includes(kind)||
     !(nwDiagnosticCodeIs(error,'MOVE_STATION_CONFLICT')||
       nwIsEngineRefusal(error,'relationships')&&nwDiagnosticCodeIs(error,'RELATIONSHIP_CONFLICT')))throw error;
  const w=base.world,targets=new Set(i.targetIds??[i.targetId]);
  if(!w.entities.some(e=>{m.spend();return targets.has(e.id)&&(e.kind==='road'||e.kind==='junction')})||
     !w.relations.some(r=>{m.spend();return r.kind==='connection'&&r.payload.targetPort?.kind==='roadStation'})||
     !roadCliffs(w,m).length)throw error;
  const result=landingCandidate(base,kind,i,m,allowFlat,true);
  if(!result)throw error;
  return result;
 }
}

export function landingCandidate(base,kind,i,m,allowFlat,repair){
 const root=landingRoot(base,kind,i,m,repair),w=root.project.world,cliffs=roadCliffs(w,m);
 if(!cliffs.length)return null;
 const es=new Map(),effects=new Map();
 for(const e of w.entities){m.spend();es.set(e.id,e)}
 for(const e of root.effects){m.spend();effects.set(e.id,e)}
 let refit=null;
 if(kind==='group'&&!allowFlat&&i.operation==='group-translate'||kind==='rotation'){
  try{refit=refitGroup(root,es,cliffs,effects,m)}
  catch(e){if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e}
 }
 let project=refit??root.project,count=0;
 for(const effect of root.effects){
  m.spend();const road=es.get(effect.id);
  if(road?.kind!=='road'||!['ordinary','ramp'].includes(road.payload.class))continue;
  const cuts=landingCuts(road,es,cliffs,m);
  if(i.operation==='road-merge'&&cuts.length)return null;
  // Work backwards so every distance stays referenced to the same start.
  for(let j=cuts.length-1;j>=0;j--){
   m.spend();const q={operation:'road-split',targetId:road.id,distance:cuts[j]};
   const a=project.world.allocation,res=nwPlanAddresses(a,a.namespaces[0].namespace,['junction','road'],m);
   const split=nwBuildRoadEdit(project,q,res,m,landingToken);
   project=split.project;count++;
   for(const row of split.effects){
    m.spend();if(!effects.has(row.id))effects.set(row.id,row);
   }
  }
 }
 if(!count&&!allowFlat&&!refit){
  const fixed=reconstructClimbs(project,[...effects.values()],m);
  return fixed?{...fixed,intent:root.intent}:null;
 }
 let evidence;
 try{evidence=nwValidateRelationships(project,m)}
 catch(e){
  if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;
  const fixed=reconstructClimbs(project,[...effects.values()],m);
  if(!fixed)throw e;
  return {...fixed,intent:root.intent};
 }
 return {intent:root.intent,project,effects:[...effects.values()],evidence,refit:!!refit};
}
