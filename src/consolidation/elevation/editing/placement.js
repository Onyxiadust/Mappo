// placement · preview-placement.js
import {
  nwCheckBuildingGesture, nwCreateEditorHost, nwPublicLandPolicyIntent,
} from "mappo:native";

export function nwPlacementWorkerEntry(routine,routineVertex){
 const host=nwCreateEditorHost();
 globalThis.onmessage=({data})=>{
  const reply=payload=>globalThis.postMessage({...payload,generation:data.generation});
  if(data.document){
   try{host.open(new TextEncoder().encode(JSON.stringify(data.document)));reply({ready:true});}
   catch{reply({unavailable:true});}
   return;
  }
  try{
   if(data.request.gesture){
    const {gesture:q,targetId}=data.request;
    const review=['terrain-reshape','terrain-copy'].includes(q.operation)?host.previewLand(q):nwCheckBuildingGesture(host,q,data.request.roof);
    reply({key:data.key,routine:q.operation==='replicate'||q.operation==='terrain-copy'&&review.effects.every(e=>e.kind==='terrainBand'&&e.action==='create')||routine(review,[targetId])||routineVertex(review,[targetId],q)});
    return;
   }
   const review=host.previewLand(nwPublicLandPolicyIntent(data.request),null,true);
   reply({key:data.key,preview:review.placementPreview});
  }
  catch(error){reply({key:data.key,error:error.message||'Cannot place here'});}
 };
}

export function nwPlacementReason(message,code=''){
 if(/occupied terrain supports translation only/i.test(message))return 'Move objects off this terrain before rotating or resizing it.';
 if(/Remove the inner levels/i.test(message))return 'Remove the inner levels before deleting this one.';
 if(/child must be strictly contained|unrelated bands must be disjoint/i.test(message))return 'Keep the whole outline on one level. Leave a gap around the edges.';
 if(/terrain nesting depth/i.test(message))return 'This mountain has reached its limit of stacked levels.';
 if(/parcel touches or crosses a cliff/i.test(message))return 'A cliff would cut through a parcel. Move the edge or keep a gentler slope.';
 if(/building too close to a terrace edge/i.test(message))return 'Move the building or the edge so there’s at least half a meter between them.';
 if(/building touches or crosses a cliff/i.test(message))return 'This building would hang over a cliff. Move it away from the edge.';
 if(/accessPath touches or crosses a cliff/i.test(message))return 'The driveway would cross a cliff. Try a different entrance.';
 const text=String(message??'');
 if(code==='INTERNAL_VERIFICATION_DEFECT')return 'Mappo couldn’t check this change. Copy the error report.';
 if(code==='RESOURCE_EXHAUSTED'||/budget exceeded|work (?:limit|allowance)|too much work/i.test(text))return 'Too much to check at once. Try a smaller change.';
 if(code==='STALE_REVIEW')return 'The map changed. Select the object again.';
 if(/unlock the affected layer/i.test(text))return 'This layer is locked. Unlock it in Layers first.';
 if(code==='AUTHORITY_RESTRICTION'||/permission denied|protected object/i.test(text))return 'This object is protected. Check its permissions.';
 if(/last (?:functional )?building|keep at least one functional building/i.test(text))return 'This settlement needs a building. Add another one first.';
 if(/entrance corridor must meet|entrance.*straight (?:local )?face|entrance segment too short|ambiguous entrance face/i.test(text))return 'The driveway won’t fit along this wall. Try moving or turning the building.';
 if(/leave the projected entrance face|entrance corridor inside|route returns into consumer/i.test(text))return 'The driveway needs to go straight out from the wall. Try turning the building.';
 if(/access route obstructed by building|entrance corridor obstruction/i.test(text))return 'A building is in the way. Leave room for the driveway.';
 if(/access route intersects|access cap exceeds|road station at endpoint or bend/i.test(text))return 'The driveway can’t join the road here. Try a straighter stretch of road.';
 if(/building overlaps water|water overlaps building/i.test(text))return 'Part of the building is in water. Move it onto dry land.';
 if(/building overlap or touch|buildings? (?:overlap|touch)|overlaps? (?:another |a )?building/i.test(text))return 'The buildings are too close. Leave a gap between them.';
 if(/road intersects building|building intersects road|road crosses building/i.test(text))return 'The building is on the road. Leave a gap beside the road.';
 if(/no eligible road access|no verified access route|access station|road station|entrance|driveway|access path|access route|access loss/i.test(text)||code==='MOVE_STATION_CONFLICT')return 'The driveway can’t reach the road. Try moving the building closer.';
 if(/widened road corridor|road corridor contact|junction contact/i.test(text))return 'The roads are too close. Move them apart or make them narrower.';
 if(/wet junction|wet bridge|dry bridge|unbridged|deck narrower|bridge station|deck conflicts/i.test(text))return 'The bridge doesn’t fit here. Try crossing a narrower part of the water.';
 if(/self.cross|self.intersect|degenerate|zero area|invalid polygon|ring.*intersect/i.test(text))return 'The edges can’t cross or fold together. Move the point back a little.';
 if(/outside (?:the )?(?:map|world)|out of bounds|coordinate limit/i.test(text))return 'That’s outside the map. Try a spot closer to the middle.';
 if(/no verified coordinated movement/i.test(text))return 'This move won’t work here. Try a shorter move.';
 if(code==='CONSENT_REQUIRED')return 'Check the changes before you apply them.';
 if(/archive|schema version|invalid JSON/i.test(text))return 'This map file couldn’t be opened. Try another copy.';
 if(/self.intersection|invalid ring|zero.length edge/i.test(text))return 'Move the point so the edges don’t cross or overlap.';
 if(code==='INVALID_INPUT')return 'That value won’t work. Try a different one.';
 if(code==='UNSUPPORTED_CAPABILITY')return 'You can’t do that with this selection. Try another object.';
 if(code==='RELATIONSHIP_CONFLICT')return 'This would break a connection. Try a smaller change.';
 if(code==='GEOMETRIC_CONFLICT')return 'There isn’t enough room here. Try moving the objects apart.';
 return code?'That change didn’t work. Try a smaller change.':'That won’t fit here. Try a different spot.';
}
