// width · world-road-edit.js
import {
  automaticJunction, landingToken,
} from "./automatic-landings.js";
import {
  nwCompleteCarrierEdit, nwCreateAuthority, nwCreateStructureMeter, nwGeometrySegmentsNear, nwPlanAddresses,
  nwRepairReshapedRoadDependents, nwRequireAuthority, nwRoadCentreline, nwRoadEditEq, nwRoadEditFail,
  nwRoadReshapeEffects, nwRoadTerminalDegrees, nwValidateRelationships, nwValidateRoadCorridorContact,
} from "mappo:native";

export function roadRun(project,id,m=nwCreateStructureMeter()){
 const es=new Map(),links=new Map();
 for(const e of project.world.entities){
  m.spend();es.set(e.id,e);
  if(e.kind!=='road')continue;
  for(const j of [e.payload.startId,e.payload.endId]){
   if(!links.has(j))links.set(j,[]);
   links.get(j).push(e);
  }
 }
 const seed=es.get(id);
 if(seed?.kind!=='road')nwRoadEditFail('select a road');
 const pending=[seed],ids=new Set([id]);
 while(pending.length){
  const r=pending.pop();
  for(const j of [r.payload.startId,r.payload.endId]){
   m.spend();const pair=links.get(j);
   if(!automaticJunction(es.get(j))||pair.length!==2)continue;
   const other=pair.find(e=>e.id!==r.id);
   if(!other||ids.has(other.id)||other.payload.rights!==seed.payload.rights||
     (other.payload.class==='footRamp')!==(seed.payload.class==='footRamp'))continue;
   ids.add(other.id);pending.push(other);
  }
 }
 return [...ids];
}

export function wholeWidth(base,i,res,m,stage=null){
 const members=new Set(roadRun(base,i.targetId,m)),effects=new Map();
 const expected=nwPlanAddresses(base.world.allocation,base.world.allocation.namespaces[0].namespace,[],m);
 if(!nwRoadEditEq(expected,res,m))nwRoadEditFail('width reservation differs','INTERNAL_VERIFICATION_DEFECT');
 let project=base;
 for(const id of members){
  const original=project.world.entities.find(e=>{m.spend();return e.id===id});
  if(original.payload.width===i.width)continue;
  const q={operation:'road-width',targetId:id,width:i.width};
  const plan=nwRoadWidthPlan(project,q,m,members);
  const step=nwBuildRoadWidth(project,q,plan.reservation,plan,m,landingToken);
  project=step.project;
  for(const e of step.effects){
   m.spend();const prior=effects.get(e.id);
   if(prior&&!nwRoadEditEq(prior,e,m))nwRoadEditFail('overlapping width repairs','RELATIONSHIP_CONFLICT');
   effects.set(e.id,e);
  }
 }
 if(!effects.size)nwRoadEditFail('no actual road width change');
 return {project,intent:i,effects:[...effects.values()],evidence:stage===landingToken?null:nwValidateRelationships(project,m)};
}

export function nwRoadWidthPlan(base,i,m,members=null){
 const w=base.world,es=new Map();let waters=false;
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='waterBody'||e.kind==='bridgeSpan')waters=true;}
 const target=es.get(i.targetId);
 if(target?.kind!=='road')nwRoadEditFail('select a road');
 if(i.width===target.payload.width)nwRoadEditFail('no actual road width change');
 const authority=nwCreateAuthority(w,m);
 nwRequireAuthority(authority,{id:target.id,actor:'manual',action:'reshape'},{guard:true});
 for(const id of [target.payload.startId,target.payload.endId])nwRequireAuthority(authority,{id,actor:'manual',action:'connect'},{guard:true});
 for(const r of w.relations){
  m.spend();if(r.sourceId!==target.id&&r.targetId!==target.id)continue;
  if(['admin-owner','member-of'].includes(r.kind)&&r.sourceId===target.id)continue;
  if(r.kind==='connection'&&r.targetId===target.id&&r.payload.targetPort.kind==='roadStation')continue;
  nwRoadEditFail('unsupported road width relationship','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[target.id,r.id]});
 }
 const points=nwRoadCentreline(target,es),ends=[target.payload.startId,target.payload.endId],record={...target,payload:{...target.payload,width:i.width}},degrees=nwRoadTerminalDegrees(es,m);
 for(const source of w.entities){
  m.spend();if(source.kind!=='road'||source.id===target.id)continue;
  const other=members?.has(source.id)?{...source,payload:{...source.payload,width:i.width}}:source;
  if(ends.includes(other.payload.startId)||ends.includes(other.payload.endId)){
   // Both widening and narrowing require a local contact witness.
   nwValidateRoadCorridorContact(record,other,es,m,degrees);continue;
  }
  // The general road validator checks centreline intersections. For widening,
  // additionally reject proximity of complete physical road corridors.
  if(i.width>target.payload.width){
   const op=nwRoadCentreline(other,es),radius=(i.width+other.payload.width)/2;
   for(let j=1;j<points.length;j++)for(let k=1;k<op.length;k++){
    m.spend();if(nwGeometrySegmentsNear(points[j-1],points[j],op[k-1],op[k],radius,m))nwRoadEditFail('widened road corridor conflicts with another road','GEOMETRIC_CONFLICT',{affectedRecordIds:[target.id,other.id]});
   }
  }
 }
 return {target,record,waters,effects:[{id:target.id,kind:'road',action:'reshape',actor:'manual'}],reservation:nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,[],m)};
}

export function nwBuildRoadWidth(base,i,res,plan,m,stage=null){
 const w=base.world,repair=nwRepairReshapedRoadDependents(base,plan.target,plan.record,m,false,true);
 const entities=w.entities.map(e=>{m.spend();return e.id===plan.target.id?plan.record:repair.entityChanges.get(e.id)||e;});
 const relations=w.relations.map(r=>{m.spend();return repair.relationChanges.get(r.id)||r;});
 const project={...base,world:{...w,entities,relations,allocation:res.allocation}};
 const c=plan.waters?nwCompleteCarrierEdit(base,project,m):{project,effects:[]};return {project:c.project,intent:i,effects:[...nwRoadReshapeEffects(plan,repair,m),...c.effects],evidence:stage===landingToken?null:nwValidateRelationships(c.project,m)};
}
