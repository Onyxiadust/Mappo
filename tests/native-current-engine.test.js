import {NATIVE_BROWSER} from '../scripts/development/native-browser-runtime.mjs';
import selector from '../scripts/development/current-preview.cjs';
import {buildRoyalCanvas09C1Baseline,buildRoyalCanvas09C1ReferenceBaseline} from '../scripts/development/royal-hands-on.mjs';
import {buildRoyalCanvas09B1Baseline,buildRoyalCanvas09B1ReferenceBaseline} from '../scripts/development/royal-hands-on.mjs';
import {buildRoyalCanvas04Baseline,buildRoyalCanvas04ReferenceBaseline,buildRoyalCanvas03Baseline,buildRoyalCanvas03ReferenceBaseline,buildRoyalCanvas02Baseline,buildRoyalCanvas02ReferenceBaseline} from '../scripts/development/royal-hands-on.mjs';
import {buildRoyalPaletteBaseline,buildRoyalPaletteReferenceBaseline} from '../scripts/development/royal-hands-on.mjs';
import {buildBoundaryArtworkBaseline,buildPackDefaultsBaseline,buildCreatorsHandbookBaseline,buildStyledKingdomsBaseline,buildPaintedWatersBaseline,buildDressedHighwaysBaseline,buildLivingBrushBaseline,buildPaintedGroundBaseline,buildDistrictTapestryBaseline,buildArtistsDeskBaseline,buildPaletteFoundationBaseline,buildPortableIllustratedBaseline,buildIllustratedCollectionBaseline,buildArtistHandBaseline,buildHandsOnBaseline,buildPlayabilityBaseline,buildRoyalLawBaseline,buildWatersBaseline,buildBridgesBaseline,buildAutomaticBridgesBaseline,buildBridgeApproachBaseline,buildBridgeStationBaseline,buildBridgeMoveRepairBaseline,buildWaterMovementBaseline,buildDryBridgeBaseline,buildUsefulDiagnosticsBaseline,buildGroupBridgeBaseline,buildSharedBridgeJoinBaseline,buildStubFollowersBaseline,buildMovedCrossingBaseline,buildBridgeWidgetsBaseline,buildBridgeMiddleBaseline,buildWatersLifecycleBaseline,buildWetJunctionBaseline,buildWatersTwoKBaseline,buildWaterUsabilityBaseline,buildDryCarrierBaseline,buildShortCarrierBaseline,buildMultiBridgeBaseline,buildDryRouteTailBaseline,buildBridgeMatrixBaseline,buildRoyalAssetsBaseline,buildStampWorkflowBaseline,buildIndependentCreationBaseline,buildAcrossKingdomsBaseline,buildCollectionManagementBaseline,buildFunctionalStampsBaseline,buildEntranceStampsBaseline,buildStampPreviewControlsBaseline,buildStampFrontageBaseline,buildFunctionalAssetsExchangeBaseline,buildPaintedFootprintBaseline} from '../scripts/development/royal-hands-on.mjs';
import {realityFixture} from '../scripts/development/royal-reality-browser.mjs';
import {buildRealityBaseline} from '../scripts/development/royal-reality-check.mjs';
import {responsivenessFixture} from './native-responsiveness-support.mjs';
import {fluentReceiptFixture,reviewFluencyHost} from './native-fluency-support.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPlayable,currentEngineInventory,writeNativePreview,verifyNativePreview,ROLLBACK_SHA256} from '../scripts/development/native-playable.mjs';
import {currentBrowserLanes,verifyCurrentWorkers,verifyCurrentWorkerLanes} from '../scripts/development/native-current-evidence.mjs';
const source='a'.repeat(40);
import {createHash} from 'node:crypto';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('Default F is the exact qualified candidate, with frozen rollback and substitution rejection',async()=>{
 const sha=x=>createHash('sha256').update(x).digest('hex'),dir=await mkdtemp(join(tmpdir(),'current-f-build-')),source='a'.repeat(40);
 try{assert.equal(sha(await buildArtistHandBaseline()),'562731afa2571b981bd856f2719efbb9399e902b673e7edf7870b2fcafc59952');const html=await buildHandsOnBaseline();const candidateSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-hands-on-seal.json',import.meta.url)));assert.equal(sha(await buildPlayabilityBaseline()),candidateSeal.candidate.sha256);const playabilitySeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-playability-seal.json',import.meta.url)));assert.equal(sha(await buildRoyalLawBaseline()),playabilitySeal.candidate.sha256);const lawSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-law-ii-seal.json',import.meta.url)));assert.equal(sha(await buildWatersBaseline()),lawSeal.candidate.sha256);const watersSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-waters-rw02-seal.json',import.meta.url)));assert.equal(sha(await buildBridgesBaseline()),watersSeal.candidate.sha256);const bridgesSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-waters-rw03-seal.json',import.meta.url)));assert.equal(sha(await buildAutomaticBridgesBaseline()),bridgesSeal.candidate.sha256);const automaticSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-automatic-bridges-seal.json',import.meta.url)));assert.equal(sha(await buildBridgeApproachBaseline()),automaticSeal.candidate.sha256);const approachSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-bridge-approach-fix-seal.json',import.meta.url)));assert.equal(sha(await buildBridgeStationBaseline()),approachSeal.candidate.sha256);const stationSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-bridge-station-fix-seal.json',import.meta.url)));assert.equal(sha(await buildBridgeMoveRepairBaseline()),stationSeal.candidate.sha256);const moveRepairSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-bridge-move-repair-seal.json',import.meta.url)));assert.equal(sha(await buildWaterMovementBaseline()),moveRepairSeal.candidate.sha256);const waterMoveSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-water-movement-seal.json',import.meta.url)));assert.equal(sha(await buildDryBridgeBaseline()),waterMoveSeal.candidate.sha256);const dryBridgeSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-dry-bridge-seal.json',import.meta.url)));assert.equal(sha(await buildUsefulDiagnosticsBaseline()),dryBridgeSeal.candidate.sha256);const usefulSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-useful-diagnostics-seal.json',import.meta.url)));assert.equal(sha(await buildGroupBridgeBaseline()),usefulSeal.candidate.sha256);const groupBridgeSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-group-bridge-seal.json',import.meta.url)));assert.equal(sha(await buildSharedBridgeJoinBaseline()),groupBridgeSeal.candidate.sha256);const sharedJoinSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-shared-bridge-join-seal.json',import.meta.url)));assert.equal(sha(await buildStubFollowersBaseline()),sharedJoinSeal.candidate.sha256);const stubSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stub-followers-seal.json',import.meta.url)));assert.equal(sha(await buildMovedCrossingBaseline()),stubSeal.candidate.sha256);const movedCrossingSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-moved-crossing-seal.json',import.meta.url)));assert.equal(sha(await buildBridgeWidgetsBaseline()),movedCrossingSeal.candidate.sha256);const widgetsSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-bridge-widgets-seal.json',import.meta.url)));assert.equal(sha(await buildBridgeMiddleBaseline()),widgetsSeal.candidate.sha256);const middleSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-bridge-middle-seal.json',import.meta.url)));assert.equal(sha(await buildWatersLifecycleBaseline()),middleSeal.candidate.sha256);const lifecycleSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-waters-rw04-seal.json',import.meta.url)));assert.equal(sha(await buildWetJunctionBaseline()),lifecycleSeal.candidate.sha256);const wetJunctionSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-wet-junctions-seal.json',import.meta.url)));assert.equal(sha(await buildWatersTwoKBaseline()),wetJunctionSeal.candidate.sha256);const watersTwoKSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-waters-rw05-seal.json',import.meta.url)));assert.equal(sha(await buildWaterUsabilityBaseline()),watersTwoKSeal.candidate.sha256);const waterUsabilitySeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-water-usability-seal.json',import.meta.url)));assert.equal(sha(await buildDryCarrierBaseline()),waterUsabilitySeal.candidate.sha256);const dryCarrierSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-dry-carrier-seal.json',import.meta.url)));assert.equal(sha(await buildShortCarrierBaseline()),dryCarrierSeal.candidate.sha256);const shortCarrierSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-short-carrier-seal.json',import.meta.url)));assert.equal(sha(await buildMultiBridgeBaseline()),shortCarrierSeal.candidate.sha256);const multiBridgeSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-multi-bridge-seal.json',import.meta.url)));assert.equal(sha(await buildDryRouteTailBaseline()),multiBridgeSeal.candidate.sha256);const dryRouteTailSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-dry-route-tail-seal.json',import.meta.url)));assert.equal(sha(await buildBridgeMatrixBaseline()),dryRouteTailSeal.candidate.sha256);const bridgeMatrixSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-bridge-lifecycle-seal.json',import.meta.url)));assert.equal(sha(await buildRoyalAssetsBaseline()),bridgeMatrixSeal.candidate.sha256);const assetsSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-assets-ra01-seal.json',import.meta.url)));assert.equal(sha(await buildStampWorkflowBaseline()),assetsSeal.candidate.sha256);const stampWorkflowSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stamp-workflow-seal.json',import.meta.url)));assert.equal(sha(await buildIndependentCreationBaseline()),stampWorkflowSeal.candidate.sha256);const independentCreationSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-assets-ra02-seal.json',import.meta.url)));assert.equal(sha(await buildAcrossKingdomsBaseline()),independentCreationSeal.candidate.sha256);const acrossKingdomsSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-assets-ra03-seal.json',import.meta.url)));if(acrossKingdomsSeal.currentUiCandidate)assert.equal(acrossKingdomsSeal.currentUiCandidate.baselineSha256,acrossKingdomsSeal.candidate.sha256);assert.equal(sha(await buildCollectionManagementBaseline()),(acrossKingdomsSeal.currentUiCandidate??acrossKingdomsSeal.candidate).sha256);const collectionSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-collection-management-seal.json',import.meta.url)));assert.equal(sha(await buildFunctionalStampsBaseline()),collectionSeal.candidate.sha256);const functionalStampsSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-functional-stamps-rfs01-seal.json',import.meta.url)));assert.equal(sha(await buildEntranceStampsBaseline()),functionalStampsSeal.candidate.sha256);const entranceStampsSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-functional-stamps-rfs02-seal.json',import.meta.url)));if(entranceStampsSeal.currentUiCandidate)assert.equal(entranceStampsSeal.currentUiCandidate.baselineSha256,entranceStampsSeal.candidate.sha256);assert.equal(sha(await buildStampPreviewControlsBaseline()),(entranceStampsSeal.currentUiCandidate??entranceStampsSeal.candidate).sha256);const stampControlsSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stamp-preview-controls-seal.json',import.meta.url)));assert.equal(sha(await buildStampFrontageBaseline()),stampControlsSeal.candidate.sha256);const stampFrontageSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stamp-frontage-seal.json',import.meta.url)));assert.equal(sha(await buildFunctionalAssetsExchangeBaseline()),stampFrontageSeal.candidate.sha256);const functionalExchangeSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-functional-stamps-rfs03-seal.json',import.meta.url)));assert.equal(sha(await buildPaintedFootprintBaseline()),functionalExchangeSeal.candidate.sha256);const imagerySeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-imagery-ri01-seal.json',import.meta.url)));if(imagerySeal.currentUiCandidate)assert.equal(imagerySeal.currentUiCandidate.baselineSha256,imagerySeal.candidate.sha256);assert.equal(sha(await buildArtistHandBaseline()),(imagerySeal.currentUiCandidate??imagerySeal.candidate).sha256);const artworkSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-imagery-ri02-seal.json',import.meta.url)));assert.equal(artworkSeal.baselineSha256,(imagerySeal.currentUiCandidate??imagerySeal.candidate).sha256);assert.equal(sha(await buildIllustratedCollectionBaseline()),artworkSeal.candidate.sha256);const illustratedSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-imagery-ri03-seal.json',import.meta.url)));assert.equal(illustratedSeal.baselineSha256,artworkSeal.candidate.sha256);assert.equal(sha(await buildPortableIllustratedBaseline()),illustratedSeal.candidate.sha256);const portableSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-imagery-ri04-seal.json',import.meta.url)));assert.equal(portableSeal.baselineSha256,illustratedSeal.candidate.sha256);assert.equal(sha(await buildPaletteFoundationBaseline()),portableSeal.candidate.sha256);const paletteSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-rp01-seal.json',import.meta.url)));assert.equal(paletteSeal.baselineSha256,portableSeal.candidate.sha256);assert.equal(sha(await buildArtistsDeskBaseline()),paletteSeal.candidate.sha256);const deskSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-rp02-seal.json',import.meta.url)));assert.equal(deskSeal.baselineSha256,paletteSeal.candidate.sha256);assert.equal(sha(await buildDistrictTapestryBaseline()),deskSeal.candidate.sha256);const tapestrySeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-rp03-seal.json',import.meta.url)));assert.equal(tapestrySeal.baselineSha256,deskSeal.candidate.sha256);assert.equal(sha(await buildPaintedGroundBaseline()),tapestrySeal.candidate.sha256);const groundSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-rp04-seal.json',import.meta.url)));assert.equal(groundSeal.baselineSha256,tapestrySeal.candidate.sha256);assert.equal(sha(await buildLivingBrushBaseline()),groundSeal.candidate.sha256);const brushSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-rp05-seal.json',import.meta.url)));assert.equal(brushSeal.baselineSha256,groundSeal.candidate.sha256);assert.equal(sha(await buildDressedHighwaysBaseline()),brushSeal.candidate.sha256);const highwaysSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-rp06-seal.json',import.meta.url)));assert.equal(highwaysSeal.baselineSha256,brushSeal.candidate.sha256);assert.equal(sha(await buildPaintedWatersBaseline()),highwaysSeal.candidate.sha256);const waterSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-rp07-seal.json',import.meta.url)));assert.equal(waterSeal.baselineSha256,highwaysSeal.candidate.sha256);assert.equal(sha(await buildStyledKingdomsBaseline()),waterSeal.candidate.sha256);const exchangeSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-rp08-seal.json',import.meta.url)));assert.equal(exchangeSeal.baselineSha256,waterSeal.candidate.sha256);assert.equal(sha(await buildCreatorsHandbookBaseline()),exchangeSeal.candidate.sha256);const creatorSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-rp09-seal.json',import.meta.url)));assert.equal(creatorSeal.baselineSha256,exchangeSeal.candidate.sha256);assert.equal(sha(await buildPackDefaultsBaseline()),creatorSeal.candidate.sha256);const packDefaultsSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-pack-defaults-seal.json',import.meta.url)));assert.equal(packDefaultsSeal.baselineSha256,creatorSeal.candidate.sha256);assert.equal(sha(await buildBoundaryArtworkBaseline()),packDefaultsSeal.candidate.sha256);const boundarySeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-boundary-artwork-seal.json',import.meta.url)));assert.equal(boundarySeal.baselineSha256,packDefaultsSeal.candidate.sha256);const {rp10ReferenceBuild}=await import('../scripts/development/royal-palette-rp10-render-parity.mjs'),rp10=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-palette-rp10-candidate.json',import.meta.url)));assert.equal(sha(await buildRoyalPaletteReferenceBaseline()),boundarySeal.candidate.sha256);assert.equal(rp10.baselineSha256,boundarySeal.candidate.sha256);assert.equal(sha(await buildRoyalPaletteBaseline()),rp10.candidate.sha256);const canvas=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv02-candidate.json',import.meta.url)));assert.equal(canvas.baselineSha256,rp10.candidate.sha256);assert.equal(sha(await buildRoyalCanvas02ReferenceBaseline()),canvas.reference.htmlSha256);assert.equal(sha(await buildRoyalCanvas02Baseline()),canvas.candidate.sha256);const earth=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv03-candidate.json',import.meta.url)));assert.equal(earth.baselineSha256,canvas.candidate.sha256);assert.equal(sha(await buildRoyalCanvas03Baseline()),earth.candidate.sha256);assert.equal(sha(await buildRoyalCanvas03ReferenceBaseline()),earth.reference.htmlSha256);const water=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv04-candidate.json',import.meta.url)));assert.equal(water.baselineSha256,earth.candidate.sha256);assert.equal(sha(await buildRoyalCanvas04Baseline()),water.candidate.sha256);assert.equal(sha(await buildRoyalCanvas04ReferenceBaseline()),water.reference.htmlSha256);const roof=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv06-candidate.json',import.meta.url)));assert.equal(roof.baselineSha256,water.candidate.sha256);const {buildRoyalCanvas06Baseline,buildRoyalCanvas06ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas06Baseline()),roof.candidate.sha256);assert.equal(sha(await buildRoyalCanvas06ReferenceBaseline()),roof.reference.htmlSha256);const scatter=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv07-candidate.json',import.meta.url)));assert.equal(scatter.baselineSha256,roof.candidate.sha256);const {buildRoyalCanvas07Baseline,buildRoyalCanvas07ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas07Baseline()),scatter.candidate.sha256);assert.equal(sha(await buildRoyalCanvas07ReferenceBaseline()),scatter.reference.htmlSha256);const {buildRoyalCanvas07PolygonBaseline,buildRoyalCanvas07PolygonReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');const polygonSeal=scatter.uiHistory.find(r=>r.source==='b54c6a4de7331aa422f29972916caa765775521a');assert.equal(sha(await buildRoyalCanvas07PolygonBaseline()),polygonSeal.candidate.sha256);assert.equal(sha(await buildRoyalCanvas07PolygonReferenceBaseline()),polygonSeal.reference.htmlSha256);const {buildRoyalCanvas07ControlsBaseline,buildRoyalCanvas07ControlsReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas07ControlsBaseline()),scatter.currentUiCandidate.sha256);assert.equal(sha(await buildRoyalCanvas07ControlsReferenceBaseline()),scatter.currentUiReference.htmlSha256);const roads=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv05-candidate.json',import.meta.url)));assert.equal(roads.baselineSha256,scatter.currentUiCandidate.sha256);const {buildRoyalCanvas05Baseline,buildRoyalCanvas05ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas05Baseline()),roads.candidate.sha256);assert.equal(sha(await buildRoyalCanvas05ReferenceBaseline()),roads.reference.htmlSha256);const appearance=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv08b-candidate.json',import.meta.url)));assert.equal(appearance.baselineSha256,roads.candidate.sha256);const {buildRoyalCanvas08BBaseline,buildRoyalCanvas08BReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas08BBaseline()),appearance.candidate.sha256);assert.equal(sha(await buildRoyalCanvas08BReferenceBaseline()),appearance.reference.htmlSha256);const catalogue=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv08c-candidate.json',import.meta.url)));assert.equal(catalogue.baselineSha256,appearance.candidate.sha256);const {buildRoyalCanvas08CBaseline,buildRoyalCanvas08CReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas08CBaseline()),catalogue.candidate.sha256);assert.equal(sha(await buildRoyalCanvas08CReferenceBaseline()),catalogue.reference.htmlSha256);const matching=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv08d-candidate.json',import.meta.url)));assert.equal(matching.baselineSha256,catalogue.candidate.sha256);const {buildRoyalCanvas08DBaseline,buildRoyalCanvas08DReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas08DBaseline()),matching.candidate.sha256);assert.equal(sha(await buildRoyalCanvas08DReferenceBaseline()),matching.reference.htmlSha256);const bulk=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv08e-candidate.json',import.meta.url)));assert.equal(bulk.baselineSha256,matching.candidate.sha256);const {buildRoyalCanvas08EBaseline,buildRoyalCanvas08EReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas08EBaseline()),bulk.candidate.sha256);assert.equal(sha(await buildRoyalCanvas08EReferenceBaseline()),bulk.reference.htmlSha256);const gallery=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv09a-candidate.json',import.meta.url)));assert.equal(gallery.baselineSha256,bulk.candidate.sha256);const {buildRoyalCanvas09ABaseline,buildRoyalCanvas09AReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas09ABaseline()),gallery.candidate.sha256);assert.equal(sha(await buildRoyalCanvas09AReferenceBaseline()),gallery.reference.htmlSha256);const presets=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv09b1-candidate.json',import.meta.url)));assert.equal(presets.baselineSha256,gallery.candidate.sha256);assert.equal(sha(await buildRoyalCanvas09B1Baseline()),presets.candidate.sha256);assert.equal(sha(await buildRoyalCanvas09B1ReferenceBaseline()),presets.reference.htmlSha256);const tracked=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv09c1-candidate.json',import.meta.url)));assert.equal(tracked.baselineSha256,presets.candidate.sha256);assert.equal(sha(await buildRoyalCanvas09C1Baseline()),tracked.candidate.sha256);assert.equal(sha(await buildRoyalCanvas09C1ReferenceBaseline()),tracked.reference.htmlSha256);const artworkTracked=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv09c2-candidate.json',import.meta.url)));assert.equal(artworkTracked.baselineSha256,tracked.candidate.sha256);const {buildRoyalCanvas09C2Baseline,buildRoyalCanvas09C2ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas09C2Baseline()),artworkTracked.candidate.sha256);assert.equal(sha(await buildRoyalCanvas09C2ReferenceBaseline()),artworkTracked.reference.htmlSha256);const themeSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv09b2-candidate.json',import.meta.url)));assert.equal(themeSeal.baselineSha256,artworkTracked.candidate.sha256);const {buildRoyalCanvas09B2Baseline,buildRoyalCanvas09B2ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas09B2Baseline()),themeSeal.candidate.sha256);assert.equal(sha(await buildRoyalCanvas09B2ReferenceBaseline()),themeSeal.reference.htmlSha256);const scatterPresetSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv09b3-candidate.json',import.meta.url)));assert.equal(scatterPresetSeal.baselineSha256,themeSeal.candidate.sha256);const {buildRoyalCanvas09B3Baseline,buildRoyalCanvas09B3ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas09B3Baseline()),scatterPresetSeal.candidate.sha256);assert.equal(sha(await buildRoyalCanvas09B3ReferenceBaseline()),scatterPresetSeal.reference.htmlSha256);const scatterThemeSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv09b4-candidate.json',import.meta.url)));assert.equal(scatterThemeSeal.baselineSha256,scatterPresetSeal.candidate.sha256);const {buildRoyalCanvas09B4Baseline,buildRoyalCanvas09B4ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');assert.equal(sha(await buildRoyalCanvas09B4Baseline()),scatterThemeSeal.candidate.sha256);assert.equal(sha(await buildRoyalCanvas09B4ReferenceBaseline()),scatterThemeSeal.reference.htmlSha256);const themeUpdateSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv09c3a-candidate.json',import.meta.url)));assert.equal(themeUpdateSeal.baselineSha256,scatterThemeSeal.candidate.sha256);const {buildRoyalCanvas09C3ABaseline,buildRoyalCanvas09C3AReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 assert.equal(sha(await buildRoyalCanvas09C3ABaseline()),themeUpdateSeal.candidate.sha256);
 assert.equal(sha(await buildRoyalCanvas09C3AReferenceBaseline()),themeUpdateSeal.reference.htmlSha256);
 const stewardship=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs01-candidate.json',import.meta.url)));
 assert.equal(stewardship.baselineSha256,themeUpdateSeal.candidate.sha256);
 const {buildRoyalStewardship01Baseline,buildRoyalStewardship01ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 assert.equal(sha(await buildRoyalStewardship01Baseline()),stewardship.candidate.sha256);
 assert.equal(sha(await buildRoyalStewardship01ReferenceBaseline()),stewardship.reference.htmlSha256);
 const reopen=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs01-reopen.json',import.meta.url)));
 assert.equal(reopen.baselineSha256,stewardship.candidate.sha256);
 const {buildRoyalStewardship01ReopenBaseline,buildRoyalStewardship01ReopenReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 assert.equal(sha(await buildRoyalStewardship01ReopenBaseline()),reopen.candidate.sha256);
 assert.equal(sha(await buildRoyalStewardship01ReopenReferenceBaseline()),reopen.reference.htmlSha256);
 const recovery=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs02-candidate.json',import.meta.url)));
 assert.equal(recovery.baselineSha256,reopen.candidate.sha256);
 const {buildRoyalStewardship02Baseline,buildRoyalStewardship02ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const recoveryHtml=await buildRoyalStewardship02Baseline();
 assert.equal(sha(recoveryHtml),recovery.candidate.sha256);
 assert.equal(Buffer.byteLength(recoveryHtml),recovery.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship02ReferenceBaseline()),recovery.reference.htmlSha256);
 const drafts=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs03-candidate.json',import.meta.url)));
 assert.equal(drafts.baselineSha256,recovery.candidate.sha256);
 const {buildRoyalStewardship03Baseline,buildRoyalStewardship03ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const draftsHtml=await buildRoyalStewardship03Baseline();
 assert.equal(sha(draftsHtml),drafts.candidate.sha256);
 assert.equal(Buffer.byteLength(draftsHtml),drafts.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship03ReferenceBaseline()),drafts.reference.htmlSha256);
 const domains=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs04-candidate.json',import.meta.url)));
 assert.equal(domains.baselineSha256,drafts.candidate.sha256);
 const {buildRoyalStewardship04Baseline,buildRoyalStewardship04ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const domainsHtml=await buildRoyalStewardship04Baseline();
 assert.equal(sha(domainsHtml),domains.candidate.sha256);
 assert.equal(Buffer.byteLength(domainsHtml),domains.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship04ReferenceBaseline()),domains.reference.htmlSha256);
 const stamps=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs05-candidate.json',import.meta.url)));
 assert.equal(stamps.baselineSha256,domains.candidate.sha256);
 const {buildRoyalStewardship05Baseline,buildRoyalStewardship05ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const stampsHtml=await buildRoyalStewardship05Baseline();
 assert.equal(sha(stampsHtml),stamps.candidate.sha256);
 assert.equal(Buffer.byteLength(stampsHtml),stamps.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship05ReferenceBaseline()),stamps.reference.htmlSha256);
 const roadLimits=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs06-candidate.json',import.meta.url)));
 assert.equal(roadLimits.baselineSha256,stamps.candidate.sha256);
 const {buildRoyalStewardship06Baseline,buildRoyalStewardship06ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const roadLimitsHtml=await buildRoyalStewardship06Baseline();
 assert.equal(sha(roadLimitsHtml),roadLimits.candidate.sha256);
 assert.equal(Buffer.byteLength(roadLimitsHtml),roadLimits.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship06ReferenceBaseline()),roadLimits.reference.htmlSha256);
 const qualification=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs07-candidate.json',import.meta.url)));
 assert.equal(qualification.baselineSha256,roadLimits.candidate.sha256);
 const {buildRoyalStewardship07Baseline,buildRoyalStewardship07ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const qualificationHtml=await buildRoyalStewardship07Baseline();
 assert.equal(sha(qualificationHtml),qualification.candidate.sha256);
 assert.equal(Buffer.byteLength(qualificationHtml),qualification.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship07ReferenceBaseline()),qualification.reference.htmlSha256);
 const waterAccess=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs09-candidate.json',import.meta.url)));
 assert.equal(waterAccess.baselineSha256,qualification.candidate.sha256);
 const {buildRoyalStewardship09Baseline,buildRoyalStewardship09ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const waterHtml=await buildRoyalStewardship09Baseline();
 assert.equal(sha(waterHtml),waterAccess.candidate.sha256);
 assert.equal(Buffer.byteLength(waterHtml),waterAccess.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship09ReferenceBaseline()),waterAccess.reference.htmlSha256);
 const directMove=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs10-candidate.json',import.meta.url)));
 assert.equal(directMove.baselineSha256,waterAccess.candidate.sha256);
 const {buildRoyalStewardship10Baseline,buildRoyalStewardship10ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const directHtml=await buildRoyalStewardship10Baseline();
 assert.equal(sha(directHtml),directMove.candidate.sha256);
 assert.equal(Buffer.byteLength(directHtml),directMove.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship10ReferenceBaseline()),directMove.reference.htmlSha256);
 const navigation=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs11-candidate.json',import.meta.url)));
 assert.equal(navigation.baselineSha256,directMove.candidate.sha256);
 const {buildRoyalStewardship11Baseline,buildRoyalStewardship11ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const navigationHtml=await buildRoyalStewardship11Baseline();
 assert.equal(sha(navigationHtml),navigation.candidate.sha256);
 assert.equal(Buffer.byteLength(navigationHtml),navigation.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship11ReferenceBaseline()),navigation.reference.htmlSha256);
 const geometry=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs12-candidate.json',import.meta.url)));
 assert.equal(geometry.baselineSha256,navigation.candidate.sha256);
 const {buildRoyalStewardship12Baseline,buildRoyalStewardship12ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const geometryHtml=await buildRoyalStewardship12Baseline();
 assert.equal(sha(geometryHtml),geometry.candidate.sha256);
 assert.equal(Buffer.byteLength(geometryHtml),geometry.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship12ReferenceBaseline()),geometry.reference.htmlSha256);
 const lifecycle=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs13-candidate.json',import.meta.url)));
 assert.equal(lifecycle.baselineSha256,geometry.candidate.sha256);
 const {buildRoyalStewardship13Baseline,buildRoyalStewardship13ReferenceBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const lifecycleHtml=await buildRoyalStewardship13Baseline();
 assert.equal(sha(lifecycleHtml),lifecycle.candidate.sha256);
 assert.equal(Buffer.byteLength(lifecycleHtml),lifecycle.candidate.bytes);
 assert.equal(sha(await buildRoyalStewardship13ReferenceBaseline()),lifecycle.reference.htmlSha256);
 const redraw=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs11a-candidate.json',import.meta.url)));
 assert.equal(redraw.baselineSha256,lifecycle.candidate.sha256);
 const movement=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs10a-candidate.json',import.meta.url)));
 assert.equal(movement.baselineSha256,redraw.candidate.sha256);
 const preservation=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs14a-candidate.json',import.meta.url)));
 assert.equal(preservation.baselineSha256,movement.candidate.sha256);
 const integrity=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs14b-candidate.json',import.meta.url)));
 assert.equal(integrity.baselineSha256,preservation.candidate.sha256);
 const interaction=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs14c-candidate.json',import.meta.url)));
 assert.equal(interaction.baselineSha256,integrity.candidate.sha256);
 const editing=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-stewardship-rs14d-candidate.json',import.meta.url)));
 assert.equal(editing.baselineSha256,interaction.candidate.sha256);
 const creatorGallery=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv09d-candidate.json',import.meta.url)));
 assert.equal(creatorGallery.baselineSha256,editing.candidate.sha256);
 const eye=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv10-candidate.json',import.meta.url)));
 assert.equal(eye.baselineSha256,creatorGallery.candidate.sha256);
 const horizon=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv11-candidate.json',import.meta.url)));
 assert.equal(horizon.baselineSha256,eye.candidate.sha256);
 const exhibition=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-canvas-rcv12a-candidate.json',import.meta.url)));
 assert.equal(exhibition.baselineSha256,horizon.candidate.sha256);
 assert.equal(exhibition.reference.htmlSha256,horizon.reference.htmlSha256);
 const velocity03=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-velocity-rv03-candidate.json',import.meta.url)));
 assert.equal(velocity03.baselineSha256,exhibition.candidate.sha256);
 const velocity04=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-velocity-rv04-candidate.json',import.meta.url)));
 assert.equal(velocity04.baselineSha256,velocity03.candidate.sha256);
 const velocity04a=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-velocity-rv04a-candidate.json',import.meta.url)));
 assert.equal(velocity04a.baselineSha256,velocity04.candidate.sha256);
 const velocity05=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-velocity-rv05-candidate.json',import.meta.url)));
 assert.equal(velocity05.baselineSha256,velocity04a.candidate.sha256);
 const velocity07=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-velocity-rv07-candidate.json',import.meta.url)));
 assert.equal(velocity07.baselineSha256,velocity05.candidate.sha256);
 const reflex03=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-reflex-rrf03-candidate.json',import.meta.url)));
 assert.equal(reflex03.baselineSha256,velocity07.candidate.sha256);
 const reflex06=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-reflex-rrf06-candidate.json',import.meta.url)));
 assert.equal(reflex06.baselineSha256,reflex03.candidate.sha256);
 const {buildPreElevationBaseline}=await import('../scripts/development/royal-hands-on.mjs');
 const priorF=await buildPreElevationBaseline();
 assert.equal(sha(priorF),reflex06.candidate.sha256);
 assert.equal(Buffer.byteLength(priorF),reflex06.candidate.bytes);
 assert.equal(sha(await buildPreElevationBaseline(true)),reflex06.reference.htmlSha256);
 const {buildHistoricalBase}=await import('../scripts/development/rda12b/frozen-engine.mjs');
 const {rp10HistoricalReferenceHash}=await import('../scripts/development/royal-palette-rp10-render-parity.mjs');
 const historicalHtml=await buildHistoricalBase();
 assert.equal(await rp10HistoricalReferenceHash(),reflex06.currentUiReference.htmlSha256);
 assert.equal(sha(historicalHtml),reflex06.currentUiCandidate.sha256);
 assert.equal(Buffer.byteLength(historicalHtml),reflex06.currentUiCandidate.bytes);
 const {native:pin}=selector.currentPreview();
 const currentHtml=await buildPlayable();
 assert.equal(sha(JSON.stringify(await currentEngineInventory())),pin.inventorySha256);
 assert.equal((await rp10ReferenceBuild(dir)).htmlSha256,pin.referenceSha256);
 assert.equal(sha(currentHtml),pin.sha256);
 assert.equal(Buffer.byteLength(currentHtml),pin.bytes);
 const {buildInactiveFPreview}=await import('../scripts/development/native-inactive-f.mjs');assert.equal(sha(await buildInactiveFPreview()),'b0ae4b0dda9a04e82a1984988b5ce067c1cf9ca9f1569d8a3100a4cdbce4472e');const fluencySeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-fluency-seal.json',import.meta.url))),{buildFrozenFluency}=await import('../scripts/development/royal-responsiveness.mjs');assert.equal(sha(await buildFrozenFluency()),fluencySeal.candidate.sha256);const priorSeal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-responsiveness-seal.json',import.meta.url)));assert.equal(sha(await buildRealityBaseline()),priorSeal.candidate.sha256);const seal=JSON.parse(await readFile(new URL('../docs/development/metrics/royal-reality-seal.json',import.meta.url)));assert.equal(sha(html),seal.candidate.sha256);const maintained=(await currentEngineInventory()).modules;
 assert.equal(maintained.length,57);assert.equal(maintained.filter(r=>r.name!=='world-terrain.js').length,56);assert.equal(sha(await readFile(new URL('../rollback/MappoStudio-before-F.html',import.meta.url))),ROLLBACK_SHA256);const m=await writeNativePreview(dir,source);assert.deepEqual(await verifyNativePreview(dir,source),m);await assert.rejects(()=>verifyNativePreview(dir,'b'.repeat(40)));await writeFile(join(dir,'current-engine.json'),JSON.stringify({active:false}));await assert.rejects(()=>verifyNativePreview(dir,source));await writeNativePreview(dir,source);await writeFile(join(dir,'mappo-new-world.html'),html+'\n');await assert.rejects(()=>verifyNativePreview(dir,source));}finally{await rm(dir,{recursive:true,force:true});}
});
test('Current browser gate retains three core workers and requires all Chromium lanes without omissions or duplicates',()=>{
 const lanes=['scout','current-api-chromium','current-blockers-chromium'];assert.deepEqual(currentBrowserLanes().slice(0,7),[...lanes,...['chromium'].flatMap(engine=>['connected','sparse','edited-courtyard'].map(scene=>'current-playability-'+engine+'-'+scene).concat('current-law-'+engine))]);assert.equal(currentBrowserLanes().length,86);assert(verifyCurrentWorkerLanes(currentBrowserLanes()));for(const list of [currentBrowserLanes().slice(0,-1),[...currentBrowserLanes(),currentBrowserLanes()[0]],currentBrowserLanes().map(l=>l==='current-law-chromium'?'current-law-unknown':l)])assert.throws(()=>verifyCurrentWorkerLanes(list));assert.deepEqual(currentBrowserLanes('grand'),['chromium-core','chromium-large']);assert.throws(()=>currentBrowserLanes('unknown'));for(const list of [[],lanes.slice(1),[...lanes,lanes[0]],lanes.map(x=>x==='current-api-chromium'?'current-api-firefox':x)])assert.throws(()=>verifyCurrentWorkers(list.map(lane=>({lane,payload:{}})),{},{}));
});
test('Default F HTML completes both former blockers through the full browser producer protocol',async()=>{
 const {matchesFluencySnapshot:matches}=await import('../scripts/development/royal-fluency-browser.mjs');
 const original={world:{allocation:9,entities:[{id:'a',x:1},{id:'b',x:2}]}};
 const text=JSON.stringify(original);
 assert(matches(original,text));
 assert(matches({world:{entities:[{x:1,id:'a'},{x:2,id:'b'}],allocation:9}},text));
 for(const change of [w=>w.entities.reverse(),w=>w.entities[1].x++,w=>w.allocation++,
  w=>delete w.entities[0].id,w=>w.entities[0].extra=null,w=>w.entities[1].x='2']){
  const copy=structuredClone(original);change(copy.world);assert.equal(matches(copy,text),false);
 }
 original.world.entities[0].x++;
 assert.equal(matches(original,text),false);
 const {mkdtemp,readFile,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{pathToFileURL}=await import('node:url'),{Script}=await import('node:vm'),{writeNativePreview}=await import('../scripts/development/native-playable.mjs'),{qualifyCurrentBlockers}=await import('../scripts/development/native-current-evidence.mjs'),dir=await mkdtemp(join(tmpdir(),'native-f-blockers-protocol-')),envKeys=['GITHUB_SHA','GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT'],savedEnv=new Map(envKeys.map(k=>[k,process.env[k]])),savedGlobals=new Map(['window','__nativeFProtocol','__nwInactiveFOracle'].map(k=>[k,globalThis[k]]));let closed=false;
 try{process.env.GITHUB_SHA=source;process.env.GITHUB_RUN_ID='42';process.env.GITHUB_RUN_ATTEMPT='1';await writeNativePreview(dir,source);const html=await buildPlayable(),script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));new Script(script.replace('\nnwMountPreview();\n})();','\nglobalThis.__nativeFProtocol={create:nwCreateEditorHost,api:nwCreatePublicApi};\n})();')).runInThisContext();let n=990000;const h=globalThis.__nativeFProtocol.create({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'Native F blocker protocol'});const a=globalThis.__nativeFProtocol.api({view:()=>h.view(),isReviewCurrent:r=>h.isReviewCurrent(r),requestReview:q=>reviewFluencyHost(h,q),requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),requestHistory:direction=>h[direction](),getHistory:()=>h.history(),getWork:()=>({review:h.attemptWork().review,apply:h.attemptWork().apply}),requestOpen:b=>h.open(b),requestSave:w=>h.save(w)}).api;globalThis.window={Mappo:a};const page={on(){},async goto(url){assert(url.endsWith('/current-f.html'));},async waitForFunction(){},async addScriptTag({content}){new Script(content).runInThisContext();window.__nwInactiveFOracle=globalThis.__nwInactiveFOracle;},async evaluate(fn,args){return fn(args);},async close(){closed=true;}},browser={async newPage(){return page;}},r=await qualifyCurrentBlockers(browser,'chromium',pathToFileURL(dir+'/'));assert(closed);assert.equal(r.profile,'royal-f-active');assert.deepEqual(r.rows.map(x=>x.status),['passed','passed']);assert.deepEqual(r.rows.map(x=>x.buildings),[2048,2049]);assert.equal(r.rows[1].counts.entities,8201);assert.equal(r.rows[1].inputSha256,'b6def1140857f370ad10ae6ffc32d7d07ea9055aacc77a69af3a7a47d64a1863');for(const x of r.rows){assert.equal(x.exactReplay,true);assert.equal(x.independent.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);}assert.equal(await readFile(join(dir,'current-f.html'),'utf8'),html);assert.deepEqual(JSON.parse(await readFile(join(dir,'current-blockers-chromium.json'),'utf8')),r);
 }finally{for(const [k,v]of savedEnv)if(v===undefined)delete process.env[k];else process.env[k]=v;for(const [k,v]of savedGlobals)if(v===undefined)delete globalThis[k];else globalThis[k]=v;await rm(dir,{recursive:true,force:true});}
});

