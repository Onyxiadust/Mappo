// studio · world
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
 doc.canvas={...(doc.canvas??nwEmptyCanvas()),decorationDensity,groundCoverage:countryCoverage,...(vergeDensity!==100?{groundDetail:vergeDensity}:{})};
 // Handoff can involve the same large network the planner just verified.
 // Use its indexed validation with a fresh meter, retaining the save schema.
 const candidate=nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter());
 const meter=nwAdmissionMeter(nwPlanCapacity(doc.project.world));
 return nwTownAdmission(meter,()=>nwEncodeNativeDocument(candidate,meter));
}
