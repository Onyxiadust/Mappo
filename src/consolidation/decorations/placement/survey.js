// placement · survey
import {nwPropertyHint} from "mappo:native";
import {
  createPlacementSpace,
} from "./space.js";
import {
  decorationContext,
} from "./context.js";
import {
  placeFreeDecorations,
} from "./public-space.js";
import {
  placeYards,
} from "./parcels.js";
import {
  reserveSavedRows,
} from "./authored.js";

export function surveyParcelYards(plan,project,existing=[],gardens=null,fences=null,life=null,owners=null,appearance=null,indexRims=false){
 const rate=appearance?.decorationDensity===undefined?null:appearance.decorationDensity/100;
 if(rate===0)return [];
 const plants=[],eligible=project?.world?.entities?new Set(project.world.entities.filter(e=>e.kind==='parcel'&&e.origin==='generated').map(e=>e.id)):null;
 const lots=plan.areas.filter(e=>e.kind==='parcel'&&(!eligible||eligible.has(e.id)));
 if(!rate&&(!lots.length||!plan.areas.some(e=>e.kind==='building')))return plants;
 const space=createPlacementSpace(plan,existing,indexRims);
 const context=rate?decorationContext(project,appearance):null;
 if(rate)reserveSavedRows({...space,owners});
 // Traverse each pass in source order. A successful placement immediately
 // reserves its footprint for all subsequent passes.
 const labels=life?new Map((project?.world?.entities??[]).filter(e=>e.kind==='building'&&(e.payload?.tags||e.payload?.label)).map(e=>[e.id,nwPropertyHint(e.payload)])):null;
 const state={...space,plan,project,existing,gardens,fences,life,owners,appearance,plants,eligible,rate,lots,labels,context};
 placeYards(state);
 if(rate)placeFreeDecorations(state);
 return plants;
}
