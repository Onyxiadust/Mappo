// road edit · world-road-edit.js
import {
  landingPayload, landingToken,
} from "../roads/automatic-landings.js";
import {
  newLinkClass, nwRoadDrawPlan,
} from "../roads/climb-draft.js";
import {
  nwCompleteCarrierEdit, nwCreateStructureMeter, nwRoadCreationReviewed, nwRoadDrawCrossing, nwRoadDrawValidate,
  nwRoadEditCreating, nwRoadEditEq, nwRoadEditFail, nwRoadEditKind, nwRoadForgeRoot, nwRoadReshapeLifecycleArgs,
  nwRoadReshapePlan, nwValidateRelationships, nwVerifyAccessRecoveryCollection, nwVerifyComposedCrossroads,
  nwVerifyCrossroads, nwVerifyJunctionWeld, nwVerifyRoadMerge, nwVerifyRoadReshape, nwVerifyRoadWidth,
} from "mappo:native";
import {
  nwCrossroadsPlan, nwNormalizeRoadEdit, nwRoadMergePlan, nwRoadSplitPlan,
} from "../roads/split-merge.js";
import {
  nwReserveRoadEdit,
} from "../roads/reconstruction.js";
import {
  nwRoadWidthPlan, wholeWidth,
} from "../roads/width.js";

