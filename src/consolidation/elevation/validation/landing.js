// landing · world-transformation.js
import {
  landingEdit,
} from "../roads/refit.js";
import {
  nwRoadEditEq, nwRoadEditFail, nwValidateRelationships,
} from "mappo:native";

export function verifyLanding(base,proposal,plan,m){
 const expected=landingEdit(base,plan.landingKind,proposal.intent,m);
 if(!expected||!nwRoadEditEq(expected.effects,proposal.effects,m)||!nwRoadEditEq(expected.project,proposal.project,m))
  nwRoadEditFail('Landing replay differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(proposal.project,m);
}
