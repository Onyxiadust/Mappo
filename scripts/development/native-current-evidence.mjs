import {recordNativeBrowser, verifyNativeRuntime} from './native-browser-runtime.mjs';
import {SUPPORTED_BROWSERS, completedBrowserRow} from './native-browser-policy.mjs';
import {referenceProperties,referenceAdmission} from './property-reference.mjs';
import {resolve} from 'node:path';
import {proveTerrainGestures,terrainParts} from './royal-elevation-browser.mjs';
import {qualifyFoundingBrowser,verifyFoundingReceipt} from './royal-world-village-browser.mjs';
import {qualifyRegionalBrowser,verifyRegionalReceipt} from './royal-world-region-browser.mjs';
import {qualifyHighwayBrowser,verifyHighwayReceipt} from './royal-world-highways-browser.mjs';
import {qualifyStreetBrowser,verifyStreetReceipt} from './royal-world-streets-browser.mjs';
import {qualifyParcelBrowser,verifyParcelReceipt} from './royal-world-parcels-browser.mjs';
import {qualifyStudioBrowser,verifyStudioReceipt} from './royal-world-studio-browser.mjs';
import {qualifySculptBrowser,verifySculptReceipt} from './royal-world-sculpt-browser.mjs';
import {qualifyWildBrowser,verifyWildReceipt} from './royal-world-wild-browser.mjs';
import {qualifyCivilBrowser,verifyCivilReceipt} from './royal-world-civil-browser.mjs';
import {qualifyKingdomBrowser,verifyKingdomReceipt} from './royal-world-kingdom-browser.mjs';
import {qualifyPropertiesBrowser,verifyPropertiesReceipt} from './royal-world-properties-browser.mjs';
import {qualifyPopulatedBrowser,verifyPopulatedReceipt} from './royal-world-populated-browser.mjs';
import {qualifyBuildingsBrowser,verifyBuildingsReceipt} from './royal-world-buildings-browser.mjs';
import {qualifyDivideBrowser,verifyDivideReceipt} from './royal-world-divide-browser.mjs';
import {qualifyDensityBrowser,verifyDensityReceipt} from './royal-world-density-browser.mjs';
import {qualifySurveyBrowser,verifySurveyReceipt} from './royal-world-survey-browser.mjs';
import {qualifyWaterwaysBrowser,verifyWaterwaysReceipt} from './royal-waterways-browser.mjs';
import {qualifyDelugeBrowser,verifyDelugeReceipt} from './royal-deluge-browser.mjs';
import {qualifyParity,verifyParityReceipt} from './royal-stewardship-rs07-browser.mjs';
import {currentBlockerInput,currentBlockerIdentity} from './native-current-references.mjs';
import {canvasAssignments,canvasLane,canvasTimingName,verifyScheduledFiles} from './royal-express-schedule.mjs';
import {browserClock,publishBrowserSummary} from './royal-express-timing.mjs';
import {qualifyRcv09c3a,verifyRcv09c3a,rcv09c3aIdentity,RCV09C3A_GROUPS} from './royal-canvas-rcv09c3a.mjs';
import {qualifyRcv09d,verifyRcv09d,rcv09dIdentity,RCV09D_GROUPS} from './royal-canvas-rcv09d.mjs';
import {qualifyRcv09b4,verifyRcv09b4,rcv09b4Identity,RCV09B4_GROUPS} from './royal-canvas-rcv09b4.mjs';
import {qualifyRcv09b3,verifyRcv09b3,rcv09b3Identity,RCV09B3_GROUPS} from './royal-canvas-rcv09b3.mjs';
import {qualifyRcv09b2,verifyRcv09b2,rcv09b2Identity,RCV09B2_GROUPS} from './royal-canvas-rcv09b2.mjs';
import {qualifyRcv09c2,verifyRcv09c2,rcv09c2Identity,RCV09C2_GROUPS} from './royal-canvas-rcv09c2.mjs';
import {qualifyRcv09c1,verifyRcv09c1,rcv09c1Identity,RCV09C1_GROUPS} from './royal-canvas-rcv09c1.mjs';
import {qualifyRcv09b1,verifyRcv09b1,rcv09b1Identity,RCV09B1_GROUPS} from './royal-canvas-rcv09b1.mjs';
import {qualifyRcv09a,verifyRcv09a,rcv09aIdentity,RCV09A_GROUPS} from './royal-canvas-rcv09a.mjs';
import {qualifyRcv08e,verifyRcv08e,rcv08eIdentity,RCV08E_GROUPS} from './royal-canvas-rcv08e.mjs';
import {qualifyRcv08d,verifyRcv08d,rcv08dIdentity,RCV08D_GROUPS} from './royal-canvas-rcv08d.mjs';
import {qualifyRcv08c,verifyRcv08c,rcv08cIdentity,RCV08C_GROUPS} from './royal-canvas-rcv08c.mjs';
import {qualifyRcv08b,verifyRcv08b,rcv08bIdentity,RCV08B_GROUPS} from './royal-canvas-rcv08b.mjs';
import {rcv05RoadWitness,verifyRcv05Roads,rcv05Identity} from './royal-canvas-rcv05.mjs';
import {rcv07ScatterWitness,verifyRcv07Scatter,rcv07Identity} from './royal-canvas-rcv07.mjs';
import {rcv06RoofWitness,verifyRcv06Roof,rcv06Identity} from './royal-canvas-rcv06.mjs';
import {rcv04WaterWitness,verifyRcv04Water,rcv04Identity} from './royal-canvas-rcv04.mjs';
import {rcv03GroundWitness,verifyRcv03Ground,rcv03Identity} from './royal-canvas-rcv03.mjs';
import {rcv02WorkflowWitness,rcv02WitnessIdentity,verifyRcv02WorkflowWitness} from './royal-canvas-rcv02-evidence.mjs';
import {writeRp10Report} from './royal-palette-rp10-report.mjs';
import {RP10_LANES,qualifyRp10Primary,verifyRp10Primary,rp10ProducerIdentity} from './royal-palette-rp10-browser.mjs';
import {qualifyRp10Supplement,verifyRp10Supplement} from './royal-palette-rp10-supplement.mjs';
import {rp10Fixture} from './royal-palette-rp10-fixture.mjs';
import {qualifyCreatorHandbook,verifyCreatorReceipt,creatorBrowserIdentity,qualifyPaletteBrowser,qualifyPaletteDesk,qualifyPaletteTapestry,qualifyPaintedGround,qualifyLivingBrush,qualifyDressedHighways,qualifyPaintedWaters,qualifyStyleExchange,verifyStyleExchangeReceipt,verifyPaintedWatersReceipt,paintedWatersIdentity,verifyDressedHighwaysReceipt,dressedHighwaysIdentity,verifyPaintedGroundReceipt,verifyLivingBrushReceipt,verifyPaletteReceipt,verifyPaletteDeskReceipt,verifyPaletteTapestryReceipt,paletteBrowserIdentity,paletteTapestryIdentity} from './royal-palette-browser.mjs';
import {IMAGERY_2K_LANES,qualifyImagery2kBrowser,verifyImagery2kReceipt,imagery2kIdentity,qualifyPortableBrowser,verifyPortableReceipt,portableBrowserIdentity,qualifyIllustratedBrowser,verifyIllustratedReceipt,illustratedBrowserIdentity,qualifyArtworkBrowser,verifyArtworkReceipt,artworkBrowserIdentity,qualifyImageryBrowser,verifyImageryReceipt,imageryBrowserIdentity} from './royal-imagery-browser.mjs';
import {qualifyFunctional2kBrowser,verifyFunctional2kReceipt,functional2kIdentity} from './royal-functional-assets-2k-browser.mjs';
import {qualifyAssetsBrowser,verifyAssetsBrowserReceipt,assetsBrowserIdentity} from './royal-assets-browser.mjs';
import {qualifyBridgeMatrixBrowser,verifyBridgeMatrixBrowserReceipt,bridgeMatrixBrowserIdentity} from './royal-bridge-matrix-browser.mjs';
import {qualifyWaterUsabilityBrowser,verifyWaterUsabilityReceipt,waterUsabilityInputs} from './royal-water-usability-browser.mjs';
import {qualifyWaters2kBrowser,verifyWaters2kReceipt,waters2kInputs} from './royal-waters-2k-browser.mjs';
import {qualifyWetJunctionBrowser,verifyWetJunctionReceipt,wetJunctionInputs} from './royal-wet-junctions-browser.mjs';
import {qualifyWatersLifecycleBrowser,verifyWatersLifecycleReceipt,watersLifecycleInputs} from './royal-waters-lifecycle-browser.mjs';
import {qualifyGroupBridgeBrowser,verifyGroupBridgeReceipt,groupBridgeInputs} from './royal-group-bridge-browser.mjs';
import {qualifyUsefulDiagnosticsBrowser,verifyUsefulDiagnosticsReceipt,usefulDiagnosticsInputs} from './royal-useful-diagnostics-browser.mjs';
import {qualifyWaterMovementBrowser,verifyWaterMovementReceipt,waterMovementInputs} from './royal-water-movement-browser.mjs';
import {qualifyAutomaticBridgesBrowser,verifyAutomaticBridgesReceipt,automaticBridgesInputs} from './royal-automatic-bridges-browser.mjs';
import {qualifyBridgesBrowser,verifyBridgesReceipt,bridgesBrowserInputs} from './royal-bridges-browser.mjs';
import {qualifyWatersBrowser,verifyWatersReceipt,watersBrowserInputs} from './royal-waters-browser.mjs';
import {qualifyRoyalLawBrowser,verifyRoyalLawReceipt,lawBrowserInput} from './royal-law-browser.mjs';
import {runPlayabilityScenes,verifyPlayabilityWorkers,PLAYABILITY_SCENES} from './royal-playability-browser.mjs';
import {qualifyHandsOnBrowser,verifyHandsOnWorkers,handsOnInputIdentity} from './royal-hands-on-browser.mjs';
import {verifyRealityReceipt} from './royal-reality-browser.mjs';
import {qualifyResponsivenessBrowser,verifyResponsivenessReceipt} from './royal-responsiveness-browser.mjs';
import {qualifyFluencySession,verifyFluencySession} from './royal-fluency-browser.mjs';
// Complete current-engine evidence. Old E/contender browser work is retired.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {CURRENT_PROFILE,runCurrentPublicOperation,writeCurrentApiPreview,verifyCurrentApiPreview,qualifyCurrentApi,joinCurrentApi,verifyCurrentApiReceipt,currentMixedInput} from './native-current-browser.mjs';
import {verifyNativePreview,currentEngineInventory} from './native-playable.mjs';
import {verifyScoutWitnesses} from './native-browser-tiers.mjs';
import {verifyRotationWitnesses} from './native-browser-rotation.mjs';
import {breakthroughPublicRequest} from './royal-memory-baseline.mjs';
const BUDGET_F_KINDS=['sparse','mixed-road'];
const hash=s=>createHash('sha256').update(s).digest('hex');
const CORE_LANES=['scout','current-api-chromium','current-blockers-chromium'];
const lawChecks=Object.freeze({
 'law':qualifyRoyalLawBrowser,
 'waters':qualifyWatersBrowser,
 'bridges':qualifyBridgesBrowser,
 'automatic-bridges':qualifyAutomaticBridgesBrowser,
 'water-movement':qualifyWaterMovementBrowser,
 'useful-diagnostics':qualifyUsefulDiagnosticsBrowser,
 'group-bridge':qualifyGroupBridgeBrowser,
 'waters-lifecycle':qualifyWatersLifecycleBrowser,
 'wet-junctions':qualifyWetJunctionBrowser,
 'water-usability':qualifyWaterUsabilityBrowser,
 'assets':qualifyAssetsBrowser,
 'imagery':qualifyImageryBrowser,
 'artwork':qualifyArtworkBrowser,
 'illustrated':qualifyIllustratedBrowser,
 'portable':qualifyPortableBrowser,
 'palette':qualifyPaletteBrowser,
 'palette-desk':qualifyPaletteDesk,
 'palette-tapestry':qualifyPaletteTapestry,
 'painted-ground':qualifyPaintedGround,
 'living-brush':qualifyLivingBrush,
 'dressed-highways':qualifyDressedHighways,
 'painted-waters':qualifyPaintedWaters,
 'style-exchange':qualifyStyleExchange,
 'creator-handbook':qualifyCreatorHandbook,
 deluge:qualifyDelugeBrowser,
 waterways:qualifyWaterwaysBrowser,
 'world-survey':qualifySurveyBrowser,
 'world-village':qualifyFoundingBrowser,
 'world-region':qualifyRegionalBrowser,
 'world-highways':qualifyHighwayBrowser,
 'world-streets':qualifyStreetBrowser,
 'world-parcels':qualifyParcelBrowser,
 'world-studio':qualifyStudioBrowser,
 'world-sculpt':qualifySculptBrowser,
 'world-wild':qualifyWildBrowser,
 'world-civil':qualifyCivilBrowser,
 'world-kingdom':qualifyKingdomBrowser,
 'world-properties':qualifyPropertiesBrowser,
 'world-populated':qualifyPopulatedBrowser,
 'world-buildings':qualifyBuildingsBrowser,
 'world-divide':qualifyDivideBrowser,
 'world-density':qualifyDensityBrowser,
});
const terrainLanes=SUPPORTED_BROWSERS.flatMap(engine=>terrainParts.map(part=>'current-law-terrain-'+part+'-'+engine));
const lawLanes=SUPPORTED_BROWSERS.flatMap(engine=>Object.keys(lawChecks).slice(1).map(key=>'current-law-'+key+'-'+engine));
export const SESSION_LANES=Object.freeze(SUPPORTED_BROWSERS.flatMap(engine=>[...PLAYABILITY_SCENES.map(scene=>'current-playability-'+engine+'-'+scene),'current-law-'+engine]));
const isolatedLanes=[
 ...IMAGERY_2K_LANES.map(t=>t.lane),
 ...SUPPORTED_BROWSERS.flatMap(engine=>[
  ...['editing','base','matrix','waters','responsive','direct'].map(kind=>'current-'+kind+'-'+engine),
  ...['connected','sparse','irregular'].map(layout=>'current-functional-'+engine+'-'+layout)
 ]),
 ...new Set(canvasAssignments().map(t=>t.lane))
];
export function currentBrowserLanes(tier='scout'){if(tier==='grand')return ['chromium-core','chromium-large'];assert.equal(tier,'scout');return [...CORE_LANES,...SESSION_LANES,...RP10_LANES.map(r=>r.lane),'palette-rp10-chromium-supplement',...isolatedLanes,...lawLanes,...terrainLanes];}
export function verifyCurrentWorkerLanes(lanes){assert.deepEqual([...lanes].sort(),currentBrowserLanes().sort());return true;}
export {currentBlockerInput,currentBlockerIdentity} from './native-current-references.mjs';
export function verifyCurrentBlockers(r,m,inputs){
 verifyFluencySession(r.fluency);
 const {rows,proofs,replays}=r.fluency;
 assert([r.fluency,...rows,...proofs,...replays].every(completedBrowserRow),'Incomplete fluency evidence');
 assert.equal(r.fluency.inputSha256,m.baseInputSha256);
 assert.equal(r.profile,CURRENT_PROFILE);
 assert(Array.isArray(r.rows)&&r.rows.length===2);
 assert.deepEqual(inputs.map(x=>x.kind),['sparse','mixed-road']);
 for(const [i,e]of inputs.entries()){
  assert(e.counts);
  verifyCurrentBlockerRow({...r,kind:e.kind,rows:[r.rows[i]]},{...m,referenceSha256:m.rollbackSha256},e);
 }
 return true;
}
export function verifyScoutSession(session){
 assert.equal(arguments.length,1,'Unexpected extra Scout session');
 assert.deepEqual(Object.keys(session).sort(),[
  'version','runtime','tier','mode','source','runId','attempt','manifest','results','representativeRotation',
 ].sort(),'Invalid Scout session fields');
 assert.equal(session.version,4);
 verifyNativeRuntime(session.runtime);
 assert.equal(session.tier,'scout');
 assert.equal(session.mode,'scout');
 assert.match(session.source,/^[0-9a-f]{40}$/);
 assert.equal(session.manifest.source,session.source);
 assert.match(session.manifest.sha256,/^[0-9a-f]{64}$/);
 for(const field of ['runId','attempt'])assert.match(session[field],/^[1-9][0-9]*$/);
 verifyScoutWitnesses(session.results);
 verifyRotationWitnesses(session.representativeRotation,'scout');
 return session;
}
export function verifyCurrentWorkers(workers,manifest,identity,build,baseInputs,blockerInputs){assert.deepEqual(workers.map(w=>w.lane).sort(),[...CORE_LANES].sort());assert.equal(workers.length,CORE_LANES.length);const core=workers.find(w=>w.lane==='scout').payload;for(const k of ['source','runId','attempt'])assert.equal(core[k],identity[k]);assert.deepEqual(core.manifest,manifest);verifyScoutSession(core);assert.equal(build.sha256,manifest.sha256);assert.equal(build.active,true);assert.equal(build.profile,CURRENT_PROFILE);for(const engine of SUPPORTED_BROWSERS){verifyCurrentApiReceipt(workers.find(w=>w.lane==='current-api-'+engine).payload,{...build,...identity,...baseInputs,engine});verifyRealityReceipt(workers.find(w=>w.lane==='current-api-'+engine).reality,{...identity,engine,sha256:build.sha256,inputSha256:baseInputs.baseInputSha256});verifyResponsivenessReceipt(workers.find(w=>w.lane==='current-api-'+engine).responsiveness,{...identity,engine,candidateSha256:build.sha256,baselineSha256:'b8845eae9fc04ec467f633671d46529b9e2362c94bfc3fc066657b540a3be9d4',inputSha256:baseInputs.baseInputSha256});verifyCurrentBlockers(workers.find(w=>w.lane==='current-blockers-'+engine).payload,{...build,...identity,...baseInputs,engine},blockerInputs);}return core;}
export async function combineCurrentWorkflow(directory,identity,values){const {readdir}=await import('node:fs/promises');const expected=currentBrowserLanes(),prefix='successor-browser-'+identity.runId+'-'+identity.attempt+'-',dirs=await readdir(directory);assert(dirs.every(d=>d.startsWith(prefix)));verifyCurrentWorkerLanes(dirs.map(d=>d.slice(prefix.length)));
 const scheduledFiles=[];
 for(const lane of expected){
  for(const file of await readdir(resolve(directory,prefix+lane)))scheduledFiles.push({lane,file});
 }
 verifyScheduledFiles(scheduledFiles,IMAGERY_2K_LANES);
 const verificationStart=performance.now();
 const manifest=await verifyNativePreview(),workers=[];
 const folder=lane=>resolve(directory,prefix+lane);
 const receipt=async(lane,file)=>JSON.parse(await readFile(resolve(folder(lane),file)));
 const canonical='artifacts/native-preview';
 assert.equal(manifest.source,identity.source);
 const files=['manifest.json','current-engine.json','mappo-new-world.html'];
 const reference=await Promise.all(files.map(name=>readFile(resolve(canonical,name))));
 for(const lane of expected){
  for(const [i,file] of files.entries()){
   assert((await readFile(resolve(folder(lane),file))).equals(reference[i]),'Different '+file+' on '+lane);
  }
 }
 const coreFile='browser-scout-evidence.json';
 workers.push({lane:'scout',payload:await receipt('scout',coreFile)});
 let build=null;
 for(const engine of SUPPORTED_BROWSERS){
  const api='current-api-'+engine,baseLane='current-base-'+engine,blockers='current-blockers-'+engine;
  for(const lane of [api,baseLane,blockers]){
   const m=await verifyCurrentApiPreview(folder(lane),identity.source);
   if(build)assert.deepEqual(m,build);else build=m;
  }
  const file='current-f-'+engine+'.json';
  workers.push({lane:api,payload:joinCurrentApi(await receipt(baseLane,file),await receipt(api,file)),
   reality:await receipt('scout','reality-'+engine+'.json'),
   responsiveness:await receipt('current-responsive-'+engine,'responsiveness-'+engine+'.json')});
  workers.push({lane:blockers,payload:await receipt(blockers,blockers+'.json')});
 }
 const {buildUnitedCityDocument}=await import('./royal-connected-fixture.mjs'),base=buildUnitedCityDocument(256,{columns:4,capacityAudit:true});const gestures=[];for(const engine of SUPPORTED_BROWSERS)for(const part of ['direct','editing']){const lane='current-'+part+'-'+engine;gestures.push(JSON.parse(await readFile(resolve(directory,prefix+lane,'hands-on-'+engine+'-'+part+'.json'))));}const inputsHandsOn=await handsOnInputIdentity();verifyHandsOnWorkers(gestures,manifest,identity,inputsHandsOn);
 const playability=[];for(const engine of SUPPORTED_BROWSERS)for(const scene of PLAYABILITY_SCENES){const lane='current-playability-'+engine+'-'+scene;playability.push(JSON.parse(await readFile(resolve(directory,prefix+lane,'playability-'+engine+'-'+scene+'.json'))));}verifyPlayabilityWorkers(playability,manifest,identity,inputsHandsOn);
const lawInput=lawBrowserInput();for(const engine of SUPPORTED_BROWSERS){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-law-'+engine+'.json')));verifyRoyalLawReceipt(receipt,{...identity,sha256:manifest.sha256,engine,inputSha256:lawInput.inputSha256});}
const watersInput=watersBrowserInputs();for(const engine of SUPPORTED_BROWSERS)verifyWatersReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-waters-'+engine,'royal-waters-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:watersInput.inputSha256});
for(const engine of SUPPORTED_BROWSERS)for(const part of terrainParts){
 const stem='terrain-'+part+'-'+engine;
 const proof=await receipt('current-law-'+stem,stem+'.json');
 assert.deepEqual(proof,{source:identity.source,sha256:manifest.sha256,runId:identity.runId,attempt:identity.attempt,engine,part,passed:true,inputSha256:watersInput.inputSha256});
}
const bridgesInput=bridgesBrowserInputs();for(const engine of SUPPORTED_BROWSERS)verifyBridgesReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-bridges-'+engine,'royal-bridges-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:bridgesInput.inputSha256});
for(const engine of SUPPORTED_BROWSERS)verifyAutomaticBridgesReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-automatic-bridges-'+engine,'royal-automatic-bridges-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:automaticBridgesInputs().inputSha256});
for(const engine of SUPPORTED_BROWSERS)verifyWaterMovementReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-water-movement-'+engine,'royal-water-movement-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:waterMovementInputs().inputSha256});
for(const engine of SUPPORTED_BROWSERS)verifyUsefulDiagnosticsReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-useful-diagnostics-'+engine,'royal-useful-diagnostics-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:usefulDiagnosticsInputs({closedStub:true}).inputSha256});
for(const engine of SUPPORTED_BROWSERS)verifyGroupBridgeReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-group-bridge-'+engine,'royal-group-bridge-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:groupBridgeInputs().inputSha256});
for(const engine of SUPPORTED_BROWSERS)verifyWatersLifecycleReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-waters-lifecycle-'+engine,'royal-waters-lifecycle-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:watersLifecycleInputs().inputSha256});
for(const engine of SUPPORTED_BROWSERS)verifyWetJunctionReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-wet-junctions-'+engine,'royal-wet-junctions-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:wetJunctionInputs().inputSha256});
const waters2k=waters2kInputs();for(const engine of SUPPORTED_BROWSERS)verifyWaters2kReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-waters-'+engine,'royal-waters-2k-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:waters2k.inputSha256});
for(const engine of SUPPORTED_BROWSERS)verifyWaterUsabilityReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-water-usability-'+engine,'royal-water-usability-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:waterUsabilityInputs().inputSha256});
for(const engine of SUPPORTED_BROWSERS)verifyBridgeMatrixBrowserReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-matrix-'+engine,'bridge-lifecycle-matrix-'+engine+'.json'))),{...identity,...bridgeMatrixBrowserIdentity(),sha256:manifest.sha256,engine});
for(const engine of SUPPORTED_BROWSERS)verifyAssetsBrowserReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-assets-'+engine,'royal-assets-'+engine+'.json'))),{...identity,...assetsBrowserIdentity(),sha256:manifest.sha256,engine});
const portableIdentity=await portableBrowserIdentity();for(const engine of SUPPORTED_BROWSERS)verifyPortableReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-portable-'+engine,'royal-portable-'+engine+'.json'))),{...identity,...portableIdentity,sha256:manifest.sha256,engine});
const illustratedIdentity=await illustratedBrowserIdentity();for(const engine of SUPPORTED_BROWSERS)verifyIllustratedReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-illustrated-'+engine,'royal-illustrated-'+engine+'.json'))),{...identity,...illustratedIdentity,sha256:manifest.sha256,engine});
for(const engine of SUPPORTED_BROWSERS)verifyArtworkReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-artwork-'+engine,'royal-artwork-'+engine+'.json'))),{...identity,...artworkBrowserIdentity(),sha256:manifest.sha256,engine});
for(const engine of SUPPORTED_BROWSERS)verifyImageryReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-imagery-'+engine,'royal-imagery-'+engine+'.json'))),{...identity,...imageryBrowserIdentity(),sha256:manifest.sha256,engine});
const functionalIdentity=functional2kIdentity();
for(const engine of SUPPORTED_BROWSERS)for(const layout of ['connected','sparse','irregular'])verifyFunctional2kReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-functional-'+engine+'-'+layout,'royal-functional-assets-2k-'+engine+'-'+layout+'.json'))),{...identity,...functionalIdentity,sha256:manifest.sha256,engine,layouts:[layout]});
const imageryIdentity=imagery2kIdentity();
for(const {lane,engine,layout}of IMAGERY_2K_LANES)verifyImagery2kReceipt(JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-imagery-2k-'+engine+'-'+layout+'.json'))),{...identity,...imageryIdentity,sha256:manifest.sha256,engine,layouts:[layout]});
const paletteIdentity=await paletteBrowserIdentity();
for(const engine of SUPPORTED_BROWSERS){
 const expected={...identity,...paletteIdentity,sha256:manifest.sha256,engine};
 verifyPaletteReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-palette-'+engine,'royal-palette-'+engine+'.json'))),expected);
 verifyPaletteDeskReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-palette-desk-'+engine,'royal-palette-desk-'+engine+'.json'))),expected);
 verifyPaletteTapestryReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-palette-tapestry-'+engine,'royal-palette-tapestry-'+engine+'.json'))),{...expected,...paletteTapestryIdentity()});
 verifyPaintedGroundReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-painted-ground-'+engine,'royal-painted-ground-'+engine+'.json'))),{...expected,...paletteTapestryIdentity()});
 verifyLivingBrushReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-living-brush-'+engine,'royal-living-brush-'+engine+'.json'))),{...expected,...paletteTapestryIdentity()});
 verifyDressedHighwaysReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-dressed-highways-'+engine,'royal-dressed-highways-'+engine+'.json'))),{...expected,...dressedHighwaysIdentity()});
 verifyPaintedWatersReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-painted-waters-'+engine,'royal-painted-waters-'+engine+'.json'))),{...expected,...paintedWatersIdentity()});
 verifyStyleExchangeReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-style-exchange-'+engine,'royal-style-exchange-'+engine+'.json'))),expected);
 verifyCreatorReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-creator-handbook-'+engine,'royal-creator-handbook-'+engine+'.json'))),{...expected,...await creatorBrowserIdentity()});
 verifyDelugeReceipt(await receipt('current-law-deluge-'+engine,'deluge-'+engine+'.json'),expected);
 verifyWaterwaysReceipt(await receipt('current-law-waterways-'+engine,'waterways-'+engine+'.json'),expected);
 verifySurveyReceipt(await receipt('current-law-world-survey-'+engine,'world-survey-'+engine+'.json'),expected);
 verifyFoundingReceipt(await receipt('current-law-world-village-'+engine,'world-village-'+engine+'.json'),expected);
 verifyRegionalReceipt(await receipt('current-law-world-region-'+engine,'world-region-'+engine+'.json'),expected);
 verifyHighwayReceipt(await receipt('current-law-world-highways-'+engine,'world-highways-'+engine+'.json'),expected);
 verifyStreetReceipt(await receipt('current-law-world-streets-'+engine,'world-streets-'+engine+'.json'),expected);
 verifyParcelReceipt(await receipt('current-law-world-parcels-'+engine,'world-parcels-'+engine+'.json'),expected);
 verifyStudioReceipt(await receipt('current-law-world-studio-'+engine,'world-studio-'+engine+'.json'),expected);
 verifySculptReceipt(await receipt('current-law-world-sculpt-'+engine,'world-sculpt-'+engine+'.json'),expected);
 verifyWildReceipt(await receipt('current-law-world-wild-'+engine,'world-wild-'+engine+'.json'),expected);
 verifyCivilReceipt(await receipt('current-law-world-civil-'+engine,'world-civil-'+engine+'.json'),expected);
 verifyKingdomReceipt(await receipt('current-law-world-kingdom-'+engine,'world-kingdom-'+engine+'.json'),expected);
 verifyPropertiesReceipt(await receipt('current-law-world-properties-'+engine,'world-properties-'+engine+'.json'),expected);
 verifyPopulatedReceipt(await receipt('current-law-world-populated-'+engine,'world-populated-'+engine+'.json'),expected);
 verifyBuildingsReceipt(await receipt('current-law-world-buildings-'+engine,'world-buildings-'+engine+'.json'),expected);
 verifyDivideReceipt(await receipt('current-law-world-divide-'+engine,'world-divide-'+engine+'.json'),expected);
 verifyDensityReceipt(await receipt('current-law-world-density-'+engine,'world-density-'+engine+'.json'),expected);
}
 const canvasIdentity=await rcv02WitnessIdentity();for(const engine of SUPPORTED_BROWSERS){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv02-'+engine+'.json')));verifyRcv02WorkflowWitness(receipt,{...manifest,...identity,...canvasIdentity,engine});}
 const roadsIdentity=await rcv05Identity();for(const engine of SUPPORTED_BROWSERS){const receipt=JSON.parse(await readFile(resolve(directory,prefix+canvasLane('05',engine,'api'),'royal-canvas-rcv05-'+engine+'.json')));verifyRcv05Roads(receipt,{...manifest,...identity,engine,...roadsIdentity});}
 const scatterIdentity=await rcv07Identity();for(const engine of SUPPORTED_BROWSERS){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv07-'+engine+'.json')));verifyRcv07Scatter(receipt,{...manifest,...identity,engine,...scatterIdentity});}
 const roofIdentity=await rcv06Identity();for(const engine of SUPPORTED_BROWSERS){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv06-'+engine+'.json')));verifyRcv06Roof(receipt,{...manifest,...identity,engine,...roofIdentity});}
 const waterIdentity=await rcv04Identity();for(const engine of SUPPORTED_BROWSERS){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv04-'+engine+'.json')));verifyRcv04Water(receipt,{...manifest,...identity,engine,...waterIdentity});}
 const earthIdentity=await rcv03Identity();for(const engine of SUPPORTED_BROWSERS){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv03-'+engine+'.json')));verifyRcv03Ground(receipt,{...manifest,...identity,engine,...earthIdentity});}
 const rp10Inputs=new Map(RP10_LANES.map(r=>r.scene).filter((s,i,a)=>a.indexOf(s)===i).map(scene=>[scene,rp10Fixture(scene).inputSha256]));
 const rp10Producer=await rp10ProducerIdentity(),rp10Primary=[],rp10Supplements=[];
 for(const row of RP10_LANES){const receipt=JSON.parse(await readFile(resolve(directory,prefix+row.lane,'royal-palette-rp10-'+row.engine+'-'+row.scene+'.json')));verifyRp10Primary(receipt,{...manifest,...identity,...rp10Producer,engine:row.engine,scene:row.scene,inputSha256:rp10Inputs.get(row.scene)});rp10Primary.push(receipt);}
 for(const engine of SUPPORTED_BROWSERS){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'palette-rp10-'+engine+'-supplement','royal-palette-rp10-supplement-'+engine+'.json')));verifyRp10Supplement(receipt,{...manifest,...identity,engine});rp10Supplements.push(receipt);}await writeRp10Report(rp10Primary,rp10Supplements,identity);
 const canvas08bIdentity=await rcv08bIdentity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV08B_GROUPS)){const lane=canvasLane('08b',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv08b-'+engine+'-'+group+'.json')));verifyRcv08b(receipt,{...manifest,...identity,...canvas08bIdentity,engine,group});}
 const catalogueIdentity=await rcv08cIdentity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV08C_GROUPS)){const lane=canvasLane('08c',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv08c-'+engine+'-'+group+'.json')));verifyRcv08c(receipt,{...manifest,...identity,...catalogueIdentity,engine,group});}
 const matchingIdentity=await rcv08dIdentity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV08D_GROUPS)){const lane=canvasLane('08d',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv08d-'+engine+'-'+group+'.json')));verifyRcv08d(receipt,{...manifest,...identity,...matchingIdentity,engine,group});}
 const bulkIdentity=await rcv08eIdentity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV08E_GROUPS)){const lane=canvasLane('08e',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv08e-'+engine+'-'+group+'.json')));verifyRcv08e(receipt,{...manifest,...identity,...bulkIdentity,engine,group});}
 const galleryIdentity=await rcv09aIdentity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV09A_GROUPS)){const lane=canvasLane('09a',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09a-'+engine+'-'+group+'.json')));verifyRcv09a(receipt,{...manifest,...identity,...galleryIdentity,engine,group});}
 const presetIdentity=await rcv09b1Identity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV09B1_GROUPS)){const lane=canvasLane('09b1',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09b1-'+engine+'-'+group+'.json')));verifyRcv09b1(receipt,{...manifest,...identity,...presetIdentity,engine,group});}
 const trackingIdentity=await rcv09c1Identity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV09C1_GROUPS)){const lane=canvasLane('09c1',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09c1-'+engine+'-'+group+'.json')));verifyRcv09c1(receipt,{...manifest,...identity,...trackingIdentity,engine,group});}
 const artworkTrackingIdentity=await rcv09c2Identity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV09C2_GROUPS)){const lane=canvasLane('09c2',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09c2-'+engine+'-'+group+'.json')));verifyRcv09c2(receipt,{...manifest,...identity,...artworkTrackingIdentity,engine,group});}
 const themeIdentity=await rcv09b2Identity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV09B2_GROUPS)){const lane=canvasLane('09b2',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09b2-'+engine+'-'+group+'.json')));verifyRcv09b2(receipt,{...manifest,...identity,...themeIdentity,engine,group});}
 const scatterPresetIdentity=await rcv09b3Identity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV09B3_GROUPS)){const lane=canvasLane('09b3',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09b3-'+engine+'-'+group+'.json')));verifyRcv09b3(receipt,{...manifest,...identity,...scatterPresetIdentity,engine,group});}
 const scatterThemeIdentity=await rcv09b4Identity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV09B4_GROUPS)){const lane=canvasLane('09b4',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09b4-'+engine+'-'+group+'.json')));verifyRcv09b4(receipt,{...manifest,...identity,...scatterThemeIdentity,engine,group});}
 const themeUpdateIdentity=await rcv09c3aIdentity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV09C3A_GROUPS)){const lane=canvasLane('09c3a',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09c3a-'+engine+'-'+group+'.json')));verifyRcv09c3a(receipt,{...manifest,...identity,...themeUpdateIdentity,engine,group});}
 const creatorGalleryIdentity=await rcv09dIdentity();for(const engine of SUPPORTED_BROWSERS)for(const group of Object.keys(RCV09D_GROUPS)){const lane=canvasLane('09d',engine,group),receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09d-'+engine+'-'+group+'.json')));verifyRcv09d(receipt,{...manifest,...identity,...creatorGalleryIdentity,engine,group});}
 const [mixed,inputs]=values;
 const baseInputs={baseInputSha256:hash(JSON.stringify(base.document)),...mixed};
 for(const engine of SUPPORTED_BROWSERS){
  const path=resolve(directory,prefix+'current-api-'+engine,'rs07-parity-'+engine+'.json');
  await verifyParityReceipt(JSON.parse(await readFile(path)),{engine,source:identity.source,sha256:manifest.sha256,runId:identity.runId,attempt:identity.attempt});
 }
 const core=verifyCurrentWorkers(workers,manifest,identity,build,baseInputs,inputs);
 publishBrowserSummary(directory,prefix,expected,{...identity,sha256:manifest.sha256});
 await writeFile('artifacts/native-preview/browser-scout-evidence.json',JSON.stringify(core,null,2)+'\n');console.log('CURRENT_F_COMBINED '+JSON.stringify({...identity,sha256:manifest.sha256,active:true,workers:expected.length,apiPerEngine:30,mixedPerEngine:2,controlsPerEngine:2,blockersPerEngine:2}));console.log('RE04_VERIFICATION '+JSON.stringify({durationMs:Math.round(performance.now()-verificationStart)}));return core;

}
export async function runCurrentWorker(lane){
 assert(currentBrowserLanes().includes(lane)&&!lane.startsWith('scout'));assert.equal(process.env.MAPPO_BROWSER_LANE,lane);
 const {inspectPushRoute}=await import('./native-push-routing.mjs');assert.equal(inspectPushRoute().mode,'complete');
 const clock=browserClock(lane,await verifyNativePreview());
 let passed=false;
 try{
  const result=await executeCurrentWorker(lane,clock.measure);
  passed=true;
  return result;
 }finally{clock.publish(passed);}
}

const canvasChecks={
 '08b':qualifyRcv08b,'08c':qualifyRcv08c,'08d':qualifyRcv08d,'08e':qualifyRcv08e,
 '09a':qualifyRcv09a,'09b1':qualifyRcv09b1,'09c1':qualifyRcv09c1,'09c2':qualifyRcv09c2,
 '09b2':qualifyRcv09b2,'09b3':qualifyRcv09b3,'09b4':qualifyRcv09b4,'09c3a':qualifyRcv09c3a, '09d':qualifyRcv09d
};

async function runCanvasGroups(lane,browser,engine,directory,measure){
 for(const task of canvasAssignments().filter(t=>t.lane===lane)){
  assert.equal(task.engine,engine);
  if(task.id==='05'){
   await measure(canvasTimingName(task),engine,()=>rcv05RoadWitness(browser,engine,directory));
  }else{
   const check=canvasChecks[task.id];
   assert.equal(check.name,'qualifyRcv'+task.id);
   await measure(canvasTimingName(task),engine,()=>check(browser,engine,task.group,directory));
  }
 }
}

async function executeCurrentWorker(lane,measure){
 // Reconstruct the long deterministic prefix before any browser timer starts.
 const {chromium}=await import('playwright'),dir=new URL('../../artifacts/native-preview/',import.meta.url),directory=fileURLToPath(dir);
 async function launch(engine){
  assert(SUPPORTED_BROWSERS.includes(engine),lane);
  const browser=await chromium.launch({headless:true});
  try{
   recordNativeBrowser(dir,browser,'browser:'+lane);
   return browser;
  }catch(error){await browser.close();throw error;}
 }
 if(isolatedLanes.includes(lane)){
  const fresh=async(engine,run)=>{
   const browser=await launch(engine);
   try{return await run(browser);}finally{await browser.close();}
  };
  if(lane.startsWith('current-base-')){
   const engine=lane.slice('current-base-'.length);
   return fresh(engine,b=>measure('qualifyCurrentApiBase',engine,()=>qualifyCurrentApi(b,engine,dir,null,null,'base')));
  }
  if(lane.startsWith('current-matrix-')){
   const engine=lane.slice('current-matrix-'.length);
   return fresh(engine,b=>measure('qualifyBridgeMatrixBrowser',engine,()=>qualifyBridgeMatrixBrowser(b,engine,directory)));
  }
  const imagery=IMAGERY_2K_LANES.find(t=>t.lane===lane);
  if(imagery){
   const {engine,layout}=imagery;
   return fresh(engine,b=>measure('qualifyImagery2kBrowser',engine,()=>qualifyImagery2kBrowser(b,engine,directory,[layout])));
  }
  if(lane.startsWith('current-functional-')){
   const [,,engine,layout]=lane.split('-');
   return fresh(engine,b=>measure('qualifyFunctional2kBrowser',engine,()=>qualifyFunctional2kBrowser(b,engine,directory,[layout])));
  }
  const canvas=canvasAssignments().find(t=>t.lane===lane);
  if(canvas)return fresh(canvas.engine,b=>runCanvasGroups(lane,b,canvas.engine,directory,measure));
  const target=lane.split('-').at(-1);
  if(lane.startsWith('current-waters-'))return fresh(target,b=>measure('qualifyWaters2kBrowser',target,()=>qualifyWaters2kBrowser(b,target,directory)));
  if(lane.startsWith('current-responsive-'))return fresh(target,b=>measure('qualifyResponsivenessBrowser',target,()=>qualifyResponsivenessBrowser(b,target,directory)));
  if(lane.startsWith('current-direct-'))return fresh(target,b=>measure('qualifyHandsOnDirect',target,()=>qualifyHandsOnBrowser(b,target,directory,{part:'direct'})));
  assert(lane.startsWith('current-editing-'));
  const engine=lane.slice('current-editing-'.length);
  return fresh(engine,b=>measure('qualifyHandsOnBrowser',engine,()=>qualifyHandsOnBrowser(b,engine,directory,{part:'editing'})));
 }
 if(lane.startsWith('palette-rp10-')){
  const row=RP10_LANES.find(r=>r.lane===lane);
  const engine=row?.engine??(lane==='palette-rp10-chromium-supplement'?'chromium':null);
  assert(engine,'Unknown RP-10 worker');
  const browser=await launch(engine);
  let result;
  try{
   result=row
    ?await measure('qualifyRp10Primary',engine,()=>qualifyRp10Primary(browser,engine,row.scene,directory))
    :await measure('qualifyRp10Supplement',engine,()=>qualifyRp10Supplement(browser,engine,directory));
  }finally{await browser.close();}
  return result;
 }
 if(lane.startsWith('current-playability-')){
  const engine=lane.split('-')[2],scene=lane.slice(('current-playability-'+engine+'-').length);
  assert(PLAYABILITY_SCENES.includes(scene));
  return measure('runPlayabilityScenes',engine,()=>runPlayabilityScenes({launch:()=>launch(engine)},engine,[scene],directory));
 }
 const engine=lane.split('-').at(-1);
 assert(SUPPORTED_BROWSERS.includes(engine),lane);
 // Prepare the deterministic prefix before launching a browser; each cumulative
 // Playability/Law journey now owns an isolated job with the same timeout.
 const preparedMixed=lane.startsWith('current-api-')?await measure('currentMixedInput',engine,()=>currentMixedInput()):null;
 console.log('CURRENT_WORKER_FIXTURE_READY '+lane);
 const browser=await launch(engine);
 try{
  let result;
  if(terrainLanes.includes(lane)){
   const part=lane.slice('current-law-terrain-'.length,-engine.length-1);
   const {source,sha256}=await verifyNativePreview(directory),{empty,inputSha256}=watersBrowserInputs();
   await measure('terrain-'+part,engine,()=>proveTerrainGestures(browser,engine,directory,empty,part));
   const proof={source,sha256,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,engine,part,passed:true,inputSha256};
   await writeFile(resolve(directory,'terrain-'+part+'-'+engine+'.json'),JSON.stringify(proof));
   return proof;
  }
  if(lane.startsWith('current-law-')){
   const check=lawChecks[lane.slice('current-law-'.length,-engine.length-1)||'law'];
   assert(check,lane);
   result=await measure(check.name,engine,()=>check(browser,engine,directory));
  }
  else if(lane.startsWith('current-api-')){
   const manifest=await verifyNativePreview();
   await measure('qualifyParity',engine,()=>qualifyParity(browser,engine,directory,manifest));
   const r=await measure('qualifyCurrentApi',engine,()=>qualifyCurrentApi(browser,engine,dir,null,preparedMixed,'remaining'));
   await measure('rcv02WorkflowWitness',engine,()=>rcv02WorkflowWitness(browser,engine,directory));
   await measure('rcv03GroundWitness',engine,()=>rcv03GroundWitness(browser,engine,directory));
   await measure('rcv04WaterWitness',engine,()=>rcv04WaterWitness(browser,engine,directory));
   await measure('rcv06RoofWitness',engine,()=>rcv06RoofWitness(browser,engine,directory));
   await measure('rcv07ScatterWitness',engine,()=>rcv07ScatterWitness(browser,engine,directory));
   result=r;
  }
  else {const r=await measure('qualifyCurrentBlockers',engine,()=>qualifyCurrentBlockers(browser,engine,dir));
   result=r;
  }
  return result;
 }finally{await browser.close();}
}

export function verifyCurrentBlockerRow(r,m,e){
 assert(completedBrowserRow(r)&&Array.isArray(r.rows));
 assert(completedBrowserRow(r.rows[0])&&completedBrowserRow(r.rows[0].independent));
 assert(BUDGET_F_KINDS.includes(e.kind));assert.equal(e.prefix,e.kind==='mixed-road'?18:0);assert.equal(e.id,e.kind==='sparse'?'copy-functional':'road-width');assert.equal(e.layout,e.kind==='sparse'?'sparse':'mixed');
 assert(/^[a-f0-9]{40}$/.test(m.source));assert(/^[1-9][0-9]*$/.test(m.runId));assert(/^[1-9][0-9]*$/.test(m.attempt));assert(SUPPORTED_BROWSERS.includes(m.engine));for(const k of ['sha256','playableSha256','referenceSha256','inventorySha256'])assert(/^[a-f0-9]{64}$/.test(m[k]));assert.notEqual(m.sha256,m.referenceSha256);assert.equal(m.sha256,m.playableSha256);
 assert.equal(r.version,1);assert.equal(r.profile,CURRENT_PROFILE);for(const k of ['source','runId','attempt','engine'])assert.equal(r[k],m[k]);assert.equal(r.artifactSha256,m.sha256);for(const k of ['playableSha256','referenceSha256','inventorySha256'])assert.equal(r[k],m[k]);assert.equal(r.kind,e.kind);assert.equal(r.status,'passed');assert.equal(r.active,true);assert.equal(r.rectangles,false);assert.equal(r.offline,true);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);assert.equal(r.rows.length,1);
 assert(/^[a-f0-9]{64}$/.test(e.inputSha256));assert(/^e:[a-f0-9]{32}:[1-9][0-9]*$/.test(e.targetId));const x=r.rows[0];for(const k of ['kind','layout','id','inputSha256','targetId','prefix'])assert.equal(x[k],e[k]);assert.equal(x.status,'passed');if(e.counts!==undefined){assert.equal(e.counts.buildings,e.kind==='mixed-road'?2049:2048);assert(Number.isSafeInteger(e.counts.entities)&&e.counts.entities>=e.counts.buildings&&e.counts.entities<=9216);assert.deepEqual(x.counts,e.counts);}assert.equal(x.buildings,e.counts?.buildings??2048);for(const k of ['cancel','consent','stale','exactReplay','reopened'])assert.equal(x[k],true);assert(Number.isSafeInteger(x.archiveBytes)&&x.archiveBytes>0&&x.archiveBytes<=20971520);
 for(const [k,limit]of [['review',2000000],['apply',4000000]]){assert.equal(x.work[k].success,true);assert.equal(x.work[k].limit,limit);assert(Number.isSafeInteger(x.work[k].spent)&&x.work[k].spent>=0&&x.work[k].spent<=limit);}assert.equal(x.independent.status,'passed');assert.equal(x.independent.work.limit,6000000);assert(Number.isSafeInteger(x.independent.work.spent)&&x.independent.work.spent>=0&&x.independent.work.spent<=6000000);for(const k of ['firstReview','repeatReview','apply','undo','redo','save','reopen'])assert(Number.isFinite(x.times[k])&&x.times[k]>=0);return true;
}
function originalOracle(html){const anchor='\nnwMountPreview();\n})();',script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));assert.equal(script.split(anchor).length,2);return script.replace(anchor,()=>`\nglobalThis.__nwInactiveFOracle=bytes=>{const m=nwCreateStructureMeter(),token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);try{return {project:nwWithResearchRelationshipGrid(m,()=>(${referenceAdmission})(bytes,m,raw=>nwDecodeNativeDocument(raw,m),${referenceProperties})).document.project,work:{limit:6000000,...m.snapshot()}};}finally{scope.close();nwResetGeometryIndexContext(token);}};\n})();`);}
export async function qualifyCurrentBlockers(browser,engine,dir){
 assert(SUPPORTED_BROWSERS.includes(engine));
 const m=await writeCurrentApiPreview(fileURLToPath(dir)),oracle=originalOracle(await readFile(new URL('../../rollback/MappoStudio-before-F.html',import.meta.url),'utf8')),page=await browser.newPage({viewport:{width:2560,height:900},offline:true}),errors=[],network=[],inputs=[],r={version:1,source:m.source,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,engine,profile:CURRENT_PROFILE,active:true,rectangles:false,artifactSha256:m.sha256,playableSha256:m.playableSha256,referenceSha256:m.rollbackSha256,inventorySha256:m.inventorySha256,rows:[]};
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',q=>{if(/^https?:/.test(q.url()))network.push(q.url());});
 const phases={};
 const timed=async(name,run)=>{
  const start=performance.now();
  try{return await run();}finally{phases[name]=Math.round(performance.now()-start);}
 };
 try{
  await page.goto(new URL('current-f.html',dir).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  assert(await page.evaluate(()=>!window.__nwTwoKHost&&!window.__nwTwoKResearch));
  await page.addScriptTag({content:oracle});
  for(const kind of ['sparse','mixed-road']){
   const input=await timed(kind+'Input',()=>currentBlockerInput(kind)),meta=currentBlockerIdentity(input,kind);
   inputs.push(meta);
   await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),JSON.stringify(input.document));
   const counts=await page.evaluate(()=>{const es=window.Mappo.world.getSnapshot().project.world.entities;return {buildings:es.filter(e=>e.kind==='building').length,entities:es.length};});
   assert.deepEqual(counts,meta.counts);
   const row=await timed(kind+'Operation',()=>page.evaluate(async({spec,code})=>(0,eval)('('+code+')')(window.Mappo,spec,window.__nwInactiveFOracle),{spec:{...input.spec,publicRequest:breakthroughPublicRequest(input.spec)},code:runCurrentPublicOperation.toString()}));
   r.rows.push({...row,...meta,buildings:counts.buildings});
  }
  r.fluency=await timed('fluency',()=>qualifyFluencySession(page));
  Object.assign(r,{status:'passed',offline:true,errors,network});
  const {buildUnitedCityDocument}=await import('./royal-connected-fixture.mjs'),baseInputSha256=hash(JSON.stringify(buildUnitedCityDocument(256,{columns:4,capacityAudit:true}).document));
  verifyCurrentBlockers(r,{...m,baseInputSha256,engine,runId:r.runId,attempt:r.attempt},inputs);
  await writeFile(new URL('current-blockers-'+engine+'.json',dir),JSON.stringify(r,null,2)+'\n');
  console.log('CURRENT_F_BLOCKERS '+JSON.stringify(r));
 }catch(e){
  await writeFile(new URL('current-blockers-'+engine+'-failed.json',dir),JSON.stringify({...r,failure:String(e.message),errors,network},null,2)+'\n');
  throw e;
 }finally{
  console.log('RE16_BLOCKER_MS '+JSON.stringify({engine,phases}));
  await page.close();
 }
 await verifyCurrentApiPreview(fileURLToPath(dir));
 return r;
}