test('Current aggregate binds all three active receipts and rejects false green substitutions',async()=>{
 const {SCOUT_WITNESSES}=await import('../scripts/development/native-browser-tiers.mjs'),{rotationCases}=await import('../scripts/development/native-browser-rotation.mjs'),{CURRENT_PROFILE}=await import('../scripts/development/native-current-browser.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),{twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs');
 const identity={source,runId:'42',attempt:'1'},manifest={source,sha256:'b'.repeat(64)},build={...identity,profile:CURRENT_PROFILE,active:true,sha256:manifest.sha256,playableSha256:manifest.sha256,inventorySha256:'c'.repeat(64),rollbackSha256:ROLLBACK_SHA256},base={baseInputSha256:'d'.repeat(64),mixedInputSha256:'e'.repeat(64),targetId:'e:00000000000000000000000000000002:16713'};
 const work={review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1}},independent={status:'passed',work:{limit:6000000,spent:1}},row=id=>({id,status:'passed',cancel:true,consent:true,stale:true,exactReplay:true,reopened:true,archiveBytes:1,work,independent,times:Object.fromEntries(['firstReview','repeatReview','apply','undo','redo','save','reopen'].map(k=>[k,1]))});
 const common=engine=>({...identity,version:1,engine,profile:CURRENT_PROFILE,active:true,rectangles:false,artifactSha256:manifest.sha256,playableSha256:manifest.sha256,inventorySha256:build.inventorySha256,offline:true,errors:[],network:[]}),core={version:4,runtime:NATIVE_BROWSER,tier:'scout',...identity,mode:'scout',manifest,results:['chromium'].map(engine=>({engine,...Object.fromEntries(SCOUT_WITNESSES.map(k=>[k,true]))})),representativeRotation:['chromium'].map(browser=>({browser,trials:rotationCases('scout').map(c=>({...c,accepted:true,strategy:'direct',effects:[{kind:'building',action:'rotate'}],reviewWork:1,applyWork:1,elapsedMs:1}))}))};
 const inputs=['sparse','mixed-road'].map((kind,i)=>({kind,layout:i?'mixed':'sparse',id:i?'road-width':'copy-functional',prefix:i?18:0,inputSha256:(i?'f':'a').repeat(64),targetId:'e:00000000000000000000000000000002:70',counts:{buildings:i?2049:2048,entities:i?8201:8191}}));
 const landWork={review:{success:true,limit:2662240,spent:2000000},apply:{success:true,limit:5324480,spent:4000000}};
 const apiRow=id=>['land-create','container-create'].includes(id)?{...row(id),work:structuredClone(landWork)}:row(id);
 const api=engine=>({...common(engine),...base,rollbackSha256:ROLLBACK_SHA256,counts:{buildings:2048,entities:8191,relations:8448},mixedCounts:{buildings:2049,entities:8201,relations:8451},workflows:twoThousandOperationCases(buildUnitedCityDocument(4,{columns:4})).map(x=>apiRow(x.id)),mixed:[1600,2560].map(width=>({...row('mixed-copy-move'),width,height:900})),controls:[1600,2560].map(width=>({width,height:900,actualControls:true,cancel:true,exactReplay:true,elapsedMs:1,work:work.apply,independent}))});
 const blockers=engine=>({...common(engine),referenceSha256:ROLLBACK_SHA256,status:'passed',fluency:fluentReceiptFixture(base.baseInputSha256),rows:inputs.map(x=>({...row(x.id),...x,buildings:x.counts.buildings}))});
 const workers=[{lane:'scout',payload:core},...['chromium'].map(engine=>({lane:'current-api-'+engine,payload:api(engine),reality:realityFixture({...identity,engine,sha256:manifest.sha256,inputSha256:base.baseInputSha256}),responsiveness:responsivenessFixture({...identity,engine,candidateSha256:manifest.sha256,inputSha256:base.baseInputSha256})})),...['chromium'].map(engine=>({lane:'current-blockers-'+engine,payload:blockers(engine)}))];
 assert.deepEqual(verifyCurrentWorkers(workers,manifest,identity,build,base,inputs),core);
 const {verifyScoutSession}=await import('../scripts/development/native-current-evidence.mjs');
 const {joinCurrentApi,verifyCurrentApiReceipt}=await import('../scripts/development/native-current-browser.mjs');
 assert.deepEqual(verifyScoutSession(core),core);
 assert.throws(()=>verifyScoutSession(core,core));
 for(const change of [r=>r.part='scout',r=>r.results=[],r=>r.results.push(r.results[0]),
  r=>r.results[0].engine='firefox',r=>r.version=3,r=>r.runtime.browserVersion='other',r=>delete r.runtime,
  r=>r.representativeRotation[0].trials[0].accepted=false,r=>r.skip=true,
  r=>r.representativeRotation[0].todo=true,r=>r.representativeRotation[0].trials[0].status='skipped']){
  const bad=structuredClone(core);change(bad);assert.throws(()=>verifyScoutSession(bad));
 }
 const full=api('chromium');
 const parts=[{...full,part:'base',workflows:full.workflows.slice(0,20),mixed:[],controls:[],mixedCounts:null,mixedInputSha256:null,targetId:null},
  {...full,part:'remaining',workflows:full.workflows.slice(20)}];
 const verify=rows=>verifyCurrentApiReceipt(joinCurrentApi(...rows),{...build,...identity,...base,engine:'chromium'});
 assert.deepEqual(joinCurrentApi(...parts),full);assert(verify(parts));
 for(const id of ['land-create','container-create']){
  for(const [phase,cap] of [['review',2000000],['apply',4000000]]){
   for(const mutation of [{limit:cap},{limit:landWork[phase].limit+1},{spent:cap+1},{success:false}]){
    const bad=structuredClone(parts);
    Object.assign(bad[1].workflows.find(x=>x.id===id).work[phase],mutation);
    assert.throws(()=>verify(bad),id+' '+phase+' '+JSON.stringify(mutation));
   }
  }
 }
 for(const select of [a=>a[0].workflows[0],a=>a[1].workflows.find(x=>x.id==='move-region'),a=>a[1].mixed[0]]){
  const bad=structuredClone(parts);
  select(bad).work=structuredClone(landWork);
  assert.throws(()=>verify(bad));
 }
 for(const change of [a=>a.reverse(),a=>a[0].engine='firefox',a=>a[1].attempt='2',a=>a[1].workflows.pop(),
  a=>a[0].workflows.reverse(),a=>a[0].workflows[0]=a[1].workflows[0],a=>a[0].errors.push('failure'),
  a=>a[0].controls.push({}),a=>a[1].mixed.pop(),a=>a[0].workflows[3].exactReplay=false,
  a=>a[1].controls[0].status='skipped',a=>a[0].workflows[1].todo=true,a=>a[1].mixed[0].skipped=true,
  a=>a[1].workflows[0].engine='firefox',a=>a[0].workflows[0].archiveBytes=0]){
  const bad=structuredClone(parts);change(bad);assert.throws(()=>verify(bad));
 }
 for(const mutate of [x=>x[2].payload.todo=true,x=>x[2].payload.rows[0].skip=true,
  x=>x[2].payload.fluency.replays[0].todo=true,x=>x[2].payload.fluency.proofs[0].skip=true,
  x=>x[2].payload.rows[1].independent.skipped=true,x=>x[0].payload.attempt='2',x=>x[0].payload.runId='1',x=>x[2].payload.engine='firefox',x=>delete x[1].reality,x=>x[1].reality.controls.keyboardApply=false,x=>x.pop(),x=>x.push(x[0]),x=>x[1].payload.active=false,x=>x[1].payload.profile='royal-budget-f-inactive',x=>x[1].payload.engine='firefox',x=>x[1].payload.source='f'.repeat(40),x=>x[1].payload.attempt='2',x=>x[1].payload.artifactSha256=ROLLBACK_SHA256,x=>x[1].payload.rollbackSha256='0'.repeat(64),x=>x[1].payload.workflows.pop(),x=>x[1].payload.controls.pop(),x=>x[1].payload.workflows[0].work.apply.spent=4000001,x=>x[2].payload.rows[1].prefix=17,x=>x[2].payload.rows[1].counts.entities--,x=>x[2].payload.rows[0].exactReplay=false,x=>x[2].payload.network=['https://example.invalid'],x=>x[0].payload.results.pop(),x=>x[2].payload.fluency.retained=1,x=>x[2].payload.fluency.rows.pop(),x=>x[2].payload.fluency.inputSha256='0'.repeat(64),x=>x[2].payload.fluency.rows[0].work.apply.spent=4000001,x=>x[2].payload.fluency.replays.pop(),x=>delete x[1].responsiveness,x=>x[1].responsiveness.rows.pop(),x=>x[1].responsiveness.rows[0].paint.apply.trusted=false,x=>x[1].responsiveness.inputSha256='0'.repeat(64)]){const bad=structuredClone(workers);mutate(bad);assert.throws(()=>verifyCurrentWorkers(bad,manifest,identity,build,base,inputs));}
});

