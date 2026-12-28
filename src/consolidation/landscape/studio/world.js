// studio · world
import {nwPlantTrees} from "../forest/trees.js";
import {nwOnMap,nwCharacterWorld,nwTunedWorld,nwTuningBase,nwWaterBase,nwWorldPreset} from "mappo:native";
import {
  countryCoverage,
} from "../ground/coverage.js";
import {
  nwAdmissionMeter, nwAppearanceDocumentCapabilities, nwCreateStructureMeter, nwEmptyCanvas, nwEncodeNativeDocument,
  nwPlanCapacity, nwTownAdmission,
} from "mappo:native";
import {
  vergeDensity,
} from "../ground/settings.js";

export function decoratedWorld(bytes,decorationDensity,{groundCoverage=countryCoverage,groundDetail=vergeDensity,bounds}={}){
 // This private preparation is also used by the worker. The main thread
 // still performs the authoritative open with an independent validation.
 const doc=JSON.parse(new TextDecoder().decode(bytes));
 const firstDensity=doc.canvas?.decorationDensity===undefined&&!!doc.canvas?.decorations?.length;
 doc.canvas={...(doc.canvas??nwEmptyCanvas()),decorationDensity,groundCoverage,...(groundDetail!==100?{groundDetail}:{})};
 // Handoff can involve the same large network the planner just verified.
 // Use its indexed validation with a fresh meter, retaining the save schema.
 const candidate=nwAppearanceDocumentCapabilities(nwPlantTrees(doc,null,firstDensity,{studio:true}),nwCreateStructureMeter());
 if(bounds&&candidate.canvas.decorations?.some(d=>!nwOnMap(bounds,d)))
  throw Error('Generated decoration beyond the map. Move the affected boundary inward.');
 const meter=nwAdmissionMeter(nwPlanCapacity(doc.project.world));
 return nwTownAdmission(meter,()=>nwEncodeNativeDocument(candidate,meter));
}

// Exported landscape previews and reset must publish the same ordinary
// decorations as Use world. Studio keeps its layout until edits are committed.
export function nwMountainWorld(recipe,settings={}){
 if(recipe?.formatVersion===32){
  const result=nwCharacterWorld(recipe);
  return {...result,bytes:decoratedWorld(result.bytes,settings.decorationDensity??70,{...settings,bounds:result.recipe})};
 }
 if(recipe?.formatVersion===31){
  const preset=nwWorldPreset(recipe);
  return {...nwMountainWorld(nwWaterBase(preset),settings),recipe:preset};
 }
 const p=recipe?.formatVersion===30?nwWorldPreset(recipe):null;
 const result=p?{...nwTunedWorld(nwTuningBase(p),p.adjustments),recipe:p}:nwTunedWorld(recipe,{});
 return {...result,bytes:decoratedWorld(result.bytes,settings.decorationDensity??70,{...settings,bounds:result.recipe})};
}
