// path vertices · world-path-vertices.js
import {
  context, effects, eq, moved, nwCompleteCarrierEdit, nwCreateStructureMeter, nwPathDependentChanges,
  nwPathVerticesFail, nwValidateRelationships,
} from "mappo:native";
import {
  landingToken,
} from "../roads/automatic-landings.js";

export function nextRoot(c,points,m){
 if(!c.road)return {...c.root,geometry:{...c.root.geometry,points}};
 return {...c.root,geometry:{...c.root.geometry,interior:points.slice(1,-1)}};
}

export function nwBuildPathPointEdit(base,request,m=nwCreateStructureMeter(),landingStage=null){
 const c=context(base,request,m),points=[],op=c.intent.operation;
 for(let i=0;i<c.points.length;i++){
  m.spend();if(op==='path-point-delete'&&c.indices.has(i))continue;
  points.push(op==='path-point-move'&&c.indices.has(i)?moved(c.points[i],c,m):c.points[i]);
  if(op==='path-point-insert'&&i===c.intent.segmentIndex)points.push(c.point);
 }
 const next=nextRoot(c,points,m),changes=nwPathDependentChanges(c,next,m),w=base.world;
 const project={...base,world:{...w,entities:w.entities.map(e=>{m.spend();return e.id===c.root.id?next:changes.entityChanges.get(e.id)||e;}),relations:w.relations.map(r=>{m.spend();return changes.relationChanges.get(r.id)||r;})}};
 const completion=c.waters?nwCompleteCarrierEdit(base,project,m):{project,effects:[]},evidence=landingStage===landingToken?null:nwValidateRelationships(completion.project,m),all=[...effects(c,changes,m),...completion.effects].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 return {project:completion.project,intent:c.intent,effects:all,evidence};
}

export function nwVerifyPathPointDelta(base,after,request,reported,m=nwCreateStructureMeter()){
 const c=context(base,request,m),a=base.world,b=after.world,op=c.intent.operation;
 const bad=()=>nwPathVerticesFail('path edit delta mismatch','INTERNAL_VERIFICATION_DEFECT',c.root.id);
 // Reconstruct the ordered point sequence from the accepted intent, not
 // the proposal's geometry, using reverse splices rather than streaming.
 m.spend(c.points.length);const points=[...c.points];
 if(op==='path-point-insert')points.splice(c.intent.segmentIndex+1,0,c.point);
 else for(let i=c.points.length-2;i>=1;i--){
  m.spend();if(!c.indices.has(i))continue;
  if(op==='path-point-delete'){m.spend(points.length);points.splice(i,1);}
  else{const p=c.points[i],x=p.x+c.intent.dx||0,y=p.y+c.intent.dy||0;if(x===p.x&&y===p.y)bad();points[i]={x,y,z:p.z};}
 }
 const next=nextRoot(c,points,m),changes=nwPathDependentChanges(c,next,m);
 if(c.waters){const root={...base,world:{...a,entities:a.entities.map(e=>{m.spend();return e.id===c.root.id?next:changes.entityChanges.get(e.id)||e;}),relations:a.relations.map(r=>{m.spend();return changes.relationChanges.get(r.id)||r;})}},completion=nwCompleteCarrierEdit(base,root,m),actual=[...effects(c,changes,m),...completion.effects].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});if(!eq(completion.project,after,m)||!eq(actual,reported,m))bad();nwValidateRelationships(after,m);return actual;}
 if(!eq({...base,world:null},{...after,world:null},m)||!eq({...a,entities:null,relations:null},{...b,entities:null,relations:null},m)||a.entities.length!==b.entities.length||a.relations.length!==b.relations.length)bad();
 for(let i=0;i<a.entities.length;i++){m.spend();const old=a.entities[i];if(!eq(old.id===c.root.id?next:changes.entityChanges.get(old.id)||old,b.entities[i],m))bad();}
 for(let i=0;i<a.relations.length;i++){m.spend();const old=a.relations[i];if(!eq(changes.relationChanges.get(old.id)||old,b.relations[i],m))bad();}
 const expected=effects(c,changes,m);if(!eq(expected,reported,m))bad();
 nwValidateRelationships(after,m);return expected;
}
