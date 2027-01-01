// build review · preview-host.js / nwCreatePreviewHost / prepare
import {nwTerrainModel} from "../terrain/preparation.js";
import {
  access, allowGroupClearance, base, clearance, construction, coordinated, directOnly, editorQualifiedProfile,
  formation, frontage, group, intent, jurisdiction, kind, land, m, policy, project, replication,
  request, researchAccessRadius, researchConnectedLocality, researchMovementAgenda, researchMovementBounds,
  researchMovementDiscovery, researchMovementGrid, researchMovementPreflight, road, roadLifecycle,
  rotation, scale, scopedMove, service, vertex,
} from "mappo:context";
import {
  landingEdit,
} from "../roads/refit.js";
import {
  nwBuildClearance, nwBuildLand, nwBuildPolicy, nwChooseAccess, nwChooseCoordinated, nwChooseFormation,
  nwChooseFrontage, nwChooseGroupCandidate, nwChooseReplication, nwChooseRoadReshapeLifecycle, nwChooseRotation,
  nwChooseScale, nwChooseVertexEdit, nwLedgerMeasure, nwMoveIntent, nwPlanClearance, nwReserveLand,
  nwVertexOperation, nwVertexTarget, nwWithResearchRouteBounds,
} from "mappo:native";
import {
  nwBuildRoadEdit, nwReserveRoadEdit,
} from "../roads/reconstruction.js";
import {
  nwBuildTranslation,
} from "../editing/translation.js";
import {
  nwChooseAccessService,
} from "../editing/access.js";
import {
  nwChooseFunctionalConstruction,
} from "../editing/construction.js";
import {
  simplifyLandingRun,
} from "../roads/automatic-landings.js";

export const buildCandidate=()=>nwLedgerMeasure(m,'review-candidate',()=>{
  if(coordinated||kind==='move'||group||rotation){
   try{
    const proposal=simplifyLandingRun(base.document,kind,intent??nwMoveIntent(request),m);
    if(proposal){
     const reservation={strategy:'simplify-landings',cleanupKind:kind};
     return {chosen:{plan:reservation,attempts:[]},reservation,proposal};
    }
   }catch(e){
    if(!['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','AUTHORITY_RESTRICTION','UNSUPPORTED_CAPABILITY','CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED'].includes(e?.diagnostic?.code))throw e;
   }
  }
  try{
  const chosen=construction?nwChooseFunctionalConstruction(project,intent,m):roadLifecycle?nwChooseRoadReshapeLifecycle(project,intent,m):service?nwChooseAccessService(project,intent,m):vertex?nwChooseVertexEdit(project,request,m):frontage?nwChooseFrontage(project,intent,m):scale?nwChooseScale(project,intent,m):rotation?nwChooseRotation(project,intent,m,allowGroupClearance):group?nwChooseGroupCandidate(project,intent,m,allowGroupClearance,directOnly):formation?nwChooseFormation(project,intent,m):replication?(researchConnectedLocality||editorQualifiedProfile?nwWithResearchRouteBounds(m,()=>nwChooseReplication(project,intent,m,researchAccessRadius,editorQualifiedProfile?'grid':null)):nwChooseReplication(project,intent,m)):access?nwChooseAccess(project,intent,m,scopedMove?'grid':null):coordinated?nwChooseCoordinated(project,intent,m,researchMovementBounds,researchMovementGrid,researchMovementDiscovery,researchMovementPreflight,jurisdiction?.base===base&&jurisdiction.district?jurisdiction:null,researchMovementAgenda):null;
  const reservation=construction?chosen.plan:service||vertex||frontage||scale||rotation||formation||replication?chosen.plan:roadLifecycle?chosen.plan:road?nwReserveRoadEdit(project,intent,m):land?nwReserveLand(project,intent,m):clearance?nwPlanClearance(project,intent,m):access||coordinated||group?chosen.plan:null;
  const proposal=construction?chosen.proposal:service||vertex||frontage||scale||rotation||formation||replication?chosen.proposal:roadLifecycle?chosen.proposal:road?nwBuildRoadEdit(project,intent,reservation,m):land?nwBuildLand(project,intent,reservation,nwTerrainModel.landMeter(m,editorQualifiedProfile,intent,project)):clearance?nwBuildClearance(project,intent,reservation,m):access||coordinated||group?chosen.proposal:policy?nwBuildPolicy(project,intent,m):nwBuildTranslation(project,request,m);
  return {chosen,reservation,proposal};
  }catch(error){
   if(!['GEOMETRIC_CONFLICT','NO_VERIFIED_CANDIDATE'].includes(error?.diagnostic?.code)||
      !(coordinated||kind==='move'||group||rotation||road&&['junction-weld','road-reshape','road-create','road-create-crossroads','road-merge','road-split','road-width'].includes(intent.operation)||
        vertex&&['path-point-insert','path-point-move','path-point-delete'].includes(nwVertexOperation(request))))throw error;
   if((coordinated||kind==='move'||vertex)&&!project.world.entities.some(e=>{m.spend();return e.id===(vertex?nwVertexTarget(request):(intent??request).targetId)&&['road','junction'].includes(e.kind)}))throw error;
   const proposal=landingEdit(project,kind,intent??request,m);
   if(!proposal)throw error;
   const reservation={strategy:proposal.rerouted?'reroute-climb':proposal.refit?'refit-landings':'automatic-landings',landingKind:kind};
   return {chosen:{plan:reservation,attempts:[]},reservation,proposal};
  }
  });