export function nwVerifyRoadEditDelta(base,after,i,res,reported,m=nwCreateStructureMeter(),landingStage=null){
 if(i.operation==='road-width'&&i.wholeRoad===true){
  const replay=wholeWidth(base,i,res,m);
  if(!nwRoadEditEq(replay.project,after,m)||!nwRoadEditEq(replay.effects,reported,m))nwRoadEditFail('whole road width differs','INTERNAL_VERIFICATION_DEFECT');
  nwValidateRelationships(after,m);return replay.effects;
 }
 if(res?.strategy==='road-creation-access'){
  const {root,repair}=nwRoadCreationReviewed(base,i,res,m);
  if(!nwRoadEditEq(repair.project,after,m)||!nwRoadEditEq(repair.effects,reported,m))nwRoadEditFail('creation recovery exact delta differs','INTERNAL_VERIFICATION_DEFECT');
  if(i.operation==='road-draw')nwRoadDrawValidate({...root,project:after},m,base);else nwValidateRelationships(after,m);
  return repair.effects;
 }
 if(i.operation==='road-draw'){
  const plan=nwRoadDrawPlan(base,i,m);
  if(!nwRoadEditEq(plan.reservation,res,m))nwRoadEditFail('drawing reservation differs','INTERNAL_VERIFICATION_DEFECT');
  const ids=nwRoadDrawCrossing(plan,m);
  if(ids){
   const effects=nwVerifyComposedCrossroads(plan.project,plan.project,after,plan.effects,reported,m,ids);
   nwRoadDrawValidate({...plan,project:after},m,base);return effects;
  }
  if(!nwRoadEditEq(plan.project,after,m)||!nwRoadEditEq(plan.effects,reported,m))nwRoadEditFail('drawing exact delta differs','INTERNAL_VERIFICATION_DEFECT');
  nwRoadDrawValidate({...plan,project:after},m);return plan.effects;
 }
 if(res?.strategy==='road-reshape-crossroads'){
  const {plan,staged}=nwRoadForgeRoot(base,i,res,m);
  return nwVerifyComposedCrossroads(base,staged,after,plan.effects,reported,m);
 }
 if(res?.strategy==='access-lifecycle-collection'){
  const intent=nwNormalizeRoadEdit(i);
  if(intent.operation!=='road-reshape'||intent.allowAccessLoss!==true)nwRoadEditFail('road reshape lifecycle not authorized','CONSENT_REQUIRED');
  const [stage,build,verify]=nwRoadReshapeLifecycleArgs(intent);
  return nwVerifyAccessRecoveryCollection(base,after,stage,build,verify,res,reported,m,true);
 }
 const a=base.world,b=after.world,plan=i.operation==='road-create-crossroads'?nwCrossroadsPlan(base,i,m):i.operation==='road-merge'?nwRoadMergePlan(base,i,m):i.operation==='road-reshape'?nwRoadReshapePlan(base,i,m):i.operation==='road-width'?nwRoadWidthPlan(base,i,m):null,expected=plan?plan.reservation:nwReserveRoadEdit(base,i,m),eq=(x,y)=>nwRoadEditEq(x,y,m);
 if(!eq(expected,res))nwRoadEditFail('allocation reservation differs','INTERNAL_VERIFICATION_DEFECT');
 // A weld consumes no addresses. Its dedicated verifier compares the
 // entire preserved world metadata (including allocation) to the actual
 // accepted base, not to a reconstructed allocation's property order.
 // The exact empty reservation is still independently rederived above.
 if(i.operation==='junction-weld')return nwVerifyJunctionWeld(base,after,{sourceId:i.sourceId,targetId:i.targetId},reported,m);
 if(!eq(b.allocation,expected.allocation))nwRoadEditFail('allocation differs','INTERNAL_VERIFICATION_DEFECT');
 if(i.operation==='road-width')return nwVerifyRoadWidth(base,after,plan,reported,m);
 if(i.operation==='road-reshape')return nwVerifyRoadReshape(base,after,plan,reported,m);
 if(i.operation==='road-merge')return nwVerifyRoadMerge(base,after,plan,reported,m);
 if(plan)return nwVerifyCrossroads(base,after,i,res,plan,reported,m);
 if(i.operation==='road-split'){
  const plan=nwRoadSplitPlan(base,i,m),[j,r]=expected.addresses,old=plan.road;
  const originals=new Map();if(plan.waters)for(const e of a.entities){m.spend();if(e.kind==='bridgeSpan')originals.set(e.id,e);}const restored=plan.waters?{...after,world:{...after.world,entities:after.world.entities.map(e=>{m.spend();return originals.get(e.id)??e;})}}:after,completion=plan.waters?nwCompleteCarrierEdit(base,restored,m,{kind:'split',roadId:old.id,cut:plan.cut,tailId:r.id}):{project:after,effects:[]},bridges=new Map();if(plan.waters)for(const e of completion.project.world.entities){m.spend();if(e.kind==='bridgeSpan')bridges.set(e.id,e);}
  if(!eq({...base,world:null},{...after,world:null})||!eq({...a,allocation:null,entities:null,relations:null},{...b,allocation:null,entities:null,relations:null}))nwRoadEditFail('unrelated metadata changed','INTERNAL_VERIFICATION_DEFECT');
  const remaining=new Map();
  for(const e of b.entities){m.spend();if(remaining.has(e.id))nwRoadEditFail('duplicate entity','INTERNAL_VERIFICATION_DEFECT');remaining.set(e.id,e);}
  const take=(id,record)=>{m.spend();if(!eq(remaining.get(id),record))nwRoadEditFail('split entity delta differs: '+id,'INTERNAL_VERIFICATION_DEFECT');remaining.delete(id);};
  for(const e of a.entities)take(e.id,e.id===i.targetId?{...e,geometry:{...e.geometry,interior:plan.firstInterior},payload:{...plan.head,endId:j.id}}:bridges.get(e.id)??e);
  take(j.id,{id:j.id,kind:'junction',origin:'authored',geometry:{kind:'point',position:plan.p},payload:landingStage===landingToken?landingPayload():{}});
  // Independently require exactly the reviewed partition and preserved fields.
  take(r.id,{...old,id:r.id,origin:'authored',geometry:{...old.geometry,interior:plan.secondInterior},payload:{...plan.tail,startId:j.id}});
  if(remaining.size)nwRoadEditFail('unexpected split entity','INTERNAL_VERIFICATION_DEFECT');
  if(a.relations.length!==b.relations.length)nwRoadEditFail('split relation inventory differs','INTERNAL_VERIFICATION_DEFECT');
  const actual=[{id:old.id,kind:'road',action:'reshape',actor:'manual'},{id:j.id,kind:'junction',action:'create',actor:'manual'},{id:r.id,kind:'road',action:'create',actor:'manual'}],relationEffects=[];
  for(let k=0;k<a.relations.length;k++){
   m.spend();const x=a.relations[k],y=b.relations[k];
   if(x.kind==='connection'&&x.targetId===old.id&&x.payload.targetPort.distance>plan.cut){
    if(!eq(y,{...x,targetId:r.id,payload:{...x.payload,targetPort:{...x.payload.targetPort,distance:x.payload.targetPort.distance-plan.cut}}}))nwRoadEditFail('split station remapping differs','INTERNAL_VERIFICATION_DEFECT');
    relationEffects.push({id:x.id,kind:'connection',action:'rebind',actor:'manual'});
   }else if(!eq(x,y))nwRoadEditFail('unrelated relation changed','INTERNAL_VERIFICATION_DEFECT');
  }
  actual.push(...relationEffects.sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0),...completion.effects);
  if(!eq(actual,reported))nwRoadEditFail('split effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
  nwValidateRelationships(after,m);return actual;
 }
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,allocation:null,entities:null},{...b,allocation:null,entities:null}))nwRoadEditFail('unrelated metadata or relationships changed','INTERNAL_VERIFICATION_DEFECT');
 const create=nwRoadEditCreating(i),newId=create?expected.addresses[0].id:null,old=new Map(),seen=new Set();
 for(const e of a.entities){m.spend();old.set(e.id,e);}
 for(const e of b.entities){
  m.spend();if(seen.has(e.id))nwRoadEditFail('duplicate entity','INTERNAL_VERIFICATION_DEFECT');seen.add(e.id);
  if(old.has(e.id)){if(!create&&e.id===i.targetId||!eq(e,old.get(e.id)))nwRoadEditFail('unrelated or retired record changed','INTERNAL_VERIFICATION_DEFECT');}
  else{
   const record=nwRoadEditKind(i)==='junction'?{id:newId,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x:i.x,y:i.y,z:0}},payload:{}}:{id:newId,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:i.startId,endId:i.endId,width:i.width,class:newLinkClass(a,i,m),rights:'public'}};
   if(e.id!==newId||!eq(e,record))nwRoadEditFail('unexpected new '+nwRoadEditKind(i),'INTERNAL_VERIFICATION_DEFECT');
  }
 }
 for(const e of a.entities){m.spend();if(!seen.has(e.id)&&(create||e.id!==i.targetId))nwRoadEditFail('unrelated record retired','INTERNAL_VERIFICATION_DEFECT');}
 if(create?!seen.has(newId):seen.has(i.targetId))nwRoadEditFail('required lifecycle effect missing','INTERNAL_VERIFICATION_DEFECT');
 const actual=[{id:create?newId:i.targetId,kind:nwRoadEditKind(i),action:create?'create':'retire',actor:'manual'}];
 if(!eq(actual,reported))nwRoadEditFail('effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after,m);return actual;
}