test('Archived E keeps exact source paths, shared fault scope and its own trusted diagnostic identity',async()=>{
 const {loadArchivedE,archivedEInventory,historySource}=await import('../scripts/development/native-history-reference.mjs'),runtime=await loadArchivedE(),clock=await import('../src/native/inactive-2k/acceleration-clock.js'),diagnostic=await import('../src/native/inactive-2k/world-diagnostic.js'),{nwGetDiagnostic:rootDiagnostic}=await import('../src/native/world-diagnostic.js');
 assert.equal(clock.observeAcceleration,runtime.observeAcceleration);assert.equal(diagnostic.nwGetDiagnostic,runtime.nwGetDiagnostic);
 for(const row of archivedEInventory().modules)assert.equal(await readFile(new URL('../src/native/inactive-2k/'+row.name,import.meta.url),'utf8'),historySource('src/native/inactive-2k/'+row.name));
 let error;try{runtime.nwCreateEditorHost({researchDoubleWork:true});}catch(e){error=e;}
 assert(error);assert.equal(runtime.nwGetDiagnostic(error)?.code,'INVALID_INPUT');assert.equal(rootDiagnostic(error),null);assert.equal(runtime.nwGetDiagnostic({diagnostic:{code:'INVALID_INPUT'}}),null);
});

