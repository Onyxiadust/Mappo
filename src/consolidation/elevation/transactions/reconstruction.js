// reconstruction · preview-host.js / nwCreatePreviewHost / applyMove
import {nwTerrainModel} from "../terrain/preparation.js";
import {
  applyProof, editorQualifiedProfile, m, p, project, researchAccessRadius, review,
} from "mappo:context";
import {
  landingEdit,
} from "../roads/refit.js";
import {
  nwBuildAccess, nwBuildAccessService, nwBuildClearance, nwBuildCoordinated, nwBuildLand, nwBuildPolicy,
  nwBuildReviewedFormation, nwBuildReviewedFrontage, nwBuildReviewedGroup, nwBuildReviewedReplication,
  nwBuildReviewedRotation, nwBuildReviewedScale, nwBuildReviewedVertexEdit, nwLedgerMeasure, nwRequireIndependentVerification,
} from "mappo:native";
import {
  nwBuildFunctionalConstruction,
} from "../editing/construction.js";
import {
  nwBuildRoadEdit,
} from "../roads/reconstruction.js";
import {
  nwBuildTranslation,
} from "../editing/translation.js";
import {
  simplifyLandingRun,
} from "../roads/automatic-landings.js";

export const construct=()=>nwLedgerMeasure(m,'apply-reconstruction',()=>applyProof(()=>nwRequireIndependentVerification(()=>p.reservation?.cleanupKind?simplifyLandingRun(p.base.document,p.reservation.cleanupKind,review.intent,m):p.reservation?.landingKind?landingEdit(project,p.reservation.landingKind,review.intent,m):p.service?nwBuildAccessService(project,review.intent,p.reservation,m):p.vertex?nwBuildReviewedVertexEdit(project,review.intent,p.reservation,m):p.frontage?nwBuildReviewedFrontage(project,review.intent,p.reservation,m):p.scale?nwBuildReviewedScale(project,review.intent,p.reservation,m):p.rotation?nwBuildReviewedRotation(project,review.intent,p.reservation,m,p.allowGroupClearance):p.group?nwBuildReviewedGroup(project,review.intent,p.reservation,m,p.allowGroupClearance):p.formation?nwBuildReviewedFormation(project,review.intent,p.reservation,m):p.replication?nwBuildReviewedReplication(project,review.intent,p.reservation,m,researchAccessRadius,editorQualifiedProfile?'grid':null):p.road?nwBuildRoadEdit(project,review.intent,p.reservation,m):p.construction?nwBuildFunctionalConstruction(project,review.intent,p.reservation,m):p.land?nwBuildLand(project,review.intent,p.reservation,nwTerrainModel.landMeter(m,editorQualifiedProfile,review.intent,project)):p.clearance?nwBuildClearance(project,review.intent,p.reservation,m):p.access?nwBuildAccess(project,review.intent,p.reservation,m):p.policy?nwBuildPolicy(project,review.intent,m):p.coordinated?nwBuildCoordinated(project,review.intent,p.reservation,m):nwBuildTranslation(project,review.intent,m))));
