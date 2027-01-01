// validate review · preview-host.js / nwCreatePreviewHost / prepare
import {
  access, allowGroupClearance, base, broadWriter, clearance, construction, coordinated, directBuilding, directOnly,
  editorQualifiedProfile, formation, frontage, group, indexReview, intent, jurisdiction, kind, land,
  lastSealReview, localityBase, m, pending, placementCanvas, placementRoof, policy, project, replication,
  researchAccessRadius, researchGridSeal, researchHighwayProofGrid, researchJurisdictionProof, researchMovementProofGrid,
  researchReplicationIndex, researchThousand, resolvePlacement, reuseReviewLaw, road, roadLifecycle,
  rotation, scale, scatterConversion, scopedMove, sealMode, service, success, transformScopedReview,
  vertex,
} from "mappo:context";
import {nwCheckJunctionSites} from "../validation/junction-sites.js";
import {
  checkSimplification,
} from "../roads/automatic-landings.js";
import {
  nwArtworkAfterPhysical, nwArtworkChanges, nwCanonicalWorldBytes, nwCanvasChanges, nwCanvasContext,
  nwCanvasPoint, nwCanvasResolved, nwEvaluateScatter, nwHostFreeze, nwHostProofEligible, nwLandFail,
  nwLedgerMeasure, nwMatchingAfterPhysical, nwMatchingImpact, nwOwnedStructureKnown, nwPackPreparedMove,
  nwRequireIndependentVerification, nwResolveMatching, nwReviewConnectivity, nwRoadReviewContact,
  nwTerrainOperation, nwValidateArtwork, nwValidateCanvas, nwValidateMatching, nwVerifyAccessDelta,
  nwVerifyAccessServiceDelta, nwVerifyClearanceDelta, nwVerifyCoordinatedDelta, nwVerifyFormationDelta,
  nwVerifyFrontageDelta, nwVerifyGroupDelta, nwVerifyLandDelta, nwVerifyPolicyDelta, nwVerifyReplicationDelta,
  nwVerifyReviewedRotationDelta, nwVerifyReviewedScaleDelta, nwVerifyTranslationDelta, nwVerifyVertexEditDelta,
  nwWithCanonicalSeal, nwWithResearchCanonicalScribe, nwWithResearchLocalCandidate, nwWithResearchRelationshipGrid,
  nwWithResearchRouteBounds, stableCanvasTargets,
} from "mappo:native";
import {
  nwCanvasAfterPhysical,
} from "../persistence/mountain-style.js";
import {
  nwKeepSettlementHomes,
} from "../validation/terrace-homes.js";
import {
  nwRenderPlan,
} from "../render/plan.js";
import {
  nwVerifyFunctionalConstruction,
} from "../editing/construction.js";
import {
  nwVerifyRoadEditDelta,
} from "../validation/road-edit.js";
import {
  verifyLanding,
} from "../validation/landing.js";