test('RS-12 active imports exclude domain-to-view edges and split the 23-member cycle',async()=>{
 const {execFileSync}=await import('node:child_process');
 const {dependencies}=await import('../scripts/development/royal-stewardship-rs12.mjs');
 const env={...process.env};delete env.NODE_TEST_CONTEXT;
 const run=(...args)=>JSON.parse(execFileSync(process.execPath,args,{env,encoding:'utf8'}));
 const script='scripts/development/royal-stewardship-rs12.mjs';
 // Two linked cycles, an acyclic entry and a duplicate import.
 const control=dependencies({entry:'e',files:['e','a','b','c','d'].map(a=>[a]),
  edges:['ea','ea','ab','ba','bc','cd','dc'].map(([a,b])=>[a,null,b])});
 assert.deepEqual(control.cycles,[['a','b'],['c','d']]);
 assert.equal(control.pairs.length,6);
 const graph=run('--no-warnings','--experimental-vm-modules',script);
 assert.deepEqual(graph.domainToPreview,[]);
 assert.deepEqual(graph.scatterViews,[]);
 assert(graph.cycles.every(group=>group.length<23));
 assert(!graph.pairs.some(([from,to])=>from==='engine/world-water.js'&&to==='engine/world-archive.js'));
 assert.deepEqual(run(script,'scatter'),{
  mesh:'2757e07489db7ecc98691c38b7bb829ff8f90e991fa0a40cab7880e43c4edcc0',
  radius:12.971121771072848,legacy:8.845903006477066,boundsWork:1605,
  variants:[
   {algorithm:'grid-jitter-1',count:12,digest:'44cc413abd9d24aaffaf6c01ea270f8e07e7a3d8ee50f56db66415eccfd723c5',work:13971},
   {algorithm:'grid-jitter-2',count:4,digest:'274fa3da6b2056f97842a59d7eccfb616981320ce0ef4af1258bdce48b9f0081',work:14574}
  ]});
});

