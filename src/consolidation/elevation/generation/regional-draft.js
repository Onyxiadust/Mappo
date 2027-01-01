// regional draft · generation-foundation.js
import {
  checkGeneratedHomes,
} from "../validation/terrace-homes.js";
import {
  nwAdmissionMeter, nwIndexedLandscape, nwPlanCapacity, nwTownAdmission, nwValidateRelationships,
} from "mappo:native";

export function nwCheckRegionalDraft(project,p){
 checkGeneratedHomes(project.world);
 const m=nwAdmissionMeter(nwPlanCapacity(project.world));
 const validate=()=>nwValidateRelationships(project,m);
 return nwIndexedLandscape(p)?nwTownAdmission(m,validate):validate();
}
