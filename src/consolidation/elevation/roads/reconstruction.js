import {roadSplitSources} from "./split-merge.js";
// reconstruction · world-road-edit.js
import {
  landingPayload, landingToken,
} from "./automatic-landings.js";
import {
  newLinkClass, nwRoadDrawPlan,
} from "./climb-draft.js";
import {
  nwBuildAccessRecoveryCollection, nwBuildCrossroads, nwBuildStagedCrossroads, nwCompleteCarrierEdit,
  nwComposeCrossroadsEffects, nwCreateStructureMeter, nwPlanAddresses, nwRoadCreationRecovery, nwRoadCreationReviewed,
  nwRoadDrawCrossing, nwRoadDrawValidate, nwRoadEditCreating, nwRoadEditEq, nwRoadEditFail, nwRoadEditKind,
  nwRoadEditMayTouchCentreline, nwRoadEditScope, nwRoadForgeRoot, nwRoadReshapeLifecycleArgs, nwRoadReshapePlan,
  nwRoadSplitEffects, nwStageCrossroads, nwStageRoadReshapeAccessRecovery, nwSurveyStagedCrossroads,
  nwValidateRelationships,
} from "mappo:native";
import {
  nwBuildJunctionWeld, nwPlanJunctionWeld,
} from "./crossroads.js";
import {
  nwBuildRoadMerge, nwBuildRoadReshape, nwCrossroadsPlan, nwNormalizeRoadEdit, nwRoadMergePlan, nwRoadSplitPlan,
} from "./split-merge.js";
import {
  nwBuildRoadWidth, nwRoadWidthPlan, wholeWidth,
} from "./width.js";

export function nwRoadCreationRoot(base,i,m){
 if(i.operation==='road-draw')return nwRoadDrawPlan(base,i,m);
 if(i.operation==='road-create-crossroads'){
  const plan=nwCrossroadsPlan(base,i,m);return nwStageCrossroads(base,i,plan.reservation,plan,m);
 }
 if(i.operation!=='road-create')nwRoadEditFail('invalid creation recovery root','INTERNAL_VERIFICATION_DEFECT');
 nwRoadEditScope(base,i,m);
 const w=base.world,reservation=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,['road'],m),record=nwRoadEditNew(i,reservation,w,m);
 return {intent:i,reservation,created:[record],project:{...base,world:{...w,entities:[...w.entities,record],allocation:reservation.allocation}},effects:[{id:record.id,kind:'road',action:'create',actor:'manual'}]};
}

export function nwReserveRoadEdit(base,i,m=nwCreateStructureMeter()){
 if(i.operation==='road-width'&&i.wholeRoad===true)return nwPlanAddresses(base.world.allocation,base.world.allocation.namespaces[0].namespace,[],m);
 if(i.operation==='road-draw'||i.operation==='road-create'||i.operation==='road-create-crossroads'){
  const root=nwRoadCreationRoot(base,i,m),repair=nwRoadCreationRecovery(base,root,m);
  return repair?{strategy:'road-creation-access',reservation:root.reservation,rows:repair.rows}:root.reservation;
 }
 if(i.operation==='junction-weld'){
  nwPlanJunctionWeld(base,{sourceId:i.sourceId,targetId:i.targetId},m);
  const a=base.world.allocation;
  return nwPlanAddresses(a,a.namespaces[0].namespace,[],m);
 }
 if(i.operation==='road-width')return nwRoadWidthPlan(base,i,m).reservation;
 if(i.operation==='road-reshape'){
  const plan=nwRoadReshapePlan(base,i,m);
  if(i.allowAccessLoss!==true){
   const staged=nwStageRoadReshapeAccessRecovery(base,i,m);if(!nwRoadEditMayTouchCentreline(staged,[i.targetId],m))return plan.reservation;const survey=nwSurveyStagedCrossroads(base,staged,m,true);
   // Only actual exact contact enters topology construction. Ordinary
   // non-crossing edits retain their existing reservation and builder.
   if(survey.sites.length&&!survey.blockedContactIndices.length&&survey.sites.every(s=>['exact-site','bounded-site'].includes(s.disposition)))return {strategy:'road-reshape-crossroads'};
  }
  return plan.reservation;
 }
 if(i.operation==='road-merge')return nwRoadMergePlan(base,i,m).reservation;
 if(i.operation==='road-split'){
  nwRoadSplitPlan(base,i,m);
  const a=base.world.allocation;
  return nwPlanAddresses(a,a.namespaces[0].namespace,['junction','road'],m);
 }
 nwRoadEditScope(base,i,m);
 const a=base.world.allocation;
 return nwPlanAddresses(a,a.namespaces[0].namespace,nwRoadEditCreating(i)?[nwRoadEditKind(i)]:[],m);
}

export function nwRoadEditNew(i,res,source,m){
 if(i.operation==='junction-create')return {id:res.addresses[0].id,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x:i.x,y:i.y,z:0}},payload:{}};
 return {id:res.addresses[0].id,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:i.startId,endId:i.endId,width:i.width,class:source?newLinkClass(source,i,m):'ordinary',rights:'public'}};
}

