// editor · draft · nwMountPreview
import {
  bridgeHeightPreview,
} from "../../elevation/bridges/approach.js";
import {
  cardDraft, inspectorInfo, review, selectedId,
} from "mappo:context";
import {
  nwBridgeDecks,
} from "mappo:native";

export function compactPlan(view){
  const q=cardDraft?.view===view&&cardDraft.id===selectedId&&!review?cardDraft.request:null;
  if(!q)return null;
  const plan=view.plan,id=selectedId;
  if(q.operation==='terrain-height'&&plan.paths.some(p=>p.kind==='bridgeSpan')){
   if(!('heightPlan' in cardDraft))cardDraft.heightPlan=bridgeHeightPreview(view,q);
   return cardDraft.heightPlan;
  }
  if(q.operation==='bridge-customize'){
   let points;
   if(q.length){
    const span=inspectorInfo.geometry.intervals[0];
    const interval={...span,toDistance:span.fromDistance+Math.sign(span.toDistance-span.fromDistance)*q.length};
    const bridge={...inspectorInfo,geometry:{...inspectorInfo.geometry,intervals:[interval]}};
    const carrier=view.document.project.world.entities.find(e=>e.id===span.carrierId);
    const ids=new Set([carrier.id,carrier.payload.startId,carrier.payload.endId]);
    const entities=new Map(view.document.project.world.entities.filter(e=>ids.has(e.id)).map(e=>[e.id,e]));
    try{points=nwBridgeDecks(bridge,entities)[0].points;}catch{return null;}
   }
   const paths=plan.paths.map(path=>path.id===id?{...path,width:q.deckWidth??path.width,points:points??path.points}:path);
   return {...plan,paths};
  }
  if(q.operation==='road-finish'||q.operation==='mountain-setting'||q.operation==='roof-setting'||q.operation==='character-setting')return null;
  const areas=plan.areas.map(a=>{
   if(a.id!==id)return a;
   if(q.operation==='terrain-slope')return {...a,slopePercent:q.slopePercent};
   if(q.operation==='terrain-height')return {...a,heightMm:a.heightMm-a.riseMm+q.deltaMm,riseMm:q.deltaMm};
   if(q.operation!=='scale')return a;
   const ring=points=>points.map(p=>({...p,x:q.pivot.x+(p.x-q.pivot.x)*q.factor,y:q.pivot.y+(p.y-q.pivot.y)*q.factor}));
   return {...a,polygons:a.polygons.map(p=>({...p,outer:ring(p.outer),holes:p.holes.map(ring)}))};
  });
  return {...plan,areas};
 }
