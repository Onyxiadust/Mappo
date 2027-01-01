// automatic landings · world-transformation.js
import {
  landingEdit,
} from "./refit.js";
import {
  nwBoundedStraightInterior, nwResolveRotationPivot, nwRoadEditEq, nwRoadEditFail, nwValidateRelationships,
} from "mappo:native";
import {
  nwBuildRoadMerge, nwRoadMergePlan,
} from "./split-merge.js";

export function landingPayload(){return {automaticLanding:true}}

export function automaticJunction(e){return e?.kind==='junction'&&e.payload.automaticLanding===true}

export function simplifyLandingRun(document,kind,i,m){
 const base=document.project,w=base.world;
 const ids=i.targetIds??[i.targetId],selected=new Set(ids),es=new Map(),links=new Map(),locked=new Set();
 let marked=false;
 for(const e of w.entities){
  m.spend();es.set(e.id,e);if(automaticJunction(e))marked=true;
  if(e.kind!=='road')continue;
  for(const id of [e.payload.startId,e.payload.endId]){
   if(!links.has(id))links.set(id,[]);
   links.get(id).push(e);
  }
 }
 if(!marked||!ids.some(id=>{m.spend();return ['road','junction'].includes(es.get(id)?.kind)}))return null;
 for(const r of w.relations){m.spend();locked.add(r.sourceId);locked.add(r.targetId)}
 for(const r of [...w.policies.locks,...w.policies.rules]){m.spend();locked.add(r.targetId)}
 for(const state of [document.canvas,document.artwork,document.matching]){
  for(const row of state?.objects??[]){m.spend();locked.add(row.targetId)}
 }
 const usable=e=>e?.kind==='road'&&!locked.has(e.id)&&(!e.geometry.interior.length||kind==='group'&&selected.has(e.id))&&['ordinary','ramp'].includes(e.payload.class);
 const seen=new Set(),joins=[];
 for(const id of ids){
  m.spend();const sel=es.get(id);
  // A directly manipulated landing is an intentional control point.
  if(automaticJunction(sel))continue;
  const seeds=sel?.kind==='road'?[sel]:(links.get(id)??[]).filter(r=>!selected.has(r.id));
  for(const seed of seeds){
   m.spend();if(!usable(seed)||seen.has(seed.id))continue;
   seen.add(seed.id);
   for(const key of ['startId','endId']){
    let current=seed,j=current.payload[key];
    while(automaticJunction(es.get(j))&&!selected.has(j)&&!locked.has(j)){
     m.spend();const pair=links.get(j);
     if(pair?.length!==2)break;
     const neighbor=pair.find(e=>e.id!==current.id);
     if(!usable(neighbor)||seen.has(neighbor.id)||
        neighbor.payload.width!==seed.payload.width||neighbor.payload.rights!==seed.payload.rights)break;
     const other=r=>r.payload.startId===j?r.payload.endId:r.payload.startId;
     const point=id=>es.get(id).geometry.position;
     const near=r=>(r.payload.startId===j?r.geometry.interior[0]:r.geometry.interior.at(-1))??point(other(r));
     if((current.geometry.interior.length||neighbor.geometry.interior.length)&&(!selected.has(current.id)||!selected.has(neighbor.id)))break;
     if(!nwBoundedStraightInterior(near(current),near(neighbor),point(j),m))break;
     joins.push({j,keep:seed.id});seen.add(neighbor.id);
     j=other(neighbor);current=neighbor;
    }
   }
  }
 }
 if(!joins.length)return null;
 let joined=base;const retire=[];
 for(const {j,keep} of joins){
  m.spend();const merge={operation:'road-merge',targetId:j};
  const plan=nwRoadMergePlan(joined,merge,m,keep);
  const step=nwBuildRoadMerge(joined,merge,plan.reservation,plan,m,landingToken);
  if(step.effects.some(e=>e.kind!=='junction'&&e.kind!=='road'))return null;
  for(const e of step.effects)if(e.action==='retire')retire.push(e);
  joined=step.project;
 }
 const retired=new Set(retire.map(e=>e.id));
 const remaining=ids.filter(id=>!retired.has(id));
 if(!remaining.length)return null;
 let request=i,route=kind;
 if(kind==='rotation')request={...i,targetIds:remaining,pivot:i.pivot??nwResolveRotationPivot(base,i,m)};
 if(kind==='group'){
  if(remaining.length===1){route='move';request={targetId:remaining[0],dx:i.dx,dy:i.dy};}
  else request={...i,targetIds:remaining};
 }
 const result=landingEdit(joined,route,request,m,true);
 if(!result||result.effects.filter(e=>e.kind==='junction'&&e.action==='create').length>=joins.length)return null;
 return {...result,intent:kind==='rotation'||kind==='group'?i:result.intent,effects:[...result.effects,...retire]};
}

export function checkSimplification(document,kind,i,proposal,m){
 const replay=simplifyLandingRun(document,kind,i,m);
 if(!replay||!nwRoadEditEq(replay.project,proposal.project,m)||!nwRoadEditEq(replay.effects,proposal.effects,m))
  nwRoadEditFail('Landing cleanup replay differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(proposal.project,m);
}

export const landingToken=Symbol();