test('RS-12 archive and water preserve shared serialized data boundaries and work charges',async()=>{
 const {NW_SERIALIZED_LIMITS}=await import('../src/native/engine/world-primitives.js');
 const {NW_ARCHIVE_LIMITS}=await import('../src/native/engine/world-archive.js');
 const {nwOwnWaterData}=await import('../src/native/engine/world-water.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 assert.deepEqual(NW_SERIALIZED_LIMITS,{bytes:20971520,depth:64,values:1200000,token:4096});
 assert.deepEqual(NW_ARCHIVE_LIMITS,{...NW_SERIALIZED_LIMITS,zoomMin:.0001,zoomMax:10000});
 assert(Object.isFrozen(NW_SERIALIZED_LIMITS)&&Object.isFrozen(NW_ARCHIVE_LIMITS));
 const meter=nwCreateStructureMeter(),text='x'.repeat(4094);
 assert.equal(nwOwnWaterData(text,meter),text);
 assert.equal(meter.snapshot().spent,65);
 assert.throws(()=>nwOwnWaterData(text+'x',meter),e=>e.diagnostic.code==='RESOURCE_EXHAUSTED'&&/string token limit/.test(e.message));
 assert.equal(meter.snapshot().spent,66);
 let nested=null;
 for(let d=0;d<64;d++)nested=[nested];
 assert.deepEqual(nwOwnWaterData(nested,meter),nested);
 assert.throws(()=>nwOwnWaterData([nested],meter),e=>e.diagnostic.code==='RESOURCE_EXHAUSTED'&&/depth/.test(e.message));
});

test('RS-13 mounted profile remains fixed and independent geometry controls retain their own work paths',async()=>{
 const {nwCreateEditorHost,nwCreatePreviewHost}=await import('../src/native/engine/preview-host.js');
 const {nwGetDiagnostic}=await import('../src/native/engine/world-diagnostic.js');
 const fixed=nwCreateEditorHost(),keys=h=>Object.keys(h.attemptWork());
 const basic=['review','apply'],indexed=[...basic,'indexReview'],applied=[...indexed,'indexApply'];
 assert.deepEqual(keys(fixed),[...applied,'sealReview','sealApply']);
 assert.deepEqual(keys(nwCreateEditorHost({qualifiedOnly:false,researchThousand:false})),keys(fixed));
 for(const [geometryMode,expected] of [['scan',basic],['adaptive',indexed],['adaptive-proof',indexed],['adaptive-apply',applied],['adaptive-seal',keys(fixed)]]){
  const h=nwCreateEditorHost({geometryMode,qualifiedOnly:false});
  assert.deepEqual(keys(h),expected);assert.deepEqual(h.history(),fixed.history());
  assert.equal(h.prepareJurisdiction,undefined);assert.equal(h.jurisdictionStats,undefined);
  for(const option of [{researchUnexpected:true},{researchHistoryProofReuse:true},{editorProfile:null}]){
   assert.throws(()=>nwCreateEditorHost({geometryMode,...option}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  }
 }
 assert.deepEqual(keys(nwCreatePreviewHost()),basic);
 assert.throws(()=>nwCreateEditorHost({geometryMode:'unqualified'}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Reflex Review fragments match the independent full writer across text, numbers and replacement',async()=>{
 const {nwGenerateTown}=await import('../src/native/engine/town-generator.js');
 const {nwCreateResearchCanonicalScribe,nwResearchCanonicalPayload}=await import('../src/native/engine/world-archive.js');
 const {nwResearchCanonicalPayload:reference}=await import('../src/native/world-archive.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const freeze=v=>{if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v);}return v;};
 const {project}=nwGenerateTown({preset:'small',seed:123,name:'Reflex',worldNamespace:'a'.repeat(32),allocationNamespace:'b'.repeat(32)});
 assert.deepEqual(nwResearchCanonicalPayload(project),reference(project));
 const original=structuredClone(project),w=original.world,alloc=w.allocation.namespaces[0];
 const lake={id:'e:'+alloc.namespace+':'+(++alloc.highWater),kind:'waterBody',origin:'authored',
  geometry:{kind:'area',z:0,polygons:[{outer:[{x:0.001,y:5},{x:4.25,y:5},{x:4.25,y:7}],holes:[]}]},
  payload:{name:'Lac “東” 🏰',waterKind:'lake'}};
 w.entities.push(lake);
 const base=freeze(original),first=nwCreateResearchCanonicalScribe(base);
 for(const name of ['ASCII','Quote " slash \\ and line\nfeed','A\u0000B','漢字 🌊']){
  const replacement=freeze({...lake,payload:{...lake.payload,name}});
  const next=freeze({...base,world:{...w,entities:[...w.entities.slice(0,-1),replacement]}});
  const meter=nwCreateStructureMeter(),fresh=nwCreateResearchCanonicalScribe(next,meter);
  const reused=nwCreateResearchCanonicalScribe(next,nwCreateStructureMeter(),first);
  const expected=nwResearchCanonicalPayload(next);
  const decoded=JSON.parse(new TextDecoder().decode(expected));
  assert.deepEqual(decoded.world.entities.find(e=>e.id===lake.id),replacement);
  const retained=[...decoded.world.entities,...decoded.world.relations].reduce((sum,r)=>sum+Buffer.byteLength(JSON.stringify(r)),0);
  assert.equal(fresh.retainedBytes,retained);
  assert.deepEqual(fresh.encode(next).bytes,expected);
  assert.deepEqual(reused.encode(next).bytes,expected);
  assert.equal(fresh.retainedBytes,reused.retainedBytes);
  assert.equal(fresh.records,w.entities.length+w.relations.length);
  assert.throws(()=>nwCreateResearchCanonicalScribe(next,nwCreateStructureMeter(meter.snapshot().spent-1)),/work exhausted/);
 }
 const bad=structuredClone(base);bad.world.entities.at(-1).payload.name='Bad\ud800';
 assert.throws(()=>nwCreateResearchCanonicalScribe(freeze(bad)),/unpaired surrogate/);
 assert.deepEqual(first.encode(base).bytes,nwResearchCanonicalPayload(base));
});

test('Royal Reflex compares both packed sides exactly, including chunk boundaries and final bytes',async()=>{
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const {nwPackFluentHistoryBytes,nwHistoryMatchesBytes,nwUnpackHistoryBytes}=await import('../src/native/engine/world-history-bytes.js');
 const before=Uint8Array.from({length:8193},(_,i)=>i%251),after=new Uint8Array(before);
 after[4096]^=1;
 const pair=nwPackFluentHistoryBytes(before,after,[],nwCreateStructureMeter());
 for(const [side,bytes] of [before,after].entries()){
  assert.deepEqual(nwUnpackHistoryBytes(pair,side,nwCreateStructureMeter()),bytes);
  const m=nwCreateStructureMeter();
  assert(nwHistoryMatchesBytes(pair,side,bytes,m));
  assert.throws(()=>nwHistoryMatchesBytes(pair,side,bytes,nwCreateStructureMeter(m.snapshot().spent-1)),/work exhausted/);
  assert(!nwHistoryMatchesBytes(pair,side,bytes.subarray(1),nwCreateStructureMeter()));
  for(const i of [0,127,128,2047,2048,4096,bytes.length-1]){
   const changed=bytes.slice();changed[i]^=1;
   assert(!nwHistoryMatchesBytes(pair,side,changed,nwCreateStructureMeter()));
  }
 }
 assert.throws(()=>nwHistoryMatchesBytes({...pair},0,before,nwCreateStructureMeter()),/private history/);
 assert.throws(()=>nwHistoryMatchesBytes(pair,2,before,nwCreateStructureMeter()),/private history/);
});

test('Royal Reflex translated integer rings retain winding, envelope and topology checks within a single meter',async()=>{
 const {nwCreateStructureMeter,nwBeginInfrastructureStructure,nwReflexActive}=await import('../src/native/engine/world-structure.js');
 const {nwAccelerationRing}=await import('../src/native/engine/world-geometry.js');
 const m=nwCreateStructureMeter(),close=nwBeginInfrastructureStructure(m,true);
 const outcome=(ring,sign,meter)=>{
  try{nwAccelerationRing(ring,sign,meter);return 'valid';}catch(e){return e.message;}
 };
 try{
  for(const coords of [
   [[0,0],[5,0],[1,4]],[[0,0],[8,0],[8,6],[0,6]],
   [[0,0],[6,0],[2,2],[6,4],[0,4]],[[0,0],[8,6],[8,0],[0,6]],
   [[0,0],[8,0],[8,0],[0,6]],[[0,0],[0.001,0],[8,6],[0,6]]
  ])for(const dx of [0,-33,99999,30,0.25])for(const sign of [1,-1]){
   const ring=coords.map(([x,y])=>({x:x+dx,y}));
   assert.equal(outcome(ring,sign,m),outcome(ring,sign,nwCreateStructureMeter()));
  }
 }finally{close();}
 assert(!nwReflexActive(m));
});

test('Royal Reflex sparse 2K copy leaves one quarter of Apply available and preserves allocation on replay',async()=>{
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const {functionalAssets2kInput}=await import('../scripts/development/royal-functional-assets-2k.mjs');
 const {buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs');
 const {document}=functionalAssets2kInput('sparse');
 const {requests}=buildUnitedCityDocument(256,{columns:16,capacityAudit:true});
 const h=nwCreateEditorHost({now:()=>document.savedAt});
 h.open(Buffer.from(JSON.stringify(document)));
 const baseline=h.view().document.project;
 const refused=h.previewReplication(requests.copy);
 assert.throws(()=>h.applyMove(refused,[]),/consent/);
 assert.equal(h.view().document.project,baseline);
 assert.equal(h.history().undo,0);
 const review=h.previewReplication(requests.copy);
 h.applyMove(review,review.effects.map(e=>e.id));
 const work=h.attemptWork().apply;
 assert.equal(work.limit,4000000);
 assert(work.success&&work.spent<=3000000);
 const after=h.view().document.project;
 assert(after.world.entities.length>baseline.world.entities.length);
 h.undo();
 assert.deepEqual(h.view().document.project.world.allocation,after.world.allocation);
 assert.deepEqual(h.view().document.project.world.entities,baseline.world.entities);
 assert.deepEqual(h.view().document.project.world.relations,baseline.world.relations);
 h.redo();assert.deepEqual(h.view().document.project,after);
});