export function nwBuildRoadEdit(base,i,res,m=nwCreateStructureMeter(),landingStage=null,manualSplit=false){
 if(i.operation==='road-width'&&i.wholeRoad===true)return wholeWidth(base,i,res,m);
 if(res?.strategy==='road-creation-access'){
  const {root,repair}=nwRoadCreationReviewed(base,i,res,m);
  const evidence=i.operation==='road-draw'?nwRoadDrawValidate({...root,project:repair.project},m,base):nwValidateRelationships(repair.project,m);
  return {project:repair.project,intent:root.intent,effects:repair.effects,evidence};
 }
 if(i.operation==='road-draw'){
  const plan=nwRoadDrawPlan(base,i,m);
  if(!nwRoadEditEq(plan.reservation,res,m))nwRoadEditFail('drawing reservation differs','INTERNAL_VERIFICATION_DEFECT');
  const ids=nwRoadDrawCrossing(plan,m);
  if(ids){
   const out=nwBuildStagedCrossroads(plan.project,plan.project,m,ids);
   const evidence=nwRoadDrawValidate({...plan,project:out.project},m,base);
   return {...out,intent:plan.intent,effects:nwComposeCrossroadsEffects(plan.effects,out.effects,m),evidence};
  }
  return {project:plan.project,intent:plan.intent,effects:plan.effects,evidence:nwRoadDrawValidate(plan,m)};
 }
 if(res?.strategy==='road-reshape-crossroads'){
  const {intent,plan,staged}=nwRoadForgeRoot(base,i,res,m),out=nwBuildStagedCrossroads(base,staged,m);
  return {...out,intent,effects:nwComposeCrossroadsEffects(plan.effects,out.effects,m)};
 }
 if(res?.strategy==='access-lifecycle-collection'){
  const intent=nwNormalizeRoadEdit(i);
  if(intent.operation!=='road-reshape'||intent.allowAccessLoss!==true)nwRoadEditFail('road reshape lifecycle not authorized','CONSENT_REQUIRED');
  const [stage,build]=nwRoadReshapeLifecycleArgs(intent);
  return nwBuildAccessRecoveryCollection(base,stage,build,res,m,true);
 }
 const w=base.world,plan=i.operation==='road-create-crossroads'?nwCrossroadsPlan(base,i,m):i.operation==='road-merge'?nwRoadMergePlan(base,i,m):i.operation==='road-reshape'?nwRoadReshapePlan(base,i,m):i.operation==='road-width'?nwRoadWidthPlan(base,i,m):null,expected=plan?plan.reservation:nwReserveRoadEdit(base,i,m);
 if(!nwRoadEditEq(expected,res,m))nwRoadEditFail('reservation differs','INTERNAL_VERIFICATION_DEFECT');
 if(i.operation==='junction-weld')return {...nwBuildJunctionWeld(base,{sourceId:i.sourceId,targetId:i.targetId},m),intent:i};
 if(i.operation==='road-width')return nwBuildRoadWidth(base,i,res,plan,m);
 if(i.operation==='road-reshape')return nwBuildRoadReshape(base,i,res,plan,m);
 if(i.operation==='road-merge')return nwBuildRoadMerge(base,i,res,plan,m);
 if(plan)return nwBuildCrossroads(base,i,res,plan,m);
 if(i.operation==='road-split'){
  const plan=nwRoadSplitPlan(base,i,m),{road,p,firstInterior,secondInterior,changed}=plan,[j,r]=res.addresses;
  const entities=w.entities.map(e=>{m.spend();return e.id===road.id?{...e,geometry:{...e.geometry,interior:firstInterior},payload:{...plan.head,endId:j.id}}:e;});
  entities.push({id:j.id,kind:'junction',origin:'authored',geometry:{kind:'point',position:p},payload:landingStage===landingToken&&!manualSplit?landingPayload():{}},{...road,id:r.id,origin:'authored',geometry:{...road.geometry,interior:secondInterior},payload:{...plan.tail,startId:j.id}});
  roadSplitSources.set(entities.at(-1),road.id);
  if(roadSplitSources.has(road)){
   const head=entities.find(e=>{m.spend();return e.id===road.id;});
   roadSplitSources.set(head,roadSplitSources.get(road));
  }
  const relations=w.relations.map(x=>{m.spend();return changed.has(x.id)?{...x,targetId:r.id,payload:{...x.payload,targetPort:{...x.payload.targetPort,distance:changed.get(x.id)}}}:x;});
  const project={...base,world:{...w,entities,relations,allocation:res.allocation}};
  const completion=plan.waters?nwCompleteCarrierEdit(base,project,m,{kind:'split',roadId:road.id,cut:plan.cut,tailId:r.id}):{project,effects:[]},evidence=landingStage===landingToken?null:nwValidateRelationships(completion.project,m);
  return {project:completion.project,intent:i,effects:[...nwRoadSplitEffects(plan,j.id,r.id),...completion.effects],evidence};
 }
 const create=nwRoadEditCreating(i),addition=create?nwRoadEditNew(i,res,w,m):null;
 const entities=w.entities.filter(e=>{m.spend();return create||e.id!==i.targetId;});
 if(addition)entities.push(addition);
 const project={...base,world:{...w,entities,allocation:res.allocation}};
 const evidence=nwValidateRelationships(project,m),effects=[{id:create?addition.id:i.targetId,kind:nwRoadEditKind(i),action:create?'create':'retire',actor:'manual'}];
 return {project,intent:i,effects,evidence};
}