export const completeReview=({chosen,reservation,proposal})=>{
  indexReview?.close(); // Candidate scope always ends before independent proof.
  const proofEligible=transformScopedReview||!!localityBase||researchReplicationIndex&&replication||researchGridSeal&&researchHighwayProofGrid&&road&&intent.operation==='road-split'||nwHostProofEligible({road,coordinated,group,intent,reservation,allowGroupClearance});
  const highwayProof=researchHighwayProofGrid&&road&&intent.operation==='road-split';
  // Only preservation moves qualify, including decorative buildings.
  // Scope each outer proof separately; no coordinator receipt or grid is reused.
  const copyProof=researchGridSeal&&replication&&intent.mode==='copy'&&(researchAccessRadius!==null||editorQualifiedProfile);
  const movementProof=researchMovementProofGrid&&(
   directBuilding&&!reservation&&jurisdiction?.base===base&&!!jurisdiction.district||
   coordinated&&!intent.allowAccessLoss&&!intent.allowClearance&&!intent.allowReconstruction&&['direct','access'].includes(reservation.strategy)&&project.world.entities.some(e=>{m.spend();return e.id===intent.targetId&&e.kind==='building';}));
  const localReview=researchJurisdictionProof&&(movementProof||copyProof)&&jurisdiction?.base===base&&jurisdiction.district?jurisdiction:null;
  const reviewProof=run=>{
   const proof=()=>indexReview?indexReview.proof(m,proofEligible,run):run();
   const checked=()=>transformScopedReview||highwayProof||movementProof||copyProof?nwWithResearchRelationshipGrid(m,proof):proof();
   const routed=()=>transformScopedReview||movementProof||copyProof?nwWithResearchRouteBounds(m,checked):checked();
   return localReview?nwWithResearchLocalCandidate(m,localReview.reviewProof,localReview.reviewStats,routed):routed();
  };
  const verifyReview=()=>nwLedgerMeasure(m,'review-proof',()=>reviewProof(()=>{
   nwCheckJunctionSites(project.world,proposal.project.world,proposal.effects,m);
  const connectivity=nwReviewConnectivity(project,proposal.project,proposal.intent,proposal.accessLossIds??[],proposal.effects,m);
  nwRequireIndependentVerification(()=>{
  if(reservation?.cleanupKind)checkSimplification(base.document,kind,proposal.intent,proposal,m);
  else if(reservation?.landingKind)verifyLanding(project,proposal,reservation,m);
  else if(service)nwVerifyAccessServiceDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(vertex)nwVerifyVertexEditDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(frontage)nwVerifyFrontageDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(scale)nwVerifyReviewedScaleDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(rotation)nwVerifyReviewedRotationDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m,allowGroupClearance);
  else if(group)nwVerifyGroupDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m,allowGroupClearance);
  else if(formation)nwVerifyFormationDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,proposal.formationTrace,m);
  else if(replication)nwVerifyReplicationDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m,researchAccessRadius,editorQualifiedProfile?'grid':null);
  else if(road)nwVerifyRoadEditDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(construction)nwVerifyFunctionalConstruction(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
   else if(land)nwVerifyLandDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(clearance)nwVerifyClearanceDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(access)nwVerifyAccessDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(policy)nwVerifyPolicyDelta(project,proposal.project,proposal.intent,proposal.effects,m);
  else if(coordinated)nwVerifyCoordinatedDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else nwVerifyTranslationDelta(project,proposal.project,proposal.intent,proposal.effects,m);
  });
  return connectivity;
  }));
  nwKeepSettlementHomes(project.world,proposal.project.world,proposal.effects,m);
  const canonicalReview=()=>reviewProof(()=>nwCanonicalWorldBytes(proposal.project,m));
  const reviewScribe=localReview?.scribe??((reuseReviewLaw||broadWriter)&&jurisdiction?.base===base?jurisdiction.scribe:null);
  const encodeReview=()=>nwRequireIndependentVerification(()=>({plan:nwHostFreeze(nwRenderPlan(proposal.project,m)),bytes:reviewScribe?nwWithResearchCanonicalScribe(m,reviewScribe,jurisdiction.scribeReview,canonicalReview,land&&intent.operation==='building-label'?jurisdiction.labelWriter:null):canonicalReview()}));
  const gridSeal=researchGridSeal&&(transformScopedReview||highwayProof||movementProof||copyProof);
   const sealEligible=(!highwayProof||gridSeal)&&!!indexReview&&proofEligible&&proposal.project.world.entities.length>=64&&(gridSeal||sealMode&&(road||group||coordinated&&reservation.strategy==='access')||researchThousand&&replication&&intent.mode==='copy');
  const sealed=sealEligible?nwWithCanonicalSeal(nwHostFreeze(proposal.project,nwOwnedStructureKnown(proposal.project,m)?proposal.project:null),m,verifyReview,encodeReview,{researchGrid:gridSeal}):{proof:verifyReview(),encoded:encodeReview(),used:false};
  if(researchThousand)lastSealReview=sealed.used;
  const connectivity=sealed.proof,{plan,bytes}=sealed.encoded;
  if(base.document.scatter){m.spend(proposal.project.world.entities.length);nwEvaluateScatter(scatterConversion?.after??base.document.scatter,proposal.project,m,base.document.palette??null);}
  // A direct building translation changes geometry only. Its frozen canvas
  // can share the same history entry data as a coordinated movement.
  // Apply independently verifies the delta, target sequence and envelope.
  const buildingMove=kind==='move'&&!!base.document.canvas&&proposal.effects.some(e=>{
   m.spend();return e.id===proposal.intent.targetId&&e.kind==='building'&&e.action==='translate';
  });
  if(land&&nwTerrainOperation(intent)){
   const gone=new Set(proposal.effects.filter(e=>e.action==='retire'&&['road','junction'].includes(e.kind)).map(e=>e.id));
   if(gone.size)for(const layer of [base.document.canvas,base.document.artwork,base.document.matching]){
    for(const row of layer?.objects??[]){m.spend();if(gone.has(row.targetId))nwLandFail('This landing has custom artwork. Keep it in place or remove its artwork first.','GEOMETRIC_CONFLICT')}
   }
  }
  // Only the existing bank moved. No targets, water family or bridge
  // settings can change. Each side checks its own reconstructed effects.
  const riverOnly=proposal.intent.operation==='automatic-crossing'&&proposal.intent.edit?.operation==='container-reshape'&&
   proposal.effects.length===1&&proposal.effects[0].kind==='waterBody'&&proposal.effects[0].action==='reshape'&&
   proposal.effects[0].id===proposal.intent.edit.targetId;
  const canvasNext=(riverOnly||buildingMove||movementProof||land&&['terrain-height','building-label'].includes(intent.operation))&&stableCanvasTargets(base.document,proposal.project,m)?base.document.canvas:(base.document.canvas||placementRoof)?nwValidateCanvas(placementCanvas(nwCanvasAfterPhysical(base.document.canvas,project,proposal.project,proposal.intent,proposal.effects,m,reservation?.reservation?.addresses??reservation?.addresses??[]),proposal.intent,proposal.effects,placementRoof),proposal.project,m,base.document.palette??null,base.document.scatter??null).state:null;
  const artworkChecked=base.document.artwork?nwValidateArtwork(nwArtworkAfterPhysical(base.document.artwork,project,proposal.project,proposal.intent,proposal.effects,m,reservation?.reservation?.addresses??reservation?.addresses??[]),proposal.project,m,base.document.palette??null,base.document.scatter??null,canvasNext):null,artworkNext=artworkChecked&&!artworkChecked.summary.empty?artworkChecked.state:null;
  const matchingChecked=base.document.matching?nwValidateMatching(nwMatchingAfterPhysical(base.document.matching,project,proposal.project,proposal.intent,proposal.effects,m,reservation?.reservation?.addresses??reservation?.addresses??[]),proposal.project,m,artworkNext,base.document.palette??null,base.document.scatter??null,canvasNext):null,matchingNext=matchingChecked&&!matchingChecked.summary.empty?matchingChecked.state:null;
  const matchingImpact=base.document.matching?{...nwMatchingImpact(base.document.matching,matchingNext,proposal.project,artworkNext,m,project,base.document.artwork),omittedForStamp:proposal.intent.operation==='asset-capture'&&(base.document.matching.objects.some(o=>o.targetId===proposal.intent.targetId)||nwResolveMatching(base.document.matching,project,base.document.artwork,m).rows.some(r=>r.targetId===proposal.intent.targetId&&r.source==='automatic-rule'))}:null;
  const artworkImpact=base.document.artwork?{changedScopes:nwArtworkChanges(base.document.artwork,artworkNext,m),omittedForStamp:proposal.intent.operation==='asset-capture'&&base.document.artwork.objects.some(r=>r.targetId===proposal.intent.targetId)}:null;
  const appearanceImpact=(base.document.canvas||placementRoof)?{changedScopes:base.document.canvas===canvasNext?[]:nwCanvasChanges(base.document.canvas,canvasNext),omittedForStamp:proposal.intent.operation==='asset-capture'&&base.document.canvas.objects.some(r=>r.targetId===proposal.intent.targetId)}:null;
  const artworkUpdateImpact=base.document.artworkUpdates?{omittedForStamp:proposal.intent.operation==='asset-capture',sourceTrackingRetained:true}:null;
  const presetImpact=base.document.presetUpdates?{omittedForStamp:proposal.intent.operation==='asset-capture',sourceTrackingRetained:true}:null;
  const roadContact=nwRoadReviewContact(proposal,m);
  // Finish packing the private snapshot pair on Review. Apply still reconstructs and
  // validates both worlds independently and compares every canonical byte.
  const packedMove=movementProof&&!scatterConversion&&jurisdiction?.base===base&&jurisdiction.packingBase
   ?nwLedgerMeasure(m,'history-review',()=>nwPackPreparedMove(jurisdiction.packingBase,bytes,m)):null;
  let placementPreview=null;
  if(resolvePlacement&&proposal.intent.operation==='building-create'){
   const id=proposal.effects.find(e=>e.kind==='building'&&e.action==='create').id;
   const c=nwCanvasContext(canvasNext,proposal.project,base.document.palette);
   placementPreview={id,roof:nwCanvasResolved(c,null,id,c?.regions.length?nwCanvasPoint(c,id):null,'roof')};
  }
  const drawingRoad=proposal.intent.operation==='road-draw'||proposal.intent.operation==='automatic-crossing'&&proposal.intent.edit?.operation==='road-draw';
  const climbs=drawingRoad?proposal.effects.filter(e=>e.kind==='road'&&e.action==='create'&&proposal.project.world.entities.some(r=>{m.spend();return r.id===e.id&&r.payload.class==='ramp'&&r.geometry.interior.length>=2})).length:0;
  const review=nwHostFreeze({intent:proposal.intent,effects:proposal.effects,connectivity,...(climbs?{switchbacks:climbs}:{}),...(proposal.rerouted?{rerouted:proposal.rerouted}:{}),...(construction&&reservation.roadside?{strategy:'roadside-landing'}:{}),...(placementPreview?{placementPreview}:{}),...(roadContact?{roadContact}:{}),...(artworkUpdateImpact?{artworkUpdateImpact}:{}),...(presetImpact?{presetImpact}:{}),...(base.document.matching?{matchingState:matchingNext,matchingImpact,artworkProject:proposal.project}:{}),...(base.document.artwork?{artworkState:artworkNext,artworkImpact,artworkProject:proposal.project}:{}),...(canvasNext?{canvasState:canvasNext,appearanceImpact}:{}),...(base.document.scatter?{scatterProject:proposal.project}:{}),...(scatterConversion?{scatterState:scatterConversion.after,scatter:{operation:'convert',sourceKey:scatterConversion.request.sourceKey,instanceId:scatterConversion.request.instanceId}}:{}),...(proposal.policyTransfers?{policyTransfers:proposal.policyTransfers}:{}),...(proposal.authorityImpact?{authorityImpact:proposal.authorityImpact}:{}),plan,baseRevision:base.revision,work:m.snapshot().spent,...(rotation?{strategy:reservation.strategy,allowClearance:allowGroupClearance}:{}),...(scale?{strategy:reservation.strategy,scaleReassignments:reservation.reassignments||[]}:{}),...(frontage?{frontageStation:reservation}:{}),...(formation||replication?{strategy:reservation.strategy}:{}),...(vertex?{vertexPlan:reservation}:{}),...(roadLifecycle?{strategy:reservation.strategy||'road-reshape-preservation'}:{}),...(coordinated||group?{strategy:reservation.strategy,attempts:chosen.attempts}:{}),...(group?{allowClearance:allowGroupClearance,directOnly,groupReassignments:reservation.reassignments||[]}:{})},plan);
  pending={base,review,placementRoof,buildingMove,bytes:packedMove?null:bytes,packedMove,...(scatterConversion?{scatterConversion}:{}),scopedMove,construction,movementProof,copyProof,gridSeal,localityEligible:!!localityBase,indexEligible:!!indexReview,service,vertex,frontage,scale,rotation,formation,replication,land,clearance,access,policy,coordinated,road,group,allowGroupClearance,reservation:construction||service||vertex||frontage||scale||rotation||formation||replication||access||coordinated||group||roadLifecycle?nwHostFreeze(reservation):reservation};success=true;return review;
  };
