// studio · world
import {nwPlantTrees} from "../forest/trees.js";
import {nwTunedWorld,nwTuningBase,nwWorldPreset} from "mappo:native";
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

export function decoratedWorld(bytes,decorationDensity){
 const doc=JSON.parse(new TextDecoder().decode(bytes));
 const firstDensity=doc.canvas?.decorationDensity===undefined&&!!doc.canvas?.decorations?.length;
 doc.canvas={...(doc.canvas??nwEmptyCanvas()),decorationDensity,groundCoverage:countryCoverage,...(vergeDensity!==100?{groundDetail:vergeDensity}:{})};
 // Handoff can involve the same large network the planner just verified.
 // Use its indexed validation with a fresh meter, retaining the save schema.
 const candidate=nwAppearanceDocumentCapabilities(nwPlantTrees(doc,null,firstDensity),nwCreateStructureMeter());
 const meter=nwAdmissionMeter(nwPlanCapacity(doc.project.world));
 return nwTownAdmission(meter,()=>nwEncodeNativeDocument(candidate,meter));
}

// Exported landscape previews and reset must publish the same ordinary
// decorations as Use world. Studio keeps its layout until edits are committed.
export function nwMountainWorld(recipe){
 const p=recipe?.formatVersion===30?nwWorldPreset(recipe):null;
 const result=p?{...nwTunedWorld(nwTuningBase(p),p.adjustments),recipe:p}:nwTunedWorld(recipe,{});
 const doc=JSON.parse(new TextDecoder().decode(result.bytes));
 const planted=nwPlantTrees(doc);
 if(planted===doc)return result;
 const meter=nwAdmissionMeter(nwPlanCapacity(doc.project.world));
 return {...result,bytes:nwTownAdmission(meter,()=>nwEncodeNativeDocument(planted,meter))};
}
