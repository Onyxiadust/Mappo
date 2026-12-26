// validate apply · preview-host.js / nwCreatePreviewHost / applyMove / complete
import {
  applyProof, editorQualifiedProfile, m, next, p, project, researchAccessRadius, review,
} from "mappo:context";
import {nwCheckJunctionSites} from "../validation/junction-sites.js";
import {
  checkSimplification,
} from "../roads/automatic-landings.js";
import {
  nwAssertMonotoneAllocation, nwLedgerMeasure, nwRequireIndependentVerification, nwVerifyAccessDelta,
  nwVerifyAccessServiceDelta, nwVerifyClearanceDelta, nwVerifyConnectivityReview, nwVerifyCoordinatedDelta,
  nwVerifyFormationDelta, nwVerifyFrontageDelta, nwVerifyGroupDelta, nwVerifyLandDelta, nwVerifyPolicyDelta,
  nwVerifyReplicationDelta, nwVerifyReviewedRotationDelta, nwVerifyReviewedScaleDelta, nwVerifyTranslationDelta,
  nwVerifyVertexEditDelta,
} from "mappo:native";
import {
  nwVerifyFunctionalConstruction,
} from "../editing/construction.js";
import {
  nwVerifyRoadEditDelta,
} from "../validation/road-edit.js";
import {
  verifyLanding,
} from "../validation/landing.js";

export const verifyApply=()=>nwLedgerMeasure(m,'apply-proof',()=>applyProof(()=>nwRequireIndependentVerification(()=>{
   nwCheckJunctionSites(project.world,next.project.world,next.effects,m);
   nwVerifyConnectivityReview(project,next.project,review.intent,next.accessLossIds??[],next.effects,review.connectivity,m);
   if(p.reservation?.cleanupKind)checkSimplification(p.base.document,p.reservation.cleanupKind,review.intent,next,m);
   else if(p.reservation?.landingKind)verifyLanding(project,next,p.reservation,m);
   else if(p.service)nwVerifyAccessServiceDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.vertex)nwVerifyVertexEditDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.frontage)nwVerifyFrontageDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.scale)nwVerifyReviewedScaleDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.rotation)nwVerifyReviewedRotationDelta(project,next.project,review.intent,p.reservation,next.effects,m,p.allowGroupClearance);
   else if(p.group)nwVerifyGroupDelta(project,next.project,review.intent,p.reservation,next.effects,m,p.allowGroupClearance);
   else if(p.formation)nwVerifyFormationDelta(project,next.project,review.intent,p.reservation,next.effects,next.formationTrace,m);
   else if(p.replication)nwVerifyReplicationDelta(project,next.project,review.intent,p.reservation,next.effects,m,researchAccessRadius,editorQualifiedProfile?'grid':null);
   else if(p.road)nwVerifyRoadEditDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.construction)nwVerifyFunctionalConstruction(project,next.project,review.intent,p.reservation,next.effects,m);
    else if(p.land)nwVerifyLandDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.clearance)nwVerifyClearanceDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.access)nwVerifyAccessDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.policy)nwVerifyPolicyDelta(project,next.project,review.intent,next.effects,m);
   else if(p.coordinated)nwVerifyCoordinatedDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else nwVerifyTranslationDelta(project,next.project,review.intent,next.effects,m);
   nwAssertMonotoneAllocation(project.world.allocation,next.project.world.allocation,m);
   })));
