// mount · preview-app.js
import {
  NW_ADMIN_LAYERS, NW_ARCHIVE_LIMITS, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_KEY, NW_LIMITS,
  NW_PREF_FIELDS, NW_PREF_KEYS, NW_SURVEY_LIMIT, NW_TERRAIN_ADMISSION, NW_TRANSLATION_MAX, NW_VERTEX_OPERATIONS,
  NwDiagnosticError, nwAdminBulk, nwAdminFilter, nwAdminFocus, nwAdminLayerPlan, nwAdminRelated,
  nwAngularReference, nwAngularSnap, nwAppearanceRoof, nwAppendBrushSample, nwAxisScaleGrip, nwBoundaryCorner,
  nwBoundaryDisplacement, nwBoundaryHandleLayout, nwBoundaryIntent, nwBoundarySide, nwBoxNativeCandidates,
  nwBridgeDecks, nwBridgeHandleLayout, nwBridgeWidthSample, nwBuildDiagnosticOverlay, nwBuildingAlignment,
  nwBuildingAngle, nwBuildingTargets, nwCanvasContext, nwCapacityIssue, nwCaptureClipboard, nwCharacterCapture, nwCharacterCount,
  nwCheckSettlementBoundary, nwClipboardState, nwComposePresentation, nwConstructRiverBanks, nwContextSelection,
  nwCornerIntent, nwCornerVisual, nwCreateApiPlayground, nwCreateAuthority, nwCreateEditorCommands,
  nwCreateEditorHost, nwCreateMapFrames, nwCreateNavigationBudget, nwCreatePresentation, nwCreatePublicApi,
  nwCreateRecoverySlot, nwCreateReplacementCoordinator, nwCreateSavedGroups, nwCreateStructureMeter,
  nwLedgerMeasure, nwCreateWorkbench, nwCursorTooltip, nwDiagnosticAdvice, nwDiagnosticIssues, nwDiagnosticRecordBounds,
  nwDiagnosticRecordLabel, nwDrawAreaHandles, nwDrawBuildingGuides, nwDrawDiagnosticOverlay, nwDrawFrontageGuide,
  nwDrawPaintStroke, nwDrawPlacementRoof, nwDrawSettlementBorders, nwDrawSnap, nwDrawSurvey, nwDrawTradeSigns,
  nwDrawVertexGuide, nwEditorConnectivityRequest, nwEditorHostWork, nwEditorRoutineGesture, nwEmptyCanvas,
  nwExteriorGripLayout, nwFinishAccepted, nwFitCamera, nwPngBounds, nwFrontageGuide, nwGeometryPointLocation,
  nwGetDiagnostic, nwHandleCursor, nwInsertionRectangle, nwInsertionRequest, nwInspectEntity, nwInteriorSplitPoint,
  nwIsBridgeIntent, nwLandRingAddition, nwLayerState, nwLiveBackground, nwLiveDisplacement, nwLiveFeedback,
  nwLiveFeedbackInventory, nwLiveGridStepValid, nwLiveGroupTranslation, nwLivePlacement, nwLiveSnapDisplacement,
  nwLiveTranslation, nwLiveVisual, nwLoadPreferences, nwMapBacking, nwMarkRoofOverride, nwMatchingPlan,
  nwMountAddMenu, nwMountAppearanceEditor, nwMountArtworkEditor, nwMountArtworkImporter, nwMountArtworkPackEditor,
  nwMountArtworkUpdatesEditor, nwMountAssetCollection, nwMountCanvasPresetEditor, nwMountGenerationStudio,
  nwMountGroundPaint, nwMountImagery, nwMountLayers, nwMountMatchingEditor, nwMountNavigator, nwMountPaletteDesk,
  nwMountPngExport, nwMountPresetUpdatesEditor, nwMountScatterEditor, nwMountStyleExchange, nwMountThemeEditor,
  nwNextOverlap, nwObserveFailure, nwPanCamera, nwPhysicalBoundarySide, nwPickAreaHandle, nwPickBridgeHandle,
  nwPickFrontageEdge, nwPickNative, nwPickNativeCandidates, nwPlacementAngle, nwPlacementFootprint,
  nwPoseBasis, nwPreferenceDefaults, nwPreferenceDirection, nwPreferenceLabel, nwResolvedMaterial,
  nwRoadReviewMessage, nwRoofMaterialHex, nwSampleAreaHandle, nwSampleAxisScale, nwSamplePivotDrag,
  nwSavePreferences, nwScreenToWorld, nwSecureNamespace, nwSelectionIds, nwSettlementEdgeHits, nwShowPropertySurvey,
  nwSnapDisplacement, nwSnapInventory, nwSnapMovingAnchor, nwStampSample, nwStampSource, nwStubFollowersForSelection,
  nwStudioWorkerEntry, nwSurveyMeasure, nwSurveySelection, nwSurveyText, nwTerrainTranslation, nwValidateCanvas,
  nwValidatePreferences, nwVertexGuide, nwVertexInsertionHit, nwVertexMovementPoints, nwVertexOperation,
  nwVertexPick, nwVertexTarget, nwVertexVisual, nwWeldSnap, nwWeldSnapInventory, nwWorldToScreen,
  nwZoomCamera,
} from "mappo:native";
import {
  automaticJunction,
} from "../roads/automatic-landings.js";
import {
  bridgeHeightPreview,
} from "../bridges/approach.js";
import {
  crossedRoadStations, drawnRoadClass, roadLandings,
} from "../roads/climb-draft.js";
import {nwSampleGallery} from "../examples/gallery.js";
import {
  highPassProject,
} from "../examples/high-pass.js";
import {
  hillsideRuns, profileLandingCuts, refitStations,
} from "../roads/climb-profile.js";
import {
  mountainCanvas, mountainFor,
} from "../render/terrace-style.js";
import {
  mountainDirection, nwEditorConnectivityText, nwEditorRoutineVertexGesture, nwMountainBase, terrainDragIssue,
  terrainStamp,
} from "./terrain-gestures.js";
import {
  nwArrangeEditor,
} from "./layout.js";
import {
  nwMountDisplay,
} from "./display.js";
import {
  nwPlacementReason, nwPlacementWorkerEntry,
} from "../editing/placement.js";
import {
  nwRenderPresentation,
} from "../render/presentation.js";
import {
  nwTerrainReadouts,
} from "./readouts.js";
import {
  rel10dContours, rel10dPrefix, rel10dState,
} from "../terrain/contours.js";
import {
  roadCliffs,
} from "../roads/cliffs.js";
import {
  roadGrades,
} from "../render/road-surface.js";
import {
  roadRun,
} from "../roads/width.js";
import {
  slopeSettings, worldShoulder,
} from "../render/shoulders.js";

export async function nwMountPreview(doc=globalThis.document,win=globalThis.window){
 if(!doc&&typeof DedicatedWorkerGlobalScope!=='undefined'&&globalThis instanceof DedicatedWorkerGlobalScope){
  if(globalThis.name==='Mappo Map Cache'&&nwMountPreview.mapWorker)return nwMountPreview.mapWorker();
  return globalThis.name==='Mappo Placement'?nwPlacementWorkerEntry(nwEditorRoutineGesture,nwEditorRoutineVertexGesture):nwStudioWorkerEntry();
 }
 const el=id=>doc.getElementById(id),canvas=el('nw-map'),ctx=canvas.getContext('2d');
 const desktop=win.location.protocol==='mappo:',files=desktop?win.mappoFiles:null;
 let nativeBusy=false,openingTarget=null;
 const opening=el('nw-startup'),openingText=el('nw-startup-status');
 function blockStartupKeys(event){
  if(!event.ctrlKey&&!event.metaKey&&!event.altKey)event.stopImmediatePropagation();
 }
 // Yield before long synchronous work. A hidden tab must not wait on a suspended frame.
 async function allowPaint(){
  if(!doc.hidden)await new win.Promise(resolve=>{
   const timer=win.setTimeout(resolve,200);
   win.requestAnimationFrame(()=>win.requestAnimationFrame(()=>{
    win.clearTimeout(timer);resolve();
   }));
  });
 }
 function startupStage(step,text){
  openingText.textContent='Step '+step+' of 3 · '+text;
 }
 function startupFailed(){
  if(!opening.isConnected||opening.dataset.failed)return;
  opening.dataset.failed='true';
  const retry=doc.createElement('button');retry.type='button';retry.textContent='Reload editor';
  retry.style.cssText='margin-top:14px;border-radius:7px;padding:9px 18px;border:0;background:#f7deb0;color:#153d36;font:600 14px system-ui;cursor:pointer';
  retry.onclick=()=>win.location.reload();openingText.after(retry);
  openingText.textContent='The editor could not start. Reload to try again.';
  opening.style.cursor='auto';
  opening.querySelector('.track').hidden=true;
  win.removeEventListener('keydown',blockStartupKeys,true);
 }
 if(opening){
  startupStage(1,'Setting up the editor…');
  win.addEventListener('keydown',blockStartupKeys,true);
  win.addEventListener('error',startupFailed,{once:true});
  win.addEventListener('unhandledrejection',startupFailed,{once:true});
  // Give the static screen a paint before synchronous layout and map
  // preparation. Background tabs can suspend animation frames.
  await allowPaint();
 }
 // Historical builds share this template. Retire the command only in the current editor.
 el('nw-context-related')?.remove();
 // Keep the frozen standalone template unchanged. Mount the readable
 // failure summary around its existing, still available technical evidence.
 const diagnosticPanel=el('nw-diagnostic'),diagnosticHeadline=doc.createElement('strong'),diagnosticIssues=doc.createElement('ul'),diagnosticObjects=doc.createElement('ul'),diagnosticTechnical=doc.createElement('details'),diagnosticTechnicalTitle=doc.createElement('summary');
 diagnosticHeadline.id='nw-diagnostic-headline';diagnosticObjects.id='nw-diagnostic-objects';el('nw-diagnostic-evidence-empty').after(diagnosticObjects);diagnosticIssues.id='nw-diagnostic-issues';diagnosticIssues.setAttribute('aria-label','Why the edit stopped and what to try');diagnosticTechnical.id='nw-diagnostic-technical';diagnosticTechnicalTitle.textContent='Technical details and rejected attempts';diagnosticTechnical.append(diagnosticTechnicalTitle);
 for(const id of ['nw-diagnostic-code','nw-diagnostic-message','nw-diagnostic-precision','nw-diagnostic-causes','nw-diagnostic-evidence'])diagnosticTechnical.append(el(id));
 diagnosticPanel.prepend(diagnosticHeadline,diagnosticIssues);diagnosticPanel.append(diagnosticTechnical);diagnosticPanel.setAttribute('aria-live','polite');
 let collection=null,imagery=null,paletteDesk=null,groundPaint=null,styleExchange=null;const host=nwCreateEditorHost({saveWorkspace}),presentation=nwCreatePresentation();let camera=null,canvasCenter=null,layoutFitPending=false,selectedId=null,gesture=null,review=null,nudge=null;
 let bridgeWidgetCache=null;let diagnosticError=null,diagnosticCache=null,replicationClipboard=null,clipboardCache=null,weldPick=null,bridgePick=null,roadDraft=null,roadContextPoint=null,roadSplitContext=null,insertContextPoint=null,vertexContextPoint=null,ringContextPoint=null;
 const placement=nwLivePlacement(doc,canvas,queuePaint);
 let completingTerrain=false,terrainInfo=null,landDraft=null,insertionDraft=null,stampDraft=null,waterControlTarget=null;
 const ruler=doc.createElement('output');
 ruler.id='nw-distance';ruler.hidden=true;
 ruler.style.cssText='max-width:100%;box-sizing:border-box;overflow-wrap:anywhere;pointer-events:none;border-radius:10px;padding:9px 14px;background:#123b39;color:white;box-shadow:0 3px 12px #142b2926;font:600 13px system-ui;font-variant-numeric:tabular-nums';
 canvas.parentElement.append(ruler);
 let roadSizing=null,cardDraft=null;
 let surveyCursor=null;
 let surveyPoints=[],surveyDone=false,surveyHit=null,surveyMode='off',surveyView=null;
 let layersUI=null,displayUI=null;
 const layers=nwLayerState(),hiddenLayers=layers.hidden,savedGroups=nwCreateSavedGroups();let layerCache=null,filterCache=null;
 let inspectorInfo=null,inspectorRoots=[],disconnectedIds=[],presentedConnectivity=null;
 let selectedIds=[],moveKey=false,hoverPoint=null,hoverId=null,hoverFrame=null,pickView=null,pickIds=null,groupMovable=false,groupClearance=false,groupMode=false,previousUnified=true;
 let themeEditor=null,scatterEditor=null,appearanceEditor=null,artworkEditor=null,matchingEditor=null,artworkImporter=null,artworkPacks=null,presetEditor=null,presetUpdatesEditor=null,artworkUpdatesEditor=null;
 const integration=nwCreatePublicApi({requestAuthorityAudit:host.authorityAudit?(id=>host.authorityAudit(id)):null,requestAdministrativeImpact:host.administrativeImpact?(q=>host.administrativeImpact(q)):null,normalizeLawIntent:host.normalizeLawIntent?(q=>host.normalizeLawIntent(q)):null,view:()=>host.view(),requestReview:requestPublicReview,isReviewCurrent:r=>host.isReviewCurrent(r),requestApply:requestPublicApply,requestCancel:requestPublicCancel,requestHistory:requestPublicHistory,getHistory:()=>host.history(),getWork:()=>nwEditorHostWork(host),requestGenerate:requestPublicGenerate,requestOpen:requestPublicOpen,requestSave:workspace=>host.save(workspace),requestSaveText:host.saveText,onError:reportError,onFault:showRuntimeFault});
 function previewEditorRequest(request,reference,canCommit=null){
  if(inspectorInfo?.kind==='terrainBand'&&request.targetId===selectedId&&['translate','translate-direct','translate-access','translate-adaptive'].includes(request.operation))request=nwTerrainTranslation(selectedId,request.dx,request.dy);
  if(request.preserveAuthority===true||request.policyLineage==='preserve'||request.kind==='recovery-preset')return integration.api.edit.previewLaw(request);
  const view=host.view(),op=request.operation,waterTarget=request.targetId&&view?.document.project.world.entities.some(e=>e.id===request.targetId&&e.kind==='waterBody');
  if(request.operation==='road-retire'&&view?.document.project.world.entities.some(e=>e.kind==='bridgeSpan'&&e.geometry.intervals.some(a=>a.carrierId===request.targetId)))request={operation:'bridge-carrier-retire',targetId:request.targetId};
  if(['container-create','container-create-polygon','container-reshape','container-reshape-polygon'].includes(op)&&(request.containerKind==='waterBody'||waterTarget))request={operation:'automatic-crossing',edit:{...request,operation:op.replace('-polygon','')}};
  else if(view?.document.project.world.entities.some(e=>e.kind==='waterBody')&&['road-draw','road-create'].includes(op))request={operation:'automatic-crossing',edit:op==='road-draw'?request:{operation:'road-draw',nodes:[{junctionId:request.startId},{junctionId:request.endId}],width:request.width}};
  const intent=nwEditorConnectivityRequest(request,el('nw-allow-access-loss').checked,integration.api.edit.connectivityPolicy(),request.operation==='translate'?host.view().document.project.world.entities.find(e=>e.id===request.targetId)?.kind:undefined);
  if(!canCommit)return integration.api.edit.preview(intent,reference);
  // One synchronous card or placement request. A public preview never gets this
  // predicate, even if its target and operation happen to match.
  previewEditorRequest.card={canCommit,view,target:request.targetId,op,text:request.text};
  try{return integration.api.edit.preview(intent,reference);}
  finally{previewEditorRequest.card=null;}
 }
 Object.defineProperty(win,'Mappo',{value:integration.api,writable:false,configurable:false,enumerable:true});
 // Recovery and edit retry logic read the original status. Only the compact
 // footer presents short copy and announces changes to assistive technology.
 const status=(text,error=false,level=error?'error':review?'warning':'success',summary=text)=>{
  const source=el('nw-status'),feedback=el('nw-feedback');
  source.textContent=text;source.title=text;source.dataset.error=String(error);
  if(!feedback)return;
  if(feedback.dataset.level===level&&feedback.textContent===summary)return;
  feedback.dataset.level=level;
  feedback.title=summary;
  feedback.textContent=summary;
 };
 const warn=(text,summary=text)=>status(text,true,'warning',summary);
 const success=(text,summary)=>status(text,false,'success',summary);
 const blocked=()=>warn('Apply or cancel this edit first');
 const budget=nwCreateNavigationBudget();
 const mapFrames=nwCreateMapFrames(win,(moving,restore)=>renderMap(moving,true,restore),()=>budget.delay(!!gesture));
 const quality=doc.createElement('span');
 quality.id='nw-map-quality';quality.hidden=true;quality.setAttribute('role','status');
 canvas.parentElement.append(quality);
 let lastSize=null;
 let navigatorUI=null,lastPick=null,hideCursorTip=null;
 const workbench=nwCreateWorkbench(doc,win,{isFileError:error=>fileAdvice.has(error),busy:()=>!!gesture||!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft,onBlocked:blocked,onLayout:(preserve=false)=>{cancelGesture();if(bridgePick)cancelBridgePick();if(!preserve){mapFrames.cancel();layoutFitPending=true;}queuePaint();},onToolChange:()=>{moveKey=false;clearReview();el('nw-vertex-mode').value='off';el('nw-frontage-pick').checked=false;vertexKeys=[];syncVertexOptions();paint();}});
 const roadNotice=doc.createElement('p');
 roadNotice.id='nw-road-contact';roadNotice.hidden=true;roadNotice.setAttribute('role','status');
 roadNotice.style.cssText='border-left:3px solid #a76612;padding:5px 8px;background:#fff7e8;color:#543009;overflow-wrap:anywhere';
 el('nw-connectivity-review').after(roadNotice);
 const stubPanel=doc.createElement('section'),stubSummary=doc.createElement('strong'),stubFocus=doc.createElement('button');stubPanel.id='nw-stub-followers';stubPanel.hidden=true;stubPanel.style.cssText='border-left:3px solid #a76612;padding:6px 8px;margin:6px 0';stubSummary.id='nw-stub-followers-summary';stubFocus.id='nw-stub-followers-focus';stubFocus.type='button';stubFocus.textContent='Show on map';stubPanel.append(stubSummary,doc.createTextNode(' '),stubFocus);el('nw-live-feedback').after(stubPanel);let stubCache=null,shownStubFollowers=[];

 const blockedBanner=doc.createElement('section'),blockedText=doc.createElement('span'),blockedFocus=doc.createElement('button');blockedBanner.id='nw-blocked-banner';blockedBanner.setAttribute('role','alert');blockedBanner.hidden=true;blockedBanner.style.cssText='position:absolute;left:12px;top:12px;right:12px;z-index:4;padding:10px;background:#fff7e8;border:2px solid #a32620;border-radius:5px;max-width:680px';blockedFocus.type='button';blockedFocus.textContent='Show blockers';blockedFocus.addEventListener('click',()=>focusDiagnostic());blockedBanner.append(blockedText,doc.createTextNode(' '),blockedFocus);canvas.parentElement.append(blockedBanner);
 let failedRequestError=null;
 function clearDiagnostic(){failedRequestError=null;blockedBanner.hidden=true;diagnosticError=null;diagnosticCache=null;const panel=el('nw-diagnostic');panel.hidden=true;delete panel.dataset.code;el('nw-failed-request').value='';el('nw-failed-request-panel').hidden=true;}
 let presenting=false,recoveryEnabled=false,restoringRecovery=false;
 const recovery=nwCreateRecoverySlot(()=>win.localStorage,{win,limit:NW_ARCHIVE_LIMITS.bytes});
 let recoveryEpoch=0,inventoryRequest=0;
 const preferenceStorage=()=>win.localStorage,loadedPreferences=nwLoadPreferences(preferenceStorage);
 let editorPreferences=loadedPreferences.value;
 function preferenceStatus(message){el('nw-pref-status').textContent=message;}
 function syncPreferences(){
  const {keys,fields}=editorPreferences;
  for(const name of Object.keys(NW_PREF_KEYS))el('nw-pref-'+name).value=keys[name];
  for(const [id,value] of Object.entries(fields)){const field=el(id);if(typeof value==='boolean')field.checked=value;else field.value=value;}
  const label=name=>nwPreferenceLabel(keys[name]);
  el('nw-pref-help').textContent='Hover to inspect; click to select. '+label('cycle')+' cycles overlapping objects; right-click to select or add an overlap. Hold '+label('move')+' + left drag to move the selection; ordinary drag pans. Shift + click toggles selection; Shift + drag adds enclosed objects.';
  el('nw-pref-nudge-help').textContent='Nudge: up '+label('up')+', down '+label('down')+', left '+label('left')+', right '+label('right')+'. Delete previews deletion; '+label('apply')+' applies, Esc cancels.';
  el('nw-pref-axis-help').textContent=label('axisX')+' / '+label('axisY')+': toggle X / Y drag axis before grabbing. '+label('vertices')+': toggle vertex editing. '+label('pivot')+': reset pivot to selection center.';
  el('nw-apply').textContent=(workbench.fullControls?'Apply reviewed edit (':'Apply (')+label('apply')+')';
  for(const hint of doc.querySelectorAll('[data-nw-apply-key]'))hint.textContent=label('apply');
 }
 function updatePreferences(reset){
  if(gesture||review){preferenceStatus('Finish or cancel the reviewed edit first');return;}
  try{
   const value=reset?nwPreferenceDefaults():nwValidatePreferences({version:1,keys:Object.fromEntries(Object.keys(NW_PREF_KEYS).map(name=>[name,el('nw-pref-'+name).value])),fields:Object.fromEntries(Object.entries(NW_PREF_FIELDS).map(([id,spec])=>[id,typeof spec.value==='boolean'?el(id).checked:el(id).value]))});
   editorPreferences=value;moveKey=false;syncPreferences();
   preferenceStatus(nwSavePreferences(preferenceStorage,value)?(reset?'Defaults restored and saved':'Preferences saved'):'Preferences applied for this session; local storage unavailable');
  }catch(error){preferenceStatus(error.message);}
 }
 el('nw-pref-save').addEventListener('click',()=>updatePreferences(false));
 el('nw-pref-reset').addEventListener('click',()=>updatePreferences(true));
 syncPreferences();preferenceStatus(loadedPreferences.message||'Using default shortcuts. Choose Save preferences to keep your changes.');
 // Recovery describes accepted revisions only. No time or revision is stored
 // in either archive format. Keep those facts only for exact matches in this tab.
 let queued=null,inventory=null,knownRows=[],protectedRow=null,storageIssue='',lastFailure='',notice='';
 // A desktop checkpoint belongs to the isolated desktop profile. Keep the
 // browser's session-only consent and the two-generation archive unchanged.
 const recoveryChoice='mappo.desktop.recovery',outstanding='mappo.desktop.unsaved';
 function preference(key,value){
  if(!desktop)return null;
  try{
   if(value===undefined)return win.localStorage.getItem(key);
   if(value===null)win.localStorage.removeItem(key);
   else win.localStorage.setItem(key,value);
   return true;
  }catch{return null}
 }
 const resume=preference(outstanding);
 let resumePanel=null,sessionReminder=null;
 function acknowledgeCheckpoint(){
  if(!desktop)return;
  sessionReminder=null;preference(outstanding,null);resumePanel?.remove();
 }
 function offerCheckpoint(){
  if(!desktop||!resume)return;
  const initial=host.view();
  syncRecovery().then(state=>{
   if(initial!==host.view()||preference(outstanding)!==resume||!state?.rows.length)return;
   const row=state.rows.find(r=>String(r.generation)===resume);
   const panel=doc.createElement('aside'),check=doc.createElement('button'),dismiss=doc.createElement('button');
   panel.id='nw-resume';panel.setAttribute('role','status');
   panel.style.cssText='display:flex;position:fixed;bottom:74px;left:50%;transform:translateX(-50%);align-items:center;gap:12px;background:#fffdf5;border:1px solid #a2b5a2;border-radius:12px;padding:12px 16px;box-shadow:0 4px 20px #112e282e;z-index:9;max-width:90vw;overflow-wrap:anywhere';
   panel.append(doc.createTextNode(row?'Unsaved checkpoint · '+row.name:'An earlier checkpoint is available.'));
   check.textContent='Review recovery';dismiss.textContent='Dismiss';
   check.type=dismiss.type='button';
   check.onclick=()=>{
    panel.remove();
    const settings=el('nw-settings-panel');
    if(!settings.matches(':popover-open'))el('nw-settings').click();
    el('nw-backups').open=true;
    consent.focus();consent.scrollIntoView({block:'nearest'});
   };
   dismiss.onclick=acknowledgeCheckpoint;
   panel.append(check,dismiss);doc.body.append(panel);resumePanel=panel;
  });
 }
 const recoveryPanel=el('nw-recovery-status');
 const recoveryHelp=el('nw-recovery-clear').nextElementSibling;
 function explainRecovery(){
  const capacity=recovery.mode()==='legacy'?'1 MiB each in limited storage':'up to '+NW_ARCHIVE_LIMITS.bytes/1048576+' MiB each in this browser';
  if(desktop){
   recoveryHelp.textContent='Two local checkpoints for applied edits. This setting is remembered on this device. A crash may lose recent changes. Restored maps open as copies. Save your map separately.';
   return;
  }
  recoveryHelp.textContent='Two local checkpoints, '+capacity+', subject to available space. Only applied changes are included. Use one tab. A crash can lose recent edits. Use Save map for a portable backup.';
 }
 recoveryPanel.setAttribute('role','status');
 recoveryPanel.style.cssText='white-space:pre-line;overflow-wrap:anywhere';
 const backupWarning=doc.createElement('div'),backupText=doc.createElement('span'),backupSave=doc.createElement('button');
 backupWarning.id='nw-recovery-warning';backupWarning.setAttribute('role','alert');backupWarning.hidden=true;
 backupWarning.style.cssText='flex-basis:100%;color:#762912;overflow-wrap:anywhere';
 backupSave.type='button';backupSave.textContent='Save current map';
 // Editing panels let the normal Save command pass their outside-click guards.
 win.addEventListener('click',event=>{
  if(event.target!==backupSave||backupWarning.hidden)return;
  event.stopPropagation();el('nw-save').click();
 },true);
 backupWarning.append(backupText,doc.createTextNode(' '),backupSave);
 el('nw-save').closest('header').append(backupWarning);
 function describeCheckpoint(row){
  return '“'+row.name+'” · checkpoint '+row.generation+' · version '+(row.revision??'unknown')+' · '+(row.time?'saved '+row.time:'time unknown');
 }
 function recoveryStatus(message=notice){
  notice=message;
  const view=host.view(),rows=inventory?.rows??[],[latest,previous]=rows;
  const protectedNow=protectedRow&&rows.includes(protectedRow);
  const active=view?'“'+view.document.project.world.name+'” · version '+view.revision:'Current map';
  explainRecovery();
  const lines=[recoveryEnabled?'Automatic checkpoints on':'Automatic checkpoints off',
   active+(protectedNow?' protected by checkpoint '+protectedRow.generation:storageIssue?' · protection unknown':' · not protected')];
  if(queued)lines.push('Queued version '+queued.revision+(queued.paused?' · paused during restore':''));
  if(storageIssue){
   lines.push(storageIssue);
   if(knownRows.length)lines.push('Last verified here (currently unconfirmed) '+describeCheckpoint(knownRows[0]));
  }
  else{
   lines.push(latest?'Latest recoverable map '+describeCheckpoint(latest):'No recoverable map');
   if(previous)lines.push('Previous '+describeCheckpoint(previous));
   if(inventory?.damaged)lines.push(inventory.damaged+' unreadable checkpoint(s)');
  }
  if(lastFailure)lines.push(lastFailure);
  if(message)lines.push(message);
  recoveryPanel.textContent=lines.join('\n');
  const warning=lastFailure||(recoveryEnabled&&(storageIssue||(inventory?.damaged?'Unreadable checkpoint detected.':'')));
  backupWarning.hidden=!warning||!!protectedNow;
  backupText.textContent=backupWarning.hidden?'':warning+' '+(storageIssue?'Recovery cannot be verified.':latest?'Last recoverable map is “'+latest.name+'”.':'No recoverable map.')+' Pending edits are excluded.';
 }
 // Approval belongs to the city and the actual checkpoint contents.
 // Keep the session's checkpoint preference separate from both permissions.
 const consent=el('nw-recovery-consent'),includeWorld=el('nw-report-world');
 let approvedRecovery=null;
 function clearRecoveryConsent(){
  consent.checked=false;approvedRecovery=null;
 }
 function resetMapConsent(){
  clearRecoveryConsent();includeWorld.checked=false;
  el('nw-report-preview').textContent='';
 }
 async function syncRecovery(){
  const ticket=++inventoryRequest;
  try{
   const state=await recovery.checkpoints();
   if(ticket!==inventoryRequest)return null;
   state.rows=state.rows.map(row=>knownRows.find(old=>old.generation===row.generation&&old.text===row.text)??row);
   inventory=state;knownRows=state.rows;storageIssue='';
  }catch(error){
   if(ticket!==inventoryRequest)return null;
   inventory=null;
   storageIssue=error.message==='Ambiguous recovery generations'?'Conflicting checkpoint generations.':'Local storage unavailable.';
  }
  if(approvedRecovery&&(!inventory||inventory.damaged!==approvedRecovery.damaged||
     inventory.rows.length!==approvedRecovery.rows.length||
     inventory.rows.some((row,i)=>row!==approvedRecovery.rows[i])))clearRecoveryConsent();
  if(!inventory?.rows.includes(protectedRow))protectedRow=null;
  el('nw-recovery-restore').disabled=!inventory?.rows.length;
  el('nw-recovery-previous').disabled=!inventory||inventory.rows.length<2;
  el('nw-recovery-clear').disabled=!inventory?.present;
  recoveryStatus();
  return inventory;
 }
 function cancelRecovery(){
  recoveryEpoch++;
  if(queued)win.clearTimeout(queued.timer);
  queued=null;
 }
 async function flushRecovery(task){
  if(!task||task!==queued||task.paused)return;
  cancelRecovery();
  if(!recoveryEnabled||restoringRecovery)return;
  const view=host.view(),epoch=recoveryEpoch,checkpointStart=win.performance.now();
  if(view.session!==task.session||view.revision!==task.revision){scheduleRecovery();return;}
  const current=()=>epoch===recoveryEpoch&&recoveryEnabled&&!restoringRecovery&&host.view()===view;
  try{
   const text=integration.api.world.exportArchive(saveWorkspace());
   recoveryStatus('Saving a local checkpoint…');
   const saved=await recovery.write(new TextEncoder().encode(text),current);
   if(!saved||!current())return;
   recoveryStatus('Checking the saved checkpoint…');
   const state=await syncRecovery();
   if(!current())return;
   const latest=state?.rows[0];
   if(!latest||latest.generation!==saved.generation||latest.text!==text)throw Error('Recovery verification failed');
   latest.revision=view.revision;latest.time=new Date().toLocaleTimeString();
   protectedRow=latest;lastFailure='';
   // Checkpoints contain accepted work only. After verification, an exact
   // Undo to the saved map also retires the previous dirty reminder.
   if(desktop){
    if(replacement.hasUnsavedMap()){
     resumePanel?.remove();
     sessionReminder=String(latest.generation);
     preference(outstanding,sessionReminder);
    }else acknowledgeCheckpoint();
   }
   recoveryStatus('Local checkpoint saved');
   if(desktop)files?.timing?.('checkpoint',win.performance.now()-checkpointStart);
  }catch(error){
   if(!current())return;
   await syncRecovery();
   if(!current())return;
   const reason=error.message==='Recovery checkpoint exceeds local limit'?'Exceeds the '+(recovery.mode()==='legacy'?1:NW_ARCHIVE_LIMITS.bytes/1048576)+' MiB local recovery limit.':
    error.name==='QuotaExceededError'?'Local storage is full.':storageIssue||'Could not write and verify the checkpoint.';
   if(desktop)files?.timing?.('checkpointFailed',0);
   lastFailure='Checkpoint failed for “'+view.document.project.world.name+'” · version '+view.revision+'. '+reason;
   recoveryStatus('');integration.recordObservation('checkpoint',error);
  }
 }
 function scheduleRecovery(message=''){
  cancelRecovery();protectedRow=null;
  if(recoveryEnabled&&!restoringRecovery){
   const {session,revision}=host.view(),task={session,revision};
   queued=task;task.timer=win.setTimeout(()=>flushRecovery(task),750);
  }
  recoveryStatus(message);
 }
 function downloadBytes(bytes,name,type){
  if(desktop&&name==='mappo-bug-report.json'){
   files.exportAsset('diagnostics',name,new TextEncoder().encode(bytes)).then(result=>{
    if(result?.ok)success('Report saved','Report saved');
    else if(!result?.cancelled)fileWarning('write');
   }).catch(()=>fileWarning('write'));
   return;
  }
  const url=URL.createObjectURL(new Blob([bytes],{type})),a=doc.createElement('a');a.href=url;a.download=name;a.click();win.setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function showRuntimeFault(error,fault){
  nwLedgerMeasure.watch?.failure(fault.stage,fault.diagnostic?.code,fault.committed);
  const prefix=fault.committed?'World accepted at revision '+fault.revision+' · '+fault.stage+' fault: ':'Application fault: ';
  status(prefix+fault.message,true,'error',fault.committed?'Change applied. Check the map before repeating it.':'Unexpected error. Save a copy before reloading the editor.');
  try{win.console?.error('Mappo '+fault.stage+' fault',error);}catch{}
 }
 // Keep the original error in the report. File problems need different guidance
 // from a rejected move, even when the engine uses the same diagnostic code.
 const fileAdvice=new WeakMap();
 function fileProblem(error,help){
  const problem=nwGetDiagnostic(error)?error:new NwDiagnosticError('INVALID_INPUT',error?.message||help,{},'editor');
  fileAdvice.set(problem,help);
  // The public import API can report the same diagnostic before rethrowing.
  // Refine its presentation without adding a second journal entry.
  if(diagnosticError===problem){
   status(problem.message,true,'error',help);
   diagnosticCache=null;paint();return;
  }
  reportError(problem);
 }
 function openProblem(error,file){
  const reason=String(error?.message||'');
  let help;
  if(!file.size)help='This file is empty. Choose another saved map.';
  else if(file.size>NW_ARCHIVE_LIMITS.bytes)help='This map exceeds the '+NW_ARCHIVE_LIMITS.bytes/1048576+' MiB limit. Choose a smaller save.';
  else if(/schema version|unsupported .*version/i.test(reason))help='This save uses an incompatible version. Choose a Schema 12 map.';
  else if(/NotReadableError|NotFoundError|SecurityError|AbortError/.test(error?.name))help='Could not read the file. Check that it is available and try again.';
  else if(/envelope keys|format identifier/i.test(reason))help='Choose a .mappo.json map. Load presets in Generation Studio.';
  else if(/UTF-8|expected |unexpected |unterminated|invalid JSON|truncated/i.test(reason))help='Could not read this map. Check that the file finished downloading or try another copy.';
  else help='This map did not pass validation. Try another copy or restore a checkpoint in Settings.';
  fileProblem(error,help);
 }
 function reportError(error,context){
  // The editor may already have displayed this refusal before the API
  // boundary supplies its original, pre-normalization request.
  if(context?.rejected){
   const {method,input,indexed}=context.rejected;
   nwLedgerMeasure.watch?.rejected(error,method,input,indexed);
  }
  nwObserveFailure(()=>{
   const message=typeof error?.message==='string'?error.message:'Unexpected operation failure';
   if(diagnosticError===error&&el('nw-status').textContent===message)return;
   const diagnostic=nwGetDiagnostic(error),limit=nwCapacityIssue(message,diagnostic?.code);
   if(diagnostic)nwLedgerMeasure.watch?.failure(fileAdvice.has(error)?'file':'command',diagnostic.code);
   diagnosticError=diagnostic?error:null;diagnosticCache=null;diagnosticTechnical.open=false;diagnosticPanel.scrollTop=0;
   status(message,true,'error',fileAdvice.get(error)??limit?.title??(diagnosticError?'Map unchanged':'Could not finish this action. Try again.'));
   if(!workbench.fullControls){
    const field=el('nw-failed-request'),container=el('nw-failed-request-panel');
    // A failed gesture may have a diagnostic but no serialized edit request.
    const exact=diagnosticError&&failedRequestError===error;
    if(!exact){
     failedRequestError=null;
     const view=host.view();
     field.value=diagnosticError?JSON.stringify({revision:view?.revision,worldId:view?.document.project.world.id,diagnostic:nwGetDiagnostic(error)},null,2):'';
    }
    container.hidden=!field.value;
    container.querySelector('summary').textContent=exact?'Exact failed request (copy for bug report)':'Error report';
    container.querySelector('details').open=false;
    field.setAttribute('aria-label',exact?'Exact failed request':'Error report');
   }
   if(!diagnosticError)integration.reportFault(error,{stage:'command'});
   else integration.recordObservation('command',error,{operation:review?.intent.operation});
   paint();
  },error,{stage:'command'});
 }
 function finishAccepted(result,reason,presentation){
  if(reason==='open'||reason==='generate'){
   resetMapConsent();
   // Samples, generated worlds, repaired maps and recovery copies have no write destination.
   if(desktop&&!starting&&!restoringRecovery)acknowledgeCheckpoint();
   if(files)files.bind(reason==='open'&&!restoringRecovery&&!openingGroveCopy&&!result.addedDomains?openingTarget:null);
  }
  replacement.accepted(result,reason,starting,restoringRecovery||openingGroveCopy);
  if(!starting)nwLedgerMeasure.watch?.accepted(reason,review?.intent?.operation);
  placement.clear();insertionDraft=null;stampDraft=null;review=null;nudge=null;vertexKeys=[];vertexBase=null;
  presenting=true;
  try{return nwFinishAccepted(result,{present:presentation,repair:v=>{clearReview();show(v,true);},notify:()=>{integration.publish(reason);
   if(desktop&&(starting||reason==='open'&&!openingGroveCopy&&!restoringRecovery)){
    cancelRecovery();protectedRow=null;recoveryStatus('');
   }else scheduleRecovery();},report:(e,c)=>integration.reportFault(e,c)});}
  finally{presenting=false;syncLeaveGuard();}
 }
 function diagnosticOverlay(view){
  if(diagnosticCache?.view===view&&diagnosticCache.error===diagnosticError&&diagnosticCache.review===review)return diagnosticCache.overlay;
  const overlay=nwBuildDiagnosticOverlay(view,diagnosticError,review);
  diagnosticCache={view,error:diagnosticError,review,overlay};
  const panel=el('nw-diagnostic');panel.hidden=!overlay;blockedBanner.hidden=!overlay?.diagnostic;
  if(overlay?.diagnostic){
   const d=overlay.diagnostic,issue=workbench.fullControls?nwDiagnosticIssues(overlay)[0]:null;
   blockedText.textContent=workbench.fullControls?(nwCapacityIssue(d.message,d.code)?'Edit':d.message.includes('widened road corridor')?'Width change':'Move')+' blocked · city unchanged. '+issue.title+'. '+issue.fix:
    fileAdvice.get(diagnosticError)??nwPlacementReason(d.message,d.code);
   blockedFocus.disabled=!overlay.bounds;
   blockedFocus.hidden=!overlay.bounds;
  }
  if(overlay){
   const d=overlay.diagnostic;
   if(!workbench.fullControls){
    diagnosticTechnical.open=!d;
    const references=el('nw-review-evidence');
    if(references){
     references.hidden=!overlay.evidence.length;
     references.open=!!d;
    }
    diagnosticHeadline.hidden=!d;
    el('nw-diagnostic-code').hidden=!d;
    el('nw-diagnostic-advice').hidden=!d;
    diagnosticTechnicalTitle.textContent=d?'Technical details':'Review proposed removals';
   }
   panel.dataset.code=d?.code||'REVIEW_RETIREMENT';
   el('nw-diagnostic-code').textContent=d?d.code:'Proposed removals';
   el('nw-diagnostic-message').textContent=d?d.message:'Check all removals before choosing Apply. Cancel keeps your map unchanged.';
   el('nw-diagnostic-advice').textContent=nwDiagnosticAdvice(d);
   diagnosticHeadline.textContent=d?(fileAdvice.has(diagnosticError)?'File operation stopped':'Edit blocked · map unchanged'):'Review proposed removals';diagnosticIssues.replaceChildren();
   for(const issue of nwDiagnosticIssues(overlay)){
    const li=doc.createElement('li'),title=doc.createElement('strong'),detail=doc.createElement('p'),fix=doc.createElement('p');title.textContent=issue.title;detail.textContent=issue.detail;fix.textContent='Try: '+issue.fix;li.append(title,detail,fix);
    const numbers=issue.ids.map(id=>overlay.records.findIndex(r=>r.row.id===id)+1).filter(n=>n>0);if(numbers.length){const refs=doc.createElement('span');refs.textContent='Map markers: '+numbers.join(', ')+'. ';li.append(refs);const focus=doc.createElement('button');focus.type='button';focus.textContent='Show on map';focus.addEventListener('click',()=>focusDiagnostic(issue.ids));li.append(focus);}
    diagnosticIssues.append(li);
   }
   const evidence=el('nw-diagnostic-evidence');evidence.replaceChildren();diagnosticObjects.replaceChildren();
   for(const row of overlay.evidence){const li=doc.createElement('li'),index=overlay.records.findIndex(r=>r.row.id===row.id),record=overlay.records[index];li.textContent=(record?nwDiagnosticRecordLabel(record,row.kind,row.name):row.kind)+' · '+row.id+' · '+row.codes.join(', ')+(row.sourceId?' · endpoints '+row.sourceId+' → '+row.targetId:'');evidence.append(li);if(record){const item=doc.createElement('li'),button=doc.createElement('button');item.dataset.recordId=row.id;item.textContent='['+(index+1)+'] '+nwDiagnosticRecordLabel(record,row.kind,row.name);button.type='button';button.textContent='Show';button.setAttribute('aria-label','Show '+nwDiagnosticRecordLabel(record,row.kind,row.name)+' on map');button.addEventListener('click',()=>focusDiagnostic([row.id]));item.append(' ',button);diagnosticObjects.append(item);}}
   el('nw-diagnostic-evidence-empty').hidden=overlay.evidence.length>0;
   const refs=d?.geometryRefs||[];el('nw-diagnostic-precision').textContent=refs.map(r=>r.part+' · '+r.recordId+(r.polygonIndex!==undefined?' · polygon '+(r.polygonIndex+1)+' / ring '+r.ringIndex:'')+(r.index!==undefined?' / index '+r.index:'')).join(' | ');
   el('nw-diagnostic-records').textContent=!workbench.fullControls&&!d?
    overlay.retirementCount+(overlay.retirementCount===1?' removal':' removals')+' · '+overlay.records.length+' shown on the map'+(overlay.unlocatedCount?' · '+overlay.unlocatedCount+' without a map location':''):
    overlay.records.length+' located accepted record(s)'+(overlay.unlocatedCount?' · '+overlay.unlocatedCount+' without drawable geometry':'')+(overlay.causes.length?' · '+overlay.causes.length+' rejected strategy cause(s)':'')+(overlay.retirementCount?' · '+overlay.retirementCount+' proposed retirement(s)':'')+(overlay.records.length?' · outlines show accepted positions, not failed destinations':' · no verified map location');
   el('nw-diagnostic-focus').disabled=!overlay.bounds;
   const list=el('nw-diagnostic-causes');list.replaceChildren();
   for(const cause of overlay.causes){const li=doc.createElement('li');li.textContent=cause.code+' — '+cause.message+(cause.affectedRecordIds.length?' · involved: '+cause.affectedRecordIds.join(', '):' · no specific record identified');list.append(li);}
  }else{delete panel.dataset.code;}
  return overlay;
 }
 function dimensions(){const r=canvas.getBoundingClientRect();return {width:Math.max(1,r.width),height:Math.max(1,r.height)};}
 function pivotFields(){
  if(el('nw-pivot-mode').value==='center')return {};
  const x=el('nw-pivot-x').value,y=el('nw-pivot-y').value;
  if(!x.trim()||!y.trim()||![Number(x),Number(y)].every(n=>Number.isFinite(n)&&Math.abs(n)<=NW_LIMITS.coordinate))return null;
  return {pivot:{x:Number(x)||0,y:Number(y)||0}};
 }
 function syncPivot(pivot){
  el('nw-pivot-mode').value=pivot?'custom':'center';
  if(pivot){el('nw-pivot-x').value=String(pivot.x);el('nw-pivot-y').value=String(pivot.y);}
  syncPivotInputs();
 }
 function syncPivotInputs(){
  const enabled=el('nw-pivot-mode').value==='custom';
  el('nw-pivot-x').disabled=!enabled;el('nw-pivot-y').disabled=!enabled;
 }
 function areaHandles(view,width,height,plan=view.plan,pivotOverride,visibleAngleDelta=0){
  const fields=pivotFields(),pivot=pivotOverride??fields?.pivot??null,pose=selectedIds.length===1&&inspectorRoots[0]?.kind==='building'?inspectorRoots[0].geometry.transform.rotation+visibleAngleDelta:0;
  const layout=fields===null?null:nwBoundaryHandleLayout(plan,moveSelection(),camera,width,height,pivot,pose);
  if(!layout)return null;
  // Respect root permissions in the affordances; the transaction still
  // independently checks all dependent records and exact effects.
  const denied={move:!!permissionReason('translate'),rotate:!!permissionReason('rotate'),scale:!!permissionReason('reshape')};
  const guide=selectedIds.length===1?nwVertexGuide(plan,selectedIds[0]):null;
  const courtyard=selectedIds.length===1&&inspectorRoots[0]?.kind==='building'&&inspectorRoots[0].geometry.polygons.some(p=>p.holes.length>0);
  return nwExteriorGripLayout(layout,guide,camera,width,height,courtyard||guide?.kind==='terrainBand',denied);
 }
 // Instruments follow the visible geometry, not an invisible accepted pose.
 // A live/reviewed rotation or scale retains its original transaction pivot.
 function guidesVisible(){return !roadDraft&&!landDraft&&!insertionDraft&&!stampDraft&&!weldPick&&surveyMode==='off'&&vertexMode()==='off'&&!el('nw-frontage-pick').checked&&el('nw-transform-guides').checked&&workbench.active()==='select';}
 function visibleAreaHandles(view,width,height,live=null){
  const fixedPivot=gesture?.transform?gesture.descriptor.pivot:
   review?.intent.operation==='terrain-transform'&&(review.intent.angleDegrees||review.intent.scaleX!==1||review.intent.scaleY!==1)?{x:review.intent.pivotX,y:review.intent.pivotY}:
   ['rotate','scale'].includes(review?.intent.operation)?review.intent.pivot??areaHandles(view,width,height)?.pivot:undefined;
  const angleDelta=gesture?.transform==='rotate'&&live?(gesture.sample?.angleDegrees??0)*Math.PI/180:review?.intent.operation==='rotate'?review.intent.angleDegrees*Math.PI/180:0;
  return areaHandles(view,width,height,live||review?.plan||view.plan,fixedPivot,angleDelta);
 }
 let frontageGuide=null,vertexGuide=null,vertexBase=null,vertexKeys=[],vertexMoveReview=null;
 function vertexMode(){return el('nw-vertex-mode').value;}
 let roadSelectionCache=null;
 function roadSections(){
  const view=host.view();
  if(!view||selectedIds.length!==1||inspectorInfo?.kind!=='road'||!selectedId)return selectedIds;
  if(roadSelectionCache?.view!==view||roadSelectionCache.id!==selectedId)
   roadSelectionCache={view,id:selectedId,ids:roadRun(view.document.project,selectedId)};
  return roadSelectionCache.ids;
 }
 function moveSelection(){return roadSections();}
 function sameRoadSelection(ids){
  if(!selectedId||inspectorInfo?.kind!=='road'||ids.length<2)return false;
  const current=new Set(moveSelection());
  return current.size===ids.length&&ids.every(id=>current.has(id));
 }
 function selectionUnlocked(){if(vertexMode()==='off')return true;status('Exit vertex mode before selecting another object');return false;}
 function exitVertexMode(){
  clearReview();el('nw-vertex-mode').value='off';vertexKeys=[];syncVertexOptions();
  paint();status('Vertex mode exited');
 }
 function toggleVertexMode(){
  if(vertexMode()!=='off'){exitVertexMode();return;}
  beginVertexMode();
 }
 function beginVertexMode(){
  const tool=inspectorInfo?.kind==='road'?'road-shape':'vertices',command=editorCommands.describe(tool);
  if(selectedIds.length!==1||!vertexGuide||!command?.enabled){warn(command?.reason||'Select one editable area, road or access path');return;}
  // Vertex handles belong to the current selection. Re-activating Edit
  // would dismiss its card and lose the user's position and expanded fields.
  clearReview();
  if(workbench.active()!=='select'&&!workbench.activate('select'))return;
  el('nw-vertex-mode').value='points';vertexKeys=[];el('nw-frontage-pick').checked=false;syncVertexOptions();paint();status(!workbench.fullControls?'Drag a vertex · Click + on an edge to insert · Delete removes a selected vertex':'Vertex point mode · '+nwPreferenceLabel(editorPreferences.keys.vertices)+' or Esc exits');
  return true;
 }
 function syncVertex(view){
  hidePlus();
  vertexBase=view;vertexGuide=selectedId?nwVertexGuide(view.plan,selectedId):null;vertexKeys=[];el('nw-vertex-replacement').value='';
  el('nw-vertex-mode').disabled=!vertexGuide;if(!vertexGuide)el('nw-vertex-mode').value='off';
  syncVertexOptions();
 }
 function syncVertexOptions(){
  const mode=vertexMode(),list=el('nw-vertex-index'),rows=mode==='points'?vertexGuide?.points.filter(p=>p.editable):mode==='off'?[]:vertexGuide?.edges;
  const empty=doc.createElement('option');empty.value='';empty.textContent='Choose control point or edge';
  list.replaceChildren(empty,...(rows||[]).map(r=>{const o=doc.createElement('option');o.value=r.key;o.textContent=r.label;return o;}));
  list.value=vertexKeys.length===1?vertexKeys[0]:'';
  vertexControls();
 }
 function vertexControls(){
  const mode=vertexMode(),active=!!vertexGuide&&mode!=='off'&&vertexBase===host.view(),ready=active&&!review&&!gesture;
  for(const id of ['nw-entity','nw-kind','nw-clear','nw-select-all','nw-select-invert'])el(id).disabled=mode!=='off';
  el('nw-vertex-index').disabled=!ready;
  el('nw-vertex-move').disabled=!ready||!vertexKeys.length||mode==='insert'||mode==='edges'&&!vertexGuide.area;
  el('nw-vertex-insert').disabled=!ready||mode!=='insert'||vertexKeys.length!==1;
  el('nw-vertex-delete').disabled=!ready||mode!=='points'||!vertexKeys.length;
  el('nw-vertex-count').textContent=active?(vertexGuide.kind==='settlement'?vertexGuide.points.length+' vertices · ':'')+vertexKeys.length+' control(s) selected'+(review?' · apply or cancel review':''):'Select one parcel, building, region, settlement, road or access path';
 }
 function chooseVertex(key,toggle=false){
  if(toggle)vertexKeys=vertexKeys.includes(key)?vertexKeys.filter(k=>k!==key):[...vertexKeys,key];else vertexKeys=key?[key]:[];
  el('nw-vertex-index').value=vertexKeys.length===1?vertexKeys[0]:'';vertexControls();
 }
 // The plus is a screen-space guide. Keep pointer capture on the map so a
 // drag can still pan and a canceled press can never publish an insertion.
 const plus=doc.createElement('span');
 plus.id='nw-edge-plus';plus.hidden=true;plus.setAttribute('aria-hidden','true');
 plus.style.cssText='position:absolute;z-index:4;pointer-events:none;transform:translate(-50%,-50%);background:#00584a;color:#fffdf1;border:3px solid currentColor;border-radius:50%;width:30px;height:30px;box-sizing:content-box;text-align:center;font:500 27px/29px system-ui;box-shadow:0 2px 6px #1236';
 plus.textContent='+';canvas.parentElement.append(plus);
 let plusHit=null,handleHint=null,hoverCount=0;
 // Keep hover decoration independent of picking and of the map render budget.
 const halo=doc.createElement('span');
 halo.id='nw-handle-hover';halo.hidden=true;halo.setAttribute('aria-hidden','true');
 halo.style.cssText='position:absolute;pointer-events:none;z-index:4;box-sizing:border-box;transform:translate(-50%,-50%);border:2px solid #e7a134;border-radius:50%;box-shadow:0 0 0 1px #fffef7,0 1px 5px #49330645;background:#ffc35522';
 canvas.parentElement.append(halo);
 function markHandle({x,y},size){
  if(workbench.fullControls)return;
  halo.style.left=x+'px';halo.style.top=y+'px';
  halo.style.width=halo.style.height=size+'px';halo.hidden=false;
 }
 function hidePlus(){if(plusHit){plusHit=null;plus.hidden=true;}}
 function edgePlus(point){
  // Quick insertion is exclusive to point editing for every geometry.
  // The full workbench retains its explicit Insert mode and review.
  if(workbench.fullControls||vertexMode()!=='points')return null;
  if(!point||!vertexGuide||vertexBase!==host.view()||selectedIds.length!==1||vertexGuide.id!==selectedId||
     !camera||review||gesture||moveKey||weldPick||bridgePick||collection?.placing||
     roadDraft||landDraft||insertionDraft||stampDraft||surveyMode!=='off'||el('nw-frontage-pick').checked)return null;
  const {width,height}=dimensions(),hit=nwVertexInsertionHit(vertexGuide,point,camera,width,height);
  if(!hit)return null;
  const xy=p=>nwWorldToScreen(p,camera,width,height),{a,b}=hit.edge;
  const start=xy(a),end=xy(b),x=start.x+(end.x-start.x)*hit.fraction,y=start.y+(end.y-start.y)*hit.fraction;
  if(Math.min(Math.hypot(x-start.x,y-start.y),Math.hypot(x-end.x,y-end.y))<11)return null;
  return {...hit,x,y};
 }
 function showPlus(hit){
  plusHit=hit;plus.style.left=hit.x+'px';plus.style.top=hit.y+'px';plus.hidden=false;
  canvas.style.cursor='pointer';el('nw-hover').textContent='Click + to add a vertex';
 }
 function vertexIntent(op,dx=0,dy=0){
  if(vertexBase!==host.view()||!vertexGuide||!vertexKeys.length)throw new NwDiagnosticError('STALE_REVIEW','Select current control points first',{},'editor');
  const guide=vertexGuide,keys=new Set(vertexKeys),points=guide.points.filter(p=>keys.has(p.key)&&p.editable),edges=guide.edges.filter(e=>keys.has(e.key)),edge=edges[0],movingPoints=op==='move'&&vertexMode()==='edges'?nwVertexMovementPoints(guide,vertexKeys):points;let q;
  if(['region','settlement','waterBody','terrainBand'].includes(guide.kind)){
   const original=vertexBase.document.project.world.entities.find(e=>e.id===guide.id),polygons=original.geometry.polygons;
   const moved=new Set(movingPoints.map(p=>p.key));
   if(op==='move'&&vertexMode()==='edges'&&!edges.length)throw new NwDiagnosticError('INVALID_INPUT','Choose boundary edges',{},'editor');
   let inserted=null;
   if(op==='insert'){
    const raw=el('nw-vertex-fraction').value;if(!edge||!raw.trim())throw new NwDiagnosticError('INVALID_INPUT','Choose edge and interior fraction',{},'editor');
    inserted=nwInteriorSplitPoint(edge.a,edge.b,Number(raw),nwCreateStructureMeter(2000));if(!inserted)throw new NwDiagnosticError('INVALID_INPUT','Invalid interior split fraction',{},'editor');
   }
   const ring=(r,p,h)=>r.flatMap((v,i)=>{
    const key='p:'+p+':'+h+':'+i;
    if(op==='delete'&&moved.has(key))return [];
    if(op==='insert'&&edge.address.polygonIndex===p&&edge.address.ringIndex===h&&edge.address.vertexIndex===i)return [v,inserted];
    if(op==='move'&&moved.has(key))return [{x:v.x+dx||0,y:v.y+dy||0}];
    return [v];
   });
   return {operation:guide.kind==='terrainBand'?'terrain-reshape':'container-reshape-polygon',targetId:guide.id,polygons:polygons.map((p,i)=>({outer:ring(p.outer,i,0),holes:p.holes.map((h,j)=>ring(h,i,j+1))}))};
  }
  if(op==='insert'){
   const raw=el('nw-vertex-fraction').value;if(!edge||!raw.trim())throw new NwDiagnosticError('INVALID_INPUT','Choose an edge and interior split fraction',{},'editor');
   const fraction=Number(raw);q=guide.area?{operation:'vertex-insert',edge:edge.address,fraction}:{operation:'path-point-insert',targetId:guide.id,segmentIndex:edge.address,fraction};
  }else if(op==='delete')q=guide.area?{operation:'vertex-delete',vertices:points.map(p=>p.address)}:{operation:'path-point-delete',targetId:guide.id,pointIndices:points.map(p=>p.address)};
  else if(vertexMode()==='edges'){
   if(!guide.area||!edge)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Select polygon edge or use point mode for paths',{},'editor');
   q=edges.length===1?{operation:'edge-move',edge:edge.address,dx,dy}:{operation:'vertex-move',vertices:movingPoints.map(p=>p.address),dx,dy};
  }else q=guide.area?{operation:'vertex-move',vertices:points.map(p=>p.address),dx,dy}:{operation:'path-point-move',targetId:guide.id,pointIndices:points.map(p=>p.address),dx,dy};
  // Explicitly choose the established recovery family if a simple functional
  // entrance face is affected. No speculative retry on generic failure.
  const entity=host.view().document.project.world.entities.find(e=>e.id===guide.id),front=frontageGuide?.current,replacement=el('nw-vertex-replacement').value.trim();
  if(entity?.kind==='building'&&frontageGuide&&entity.geometry.polygons.length===1&&!entity.geometry.polygons[0].holes.length){
   const n=entity.geometry.polygons[0].outer.length,ends=front?[front.edgeIndex,(front.edgeIndex+1)%n]:[];
   const affected=front&&(op==='insert'?edge?.address.vertexIndex===front.edgeIndex:movingPoints.some(p=>p.address.polygonIndex===front.polygonIndex&&p.address.ringIndex===0&&ends.includes(p.address.vertexIndex)));
   if(affected||replacement){if(replacement&&(!/^\\d+$/.test(replacement)||Number(replacement)<1))throw new NwDiagnosticError('INVALID_INPUT','Replacement edge must be a positive one-based index',{},'editor');q={operation:'vertex-frontage',edit:q,...(replacement?{replacementEdge:Number(replacement)-1}:{})};}
  }else if(replacement)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Replacement frontage requires a simple functional building',{},'editor');
  return q;
 }
 function previewVertexControl(op,dx,dy,pointer=false){
  if(op==='insert'&&(vertexMode()==='off'||(pointer&&vertexMode()!=='points')))return;
  if(review||gesture){status('Apply ('+nwPreferenceLabel(editorPreferences.keys.apply)+') or cancel (Esc) the reviewed edit first',false,'warning');return;}
  try{
   const q=vertexIntent(op,dx,dy),keys=[...vertexKeys],id=vertexGuide.id;
   const priorGuide=vertexGuide;
   // An internal bank move restores its control addresses immediately
   // below. Let that single paint present the final handle positions.
   const fold=op==='move'&&priorGuide.kind==='waterBody';
   if(fold)previewVertexControl.bank={id,view:host.view()};
   try{previewEditorRequest(q,{session:vertexBase.session,revision:vertexBase.revision})}
   finally{if(fold)previewVertexControl.bank=null}
   if(op==='insert'&&pointer&&review&&vertexGuide?.id===id){
    const effects=review.effects;
    // Only the requested single-object reshape may skip a second click.
    // Any dependent change or authorization stays in the normal review strip.
    if(el('nw-auto-commit-gesture').checked&&host.isReviewCurrent(review)&&
       review.connectivity?.mode==='strict'&&!review.connectivity.authorizedLossIds?.length&&
       !review.intent.allowAccessLoss&&!review.intent.allowClearance&&!review.intent.allowReconstruction&&
       !review.policyTransfers?.length&&!review.allowClearance&&effects.length===1&&effects[0].id===id&&
       effects[0].action==='reshape'&&(!effects[0].actor||effects[0].actor==='manual')){
     const oldBase=vertexBase,edge=priorGuide.edges.find(e=>e.key===keys[0]);
     el('nw-apply').click();
     if(!review&&vertexBase!==oldBase&&vertexGuide?.id===id&&vertexGuide.points.length===priorGuide.points.length+1){
      const index=priorGuide.points.findIndex(p=>p.key===edge.pointKeys[0]);
      const added=vertexGuide.points[index+1];
      if(index>=0&&added?.editable){
       el('nw-vertex-mode').value='points';vertexKeys=[added.key];syncVertexOptions();paint();
       status('Vertex added · Drag the highlighted point · Esc finishes');
      }
     }
    }
   }
   if(op==='move'&&review&&vertexGuide?.id===id){
    // Review dispatch can refresh the inspector. Retain the existing
    // control addresses for a same-topology move, not a topology edit.
    vertexKeys=keys;vertexMoveReview=review;syncVertexOptions();paint();
    if(pointer&&vertexGuide.kind!=='settlement'&&el('nw-auto-commit-gesture').checked&&nwEditorRoutineVertexGesture(review,selectedIds,q)&&host.isReviewCurrent(review))el('nw-apply').click();
   }
  }catch(error){
   if(pointer&&op==='move'&&vertexGuide?.kind==='terrainBand'&&!review){
    el('nw-preview-label').textContent='Terrain unchanged';
    el('nw-live-feedback').textContent='';
   }
   reportError(error);
  }
 }

 function syncFrontage(view){
  frontageGuide=selectedId?nwFrontageGuide(view,selectedId):null;
  const picker=el('nw-frontage-pick'),list=el('nw-frontage-edge'),btn=el('nw-frontage-preview');
  picker.checked=false;picker.disabled=!frontageGuide;list.disabled=btn.disabled=!frontageGuide;
  const options=[];
  for(const edge of frontageGuide?.edges||[]){
   const o=doc.createElement('option');o.value=edge.polygonIndex+':'+edge.edgeIndex;
   o.textContent='Polygon '+(edge.polygonIndex+1)+' · edge '+(edge.edgeIndex+1)+(edge===frontageGuide.current?' (current)':'');options.push(o);
  }
  list.replaceChildren(...options);
  if(frontageGuide?.current)list.value=frontageGuide.current.polygonIndex+':'+frontageGuide.current.edgeIndex;
  el('nw-frontage-current').textContent=frontageGuide?(frontageGuide.current?'Current: polygon '+(frontageGuide.current.polygonIndex+1)+' · edge '+(frontageGuide.current.edgeIndex+1):'Current entrance is not on a unique exterior edge'):'Select an eligible building';
 }
 function selectedFrontageEdge(){
  return frontageGuide?.edges.find(e=>el('nw-frontage-edge').value===e.polygonIndex+':'+e.edgeIndex);
 }
 function previewFrontage(intent,fromApi=false){
  if(!fromApi){try{return previewEditorRequest(intent,integration.api.edit.vertexReference());}catch(error){reportError(error);return null;}}
  clearReview();
  try{
   review=host.previewFrontage(intent);
   el('nw-frontage-edge').value=intent.polygonIndex+':'+intent.edgeIndex;
   el('nw-effects').textContent=describeEffects(review.effects);
   el('nw-preview-label').textContent='Review · '+'functional frontage';
   status('Review entrance relocation and access repair');paint();return review;
  }catch(error){reportError(error);if(fromApi)throw error;return null;}
 }
 function reviewSelectedFrontage(edge){
  if(!edge||!frontageGuide)return;
  previewFrontage({operation:'frontage',targetId:frontageGuide.targetId,polygonIndex:edge.polygonIndex,edgeIndex:edge.edgeIndex});
 }
 function paint(){mapFrames.cancel();renderMap(false);}
 function renderMap(navigating,queued=false,restoring=false){
  syncWaterControls();terrainInfo?.sync(review);
  try{if(presentedConnectivity!==review){
   const notice=nwRoadReviewMessage(review?.roadContact);
   roadNotice.textContent=notice;roadNotice.hidden=!notice;
   const panel=el('nw-connectivity-review'),message=nwEditorConnectivityText(review);
   panel.textContent=workbench.fullControls?message:message.replace(/^Strict connectivity preservation/,'Keep buildings connected').replace(/ retired/g,' removed');panel.hidden=!message;panel.dataset.loss=String(!!review?.connectivity?.authorizedLossIds?.length);presentedConnectivity=review;}return paintScene(navigating,queued,restoring);}catch(error){if(presenting)throw error;integration.reportFault(error,{stage:'render'});}
 }
 // Building labels use screen pixels so their type stays readable at every zoom.
 let labelSource=null,buildingLabels=new Map(),visibleSigns=[];
 function drawBuildingLabels(ctx,view,plan,live,width,height){
  visibleSigns=[];
  if(!el('nw-building-labels').checked||width<64||height<50)return;
  const entities=view.document.project.world.entities;
  if(labelSource!==entities){
   labelSource=entities;
   buildingLabels=new Map();
   for(const e of entities)if(e.kind==='building'&&e.payload.label)buildingLabels.set(e.id,e.payload.label);
  }
  const change=review?.intent.operation==='building-label'?review.intent:null;
  if(!buildingLabels.size&&!change)return;
  const rows=[],roofs=[];
  function collect(areas){
   for(const a of areas){
    const text=a.id===change?.targetId?change.label:buildingLabels.get(a.id);
    if(a.kind!=='building')continue;
    let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
    for(const p of a.polygons)for(const v of p.outer){
     left=Math.min(left,v.x);right=Math.max(right,v.x);
     bottom=Math.min(bottom,v.y);top=Math.max(top,v.y);
    }
    const point=nwWorldToScreen({x:(left+right)/2,y:(top+bottom)/2},camera,width,height);
    if(point.x<0||point.x>width||point.y<0||point.y>height)continue;
    roofs.push({...point,dx:(right-left)*camera.zoom/2,dy:(top-bottom)*camera.zoom/2});
    if(!text)continue;
    const row={id:a.id,point,text,selected:a.id===selectedId,rise:Math.min(90,(top-bottom)*camera.zoom/2+22)};
    if(row.selected)rows.unshift(row);else rows.push(row);
   }
  }
  collect(plan.areas);
  if(live)collect(live.areas);
  visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs);
 }
 function layerPlan(plan){
  if(!hiddenLayers.size)return plan;
  if(layerCache?.plan===plan)return layerCache.visible;
  const visible=nwAdminLayerPlan(plan,hiddenLayers);
  // The filtered plan owns the view and its cache identity. Keep the unfiltered
  // survey as the source of anchors and obstacles, also in the tile worker.
  if(hiddenLayers.has('decor'))visible.hideDecor=true;
  else visible.decorPlan=plan;
  if(layers.solo==='decor')visible.decorOnly=true;
  layerCache={plan,visible};return visible;
 }
 function adminAllowed(view,kind=el('nw-kind').value){
  const origin=el('nw-origin-filter').value;
  if(filterCache?.view===view&&filterCache.kind===kind&&filterCache.origin===origin)return filterCache.ids;
  const ids=nwAdminFilter(view.document.project,layers.excluded,kind,origin);filterCache={view,kind,origin,ids};return ids;
 }
 function adminExisting(view=host.view()){return new Set(view.document.project.world.entities.map(e=>e.id));}
 function adminSync(view=host.view()){
  if(!view)return;
  const existing=adminExisting(view),select=el('nw-saved-groups'),prior=select.value,rows=savedGroups.list(existing);
  const blank=doc.createElement('option');blank.value='';blank.textContent='Choose saved group';
  select.replaceChildren(blank,...rows.map(r=>{const o=doc.createElement('option');o.value=r.name;o.textContent=r.name+' ('+r.available+'/'+r.count+')';return o;}));
  if(rows.some(r=>r.name===prior))select.value=prior;
  el('nw-group-save').disabled=!selectedIds.length||!!review||!!gesture;
  el('nw-group-recall').disabled=!select.value||!!review||!!gesture;el('nw-group-delete').disabled=!select.value||!!review||!!gesture;
  el('nw-focus-selection').disabled=!selectedIds.length||!!gesture;el('nw-select-related').disabled=!selectedIds.length||!!review||!!gesture;
 }
 function adminIdle(){if(gesture||review||landDraft||insertionDraft||stampDraft){status('Finish or cancel the current edit first',false,'warning');return false;}return true;}
 function adminFocus(){
  if(gesture||!selectedIds.length)return;
  const view=host.view(),{width,height}=dimensions(),next=nwAdminFocus(view.plan,moveSelection(),width,height,review?.plan);
  if(next){navigatorUI?.stop();navigatorUI?.record(camera,next);clearHover();camera=next;paint();}
 }
 function adminReveal(ids,view){
  const selected=new Set(ids);let changed=false;
  for(const e of view.document.project.world.entities)if(selected.has(e.id)&&hiddenLayers.has(e.kind)){layers.change('show',e.kind);changed=true;}
  if(changed)syncLayers();
 }
 function adminCloseMenu(){insertContextPoint=null;roadContextPoint=null;roadSplitContext=null;vertexContextPoint=null;ringContextPoint=null;workbench.closeContext();}
 function startDistance(origin){
  if(!adminIdle()||!workbench.activate('measure'))return;
  weldPick=null;moveKey=false;clearHover();
  el('nw-survey-mode').value=surveyMode='distance';
  surveyReset();
  if(origin)recordSurveyPoint(origin);
  canvas.focus({preventScroll:true});paint();
 }
 function surveyReset(off=false){
  surveyCursor=null;
  ruler.hidden=off||surveyMode!=='distance';
  surveyPoints=[];surveyDone=false;surveyHit=null;surveyView=host.view();
  if(off){surveyMode='off';el('nw-survey-mode').value='off';}
  el('nw-survey-result').textContent=surveyMode==='off'?'Choose a survey mode':'Click measurement points; drag or middle-drag to pan';
  el('nw-survey-finish').disabled=true;el('nw-survey-back').disabled=true;
 }
 function surveyReport(){
  el('nw-survey-back').disabled=!surveyPoints.length;
  el('nw-survey-finish').disabled=surveyDone||!((surveyMode==='path'&&surveyPoints.length>=2)||(surveyMode==='area'&&surveyPoints.length>=3));
  const count=surveyPoints.length,required=surveyMode==='distance'?2:surveyMode==='angle'?3:null;
  if(surveyDone||required===count){
   try{const result=nwSurveyMeasure(surveyMode,surveyPoints);surveyDone=true;el('nw-survey-finish').disabled=true;el('nw-survey-result').textContent=nwSurveyText(result);}
   catch(e){surveyDone=false;el('nw-survey-finish').disabled=!(surveyMode==='area'||surveyMode==='path');el('nw-survey-result').textContent=e.message;}
  }else el('nw-survey-result').textContent=count+' point(s)'+(required?' / '+required:' · Finish when ready');
 }
 function surveyClick(screen){
  const view=host.view();if(surveyView!==view||surveyDone)surveyReset();
  if(surveyPoints.length===NW_SURVEY_LIMIT||surveyMode==='distance'&&surveyPoints.length===2||surveyMode==='angle'&&surveyPoints.length===3){el('nw-survey-result').textContent='Remove a point or clear the survey first';return;}
  const {width,height}=dimensions(),raw=nwScreenToWorld(screen,camera,width,height);
  surveyHit=null;const mode=el('nw-geometry-snap').value;
  if(mode!=='off'&&el('nw-survey-snap').checked){
   const inventory=nwSnapInventory(layerPlan(view.plan),[],camera,width,height,Number(el('nw-snap-radius').value),Number(el('nw-snap-pixel-cap').value));
   surveyHit=nwSnapDisplacement(inventory,raw,{dx:0,dy:0},mode);
  }
  recordSurveyPoint(surveyHit?.target||raw);
 }
 function recordSurveyPoint(point){
  surveyCursor=null;
  if(Math.abs(point.x)>NW_LIMITS.coordinate||Math.abs(point.y)>NW_LIMITS.coordinate){el('nw-survey-result').textContent='Point outside world coordinate limits';return;}
  surveyPoints.push({x:point.x,y:point.y});surveyReport();
 }
 function alignCamera(view,rect){
  if(!rect.width||!rect.height)return;
  const center={x:rect.left+rect.width/2,y:rect.top+rect.height/2};
  if(!camera||layoutFitPending){
   const plan=layerPlan(view.plan),d=view.document;
   const detail=el('nw-display-mode').value!=='physical'&&
    (layers.solo==='decor'||!layers.solo&&el('nw-scatter-detail').checked);
   const bounds=nwPngBounds({plan,project:d.project,appearance:d.canvas,palette:d.palette,scatter:d.scatter},
    {filtered:plan!==view.plan,detail});
   camera=workbench.fit(bounds,nwFitCamera);layoutFitPending=false;
  }
  else if(canvasCenter&&(center.x!==canvasCenter.x||center.y!==canvasCenter.y))camera=nwPanCamera(camera,canvasCenter.x-center.x,canvasCenter.y-center.y);
  // Only the embedded tour starts focused. Keep the actual layout fit
  // for Previous View, but render the first visible camera directly.
  if(starting&&opening&&!openingFit&&view.document.project.world.name==='High Pass'){
   openingFit=camera;
   camera=nwFitCamera(passView,rect.width,rect.height);
  }
  canvasCenter=center;
 }
 function paintScene(navigating,queued,restoring){
  const view=host.view();if(!view)return;
  const weldButton=el('nw-junction-weld');weldButton.disabled=!!review||!!gesture||!selectedId||!view.plan.junctions.some(j=>j.id===selectedId);
  workbench.render({review,gesture,buildingEdit:buildingGesture(gesture),placement:insertionDraft?.live||stampDraft?.quick,roadDraft:(!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft),error:diagnosticError,inspection:inspectorInfo,roots:inspectorRoots,world:view.document.project.world});
  const rect=canvas.getBoundingClientRect(),{width,height}=rect;
  if(!width||!height){lastSize=null;return;}
  const ratio=win.devicePixelRatio||1;
  const backing=nwMapBacking(width,height,ratio);
  lastSize={width,height,ratio};
  alignCamera(view,rect);
  // Pointer input can follow a wheel, tab return or idle restore before
  // the queued callback runs. Resolve it under the aligned camera once,
  // so a second callback cannot redraw the same frame just for hover.
  if(queued&&hoverFrame!==null){
   win.cancelAnimationFrame(hoverFrame);
   updateHover(false);
  }
  if(stubCache?.view!==view||stubCache.review!==review){
   const roots=review?.intent?.targetIds??(review?.intent?.targetId?[review.intent.targetId]:[]),ids=new Set((review?.effects??[]).filter(e=>e.kind==='road'&&e.action==='translate'&&!roots.includes(e.id)).map(e=>e.id));
   stubCache={view,review,followers:ids.size?nwStubFollowersForSelection(view.document.project,roots).filter(f=>ids.has(f.roadId)):[]};
  }
  shownStubFollowers=review?stubCache.followers:gesture?.descriptor?.stubFollowers??[];stubPanel.hidden=!shownStubFollowers.length;stubFocus.disabled=!review;stubSummary.textContent=shownStubFollowers.length+' short connected road'+(shownStubFollowers.length===1?' will':'s will')+' move with this junction.'+(!review&&shownStubFollowers.length?' Drag preview · not validated.':'');
  const transform=gesture?.transform;
  const vertexLive=gesture?.vertex&&gesture.moved&&gesture.base===view?(gesture.boundary?.corner?nwCornerVisual(view.plan,gesture.boundary.guide,gesture.boundary.corner,gesture.dx,gesture.dy):nwVertexVisual(view.plan,gesture.boundary?.guide??vertexGuide,gesture.keys,gesture.dx,gesture.dy)):null;
  const live=gesture?.edit&&gesture.moved&&gesture.base===view?nwLiveVisual(gesture.descriptor,transform?(gesture.sample?transform==='rotate'?{angle:gesture.sample.angleDegrees*Math.PI/180}:{scaleX:gesture.sample.factorX??gesture.sample.factor,scaleY:gesture.sample.factorY??gesture.sample.factor}:null):{dx:gesture.dx-gesture.offset.dx,dy:gesture.dy-gesture.offset.dy}):null;
  if(live&&transform){
   el('nw-live-feedback').textContent=(transform==='rotate'?gesture.sample.angleDegrees+'°':gesture.grip?gesture.sample.factorX+'× X · '+gesture.sample.factorY+'× Y'+(gesture.grip.localFrame?' · local axes':''):gesture.sample.factor+'×')+' · preview only'+(gesture.angularHit?' · '+(gesture.alignment?.label||'angle snap: '+gesture.angularHit.kind):'');
  }else if(live){
   live.feedback=nwLiveFeedback(gesture.inventory,live,gesture,gesture.snap,gesture.step,gesture.axis);
   live.motionGuide={start:gesture.start,dx:(gesture.dx-gesture.offset.dx)*gesture.camera.zoom,dy:-(gesture.dy-gesture.offset.dy)*gesture.camera.zoom,axis:gesture.axis};
   if(buildingGesture(gesture)){
    el('nw-live-feedback').textContent=live.feedback.measurement;
    // The old bounding-box warning is superseded by the isolated host check.
    live.feedback=null;
   }else el('nw-live-feedback').textContent=live.feedback.measurement+' · '+live.feedback.hint;
  }else if(vertexLive)el('nw-live-feedback').textContent=gesture.dx+' m, '+gesture.dy+' m · preview only';
  else el('nw-live-feedback').textContent='';
  // A moving object is drawn exactly once, on the frozen visual scene
  // captured at pointerdown. Neither the accepted pose nor the previous
  // reviewed pose is drawn underneath its live replacement.
  themeEditor?.sync();scatterEditor?.sync();appearanceEditor?.sync();artworkEditor?.sync();matchingEditor?.sync();artworkImporter?.sync();artworkPacks?.sync();presetEditor?.sync();presetUpdatesEditor?.sync();artworkUpdatesEditor?.sync();
  // Only the presentation plan changes during a width drag. Validate once on release.
  const sizing=roadSizing?.base===view&&roadSizing.id===selectedId&&!review?roadSizing:null;
  const widthPlan=sizing?.valid?{...view.plan,roads:view.plan.roads.map(row=>sizing.ids.has(row.id)?{...row,width:sizing.width}:row)}:null;
  const quickPlan=compactPlan(view);
  const characterDraft=cardDraft?.view===view&&cardDraft.id===selectedId&&!review?cardDraft.character:null;
  const roofDraft=cardDraft?.view===view&&cardDraft.id===selectedId&&!review&&cardDraft.request.operation==='roof-setting'?cardDraft.request:null;
 const scene=presentation.scene({plan:layerPlan(live?gesture.background:vertexLive||review?.plan||widthPlan||quickPlan||view.plan),palette:themeEditor?.draftActive?themeEditor.draft.palette:review?.themeState?review.themeState.palette:review?.intent.operation==='city-palette'?review.palette:view.document.palette,entities:view.document.project.world.entities,revision:view.revision,worldId:view.document.project.world.id,scatter:review?.scatterState??view.document.scatter??null,project:review?.artworkProject??review?.scatterProject??view.document.project,matching:themeEditor?.draftActive?themeEditor.draft.matching:review?.themeState?review.themeState.matching:matchingEditor?.draftActive?matchingEditor.draft:Object.hasOwn(review??{},'matchingState')?review.matchingState:view.document.matching??null,artwork:themeEditor?.draftActive?themeEditor.draft.artwork:review?.themeState?review.themeState.artwork:artworkUpdatesEditor?.draftActive?artworkUpdatesEditor.draft:artworkEditor?.draftActive?artworkEditor.draft:Object.hasOwn(review??{},'artworkState')?review.artworkState:view.document.artwork??null,appearance:characterDraft??(themeEditor?.draftActive?themeEditor.draft.canvas:review?.themeState?review.themeState.canvas:presetUpdatesEditor?.draftActive?presetUpdatesEditor.draft:presetEditor?.draftActive?presetEditor.draft:appearanceEditor?.draftActive?appearanceEditor.draft:Object.hasOwn(review??{},'canvasState')?review.canvasState:view.document.canvas??null),draft:!!(widthPlan||characterDraft||live||vertexLive||review||quickPlan||themeEditor?.draftActive)});
  const displayMode=el('nw-display-mode').value;
  budget.configure([scene.worldId,scene.revision,width,height,ratio,backing.width,backing.height,displayMode,el('nw-render-quality').value].join('|'));
  const movingCamera=(navigating||restoring)&&!doc.hidden&&displayMode!=='physical'&&!scene.draft&&!review&&
   !roadDraft&&!landDraft&&!insertionDraft&&!stampDraft&&!imagery?.drawing&&
   !collection?.placing&&!bridgePick?.dragging&&(!gesture||!gesture.edit&&!gesture.box&&!gesture.vertex&&!gesture.transform&&!gesture.pivotDrag);
  // Keep the original distant overview. Only a live camera can opt into
  // further temporary reductions. Full draws and exports ignore the budget.
  const adaptive=movingCamera&&el('nw-adaptive-navigation').checked;
  const baseline=navigating&&camera.zoom<.5&&displayMode!=='physical';
  const pressure=adaptive&&navigating?budget.detail(performance.now()):0;
  const detail=baseline?0:pressure;
  const overview=baseline||detail>0;
  // Keep the native backing in the budget key. A temporary surface must
  // never reset the sample window or change the CSS camera coordinates.
  const {width:cw,height:ch,dpr,limited}=pressure&&backing.dpr>1
   ?nwMapBacking(width,height,1):backing;
  // Shrink first, including a switch between portrait and landscape.
  if(canvas.height>ch)canvas.height=ch;
  if(canvas.width!==cw)canvas.width=cw;
  if(canvas.height!==ch)canvas.height=ch;
  ctx.setTransform(limited?cw/width:dpr,0,0,limited?ch/height:dpr,0,0);
  quality.hidden=!limited;
  if(limited)quality.textContent='Map resolution reduced to '+cw+' × '+ch+' to limit memory use.';
  // Each frame starts with Canvas's default stroke shape. Carrier painters
  // preserve state; previous-frame roads must not change territory strokes
  // beneath translucent imported materials on the next repaint.
  ctx.lineJoin='miter';ctx.lineCap='butt';
  const diagnostics=el('nw-render-diagnostics').checked,started=diagnostics||movingCamera?performance.now():0;
  const roofStats=nwRenderPresentation(ctx,nwComposePresentation(scene,{camera,width,height,dpr,quality:el('nw-render-quality').value,mode:el('nw-display-mode').value,groundDetail:el('nw-ground-detail').checked,waterDetail:el('nw-water-detail').checked,roadDetail:el('nw-road-detail').checked,previewArchitecture:el('nw-preview-architecture')?.checked??false,scatterDetail:!layers.solo&&el('nw-scatter-detail').checked,architecture:{roofDetail:el('nw-roof-detail').checked,roofProfile:el('nw-roof-profile').value,roofMaterial:el('nw-roof-material').value,roofHeight:Number(el('nw-roof-height').value),lightAngle:Number(el('nw-light-angle').value),lightIntensity:Number(el('nw-light-intensity').value),lightColor:el('nw-light-color').value,roofShadows:el('nw-roof-shadows').checked}}),{overview,contrastOutlines:!workbench.fullControls,roofDraft,mountainDraft:cardDraft?.view===view&&cardDraft.id===selectedId&&!review?cardDraft.mountain:null,lighting:displayUI?.lighting,terrainMode:displayUI?.terrainMode,keepRoofs:detail===1,selected:live?null:moveSelection(),live,hover:gesture?null:hoverId,marquee:gesture?.box&&gesture.moved?{start:gesture.start,end:gesture.end}:null});
  if(adaptive&&restoring)budget.rememberFull(performance.now()-started);
  else if(adaptive)budget.sample(performance.now()-started,!overview);
  const statsOutput=el('nw-render-stats');
  statsOutput.hidden=!diagnostics;
  if(diagnostics)statsOutput.dataset.motion=baseline?'overview':detail===1?'textures':detail===2?'simple':'full';
  if(diagnostics){
   const ms=(performance.now()-started).toFixed(1),r=roofStats;
   statsOutput.textContent='Scene draw '+ms+' ms · '+(r?'Procedural roofs '+r.detailed+' detailed, '+r.simple+' simplified, '+r.culled+' culled · Cache '+r.entries+' entries, '+r.hits+' hits, '+r.misses+' misses, '+r.bypassed+' uncached':'Procedural roofs inactive');
  }
  scatterEditor?.draw(ctx,{camera,width,height});
  if(NW_TERRAIN_ADMISSION)drawBuildingLabels(ctx,view,layerPlan(live?gesture.background:vertexLive||review?.plan||view.plan),live,width,height);
  const followerIds=new Set(shownStubFollowers.map(f=>f.roadId));
  if(followerIds.size){ctx.save();ctx.strokeStyle='#a76612';ctx.lineWidth=3;ctx.setLineDash([5,3]);for(const row of (live?.roads??review?.plan.roads??[])){if(!followerIds.has(row.id))continue;ctx.beginPath();const a=nwWorldToScreen(row.points[0],camera,width,height);ctx.moveTo(a.x,a.y);for(const p of row.points.slice(1)){const q=nwWorldToScreen(p,camera,width,height);ctx.lineTo(q.x,q.y);}ctx.stroke();for(const p of [row.points[0],row.points.at(-1)]){const q=nwWorldToScreen(p,camera,width,height);ctx.beginPath();ctx.arc(q.x,q.y,8,0,2*Math.PI);ctx.stroke();}}ctx.restore();}
  const overlay=diagnosticOverlay(view);if(!live)nwDrawDiagnosticOverlay(ctx,overlay,camera,width,height);paintBridgePick(width,height);paintRoadDraft(width,height);paintLandDraft(width,height);paintInsertionDraft(width,height);paintStampDraft(width,height);imagery?.paintDraft(ctx,camera,width,height);const stampHint=collection?.paintGhost(ctx,camera,width,height);if(stampHint)el('nw-live-feedback').textContent=stampHint;
  if(surveyMode!=='off'&&surveyView===view&&!review&&!live){
   const preview=surveyMode==='distance'&&surveyPoints.length===1&&surveyCursor&&!gesture;
   const points=preview?[surveyPoints[0],nwScreenToWorld(surveyCursor,camera,width,height)]:surveyPoints;
   nwDrawSurvey(ctx,points,surveyDone&&surveyMode==='area',camera,width,height);
   if(surveyHit)nwDrawSnap(ctx,surveyHit,camera,width,height);
   if(surveyMode==='distance'){
    const distance=points.length===2?Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y).toFixed(3)+' m':'';
    const prompt=surveyDone?'Click to restart':surveyPoints.length?'Click end point':'Click start point';
    const text=[distance,prompt,'Esc to exit'].filter(Boolean).join('  ·  ');
    if(ruler.textContent!==text)ruler.textContent=text;
   }
  }
  if(gesture?.geometryHit){nwDrawSnap(ctx,gesture.geometryHit,camera,width,height);el('nw-live-feedback').textContent+=gesture.weldHit?' · release to review junction weld':' · geometry snap: '+gesture.geometryHit.kind;}
  else if(gesture?.geometryInventory?.overflow)el('nw-live-feedback').textContent+=' · geometry snap unavailable (dense viewport)';
  else if(gesture?.geometryMode&&!gesture.geometryInventory)el('nw-live-feedback').textContent+=' · invalid geometry snapping settings';
  if(!live&&surveyMode==='off'&&vertexMode()==='off'&&settlementPicking())
   nwDrawSettlementBorders(ctx,layerPlan(review?.plan||view.plan).areas,adminAllowed(view),selectedId,hoverId,camera,width,height);
  if(surveyMode==='off'&&vertexMode()!=='off'&&vertexGuide){nwDrawVertexGuide(ctx,vertexLive||review?nwVertexGuide(vertexLive||review.plan,selectedId):vertexGuide,vertexMode(),review?[]:vertexKeys,camera,width,height,!!review);}
  if(vertexLive&&vertexGuide?.kind==='terrainBand'&&!gesture.boundary&&!gesture.dx&&!gesture.dy){
   if(gesture.feedback)placement.clear();
   gesture.feedback=false;el('nw-preview-label').textContent='Terrain unchanged';
   el('nw-live-feedback').textContent='';
  }else if(vertexLive&&vertexGuide?.kind==='terrainBand'&&!gesture.boundary&&vertexBase===view&&vertexKeys.length){
   const g=gesture,q=vertexIntent('move',g.dx,g.dy);
   const error=terrainDragIssue(g,q);
   const options={pointer:g.pointer,auto:el('nw-auto-commit-gesture').checked,error};
   const request=error?null:{gesture:q,targetId:q.targetId};
   el('nw-preview-label').textContent=placement.drawGesture(ctx,g.base,request,options,q.polygons,
    p=>nwWorldToScreen(p,camera,width,height),width,height);
   el('nw-live-feedback').textContent=g.dx+' m, '+g.dy+' m';
   g.feedback=true;
  }
  if(buildingGesture(gesture))drawBuildingGesture(gesture,live||vertexLive,width,height);
  if(guidesVisible())
   nwDrawAreaHandles(ctx,visibleAreaHandles(view,width,height,live||vertexLive),!!review||!!gesture?.edit||!!gesture?.vertex,workbench.handleMode());
  if(surveyMode==='off'&&vertexMode()==='off'&&!gesture&&frontageGuide&&(!review||review.intent.operation==='frontage'))nwDrawFrontageGuide(ctx,frontageGuide,review?.intent.operation==='frontage'||el('nw-frontage-pick').checked?selectedFrontageEdge():null,camera,width,height,el('nw-frontage-pick').checked);
  vertexControls();const appearanceAcknowledged=appearanceEditor?.reviewAcknowledged(review)??true;el('nw-apply').disabled=!review||!!gesture||!appearanceAcknowledged;collection?.sync();imagery?.sync();
  weldButton.textContent=weldPick?'Cancel weld':'Weld to junction';weldButton.setAttribute('aria-pressed',String(!!weldPick));
  el('nw-weld-hint').textContent=weldPick?'Source junction '+weldPick.sourceId.split(':').at(-1)+' · choose a distinct destination on map · Esc cancels':review?.intent.operation==='junction-weld'?'Review weld · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies · Esc cancels':'';
  const busy=!!review||!!gesture||(!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft),groupChosen=!!el('nw-saved-groups').value;
  el('nw-next-disconnected').disabled=busy||vertexMode()!=='off'||!disconnectedIds.length;
  for(const button of el('nw-details').querySelectorAll('[data-nw-access-service]'))button.disabled=busy;
  el('nw-group-save').disabled=busy||!selectedIds.length;el('nw-group-recall').disabled=busy||vertexMode()!=='off'||!groupChosen;el('nw-group-delete').disabled=busy||!groupChosen;el('nw-select-related').disabled=busy||vertexMode()!=='off'||!selectedIds.length;el('nw-focus-selection').disabled=!!gesture||!selectedIds.length;
  paintRoadProfile(view,live,vertexLive,width,height);
  if(!live)showFacts();
  syncHistory();el('nw-generate').disabled=busy;el('nw-open').disabled=busy;
  navigatorUI?.update();
  el('nw-zoom').textContent=camera.zoom.toFixed(2)+' px/m';
  return overview;
 }
 function queuePaint(){mapFrames.queue();}
 function clearHover(){
  hideCursorTip?.();hidePlus();handleHint=null;hoverCount=0;halo.hidden=true;
  const redraw=!!hoverId&&!selectedIds.includes(hoverId);
  if(hoverFrame!==null){win.cancelAnimationFrame(hoverFrame);hoverFrame=null;}
  hoverPoint=null;hoverId=null;el('nw-hover').textContent='';canvas.style.cursor='crosshair';
  return redraw;
 }
 // Royal Roadbuilder: transient world-coordinate draft only. Resolve a
 // unique visible junction by identity; never create a coincident stand-in.
 function roadDrawPoint(screen){
  const view=host.view(),{width,height}=dimensions(),p=nwScreenToWorld(screen,camera,width,height);
  const inv=nwWeldSnapInventory(layerPlan(view.plan),null,adminAllowed(view,'junction'),camera,width,height);
  if(!inv)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Road drawing: junction targeting unavailable; zoom in',{},'editor');
  const hits=inv.rows.filter(r=>Math.hypot(r.point.x-p.x,r.point.y-p.y)<=inv.radius);
  if(hits.length>1)throw new NwDiagnosticError('INVALID_INPUT','Road drawing: ambiguous junction; zoom in',{},'editor');
  if(hits.length)return {node:{junctionId:hits[0].id},point:hits[0].point};
  // Drawing onto a visible road uses the existing optional geometry snap.
  // Keep the exact target point (not the rounded movement displacement),
  // then let the ordinary crossroads engine prove the actual connection.
  const mode=el('nw-geometry-snap').value;
  if(mode!=='off'){
   const plan=layerPlan(view.plan),allowed=adminAllowed(view,'road'),inventory=nwSnapInventory({areas:[],roads:plan.roads.filter(r=>allowed.has(r.id)),paths:[],junctions:[]},[],camera,width,height,Number(el('nw-snap-radius').value),Number(el('nw-snap-pixel-cap').value));
   if(!inventory||inventory.overflow)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Road drawing: road targeting unavailable; zoom in',{},'editor');
   const hit=nwSnapDisplacement(inventory,p,{dx:0,dy:0},mode);
   if(hit){const point={x:hit.target.x||0,y:hit.target.y||0};return {node:point,point,roadId:hit.targetId};}
  }
  const point={x:p.x||0,y:p.y||0};return {node:point,point};
 }
 function creationBlock(kind){
  const layer=kind==='building-functional'?'building':kind;
  const title=layer==='decor'?'Decor':layer==='building'?'Buildings':layer;
  if(layers.solo&&layers.solo!==layer)return 'Leave layer isolation to place items on '+title+'.';
  if(layers.locked.has(layer))return 'Unlock '+title+' in Layers first.';
  if(layers.hidden.has(layer))return 'Show '+title+' in Layers first.';
  return '';
 }
 function insertAtContext(kind,start=insertContextPoint,live=false){
  if(!start||start.base!==host.view()||review||gesture||landDraft||roadDraft||insertionDraft||stampDraft)return;
  if(!nwInsertionRequest(kind,start.point))return;
  const denial=creationBlock(kind);if(denial)return warn(denial);
  const initial=nwInsertionRequest(kind,start.point);
  clearReview();insertionDraft={base:start.base,kind,point:start.point,live};
  placement.configure(kind,live);
  el('nw-insert-width').value=String(initial.maxX-initial.minX);el('nw-insert-depth').value=String(initial.maxY-initial.minY);
  el('nw-insert-height').value='3';el('nw-insert-angle').value='0';el('nw-insert-frontage').value='auto';
  canvas.focus({preventScroll:true});status(live?'Click to place · Shift-drag draws a rectangle · Esc cancels':'Position footprint · click or '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Shift-drag draws rectangle · Esc cancels');paint();
 }
 function insertionPoint(screen){
  const {width,height}=dimensions();return nwScreenToWorld(screen,camera,width,height);
 }
 function insertionOptions(){
  const number=id=>{const raw=el(id).value.trim();return raw?Number(raw):NaN;};
  return {width:number('nw-insert-width'),depth:number('nw-insert-depth'),height:number('nw-insert-height'),angleDegrees:number('nw-insert-angle'),frontage:el('nw-insert-frontage').value};
 }
 function sampleInsertionRectangle(anchor,point){
  const rectangle=nwInsertionRectangle(anchor,point,insertionDraft?.live?insertionOptions().angleDegrees:0);if(!rectangle||!insertionDraft)return;
  insertionDraft.point=rectangle.point;el('nw-insert-width').value=String(rectangle.width);el('nw-insert-depth').value=String(rectangle.depth);if(!insertionDraft.live)el('nw-insert-angle').value='0';
 }
 function repeatingPlacement(){return insertionDraft?.live&&placement.repeating();}
 function resumePlacement(d){
  const base=host.view();
  if(!base||base.session!==d.base.session||review||gesture)return;
  workbench.clearObject();
  insertionDraft={...d,base};
  canvas.focus({preventScroll:true});status('Keep placing · Esc finishes');paint();
 }
 let insertionRoof=null;
 const repeatedPlacements=new WeakMap();
 function finishInsertion(screen=null){
  const d=insertionDraft;if(!d||gesture||d.base!==host.view())return;
  const denial=creationBlock(d.kind);if(denial)return warn(denial);
  if(screen)d.point=insertionPoint(screen);
  const repeat=repeatingPlacement();
  const q=nwPlacementFootprint(d.kind,d.point,insertionOptions())?.request;if(!q){warn('Invalid footprint dimensions or position','Check the size and position before placing this object');paint();return;}
  try{
   insertionRoof=d.live&&q.operation==='building-create'?placement.building.settings():null;
   try{previewEditorRequest(q,{session:d.base.session,revision:d.base.revision});}
   finally{insertionRoof=null;}
   if(repeat&&review)repeatedPlacements.set(review,d);
   if(d.live&&review?.effects.length&&review.effects.every(effect=>effect.action==='create')&&host.isReviewCurrent(review)){
    integration.api.edit.apply(integration.reviewIdFor(review),review.effects.map(effect=>effect.id));
    return;
   }
   el('nw-preview-label').textContent='REVIEW — insert '+d.kind+' · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies';paint();
  }catch(error){
   if(d.base===host.view()&&!review){
    insertionDraft=d;
    if(d.live){placement.reject(q,error);status(nwPlacementReason(error.message),true,'error','Placement blocked · map unchanged');paint();return;}
   }
   reportError(error);paint();
  }
 }
 function showPlacementRoof(){
  return el('nw-display-mode').value!=='physical'&&el('nw-roof-detail').checked;
 }
 function paintInsertionDraft(width,height){
  const d=insertionDraft,active=!!d&&d.base===host.view();
  el('nw-insert-panel').hidden=!active;if(!active)return;
  el('nw-insert-height-row').hidden=!d.kind.startsWith('building');el('nw-insert-angle-row').hidden=!d.live&&!d.kind.startsWith('building');el('nw-insert-frontage-row').hidden=d.kind!=='building-functional';
  el('nw-preview-label').textContent='Place '+(d.kind==='building-functional'?'functional building':d.kind)+(d.live?' · click to place':' · click or '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews');
  const footprint=nwPlacementFootprint(d.kind,d.point,insertionOptions()),q=footprint?.request;
  const building=d.live&&d.kind.startsWith('building');
  const clearance=building&&footprint?Math.max(...footprint.outer.map(p=>Math.abs(p.y-d.point.y)))*camera.zoom:0;
  const color=d.live?placement.draw(d.base,q,nwWorldToScreen(d.point,camera,width,height),width,height,clearance):'#087b83';
  if(building)placement.building.sync(placement.preview()?.roof);
  if(!q){el('nw-live-feedback').textContent='Invalid footprint dimensions or position · Esc cancels';return;}
  const {w,h,angle,outer}=footprint,points=outer.map(p=>nwWorldToScreen(p,camera,width,height));
  const paintedRoof=building&&showPlacementRoof();
  if(paintedRoof)nwDrawPlacementRoof(ctx,outer,{camera,width,height},d.base.document,placement.preview(),placement.building.settings(),displayUI?.lighting);
  ctx.save();ctx.strokeStyle=color;ctx.fillStyle=paintedRoof?'transparent':color+'33';ctx.lineWidth=building?3:2;if(!building)ctx.setLineDash([5,3]);
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(const p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath();ctx.fill();ctx.stroke();ctx.setLineDash([]);
  if(q.frontage&&q.frontage!=='auto'){
   const index={south:0,east:1,north:2,west:3}[q.frontage],a=points[index],b=points[(index+1)%4];
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle='#d48612';ctx.lineWidth=4;ctx.stroke();
  }
  ctx.restore();
  el('nw-live-feedback').textContent=w.toFixed(2)+' × '+h.toFixed(2)+' m'+(angle?' · '+angle+'°':'')+(d.live?' · Esc finishes':' · preview only · Esc cancels');
 }
 function startRoadDraft(){
  const start=roadContextPoint;if(!start||start.base!==host.view()||review||gesture)return;
  const width=Number(el('nw-road-width').value);
  if(!Number.isFinite(width)||width<.01||width>NW_LIMITS.coordinate){warn('Choose a positive road width in Create road tools');return;}
  clearReview();roadDraft={base:start.base,width,nodes:[start.hit.node],points:[start.hit.point],hover:null};
  canvas.focus({preventScroll:true});status('Road drawing: click to add junctions · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Esc cancels');paint();
 }
 function finishRoadDraft(){
  const draft=roadDraft;if(!draft||draft.base!==host.view())return;
  let q={operation:'road-draw',nodes:draft.nodes,width:draft.width};
  if(draft.automaticPath)q={operation:'automatic-crossing',edit:{operation:'path-create',points:draft.points,width:draft.width}};
  else if(draft.crossing||el('nw-road-with-bridge')?.checked){const kind=draft.crossing??'road';q={operation:'crossing-create',carrier:{kind,[kind==='road'?'nodes':'points']:kind==='road'?draft.nodes:draft.points,width:draft.width},spans:[bridgeSpanFields()]};}
  try{previewEditorRequest(q);el('nw-preview-label').textContent='REVIEW — road drawing · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies';paint();}
  catch(error){
   // Public review cleared transient state before attempting verification.
   // Restore only the still-current visual draft, never an approval token.
   if(draft.base===host.view()&&!review){roadDraft=draft;roadDraft.hover=null;}
   reportError(error);paint();
  }
 }
 function roadDrawClick(point){
  if(!roadDraft||roadDraft.base!==host.view()){clearReview();paint();return;}
  try{
   if(roadDraft.nodes.length>=12){warn('Drawing has twelve nodes · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Backspace removes last');return;}
   const hit=roadDrawPoint(point);
   if(roadDraft.points.some(p=>p.x===hit.point.x&&p.y===hit.point.y)){warn('Choose a distinct junction position');return;}
   roadDraft.nodes.push(hit.node);roadDraft.points.push(hit.point);roadDraft.hover=null;
   if(roadDraft.crossing==='road'&&roadDraft.nodes.length===2||!roadDraft.crossing&&(hit.node.junctionId&&roadDraft.nodes.length>1||roadDraft.nodes.length===12)){finishRoadDraft();return;}
   status('Road drawing: '+roadDraft.nodes.length+' nodes · click to extend · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Esc cancels');paint();
  }catch(error){reportError(error);}
 }
 // Living Canvas uses a detached draft and the existing public land commands.
 function landDrawPoint(screen){
  const view=host.view(),{width,height}=dimensions(),raw=nwScreenToWorld(screen,camera,width,height),mode=el('nw-geometry-snap').value;
  let hit=null;if(mode!=='off'){
   const inventory=nwSnapInventory(layerPlan(view.plan),[],camera,width,height,Number(el('nw-snap-radius').value),Number(el('nw-snap-pixel-cap').value));
   hit=nwSnapDisplacement(inventory,raw,{dx:0,dy:0},mode);
  }
  const p=hit?.target||raw;
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>NW_LIMITS.coordinate||Math.abs(p.y)>NW_LIMITS.coordinate)throw new NwDiagnosticError('INVALID_INPUT','Land drawing point outside coordinate limits',{},'editor');
  return {point:{x:p.x||0,y:p.y||0},hit};
 }
 const paletteBusy=()=>!!(review||gesture||insertionDraft||landDraft||roadDraft||stampDraft||bridgePick||weldPick||imagery?.drawing||surveyMode!=='off'||vertexMode()!=='off'||el('nw-frontage-pick').checked);
 function showPaletteReview(text,base,description){
  const proposed=host.previewPalette(text,base);
  landDraft=null;
  clearDiagnostic();clearHover();review=proposed;
  el('nw-effects').textContent=description;
  el('nw-preview-label').textContent='REVIEW — Palette';
  status('Review city style, then Apply or Cancel');
  paint();
 }
 function startGroundDraft(spec){
  if(paletteBusy()||spec.before!==host.view())throw new NwDiagnosticError('STALE_REVIEW','Finish the current edit before drawing ground paint');
  clearReview();moveKey=false;
  landDraft={base:spec.before,kind:'ground paint',groundPaint:spec.finish,polygons:spec.polygons,append:spec.append,ring:spec.ring,holePolygonIndex:spec.holePolygonIndex,points:[],hover:null};
  canvas.focus({preventScroll:true});status('Ground paint: click vertices · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Esc cancels');paint();
 }
 function startGroundBrush(spec){
  if(paletteBusy()||spec.before!==host.view())throw new NwDiagnosticError('STALE_REVIEW','Finish the current edit before painting');
  clearReview();moveKey=false;
  landDraft={base:spec.before,brush:spec,points:[],hover:null};
  canvas.focus({preventScroll:true});
  status((spec.erase?'Eraser':'Brush')+' ready · drag on the map · Esc cancels');
  paint();
 }
 function brushPoint(event){
  const {width,height}=dimensions();
  return nwScreenToWorld(local(event),camera,width,height);
 }
 function sampleGroundBrush(event){
  const draft=landDraft;
  if(!draft?.brush||draft.base!==host.view()||!gesture?.paintBrush){cancelGesture();return;}
  try{
   for(const sample of event.getCoalescedEvents?.()??[])nwAppendBrushSample(draft.points,brushPoint(sample),draft.brush.radius);
   nwAppendBrushSample(draft.points,brushPoint(event),draft.brush.radius);
   draft.hover={point:draft.points.at(-1)};
   queuePaint();
  }catch(error){clearReview();reportError(error);}
 }
 function finishGroundBrush(){
  const draft=landDraft;
  if(!draft?.brush||!draft.points.length||draft.base!==host.view()){clearReview();paint();return;}
  try{
   showPaletteReview(draft.brush.finish(draft.points),draft.base,draft.brush.erase?'Erase from selected paint layer':'Decorative brush stroke');
  }catch(error){clearReview();reportError(error);}
 }
 function paintGroundBrush(d,width,height){
  const xy=point=>nwWorldToScreen(point,camera,width,height);
  const color=d.brush.erase?'#df866e':'#92d7b2';
  ctx.save();
  if(d.points.length){
   ctx.globalAlpha=.35;
   nwDrawPaintStroke(ctx,d.points,d.brush.radius,xy,camera.zoom,color);
  }
  if(d.hover){
   const p=xy(d.hover.point);
   ctx.globalAlpha=1;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(d.brush.erase?[6,4]:[]);
   ctx.beginPath();ctx.arc(p.x,p.y,d.brush.radius*camera.zoom,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
  el('nw-preview-label').textContent=(d.brush.erase?'ERASER':'BRUSH')+' · release to Review';
  el('nw-live-feedback').textContent=(d.brush.radius*2)+' m diameter · '+d.points.length+' points';
 }
 function startLandDraft(modeOverride=null,indexOverride=null){
  if(review||gesture||roadDraft||landDraft||insertionDraft||stampDraft){blocked();return;}
  const mode=modeOverride??el('nw-land-draw-kind').value,append=mode==='append-hole'||mode==='append-part',reshape=mode==='reshape'||append,view=host.view(),target=reshape?view.document.project.world.entities.find(e=>e.id===selectedId):null;
  if(reshape&&(selectedIds.length!==1||!['parcel','region','settlement','waterBody',...(append?['building']:[])].includes(target?.kind))){warn('Select one eligible area to edit its boundary');return;}
  const building=target?.kind==='building',polygons=append?(building?view.plan.areas.find(e=>e.id===target.id).polygons:target.geometry.polygons):[],hole=mode==='append-hole',index=hole?(indexOverride??Number(el('nw-land-draw-polygon').value)-1):null;
  if(hole&&(!Number.isInteger(index)||index<0||index>=polygons.length||polygons[index].holes.length>=NW_LIMITS.rings-1)){warn('Choose an existing polygon number with room for a hole');return;}
  if(mode==='append-part'&&polygons.length>=NW_LIMITS.polygons){warn('Polygon part limit reached');return;}
  clearReview();el('nw-vertex-mode').value='off';el('nw-frontage-pick').checked=false;vertexKeys=[];syncVertexOptions();moveKey=false;
  const waterRing=target?.kind==='waterBody'&&mode==='reshape'?(el('nw-water-ring').value||'0:0').split(':').map(Number):[0,0];
  if(target?.kind==='waterBody'&&mode==='reshape'&&(!Number.isInteger(waterRing[0])||!Number.isInteger(waterRing[1])||waterRing[1]<0||!target.geometry.polygons[waterRing[0]]||(waterRing[1]>0&&!target.geometry.polygons[waterRing[0]].holes[waterRing[1]-1]))){warn('Choose a current shoreline or island ring');return;}
  if(mode==='forest'){
   if(scatterEditor.pending||scatterEditor.open){warn('Finish or close the vegetation editor first.');return;}
   landDraft={base:view,kind:'forest',points:[],hover:null,polygons:[],ring:'outer'};
   canvas.focus({preventScroll:true});status('Click to draw a forest · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Esc cancels');
   paint();return;
  }
  if(mode==='mountain'){
   landDraft={base:view,kind:'terrainBand',mountain:true,deltaMm:10000,points:[],hover:null,polygons:[],ring:'outer'};
   canvas.focus({preventScroll:true});status('Draw on one level · Click the first point to finish · Esc cancels');
   paint();return;
  }
  landDraft={base:view,waterRing,waterReshape:target?.kind==='waterBody'&&mode==='reshape',originalWaterPolygons:target?.kind==='waterBody'?target.geometry.polygons:null,bridgeChanges:el('nw-water-with-bridge')?.checked?[bridgeDeclaration(el('nw-water-bridge-mode').value==='adjust')]:null,kind:target?.kind||(mode==='river-route'?'waterBody':mode),river:mode==='river-route',waterKind:el('nw-water-kind').value,waterName:el('nw-water-name').value,width:Number(el('nw-water-width').value),targetId:target?.id||null,polygons,ring:hole?'hole':'outer',append,holePolygonIndex:index,pose:building?target.geometry.transform:null,points:[],hover:null};
  canvas.focus({preventScroll:true});status(landDraft.river?'Draw one river route · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Esc cancels':append?'Draw one new '+(hole?'hole in polygon '+(index+1):'separate polygon part')+' · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Esc cancels':'Land drawing: click vertices · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Esc cancels');paint();
 }
 function landDraftRing(d){
  if(d.river)return nwConstructRiverBanks(d.points,d.width).polygons;
  if(d.waterReshape){const replacement=nwLandRingAddition([],d.points,'outer')[0].outer,[part,ring]=d.waterRing;return d.originalWaterPolygons.map((p,i)=>i!==part?p:ring===0?{...p,outer:replacement}:{...p,holes:p.holes.map((h,j)=>j===ring-1?[...replacement].reverse():h)});}
  return nwLandRingAddition(d.polygons,d.points,d.ring,d.holePolygonIndex??d.polygons.length-1);
 }
 function nextLandRing(ring){
  const d=landDraft;if(!d||d.append||d.river||gesture||d.base!==host.view())return;
  try{
   const polygons=landDraftRing(d);
   // Redraw replaces exactly one ring. Subsequent rings extend that result.
   const part=d.waterReshape?d.waterRing[0]:d.ring==='hole'?(d.holePolygonIndex??polygons.length-1):polygons.length-1;
   if(ring==='outer'&&polygons.length>=NW_LIMITS.polygons||ring==='hole'&&polygons[part].holes.length>=NW_LIMITS.rings-1)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Native land ring limit reached',{},'editor');
   // Ring additions never mutate previous geometry. Keep the original click order for editing.
   (d.finished??=[]).push({points:d.points,polygons:d.polygons,ring:d.ring,waterReshape:d.waterReshape,holePolygonIndex:d.holePolygonIndex});
   d.waterReshape=false;d.holePolygonIndex=ring==='hole'?part:null;
   d.polygons=polygons;d.ring=ring;d.points=[];d.hover=null;clearDiagnostic();canvas.focus({preventScroll:true});paint();
  }catch(error){reportError(error);paint();}
 }
 function backLandPoint(){
  const d=landDraft;
  if(!d.points.length&&d.finished?.length){
   Object.assign(d,d.finished.pop());
   status('Previous ring reopened · Backspace removes a point · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews');
  }else d.points.pop();
  d.hover=null;clearDiagnostic();canvas.focus({preventScroll:true});paint();
 }
 function finishLandDraft(){
  const d=landDraft;if(!d||gesture||d.base!==host.view())return;
  try{
   if(d.shared){if(d.hover)finishSharedEdge(d,d.hover.point);return;}
   const polygons=d.append||d.points.length?landDraftRing(d):d.polygons;
   if(!polygons.length)throw new NwDiagnosticError('INVALID_INPUT','Draw an exterior ring first',{},'editor');
   if(d.kind==='forest'){
    const reason=creationBlock('decor');
    if(reason){warn(reason);return;}
    let count=0;
    try{count=scatterEditor.reviewForest(d.base,polygons).scatter.planted}
    catch(error){
     // An empty planting is rejected by the host before it issues a review.
     if(error.message!=='This distribution would leave the map unchanged')throw error;
    }
    if(!count){
     clearReview();
     throw new NwDiagnosticError('INVALID_INPUT','No trees fit here. Extend the boundary onto open ground or draw a larger forest.',{},'editor');
    }
    el('nw-preview-label').textContent='Forest · '+count+(count===1?' tree':' trees');
    status('Review the forest · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies · Esc cancels');
    return;
   }
   if(d.groundPaint){
    if(d.append&&d.points.length<3)throw new NwDiagnosticError('INVALID_INPUT','Draw at least three vertices for the new ring');
    showPaletteReview(d.groundPaint(polygons),d.base,'Decorative ground fill');
    return;
   }
   let q;
   if(d.mountain){
    const names=new Set(d.base.document.project.world.entities.filter(e=>e.kind==='terrainBand').map(e=>e.payload.name));
    const prefix=d.deltaMm<0?'Depression ':'Mountain ';
    let n=1;while(names.has(prefix+n))n++;
    q={operation:'terrain-create',name:prefix+n,parentId:d.support.id,deltaMm:d.deltaMm,polygons};
   }
   else if(d.kind==='building'){
    const ring=d.ring==='hole'?polygons[d.holePolygonIndex].holes.at(-1):polygons.at(-1).outer,{cos,sin}=nwPoseBasis(d.pose.rotation);
    const points=ring.map(p=>{const x=p.x-d.pose.x,y=p.y-d.pose.y;return {x:cos*x+sin*y||0,y:-sin*x+cos*y||0};});
    q={operation:'building-ring-add',targetId:d.targetId,polygonIndex:d.ring==='hole'?d.holePolygonIndex:null,points};
   }else{
    const operation=d.kind==='parcel'?(d.targetId?'land-reshape-polygon':'land-create-polygon'):(d.targetId?'container-reshape-polygon':'container-create-polygon');
    q={operation,polygons,...(d.targetId?{targetId:d.targetId}:d.kind==='parcel'?{}:{containerKind:d.kind,...(d.kind==='waterBody'?{waterKind:d.river?'river':d.waterKind,name:d.waterName}:{})})};
   }
   if(d.kind==='waterBody'&&d.bridgeChanges){q={operation:'water-crossing',water:{...q,operation:q.operation.replace('-polygon','')},bridges:d.bridgeChanges};}
   completingTerrain=d.kind==='terrainBand';
   try{previewEditorRequest(q,d.kind==='building'?{session:d.base.session,revision:d.base.revision}:undefined);}
   finally{completingTerrain=false;}
   if(d.mountain){
    const effect=review?.effects[0];
    if(review?.intent.operation==='terrain-create'&&review.effects.length===1&&effect.action==='create'&&effect.kind==='terrainBand'&&host.isReviewCurrent(review)){
     const {width,height}=dimensions(),anchor=nwWorldToScreen(d.points[0],camera,width,height);
     commitReview([effect.id],true);
     if(selectedId===effect.id)workbench.pick(anchor);
     return;
    }
   }
   el('nw-preview-label').textContent='REVIEW — land drawing · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies';paint();
  }catch(error){if(d.base===host.view()&&!review){landDraft=d;d.hover=null;}reportError(error);paint();}
 }
 function startSharedEdgePick(targetId,otherId){
  if(review||gesture||landDraft||roadDraft||insertionDraft||stampDraft)return;
  const view=host.view(),entities=view.document.project.world.entities;
  const rect=id=>{
   const e=entities.find(e=>e.id===id&&e.kind==='parcel'),p=e?.geometry.polygons;
   if(!p||p.length!==1||p[0].holes.length||p[0].outer.length!==4)return null;
   const r=p[0].outer,b={minX:Math.min(...r.map(v=>v.x)),maxX:Math.max(...r.map(v=>v.x)),minY:Math.min(...r.map(v=>v.y)),maxY:Math.max(...r.map(v=>v.y))};
   return r.every(v=>[b.minX,b.maxX].includes(v.x)&&[b.minY,b.maxY].includes(v.y))?b:null;
  };
  const a=rect(targetId),b=rect(otherId);
  if(!a||!b||targetId===otherId){warn('Choose two distinct rectangular parcels');return;}
  const vertical=a.minY===b.minY&&a.maxY===b.maxY&&(a.maxX===b.minX||b.maxX===a.minX),horizontal=a.minX===b.minX&&a.maxX===b.maxX&&(a.maxY===b.minY||b.maxY===a.minY);
  if(!vertical&&!horizontal){warn('Parcels must share a complete edge');return;}
  clearReview();el('nw-vertex-mode').value='off';el('nw-frontage-pick').checked=false;vertexKeys=[];syncVertexOptions();moveKey=false;
  landDraft={base:view,shared:true,targetId,otherId,axis:vertical?'x':'y',lo:vertical?a.minY:a.minX,hi:vertical?a.maxY:a.maxX,old:vertical?Math.max(a.minX,b.minX):Math.max(a.minY,b.minY),points:[],hover:null};
  canvas.focus({preventScroll:true});status('Shared edge: click its new position · Esc cancels');paint();
 }
 function finishSharedEdge(d,point){
  if(!d||!point||d.base!==host.view())return;
  try{previewEditorRequest({operation:'land-shared-edge',targetId:d.targetId,otherId:d.otherId,cut:point[d.axis]});el('nw-preview-label').textContent='REVIEW — shared edge · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies';paint();}
  catch(error){if(d.base===host.view()&&!review){landDraft=d;d.hover=null;}reportError(error);paint();}
 }
 function landDrawClick(screen){
  const d=landDraft;if(!d||d.base!==host.view())return;
  try{const {point}=landDrawPoint(screen);
   if(d.shared){finishSharedEdge(d,point);return;}
   if(d.mountain&&d.points.length>=3){
    const {width,height}=dimensions(),first=nwWorldToScreen(d.points[0],camera,width,height);
    if(Math.hypot(screen.x-first.x,screen.y-first.y)<=10||point.x===d.points[0].x&&point.y===d.points[0].y){
     finishLandDraft();return;
    }
   }
   if(d.points.length>=NW_LIMITS.vertices)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Ring vertex limit reached',{},'editor');
   if(d.points.some(p=>p.x===point.x&&p.y===point.y)){warn('Choose a distinct vertex · '+nwPreferenceLabel(editorPreferences.keys.apply)+' closes the ring for review');return;}
   if(d.mountain&&!d.points.length){
    const base=nwMountainBase(d.base.plan,point);
    if(!base){warn('Start a little farther from the mountain edge.');return;}
    d.support=base;
   }
   d.points.push(point);d.hover=null;clearDiagnostic();paint();
  }catch(error){reportError(error);paint();}
 }
 function paintLandDraft(width,height){
  const d=landDraft;
  // Long refusal details must leave the canvas centre available for
  // continuing a terrain ring. Keep all diagnostics accessible by scrolling.
  if(NW_TERRAIN_ADMISSION){
   const strip=el('nw-review-strip'),drawing=d?.kind==='terrainBand';
   strip.style.maxHeight=drawing?'40%':'';
   strip.style.overflowY=drawing?'auto':'';
  }
  el('nw-land-draw-start').disabled=!!d||!!review||!!gesture||!!roadDraft||!!insertionDraft||!!stampDraft;
  for(const id of ['nw-land-draw-hole','nw-land-draw-part','nw-land-draw-review','nw-land-draw-back'])el(id).disabled=!d||!!d.brush||!!gesture||!!d.shared||(d.append||d.river)&&['nw-land-draw-hole','nw-land-draw-part'].includes(id);
  syncMountainDirection(d);
  paintDraftControls.hidden=!d?.groundPaint&&!d?.brush;
  for(const button of [paintDraftHole,paintDraftPart,paintDraftBack,paintDraftReview])button.hidden=!!d?.brush;
  paintDraftHole.disabled=paintDraftPart.disabled=!d?.groundPaint||d.append||!!gesture;
  paintDraftBack.disabled=!d?.points.length||!!gesture;
  paintDraftReview.disabled=!!gesture;
  if(!d||d.base!==host.view())return;
  if(d.brush){paintGroundBrush(d,width,height);return;}
  if(d.shared){
   const line=(cut,color,dashed)=>{const a=d.axis==='x'?{x:cut,y:d.lo}:{x:d.lo,y:cut},b=d.axis==='x'?{x:cut,y:d.hi}:{x:d.hi,y:cut},p=nwWorldToScreen(a,camera,width,height),q=nwWorldToScreen(b,camera,width,height);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.setLineDash(dashed?[5,3]:[]);ctx.stroke();};
   ctx.save();line(d.old,'#888888',true);if(d.hover)line(d.hover.point[d.axis],'#087b83',false);ctx.restore();
   el('nw-preview-label').textContent='Click to review the shared edge';el('nw-live-feedback').textContent=d.axis.toUpperCase()+' coordinate · '+(d.hover?d.hover.point[d.axis].toFixed(3)+' m':'choose position')+' · preview only';return;
  }
  const xy=p=>nwWorldToScreen(p,camera,width,height),trace=(points,close)=>{if(!points.length)return;const first=xy(points[0]);ctx.moveTo(first.x,first.y);for(const v of points.slice(1)){const q=xy(v);ctx.lineTo(q.x,q.y);}if(close)ctx.closePath();};
  ctx.save();ctx.strokeStyle='#087b83';ctx.fillStyle='rgba(8,123,131,.15)';ctx.lineWidth=2;
  if(d.kind==='forest'){ctx.strokeStyle='#17654a';ctx.fillStyle='rgba(46,126,70,.20)'}
  for(const p of d.polygons){ctx.beginPath();trace(p.outer,true);for(const h of p.holes)trace(h,true);ctx.fill('evenodd');ctx.stroke();}
  const points=[...d.points,...(d.hover?[d.hover.point]:[])];if(d.river&&points.length>=2){try{const banks=nwConstructRiverBanks(points,d.width);ctx.beginPath();for(const p of banks.polygons)trace(p.outer,true);ctx.fillStyle='rgba(70,157,200,.3)';ctx.fill('evenodd');ctx.stroke();}catch{ctx.strokeStyle='#ac3f35';}}ctx.beginPath();trace(points,!d.river&&points.length>=3);
  if(d.kind==='forest'&&points.length>=3)ctx.fill('evenodd');
  if(d.mountain&&points.length>=3){const lower=d.deltaMm<0;ctx.fillStyle=lower?'rgba(66,121,132,.30)':'rgba(190,140,70,.30)';ctx.fill();ctx.strokeStyle=lower?'#365e65':'#925529';}ctx.setLineDash([5,3]);ctx.stroke();ctx.setLineDash([]);
  for(const v of d.points){const p=xy(v);ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();ctx.stroke();}
  if(d.mountain){
   const ready=d.points.length>=3;
   if(d.points.length){
    const p=xy(d.points[0]);
    ctx.beginPath();ctx.arc(p.x,p.y,ready?8:5,0,Math.PI*2);
    ctx.fillStyle=ready?'#126854':'#fffaf0';ctx.strokeStyle=ready?'#fffaf0':'#126854';ctx.fill();ctx.stroke();
   }
   ctx.restore();if(d.hover?.hit)nwDrawSnap(ctx,d.hover.hit,camera,width,height);
   el('nw-preview-label').textContent=d.points.length?'Elevation · '+d.support.heightMm/1000+' m → '+(d.support.heightMm+d.deltaMm)/1000+' m':(d.deltaMm<0?'Lower':'Raise')+' by 10 m';
   el('nw-live-feedback').textContent=(ready?'Click the first point or press '+nwPreferenceLabel(editorPreferences.keys.apply)+' to finish':'Place at least three points')+' · Backspace removes a point · Esc cancels';
   return;
  }
  ctx.restore();if(d.hover?.hit)nwDrawSnap(ctx,d.hover.hit,camera,width,height);
  if(d.kind==='forest'){
   el('nw-preview-label').textContent='Forest · '+d.points.length+' vertices';
   el('nw-live-feedback').textContent=(d.points.length<3?'Place at least three points':nwPreferenceLabel(editorPreferences.keys.apply)+' reviews')+' · Backspace removes a point · Esc cancels';
   return;
  }
  el('nw-preview-label').textContent=d.groundPaint?'Paint the ground · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews':'Draw an outline · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews';
  el('nw-live-feedback').textContent=(({terrainBand:'Mountain',waterBody:'Water',building:'Building',parcel:'Parcel',settlement:'Settlement',region:'Region'})[d.kind]||'Outline')+' · '+(d.ring==='hole'?'Cut a hole':d.append?'Add another part':'Draw outline')+' · '+d.points.length+(d.points.length===1?' point':' points');
 }
 let profileCache=null;
function elevationTrace(view,live,vertexLive){
 const drawing=roadDraft&&roadDraft.base===view;
 const staticRoad=!drawing&&!live&&!vertexLive;
 let rows=[];
 if(drawing){
  if(roadDraft.automaticPath||roadDraft.crossing||el('nw-road-with-bridge')?.checked)return;
  const ps=roadDraft.points.slice();
  if(roadDraft.hover)ps.push(roadDraft.hover.point);
  for(let i=1;i<ps.length;i++)rows.push({points:ps.slice(i-1,i+1),width:roadDraft.width});
 }else if(vertexLive)rows=vertexLive.roads.filter(r=>r.id===selectedId);
 else if(live?.roads.length){
  const chosen=new Set(moveSelection());
  rows=live.roads.filter(r=>chosen.has(r.id));
  if(!rows.length&&inspectorInfo?.kind==='junction')rows=live.roads.slice(0,1);
 }else if(staticRoad){
  const ids=new Set(moveSelection());
  rows=view.plan.roads.filter(r=>ids.has(r.id));
 }
 if(!rows.length)return;
 const m=nwCreateStructureMeter(350000);
 if(profileCache?.view!==view){
  const w=view.document.project.world,bands=view.plan.areas.filter(a=>a.kind==='terrainBand').sort((a,b)=>b.depth-a.depth);
  profileCache={view,bands,shoulders:bands.map(worldShoulder).filter(Boolean),model:bands.some(b=>b.id.startsWith(rel10dPrefix)),es:new Map(w.entities.map(e=>[e.id,e])),cliffs:roadCliffs(w,m)};
 }
 const {bands,model,shoulders,es,cliffs}=profileCache;
 if(!bands.length)return;
 const ground=p=>model&&rel10dState?rel10dState.model.sample(p.x,p.y)?.height??0:
  (bands.find(b=>nwGeometryPointLocation(p,b.polygons,m)==='inside')?.heightMm??0)/1000+shoulders.reduce((h,s)=>h+s.at(p.x,p.y),0);
 const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
 if(!drawing){
  rows=rows.filter(r=>['ordinary','ramp'].includes(es.get(r.id)?.payload.class));
  if(!rows.length)return;
  if(rows.length>1){
   const runs=hillsideRuns(rows,es,view.document.project.world,moveSelection(),m,staticRoad);
   const primary=runs.find(run=>run.some(r=>r.id===selectedId))??runs.reduce((a,b)=>a.length>=b.length?a:b);
   const fit=!staticRoad&&refitStations(primary,es,cliffs,m);
   rows=fit?[{...primary[0],points:fit.points}]:primary;
  }
 }
 const trace=[],landings=[],crossings=[],sections=[];
 let total=0;
 for(const row of rows){
  const ps=row.points,stations=[0];
  for(let i=1;i<ps.length;i++)stations.push(stations.at(-1)+distance(ps[i-1],ps[i]));
  const length=stations.at(-1);if(length<.001)continue;
  function at(s){
   let j=1;while(j<stations.length-1&&stations[j]<s)j++;
   const a=ps[j-1],b=ps[j],t=(s-stations[j-1])/(stations[j]-stations[j-1]||1);
   return {x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),s:total+s};
  }
  const cuts=[0,length];
  if(drawing){
   const [a,b]=ps;
   const stationsOnRoad=cliffs.length?crossedRoadStations(a,b,es,m):[];
   for(const p of roadLandings({operation:'road-draw',nodes:ps.map(({x,y})=>({x:x||0,y:y||0})),width:row.width},cliffs,es,m,stationsOnRoad).nodes.slice(1,-1)){
    const d=distance(a,p);cuts.push(d);landings.push(at(d));
   }
   for(const d of stationsOnRoad){cuts.push(d);crossings.push(at(d))}
  }else{
   if(!staticRoad)for(const d of profileLandingCuts(es.get(row.id),ps,cliffs,m)){cuts.push(d);landings.push(at(d))}
   if(row!==rows.at(-1))landings.push(at(length));
  }
  cuts.sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i];if(b-a<1e-6)continue;
   const nodes=[a,...stations.filter(s=>s>a&&s<b),b].map(at);
   const bed=staticRoad&&model&&rel10dState?.drape?.records.get(row.id);
   const ramp=bed?bed.ramp:nodes.some((p,j)=>j&&drawnRoadClass(nodes[j-1],p,cliffs,m)==='ramp');
   const h=ground(nodes[0]),end=ground(nodes.at(-1)),n=Math.min(128,Math.max(ramp?32:2,Math.ceil((b-a)/1.5)));
   sections.push({a:at(a),b:at(b),low:h,high:end,run:b-a,width:row.width??6,limit:.25,ramp,bed,reverse:row.reverse,offset:total+a,index:Math.max(0,trace.length-1),n});
   for(let j=trace.length?1:0;j<=n;j++){
    m.spend();const t=j/n,p=at(a+(b-a)*t);
    trace.push({...p,z:ramp?h+(end-h)*t:ground(p)});
   }
  }
  total+=length;
 }
 if(trace.length<2)return;
 if(!staticRoad||!model)roadGrades(sections);
 let peak=0;
 for(const s of sections){
  const profile=s.bed?.profile??s.profile;
  if(profile){
   peak=Math.max(peak,profile.stats.peak);
   for(let i=0;i<=s.n;i++){
    const p=trace[s.index+i],d=p.s-s.offset;
    p.z=profile.height(s.bed&&s.reverse?s.run-d:d);
   }
  }else if(s.bed){
   for(let i=0;i<=s.n;i++){
    const p=trace[s.index+i];
    p.z=rel10dState.drape.at(p)??p.z;
   }
  }
 }
 if(staticRoad&&!sections.some(s=>s.ramp))return;
 return {trace,landings,crossings,total,peak,staticRoad};
}
function paintRoadProfile(view,live,vertexLive,width,height){
 canvas.removeAttribute('data-road-profile');
 if(review||!(live||vertexLive||roadDraft||selectedId&&inspectorInfo?.kind==='road'&&guidesVisible()))return;
 let profile;
 try{profile=elevationTrace(view,live,vertexLive)}
 catch(e){
  if(!(e instanceof NwDiagnosticError))throw e;
  profile={warning:/room for a (ramp|landing)/i.test(e.message)?'No room for a landing. Try a longer route.':'Preview unavailable. Review the road.'};
 }
 if(!profile)return;
 const {trace=[],landings=[],crossings=[],total,warning}=profile;
 const low=Math.min(...trace.map(p=>p.z)),high=Math.max(...trace.map(p=>p.z));
 if(!warning&&!landings.length&&high-low<.05)return;
 const xy=p=>nwWorldToScreen(p,camera,width,height),gold='#ffce70',ink='#113836';
 const size=Math.min(310,width-32),tall=warning?45:108,y=height-tall-64;
 const x=trace.some(p=>xy(p).x<size+32&&xy(p).y>y-12)?width-size-16:16;
 const caption=profile.staticRoad?profile.peak.toFixed(1)+'% peak ramp grade':landings.length+' landing'+(landings.length===1?'':'s');
 canvas.dataset.roadProfile=JSON.stringify({warning,landings,crossings,total,low,high,peak:profile.peak});
 ctx.save();
 try{
  ctx.lineJoin=ctx.lineCap='round';
  function mark(color){ctx.lineWidth=4.5;ctx.strokeStyle=ink;ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke()}
  let last=0;
  for(let i=1;!profile.staticRoad&&i<trace.length;i++){
   const a=trace[i-1],b=trace[i];
   if((b.s-last)*camera.zoom<38||(total-b.s)*camera.zoom<14||Math.abs(b.z-a.z)<.003*(b.s-a.s))continue;
   last=b.s;
   if([...landings,...crossings].some(p=>Math.abs(p.s-b.s)*camera.zoom<13))continue;
   const p=xy(a),q=xy(b);
   ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(q.y-p.y,q.x-p.x)+(a.z>b.z?Math.PI:0));
   ctx.beginPath();ctx.moveTo(-4,-4);ctx.lineTo(1,0);ctx.lineTo(-4,4);mark('#fff9e9');ctx.restore();
  }
  function dot(p,diamond){
   ctx.beginPath();
   if(diamond){ctx.moveTo(p.x,p.y-6);ctx.lineTo(p.x+6,p.y);ctx.lineTo(p.x,p.y+6);ctx.lineTo(p.x-6,p.y);ctx.closePath()}
   else ctx.arc(p.x,p.y,4,0,Math.PI*2);
   ctx.lineWidth=2;ctx.strokeStyle=ink;ctx.stroke();ctx.fillStyle=diamond?gold:'#fff';ctx.fill();
  }
  for(const p of crossings)dot(xy(p),false);
  if(!profile.staticRoad)for(const p of landings)dot(xy(p),true);
  if(size<230||y<32)return;
  ctx.translate(x,y);ctx.fillStyle='rgba(13,48,46,.96)';ctx.beginPath();ctx.roundRect(0,0,size,tall,13);ctx.fill();
  ctx.font='600 13px system-ui';ctx.textAlign='left';ctx.fillStyle='#fff9e9';
  if(warning){ctx.fillStyle=gold;ctx.fillText(warning,13,27,size-26);return}
  ctx.fillText(profile.staticRoad?'Road profile':'Elevation preview',14,23);
  ctx.textAlign='right';ctx.fillStyle=gold;ctx.fillText(caption,size-14,23);
  const point=p=>({x:16+p.s/total*(size-32),y:76-37*(p.z-low)/Math.max(1,high-low)});
  ctx.beginPath();
  for(const p of trace){const q=point(p);ctx.lineTo(q.x,q.y)}
  ctx.lineWidth=2;ctx.strokeStyle='#96ddd0';ctx.stroke();
  ctx.lineTo(size-16,80);ctx.lineTo(16,80);ctx.closePath();ctx.fillStyle='#83dcc733';ctx.fill();
  for(const p of trace){
   if(landings.some(l=>Math.abs(l.s-p.s)<1e-6))dot(point(p),true);
   else if(crossings.some(l=>Math.abs(l.s-p.s)<1e-6))dot(point(p),false);
  }
  ctx.font='12px system-ui';ctx.fillStyle='#eff7ee';
  ctx.fillText(trace.at(-1).z.toFixed(1)+' m',size-14,98);
  ctx.textAlign='left';ctx.fillText(trace[0].z.toFixed(1)+' m',14,98);
  ctx.textAlign='center';ctx.fillStyle='#bae1d8';ctx.fillText(Math.round(total)+' m long',size/2,98);
 }finally{ctx.restore()}
}
 function paintRoadDraft(width,height){
  if(!roadDraft||roadDraft.base!==host.view())return;
  const {points,hover}=roadDraft,xy=p=>nwWorldToScreen(p,camera,width,height);
  ctx.save();ctx.strokeStyle='#087b83';ctx.fillStyle='#86d4eb';ctx.lineCap='round';ctx.lineJoin='round';
  if(points.length&&(points.length>1||hover)){
   ctx.beginPath();const p=xy(points[0]);ctx.moveTo(p.x,p.y);
   for(const v of [...points.slice(1),...(hover?[hover.point]:[])]){const q=xy(v);ctx.lineTo(q.x,q.y);}
   ctx.globalAlpha=.75;ctx.lineWidth=Math.max(2,roadDraft.width*camera.zoom);ctx.stroke();ctx.globalAlpha=1;
  }
  for(const v of points){const p=xy(v);ctx.beginPath();ctx.arc(p.x,p.y,6,0,2*Math.PI);ctx.fill();ctx.lineWidth=2;ctx.stroke();}
  ctx.restore();
  if(hover?.node.junctionId)nwDrawSnap(ctx,{kind:'connect junction',target:hover.point},camera,width,height);
  else if(hover?.roadId)nwDrawSnap(ctx,{kind:'connect road',target:hover.point},camera,width,height);
  el('nw-live-feedback').textContent='Road draft · '+points.length+' nodes · '+roadDraft.width+' m width · preview only'+(hover?.node.junctionId?' · connect junction':hover?.roadId?' · connect road':'')+' · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Backspace removes last';
  el('nw-preview-label').textContent='Draw a road · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews';
 }
 function settlementPicking(){
  return workbench.active()==='select'&&['auto','settlement'].includes(el('nw-kind').value)&&!moveKey&&!landDraft&&!roadDraft&&!stampDraft&&!insertionDraft&&!weldPick&&!el('nw-frontage-pick').checked;
 }
 function selectionHits(point){
  const view=host.view();if(!view||!camera||!point)return [];
  if(pickView!==view){pickView=view;pickIds=new Set(view.document.project.world.entities.map(e=>e.id));}
  const {width,height}=dimensions(),p=nwScreenToWorld(point,camera,width,height);
  // Match visible review geometry, but never select preview-only creations.
  const allowed=adminAllowed(view);
  const plan=layerPlan(review?.plan||view.plan);
  const hits=nwPickNativeCandidates(plan,p,camera,el('nw-kind').value).filter(h=>pickIds.has(h.id)&&allowed.has(h.id));
  const ordered=(settlementPicking()||workbench.active()==='select'&&el('nw-kind').value==='building'&&!moveKey)?nwSettlementEdgeHits(plan,p,camera,allowed,hits):hits;
  if(workbench.active()==='select'&&!moveKey&&['auto','building'].includes(el('nw-kind').value)){
   const sign=visibleSigns.find(s=>Math.abs(point.x-s.x)<=s.w/2&&Math.abs(point.y-s.y)<=13);
   if(sign&&allowed.has(sign.id)&&pickIds.has(sign.id))return [{id:sign.id,kind:'building'},...ordered.filter(h=>h.id!==sign.id)];
  }
  return ordered;
 }
 function queueHover(point){
  hoverPoint=point;if(gesture||hoverFrame!==null)return;
  hoverFrame=win.requestAnimationFrame(()=>updateHover(true));
 }
 function updateHover(repaint){
   hoverFrame=null;if(gesture||!hoverPoint)return;
   hidePlus();handleHint=null;hoverCount=0;halo.hidden=true;
   const previous=hoverId;let hits=[];
   if(guidesVisible()&&!moveKey&&camera&&host.view()){
    const bridgeHandle=nwPickBridgeHandle(bridgeWidgetLayout(),hoverPoint);if(bridgeHandle){
     hoverId=null;markHandle(bridgeHandle,22);
     el('nw-hover').textContent=bridgeHandle.kind==='width'?'Bridge width · drag sideways · release to Review':(bridgeHandle.internal?'Section '+(bridgeHandle.intervalIndex+1)+' '+bridgeHandle.kind+' · shorten to separate bridge sections · release to Review':'Bridge '+bridgeHandle.kind+' · drag along its road or path · release to Review');handleHint=el('nw-hover').textContent;canvas.style.cursor='grab';
     if(repaint&&previous&&!selectedIds.includes(previous))paint();
     return;}
    const {width,height}=dimensions(),layout=visibleAreaHandles(host.view(),width,height),h=nwPickAreaHandle(layout,hoverPoint,9,workbench.handleMode());
    if(h&&(h.kind!=='pivot'||layout.handles.some(v=>v.kind==='rotate'||v.kind==='scale'))){
     hoverId=null;
     el('nw-hover').textContent=h.kind==='pivot'?(review?'Pivot · finish or discard the current edit first':'Pivot · drag to set rotation/scale center · double-click to reset'):h.kind==='rotate'?'Rotate · drag around pivot':h.kind==='move'?'Move · drag along '+h.axis.toUpperCase()+' axis':(h.edge||h.boundaryKey)?'Expand or contract this boundary · drag perpendicular to edge':'Expand or contract two adjacent boundaries · drag corner'+(layout.localFrame?' · building axes':'');
     handleHint=h.kind==='pivot'?(review?'Finish the edit to move the pivot':'Move pivot · Double-click to reset'):
      h.kind==='rotate'?'Rotate':h.kind==='move'?(h.axis==='x'?'Move horizontally':'Move vertically'):
      h.corner?'Resize corner':'Resize edge';
     markHandle(h,h.kind==='move'||h.kind==='rotate'?28:22);
     canvas.style.cursor=nwHandleCursor(h,layout);
     if(repaint&&previous&&!selectedIds.includes(previous))paint();
     return;
    }
   }
   if(!workbench.fullControls&&vertexMode()==='points'&&vertexGuide&&vertexBase===host.view()&&!review&&!moveKey&&camera){
    const {width,height}=dimensions(),point=nwVertexPick(vertexGuide,'points',hoverPoint,camera,width,height);
    if(point){
     hoverId=null;markHandle(nwWorldToScreen(point.point,camera,width,height),19);
     canvas.style.cursor='grab';
     if(repaint&&previous&&!selectedIds.includes(previous))paint();
     return;
    }
   }
   const add=edgePlus(hoverPoint);
   if(add){
    hoverId=null;showPlus(add);
    if(repaint&&previous&&!selectedIds.includes(previous))paint();
    return;
   }
   try{hits=selectionHits(hoverPoint);}catch{ /* A bounded inspection refusal is not an edit failure. */ }
   hoverCount=hits.length;hoverId=hits[0]?.id||null;
   el('nw-hover').textContent=hits.length?'Hover: '+hits[0].kind+(hits.length>1?' · '+hits.length+' overlapping · '+nwPreferenceLabel(editorPreferences.keys.cycle)+' to cycle':''):'';
   canvas.style.cursor=hoverId?'pointer':'crosshair';
   if(repaint&&previous!==hoverId&&(previous&&!selectedIds.includes(previous)||hoverId&&!selectedIds.includes(hoverId)))paint();
 }
 let overlapChoice=null;
 function selectAt(point,cycle=false,toggle=false){
  if(vertexMode()!=='off')return;
  const hits=selectionHits(point);
  if((cycle||toggle)&&!hits.length)return;

  let id=cycle?nwNextOverlap(hits,selectedIds):hits[0]?.id||null;
  if(!cycle&&!toggle&&hits[0]?.kind==='junction'&&el('nw-kind').value==='auto'){
   const project=host.view().document.project,landing=project.world.entities.find(e=>e.id===id);
   if(automaticJunction(landing)){
    const pair=project.world.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(id));
    if(pair.length===2&&roadRun(project,pair[0].id).includes(pair[1].id))
     id=hits.find(h=>pair.some(r=>r.id===h.id))?.id??id;
   }
  }
  if(toggle)inspectSelection(nwSelectionIds(selectedIds,[id],'toggle'));
  else if(id!==selectedId||selectedIds.length>1||!review&&!cycle)inspect(id);
  if(cycle&&!toggle)overlapChoice=point;
  if(!review&&!toggle&&inspectorInfo?.kind==='settlement')status('Settlement boundary · '+nwPreferenceLabel(editorPreferences.keys.vertices)+' edits vertices · Ownership stays unchanged');
  workbench.pick(point);queueHover(point);
 }
 function selectBox(g){
  if(vertexMode()!=='off')return;
  const {width,height}=dimensions(),a=nwScreenToWorld(g.start,g.camera,width,height),b=nwScreenToWorld(g.end,g.camera,width,height);
  const ids=new Set(g.base.document.project.world.entities.map(e=>e.id));
  const allowed=adminAllowed(g.base,g.kind),hits=nwBoxNativeCandidates(layerPlan(review?.plan||g.base.plan),a,b,g.kind).filter(h=>ids.has(h.id)&&allowed.has(h.id));
  if(hits.length){inspectSelection(nwSelectionIds(selectedIds,hits.map(h=>h.id),'add'));workbench.pick(g.end);}
  else paint();
 }
 let smartSnap=true;
 function smartBuilding(){
  return smartSnap&&!workbench.fullControls&&selectedIds.length===1&&inspectorInfo?.kind==='building';
 }
 function buildingGesture(g){
  return !workbench.fullControls&&g?.moved&&g.target===selectedIds&&selectedIds.length===1&&
   inspectorInfo?.kind==='building'&&(g.edit||g.boundary)&&g.base===host.view();
 }
 function boundaryRequest(g){
  const b=g.boundary;
  return b.corner?nwCornerIntent(b.entity,b.corner,g.dx,g.dy,b.frontage):nwBoundaryIntent(b.entity,b.side,g.dx,g.dy,b.frontage);
 }
 function transformRequest(g){
  return g.transform==='rotate'?{operation:'rotate',targetIds:[...moveSelection()],angleDegrees:g.sample.angleDegrees,...g.pivotFields}:
   {operation:'scale',mode:g.target.length===1?'resize':'group',targetIds:[...g.target],...g.sample,...(g.grip?.localFrame?{axisSpace:'local'}:{}),...g.pivotFields};
 }
 function translationRequest(request){
  return el('nw-unified').checked?{...request,operation:'translate',allowClearance:el('nw-adaptive').checked,allowReconstruction:el('nw-reconstruct').checked}:
   {...request,operation:el('nw-access-repair').checked?'translate-access':el('nw-adaptive').checked?'translate-adaptive':'translate-direct'};
 }
 function drawBuildingGesture(g,visual,width,height){
  const area=(visual??g.base.plan).areas.find(a=>a.id===selectedId);
  if(!area)return;
  const options={alignment:g.alignment?.label,pointer:g.pointer,solid:!!g.edit,auto:el('nw-auto-commit-gesture').checked};
  let request=null;
  try{
   if(g.transform&&!g.sample)options.error='Drag the handle away from the pivot';
   else if(!g.transform&&!g.dx&&!g.dy)options.error='No change';
   else{
    let q=g.boundary?boundaryRequest(g):g.transform?transformRequest(g):translationRequest({targetId:selectedId,dx:g.dx,dy:g.dy});
    if(g.transform==='rotate')q={...q,allowClearance:g.allowClearance};
    q=nwEditorConnectivityRequest(q,el('nw-allow-access-loss').checked,integration.api.edit.connectivityPolicy(),'building');
    request={gesture:q,targetId:selectedId};
   }
  }catch(error){options.error=nwPlacementReason(error.message);}
  const message=placement.drawGesture(ctx,g.base,request,options,area.polygons,p=>nwWorldToScreen(p,camera,width,height),width,height);
  if(g.alignment)nwDrawBuildingGuides(ctx,g.alignment.guides,p=>nwWorldToScreen(p,camera,width,height));
  el('nw-preview-label').textContent=message;
  el('nw-live-feedback').textContent=el('nw-live-feedback').textContent.replace(' · preview only','');
  g.feedback=true;
 }
 function restoreRejectedBuilding(g){
  if(!g.feedback||g.base!==host.view()||review||!diagnosticError)return;
  const raw=diagnosticError.message;
  if(g.transform)el(g.field).value=g.previousValue;
  else if(g.edit){el('nw-dx').value=g.previous.dx;el('nw-dy').value=g.previous.dy;}
  // Expected geometric refusals belong in the status line. Keep the
  // diagnostic panel for permission, resource and verification failures.
  if(/overlap|intersect|too close|crosses a road|invalid polygon|self.cross|zero area|degenerate/i.test(raw)){
   const reason=nwPlacementReason(raw,nwGetDiagnostic(diagnosticError)?.code);
   nwLedgerMeasure.watch?.explain(diagnosticError,reason);
   clearDiagnostic();el('nw-preview-label').textContent='Current map';status(reason,true);paint();
  }
 }
 function dropGesture(restore=true){
  const g=gesture;if(g?.feedback)placement.clear();gesture=null;el('nw-live-feedback').textContent='';
  if(g)mapFrames.cancel();
  if(g?.panOnly)canvas.classList.remove('nav-drag');
  if(g?.moved&&g.camera&&!g.edit&&!g.vertex&&!g.transform&&!g.pivotDrag)navigatorUI?.record(g.camera,camera);
  if(g&&canvas.hasPointerCapture(g.id))canvas.releasePointerCapture(g.id);
  if(g?.pivotDrag&&restore)syncPivot(g.priorPivot?.pivot);
  else if(g?.transform&&restore){el(g.field).value=g.previousValue;el('nw-preview-label').textContent='Current map';}
  else if(g?.edit&&restore){el('nw-dx').value=g.previous.dx;el('nw-dy').value=g.previous.dy;el('nw-preview-label').textContent='Current map';}
  return g;
 }
 function showFacts(){const s=host.factStats();el('nw-facts').textContent='Runtime facts: '+s.entries+' · hits '+s.hits+' · avoided '+s.avoidedWork+' work · cache overhead '+s.overheadWork+' work';}
 function clearReview(){placement.clear();roadSizing=null;cardDraft=null;imagery?.cancelDrawing();collection?.cancelPlacement();bridgePick=null;stampDraft=null;insertionDraft=null;el('nw-insert-panel').hidden=true;landDraft=null;roadDraft=null;roadContextPoint=null;weldPick=null;adminCloseMenu();if(surveyMode!=='off')surveyReset(true);clearDiagnostic();clearHover();dropGesture();host.cancelMove();review=null;nudge=null;el('nw-apply').disabled=true;el('nw-effects').textContent='';el('nw-preview-label').textContent='Current map';}
 function syncHistory(){const h=host.history();el('nw-undo').disabled=!!review||!!gesture||(!!roadDraft||!!landDraft||(!!insertionDraft&&!repeatingPlacement())||!!stampDraft)||!h.undo;el('nw-redo').disabled=!!review||!!gesture||(!!roadDraft||!!landDraft||(!!insertionDraft&&!repeatingPlacement())||!!stampDraft)||!h.redo;el('nw-history').textContent=h.undo+' undo · '+h.redo+' redo (max '+h.limit+')';}
 function syncClearanceOption(kind=el('nw-selected-kind').textContent){
  if(groupMode){el('nw-adaptive').disabled=!groupClearance||!el('nw-unified').checked;if(el('nw-adaptive').disabled)el('nw-adaptive').checked=false;el('nw-reconstruct').disabled=true;el('nw-reconstruct').checked=false;return;}
  el('nw-adaptive').disabled=kind!=='building'&&(!['road','junction'].includes(kind)||!el('nw-unified').checked);
  if(el('nw-adaptive').disabled)el('nw-adaptive').checked=false;
  el('nw-reconstruct').disabled=!['road','junction'].includes(kind)||!el('nw-unified').checked||!el('nw-adaptive').checked;
  if(el('nw-reconstruct').disabled)el('nw-reconstruct').checked=false;
 }
 // Keep full keys in form values and review data. Use short labels for
 // presentation, disambiguating matching local numbers across imports.
 function describeEffects(rows){
  const verbs={retire:'Remove',create:'Add',reshape:'Reshape',move:'Move'};
  return rows.map(e=>{
   if(workbench.fullControls)return (e.actor?e.actor+' ':'')+e.action+' '+e.kind+' '+e.id;
   const action=verbs[e.action]||displayKind(e.action);
   return action+' · '+displayKind(e.kind)+' #'+String(e.id).split(':').at(-1)+(e.actor==='automated'?' (automatic)':'');
  }).join('\n');
 }
 function displayKind(value){
  const names={accessPath:'Access path',waterBody:'Water',terrainBand:'Terrain',bridgeSpan:'Bridge',
   'access-binding':'Access link','member-of':'Membership','admin-owner':'Owner','access-required':'Functional'};
  return names[value]||String(value).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[-_]/g,' ').toLowerCase().replace(/^./,s=>s.toUpperCase());
 }
 function showDetails(info){
  const root=el('nw-details');root.replaceChildren();
  if(!info){root.textContent='Click the map or choose an entity.';return;}
  const add=(label,value)=>{
   const dt=doc.createElement('dt'),dd=doc.createElement('dd');dt.textContent=label;dd.textContent=String(value);root.append(dt,dd);
  };
  const g=info.geometry,p=info.payload,fmt=n=>Number(n.toFixed(3)).toString(),point=q=>fmt(q.x)+' m, '+fmt(q.y)+' m';
  const items=host.view().document.project.world.entities,objects=new Map(),counts=new Map();
  for(const obj of items){
   const number=obj.id.split(':').at(-1);
   counts.set(number,(counts.get(number)||0)+1);objects.set(obj.id,obj);
  }
  const reference=id=>{
   const obj=objects.get(id),number=id.split(':').at(-1);
   const label=obj?.payload?.name||obj?.payload?.label||displayKind(obj?.kind||'object');
   return label+' #'+(counts.get(number)>1?String(items.indexOf(obj)+1)+' (map order)':number);
  };
  const linkLabel=r=>(r.kind==='admin-owner'?'Owner':'Membership')+' → '+reference(r.targetId);
  add('Origin',info.origin==='authored'?'Hand placed':displayKind(info.origin));
  if(g.position)add('Position',point(g.position));
  if(g.transform){add('Position',point(g.transform));add('Rotation',fmt(g.transform.rotation*180/Math.PI)+'°');}
  if(g.polygons){add('Footprint',g.polygons.length+(g.polygons.length===1?' part, ':' parts, ')+g.polygons.reduce((n,q)=>n+q.outer.length,0)+' outer vertices');}
  if(g.interior)add('Interior control points',g.interior.length);
  if(g.points)add('Path points',g.points.length);
  if(p.name)add('Name',p.name);if(p.waterKind)add('Water type',p.waterKind);if(p.deckWidth!==undefined)add('Deck width',fmt(p.deckWidth)+' m');if(g.intervals)for(const [k,i] of g.intervals.entries())add('Carrier '+(k+1),i.carrierId+' · '+fmt(i.fromDistance)+' → '+fmt(i.toDistance)+' m');
  if(p.width!==undefined)add('Width',fmt(p.width)+' m');
  if(p.height!==undefined)add('Height',fmt(p.height)+' m');
  if(p.functionalClass)add('Building type',p.functionalClass==='access-required'?'Functional':'Decorative');
  if(p.functionalClass==='access-required'){
   const connected=info.relations.some(r=>r.kind==='access-binding'&&r.direction==='out');
   add('Pedestrian access',connected?'Connected':'Disconnected — access required');
   const dt=doc.createElement('dt'),dd=doc.createElement('dd');dt.textContent='Access paths';
   for(const [operation,label] of connected?[['access-disconnect','Disconnect access'],['access-regenerate','Regenerate access']]:[['access-reconnect','Reconnect access']]){
    const button=doc.createElement('button');button.type='button';button.dataset.nwAccessService=operation;button.textContent=label;
    button.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation,targetId:info.id});}catch(error){reportError(error);}});
    dd.append(button,doc.createTextNode(' '));
   }
   if(connected){
    const transfer=doc.createElement('button');transfer.type='button';transfer.dataset.nwAccessService='access-regenerate-transfer';transfer.textContent='Rebuild and keep rules';
    transfer.title='Carry access rules over to replacement paths. Existing locks and permissions still apply.';
    transfer.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation:'access-regenerate',targetId:info.id,transferPolicy:true});}catch(error){reportError(error);}});
    dd.append(transfer);
   }
   root.append(dt,dd);
  }
  if(p.class)add('Class',displayKind(p.class));
  if(p.role)add('Role',displayKind(p.role));
  if(p.rights)add('Rights',displayKind(p.rights));
  if(p.startId)add('Start junction',reference(p.startId));
  if(p.endId)add('End junction',reference(p.endId));
  if(['parcel','region','settlement'].includes(info.kind)){
   const dt=doc.createElement('dt'),dd=doc.createElement('dd'),query=doc.createElement('button'),summary=doc.createElement('span'),select=doc.createElement('button');
   dt.textContent='Buildings and roads';query.type='button';query.textContent='Count occupants';query.dataset.nwCensus='query';select.type='button';select.textContent='Select occupying buildings';select.dataset.nwCensus='select';select.disabled=true;
   let result=null;
   query.addEventListener('click',()=>{if(review||gesture)return;try{
    result=integration.api.world.getLandCensus(info.id);const c=result.counts;
    summary.textContent=c.occupied+' occupying buildings ('+c.contained+' contained, '+c.partialOverlap+' partial), '+c.boundaryContact+' boundary-only; roads: '+c.roadCenterlineContact+' centerline / '+c.roadCorridorContact+' corridor contacts; revision '+result.revision;
    select.disabled=!c.occupied;
   }catch(e){result=null;select.disabled=true;summary.textContent='Census unavailable: '+String(e.message).slice(0,200);}});
   select.addEventListener('click',()=>{if(!selectionUnlocked()||review||gesture||!result||host.view().revision!==result.revision||selectedId!==info.id)return;inspectSelection(result.buildings.filter(b=>['contained','partial-overlap'].includes(b.classification)).map(b=>b.id));});
   dd.append(query,doc.createTextNode(' '),summary,doc.createTextNode(' '),select);root.append(dt,dd);
  }
  {
   const dt=doc.createElement('dt'),dd=doc.createElement('dd'),query=doc.createElement('button'),output=doc.createElement('pre');
   dt.textContent='Editing permissions';query.type='button';query.textContent='Explain permissions';query.dataset.nwAuthorityAudit='query';output.dataset.nwAuthorityAudit='result';output.style.whiteSpace='pre-wrap';output.style.overflowWrap='anywhere';
   query.addEventListener('click',()=>{if(review||gesture||roadDraft||landDraft||insertionDraft||stampDraft)return;try{
    const r=integration.api.world.getAuthorityAudit(info.id);
    output.textContent=['Map version '+r.revision,'Applies in '+(r.scopes.map(reference).join(', ')||'this area'),...r.decisions.map(d=>displayKind(d.actor)+' · '+displayKind(d.action)+' · '+(d.allowedWithoutOptIn?'Allowed':d.allowedWithDefaultAllowance?'Conditional':'Blocked')+' ('+displayKind(d.reason)+(d.sources.length?' · '+d.sources.map(reference).join(', '):'')+')')].join('\n');
   }catch(e){output.textContent='Unable to check permissions. '+String(e.message).slice(0,200);}});
   dd.append(query,output);root.append(dt,dd);
  }
  {
   const w=host.view().document.project.world,dt=doc.createElement('dt'),dd=doc.createElement('dd'),kind=doc.createElement('select'),destination=doc.createElement('select'),existing=doc.createElement('select');
   dt.textContent='Area links';kind.dataset.nwAdmin='kind';destination.dataset.nwAdmin='destination';existing.dataset.nwAdmin='existing';
   const option=(select,value,label)=>{const q=doc.createElement('option');q.value=value;q.textContent=label;select.append(q);};
   option(kind,'admin-owner','Owner');option(kind,'member-of','Membership');option(destination,'','Choose destination');option(existing,'','Choose outgoing link');
   for(const e of w.entities)if(e.id!==info.id&&['region','settlement'].includes(e.kind))option(destination,e.id,reference(e.id));
   for(const r of w.relations)if(r.sourceId===info.id&&['admin-owner','member-of'].includes(r.kind))option(existing,r.id,linkLabel(r));
   const action=(name,label,make)=>{const b=doc.createElement('button');b.type='button';b.dataset.nwAdmin=name;b.textContent=label;b.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest(make());}catch(e){reportError(e);}});return b;};
   dd.append(kind,destination,action('attach','Review new link',()=>({operation:'admin-attach',sourceId:info.id,targetId:destination.value,relationKind:kind.value})),existing,action('reassign','Review reassignment',()=>({operation:'admin-reassign',relationId:existing.value,targetId:destination.value})),action('detach','Review unlinking',()=>({operation:'admin-detach',relationId:existing.value})));root.append(dt,dd);
  }
  {
   const dt=doc.createElement('dt'),dd=doc.createElement('dd'),panel=doc.createElement('details'),summary=doc.createElement('summary');dt.textContent='Protection';summary.textContent='Permissions and automatic changes';panel.append(summary);panel.dataset.nwLaw='panel';
   let built=false;panel.addEventListener('toggle',()=>{if(!panel.open||built)return;built=true;
   const w=host.view().document.project.world,record=w.entities.find(e=>e.id===info.id),make=(tag,name)=>{const e=doc.createElement(tag);e.dataset.nwLaw=name;return e;},option=(e,v,t)=>{const o=doc.createElement('option');o.value=v;o.textContent=t;e.append(o);};
   const mode=make('select','recovery');mode.setAttribute('aria-label','Automated recovery preset');for(const [v,t]of [['protect','Protect from automation'],['adapt','Allow automated adaptation'],['inherit','Inherit automated permissions']])option(mode,v,t);mode.value=record?.origin==='generated'?'adapt':'protect';
   const preset=make('button','preset');preset.type='button';preset.textContent='Review automatic changes';preset.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation:'policy',kind:'recovery-preset',targetId:info.id,mode:mode.value});}catch(e){reportError(e);}});
   const note=make('small','recommendation');note.textContent='Existing rules and locks take priority. Manual permissions stay the same.';panel.append(mode,preset,note);
   const op=make('select','operation'),dest=make('select','destination'),relation=make('select','relation'),kind=make('select','kind');op.setAttribute('aria-label','Change area links');dest.setAttribute('aria-label','Administrative destination');relation.setAttribute('aria-label','Outgoing administrative link');kind.setAttribute('aria-label','Administrative relation kind');
   for(const [v,t]of [['admin-attach','Attach'],['admin-reassign','Reassign'],['admin-detach','Detach']])option(op,v,t);option(kind,'member-of','Membership');option(kind,'admin-owner','Owner');option(dest,'','Choose destination');option(relation,'','Choose outgoing link');
   for(const e of w.entities)if(e.id!==info.id&&['region','settlement'].includes(e.kind))option(dest,e.id,reference(e.id));
   for(const r of w.relations)if(r.sourceId===info.id&&['admin-owner','member-of'].includes(r.kind))option(relation,r.id,linkLabel(r));
   const request=()=>op.value==='admin-attach'?{operation:op.value,sourceId:info.id,targetId:dest.value,relationKind:kind.value}:{operation:op.value,relationId:relation.value,...(op.value==='admin-reassign'?{targetId:dest.value}:{})};
   const impact=make('button','impact'),transfer=make('button','transfer'),out=make('pre','impact-result');impact.type=transfer.type='button';impact.textContent='Preview permission impact';transfer.textContent='Review preserving transfer';out.style.whiteSpace='pre-wrap';out.style.overflowWrap='anywhere';
   impact.addEventListener('click',()=>{if(review||gesture)return;try{const r=integration.api.world.getAdministrativeImpact(request());out.textContent=['Map version '+r.revision+' · '+(r.authorityPreserved?'Permissions preserved':'Permissions would change'),r.records.length+' affected items · '+r.changedDecisions+' changed decisions',...r.records.slice(0,20).map(x=>reference(x.id)+' · '+(x.changes.length?x.changes.length+' changed permission decisions':'same permissions, different scopes')),...(r.records.length>20?['Showing the first 20 affected items.']:[]),'This preview leaves your map unchanged.'].join('\n');}catch(e){out.textContent=String(e.message);}});
   transfer.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({...request(),preserveAuthority:true});}catch(e){reportError(e);}});panel.append(op,kind,dest,relation,impact,transfer,out);
   if(info.kind==='parcel'){
    const axis=make('select','axis'),cut=make('input','cut'),other=make('select','other');option(axis,'x','Split X');option(axis,'y','Split Y');cut.type='number';cut.step='any';cut.setAttribute('aria-label','Policy-preserving split coordinate');other.setAttribute('aria-label','Policy-preserving merge parcel');option(other,'','Choose adjacent parcel');for(const e of w.entities)if(e.kind==='parcel'&&e.id!==info.id)option(other,e.id,reference(e.id));
    const split=make('button','split'),merge=make('button','merge');split.type=merge.type='button';split.textContent='Review split with policies';merge.textContent='Review merge with policies';split.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation:'land-split',targetId:info.id,axis:axis.value,cut:Number(cut.value),policyLineage:'preserve'});}catch(e){reportError(e);}});merge.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation:'land-merge',targetId:info.id,otherId:other.value,policyLineage:'preserve'});}catch(e){reportError(e);}});panel.append(axis,cut,split,other,merge);
   }
   if(['region','settlement'].includes(info.kind)){const retire=make('button','retire');retire.type='button';retire.textContent='Review removal and keep permissions';retire.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation:'container-retire',targetId:info.id,policyLineage:'preserve'});}catch(e){reportError(e);}});panel.append(retire);}
   });
   dd.append(panel);root.append(dt,dd);
  }
  if(info.kind==='parcel'){
   const w=host.view().document.project.world,dt=doc.createElement('dt'),dd=doc.createElement('dd'),other=doc.createElement('select'),cut=doc.createElement('input');
   dt.textContent='Combine parcels';other.dataset.nwLandPair='other';cut.dataset.nwLandPair='cut';cut.type='number';cut.step='any';cut.placeholder='New shared edge (m)';cut.setAttribute('aria-label','New shared edge coordinate in metres');
   const placeholder=doc.createElement('option');placeholder.value='';placeholder.textContent='Choose adjacent parcel';other.append(placeholder);
   for(const e of w.entities)if(e.kind==='parcel'&&e.id!==info.id){const q=doc.createElement('option');q.value=e.id;q.textContent=reference(e.id);other.append(q);}
   const action=(operation,label)=>{const b=doc.createElement('button');b.type='button';b.dataset.nwLandPair=operation;b.textContent=label;b.addEventListener('click',()=>{if(review||gesture)return;try{
    if(operation==='land-shared-edge'&&!cut.value.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter shared edge coordinate',{},'editor');
    previewEditorRequest({operation,targetId:info.id,otherId:other.value,...(operation==='land-shared-edge'?{cut:Number(cut.value)}:{})});
   }catch(e){reportError(e);}});return b;};
   const pick=doc.createElement('button');pick.type='button';pick.dataset.nwLandPair='map';pick.textContent='Place shared edge on map';pick.addEventListener('click',()=>startSharedEdgePick(info.id,other.value));
   dd.append(other,action('land-merge','Review merge into this parcel'),cut,action('land-shared-edge','Review shared edge'),pick);root.append(dt,dd);
  }
  if(['parcel','region','settlement'].includes(info.kind)){
   const dt=doc.createElement('dt'),dd=doc.createElement('dd'),button=doc.createElement('button');dt.textContent='Boundary editing';button.type='button';button.textContent='Edit boundary vertices';button.dataset.nwBoundaryEdit='vertices';button.addEventListener('click',()=>{if(review||gesture||landDraft||roadDraft||insertionDraft||stampDraft)return;beginVertexMode();});dd.append(button);root.append(dt,dd);
  }
  add('Relationships',info.relations.length);
  for(const rel of info.relations)add(displayKind(rel.kind),(rel.direction==='out'?'To ':'From ')+reference(rel.otherId));
  add('Locks',info.locks.length?info.locks.map(displayKind).join(', '):'None');
  add('Rules',info.rules.length?info.rules.map(r=>[r.actor,r.action,r.decision].map(displayKind).join(' · ')).join(' / '):'None');
 }
 function inspect(id){inspectSelection(id?[id]:[]);}
 function inspectSelection(ids,priorSelection=selectedIds){
  overlapChoice=null;
  clearReview();
  const view=host.view(),entities=view?.document.project.world.entities||[],byId=new Map(entities.map(e=>[e.id,e]));
  selectedIds=nwSelectionIds([],ids).filter(id=>byId.has(id)&&!layers.locked.has(byId.get(id).kind)&&(!layers.solo||byId.get(id).kind===layers.solo));if(selectedIds.length!==priorSelection.length||selectedIds.some(id=>!priorSelection.includes(id))){el('nw-vertex-mode').value='off';syncPivot(null);}el('nw-survey-selection-result').textContent='';
  // Explicit selection (dropdown, recalled group or API) can reveal its
  // layers. Picking and bulk operations never select hidden geometry.
  adminReveal(selectedIds,view);
  const group=selectedIds.length>1,id=selectedIds.length===1?selectedIds[0]:null,info=id?nwInspectEntity(view.document.project,id):null;
  const roots=selectedIds.map(id=>byId.get(id));inspectorInfo=info;inspectorRoots=roots;
  groupMovable=group&&roots.every(e=>['parcel','building','road','junction','region','settlement'].includes(e.kind));
  groupClearance=groupMovable&&roots.some(e=>['building','road','junction'].includes(e.kind));
  if(group&&!groupMode)previousUnified=el('nw-unified').checked;
  if(groupMode&&!group)el('nw-unified').checked=previousUnified;
  if(group||groupMode){el('nw-adaptive').checked=false;el('nw-reconstruct').checked=false;}
  groupMode=group;el('nw-unified').disabled=group&&!groupMovable;if(group)el('nw-unified').checked=true;
  selectedId=info?.id||null;
  const picker=el('nw-entity'),selection=selectedId||'';
  if(picker.selectedIndex<0||picker.value!==selection)picker.value=selection;
  el('nw-selection-count').textContent=String(selectedIds.length)+' selected';
  const counts=new Map();for(const id of selectedIds){const kind=byId.get(id).kind;counts.set(kind,(counts.get(kind)||0)+1);}
  el('nw-selection-summary').textContent=group?[...counts].map(([k,n])=>n+' '+k).join(' · ')+(groupMovable?' — group translation':' — unsupported group translation'):'';
  for(const field of ['nw-land-load','nw-land-preview','nw-road-create','nw-junction-create'])el(field).disabled=group;
  el('nw-selected-kind').textContent=group?'Multiple selection':info?info.kind:'No selection';
  el('nw-selected-id').textContent=info?.id||'';
  showDetails(info);syncCompactBridge(info);if(group)el('nw-details').textContent='Multiple selection · select one object to inspect its individual properties.';
  el('nw-preview').disabled=group?!groupMovable:!info||!['parcel','building','road','junction','region','settlement','waterBody','terrainBand'].includes(info.kind);
  el('nw-rotate').disabled=!roots.length||roots.some(e=>!['parcel','building','road','junction','region','settlement','waterBody','bridgeSpan'].includes(e.kind))||roots.length===1&&roots[0].kind==='junction';
  el('nw-rotation-clearance').checked=false;
   const areaOnly=roots.length>0&&roots.every(e=>['parcel','building'].includes(e.kind)),scalable=roots.length>0&&roots.every(e=>['parcel','building','region','settlement'].includes(e.kind));
   el('nw-formation-preview').disabled=!areaOnly||roots.length<2||roots.length>12;
   for(const id of ['nw-copy','nw-duplicate'])el(id).disabled=!scalable||roots.length>NW_LIMITS.entities;
   for(const id of ['nw-mirror-x','nw-mirror-y'])el(id).disabled=!areaOnly||roots.length>NW_LIMITS.entities;
   syncClipboard(view);
  el('nw-resize').disabled=!scalable||group;
   el('nw-group-scale').disabled=!scalable||!group;
   el('nw-spacing-scale').disabled=!areaOnly||!group;
   el('nw-scale-factor').disabled=!scalable;
   for(const id of ['nw-scale-space','nw-scale-x','nw-scale-y','nw-axis-scale'])el(id).disabled=!scalable;
   const localOption=el('nw-scale-space').querySelector('option[value=local]');localOption.disabled=info?.kind!=='building';if(localOption.disabled)el('nw-scale-space').value='world';
  el('nw-retire').disabled=group?!roots.every(e=>['parcel','building','road','junction'].includes(e.kind)):!info||!['parcel','building','region','settlement'].includes(info.kind);
  el('nw-road-retire').disabled=info?.kind!=='road';
  el('nw-road-split').disabled=info?.kind!=='road';el('nw-road-crossroads').disabled=info?.kind!=='road';
  el('nw-road-edit-width').disabled=info?.kind!=='road';el('nw-road-width-preview').disabled=info?.kind!=='road';
  el('nw-road-edit-width').value=info?.kind==='road'?String(info.payload.width):'';
  el('nw-road-interior').disabled=info?.kind!=='road';el('nw-road-reshape').disabled=info?.kind!=='road';
  el('nw-road-interior').value=info?.kind==='road'?info.geometry.interior.map(p=>p.x+', '+p.y).join('\n'):'';
  el('nw-junction-retire').disabled=info?.kind!=='junction';el('nw-road-merge').disabled=info?.kind!=='junction';
  syncClearanceOption(info?.kind);
  el('nw-access-repair').disabled=info?.kind!=='building'||info?.payload?.functionalClass!=='access-required';if(el('nw-access-repair').disabled)el('nw-access-repair').checked=false;
  const policyTarget=el('nw-policy-target'),options=[];
  if(info){for(const [id,label] of [[info.id,info.kind],...info.relations.map(r=>[r.id,r.kind])]){const o=doc.createElement('option');o.value=id;o.textContent=label+' · '+id.slice(id.lastIndexOf(':')+1);options.push(o);}}
  policyTarget.replaceChildren(...options);el('nw-policy-rule').disabled=!info;el('nw-policy-lock').disabled=!info;refreshAuthority();
  if(workbench.active()==='road-shape'&&info?.kind!=='road'||workbench.active()==='vertices'&&!['parcel','building','accessPath','region','settlement'].includes(info?.kind))el('nw-vertex-mode').value='off';
  syncFrontage(view);syncVertex(view);syncHistory();adminSync(view);collection?.sync();imagery?.sync();paint();
 }
 // Reconcile labels/order while retaining unchanged option nodes. Every accepted
 // view still rebuilds its semantic rows;selection and inspector refresh normally.
 function syncAcceptedOptions(select,rows,keep=false){
  // Clearing and restoring the same selection can trigger a layout of every
  // option. Reuse only a complete ordered match, including refreshed labels.
  // The caller still resolves the final selection against the accepted view.
  if(keep&&select.selectedIndex>=0&&select.children.length===rows.length&&rows.every(([value,label],i)=>{
   const option=select.children[i];return option.value===value&&option.textContent===label;
  }))return;
  const prior=new Map([...select.children].map(option=>[option.value,option]));
  const options=rows.map(([value,label])=>{
   const option=prior.get(value)||doc.createElement('option');
   if(option.textContent!==label)option.textContent=label;if(option.value!==value)option.value=value;
   return option;
  });
  // Initial imports and different worlds still use one bulk insertion.
  if(options.reduce((n,option)=>n+(option.parentElement===select),0)<options.length/2)select.replaceChildren(...options);
  else{
   // Remove obsolete nodes before aligning survivors:Undo must not move
   // every following option past a deleted copy.
   const wanted=new Set(options);for(const option of prior.values())if(!wanted.has(option))option.remove();
   for(let i=0;i<options.length;i++)if(select.children[i]!==options[i])select.insertBefore(options[i],select.children[i]||null);
   while(select.children.length>options.length)select.lastElementChild.remove();
  }
  select.value='';
 }
 // Only show() measures the committed, unfiltered decoration count. A card
 // rename can bypass show(), so keep the number attached to each accepted
 // view in the chain. Never retain the view or transfer the survey itself.
 const committedDecorCounts=new WeakMap();
 function carryLabelCount(before,after){
  if(host.view()!==after||before.session!==after.session||before.revision+1!==after.revision||
     !committedDecorCounts.has(before)||before.plan.decorPlan||after.plan.decorPlan)return;
  const a=before.document,b=after.document;
  if(a.canvas!==b.canvas||a.scatter!==b.scatter||a.palette!==b.palette||
     a.artwork!==b.artwork||a.matching!==b.matching)return;
  committedDecorCounts.set(after,committedDecorCounts.get(before));
 }
 function show(view,keep=false,nextSelection=null){
  hideCursorTip?.();
  collection?.refresh();surveyReset(true);savedGroups.adopt(view.session);adminCloseMenu();layerCache=null;filterCache=null;
  const priorIds=selectedIds;
  const w=view.document.project.world,counts={};for(const e of w.entities)counts[e.kind]=(counts[e.kind]||0)+1;
  if(!keep&&layersUI){layers.change('reset');layersUI.close();displayUI?.reset();}
  if(layersUI)syncLayers(counts);
  disconnectedIds=view.plan.areas.filter(a=>a.kind==='building'&&a.disconnected).map(a=>a.id).sort();
  const nextDisconnected=el('nw-next-disconnected');nextDisconnected.textContent=disconnectedIds.length+' disconnected'+(disconnectedIds.length?' · Find next':'');nextDisconnected.dataset.count=String(disconnectedIds.length);
  el('nw-title').textContent=w.name;
  const mapName=el('nw-map-name');if(mapName)mapName.textContent=mapName.title=w.name;
  el('nw-counts').textContent=(counts.road||0)+' roads · '+(counts.building||0)+' buildings · '+(counts.parcel||0)+' parcels';
  el('nw-identity').textContent=w.id;
  el('nw-revision').textContent=String(view.revision);
  const v=view.document.workspace?.view;
  if(!keep){navigatorUI?.reset();lastPick=null;camera=v&&!v.fitOnLoad?{...v.camera}:null;canvasCenter=null;layoutFitPending=false;}gesture=null;selectedId=null;selectedIds=[];
  const list=el('nw-entity'),entities=w.entities.filter(e=>!['assetDefinition','imageResource'].includes(e.kind)).sort((a,b)=>a.kind<b.kind?-1:a.kind>b.kind?1:a.id<b.id?-1:a.id>b.id?1:0);
  syncAcceptedOptions(list,[['','No selection'],...entities.map(e=>[e.id,e.kind+' · '+e.id.slice(e.id.lastIndexOf(':')+1)])],keep);
  for(const field of ['nw-road-start','nw-road-end']){
   const select=el(field),prior=select.value,rows=[['','Choose junction']];
   for(const e of entities)if(e.kind==='junction')rows.push([e.id,'Junction '+e.id.slice(e.id.lastIndexOf(':')+1)+' · '+e.geometry.position.x+', '+e.geometry.position.y]);
   syncAcceptedOptions(select,rows,keep);if(keep&&select.value!==prior&&rows.some(([value])=>value===prior))select.value=prior;
  }
  if(!keep)syncPivot(null);inspectSelection(nextSelection??(keep?priorIds:[]),keep?priorIds:[]);
 }
 function archiveText(bytes){
  if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>NW_ARCHIVE_LIMITS.bytes)throw new NwDiagnosticError('INVALID_INPUT','Native archive: file byte limit',{},'archive');
  try{return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}catch{throw new NwDiagnosticError('INVALID_INPUT','Native archive: invalid UTF-8',{},'archive');}
 }
 const passView={minX:-352,maxX:-134,minY:-78,maxY:144};
 function passZoom(bounds){
  navigatorUI?.stop();clearHover();
  const {width,height}=dimensions(),prior=camera;
  camera=nwFitCamera(bounds,width,height);
  layoutFitPending=false;paint();navigatorUI?.record(prior,camera);navigatorUI?.update();
 }
 let openingFit=null;
 let starting=true,decision=null,openingGroveCopy=false;
 const prompt=doc.createElement('dialog'),question=doc.createElement('h2'),warning=doc.createElement('p');
 prompt.id='nw-replace';question.id='nw-replace-title';prompt.setAttribute('aria-labelledby',question.id);
 warning.textContent=desktop?'Continuing discards undo history and pending changes. Save As writes the applied map to a chosen file and keeps it open.':'Continuing discards your undo history and any pending changes. Save a copy downloads the map with your applied changes and keeps it open.';
 prompt.append(question,warning);
 function choice(id,label){
  const button=doc.createElement('button');button.type='button';button.id='nw-replace-'+id;button.textContent=label;prompt.append(button);return button;
 }
 const stay=choice('cancel','Cancel'),copy=choice('save',desktop?'Save As…':'Save a copy'),discard=choice('discard','Discard and continue');
 stay.autofocus=true;doc.body.append(prompt);
 // Only file selection can opt in to a different historical layout.
 // A prompt owns one validated input and expires with its replacement ticket.
 const grove=doc.createElement('dialog'),groveTitle=doc.createElement('h2'),groveHelp=doc.createElement('p');
 grove.id='nw-grove-layout';groveTitle.id='nw-grove-title';grove.setAttribute('aria-labelledby',groveTitle.id);
 grove.style.cssText='max-width:min(30rem,84vw);padding:1.4rem;border:1px solid #a9b5a3;border-radius:12px;color:#243d35;background:#faf8f0';
 groveTitle.textContent='How should this older forest open?';
 groveHelp.id='nw-grove-help';grove.setAttribute('aria-describedby',groveHelp.id);
 groveHelp.textContent='This map stores plants and props together. Preserve the original sites to keep rocks and other props in place. The previous layout recalculates their positions. Your original file stays unchanged.';
 grove.append(groveTitle,groveHelp);
 function groveButton(id,label){
  const button=doc.createElement('button');
  button.type='button';button.id='nw-grove-'+id;button.textContent=label;
  button.style.margin='0.25rem 0.4rem 0 0';grove.append(button);return button;
 }
 const preserve=groveButton('preserve','Keep original sites on a copy');
 const previous=groveButton('previous','Use previous layout'),cancelGrove=groveButton('cancel','Cancel');
 preserve.style.cssText+=';background:#21493d;color:white';doc.body.append(grove);
 let chooseLayout=null;
 function closeGrove(){chooseLayout=null;if(grove.open)grove.close();}
 function dismiss(){closeGrove();decision=null;if(prompt.open)prompt.close();}
 grove.addEventListener('cancel',closeGrove);
 grove.addEventListener('close',()=>{if(!grove.open)chooseLayout=null;});
 win.addEventListener('click',event=>{
  if(!grove.open||![preserve,previous,cancelGrove].includes(event.target))return;
  event.stopPropagation();
  const choose=chooseLayout;closeGrove();
  if(event.target!==cancelGrove)choose?.(event.target===preserve);
 },true);
 function decide(choice){
  const choose=decision;dismiss();choose?.(choice);
 }
 prompt.addEventListener('cancel',()=>decide('cancel'));
 prompt.addEventListener('close',()=>{if(!prompt.open)decision=null;});
 // Tool panels intercept outside clicks at document capture. Only the active
 // replacement dialog owns these buttons, including keyboard activation.
 win.addEventListener('click',event=>{
  const button=event.target;
  if(!prompt.open||![stay,copy,discard].includes(button))return;
  event.stopPropagation();
  decide(button===copy?'save':button===discard?'discard':'cancel');
 },true);
 function pendingWork(){
  const label=el('nw-card-label');
  if(label&&label.value.trim()!==label.defaultValue)return true;
  const pack=artworkPacks?.open&&artworkPacks.ownership();
  return !!(pack?.reading||pack?.retained||review||gesture||roadDraft||landDraft||insertionDraft||stampDraft||bridgePick||weldPick||
   imagery?.drawing||collection?.placing||scatterEditor?.pending||matchingEditor?.dirty||appearanceEditor?.draftActive||
   artworkEditor?.draftActive||themeEditor?.draftActive||artworkImporter?.draftActive||
   presetEditor?.draftActive||presetUpdatesEditor?.draftActive||artworkUpdatesEditor?.draftActive||
   groundPaint?.open||paletteDesk?.open);
 }
 const replacement=nwCreateReplacementCoordinator({
  view:()=>host.view(),pending:pendingWork,blocked:()=>!!(review||gesture),
  matchesProject:project=>host.matchesProject(project),checkArchive:bytes=>{
   const start=performance.now();
   try{return host.checkArchive(bytes);}
   finally{if(doc.getElementById('nw-studio')?.open)nwLedgerMeasure.watch?.studio('preflight',{total:performance.now()-start});}
  },
  present(title,choose){question.textContent=title;decision=choose;prompt.showModal();stay.focus();},
  dismiss,saveCopy:()=>desktop?saveNative(true):saveCopy(),stale:()=>warn('The map changed. Choose the file or action again.'),reportError
 });
 // Browser prompts are best effort. The callback reads live state, even
 // if a draft was cancelled or an Undo reached the saved map this turn.
 let guarding=false;
 function warnOnLeave(event){
  if(!replacement.needsProtection()){
   // A clean close can beat the Undo checkpoint. Retire only this session's reminder.
   if(sessionReminder&&preference(outstanding)===sessionReminder)acknowledgeCheckpoint();
   return;
  }
  event.preventDefault();event.returnValue=true;
 }
 function syncLeaveGuard(){
  const required=replacement.needsProtection(true);
  if(guarding===required)return;
  guarding=required;
  if(required)win.addEventListener('beforeunload',warnOnLeave);
  else win.removeEventListener('beforeunload',warnOnLeave);
 }
 // Some tools consume the event before it bubbles. Check again after
 // their handler has staged or discarded its draft. Never poll on a frame.
 let guardTimer=null;
 function updateAfterInput(event){
  // A native close can precede both field blur and the scheduled check.
  if(event.type==='input'&&event.target.id==='nw-card-label')syncLeaveGuard();
  if(guardTimer!==null)return;
  guardTimer=win.setTimeout(()=>{guardTimer=null;syncLeaveGuard();},0);
 }
 for(const type of ['input','change','click','pointerdown','pointerup','pointercancel','keydown','drop']){
  doc.addEventListener(type,updateAfterInput,true);
 }
 // Invalidate a read even if a draft is edited and then cancelled.
 function invalidate(e){
  if(e.target===picker||prompt.contains(e.target)||grove.contains(e.target))return;
  replacement.invalidate();
  if(picker.hasAttribute('aria-busy'))stopReading();
 }
 for(const type of ['input','change','pointerdown','keydown'])doc.addEventListener(type,invalidate,true);
 // API clients must respect the same unfinished terrain drawing as the UI.
 function requireSettledTerrainDraft(){
  if(landDraft?.kind==='terrainBand')throw new NwDiagnosticError('INVALID_INPUT','Finish or cancel the terrain drawing first',{},'editor');
 }
 // Observe only the synchronous host call. Never inspect payloads or names.
 function measuredEdit(phase,run){
  const watch=nwLedgerMeasure.watch;
  if(!watch)return run();
  watch.note(phase);
  const token=watch.begin(phase);
  try{return run()}finally{watch.end(token)}
 }
 function requestPublicOpen(bytes,reason='open'){
  requireSettledTerrainDraft();
  if(gesture)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: finish current pointer gesture first',{},'editor');
  const timing=reason==='generate'&&!starting&&nwLedgerMeasure.watch,start=timing&&performance.now();
  const result=measuredEdit(reason==='generate'?'generate':'open',()=>host.open(bytes));slopeSettings.clear();
  const opened=timing&&performance.now();
  let shown=opened;
  const receipt=finishAccepted(result,reason,()=>{clearReview();show(result);if(timing)shown=performance.now();status(reason==='generate'?'Studio town generated':result.addedDomains?
   'Native archive opened. Added '+result.addedDomains.join(', ')+' to the required domains in memory. Save a copy to keep this correction.':
   'Native archive opened',false,result.addedDomains&&reason!=='generate'?'warning':'success',
   reason==='generate'?'Map generated':result.addedDomains?'Map opened with corrections. Save a copy to keep them.':'Map opened');});
  if(timing){
   const end=performance.now();
   timing.studio('commit',{total:end-start,open:opened-start,present:shown-opened,publish:end-shown});
  }
  return receipt;
 }
 function requestPublicGenerate(spec){
  requireSettledTerrainDraft();
  if(gesture)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: finish current pointer gesture first',{},'editor');
  try{
   const result=measuredEdit('generate',()=>host.generate(spec));
   return finishAccepted(result,'generate',()=>{clearReview();el('nw-preset').value=spec.preset;el('nw-seed').value=String(spec.seed);el('nw-name').value=spec.name;el('nw-playground').checked=spec.mode==='roads-only';syncGenerationMode();show(result);success(spec.mode==='roads-only'?'Roads-only playground generated':'Native city generated',spec.mode==='roads-only'?'Roads generated':'Map generated');});
  }catch(e){reportError(e);throw e;}
 }
 function syncGenerationMode(){el('nw-generate').textContent=el('nw-playground').checked?'Generate playground':'Generate';}
 function generate(){
  if(review||gesture){blocked();return;}
  const request=replacement.begin();
  try{
   const seedText=el('nw-seed').value.trim();
   if(!/^\d{1,10}$/.test(seedText)||Number(seedText)>4294967295)throw new NwDiagnosticError('INVALID_INPUT','Seed must be an unsigned 32-bit integer',{},'editor');
   const spec={preset:el('nw-preset').value,seed:Number(seedText),name:el('nw-name').value,...(el('nw-playground').checked?{mode:'roads-only'}:{})};
   request.offer(spec.mode?'Generate playground':'Generate',()=>integration.api.world.generate({...spec,replace:true}));
  }catch(e){reportError(e);}
 }
 function reviewedTranslation(){
  const i=review?.intent;
  const sameGroup=i?.operation==='group-translate'&&(sameRoadSelection(i.targetIds)||groupMovable&&i.targetIds.length===selectedIds.length&&i.targetIds.every(id=>selectedIds.includes(id)));
  const sameSingle=!!selectedId&&i?.targetId===selectedId&&(!i.operation||['coordinated-move','adaptive-move','access-move','water-translate','terrain-transform'].includes(i.operation));
  return i&&(sameGroup||sameSingle)&&Number.isFinite(i.dx)&&Number.isFinite(i.dy)?{dx:i.dx,dy:i.dy}:null;
 }
 function local(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
 canvas.addEventListener('pointerdown',e=>{
  adminCloseMenu();
  if(layoutFitPending&&!gesture)paint();
  if(!camera||gesture||e.button!==0&&e.button!==1)return;
  e.preventDefault();canvas.focus({preventScroll:true});
  const pan=navigatorUI&&(e.button===1||navigatorUI.space);
  navigatorUI?.stop(pan);
  if(pan){
   clearHover();canvas.classList.add('nav-drag');
   gesture={id:e.pointerId,start:local(e),base:host.view(),camera:{...camera},panOnly:true,moved:true};
   canvas.setPointerCapture(e.pointerId);return;
  }
  // A second click on a newly selected edge belongs to double-click focus.
  const repeat=lastPick&&e.timeStamp-lastPick.time<500&&Math.hypot(e.clientX-lastPick.x,e.clientY-lastPick.y)<5;
  const shown=repeat?null:plusHit;
  lastPick=null;
  if(clearHover())paint();
  const start=local(e),{width,height}=dimensions();
  if(shown&&e.button===0&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&Math.hypot(shown.x-start.x,shown.y-start.y)<=18){
   const hit=edgePlus(start);
   if(hit&&hit.edge===shown.edge){
    gesture={id:e.pointerId,start,base:vertexBase,target:selectedIds,vertexPan:true,plus:true,mode:vertexMode(),hitKey:hit.edge.key,camera:{...camera},moved:false};
    canvas.setPointerCapture(e.pointerId);return;
   }
  }
  if(e.button===0&&e.ctrlKey&&!e.shiftKey&&!e.metaKey&&canDuplicate()){
   const hit=selectionHits(start)[0];
   if(['building','terrainBand'].includes(hit?.kind)&&startDuplicate(hit.id,start)){
    gesture={id:e.pointerId,start,base:host.view(),stampDraw:true,moved:false};
    canvas.setPointerCapture(e.pointerId);return;
   }
  }
  if(stampDraft){if(e.button===0){gesture={id:e.pointerId,start,base:host.view(),stampDraw:true,moved:false};canvas.setPointerCapture(e.pointerId);}return;}
  if(insertionDraft&&e.button===0){gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},insertDraw:true,rectangleAnchor:e.shiftKey?insertionPoint(start):null,moved:false};canvas.setPointerCapture(e.pointerId);return;}
  if(landDraft?.brush){
   if(e.button!==0)return;
   gesture={id:e.pointerId,base:host.view(),paintBrush:true};
   canvas.setPointerCapture(e.pointerId);sampleGroundBrush(e);return;
  }
  if(landDraft){gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:e.button===1,panOnly:e.button===1,landDraw:true};canvas.setPointerCapture(e.pointerId);return;}
  if(roadDraft&&e.button===0){gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:false,roadDraw:true};canvas.setPointerCapture(e.pointerId);return;}
  if(weldPick){
   gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:e.button===1,panOnly:e.button===1,weld:true};canvas.setPointerCapture(e.pointerId);return;
  }
  if(surveyMode!=='off'){
   gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:e.button===1,panOnly:e.button===1,survey:true};canvas.setPointerCapture(e.pointerId);return;
  }
  if(e.button===0&&vertexMode()!=='off'&&vertexGuide){
   if(vertexBase!==host.view()||e.ctrlKey||e.metaKey||e.altKey)return;
   const mode=vertexMode(),visible=review===vertexMoveReview&&review?nwVertexGuide(review.plan,selectedId):null;
   // Only a known same-topology vertex move can be superseded through
   // its visible point addresses. Other pending edits remain guarded.
   const matching=visible&&visible.points.length===vertexGuide.points.length&&visible.edges.length===vertexGuide.edges.length&&visible.points.every((p,i)=>p.key===vertexGuide.points[i].key)&&visible.edges.every((p,i)=>p.key===vertexGuide.edges[i].key);
   const picked=!review||matching?(mode==='insert'?nwVertexInsertionHit(vertexGuide,start,camera,width,height)?.edge:nwVertexPick(matching?visible:vertexGuide,mode,start,camera,width,height,mode==='edges'?14:9)):null;
   const hit=picked&&(mode==='points'?vertexGuide.points:vertexGuide.edges).find(p=>p.key===picked.key);
   // Resolve insertion on pointer-up only; dragging an edge or empty map
   // pans instead. Preserve existing reviews and vertex selection.
   if(review&&!matching||review&&mode==='insert'||mode==='insert'||!hit||mode==='edges'&&!vertexGuide.area){
    gesture={id:e.pointerId,start,base:host.view(),target:selectedIds,vertexPan:true,mode,hitKey:hit?.key??null,allowObjectSwitch:!e.shiftKey,camera:{...camera},moved:false};
    canvas.setPointerCapture(e.pointerId);paint();return;
   }
   if((mode==='points'||mode==='edges'&&vertexGuide.area)&&e.shiftKey){chooseVertex(hit.key,true);paint();return;}
   if(!vertexKeys.includes(hit.key))chooseVertex(hit.key);
   gesture={id:e.pointerId,start,base:host.view(),target:selectedIds,vertex:true,keys:[...vertexKeys],camera:{...camera},moved:false,dx:0,dy:0,axis:'free'};
   const anchor=mode==='points'?hit.point:{x:(hit.a.x+hit.b.x)/2,y:(hit.a.y+hit.b.y)/2};
   // Exclude the selected geometry itself and its directly related companions.
   const excluded=new Set(selectedIds),project=gesture.base.document.project;
   for(const rel of project.world.relations)if(rel.kind==='access-binding'&&excluded.has(rel.sourceId))excluded.add(rel.targetId);
   if(vertexGuide.kind==='road'){const road=project.world.entities.find(e=>e.id===selectedId);excluded.add(road.payload.startId);excluded.add(road.payload.endId);}
   configureGeometrySnap(gesture,gesture.base.plan,anchor,excluded);
   canvas.setPointerCapture(e.pointerId);paint();return;
  }
  // Hit the currently visible handle, then derive the new transform from
  // the accepted geometry. Translate the pointer coordinates to the
  // corresponding accepted handle so the discarded proposal cannot alter
  // the new scale factor or rotation angle.
  let axisHandle=null;
  if(e.button===0&&!moveKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&guidesVisible()){
    const base=host.view(),layout=areaHandles(base,width,height),visible=review?visibleAreaHandles(base,width,height):layout;
    const picked=nwPickAreaHandle(visible,start,9,workbench.handleMode());
    const hit=picked&&layout?.handles.find(h=>h.kind===picked.kind&&h.corner===picked.corner&&h.edge===picked.edge&&h.axis===picked.axis&&h.boundaryKey===picked.boundaryKey);
    if(picked&&!hit){warn('Handle unavailable on accepted geometry','Choose another handle or finish the current edit');return;}
    if(review&&hit?.kind==='pivot'){status('Finish or discard the current edit before changing its pivot',false,'warning');return;}
    if(e.altKey&&!(smartBuilding()&&['move','rotate'].includes(hit?.kind))&&!(hit?.kind==='scale'&&(hit.corner||hit.edge||hit.boundaryKey)))return;
    if(hit?.kind==='pivot'&&workbench.active()==='select'&&layout.handles.some(h=>h.kind==='rotate'||h.kind==='scale')){
     gesture={id:e.pointerId,start,base,target:selectedIds,pivotDrag:true,pivot:layout.pivot,priorPivot:pivotFields(),camera:{...camera},moved:false,sample:null};
     canvas.setPointerCapture(e.pointerId);return;
    }
    // Holed buildings resize as one footprint, including all rings and
    // entrances. A boundary-only corner move cannot preserve that intent.
    const courtyardResize=selectedIds.length===1&&(inspectorRoots[0]?.kind==='terrainBand'||inspectorRoots[0]?.kind==='building'&&inspectorRoots[0].geometry.polygons.some(p=>p.holes.length>0));
    if(hit?.kind==='scale'&&(hit.edge||hit.corner||hit.boundaryKey)&&!courtyardResize){
     const guide=nwVertexGuide(base.plan,selectedId),angle=layout.localFrame?.angle??0,side=hit.boundaryKey?nwPhysicalBoundarySide(guide,hit.boundaryKey):hit.edge?nwBoundarySide(guide,hit.edge,angle):null,corner=hit.corner?nwBoundaryCorner(guide,hit.corner,angle):null;
     if(!side&&!corner){warn('Boundary is ambiguous; use vertex mode or numeric scaling','Select a single edge or switch to vertex mode');return;}
     gesture={id:e.pointerId,start,base,target:selectedIds,vertex:true,boundary:{guide,side,corner,entity:inspectorRoots[0],frontage:frontageGuide?.current},keys:side?(side.edges??[side.edge]).map(e=>e.key):corner.sides.map(s=>s.edge.key),camera:{...camera},moved:false,dx:0,dy:0};
     el('nw-apply').disabled=true;canvas.setPointerCapture(e.pointerId);return;
    }
    if(hit?.kind==='move')axisHandle=hit;
    else if(hit&&hit.kind!=='pivot'){
     const source=moveSelection().length===1?nwLiveTranslation(nwMatchingPlan(base.plan,base.document.project,base.document.artwork,base.document.matching),base.document.project,selectedId,false):nwLiveGroupTranslation(nwMatchingPlan(base.plan,base.document.project,base.document.artwork,base.document.matching),base.document.project,moveSelection(),[],false);
     if(!source)return;
     const transform=hit.kind,independent=transform==='scale'&&(hit.edge||(courtyardResize||e.altKey)&&hit.corner);
     const priorPivot=pivotFields(),grip=independent?nwAxisScaleGrip(layout,hit,camera,width,height,!courtyardResize&&!!priorPivot?.pivot):null;
     if(independent&&!grip){warn('Axis resize requires a pivot separated from the grip','Move the pivot away from the resize handle first');return;}
     const descriptor={...source,operation:transform==='rotate'?'rotate':'resize',pivot:grip?.pivot??layout.pivot,...(grip?.localFrame?{axisAngle:grip.localFrame.angle}:{})},field=transform==='rotate'?'nw-angle':'nw-scale-factor';
     const sampleOffset={x:hit.x-picked.x,y:hit.y-picked.y};
     gesture={id:e.pointerId,start,base,target:selectedIds,edit:true,moved:false,transform,descriptor,background:nwLiveBackground(nwMatchingPlan(base.plan,base.document.project,base.document.artwork,base.document.matching),descriptor),center:layout.handles[0],sampleOffset,sampleStart:{x:start.x+sampleOffset.x,y:start.y+sampleOffset.y},pivotFields:grip?{pivot:grip.pivot}:priorPivot,priorPivot,grip,sample:null,field,previousValue:el(field).value,allowClearance:el('nw-rotation-clearance').checked};
     if(transform==='rotate'){
      if(smartBuilding())gesture.targets=nwBuildingTargets(layerPlan(base.plan),source.areas[0],camera.zoom,true);
      gesture.angularMode=el('nw-angle-snap').value;gesture.angularStep=Number(el('nw-angle-step').value);gesture.angularTolerance=Number(el('nw-angle-tolerance').value);
      if(['geometry','both'].includes(gesture.angularMode)){
       gesture.angularReference=nwAngularReference(source.areas);
       const excluded=[...selectedIds,...source.areas.map(a=>a.id),...source.roads.map(a=>a.record.id),...source.paths.map(a=>a.record.id),...source.junctions.map(a=>a.id)];
       gesture.angularInventory=nwSnapInventory(layerPlan(base.plan),excluded,camera,width,height,1);
      }
     }
     el('nw-apply').disabled=true;canvas.setPointerCapture(e.pointerId);return;
    }
   }
   const box=e.button===0&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey;
  if(e.button===0&&moveKey&&!box&&selectedIds.length>1&&!groupMovable){reportError(new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Group contains an unsupported movement root',{},'editor'));return;}
  let edit=!!axisHandle,offset={dx:0,dy:0};
  if(axisHandle&&reviewedTranslation())offset=reviewedTranslation();
  if(!axisHandle&&e.button===0&&moveKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&(!e.altKey||smartBuilding())&&(selectedId||groupMovable)&&!el('nw-preview').disabled){
   const kind=groupMovable?'auto':el('nw-selected-kind').textContent,p=nwScreenToWorld(start,camera,width,height),prior=reviewedTranslation(),ids=new Set(moveSelection());
   // Hit-test the visible selected geometry, not the accepted location
   // behind it. Restrict picking to this ID, including overlapping parcels.
   const plan=review?.plan||host.view().plan,only={...plan,areas:plan.areas.filter(a=>ids.has(a.id)),roads:plan.roads.filter(a=>ids.has(a.id)),junctions:plan.junctions.filter(a=>ids.has(a.id)),paths:[]};
   try{edit=ids.has(nwPickNative(only,p,camera,kind));}catch(err){reportError(err);return;}
   if(edit&&prior)offset=prior;
  }
  const base=host.view(),prior=edit?reviewedTranslation():null,scene=nwMatchingPlan(prior?review.plan:base.plan,review?.artworkProject??base.document.project,base.document.artwork,base.document.matching);
  const snap=el('nw-live-snap').checked,step=Number(el('nw-grid-step').value),axis=axisHandle?.axis||el('nw-drag-axis').value;
  if(edit&&snap&&!nwLiveGridStepValid(step)){reportError(new NwDiagnosticError('INVALID_INPUT','Drag snap increment must be 0.001–100 m in millimetre steps',{},'editor'));return;}
  let descriptor;try{descriptor=edit?(moveSelection().length>1?nwLiveGroupTranslation(scene,base.document.project,moveSelection(),prior?review.groupReassignments:[]):nwLiveTranslation(scene,base.document.project,selectedId)):null;}catch(error){reportError(error);return;}
  gesture={id:e.pointerId,start,end:start,box,kind:el('nw-kind').value,camera:{...camera},moved:e.button===1,panOnly:e.button===1,edit:!!descriptor,target:selectedIds,base,descriptor,background:descriptor?nwLiveBackground(scene,descriptor):null,inventory:descriptor?nwLiveFeedbackInventory(scene,descriptor):null,prior,snap,step,axis,offset,dx:offset.dx,dy:offset.dy,previous:{dx:el('nw-dx').value,dy:el('nw-dy').value}};
  if(descriptor){
   const excluded=[...selectedIds,...descriptor.areas.map(a=>a.id),...descriptor.roads.map(a=>a.record.id),...descriptor.paths.map(a=>a.record.id),...descriptor.junctions.map(a=>a.id)];
   if(smartBuilding())gesture.targets=nwBuildingTargets(layerPlan(scene),descriptor.areas[0],camera.zoom,false);
   configureGeometrySnap(gesture,scene,nwSnapMovingAnchor(descriptor,nwScreenToWorld(start,camera,width,height)),excluded);
   // A fresh, single selected junction can snap to another visible node.
   // Do not silently reinterpret group, road, or prior draft refinement.
   if(!prior&&selectedIds.length===1&&descriptor.junctions.length===1&&descriptor.junctions[0].id===selectedId&&el('nw-unified').checked){
    gesture.weldAnchor=descriptor.junctions[0].position;
    gesture.weldInventory=nwWeldSnapInventory(layerPlan(scene),selectedId,adminAllowed(base,'junction'),camera,width,height);
   }
  }
  if(edit)el('nw-apply').disabled=true;
  canvas.setPointerCapture(e.pointerId);
 });
 function configureGeometrySnap(g,plan,anchor,excluded){
  const mode=el('nw-geometry-snap').value,radius=Number(el('nw-snap-radius').value),pixelCap=Number(el('nw-snap-pixel-cap').value);
  if(mode==='off'||!anchor)return;
  g.geometryMode=mode;g.geometryAnchor=anchor;g.geometryInventory=nwSnapInventory(layerPlan(plan),excluded,g.camera,dimensions().width,dimensions().height,radius,pixelCap);
 }
 function sampleSnap(g,raw,grid){
  g.geometryHit=nwSnapDisplacement(g.geometryInventory,g.geometryAnchor,raw,g.geometryMode,g.axis||'free');
  if(g.geometryHit&&Math.abs((g.offset?.dx||0)+g.geometryHit.dx)<=NW_TRANSLATION_MAX&&Math.abs((g.offset?.dy||0)+g.geometryHit.dy)<=NW_TRANSLATION_MAX)return g.geometryHit;
  g.geometryHit=null;return grid;
 }
 function sampleGesture(e){
  if(!gesture||gesture.id!==e.pointerId)return;
  if(gesture.base!==host.view()||(gesture.edit||gesture.pivotDrag||gesture.vertex)&&gesture.target!==selectedIds){cancelGesture();return;}
  if(gesture.paintBrush){sampleGroundBrush(e);return;}
  const p=local(e),dx=p.x-gesture.start.x,dy=p.y-gesture.start.y;
  gesture.pointer=p;
  if(gesture.targets){
   gesture.lastPointer={pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY};
   gesture.alignment=null;
  }
  if(!gesture.moved&&Math.hypot(dx,dy)<4)return;
  if(gesture.stampDraw){gesture.moved=true;if(stampDraft)positionStamp(p,e.altKey);queuePaint();return;}
  if(gesture.insertDraw){gesture.moved=true;if(insertionDraft){if(gesture.rectangleAnchor)sampleInsertionRectangle(gesture.rectangleAnchor,insertionPoint(p));else insertionDraft.point=insertionPoint(p);}queuePaint();return;}
  if(gesture.roadDraw){gesture.moved=true;return;}
  if(gesture.landDraw&&!gesture.panOnly){gesture.moved=true;return;}
  if(gesture.pivotDrag){
   gesture.moved=true;gesture.sample=nwSamplePivotDrag(gesture.pivot,gesture.start,p,gesture.camera.zoom,NW_LIMITS.coordinate);
   if(gesture.sample)syncPivot(gesture.sample);
   else syncPivot(gesture.priorPivot?.pivot);
   queuePaint();return;
  }
  if(gesture.vertex){
   if(!gesture.moved){clearDiagnostic();host.cancelMove();review=null;vertexMoveReview=null;nudge=null;el('nw-apply').disabled=true;el('nw-effects').textContent='';}
   gesture.moved=true;const raw=nwLiveDisplacement(gesture.start,p,gesture.camera.zoom),delta=gesture.boundary?(gesture.boundary.corner?raw:nwBoundaryDisplacement(gesture.boundary.side,raw.dx,raw.dy)):sampleSnap(gesture,raw,raw);gesture.dx=delta.dx;gesture.dy=delta.dy;
   el('nw-preview-label').textContent='Release to check the change';queuePaint();return;
  }
  if(gesture.edit&&!gesture.moved){
   clearDiagnostic();host.cancelMove();review=null;nudge=null;el('nw-apply').disabled=true;el('nw-effects').textContent='';
  }
  gesture.moved=true;
  if(gesture.transform){
    const samplePoint={x:p.x+gesture.sampleOffset.x,y:p.y+gesture.sampleOffset.y};
    gesture.sample=gesture.grip?nwSampleAxisScale(gesture.grip,gesture.sampleStart,samplePoint):nwSampleAreaHandle(gesture.transform,gesture.center,gesture.sampleStart,samplePoint);
    if(gesture.transform==='rotate'&&gesture.sample){
     if(gesture.targets&&!e.altKey&&gesture.angularMode==='off')gesture.alignment=nwBuildingAngle(gesture.targets,gesture.sample.angleDegrees);
     gesture.angularHit=gesture.alignment||nwAngularSnap(gesture.sample.angleDegrees,gesture.angularMode,gesture.angularStep,gesture.angularTolerance,gesture.angularReference,gesture.angularInventory);
     if(gesture.angularHit)gesture.sample={angleDegrees:gesture.angularHit.angleDegrees};
    }
    if(gesture.sample&&!gesture.grip)el(gesture.field).value=String(gesture.transform==='rotate'?gesture.sample.angleDegrees:gesture.sample.factor);
    el('nw-preview-label').textContent='Release to check the change';
   }else if(gesture.edit){
    const raw=nwLiveSnapDisplacement(nwLiveDisplacement(gesture.start,p,gesture.camera.zoom),false,gesture.step,gesture.axis),grid=nwLiveSnapDisplacement(raw,gesture.snap,gesture.step,gesture.axis);
   gesture.weldHit=nwWeldSnap(gesture.weldInventory,gesture.weldAnchor,raw,gesture.axis);
   if(gesture.weldHit&&(Math.abs(gesture.weldHit.dx)>NW_TRANSLATION_MAX||Math.abs(gesture.weldHit.dy)>NW_TRANSLATION_MAX))gesture.weldHit=null;
   if(gesture.targets&&!e.altKey&&!gesture.snap&&!gesture.geometryMode){
    const hit=nwBuildingAlignment(gesture.targets,raw,gesture.axis);
    if(hit&&Math.abs(gesture.offset.dx+hit.dx)<=NW_TRANSLATION_MAX&&Math.abs(gesture.offset.dy+hit.dy)<=NW_TRANSLATION_MAX)gesture.alignment=hit;
   }
   const delta=gesture.weldHit||gesture.alignment||sampleSnap(gesture,raw,grid);
   if(gesture.weldHit)gesture.geometryHit=gesture.weldHit;
   gesture.dx=gesture.weldHit?delta.dx:Math.round((gesture.offset.dx+delta.dx)*1000)/1000;
   gesture.dy=gesture.weldHit?delta.dy:Math.round((gesture.offset.dy+delta.dy)*1000)/1000;
   el('nw-dx').value=String(gesture.dx);el('nw-dy').value=String(gesture.dy);
   el('nw-preview-label').textContent='Release to check the change';
  }else if(gesture.box)gesture.end=p;
  else {camera=nwPanCamera(gesture.camera,dx,dy);mapFrames.queue(true);return;}
  queuePaint();
 }
 canvas.addEventListener('pointermove',e=>{if(gesture)sampleGesture(e);else if(stampDraft){positionStamp(local(e),e.altKey);queuePaint();}else if(insertionDraft){insertionDraft.point=insertionPoint(local(e));queuePaint();}else if(landDraft){try{landDraft.hover=landDraft.brush?{point:brushPoint(e)}:landDrawPoint(local(e));}catch{landDraft.hover=null;}queuePaint();}else if(roadDraft){try{roadDraft.hover=roadDrawPoint(local(e));}catch{roadDraft.hover=null;}queuePaint();}else if(surveyMode==='distance'&&surveyPoints.length===1){surveyCursor=local(e);queuePaint();}else if(surveyMode==='off')queueHover(local(e));});
 canvas.addEventListener('pointerleave',()=>{if(surveyCursor){surveyCursor=null;queuePaint();}if(!gesture&&landDraft?.brush){landDraft.hover=null;paint();}else if(!gesture&&clearHover())paint();});
 canvas.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  sampleGesture(e);
  if(!gesture)return;
  const g=dropGesture(false);
  if(g.paintBrush){finishGroundBrush();return;}
  if(g.stampDraw){
   if(g.base===host.view()&&stampDraft){
    if(stampDraft.grab&&!g.moved){clearReview();selectAt(local(e));paint();return;}
    positionStamp(local(e),e.altKey);finishStamp();
   }else paint();
   return;
  }
  if(g.insertDraw){
   if(g.base===host.view()&&insertionDraft){
    if(g.rectangleAnchor){if(g.moved){sampleInsertionRectangle(g.rectangleAnchor,insertionPoint(local(e)));finishInsertion();}else paint();}
    else finishInsertion(local(e));
   }else paint();return;
  }
  if(g.landDraw){if(!g.moved&&!g.panOnly&&g.base===host.view())landDrawClick(local(e));else paint();return;}
  if(g.roadDraw){if(!g.moved&&g.base===host.view())roadDrawClick(local(e));else paint();return;}
  // A plain click may land on a previous selection's oversized handles.
  // Keep actual drags, active reviews and vertex editing on their own paths.
  if(!g.moved&&!review&&!moveKey&&(g.edit||g.boundary||g.pivotDrag)&&g.base===host.view()&&
     workbench.active()==='select'&&vertexMode()==='off'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
   try{
    const hit=selectionHits(local(e))[0];
    if(hit&&selectedIds.includes(hit.id))workbench.pick(local(e));
    if(hit&&!selectedIds.includes(hit.id)&&['building','settlement'].includes(hit.kind)){selectAt(local(e));return;}
   }catch(error){reportError(error);paint();return;}
  }
  if(g.pivotDrag){
   if(g.moved&&g.sample&&g.base===host.view()&&g.target===selectedIds){syncPivot(g.sample);status('Custom pivot set · double-click pivot to reset');}
   else syncPivot(g.priorPivot?.pivot);
   paint();return;
  }
  if(g.weld){if(!g.moved&&!g.panOnly&&g.base===host.view())pickWeldDestination(local(e));paint();return;}
  if(g.survey){if(!g.moved&&!g.panOnly&&g.base===host.view())surveyClick(local(e));paint();return;}
  if(g.vertexPan){
   if(!g.moved&&!review&&g.base===host.view()&&g.target===selectedIds&&g.mode===vertexMode()){
    if((g.plus||g.mode==='insert')&&g.hitKey){
     const {width,height}=dimensions(),hit=nwVertexInsertionHit(vertexGuide,local(e),g.camera,width,height);
     if(!hit||hit.edge.key!==g.hitKey||g.plus&&!edgePlus(local(e))){warn('Click inside an unambiguous edge, away from its endpoints');paint();return;}
     chooseVertex(g.hitKey);el('nw-vertex-fraction').value=String(hit.fraction);previewVertexControl('insert',0,0,g.plus);return;
    }
    if(g.hitKey&&g.mode==='edges'&&!vertexGuide.area){chooseVertex(g.hitKey);status('Use point mode to reshape paths');}
    else if(!g.hitKey){
     // A plain click on a different accepted object exits vertex mode.
     // Resolve only after release so panning and control hits take priority.
     // Empty space, modifier gestures and pending reviews never switch.
     if(g.allowObjectSwitch&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      try{
       const id=selectionHits(local(e))[0]?.id;
       if(id&&id!==selectedId){
        const section=inspectorInfo?.kind==='road'&&roadSections().includes(id);
        exitVertexMode();inspect(id);workbench.pick(local(e));
        if(section)beginVertexMode();else status('Vertex mode exited · selected another object');
        return;
       }
       if(!id&&!workbench.fullControls&&workbench.active()==='select'){exitVertexMode();inspect(null);return;}
      }catch(error){reportError(error);paint();return;}
     }
     chooseVertex(null);
    }
   }
   paint();return;
  }
  if(g.vertex){
   if(g.moved&&g.base===host.view()&&g.target===selectedIds&&(g.dx||g.dy)){
    if(g.boundary){
     try{
      const b=g.boundary,q=boundaryRequest(g);
      previewEditorRequest(q,{session:g.base.session,revision:g.base.revision});
      if(review){
       el('nw-preview-label').textContent='REVIEW — '+(b.corner?'corner boundary expansion':'boundary expansion')+' · '+Math.hypot(g.dx,g.dy).toFixed(3)+' m';
       // Physical release grants consent only for the existing strict
       // root-only vertex family. Frontage, collateral edits, permissive
       // recovery and public API requests still require explicit Apply.
       if(b.entity.kind!=='settlement'&&el('nw-auto-commit-gesture').checked&&nwEditorRoutineVertexGesture(review,g.target,q)&&host.isReviewCurrent(review))el('nw-apply').click();
      }
     }catch(error){reportError(error);restoreRejectedBuilding(g);}
    }
    else previewVertexControl('move',g.dx,g.dy,true);
   }else{if(g.moved&&!review){el('nw-preview-label').textContent='Current map';}paint();}
   return;
  }
  if(g.transform){
    if(!g.moved){paint();return;}
    if(!g.sample||g.base!==host.view()||g.target!==selectedIds||
      (g.transform==='rotate'?g.sample.angleDegrees===0:g.grip?g.sample.factorX===1&&g.sample.factorY===1:g.sample.factor===1)){
     el(g.field).value=g.previousValue;clearReview();paint();return;
    }
    if(inspectorInfo?.kind==='terrainBand'){
     const {x:pivotX,y:pivotY}=g.descriptor.pivot;
     const {angleDegrees=0,factor=1,factorX=factor,factorY=factor}=g.sample;
     el(g.field).value=g.previousValue;
     try{
      previewEditorRequest({operation:'terrain-transform',targetId:selectedId,dx:0,dy:0,pivotX,pivotY,
       angleDegrees:angleDegrees||0,scaleX:factorX,scaleY:factorY});
      if(review)el('nw-preview-label').textContent='Check the new terrain outline · Apply or cancel';
     }catch(error){reportError(error);paint()}
     return;
    }
    if(g.transform==='rotate')previewRotation(transformRequest(g),g.allowClearance);
    else{
     previewScale(transformRequest(g));
     if(g.grip){syncPivot(g.priorPivot?.pivot);paint();}
    }
    commitRoutineGesture(g.target);restoreRejectedBuilding(g);
    return;
   }
   if(g.box){try{if(g.moved)selectBox(g);else selectAt(local(e),false,true);}catch(err){reportError(err);}paint();return;}
  if(g.edit){
   if(!g.moved){paint();return;}
   if(g.base===host.view()&&g.target===selectedIds&&g.weldHit){
    try{
     previewEditorRequest({operation:'junction-weld',sourceId:g.target[0],targetId:g.weldHit.targetId});
     el('nw-preview-label').textContent='REVIEW — junction weld · apply to connect';
    }catch(err){reportError(err);}
    return;
   }
   if(g.base===host.view()&&g.target===selectedIds&&(g.dx||g.dy)){
    if(preview())commitRoutineGesture(g.target);
    else if(g.prior){
     // A failed refinement must not visually reset a valid earlier review.
     // Re-review the old intent from the accepted world; never reuse stale
     // approval or promote the visual starting scene into accepted state.
     const reason=el('nw-status').textContent;
     el('nw-dx').value=String(g.prior.dx);el('nw-dy').value=String(g.prior.dy);
     if(preview())status(reason+' · Previous valid preview restored',true,'error','That change didn’t fit. Your previous preview is back.');
     else status(reason+' · Previous preview could not be restored',true,'error','The preview couldn’t be restored. Try the edit again.');
    }else restoreRejectedBuilding(g);
   }else{clearReview();paint();}
   return;
  }
  // The release can include a final pan delta. Let a following wheel
  // supersede its restore instead of blocking input with a full draw.
  if(g.moved)workbench.clearObject();
  if(g.moved)mapFrames.queue(el('nw-adaptive-navigation').checked&&el('nw-display-mode').value!=='physical');
  if(!g.moved&&!g.panOnly){
   if(el('nw-frontage-pick').checked&&frontageGuide){
    const {width,height}=dimensions(),edge=nwPickFrontageEdge(frontageGuide,local(e),camera,width,height);
    if(edge)reviewSelectedFrontage(edge);else status('Choose an unambiguous exterior edge or use the indexed selector');
    return;
   }
   if(navigatorUI)lastPick={x:e.clientX,y:e.clientY,time:e.timeStamp};
   try{selectAt(local(e));}catch(err){reportError(err);}
  }
 });
 canvas.addEventListener('dblclick',e=>{
  if(gesture||review||!camera||(!guidesVisible()&&(!navigatorUI||vertexMode()!=='off'||surveyMode!=='off'||roadDraft||landDraft||stampDraft||insertionDraft))||workbench.active()!=='select'||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return;
  const {width,height}=dimensions(),layout=areaHandles(host.view(),width,height);
  const pivot=nwPickAreaHandle(layout,local(e),9,workbench.handleMode())?.kind==='pivot'&&layout.handles.some(h=>h.kind==='rotate'||h.kind==='scale');
  if(navigatorUI&&(!pivot||!pivotFields()?.pivot)){
   if(selectedId&&selectionHits(local(e)).some(hit=>hit.id===selectedId)){e.preventDefault();adminFocus();}
   return;
  }
  if(!pivot)return;
  e.preventDefault();syncPivot(null);status('Pivot reset to selection center');paint();
 });
 function cancelGesture(){if(!gesture)return;const g=dropGesture();if(g.paintBrush){clearReview();status('Brush stroke canceled');}else if(g.stampDraw){clearReview();status('Paste canceled');}else if(g.insertDraw){clearReview();status('Insertion canceled');}else if(g.edit||g.vertex){clearReview();status('Live gesture canceled');}else if(g.pivotDrag)status('Pivot drag canceled');paint();}
 function cancelPointer(e){if(gesture?.id===e.pointerId)cancelGesture();}
 canvas.addEventListener('pointercancel',cancelPointer);
 canvas.addEventListener('lostpointercapture',cancelPointer);
 win.addEventListener('blur',()=>{adminCloseMenu();moveKey=false;const redraw=clearHover();cancelGesture();if(landDraft?.brush){clearReview();status('Brush canceled');paint();}else if(redraw)paint();});
 const editable=target=>['INPUT','TEXTAREA','SELECT'].includes(target?.tagName)||target?.isContentEditable;
 doc.addEventListener('focusin',e=>{if(editable(e.target))moveKey=false;});
 for(const type of ['keydown','keyup'])win.addEventListener(type,e=>{
  if(e.key==='Alt'&&stampDraft?.quick&&stampDraft.screen&&!e.repeat){
   e.preventDefault();positionStamp(stampDraft.screen,type==='keydown');queuePaint();return;
  }
  if(e.key!=='Alt'||!gesture?.lastPointer||e.repeat)return;
  e.preventDefault();sampleGesture({...gesture.lastPointer,altKey:type==='keydown'});
 });
 win.addEventListener('keyup',e=>{if(e.key.toLowerCase()===editorPreferences.keys.move)moveKey=false;});
 doc.addEventListener('visibilitychange',()=>{
  if(doc.hidden){budget.reset();moveKey=false;clearHover();cancelGesture();mapFrames.cancel();}
  else queuePaint();
 });
 canvas.addEventListener('wheel',e=>{
  if(!camera||gesture)return;e.preventDefault();workbench.clearObject();clearHover();
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  alignCamera(host.view(),rect);
  const {width,height}=rect,delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
  if(navigatorUI){navigatorUI.wheel(delta,local(e),width,height);return;}
  camera=nwZoomCamera(camera,Math.exp(Math.max(-1,Math.min(1,-delta*.002))),local(e),width,height);mapFrames.queue(true);
 },{passive:false});
 function centerZoom(factor){
  if(!camera||gesture)return;
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  clearHover();alignCamera(host.view(),rect);
  const {width,height}=rect;
  navigatorUI?.stop();
  const next=nwZoomCamera(camera,factor,{x:width/2,y:height/2},width,height);
  navigatorUI?.record(camera,next);camera=next;
  if(imagery?.drawing||landDraft||roadDraft||insertionDraft||stampDraft)canvas.focus({preventScroll:true});
  // A button step is a completed view, even during a pending motion frame.
  if(camera.zoom>=.5&&el('nw-adaptive-navigation').checked){mapFrames.cancel();queuePaint();}
  else mapFrames.queue(true);
 }
 el('nw-zoom-in').addEventListener('click',()=>centerZoom(1.25));
 el('nw-zoom-out').addEventListener('click',()=>centerZoom(.8));
 el('nw-survey-mode').addEventListener('change',()=>{
  const mode=el('nw-survey-mode').value;if(!adminIdle()){el('nw-survey-mode').value=surveyMode;return;}
  weldPick=null;moveKey=false;clearHover();surveyMode=mode;surveyReset();paint();
 });
 el('nw-survey-clear').addEventListener('click',()=>{if(!gesture){surveyReset();paint();}});
 el('nw-survey-back').addEventListener('click',()=>{if(!gesture&&surveyPoints.length){surveyPoints.pop();surveyCursor=null;surveyDone=false;surveyHit=null;surveyReport();paint();}});
 el('nw-survey-finish').addEventListener('click',()=>{if(!gesture&&!el('nw-survey-finish').disabled){surveyDone=true;surveyReport();paint();}});
 el('nw-survey-selection').addEventListener('click',()=>{if(gesture||!host.view())return;const result=nwSurveySelection(host.view().plan,selectedIds);el('nw-survey-selection-result').textContent=selectedIds.length?result.areas+' area(s) · '+result.paths+' path(s) · '+result.junctions+' junction(s) · '+nwSurveyText(result)+' (individual totals, not union area)':'Select entities first';});
 el('nw-kind').addEventListener('change',()=>{filterCache=null;cancelGesture();if(clearHover())paint();});
 el('nw-origin-filter').addEventListener('change',()=>{filterCache=null;cancelGesture();if(clearHover())paint();});
 const bridgeOption=doc.createElement('option');bridgeOption.value='bridgeSpan';bridgeOption.textContent='Bridge';el('nw-kind').append(bridgeOption);const bridgeLayerLabel=doc.createElement('label'),bridgeLayer=doc.createElement('input');bridgeLayer.type='checkbox';bridgeLayer.id='nw-layer-bridgeSpan';bridgeLayer.checked=true;bridgeLayerLabel.append(bridgeLayer,doc.createTextNode('Bridges'));el('nw-layers-all').before(bridgeLayerLabel);
 if(NW_TERRAIN_ADMISSION){
  const option=doc.createElement('option');option.value='terrainBand';option.textContent='Terrain';el('nw-kind').append(option);
  const label=doc.createElement('label'),layer=doc.createElement('input');layer.type='checkbox';layer.id='nw-layer-terrainBand';layer.checked=true;label.append(layer,doc.createTextNode('Terrain'));el('nw-layers-all').before(label);
 }
 const waterOption=doc.createElement('option');waterOption.value='waterBody';waterOption.textContent='Water';el('nw-kind').append(waterOption);const waterLayerLabel=doc.createElement('label'),waterLayer=doc.createElement('input');waterLayer.type='checkbox';waterLayer.id='nw-layer-waterBody';waterLayer.checked=true;waterLayerLabel.append(waterLayer,doc.createTextNode('Water'));el('nw-layers-all').before(waterLayerLabel);
 el('nw-adaptive-navigation').addEventListener('change',()=>{budget.reset();paint();});
 for(const id of ['nw-render-quality','nw-render-diagnostics'])el(id).addEventListener('change',()=>paint());
 el('nw-display-mode').addEventListener('change',()=>{paint();});
 el('nw-building-labels').addEventListener('change',()=>paint());
 el('nw-ground-detail').addEventListener('change',()=>{paint();});
 el('nw-water-detail').addEventListener('change',()=>{paint();});
 el('nw-road-detail').addEventListener('change',()=>{paint();});
 el('nw-scatter-detail').addEventListener('change',()=>{paint();});
 for(const id of ['nw-roof-detail','nw-roof-profile','nw-roof-material','nw-roof-height','nw-light-angle','nw-light-intensity','nw-light-color','nw-roof-shadows'])el(id).addEventListener('change',()=>{const input=el(id);if(id!=='nw-roof-detail'&&el('nw-preview-architecture'))el('nw-preview-architecture').checked=true;if(input.type==='number'&&!input.checkValidity()){input.value=input.defaultValue||({ 'nw-roof-height':'3','nw-light-angle':'135','nw-light-intensity':'0.6'}[id]);}paint();});
 function displayLighting(){
  const {canvas}=host.view().document;
  if(canvas&&!el('nw-preview-architecture').checked){
   const light=canvas.defaults.lighting??{};
   return {roofShadows:light.shadows??true,lightAngle:light.directionDegrees??135,
    lightIntensity:light.intensity??.6,lightColor:(light.color??'#fff1d0').slice(0,7)};
  }
  return {roofShadows:el('nw-roof-shadows').checked,lightAngle:Number(el('nw-light-angle').value),
   lightIntensity:Number(el('nw-light-intensity').value),lightColor:el('nw-light-color').value};
 }
 function syncLayers(counts){
  layerCache=null;filterCache=null;
  for(const k of NW_ADMIN_LAYERS)if(k!=='decor')el('nw-layer-'+k).checked=!hiddenLayers.has(k);
  layersUI?.sync(counts);
 }
 function changeLayer(action,kind){
  const v=host.view();
  if(!v||!adminIdle()||pendingWork()||vertexMode()!=='off'&&
     (layersUI||inspectorInfo?.kind===kind&&action==='hide')){
   syncLayers();warn('Finish the current edit before changing layers');return;
  }
  layers.change(action,kind);syncLayers();clearHover();adminCloseMenu();
  const visible=inspectorRoots.filter(e=>!layers.excluded.has(e.kind)).map(e=>e.id);
  if(visible.length!==selectedIds.length){workbench.clearObject();inspectSelection(visible);}
  else paint();
  if(layersUI)status(layers.solo?'Isolation on · Use the toolbar to restore layers':'Layer view updated');
 }
 for(const kind of NW_ADMIN_LAYERS)if(kind!=='decor')el('nw-layer-'+kind).addEventListener('change',e=>changeLayer(e.target.checked?'show':'hide',kind));
 el('nw-layers-all').addEventListener('click',()=>changeLayer('showAll'));
 for(const [id,invert] of [['nw-select-all',false],['nw-select-invert',true]])el(id).addEventListener('click',()=>{
  if(!selectionUnlocked()||!adminIdle())return;const v=host.view();inspectSelection(nwAdminBulk(v.document.project,layers.excluded,el('nw-kind').value,el('nw-origin-filter').value,selectedIds,invert));
 });
 el('nw-select-related').addEventListener('click',()=>editorCommands.run('related'));
 el('nw-focus-selection').addEventListener('click',()=>editorCommands.run('focus'));
 el('nw-saved-groups').addEventListener('change',()=>adminSync());
 el('nw-group-save').addEventListener('click',()=>{
  if(!adminIdle())return;try{const name=savedGroups.save(el('nw-group-name').value,selectedIds,adminExisting());adminSync();el('nw-saved-groups').value=name;adminSync();status('Selection group saved');}catch(e){reportError(e);}
 });
 el('nw-group-recall').addEventListener('click',()=>{
  if(!selectionUnlocked()||!adminIdle())return;const ids=savedGroups.recall(el('nw-saved-groups').value,adminExisting());if(!ids.length){status('No surviving members in this group',false,'warning');return;}inspectSelection(ids);status('Selection group recalled');
 });
 el('nw-group-delete').addEventListener('click',()=>{if(adminIdle()&&savedGroups.remove(el('nw-saved-groups').value)){adminSync();status('Selection group deleted');}});
 function currentRoadSplitContext(){
  const p=roadSplitContext;return p&&p.base===host.view()&&selectedIds.length===1&&selectedId===p.id&&vertexMode()==='off'&&!review&&!gesture&&!el('nw-frontage-pick').checked?p:null;
 }
 function splitRoadAtContext(){
  const p=currentRoadSplitContext();if(!p||p.reason)return;
  try{
   previewEditorRequest({operation:'road-split',targetId:p.id,distance:p.distance});
   el('nw-preview-label').textContent='REVIEW — road split · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies';canvas.focus({preventScroll:true});
  }catch(error){reportError(error);paint();}
 }
 function currentRingContext(){
  const p=ringContextPoint;return p&&p.base===host.view()&&selectedIds.length===1&&selectedId===p.id&&!review&&!gesture?p:null;
 }
 function startContextRing(hole){
  const p=currentRingContext();if(!p||hole&&p.polygonIndex===null)return;
  el('nw-land-draw-kind').value=hole?'append-hole':'append-part';
  if(hole)el('nw-land-draw-polygon').value=String(p.polygonIndex+1);
  startLandDraft(hole?'append-hole':'append-part',p.polygonIndex);
 }
 function currentVertexContext(){
  const p=vertexContextPoint;
  return p&&p.base===host.view()&&vertexBase===p.base&&vertexGuide?.id===p.id&&selectedId===p.id&&vertexMode()!=='off'&&!review&&!gesture?p:null;
 }
 function insertContextVertex(){
  const p=currentVertexContext();if(!p)return;
  chooseVertex(p.key);el('nw-vertex-fraction').value=String(p.fraction);previewVertexControl('insert');
 }
 canvas.addEventListener('contextmenu',e=>{
  e.preventDefault();if(gesture||surveyMode!=='off'||weldPick||roadDraft||landDraft||insertionDraft||stampDraft)return;
  try{
   if(vertexMode()==='off'&&!el('nw-frontage-pick').checked){
    const point=local(e),hits=review?[]:selectionHits(point);
    const cycled=overlapChoice&&Math.hypot(point.x-overlapChoice.x,point.y-overlapChoice.y)<=6;
    const next=nwContextSelection(selectedIds,hits,!!review,cycled);
    if(next!==selectedIds)inspectSelection(next);
   }
   roadSplitContext=null;
   if(!review&&vertexMode()==='off'&&!el('nw-frontage-pick').checked){
    const {width,height}=dimensions(),point=nwScreenToWorld(local(e),camera,width,height);insertContextPoint={base:host.view(),point,screen:local(e)};
    const base=host.view(),road=selectedIds.length===1&&base.plan.roads.find(r=>r.id===selectedId);
    if(road&&selectionHits(local(e)).some(h=>h.id===road.id)){
     let distance=null,reason='',prefix=0;
     const vertices=[],segments=[];
     for(let k=0;k<road.points.length-1;k++){
      const a=road.points[k],b=road.points[k+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      const along=Math.max(0,Math.min(len,((point.x-a.x)*dx+(point.y-a.y)*dy)/len));
      segments.push({station:prefix+along,gap:Math.hypot(point.x-a.x-dx*along/len,point.y-a.y-dy*along/len)});
      prefix+=len;
      if(k<road.points.length-2){const gap=Math.hypot(point.x-b.x,point.y-b.y)*camera.zoom;if(gap<=9)vertices.push({station:prefix,gap});}
     }
     vertices.sort((a,b)=>a.gap-b.gap);segments.sort((a,b)=>a.gap-b.gap);
     if(vertices.length&&vertices[1]&&vertices[1].gap-vertices[0].gap<=1)reason='Ambiguous road vertex; zoom in';
     else if(vertices.length)distance=vertices[0].station;
     else if(segments.length){
      distance=segments[0].station;
      if(segments.some(s=>Math.abs(s.station-distance)>0.001&&(s.gap-segments[0].gap)*camera.zoom<=1))reason='Ambiguous road segment; zoom in';
     }
     if(!reason&&(!Number.isFinite(distance)||distance<=0.001||prefix-distance<=0.001))reason='Choose a point strictly inside the road, away from its junctions';
     roadSplitContext={base,id:road.id,distance,reason};
    }
    try{const hit=roadDrawPoint(local(e));roadContextPoint={base:host.view(),hit};}catch{roadContextPoint=null;}
   }
   if(!review&&vertexMode()!=='off'&&vertexBase===host.view()&&vertexGuide&&camera){
    const {width,height}=dimensions(),hit=nwVertexInsertionHit(vertexGuide,local(e),camera,width,height);
    if(hit)vertexContextPoint={base:vertexBase,id:vertexGuide.id,key:hit.edge.key,fraction:hit.fraction};
   }
   if(!review&&vertexMode()==='off'&&selectedIds.length===1&&camera&&!el('nw-frontage-pick').checked){
    const base=host.view(),area=base.plan.areas.find(p=>p.id===selectedId&&['building','parcel','region','settlement'].includes(p.kind));
    if(area&&selectionHits(local(e)).some(h=>h.id===area.id)){
     const {width,height}=dimensions(),point=nwScreenToWorld(local(e),camera,width,height);
     const candidates=area.polygons.flatMap((p,i)=>nwGeometryPointLocation(point,[p],nwCreateStructureMeter(20000))!=='outside'?[i]:[]);
     ringContextPoint={base,id:area.id,polygonIndex:candidates.length===1?candidates[0]:area.polygons.length===1?0:null,part:area.polygons.length<NW_LIMITS.polygons};
    }
   }
   const size=dimensions(),origin=nwScreenToWorld(local(e),camera,size.width,size.height);
   workbench.openContext(e.clientX,e.clientY,selectedIds.length>1?'group':inspectorInfo?.kind??'background',origin);
  }catch(error){adminCloseMenu();reportError(error);}
 });
 doc.addEventListener('pointerdown',e=>{if(!el('nw-context-menu').contains(e.target))adminCloseMenu();});
 doc.addEventListener('focusin',e=>{if(!el('nw-context-menu').hidden&&!el('nw-context-menu').contains(e.target))adminCloseMenu();});
 el('nw-entity').addEventListener('change',()=>{if(!selectionUnlocked()){el('nw-entity').value=selectedId||'';return;}if(gesture||roadDraft||landDraft||insertionDraft||stampDraft){el('nw-entity').value=selectedId||'';blocked();return;}const id=el('nw-entity').value;if(id!==selectedId||selectedIds.length>1||!review)inspect(id);});
 el('nw-clear').addEventListener('click',()=>editorCommands.run('clear'));
 for(const id of ['nw-live-snap','nw-grid-step','nw-drag-axis','nw-geometry-snap','nw-snap-radius','nw-snap-pixel-cap'])el(id).addEventListener('change',()=>cancelGesture());
 function finishMoveReview(){
  // The synchronous Apply command will draw its accepted result. Preserve
  // the complete intermediate review whenever consequences need inspection.
  const release=preview.release===selectedIds&&el('nw-auto-commit-gesture').checked;
  if((preview.keyboard?.applying||release)&&nwEditorRoutineGesture(review,selectedIds)&&host.isReviewCurrent(review)){
   if(release)nwLedgerMeasure.watch?.count('gestureFold');
   el('nw-apply').disabled=false;
  }else paint();
  return review;
 }
 function requestPublicReview(request){
  const watch=nwLedgerMeasure.watch,span=watch?.begin('review');
  if(watch&&(!request?.operation||['translate','translate-direct','translate-access','translate-adaptive','group-translate','coordinated','water-translate','terrain-transform'].includes(request.operation))){
   watch.count('moveReviews');if(review)watch.count('replacedReviews');
  }
  watch?.note(preview.keyboard?.settling?'nudge':request?.operation==='building-label'?'label':request?.operation==='canvas-appearance-edit'?'decoration':
   request?.operation==='translate'?'move':'review');
  try{
  const card=previewEditorRequest.card;
  previewEditorRequest.card=null;
  if(NW_TERRAIN_ADMISSION&&!completingTerrain&&(landDraft?.kind==='terrainBand'||request.operation?.startsWith('terrain-')&&(landDraft||roadDraft||stampDraft||insertionDraft)))
   throw new NwDiagnosticError('INVALID_INPUT','Finish or cancel the current drawing first',{},'editor');
  replacement.supersede();
  scatterEditor?.beforeReview();themeEditor?.beforeReview();artworkImporter?.beforeReview();artworkPacks?.beforeReview();presetEditor?.beforeReview();presetUpdatesEditor?.beforeReview();artworkUpdatesEditor?.beforeReview();
  if(matchingEditor?.dirty&&request.operation!=='artwork-matching-edit')throw new NwDiagnosticError('INVALID_INPUT','Apply or Cancel the matching draft first');
  if(artworkEditor?.draftActive&&request.operation!=='artwork-catalogue-edit')throw new NwDiagnosticError('INVALID_INPUT','Apply or Cancel the catalogue draft first');
  if(appearanceEditor?.draftActive&&request.operation!=='canvas-appearance-edit')throw new NwDiagnosticError('INVALID_INPUT','Apply or Cancel the appearance draft first');
  if(gesture)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: finish current pointer gesture first',{},'editor');
  if(selectedIds.length>1&&!['group-translate','group-retire'].includes(request.operation))inspect(null);
  clearReview();
  try{
   if(request.operation==='theme-import'||request.operation==='theme-update-bundle'){const {operation,...q}=request;review=operation==='theme-import'?host.previewThemeImport(q):host.previewThemeUpdate(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — combined theme';paint();status('Review selected theme parts, then Apply or Cancel');return review;}
   if(request.operation?.startsWith('artwork-update-')){const {operation,...q}=request;review=q.action==='untrack'?host.previewArtworkTracking(q):host.previewArtworkUpdate(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — tracked artwork update';paint();status('Review artwork choices, affected users and cleanup, then Apply or Cancel');return review;}
   if(request.operation?.startsWith('canvas-preset-')){const {operation,...q}=request;review=['install','update'].includes(q.action)?host.previewCanvasPresetUpdate(q):host.previewCanvasPresetTracking(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — tracked appearance preset';paint();status('Review preset fields and tracking, then Apply or Cancel');return review;}
   if(request.operation==='artwork-matching-edit'){const {operation,...q}=request;review=host.previewArtworkMatching(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — automatic matching; map layout unchanged';paint();status('Review matching, then Apply or Cancel');return review;}
   if(request.operation==='artwork-catalogue-edit'){const {operation,...q}=request;review=host.previewArtworkCatalogue(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — artwork catalogue; map layout unchanged';paint();status('Review catalogue, then Apply or Cancel');return review;}
   if(request.operation==='canvas-appearance-edit'){
    const placing=card;
    const {operation,...q}=request,roof=selectionCard.pendingRoof;
    selectionCard.pendingRoof=null;
    review=host.previewCanvasAppearance(q);
    el('nw-apply').disabled=false;el('nw-cancel').disabled=false;
    el('nw-preview-label').textContent='REVIEW — saved appearance; map layout unchanged';
    const scopes=review.appearance?.changedScopes;
    // A direct placement leaves the accepted artwork in place during
    // synchronous review. The accepted scene still repaints in full.
    // Public calls and unexpected scopes always display their proposal.
    const direct=placing?.op===operation&&placing.view===host.view()&&
     placing.view.revision===q.expectedRevision&&placing.text===q.text&&placing.canCommit(review);
    const singleRoof=roof&&roof.view===host.view()&&roof.target===selectedId&&roof.text===q.text&&
     roof.view.revision===q.expectedRevision&&scopes?.length===1&&scopes[0]==='object:'+roof.target;
    if(!(direct||singleRoof)||review.intent.operation!==operation||review.effects.length||
       !host.isReviewCurrent(review))paint();
    status('Review appearance, then Apply or Cancel',false,'warning','Appearance changes pending');return review;
   }
   if(['scatter-edit','scatter-convert'].includes(request.operation)){
    const {operation,...q}=request;review=operation==='scatter-edit'?host.previewScatter(q):host.previewScatterConversion(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent=operation==='scatter-edit'?'REVIEW — visual distribution; map layout unchanged':'REVIEW — physical stamp conversion and visual suppression';paint();status('Review visual detail, then Apply or Cancel');return review;
   }
   if(NW_VERTEX_OPERATIONS.includes(nwVertexOperation(request))){
    const target=nwVertexTarget(request);if(typeof target==='string')inspect(target);
    review=host.previewVertex(request);displayRoadReview(true);el('nw-preview-label').textContent='Review vertex edit';return review;
   }
   if(request.operation==='group-retire'){
    if(request.targetIds.length!==selectedIds.length||!request.targetIds.every(id=>selectedIds.includes(id)))inspectSelection(request.targetIds);
    review=host.previewClearance(request);displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — group deletion';return review;
   }
   if(NW_TERRAIN_ADMISSION&&request.operation?.startsWith('terrain-')){
    review=host.previewLand(request);displayRoadReview(true,card);
    el('nw-preview-label').textContent='REVIEW — terrain · '+review.effects.length+' affected · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies';return review;
   }
   if(['asset-import','asset-capture','asset-functionalize','asset-instantiate','asset-detach','asset-retire-definition','asset-remove-preserve','asset-rename','property-use','building-label','building-height','building-image-attach','building-image-remove','building-image-create','building-image-align','image-resource-retire'].includes(request.operation)||nwIsBridgeIntent(request)||['create','reshape','split','building-create','land-merge','land-shared-edge','container-create','container-reshape','container-retire','admin-attach','admin-detach','admin-reassign','retire','policy'].includes(request.operation)){
    if(request.operation.startsWith('admin-')){const source=request.sourceId||host.view().document.project.world.relations.find(r=>r.id===request.relationId)?.sourceId;if(source&&selectedId!==source)inspect(source);}
    else if(request.targetId&&!['policy','asset-retire-definition','asset-remove-preserve','asset-rename','image-resource-retire'].includes(request.operation)&&selectedId!==request.targetId)inspect(request.targetId);
    review=request.operation==='policy'?host.previewPolicy(request):request.operation==='retire'?host.previewClearance(request):host.previewLand(request,request.operation==='building-create'?insertionRoof:null);
    const boundary=request.operation==='container-reshape'&&review.effects.some(e=>e.kind==='settlement'&&e.id===request.targetId);
    if(boundary)nwCheckSettlementBoundary(host.view().document.project.world,host.view().plan,review.plan,request.targetId);
    displayRoadReview(true,card);
    if(boundary){
     el('nw-preview-label').textContent='Settlement boundary · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies · Esc cancels';
     status('Only the outline changes. Buildings, roads and ownership stay in place.');
    }
    if(request.operation==='container-retire'&&review.effects.some(e=>e.kind==='waterBody'&&e.action==='retire')){
     const removed=review.effects.filter(e=>e.kind==='bridgeSpan'&&e.action==='retire').length;
     const warning=removed?' · remove '+removed+' bridge span'+(removed===1?'':'s'):'';
     el('nw-preview-label').textContent='REVIEW — delete water'+warning;
     status(removed?'Deletion removes the listed bridge spans, including any customizations. Check affected records before applying.':'Check affected records before deleting this water body.');
    }else if(request.operation==='bridge-end-adjust'&&review.effects.some(e=>e.kind==='bridgeSpan'&&e.action==='create')){el('nw-preview-label').textContent='REVIEW — separate bridge sections · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies · Esc cancels';status('Review separation into two independently editable bridge sections');}return review;
   }
   if(['access-disconnect','access-reconnect','access-regenerate'].includes(request.operation)){
    if(selectedId!==request.targetId)inspect(request.targetId);
    review=host.previewAccessService(request);displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — '+request.operation;return review;
   }
   if(request.operation==='frontage'){inspect(request.targetId);return previewFrontage(request,true);}
   if(request.operation==='replicate'){
    inspectSelection(request.targetIds);review=host.previewReplication(request,insertionRoof);displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — replication · '+request.mode;return review;
   }
   if(request.operation==='formation'){
    inspectSelection(request.targetIds);el('nw-formation-mode').value=request.mode;
    review=host.previewFormation(request);displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — formation · '+request.mode;return review;
   }
   if(request.operation==='scale'){
    inspectSelection(request.targetIds);
    if(Object.hasOwn(request,'factor'))el('nw-scale-factor').value=String(request.factor);else{el('nw-scale-x').value=String(request.factorX);el('nw-scale-y').value=String(request.factorY);el('nw-scale-space').value=request.axisSpace==='local'&&inspectorRoots[0]?.kind==='building'?'local':'world';}syncPivot(request.pivot);
    return previewScale(request,true);
   }
   if(request.operation==='rotate'){
    const {allowClearance,...intent}=request;
    if(!sameRoadSelection(intent.targetIds))inspectSelection(intent.targetIds);
    el('nw-angle').value=String(intent.angleDegrees);syncPivot(intent.pivot);el('nw-rotation-clearance').checked=allowClearance;
    return previewRotation(intent,allowClearance,true);
   }
   if(request.operation==='group-translate'){
    const {allowClearance,directOnly,...intent}=request;
    const run=sameRoadSelection(intent.targetIds);
    if(!run&&(intent.targetIds.length!==selectedIds.length||!intent.targetIds.every(id=>selectedIds.includes(id))))inspectSelection(intent.targetIds);
    if(!run&&(!groupMovable||selectedIds.length!==intent.targetIds.length))throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: unsupported or missing group target',{},'editor');
    if(allowClearance&&!groupClearance&&!run)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: unsupported group clearance option',{},'editor');
    el('nw-unified').checked=!directOnly;el('nw-adaptive').checked=allowClearance;syncClearanceOption();
    el('nw-dx').value=String(intent.dx);el('nw-dy').value=String(intent.dy);
    review=host.previewGroup(intent,allowClearance,directOnly);
    el('nw-effects').textContent=describeEffects(review.effects);
    el('nw-preview-label').textContent=preview.keyboard?.settling?'Review keyboard move':'Review changes before applying';
    status('Review exact affected records',false,'warning','Changes pending');
    return finishMoveReview();
   }
   if(['road-create','road-retire','junction-create','junction-retire','road-split','road-create-crossroads','road-merge','road-reshape','road-width','junction-weld','road-draw'].includes(request.operation)){
    const selectedRoadTarget=request.operation==='junction-weld'?request.sourceId:request.targetId;
    if(selectedRoadTarget&&selectedId!==selectedRoadTarget)inspect(selectedRoadTarget);
    review=host.previewRoad(request);displayRoadReview(true,card);return review;
   }
   const target=host.view().document.project.world.entities.find(e=>e.id===request.targetId);
   if(target?.kind==='waterBody'){
    if(request.allowClearance||request.allowReconstruction||request.allowAccessLoss||!['coordinated','translate-direct'].includes(request.operation||'coordinated'))throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Water movement does not permit demolition, access loss or building recovery modes',{},'editor');
    if(selectedId!==target.id)inspect(target.id);el('nw-dx').value=String(request.dx);el('nw-dy').value=String(request.dy);
    review=host.previewLand({operation:'water-translate',targetId:target.id,dx:request.dx,dy:request.dy});displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — water movement and required crossings';return review;
   }
   if(!target||!['parcel','building','road','junction','region','settlement'].includes(target.kind))throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: unsupported target',{},'editor');
   if(request.allowClearance&&['parcel','region','settlement'].includes(target.kind)||request.allowReconstruction&&!['road','junction'].includes(target.kind))throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: unsupported recovery option for target',{},'editor');
   const mode=request.operation||'coordinated';
   if((mode==='translate-access'||mode==='translate-adaptive')&&target.kind!=='building')throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: movement mode requires a building',{},'editor');
   if(selectedId!==target.id)inspect(target.id);
   el('nw-unified').checked=mode==='coordinated';el('nw-access-repair').checked=mode==='translate-access';
   el('nw-adaptive').checked=mode==='translate-adaptive'||request.allowClearance===true;syncClearanceOption();
   el('nw-reconstruct').checked=request.allowReconstruction===true;
   el('nw-dx').value=String(request.dx);el('nw-dy').value=String(request.dy);
   const displacement={targetId:request.targetId,dx:request.dx,dy:request.dy};
   review=mode==='translate-direct'?host.previewMove(displacement):mode==='translate-access'?host.previewAccess(displacement):mode==='translate-adaptive'?host.previewClearance({...displacement,operation:'adaptive-move'}):host.previewCoordinated(request);
   el('nw-effects').textContent=describeEffects(review.effects);
   el('nw-preview-label').textContent=preview.keyboard?.settling?'Review keyboard move':'Review changes before applying';
   status('Review exact affected records',false,'warning','Changes pending');
   return finishMoveReview();
  }catch(e){
   clearReview();
   const d=nwGetDiagnostic(e),view=host.view();
   if(d&&view){
    // Detached, read-only evidence from the exact public request. Never
    // capture the city itself, approve effects, or persist/transmit data.
    failedRequestError=e;
    el('nw-failed-request').value=JSON.stringify({revision:view.revision,worldId:view.document.project.world.id,request,diagnostic:d},null,2);
    el('nw-failed-request-panel').hidden=false;
   }
   reportError(e);throw e;
  }finally{syncLeaveGuard();}
  }finally{if(span)watch.end(span)}
 }
 function preview(){
  if(preview.keyboard?.reuse())return true;
  clearReview();
  try{
   const moving=moveSelection(),group=moving.length>1;
   if(group&&!groupMovable&&!sameRoadSelection(moving))throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Group contains an unsupported movement root',{},'editor');
   if(!group&&!selectedId)throw new NwDiagnosticError('INVALID_INPUT','Select an entity first',{},'editor');
   const dx=el('nw-dx').value,dy=el('nw-dy').value;
   if(!dx.trim()||!dy.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter both displacement values',{},'editor');
   const request={targetId:selectedId,dx:Number(dx),dy:Number(dy)};
   const q=group?{operation:'group-translate',targetIds:[...moving],dx:request.dx,dy:request.dy,allowClearance:el('nw-adaptive').checked,directOnly:!el('nw-unified').checked}:translationRequest(request);
   previewEditorRequest(q);return true;
  }catch(e){reportError(e);return false;}
 }
 function refreshAuthority(){
  const targetId=el('nw-policy-target').value;
  if(!targetId){el('nw-policy-result').textContent='Select an entity or relationship';return;}
  try{const d=host.eligibility({targetId,actor:el('nw-policy-actor').value,action:el('nw-policy-action').value});el('nw-policy-result').textContent=(d.allowed?'Eligible':'Denied')+' · '+d.reason+(d.sources.length?' · '+d.sources.join(', '):'');}
  catch(e){el('nw-policy-result').textContent=e.message;}
 }
 for(const id of ['nw-policy-target','nw-policy-actor','nw-policy-action','nw-policy-decision','nw-policy-aspect','nw-policy-enabled'])el(id).addEventListener('change',()=>{clearReview();refreshAuthority();paint();});
 function previewPolicy(kind){
  clearReview();
  try{
   const targetId=el('nw-policy-target').value,q=kind==='rule'?{targetId,kind,actor:el('nw-policy-actor').value,action:el('nw-policy-action').value,decision:el('nw-policy-decision').value}:{targetId,kind,aspect:el('nw-policy-aspect').value,enabled:el('nw-policy-enabled').checked};
   previewEditorRequest({...q,operation:'policy'});
  }catch(e){reportError(e);}
 }
 el('nw-policy-rule').addEventListener('click',()=>previewPolicy('rule'));
 el('nw-policy-lock').addEventListener('click',()=>previewPolicy('lock'));
 function previewScale(intent,fromApi=false){
  if(!fromApi){try{return previewEditorRequest(intent);}catch(error){reportError(error);return null;}}
  clearReview();
  try{
   review=host.previewScale(intent);
   el('nw-effects').textContent=describeEffects(review.effects);
   el('nw-preview-label').textContent='Review · '+review.intent.mode+' · '+(Object.hasOwn(review.intent,'factorX')?review.intent.factorX+'× X · '+review.intent.factorY+'× Y'+(review.intent.axisSpace==='local'?' · local axes':''):review.intent.factor+'×')+' · '+review.strategy;
   status('Review exact scaling effects',false,'warning','Resize pending');paint();return review;
  }catch(error){reportError(error);if(fromApi)throw error;return null;}
 }
 for(const [id,mode] of [['nw-resize','resize'],['nw-group-scale','group'],['nw-spacing-scale','spacing']]){
  el(id).addEventListener('click',()=>{
   const value=el('nw-scale-factor').value;
   if(!value.trim()){clearReview();paint();reportError(new NwDiagnosticError('INVALID_INPUT','Enter a scale factor',{},'editor'));return;}
   const fields=pivotFields();if(fields===null){clearReview();reportError(new NwDiagnosticError('INVALID_INPUT','Enter a finite custom pivot within world bounds',{},'editor'));return;}
   previewScale({operation:'scale',mode,targetIds:[...selectedIds],factor:Number(value),...fields});
  });
 }
 function previewReplication(mode,ids){
  try{const mirror=mode.startsWith('mirror-'),x=el('nw-copy-dx').value,y=el('nw-copy-dy').value;if(!mirror&&(!x.trim()||!y.trim()))throw new NwDiagnosticError('INVALID_INPUT','Enter both copy offsets');previewEditorRequest({operation:'replicate',targetIds:[...ids],mode,dx:mirror?0:Number(x),dy:mirror?0:Number(y)});}catch(e){reportError(e);}
 }
 function syncClipboard(view=host.view()){
  if(replicationClipboard&&replicationClipboard.session!==view?.session){replicationClipboard=null;clipboardCache=null;}
  if(!clipboardCache||clipboardCache.view!==view||clipboardCache.clipboard!==replicationClipboard)clipboardCache={view,clipboard:replicationClipboard,state:nwClipboardState(replicationClipboard,view)};
  const state=clipboardCache.state;
  el('nw-paste').disabled=el('nw-paste-map').disabled=state!=='ready';
  el('nw-clipboard-status').textContent=state==='ready'?replicationClipboard.ids.length+' copied area(s) · reusable':state==='changed'?'Copied source changed or missing · copy again or undo source edit':'Clipboard empty';
  return state;
 }
 function copySelection(){
  const captured=nwCaptureClipboard(host.view(),selectedIds);if(!captured){warn('Select eligible parcels, buildings, regions or settlements to copy');return;}
  replicationClipboard=captured;clipboardCache=null;syncClipboard();status('Copied '+captured.ids.length+' area(s)');
 }
 function pasteSelection(){
  if(syncClipboard()!=='ready'){warn('Clipboard unavailable; copy eligible areas again');return;}
  previewReplication(el('nw-copy-mode').value,replicationClipboard.ids);
 }
 function canDuplicate(){
  return !workbench.fullControls&&workbench.active()==='select'&&camera&&!gesture&&!review&&!stampDraft&&
   !roadDraft&&!landDraft&&!insertionDraft&&!weldPick&&!bridgePick&&!collection?.placing&&
   !imagery?.drawing&&surveyMode==='off'&&vertexMode()==='off'&&!el('nw-frontage-pick').checked;
 }
 function startDuplicate(id,grab=null){
  const base=host.view(),source=terrainStamp(base,id)??nwStampSource(layerPlan(base.plan),[id],'copy');
  if(!source)return false;
  const area=source.areas[0];
  clearReview();moveKey=false;workbench.clearObject();
  // Keep the original as an alignment target for the new footprint.
  const targets=smartSnap&&area.kind==='building'?nwBuildingTargets(layerPlan(base.plan),{...area,id:null},camera.zoom,false):null;
  let roof=null;
  if(area.kind==='building'){
   const {canvas:state,project,palette}=base.document;
   roof=nwAppearanceRoof(nwCanvasContext(state,project,palette),id);
   roof.material=nwResolvedMaterial(project.world.id,id,roof.material);
  }
  stampDraft={base,source,quick:true,grab,targets,roof,point:source.anchor};
  canvas.focus({preventScroll:true});status('Duplicate · '+(grab?'release':'click')+' to place · Esc cancels');paint();
  return true;
 }
 function positionStamp(screen,alt=false){
  const d=stampDraft;
  if(!d.quick){d.point=insertionPoint(screen);return;}
  if(d.refused){d.refused=false;status('Duplicate · click to place · Esc cancels');}
  d.screen=screen;
  const {width,height}=dimensions(),a=d.source.anchor;
  const raw=nwLiveDisplacement(d.grab||nwWorldToScreen(a,camera,width,height),screen,camera.zoom);
  d.hit=d.targets&&!alt?nwBuildingAlignment(d.targets,raw,'free'):null;
  const delta=d.hit||raw;
  d.point={x:a.x+delta.dx,y:a.y+delta.dy};
 }
 function copyRequest(d,sample){
  if(d.source.terrain){
   const targetId=d.source.ids[0],support=nwMountainBase(d.base.plan,sample.areas[0].polygons[0].outer[0]);
   return {operation:'terrain-copy',targetId,parentId:support?.id??null,dx:sample.dx,dy:sample.dy};
  }
  return {operation:'replicate',targetIds:d.source.ids,mode:d.source.mode,dx:sample.dx,dy:sample.dy};
 }
 function startStamp(point=null){
  if(syncClipboard()!=='ready'||!camera||weldPick||surveyMode!=='off'||vertexMode()!=='off'||el('nw-frontage-pick').checked)return;
  const base=host.view(),source=nwStampSource(base.plan,replicationClipboard.ids,el('nw-copy-mode').value);
  if(!source){warn('No eligible clipboard geometry','Copy a building, parcel, region or settlement first');return;}
  const destination=point??(hoverPoint?insertionPoint(hoverPoint):source.anchor);
  clearReview();moveKey=false;stampDraft={base,source,point:destination};
  canvas.focus({preventScroll:true});status('Position copied footprints · click or '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Esc cancels');paint();
 }
 function finishStamp(screen=null){
  const d=stampDraft;if(!d||gesture||d.base!==host.view())return;
  if(screen)d.point=insertionPoint(screen);
  const sample=nwStampSample(d.source,d.point);
  if(d.quick){
   if(!sample?.valid){if(d.grab)clearReview();warn('Choose a different position for the copy');paint();return;}
   try{
    insertionRoof=d.roof;
    try{previewEditorRequest(copyRequest(d,sample),{session:d.base.session,revision:d.base.revision});}
    finally{insertionRoof=null;}
    if(d.source.terrain&&review?.intent.operation==='terrain-copy'){
     if(review.effects.length===d.source.areas.length&&review.effects.every(e=>e.kind==='terrainBand'&&e.action==='create')&&host.isReviewCurrent(review)){
      const ids=new Set(review.effects.map(e=>e.id));
      let root=null;
      for(const a of review.plan.areas)if(ids.has(a.id)&&(!root||a.depth<root.depth))root=a;
      integration.api.edit.apply(integration.reviewIdFor(review),[...ids]);
      if(root){
       inspect(root.id);workbench.pick(d.screen??nwWorldToScreen(d.point,camera,dimensions().width,dimensions().height));
      }
      status('Terrain copied');
     }
     return;
    }
    if(review?.intent.operation==='replicate'&&review.effects.every(e=>e.action==='create')&&host.isReviewCurrent(review)){
     integration.api.edit.apply(integration.reviewIdFor(review),review.effects.map(effect=>effect.id));
     status('Copy placed');
    }
   }catch(error){
    clearReview();
    if(!d.grab&&host.view()===d.base){d.refused=true;stampDraft=d;}
    status(nwPlacementReason(error.message),true,'error','Placement blocked · map unchanged');paint();
   }
   return;
  }
  if(!sample?.valid){warn('Paste needs a nonzero translation or reflection within the native coordinate envelope','Move the copy to a different position within the map');paint();return;}
  try{
   previewEditorRequest(copyRequest(d,sample));
   el('nw-preview-label').textContent='REVIEW — paste · '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies';paint();
  }catch(error){if(d.base===host.view()&&!review)stampDraft=d;reportError(error);paint();}
 }
 function paintStampDraft(width,height){
  const d=stampDraft;if(!d||d.base!==host.view())return;
  const sample=nwStampSample(d.source,d.point);if(!sample)return;
  if(d.quick){
   const area=sample.areas[0],project=p=>nwWorldToScreen(p,camera,width,height);
   const request=sample.valid?{gesture:copyRequest(d,sample),targetId:area.id,roof:d.roof}:null;
   const options={pointer:d.screen||project(d.point),solid:true,auto:true,click:!d.grab,alignment:d.hit?.label,error:'Move the copy away from the original'};
   if(area.kind==='building'&&showPlacementRoof()&&area.polygons.length===1&&!area.polygons[0].holes.length){
    nwDrawPlacementRoof(ctx,area.polygons[0].outer,{camera,width,height},d.base.document,{id:area.id},d.roof,displayUI?.lighting);
   }
   placement.drawGesture(ctx,d.base,request,options,d.source.terrain?sample.areas.flatMap(a=>a.polygons):area.polygons,project,width,height);
   if(d.hit)nwDrawBuildingGuides(ctx,d.hit.guides,project);
   el('nw-preview-label').textContent='Duplicate · '+(d.grab?'Release':'Click')+' to place · Esc cancels';
   return;
  }
  ctx.save();ctx.fillStyle=sample.valid?'rgba(8,123,131,.18)':'rgba(180,70,35,.18)';ctx.strokeStyle=sample.valid?'#087b83':'#b44623';ctx.lineWidth=2;ctx.setLineDash([5,3]);
  for(const area of sample.areas){
   ctx.beginPath();for(const p of area.polygons)for(const ring of [p.outer,...p.holes]){
    const points=ring.map(v=>nwWorldToScreen(v,camera,width,height));ctx.moveTo(points[0].x,points[0].y);for(const v of points.slice(1))ctx.lineTo(v.x,v.y);ctx.closePath();
   }ctx.fill('evenodd');ctx.stroke();
  }ctx.restore();
  el('nw-preview-label').textContent='Place a copy · click or '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews';
  el('nw-live-feedback').textContent=sample.dx.toFixed(2)+' m X · '+sample.dy.toFixed(2)+' m Y · '+(sample.valid?'preview only':'outside placement envelope or zero offset')+' · Esc cancels';
 }
 el('nw-paste-map').addEventListener('click',()=>editorCommands.run('stamp'));
 el('nw-copy').addEventListener('click',()=>editorCommands.run('copy'));
 el('nw-paste').addEventListener('click',()=>editorCommands.run('paste'));
 el('nw-duplicate').addEventListener('click',()=>editorCommands.run('duplicate'));
 el('nw-mirror-x').addEventListener('click',()=>previewReplication('mirror-x',selectedIds));
 el('nw-mirror-y').addEventListener('click',()=>previewReplication('mirror-y',selectedIds));
 el('nw-formation-preview').addEventListener('click',()=>{try{previewEditorRequest({operation:'formation',targetIds:[...selectedIds],mode:el('nw-formation-mode').value});}catch(e){reportError(e);}});
 el('nw-formation-mode').addEventListener('change',()=>{clearReview();paint();});
 for(const id of ['nw-angle-snap','nw-angle-step','nw-angle-tolerance'])el(id).addEventListener('change',()=>cancelGesture());
 el('nw-vertex-mode').addEventListener('change',()=>{clearReview();vertexKeys=[];el('nw-vertex-replacement').value='';el('nw-frontage-pick').checked=false;syncVertexOptions();paint();});
 el('nw-vertex-index').addEventListener('change',()=>{if(!review&&!gesture){chooseVertex(el('nw-vertex-index').value);paint();}});
 el('nw-vertex-move').addEventListener('click',()=>{const x=el('nw-vertex-dx').value,y=el('nw-vertex-dy').value;if(x.trim()&&y.trim())previewVertexControl('move',Number(x),Number(y));else warn('Enter both vertex displacement values');});
 el('nw-vertex-insert').addEventListener('click',()=>previewVertexControl('insert'));
 el('nw-vertex-delete').addEventListener('click',()=>previewVertexControl('delete'));
 el('nw-frontage-pick').addEventListener('change',()=>{clearReview();if(el('nw-frontage-pick').checked){el('nw-vertex-mode').value='off';vertexKeys=[];syncVertexOptions();}paint();});
 el('nw-frontage-edge').addEventListener('change',()=>{clearReview();paint();});
 el('nw-frontage-preview').addEventListener('click',()=>reviewSelectedFrontage(selectedFrontageEdge()));
 el('nw-scale-factor').addEventListener('input',()=>{clearReview();paint();});
 for(const id of ['nw-scale-space','nw-scale-x','nw-scale-y'])el(id).addEventListener('input',()=>{clearReview();paint();});
 el('nw-axis-scale').addEventListener('click',()=>{
  const x=el('nw-scale-x').value,y=el('nw-scale-y').value,fields=pivotFields();
  if(!x.trim()||!y.trim()||fields===null){clearReview();reportError(new NwDiagnosticError('INVALID_INPUT','Enter both scale factors and a valid pivot',{},'editor'));return;}
  previewScale({operation:'scale',mode:selectedIds.length===1?'resize':'group',targetIds:[...selectedIds],factorX:Number(x),factorY:Number(y),...(el('nw-scale-space').value==='local'?{axisSpace:'local'}:{}),...fields});
 });
 el('nw-transform-guides').addEventListener('change',()=>{cancelGesture();paint();});
 for(const id of ['nw-pivot-mode','nw-pivot-x','nw-pivot-y'])el(id).addEventListener('input',()=>{clearReview();syncPivotInputs();paint();});
 function previewRotation(intent,allowClearance,fromApi=false){
  if(!fromApi){try{return previewEditorRequest({...intent,allowClearance});}catch(error){reportError(error);return null;}}
  clearReview();
  try{
   review=host.previewRotation(intent,allowClearance);
   el('nw-effects').textContent=describeEffects(review.effects);
   el('nw-preview-label').textContent='Review rotation'+' · '+review.intent.angleDegrees+'° · '+review.strategy;
   status('Review exact rotation effects',false,'warning','Rotation pending');paint();return review;
  }catch(error){reportError(error);if(fromApi)throw error;return null;}
 }
 el('nw-rotate').addEventListener('click',()=>{
  const value=el('nw-angle').value;
  if(!value.trim()){clearReview();reportError(new NwDiagnosticError('INVALID_INPUT','Enter a rotation angle',{},'editor'));return;}
  const fields=pivotFields();if(fields===null){clearReview();reportError(new NwDiagnosticError('INVALID_INPUT','Enter a finite custom pivot within world bounds',{},'editor'));return;}
  previewRotation({operation:'rotate',targetIds:[...moveSelection()],angleDegrees:Number(value),...fields},el('nw-rotation-clearance').checked);
 });
 el('nw-angle').addEventListener('input',()=>{clearReview();paint();});
 el('nw-rotation-clearance').addEventListener('change',()=>{clearReview();paint();});
 // Consent changes invalidate a receipt, never the unsubmitted drawing.
 el('nw-allow-access-loss').addEventListener('change',()=>{
  if(review||nudge)clearReview();
  else if(roadDraft||landDraft)canvas.focus({preventScroll:true});
  paint();
 });
 el('nw-next-disconnected').addEventListener('click',()=>{
  if(!selectionUnlocked()||!adminIdle()||!disconnectedIds.length)return;
  const index=(disconnectedIds.indexOf(selectedId)+1)%disconnectedIds.length;
  inspect(disconnectedIds[index]);adminFocus();status('Disconnected building '+(index+1)+' of '+disconnectedIds.length+' · Reconnect access in inspector');
 });
 el('nw-preview').addEventListener('click',preview);
 el('nw-adaptive').addEventListener('change',()=>{if(el('nw-adaptive').checked)el('nw-access-repair').checked=false;syncClearanceOption();clearReview();paint();});
 el('nw-reconstruct').addEventListener('change',()=>{clearReview();paint();});
 el('nw-access-repair').addEventListener('change',()=>{if(el('nw-access-repair').checked){el('nw-adaptive').checked=false;el('nw-unified').checked=false;}syncClearanceOption();clearReview();paint();});
 el('nw-unified').addEventListener('change',()=>{if(el('nw-unified').checked)el('nw-access-repair').checked=false;syncClearanceOption();clearReview();paint();});
 el('nw-retire').addEventListener('click',()=>editorCommands.run('retire'));
 el('nw-land-load').addEventListener('click',()=>{
  clearReview();
  try{
   const e=host.view().document.project.world.entities.find(e=>e.id===selectedId);
   if(!['parcel','settlement','region'].includes(e?.kind))throw new NwDiagnosticError('INVALID_INPUT','Select a parcel, settlement or region first',{},'editor');
   el('nw-land-polygons').value=JSON.stringify(e.geometry.polygons,null,2);
   const points=e.geometry.polygons.flatMap(p=>p.outer);
   for(const [id,value] of [['nw-land-minx',Math.min(...points.map(p=>p.x))],['nw-land-maxx',Math.max(...points.map(p=>p.x))],['nw-land-miny',Math.min(...points.map(p=>p.y))],['nw-land-maxy',Math.max(...points.map(p=>p.y))]])el(id).value=String(value);
   el('nw-land-cut').value=String((Number(el('nw-land-minx').value)+Number(el('nw-land-maxx').value))/2);
   paint();status('Selected '+e.kind+' bounds loaded; edit values to review');
  }catch(e){reportError(e);}
 });
 function previewLand(){
  clearReview();
  try{
   const number=id=>{const s=el(id).value;if(!s.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter land coordinates',{},'editor');return Number(s);};
   const operation=el('nw-land-operation').value;
   if(operation.endsWith('-polygon')){
    const raw=el('nw-land-polygons').value;
    if(raw.length>1048576)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Polygon input exceeds 1 MiB',{},'editor');
    let polygons;try{polygons=JSON.parse(raw);}catch{throw new NwDiagnosticError('INVALID_INPUT','Enter valid polygon JSON',{},'editor');}
    const q=operation==='settlement-create-polygon'||operation==='region-create-polygon'?{operation:'container-create-polygon',containerKind:operation.split('-')[0],polygons}:operation==='container-reshape-polygon'?{operation,targetId:selectedId,polygons}:operation==='reshape-polygon'?{operation:'land-reshape-polygon',targetId:selectedId,polygons}:{operation:'land-create-polygon',polygons};
    previewEditorRequest(q);return;
   }
   const op='land-'+operation;
   const bounds=()=>({minX:number('nw-land-minx'),minY:number('nw-land-miny'),maxX:number('nw-land-maxx'),maxY:number('nw-land-maxy')});
   const request=operation==='container-retire'?{operation,targetId:selectedId}:operation==='container-reshape'?{operation,targetId:selectedId,...bounds()}:['settlement-create','region-create'].includes(operation)?{operation:'container-create',containerKind:operation.split('-')[0],...bounds()}:operation==='split'?{operation:op,targetId:selectedId,axis:el('nw-land-axis').value,cut:number('nw-land-cut')}:{operation:op,...(operation==='reshape'?{targetId:selectedId}:{}),...bounds()};
   previewEditorRequest(request);
  }catch(e){reportError(e);}
 }
 el('nw-land-preview').addEventListener('click',previewLand);
 if(NW_TERRAIN_ADMISSION)terrainInfo=nwTerrainReadouts({doc,view:()=>host.view(),selection:()=>selectedId});
 const waterPanel=doc.createElement('details');waterPanel.id='nw-water-tools';
 const waterSummary=doc.createElement('summary');waterSummary.textContent='Royal Waters — draw and edit';waterPanel.append(waterSummary);
 const waterField=(id,title,tag='input')=>{const label=doc.createElement('label'),field=doc.createElement(tag);label.textContent=title;field.id=id;label.append(field);waterPanel.append(label);return field;};
 const waterKind=waterField('nw-water-kind','New water type','select');for(const kind of ['river','lake','ocean']){const option=doc.createElement('option');option.value=kind;option.textContent=kind[0].toUpperCase()+kind.slice(1);waterKind.append(option);}waterKind.value='lake';
 const waterName=waterField('nw-water-name','New water name');waterName.value='New water';waterName.maxLength=256;
 const waterWidth=waterField('nw-water-width','New river width (m)');waterWidth.type='number';waterWidth.min='.01';waterWidth.step='any';waterWidth.value='8';waterWidth.title='Width for the next river route. Edit existing banks to change an accepted river.';
 const waterButton=(id,title,run)=>{const button=doc.createElement('button');button.id=id;button.type='button';button.textContent=title;button.addEventListener('click',run);waterPanel.append(button);};
 waterButton('nw-water-route','Draw river route',()=>startLandDraft('river-route'));
 waterButton('nw-water-outline','Draw shoreline',()=>startLandDraft('waterBody'));
 waterField('nw-water-ring','Redraw ring or choose part for new island','select');
 waterButton('nw-water-reshape','Redraw selected shoreline',()=>startLandDraft('reshape'));
 waterButton('nw-water-edit-banks','Edit banks — points and edges',()=>{if(inspectorInfo?.kind!=='waterBody'||selectedIds.length!==1)return;toggleVertexMode();canvas.focus({preventScroll:true});if(vertexMode()!=='off')status('Edit banks: drag points to bend, choose Edges to widen a stretch, or Insert to add detail. '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews/applies; Esc cancels.');});
 waterButton('nw-water-island','Add island to selected part',()=>startLandDraft('append-hole',Number(el('nw-water-ring').value.split(':')[0])));
 waterButton('nw-water-delete','Review water deletion',()=>{try{previewEditorRequest({operation:'container-retire',targetId:selectedId});}catch(error){reportError(error);}});
 function syncWaterControls(){
  const list=el('nw-water-ring');if(!list)return;
  const target=selectedIds.length===1&&inspectorRoots[0]?.kind==='waterBody'?inspectorRoots[0]:null;
  if(target!==waterControlTarget||!list.options.length){const prior=target?.id===waterControlTarget?.id?list.value:'0:0';waterControlTarget=target;const options=[];target?.geometry.polygons.forEach((p,i)=>{for(let j=0;j<=p.holes.length;j++){const option=doc.createElement('option');option.value=i+':'+j;option.textContent='Part '+(i+1)+' — '+(j?'island '+j:'outer shoreline');options.push(option);}});list.replaceChildren(...options);list.value=[...list.options].some(o=>o.value===prior)?prior:(list.options[0]?.value??'');}
  const busy=!!review||!!gesture||!!landDraft||!!roadDraft||!!insertionDraft||!!stampDraft;
  for(const id of ['nw-water-ring','nw-water-reshape','nw-water-island','nw-water-edit-banks','nw-water-delete'])el(id).disabled=!target||busy;
 }
 // The compact editor detaches the toolbar trigger after setup.
 const inspectorTrigger=el('nw-inspector-toggle');
 function expandInspector(){
  if(inspectorTrigger.getAttribute('aria-expanded')!=='true')inspectorTrigger.click();
 }
 const waterHelp=doc.createElement('p');waterHelp.textContent='Click route or shoreline points. E reviews, E applies; Esc cancels. Water blocks buildings and unbridged roads. Use the Water selection filter to pick beneath other objects. Islands are dry holes; another overlapping water body can still cover them.';waterPanel.append(waterHelp);doc.querySelector('aside').append(waterPanel);const waterToggle=doc.createElement('button');waterToggle.id='nw-water-toggle';waterToggle.type='button';waterToggle.textContent='Water';waterToggle.addEventListener('click',()=>{expandInspector();waterPanel.open=true;waterPanel.scrollIntoView({block:'nearest'});});doc.querySelector('header').append(waterToggle);

 const bridgePanel=doc.createElement('details');bridgePanel.id='nw-bridge-tools';const bridgeSummary=doc.createElement('summary');bridgeSummary.textContent='Advanced bridge construction';bridgePanel.append(bridgeSummary);doc.querySelector('aside').append(bridgePanel);
 const bridgeField=(id,title,tag='input')=>{const label=doc.createElement('label'),field=doc.createElement(tag);label.textContent=title;field.id=id;label.append(field);bridgePanel.append(label);return field;};
 const bridgeName=bridgeField('nw-bridge-name','Bridge name');bridgeName.value='New bridge';bridgeName.maxLength=256;
 const bridgeFrom=bridgeField('nw-bridge-from','Start station (m)'),bridgeTo=bridgeField('nw-bridge-to','End station (m)'),bridgeWidth=bridgeField('nw-bridge-width','Deck width (m)'),bridgeRoadWidth=bridgeField('nw-bridge-carrier-width','New road / pedestrian width (m)'),bridgeShift=bridgeField('nw-bridge-shift','Move along carrier (m)');
 for(const [field,value] of [[bridgeFrom,20],[bridgeTo,80],[bridgeWidth,8],[bridgeRoadWidth,4],[bridgeShift,5]]){field.type='number';field.step='any';field.value=String(value);}
 const bridgeCarrier=bridgeField('nw-bridge-carrier','Carrier','select');
 const bridgeButton=(id,title,fn)=>{const b=doc.createElement('button');b.id=id;b.type='button';b.textContent=title;b.addEventListener('click',()=>{try{fn();}catch(e){reportError(e);}});bridgePanel.append(b);};
 function bridgeCarriers(){const value=bridgeCarrier.value;bridgeCarrier.replaceChildren();for(const e of host.view()?.document.project.world.entities??[])if(['road','accessPath'].includes(e.kind)){const o=doc.createElement('option');o.value=e.id;o.textContent=(e.kind==='road'?'Road':'Pedestrian path')+' '+e.id;bridgeCarrier.append(o);}if([...bridgeCarrier.options].some(o=>o.value===value))bridgeCarrier.value=value;}
 function bridgeSpanFields(){return {fromDistance:Number(bridgeFrom.value),toDistance:Number(bridgeTo.value),deckWidth:Number(bridgeWidth.value),name:bridgeName.value};}
 function bridgeDeclaration(adjust=false){const s=bridgeSpanFields();return {operation:adjust?'bridge-reshape':'bridge-create',...(adjust?{targetId:bridgeSelected().id}:{}),intervals:[{carrierId:bridgeCarrier.value,fromDistance:s.fromDistance,toDistance:s.toDistance}],name:s.name,deckWidth:s.deckWidth};}
 function bridgeSelected(){const e=host.view()?.document.project.world.entities.find(e=>e.id===selectedId);if(e?.kind!=='bridgeSpan')throw new NwDiagnosticError('INVALID_INPUT','Select a bridge using the Bridge filter or entity selector',{},'editor');return e;}
 function bridgeLoad(){bridgeCarriers();const e=host.view()?.document.project.world.entities.find(e=>e.id===selectedId);if(e?.kind==='bridgeSpan'){if(e.geometry.intervals.length!==1)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','This control edits one carrier span; use the documented interval-chain command for a multi-carrier bridge',{},'editor');const i=e.geometry.intervals[0];bridgeCarrier.value=i.carrierId;bridgeFrom.value=String(i.fromDistance);bridgeTo.value=String(i.toDistance);bridgeWidth.value=String(e.payload.deckWidth);bridgeName.value=e.payload.name;}else if(['road','accessPath'].includes(e?.kind)){bridgeCarrier.value=e.id;bridgeWidth.value=String(Math.max(e.payload.width,Number(bridgeWidth.value)));}status('Bridge dimensions loaded · stations are metres from the carrier start');}
 function bridgeEdit(shift=0){const e=bridgeSelected();if(e.geometry.intervals.length!==1)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Use the interval-chain command for this multi-carrier bridge',{},'editor');const s=bridgeSpanFields();previewEditorRequest({operation:'bridge-reshape',targetId:e.id,intervals:[{carrierId:bridgeCarrier.value,fromDistance:s.fromDistance+shift,toDistance:s.toDistance+shift}],name:s.name,deckWidth:s.deckWidth});}
 bridgeButton('nw-bridge-load','Load selected carrier / bridge',bridgeLoad);
 bridgeButton('nw-bridge-create','Review bridge on carrier',()=>previewEditorRequest(bridgeDeclaration()));
 bridgeButton('nw-bridge-reshape','Review bridge dimensions',()=>bridgeEdit());
 bridgeButton('nw-bridge-move','Review move along carrier',()=>bridgeEdit(Number(bridgeShift.value)));
 bridgeButton('nw-bridge-retire','Review bridge deletion',()=>previewEditorRequest({operation:'bridge-retire',targetId:bridgeSelected().id}));
 function startBridgeDrawing(kind){if(review||gesture||roadDraft||landDraft){blocked();return;}clearReview();roadDraft={base:host.view(),width:Number(bridgeRoadWidth.value),nodes:[],points:[],hover:null,crossing:kind};canvas.focus({preventScroll:true});status('Explicit '+(kind==='road'?'road':'pedestrian')+' + bridge · click road or path endpoints · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews · Esc cancels');paint();}
 bridgeButton('nw-bridge-draw-road','Draw road + declared bridge',()=>startBridgeDrawing('road'));
 bridgeButton('nw-bridge-draw-path','Draw pedestrian path + declared bridge',()=>startBridgeDrawing('accessPath'));
 const roadBridge=bridgeField('nw-road-with-bridge','Include declared bridge with ordinary Draw road');roadBridge.type='checkbox';
 const waterBridge=bridgeField('nw-water-with-bridge','Include declared bridge with next water drawing');waterBridge.type='checkbox';const waterBridgeMode=bridgeField('nw-water-bridge-mode','Bridge action for next water drawing','select');for(const [value,title] of [['create','Create declared bridge'],['adjust','Adjust selected bridge']]){const o=doc.createElement('option');o.value=value;o.textContent=title;waterBridgeMode.append(o);}
 function bridgeArm(which){if(review||gesture||roadDraft||landDraft){blocked();return;}bridgeLoad();const e=bridgeSelected();clearReview();bridgePick={base:host.view(),entity:e,which,dragging:false,preview:e};canvas.focus({preventScroll:true});status('Drag '+(which==='move'?'the bridge deck':'the '+which+' abutment')+' along its carrier · Esc cancels');paint();}
 bridgeButton('nw-bridge-drag-start','Drag start abutment',()=>bridgeArm('start'));bridgeButton('nw-bridge-drag-end','Drag end abutment',()=>bridgeArm('end'));bridgeButton('nw-bridge-drag-move','Drag span along carrier',()=>bridgeArm('move'));
 const bridgeHelp=doc.createElement('p');bridgeHelp.textContent='Choose where the bridge starts and ends, and make the deck wide enough for the road. Ends must be fully dry or reach an actual road/path endpoint. Blue drafts are preview only. E applies a reviewed crossing; Esc cancels. Roads may end or share connected bridge junctions over water. Ordinary drawing generates bridges automatically. These are optional explicit tools. Every wet branch needs its own bridge coverage. Supported carrier splits, merges and welds preserve their bridges.';bridgePanel.append(bridgeHelp);
 const bridgeToggle=doc.createElement('button');bridgeToggle.id='nw-bridge-toggle';bridgeToggle.type='button';bridgeToggle.textContent='Advanced bridges';bridgeToggle.addEventListener('click',()=>{expandInspector();bridgeCarriers();bridgePanel.open=true;bridgePanel.scrollIntoView({block:'nearest'});});doc.querySelector('header').append(bridgeToggle);
 function bridgeStationAt(screen,pick){const {width,height}=dimensions(),p=nwScreenToWorld(screen,camera,width,height),i=pick.entity.geometry.intervals[pick.intervalIndex??0],plan=pick.base.plan,line=[...plan.roads,...plan.paths].find(e=>e.id===i.carrierId);let station=0,best=null;for(let k=1;k<line.points.length;k++){const a=line.points[k-1],b=line.points[k],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(len*len))),d=Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);if(!best||d<best.distance)best={distance:d,station:station+t*len};station+=len;}return best;}
 function bridgeWidgetLayout(){
  if(!guidesVisible()||review||gesture||selectedIds.length!==1||hiddenLayers.has('bridgeSpan'))return null;
  const v=host.view();if(!v)return null;
  if(bridgeWidgetCache?.view!==v||bridgeWidgetCache.id!==selectedId){const e=v.document.project.world.entities.find(e=>e.id===selectedId);bridgeWidgetCache={view:v,id:selectedId,decks:e?.kind==='bridgeSpan'?nwBridgeDecks(e,new Map(v.document.project.world.entities.map(e=>[e.id,e]))):null};}
  const {width,height}=dimensions();return nwBridgeHandleLayout(bridgeWidgetCache.decks,camera,width,height);
 }

 function drawBridgeWidgets(layout){if(!layout)return;ctx.save();ctx.lineWidth=1.8;ctx.strokeStyle='#075b50';ctx.fillStyle='#fffef7';for(const h of layout.handles){if(h.center){ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(h.center.x,h.center.y);ctx.lineTo(h.x,h.y);ctx.stroke();ctx.setLineDash([]);}ctx.beginPath();if(h.kind==='width')ctx.roundRect(h.x-5,h.y-5,10,10,2.5);else ctx.arc(h.x,h.y,5,0,Math.PI*2);ctx.fill();ctx.stroke();}ctx.restore();}
 function paintBridgePick(width,height){
  if(!bridgePick){drawBridgeWidgets(bridgeWidgetLayout());return;}if(bridgePick.base!==host.view())return;
  const es=bridgePick.entities??(bridgePick.entities=new Map(bridgePick.base.document.project.world.entities.map(e=>[e.id,e])));ctx.save();try{const decks=nwBridgeDecks(bridgePick.preview,es);ctx.strokeStyle='#087b83';ctx.fillStyle='#86d4eb';ctx.globalAlpha=.8;for(const deck of decks){const a=nwWorldToScreen(deck.points[0],camera,width,height);ctx.beginPath();ctx.moveTo(a.x,a.y);for(const p of deck.points.slice(1)){const q=nwWorldToScreen(p,camera,width,height);ctx.lineTo(q.x,q.y);}ctx.lineWidth=Math.max(2,deck.width*camera.zoom);ctx.stroke();}ctx.globalAlpha=1;drawBridgeWidgets(nwBridgeHandleLayout(decks,camera,width,height));}catch{}finally{ctx.restore();}
  el('nw-preview-label').textContent='Adjust bridge '+(bridgePick.which==='width'?'width':'length')+' · preview only';
 }
 function cancelBridgePick(){const p=bridgePick;if(!p)return;bridgePick=null;if(p.pointerId!==undefined&&canvas.hasPointerCapture(p.pointerId))canvas.releasePointerCapture(p.pointerId);el('nw-preview-label').textContent='Current map';syncCompactBridge(host.view()?.document.project.world.entities.find(e=>e.id===selectedId));paint();status('Bridge adjustment canceled');}
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(!bridgePick&&!moveKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const h=nwPickBridgeHandle(bridgeWidgetLayout(),local(e));if(h){const entity=bridgeSelected();clearDiagnostic();bridgePick={base:host.view(),entity,which:h.kind,intervalIndex:h.intervalIndex??0,widget:h,preview:entity,dragging:false};}}
  if(!bridgePick)return;e.preventDefault();e.stopImmediatePropagation();const p=bridgePick,hit=bridgeStationAt(local(e),p),i=p.entity.geometry.intervals[p.intervalIndex??0],end=p.which==='start'?i.fromDistance:i.toDistance;
  if(!p.widget&&(p.which==='move'?hit.station<Math.min(i.fromDistance,i.toDistance)||hit.station>Math.max(i.fromDistance,i.toDistance)||hit.distance>p.entity.payload.deckWidth/2+10/camera.zoom:Math.abs(hit.station-end)>12/camera.zoom||hit.distance>12/camera.zoom)){warn('Grab the highlighted '+(p.which==='move'?'deck':'abutment'));return;}
  p.dragging=true;p.baseCameraZoom=camera.zoom;p.pointerId=e.pointerId;p.startScreen=local(e);p.startStation=hit.station;canvas.setPointerCapture(e.pointerId);
 },true);
 function sampleBridgePick(e){
  if(!bridgePick){return;}e.stopImmediatePropagation();const p=bridgePick;if(!p.dragging||p.pointerId!==e.pointerId)return;if(p.base!==host.view()){cancelBridgePick();return;}
  if(p.which==='width'){const width=nwBridgeWidthSample(p.entity.payload.deckWidth,p.widget,p.startScreen,local(e),p.baseCameraZoom??camera.zoom);p.preview={...p.entity,payload:{...p.entity.payload,deckWidth:width}};compactWidth.value=String(width);}
  else{const index=p.intervalIndex??0,i=p.entity.geometry.intervals[index],station=bridgeStationAt(local(e),p).station,delta=station-p.startStation,next={...i,...(p.which==='start'?{fromDistance:p.widget?i.fromDistance+delta:station}:p.which==='end'?{toDistance:p.widget?i.toDistance+delta:station}:{fromDistance:i.fromDistance+delta,toDistance:i.toDistance+delta})};p.preview={...p.entity,geometry:{...p.entity.geometry,intervals:p.entity.geometry.intervals.map((a,k)=>k===index?next:a)}};bridgeFrom.value=String(next.fromDistance);bridgeTo.value=String(next.toDistance);compactLength.value=String(p.preview.geometry.intervals.reduce((n,a)=>n+Math.abs(a.toDistance-a.fromDistance),0));}
  queuePaint();
 }
 canvas.addEventListener('pointermove',sampleBridgePick,true);
 canvas.addEventListener('wheel',e=>{if(bridgePick?.dragging){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
 canvas.addEventListener('pointerup',e=>{
  if(bridgePick?.dragging&&bridgePick.pointerId===e.pointerId)sampleBridgePick(e);
  const p=bridgePick;if(!p?.dragging||p.pointerId!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();p.dragging=false;bridgePick=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(p.base!==host.view()||selectedIds.length!==1||selectedId!==p.entity.id){paint();return;}
  if(JSON.stringify(p.preview)===JSON.stringify(p.entity)){paint();return;}
  try{if(p.widget?.internal){const index=p.intervalIndex,key=p.which==='start'?'fromDistance':'toDistance';previewEditorRequest({operation:'bridge-end-adjust',targetId:p.entity.id,intervalIndex:index,end:p.which,distance:p.preview.geometry.intervals[index][key]});}else previewEditorRequest({operation:'bridge-reshape',targetId:p.entity.id,intervals:p.preview.geometry.intervals,name:p.entity.payload.name,deckWidth:p.preview.payload.deckWidth});}catch(error){reportError(error);paint();}
 },true);
 canvas.addEventListener('pointercancel',cancelBridgePick,true);canvas.addEventListener('lostpointercapture',()=>{if(bridgePick?.dragging)cancelBridgePick();},true);win.addEventListener('blur',()=>{if(bridgePick)cancelBridgePick();});
 doc.addEventListener('keydown',e=>{if(prompt.open||pngDialog.open)return;if(!bridgePick?.dragging&&!(bridgePick&&e.key==='Escape'))return;e.preventDefault();e.stopImmediatePropagation();if(e.key==='Escape')cancelBridgePick();},true);

 const compactBridge=doc.createElement('details');compactBridge.id='nw-bridge-inspector';compactBridge.hidden=true;compactBridge.open=true;const compactSummary=doc.createElement('summary');compactSummary.textContent='Bridge';compactBridge.append(compactSummary);doc.querySelector('aside').prepend(compactBridge);
 const compactField=(id,title,tag='input')=>{const l=doc.createElement('label'),f=doc.createElement(tag);l.textContent=title;f.id=id;l.append(f);compactBridge.append(l);return f;};
 const compactStyle=compactField('nw-bridge-appearance','Appearance','select');for(const style of ['wood','stone','iron']){const o=doc.createElement('option');o.value=style;o.textContent=style[0].toUpperCase()+style.slice(1);compactStyle.append(o);}
 const compactWidth=compactField('nw-bridge-simple-width','Width (m)'),compactLength=compactField('nw-bridge-length','Length (m)');for(const f of [compactWidth,compactLength]){f.type='number';f.min='.01';f.step='any';}
 const compactHelp=doc.createElement('p');compactHelp.id='nw-bridge-bounds';compactBridge.append(compactHelp);const compactReview=doc.createElement('button');compactReview.id='nw-bridge-customize';compactReview.type='button';compactReview.textContent='Review changes';compactReview.addEventListener('click',()=>{try{const e=bridgeSelected(),q={operation:'bridge-customize',targetId:e.id},width=Number(compactWidth.value),length=Number(compactLength.value);if(compactStyle.value!==(e.payload.appearance??'wood'))q.appearance=compactStyle.value;if(width!==e.payload.deckWidth)q.deckWidth=width;if(!compactLength.disabled&&length!==Math.abs(e.geometry.intervals[0].toDistance-e.geometry.intervals[0].fromDistance))q.length=length;previewEditorRequest(q);}catch(error){reportError(error);}});compactBridge.append(compactReview);
 function syncCompactBridge(info){const panel=el('nw-bridge-inspector');if(!panel)return;const yes=info?.kind==='bridgeSpan';panel.hidden=!yes;if(!yes)return;const e=info,view=host.view(),i=e.geometry.intervals[0],carrier=view.document.project.world.entities.find(e=>e.id===i.carrierId),line=[...view.plan.roads,...view.plan.paths].find(e=>e.id===i.carrierId),length=line?.points.slice(1).reduce((n,p,k)=>n+Math.hypot(p.x-line.points[k].x,p.y-line.points[k].y),0)??0;el('nw-bridge-appearance').value=e.payload.appearance??'wood';el('nw-bridge-simple-width').value=String(e.payload.deckWidth);const es=new Map(view.document.project.world.entities.map(e=>[e.id,e]));el('nw-bridge-simple-width').min=String(Math.max(.01,...e.geometry.intervals.map(a=>es.get(a.carrierId)?.payload.width??.01)));el('nw-bridge-simple-width').max=String(NW_LIMITS.coordinate);el('nw-bridge-length').value=String(e.geometry.intervals.reduce((n,a)=>n+Math.abs(a.toDistance-a.fromDistance),0));el('nw-bridge-length').max=String(i.toDistance>i.fromDistance?length-i.fromDistance:i.fromDistance);el('nw-bridge-length').disabled=e.geometry.intervals.length!==1;el('nw-bridge-bounds').textContent='Drag round end handles for length or square side handles for width. Release to Review; '+nwPreferenceLabel(editorPreferences.keys.apply)+' applies, Esc cancels. Paired middle handles separate sections when shortened. Width must cover every carrier; banks must stay dry.';panel.open=true;}
 function startAutomaticDrawing(path=false){if(review||gesture||roadDraft||landDraft){blocked();return;}clearReview();roadDraft={base:host.view(),width:path?2:Number(el('nw-road-width').value),nodes:[],points:[],hover:null,automaticPath:path};canvas.focus({preventScroll:true});status('Draw '+(path?'path':'road')+' · bridges appear automatically across water · wet endpoints and connected junctions are supported · '+nwPreferenceLabel(editorPreferences.keys.apply)+' reviews');paint();}
 for(const [id,title,path] of [['nw-draw-road','Draw road',false],['nw-draw-path','Draw path',true]]){const b=doc.createElement('button');b.id=id;b.type='button';b.textContent=title;b.addEventListener('click',()=>startAutomaticDrawing(path));doc.querySelector('header').append(b);}
 el('nw-land-draw-start').addEventListener('click',()=>startLandDraft());
 el('nw-land-draw-hole').addEventListener('click',()=>nextLandRing('hole'));
 el('nw-land-draw-part').addEventListener('click',()=>nextLandRing('outer'));
 el('nw-land-draw-review').addEventListener('click',finishLandDraft);
 el('nw-land-draw-back').addEventListener('click',()=>{if(landDraft&&!gesture)backLandPoint();});
 function displayRoadReview(fromApi=false,card=null){
  el('nw-effects').textContent=describeEffects(review.effects);
  el('nw-preview-label').textContent='Review changes before applying';status('Review exact affected records',false,'warning','Changes pending');
  const bank=previewVertexControl.bank;
  if(fromApi&&bank&&bank.view===host.view()&&vertexGuide?.id===bank.id&&
     review.intent.operation==='automatic-crossing'&&review.intent.edit?.operation==='container-reshape'&&
     review.intent.edit.targetId===bank.id&&host.isReviewCurrent(review)){
   nwLedgerMeasure.watch?.count('bankFold');return;
  }
  if(review.intent.operation==='building-label'&&selectionCard.pendingLabel===review.intent.targetId)return;
  if(card&&card.view===host.view()&&card.target===selectedId&&card.target===review.intent.targetId&&
     card.op===review.intent.operation&&card.canCommit(review)&&host.isReviewCurrent(review)){
   if(card.op==='terrain-height')nwLedgerMeasure.watch?.count('heightFold');
   return;
  }
  paint();
 }
 function previewJunction(create){
  clearReview();
  try{
   const x=el('nw-junction-x').value,y=el('nw-junction-y').value;
   if(create&&(!x.trim()||!y.trim()))throw new NwDiagnosticError('INVALID_INPUT','Enter junction coordinates',{},'editor');
   previewEditorRequest(create?{operation:'junction-create',x:Number(x),y:Number(y)}:{operation:'junction-retire',targetId:selectedId});
  }catch(e){reportError(e);}
 }
 el('nw-junction-create').addEventListener('click',()=>previewJunction(true));
 el('nw-junction-retire').addEventListener('click',()=>editorCommands.run('retire'));
 el('nw-road-merge').addEventListener('click',()=>{try{previewEditorRequest({operation:'road-merge',targetId:selectedId});}catch(e){reportError(e);}});
 // A3: explicit map-based endpoint selection. No translation/snap fallback
 // and no mutation outside the existing reviewed public API operation.
 el('nw-junction-weld').addEventListener('click',()=>{
  if(weldPick){clearReview();paint();status('Junction weld canceled');return;}
  if(!adminIdle()||!selectedId||!host.view()?.plan.junctions.some(j=>j.id===selectedId))return;
  clearReview();moveKey=false;weldPick={base:host.view(),sourceId:selectedId};
  canvas.focus({preventScroll:true});status('Choose the destination junction on the map; source will retire only after Apply');paint();
 });
 function pickWeldDestination(point){
  const pending=weldPick,view=host.view();
  if(!pending||pending.base!==view||pending.sourceId!==selectedId){clearReview();return;}
  try{
   const {width,height}=dimensions(),world=nwScreenToWorld(point,camera,width,height),allowed=adminAllowed(view,'junction');
   const hits=nwPickNativeCandidates(layerPlan(view.plan),world,camera,'junction').filter(h=>allowed.has(h.id));
   if(hits.length!==1||hits[0].id===pending.sourceId){warn('Choose one distinct visible destination junction; zoom in if ambiguous');return;}
   previewEditorRequest({operation:'junction-weld',sourceId:pending.sourceId,targetId:hits[0].id});
  }catch(e){reportError(e);}
 }
 for(const id of ['nw-junction-x','nw-junction-y'])el(id).addEventListener('input',()=>{clearReview();paint();});
 function previewRoad(create){
  clearReview();
  try{
   const width=el('nw-road-width').value;
   if(create&&!width.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter road width',{},'editor');
   previewEditorRequest(create?{operation:'road-create',startId:el('nw-road-start').value,endId:el('nw-road-end').value,width:Number(width)}:{operation:'road-retire',targetId:selectedId});
  }catch(e){reportError(e);}
 }
 el('nw-road-split').addEventListener('click',()=>{
  clearReview();
  try{
   const distance=el('nw-road-split-distance').value;
   if(!distance.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter split distance from start',{},'editor');
   previewEditorRequest({operation:'road-split',targetId:selectedId,distance:Number(distance)});
  }catch(e){reportError(e);}
 });
 const roadWidth={
  scope(){
   const n=roadSections().length;
   if(vertexMode()!=='off')return 'Click + to add a vertex. Drag a vertex to move it.';
   return n>1?'Width applies to all '+n+' sections.':'In vertex mode, click + on the road to add a vertex.';
  },
  active:()=>!!roadSizing,
  pending:()=>review?.intent.operation==='road-width'&&review.intent.targetId===selectedId?review.intent.width:null,
  preview(width){
   if(review||gesture||inspectorInfo?.kind!=='road')return;
   const valid=Number.isFinite(width)&&width>=.5&&width<=Math.max(24,Math.ceil(inspectorInfo.payload.width));
   roadSizing={id:selectedId,base:host.view(),width,valid,ids:new Set(moveSelection())};queuePaint();
  },
  cancel(){if(roadSizing){roadSizing=null;queuePaint();}},
  finish(){
   const draft=roadSizing;
   if(!draft)return;
   roadSizing=null;queuePaint();
   if(draft.base!==host.view()||draft.id!==selectedId||review||gesture||inspectorInfo?.kind!=='road')return;
   if(!draft.valid)return 'Width restored. Enter a value within the range.';
   if(!draft.base.plan.roads.some(r=>draft.ids.has(r.id)&&r.width!==draft.width))return;
   try{
    // Only a width change and its automated driveway followers can
    // commit here. Additional effects keep the visible review.
    const safe=r=>!r.rerouted&&r.intent.operation==='road-width'&&r.intent.targetId===draft.id&&
      !r.connectivity?.authorizedLossIds?.length&&!r.policyTransfers?.length&&!r.allowClearance&&
      r.effects.some(e=>draft.ids.has(e.id)&&e.kind==='road')&&
      r.effects.every(e=>e.action==='reshape'&&(e.kind==='road'&&draft.ids.has(e.id)||e.kind==='accessPath'&&e.actor==='automated'));
    previewEditorRequest({operation:'road-width',targetId:draft.id,width:draft.width,...(draft.ids.size>1?{wholeRoad:true}:{})},undefined,safe);
    if(review){
     if(!safe(review)||!host.isReviewCurrent(review))return;
     commitReview(review.effects.map(e=>e.id));
    }
   }catch(error){reportError(error);}
   if(inspectorInfo?.payload.width!==draft.width)return /frontage|access/i.test(el('nw-status').textContent)?
    'Width restored to keep driveway access.':'Width restored. Check the map status.';
  }
 };
 el('nw-road-edit-width').addEventListener('input',()=>{clearReview();paint();});
 el('nw-road-width-preview').addEventListener('click',()=>{
  clearReview();
  try{
   const width=el('nw-road-edit-width').value;
   if(!width.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter selected road width in metres',{},'editor');
   previewEditorRequest({operation:'road-width',targetId:selectedId,width:Number(width),...(moveSelection().length>1?{wholeRoad:true}:{})});
  }catch(e){reportError(e);}
 });
 el('nw-road-split-distance').addEventListener('input',()=>{clearReview();paint();});
 el('nw-road-interior').addEventListener('input',()=>{clearReview();paint();});
 el('nw-road-reshape').addEventListener('click',()=>{
  try{
   const text=el('nw-road-interior').value;
   if(text.length>8192)throw new NwDiagnosticError('INVALID_INPUT','Interior point text exceeds limit',{},'editor');
   const interior=text.trim()?text.trim().split(/\r?\n/).map(line=>{
    const fields=line.split(',').map(v=>v.trim());
    if(fields.length!==2||fields.some(v=>!v||!Number.isFinite(Number(v))))throw new NwDiagnosticError('INVALID_INPUT','Enter one x, y coordinate pair per line',{},'editor');
    return {x:Number(fields[0])||0,y:Number(fields[1])||0};
   }):[];
   previewEditorRequest({operation:'road-reshape',targetId:selectedId,interior});
  }catch(e){reportError(e);}
 });
 el('nw-road-create').addEventListener('click',()=>previewRoad(true));
 el('nw-road-crossroads').addEventListener('click',()=>{
  try{
   const width=el('nw-road-width').value;if(!width.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter road width',{},'editor');
   previewEditorRequest({operation:'road-create-crossroads',targetId:selectedId,startId:el('nw-road-start').value,endId:el('nw-road-end').value,width:Number(width)});
  }catch(e){reportError(e);}
 });
 el('nw-road-retire').addEventListener('click',()=>editorCommands.run('retire'));
 for(const id of ['nw-road-start','nw-road-end','nw-road-width'])el(id).addEventListener('input',()=>{clearReview();paint();});
 for(const id of ['nw-land-operation','nw-land-polygons','nw-land-minx','nw-land-miny','nw-land-maxx','nw-land-maxy','nw-land-axis','nw-land-cut'])el(id).addEventListener('input',()=>{clearReview();paint();});
 for(const id of ['nw-dx','nw-dy'])el(id).addEventListener('input',()=>{clearReview();paint();});
 function cancelReviewedFromUI(){
  try{
   if(gesture)cancelGesture();
   if(review){
    if(review.intent.operation==='city-palette'){clearReview();paint();status('City style canceled');return;}
    const token=integration.reviewIdFor(review);
    if(!token)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: stale or unknown review ID',{},'editor');
    integration.api.edit.cancel(token);
   }else{
    const dismissed=!workbench.fullControls&&diagnosticError&&!roadDraft&&!landDraft&&!stampDraft&&!insertionDraft;
    clearReview();paint();success(dismissed?'Error dismissed · map unchanged':'Move canceled',dismissed?'Map unchanged':'Edit canceled');
   }
  }catch(error){reportError(error);}
 }
 el('nw-cancel').addEventListener('click',cancelReviewedFromUI);
 for(const id of ['nw-insert-width','nw-insert-depth','nw-insert-height','nw-insert-angle','nw-insert-frontage'])el(id).addEventListener('input',()=>{if(insertionDraft&&!gesture){clearDiagnostic();paint();}});
 el('nw-insert-review').addEventListener('click',()=>{if(insertionDraft&&!gesture){canvas.focus({preventScroll:true});finishInsertion();}});
 el('nw-insert-cancel').addEventListener('click',()=>{if(insertionDraft){clearReview();paint();status('Insertion canceled');}});
 function commitReview(approvedIds,propagate=false,cardRename=false){
  if(!review||gesture){if(propagate)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: finish current pointer gesture or request a review first',{},'editor');return;}
  const id=selectedId,attempt=review.intent,base=host.view();
  try{
   const service=['access-disconnect','access-reconnect','access-regenerate'].includes(review.intent.operation),replication=review.intent.operation==='replicate',formation=review.intent.operation==='formation',vertex=NW_VERTEX_OPERATIONS.includes(review.intent.operation),frontage=review.intent.operation==='frontage',scale=review.intent.operation==='scale',rotation=review.intent.operation==='rotate',clearance=['retire','group-retire','adaptive-move'].includes(review.intent.operation),access=review.intent.operation==='access-move',policy=review.intent.operation==='policy',coordinated=review.intent.operation==='coordinated-move',group=review.intent.operation==='group-translate',road=['road-create','road-retire','junction-create','junction-retire','road-split','road-create-crossroads','road-merge','road-reshape','road-width','junction-weld','road-draw'].includes(review.intent.operation),land=!!review.intent.operation&&!clearance&&!access&&!policy&&!coordinated&&!road&&!group&&!rotation&&!scale&&!frontage&&!vertex&&!formation&&!replication&&!service,roadCreated=review.effects.find(e=>['road','junction'].includes(e.kind)&&e.action==='create')?.id,created=review.effects.find(e=>['bridgeSpan','parcel','building','region','settlement','waterBody'].includes(e.kind)&&e.action==='create')?.id;
   const movingRun=(group||rotation)&&sameRoadSelection(review.intent.targetIds);
   const reviewIntentOperation=review.intent.operation,groupRetire=reviewIntentOperation==='group-retire';
   const weldedTarget=review.intent.operation==='junction-weld'?review.intent.targetId:null;
   const replicationCopies=replication?review.effects.filter(e=>e.action==='create'&&['parcel','building','region','settlement'].includes(e.kind)).map(e=>e.id):[];
   const automaticCreated=review.intent.operation==='automatic-crossing'?review.effects.find(e=>e.action==='create'&&['waterBody','road','accessPath'].includes(e.kind))?.id:null;
   // New IDs are absent from the accepted world. Check their effect
   // kinds directly, including creations reached through other tools.
   const createdLayers=new Set(review.effects.filter(e=>e.action==='create').map(e=>e.kind));
   if(review.intent.operation==='scatter-edit')createdLayers.add('decor');
   for(const kind of createdLayers){
    const reason=kind==='building'||kind==='decor'?creationBlock(kind):
     layers.locked.has(kind)?'Unlock the affected layer before creating items.':'';
    if(reason)throw new NwDiagnosticError('INVALID_INPUT',reason,{},'editor');
   }
   if(layers.locked.size){
    const affected=new Set(review.effects.filter(e=>e.action!=='create').map(e=>e.id));
    const locked=host.view().document.project.world.entities.find(e=>affected.has(e.id)&&layers.locked.has(e.kind));
    if(locked)throw new NwDiagnosticError('INVALID_INPUT','Unlock the affected layer before applying this edit',{},'editor');
   }
   const terrainMove=review===vertexMoveReview&&review.intent.operation==='terrain-reshape'&&vertexMode()!=='off'
    ?{mode:vertexMode(),keys:[...vertexKeys]}:null;
   const repeat=repeatedPlacements.get(review);
   const labelBase=reviewIntentOperation==='building-label'&&review.effects.length===1&&
    review.effects[0].kind==='building'&&review.effects[0].id===review.intent.targetId?host.view():null;
   const movement=reviewedTranslation();
   if(movement)nwLedgerMeasure.watch?.count('moveApply');
   const applied=review,result=measuredEdit('transaction',()=>host.applyMove(applied,approvedIds));
   let restored=null;
   if(movingRun){
    const existing=new Set(result.document.project.world.entities.map(e=>e.id));
    const anchor=existing.has(id)?id:applied.intent.targetIds.find(r=>existing.has(r));
    if(anchor)restored=[anchor];
   }
   // Offer a clean capture only after the host has committed. The
   // renderer separately compares plan, effects, pose and display inputs.
   if(movement||reviewIntentOperation==='terrain-height'&&applied.effects.length===1||
      reviewIntentOperation==='automatic-crossing'&&applied.intent.edit?.operation==='container-reshape'&&
      applied.effects.length===1&&applied.effects[0].kind==='waterBody')
    commitReview.motion={applied,result};
   try{return finishAccepted(result,'apply',()=>{
   scatterEditor?.accepted(applied,result);
   clearReview();
   if(reviewIntentOperation==='artwork-matching-edit'){show(result,true);status('Automatic matching applied');}
   else if(reviewIntentOperation==='artwork-catalogue-edit'){show(result,true);status('Artwork catalogue applied');}
   else if(reviewIntentOperation==='theme-import'||reviewIntentOperation==='theme-update-bundle'){show(result,true);status(reviewIntentOperation==='theme-import'?'Combined theme applied':'Tracked theme parts updated');}
   else if(reviewIntentOperation?.startsWith('artwork-update-')){show(result,true);status('Tracked artwork change applied');}
   else if(reviewIntentOperation?.startsWith('canvas-preset-')){show(result,true);status('Tracked appearance preset applied');}
   else if(reviewIntentOperation==='canvas-appearance-edit'){show(result,true);success('Saved appearance applied','Appearance updated');}
   else if(reviewIntentOperation==='scatter-edit'){show(result,true);success('Visual detail applied','Visual details updated');}
   else if(service){show(result,true);success('Native access service applied','Access updated');}
   else if(replication){show(result,true,replicationCopies.length?replicationCopies:null);success('Royal replication applied','Selection duplicated');}
   else if(formation){show(result,true);success('Royal formation applied','Arrangement updated');}
   else if(vertex){show(result,true);success('Native vertex edit applied','Shape updated');}
   else if(frontage){show(result,true);success('Functional frontage applied','Frontage updated');}
   else if(scale){show(result,true);success('Scaling applied','Selection resized');}
    else if(rotation){show(result,true,restored);success('Rotation applied',movingRun?'Road rotated':'Selection rotated');}
   else if(clearance){show(result,true);success(groupRetire?'Native group deletion applied':'Native clearance applied',groupRetire?'Selection deleted':'Clearance updated');}
   else if(access){show(result,true);success('Native access repair applied','Access repaired');}
   else if(policy){show(result,true);success('Native policy applied','Protection settings updated');}
   else if(coordinated){show(result,true);success('Native coordinated move applied',applied.effects.length===1?'Object moved':'Objects moved');}
   else if(group){show(result,true,restored);success('Native group move applied',movingRun?'Road moved':'Selection moved');}
   else if(road){show(result,true);if(weldedTarget||roadCreated)inspect(weldedTarget||roadCreated);success(weldedTarget?'Junction weld applied':'Native road edit applied',weldedTarget?'Junctions joined':roadCreated?'Road created':'Road updated');}
   else if(reviewIntentOperation?.startsWith('terrain-')){
    const target=terrainMove?applied.intent.targetId:applied.effects.find(e=>e.action==='create')?.id??(reviewIntentOperation==='terrain-retire'?null:applied.intent.targetId);
    show(result,true,target?[target]:[]);
    nwLedgerMeasure.watch?.count('reviewFold');
    if(terrainMove&&vertexGuide?.id===applied.intent.targetId){
     el('nw-vertex-mode').value=terrainMove.mode;
     const rows=terrainMove.mode==='edges'?vertexGuide.edges:vertexGuide.points;
     vertexKeys=terrainMove.keys.filter(key=>rows.some(row=>row.key===key));
     syncVertexOptions();paint();
    }
    success('Terrain applied','Terrain updated');
   }
   else if(labelBase){
    // Limit artwork reuse to presenting this exact accepted transition.
    const simple=selectionCard.sameLabelScenery(labelBase,result,applied.intent.targetId);
    commitReview.rename=simple?{before:labelBase,after:result,cardRename}:null;
    try{
     if(simple&&cardRename&&selectedIds.length===1&&id===applied.intent.targetId&&
        inspectorInfo?.id===id&&!workbench.fullControls){
      carryLabelCount(labelBase,result);
      hideCursorTip?.();filterCache=null;layerCache=null;
      el('nw-revision').textContent=String(result.revision);
      inspect(id);
     }else show(result,true,id?[id]:[]);
    }
    finally{commitReview.rename=null;}
    status('Native land edit applied',false,'success','Map updated');
   }
   else if(land){show(result,true);inspect(automaticCreated|| (created&&(['asset-instantiate','building-create','building-image-create','create','container-create'].includes(reviewIntentOperation)||!id||!result.document.project.world.entities.some(e=>e.id===id))?created:id));status(reviewIntentOperation==='water-translate'?'Water moved':automaticCreated?'Edit and required crossings applied':'Native land edit applied',false,'success',reviewIntentOperation==='water-translate'?'Water moved':automaticCreated?'Map and crossings updated':created?'Object added':'Map updated');}
   else{el('nw-revision').textContent=String(result.revision);inspect(id);success('Native move applied','Object moved');}
   if(repeat&&result!==repeat.base)resumePlacement(repeat);
   });}finally{commitReview.motion=null;}
  }catch(e){
   if(base===host.view())nwLedgerMeasure.watch?.rejected(e,'apply',attempt);
   nwObserveFailure(()=>{clearReview();paint();},e,{stage:'cleanup'});reportError(e);if(propagate)throw e;}
 }
 function commitRoutineGesture(ids){
  if(el('nw-auto-commit-gesture').checked&&nwEditorRoutineGesture(review,ids)&&host.isReviewCurrent(review))el('nw-apply').click();
 }
 el('nw-apply').addEventListener('click',()=>{
  if(!review||gesture)return;
  try{
   if(review.intent.operation==='city-palette'){
    let result;
    try{result=host.applyPalette(review);}
    catch(error){clearReview();paint();throw error;}
    finishAccepted(result,'apply',()=>{clearReview();show(result,true);status('City style applied');});
    return;
   }
   const token=integration.reviewIdFor(review);
   if(!token)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: stale or unknown review ID',{},'editor');
   integration.api.edit.apply(token,review.effects.map(e=>e.id));
  }catch(error){reportError(error);}
 });
 function requestPublicApply(expected,approvedIds){
  if(gesture||review!==expected||!host.isReviewCurrent(expected))throw new NwDiagnosticError('STALE_REVIEW','Mappo API: stale review or active pointer gesture',{},'editor');
  return commitReview(approvedIds,true);
 }
 function requestPublicCancel(expected){
  if(gesture||review!==expected||!host.isReviewCurrent(expected))throw new NwDiagnosticError('STALE_REVIEW','Mappo API: stale review or active pointer gesture',{},'editor');
  clearReview();syncLeaveGuard();paint();success('Move canceled','Edit canceled');
 }
 function requestPublicHistory(direction){
  requireSettledTerrainDraft();
  if(gesture)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: finish current pointer gesture first',{},'editor');
  return replay(direction,true);
 }
 function replay(direction,propagate=false){
  // Inspect only the two accepted, immutable endpoints after Engine F
  // finishes replay. This is a drawing decision, never a history proof.
  function sameExcept(a,b,field){
   for(const key of Object.keys(a)){
    if(key!==field&&(!Object.hasOwn(b,key)||!Object.is(a[key],b[key])))return false;
   }
   for(const key of Object.keys(b))if(key!==field&&!Object.hasOwn(a,key))return false;
   return true;
  }
  function labelOnly(before,after){
   if(before.session!==after.session||before.revision+1!==after.revision)return false;
   const a=before.document.project,b=after.document.project;
   // All inputs to the deterministic plan, including the relation roster,
   // geometry, entity order and allocation must be identical except a name.
   if(!sameExcept(a,b,'world')||!sameExcept(a.world,b.world,'entities'))return false;
   const left=a.world.entities,right=b.world.entities;
   if(left.length!==right.length||left===right)return false;
   let id=null;
   for(let i=0;i<left.length;i++){
    const old=left[i],next=right[i];
    if(old===next)continue;
    if(id!==null||old.kind!=='building'||!sameExcept(old,next,'payload')||
       old.payload.label===next.payload.label||!sameExcept(old.payload,next.payload,'label'))return false;
    id=old.id;
   }
   return id!==null&&selectionCard.sameLabelScenery(before,after,id);
  }
  try{
   const before=host.view(),result=measuredEdit(direction,()=>host[direction]());
   return finishAccepted(result,direction,()=>{
    clearReview();cancelGesture();
    // The existing clean-surface gate also requires the unfiltered plans,
    // identical artwork and view keys. Rebuild all selection and sign UI.
    try{
     if(labelOnly(before,result)){
      commitReview.rename={before,after:result,cardRename:false};
      carryLabelCount(before,result);
     }
     show(result,true);
    }finally{commitReview.rename=null;}
    success(direction==='undo'?'Native edit undone':'Native edit redone',direction==='undo'?'Undo successful':'Redo successful');
   });
  }
  catch(e){nwObserveFailure(()=>{syncHistory();paint();},e,{stage:'cleanup'});reportError(e);if(propagate)throw e;}
 }
 function replayFromUI(direction){
  const draft=repeatingPlacement()?insertionDraft:null;
  if(review||gesture||(insertionDraft&&!draft)||stampDraft){blocked();return;}
  try{
   integration.api.edit[direction]();
   if(draft)resumePlacement(draft);
  }catch(error){reportError(error);}
 }
 let showControls;
 el('nw-undo').addEventListener('click',()=>replayFromUI('undo'));
 el('nw-redo').addEventListener('click',()=>replayFromUI('redo'));
 win.addEventListener('keydown',e=>{

  if(e.defaultPrevented||e.isComposing||prompt.open||pngDialog.open||doc.querySelector('dialog:modal'))return;
  if(el('nw-api-playground')?.open||paletteDesk?.open||groundPaint?.open||styleExchange?.open||scatterEditor?.open||appearanceEditor?.open||artworkEditor?.open||matchingEditor?.open||artworkImporter?.open||artworkPacks?.open||presetEditor?.open||presetUpdatesEditor?.open||artworkUpdatesEditor?.open||themeEditor?.open)return;
  if(!el('nw-context-menu').hidden){if(e.key==='Escape'){e.preventDefault();adminCloseMenu();canvas.focus({preventScroll:true});}return;}
  if(showControls&&e.key==='?'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!editable(e.target)){
   if(!e.repeat&&!gesture&&!moveKey&&!preview.keyboard?.current()&&el('nw-decor-shortcuts')?.hidden!==false&&
      !doc.querySelector('dialog[open],:popover-open')){
    e.preventDefault();showControls();
   }
   return;
  }
  // Image footprints and stamp placements own the canvas until completed.
  if((imagery?.drawing||collection?.placing)&&!editable(e.target)){
   if(e.key==='Delete')e.preventDefault();
   if(e.key==='Escape'&&e.target!==canvas){e.preventDefault();clearReview();paint();}
   return;
  }
  if(stampDraft){
   if(e.ctrlKey&&e.key.toLowerCase()==='d'){e.preventDefault();return;}
   if(e.key==='Escape'){e.preventDefault();const quick=stampDraft.quick;clearReview();paint();status(quick?'Duplicate canceled':'Paste canceled');}
   else if(!editable(e.target)&&!gesture&&e.key.toLowerCase()===editorPreferences.keys.apply){e.preventDefault();if(!e.repeat)finishStamp();}
   return;
  }
  if(insertionDraft){
   const key=e.key.toLowerCase();
   if(e.key==='Escape'){e.preventDefault();const repeat=repeatingPlacement();clearReview();paint();status(repeat?'Placement finished':'Insertion canceled');}
   else if(insertionDraft.live&&!gesture&&!editable(e.target)&&!e.altKey&&key==='r'&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault();if(e.repeat)return;
    const field=el('nw-insert-angle'),angle=nwPlacementAngle(field.valueAsNumber);
    field.value=String(((angle??0)+(e.shiftKey?15:90)+360)%360);paint();
   }
   else if(repeatingPlacement()&&!editable(e.target)&&(e.ctrlKey||e.metaKey)&&!e.altKey&&key==='z'){
    e.preventDefault();const direction=e.shiftKey?'redo':'undo';
    if(!el('nw-'+direction).disabled)replayFromUI(direction);
   }
   else if(!editable(e.target)&&!gesture&&e.key.toLowerCase()===editorPreferences.keys.apply){e.preventDefault();if(!e.repeat)finishInsertion();}
   return;
  }
  if(landDraft?.brush){
   if(e.key==='Escape'){e.preventDefault();clearReview();paint();status('Brush canceled');}
   return;
  }
 if(landDraft){
   if(e.key==='Escape'){e.preventDefault();clearReview();paint();status('Land drawing canceled');}
   else if(!editable(e.target)&&!gesture&&e.key==='Backspace'){e.preventDefault();backLandPoint();}
   else if(!editable(e.target)&&!gesture&&e.key.toLowerCase()===editorPreferences.keys.apply){e.preventDefault();if(!e.repeat)finishLandDraft();}
   return;
  }
  if(roadDraft){
   if(e.key==='Escape'){e.preventDefault();clearReview();paint();status('Road drawing canceled');}
   else if(!editable(e.target)&&!gesture&&e.key==='Backspace'){
    e.preventDefault();if(roadDraft.nodes.length>1){roadDraft.nodes.pop();roadDraft.points.pop();roadDraft.hover=null;clearDiagnostic();paint();status('Last drawing node removed');}
   }
   else if(!editable(e.target)&&!gesture&&e.key.toLowerCase()===editorPreferences.keys.apply){e.preventDefault();if(!e.repeat)finishRoadDraft();}
   return;
  }
  if(weldPick){
   if(e.key==='Escape'){e.preventDefault();clearReview();paint();status('Junction weld canceled');}
   return;
  }
  if(preview.keyboard?.current()&&e.key!=='Escape'&&!editable(e.target)&&
     !nwPreferenceDirection(editorPreferences.keys,e.key.toLowerCase())&&!e.repeat){
   const applying=e.key.toLowerCase()===editorPreferences.keys.apply&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey;
   preview.keyboard.settle(applying);
   // An early Apply may include a previously unseen impact. Leave those
   // effects visible for explicit confirmation before committing anything.
   if(applying&&(!review||!nwEditorRoutineGesture(review,selectedIds))){e.preventDefault();return}
  }
  if(e.key==='Escape'&&(gesture||review||nudge||diagnosticError)){e.preventDefault();if(gesture)cancelGesture();else cancelReviewedFromUI();return;}
  if(e.key==='Escape'&&surveyMode==='off'&&vertexMode()==='off'&&!el('nw-frontage-pick').checked&&workbench.dismiss()){e.preventDefault();return;}
  if(editable(e.target))return;
  if(surveyMode!=='off'){if(e.key==='Escape'){e.preventDefault();surveyReset(true);if(workbench.active()==='measure')workbench.activate('select');paint();}else if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();el('nw-survey-back').click();}return;}
  if(e.key==='Escape'&&el('nw-frontage-pick').checked){e.preventDefault();el('nw-frontage-pick').checked=false;paint();return;}
  if(e.key==='Escape'&&vertexMode()!=='off'){e.preventDefault();exitVertexMode();return;}
  if(e.key==='Escape'&&selectedIds.length>1){e.preventDefault();inspect(null);return;}
  const key=e.key.toLowerCase();
  if(e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&key==='d'&&selectedIds.length===1&&canDuplicate()){
   e.preventDefault();
   if(!e.repeat&&!startDuplicate(selectedId))warn('Select terrain, a building, parcel, settlement or region to duplicate');
   return;
  }
  // Editor shortcuts own their active contexts. Unclaimed keys still
  // reach navigation, e.g. WASD on an empty selection or M without Review.
  const keys=editorPreferences.keys;
  const command=key===keys.apply&&review||
   nwPreferenceDirection(keys,key)&&(selectedIds.length||vertexMode()!=='off')||
   key===keys.cycle&&hoverPoint||[keys.vertices,keys.move,keys.pivot,keys.axisX,keys.axisY].includes(key);
  if(!command&&navigatorUI&&!doc.querySelector('dialog[open]')&&navigatorUI.keydown(e))return;
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&key==='z'){
   e.preventDefault();if(review){blocked();return;}if(e.shiftKey?!el('nw-redo').disabled:!el('nw-undo').disabled)replayFromUI(e.shiftKey?'redo':'undo');return;
  }
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&(key==='v'||key==='c'&&!e.shiftKey)&&e.target===canvas&&vertexMode()==='off'&&!el('nw-frontage-pick').checked){
   e.preventDefault();if(!e.repeat)editorCommands.run(key==='c'?'copy':e.shiftKey?'paste':'stamp');return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||gesture)return;
  if(key===editorPreferences.keys.pivot){e.preventDefault();if(!e.repeat&&selectedIds.length&&workbench.active()==='select'&&vertexMode()==='off'){clearReview();syncPivot(null);paint();status('Pivot reset to selection center');}return;}
  if(key===editorPreferences.keys.vertices){e.preventDefault();if(!e.repeat)toggleVertexMode();return;}
  if(key===editorPreferences.keys.move){e.preventDefault();if(!e.repeat&&workbench.canModifierTranslate()&&vertexMode()==='off'&&!el('nw-frontage-pick').checked)moveKey=true;return;}
  if(key===editorPreferences.keys.axisX||key===editorPreferences.keys.axisY){e.preventDefault();if(!e.repeat){const axis=key===editorPreferences.keys.axisX?'x':'y',field=el('nw-drag-axis');field.value=field.value===axis?'free':axis;}return;}
  if(key===editorPreferences.keys.cycle&&hoverPoint){e.preventDefault();if(!selectionUnlocked())return;if(!e.repeat)try{selectAt(hoverPoint,true);}catch(err){reportError(err);}return;}
  if(key==='delete'){
   if(vertexMode()!=='off'){e.preventDefault();if(!e.repeat&&vertexMode()==='points'&&vertexKeys.length)previewVertexControl('delete');else if(!e.repeat)status('Select editable control points to delete');return;}
   if(!selectedIds.length)return;
   e.preventDefault();if(e.repeat)return;
   editorCommands.run('retire');
   return;
  }
  if(key===editorPreferences.keys.apply){
   if(review&&!el('nw-apply').disabled){e.preventDefault();if(!e.repeat)el('nw-apply').click();}
   return;
  }
  if(vertexMode()!=='off'){
   const dir=nwPreferenceDirection(editorPreferences.keys,key);
   if(dir){e.preventDefault();if(!e.repeat&&vertexMode()!=='insert'&&vertexKeys.length){const step=Number(el('nw-nudge-step').value);previewVertexControl('move',dir[0]*step,dir[1]*step);}return;}
  }
  if(!selectedId&&!groupMovable||el('nw-preview').disabled)return;
  const direction=nwPreferenceDirection(editorPreferences.keys,key);
  if(!Array.isArray(direction))return;
  e.preventDefault();if(e.repeat)return;
  if(!workbench.canTranslate()){status('Return to Edit for keyboard nudges');return;}
  const step=Number(el('nw-nudge-step').value);
  if(!Number.isFinite(step)||step<.001||step>100){reportError(new NwDiagnosticError('INVALID_INPUT','Keyboard step must be between 0.001 and 100 m',{},'editor'));return;}
  const prior=reviewedTranslation()||(nudge&&nudge.target===selectedIds&&nudge.base===host.view()?nudge:{dx:0,dy:0});
  const dx=Math.round((prior.dx+direction[0]*step)*1000)/1000,dy=Math.round((prior.dy+direction[1]*step)*1000)/1000;
  if(Math.abs(dx)>NW_TRANSLATION_MAX||Math.abs(dy)>NW_TRANSLATION_MAX){reportError(new NwDiagnosticError('INVALID_INPUT','Keyboard displacement outside native translation envelope',{},'editor'));return;}
  el('nw-dx').value=String(dx);el('nw-dy').value=String(dy);
  if(preview.keyboard){preview.keyboard.push(dx,dy);return;}
  if(!dx&&!dy){clearReview();paint();status('Keyboard displacement returned to zero');return;}
  preview();
  if(review)nudge={target:selectedIds,base:host.view(),dx,dy};
 });
 doc.addEventListener('click',e=>{if(review&&['nw-generate','nw-undo','nw-redo'].includes(e.target.closest('button')?.id)){e.preventDefault();e.stopImmediatePropagation();blocked();}},true);
 el('nw-generate').addEventListener('click',generate);
 if(NW_TERRAIN_ADMISSION)nwMountGenerationStudio(doc,{
  classic:el('nw-generate'),view:()=>host.view(),busy:()=>pendingWork(),blocked,
  install(bytes,text,landscape=false,selection,installed){
   if(text===null){
    const archive=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    replacement.begin().offer('Use generated terrain',()=>{
     const receipt=integration.api.world.importArchive({text:archive,replace:true});
     installed?.();
     return receipt;
    },bytes);
    return;
   }
   replacement.begin().offer(landscape?'Use generated terrain':'Use generated town',()=>{
    const receipt=integration.acceptTown(bytes,text,landscape);
    if(landscape&&nwLedgerMeasure.watch){
     try{nwLedgerMeasure.watch.remember(JSON.parse(text),'accepted');}catch{/* Diagnostics must never prevent installation. */}
    }
    installed?.();
    if(selection&&host.view().document.project.world.entities.some(e=>e.id===selection)){
     inspect(selection);
     status('Selected '+inspectorInfo.kind+' from Generation Studio · '+nwPreferenceLabel(editorPreferences.keys.vertices)+' edits vertices');
    }
    return receipt;
   },bytes);
  }
 });
 el('nw-playground').addEventListener('change',syncGenerationMode);
 function fitCity(){
  navigatorUI?.stop();clearHover();cancelGesture();
  const prior=camera;layoutFitPending=true;paint();
  if(navigatorUI){navigatorUI.record(prior,camera);navigatorUI.update();}
 }
 el('nw-fit').addEventListener('click',()=>editorCommands.run('fit'));
 function focusDiagnostic(ids=null){
  if(gesture)return;const overlay=diagnosticOverlay(host.view()),records=ids?overlay?.records.filter(r=>ids.includes(r.row.id)):overlay?.records;if(!records?.length)return;
  const boxes=records.map(nwDiagnosticRecordBounds),bounds={minX:Math.min(...boxes.map(b=>b.minX)),minY:Math.min(...boxes.map(b=>b.minY)),maxX:Math.max(...boxes.map(b=>b.maxX)),maxY:Math.max(...boxes.map(b=>b.maxY))};
  clearHover();const {width,height}=dimensions(),cx=(bounds.minX+bounds.maxX)/2,cy=(bounds.minY+bounds.maxY)/2,rx=Math.max(6,(bounds.maxX-bounds.minX)/2),ry=Math.max(6,(bounds.maxY-bounds.minY)/2);
  camera=nwFitCamera({minX:cx-rx,maxX:cx+rx,minY:cy-ry,maxY:cy+ry},width,height);paint();
 }
 el('nw-diagnostic-focus').addEventListener('click',()=>focusDiagnostic());
 stubFocus.addEventListener('click',()=>{if(gesture||!review||!shownStubFollowers.length)return;const ids=new Set(shownStubFollowers.map(f=>f.roadId)),rows=review.plan.roads.filter(r=>ids.has(r.id)),boxes=rows.map(row=>nwDiagnosticRecordBounds({kind:'line',row}));if(!boxes.length)return;const bounds={minX:Math.min(...boxes.map(b=>b.minX))-6,minY:Math.min(...boxes.map(b=>b.minY))-6,maxX:Math.max(...boxes.map(b=>b.maxX))+6,maxY:Math.max(...boxes.map(b=>b.maxY))+6},{width,height}=dimensions();camera=nwFitCamera(bounds,width,height);clearHover();paint();});
 el('nw-journal-preview').addEventListener('click',()=>{try{el('nw-report-preview').textContent=JSON.stringify(integration.bugReport(),null,2);}catch(error){reportError(error);}});
 el('nw-journal-clear').addEventListener('click',()=>{integration.api.edit.clearDiagnosticJournal();el('nw-report-preview').textContent='Journal cleared';});
 el('nw-report-download').addEventListener('click',()=>{try{const include=el('nw-report-world').checked,archive=include?JSON.parse(integration.api.world.exportArchive()):undefined;const report=integration.bugReport(archive);downloadBytes(JSON.stringify(report,null,2),'mappo-bug-report.json','application/json');}catch(error){reportError(error);}});
 el('nw-recovery-enable').addEventListener('change',async()=>{
  recoveryEnabled=el('nw-recovery-enable').checked;
  if(desktop&&!preference(recoveryChoice,recoveryEnabled?'on':'off'))warn('Recovery preference could not be remembered.');
  cancelRecovery();
  const epoch=recoveryEpoch;
  recoveryStatus('');
  if(!recoveryEnabled)return;
  const state=await syncRecovery();
  if(epoch!==recoveryEpoch||!recoveryEnabled||!state)return;
  if(state.present)recoveryStatus('Existing checkpoints retained until next accepted edit');
  else scheduleRecovery();
 });
 consent.addEventListener('change',()=>{
  // Bind consent to the rows actually shown. Never approve a later read.
  approvedRecovery=consent.checked?inventory:null;
  if(!approvedRecovery)clearRecoveryConsent();
 });
 async function restoreRecovery(previous){
  const approval=approvedRecovery;
  if(!consent.checked||!approval){recoveryStatus('Confirm replacing the current world first');return;}
  if(review||gesture||roadDraft||landDraft||insertionDraft||stampDraft){blocked();return;}
  const request=replacement.begin(),chosen=approval.rows[previous?1:0];
  const refuse=error=>{clearRecoveryConsent();syncRecovery();recoveryStatus('Recovery refused. Current map retained. Check the latest checkpoints and choose again.');reportError(error)};
  async function confirmSnapshot(ticket){
   const state=await recovery.checkpoints();
   if(!ticket.current()||!consent.checked||approval!==approvedRecovery||!chosen||
      state.damaged!==approval.damaged||state.rows.length!==approval.rows.length||
      state.rows.some((row,i)=>row.generation!==approval.rows[i].generation||row.text!==approval.rows[i].text))
    throw Error('Checkpoint or map changed. Choose it again.');
  }
  try{
   recoveryStatus('Checking the selected checkpoint…');
   await confirmSnapshot(request);
   recoveryStatus('');
   const bytes=new TextEncoder().encode(chosen.text);
   request.offer(previous?'Restore previous checkpoint':'Restore latest checkpoint',async()=>{
    // The coordinator consumed the original ticket at discard. Hold a
    // fresh ticket across the final asynchronous storage read as well.
    const final=replacement.begin();
    try{
     recoveryStatus('Restoring the map…');
     await confirmSnapshot(final);
     restoringRecovery=true;
     try{integration.api.world.importArchive({text:archiveText(bytes),replace:true})}finally{restoringRecovery=false}
     cancelRecovery();clearRecoveryConsent();
     protectedRow=chosen;
     if(el('nw-status').textContent==='Native archive opened')success('Local recovery checkpoint restored','Map restored from local backup');
     recoveryStatus(approval.damaged?'Recovered surviving checkpoint · other generation unreadable':previous?'Previous checkpoint restored':'Latest checkpoint restored');
    }catch(error){refuse(error)}
   },bytes,refuse);
   if(prompt.open&&queued){
    win.clearTimeout(queued.timer);queued.paused=true;recoveryStatus();
   }
  }catch(error){refuse(error)}
 }
 prompt.addEventListener('close',()=>{
  if(!prompt.open&&queued?.paused)scheduleRecovery(notice);
 });
 el('nw-recovery-restore').addEventListener('click',()=>restoreRecovery(false));
 el('nw-recovery-previous').addEventListener('click',()=>restoreRecovery(true));
 el('nw-recovery-clear').addEventListener('click',async()=>{
  if(!win.confirm('Delete both local checkpoints? Your open map and downloaded files will stay unchanged.'))return;
  if(desktop)preference(recoveryChoice,'off');
  cancelRecovery();recoveryEnabled=false;el('nw-recovery-enable').checked=false;clearRecoveryConsent();
  try{
   await recovery.clear();acknowledgeCheckpoint();lastFailure='';protectedRow=null;await syncRecovery();recoveryStatus('Local checkpoints cleared');
  }catch(error){await syncRecovery();recoveryStatus('Checkpoint clear incomplete');reportError(error)}
 });
 recovery.observe(()=>{clearRecoveryConsent();notice='';syncRecovery()});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)flushRecovery(queued)});
 win.addEventListener('pagehide',()=>flushRecovery(queued));
 // Firefox can restore checkbox state across reloads. A new page must
 // never inherit opt-in or replacement consent from a previous session.
 for(const id of ['nw-recovery-enable','nw-recovery-consent','nw-report-world'])el(id).setAttribute('autocomplete','off');
 win.addEventListener('pageshow',event=>{
  el('nw-recovery-enable').checked=recoveryEnabled;resetMapConsent();syncLeaveGuard();
  if(event.persisted){notice='';syncRecovery();}
 });
 win.addEventListener('storage',event=>{
  if(event.key===null||event.key===NW_CHECKPOINT_KEY||event.key===NW_CHECKPOINT_ALTERNATE_KEY){
   clearRecoveryConsent();notice='';syncRecovery();
  }
 });
 if(workbench.fullControls)syncRecovery();
 el('nw-save').addEventListener('click',()=>desktop?saveNative(false):saveCopy());
 const pngDialog=nwMountPngExport(doc,win,()=>host.view(),()=>{
  if(layoutFitPending||!camera)paint();
  return {...dimensions(),camera:{...camera}};
 },allowPaint);
 // Use the very same workspace for edit admission and Save map.
 function saveWorkspace(){
  return {schemaVersion:2,view:{camera:{...(camera??nwFitCamera(host.view().plan.bounds,1,1))},fitOnLoad:!camera}};
 }
 function saveCopy(){
  const revision=host.view().revision,pending=pendingWork();
  try{
   // Layout callbacks queue a refit; an immediate save must never serialize an empty camera.
   if(layoutFitPending||!camera)paint();
   const bytes=integration.api.world.exportArchive(saveWorkspace());
   nwLedgerMeasure.watch?.accepted('save');
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/json'})),a=doc.createElement('a');
   a.href=url;a.download='new-world.mappo.json';a.click();win.setTimeout(()=>URL.revokeObjectURL(url),1000);status('Download prepared for revision '+revision+'.'+(pending?' Pending edits were excluded.':''),
    false,pending?'warning':'success',pending?'Map download prepared without pending edits':'Map download prepared');
  }catch(e){fileProblem(e,'Could not prepare the map download. Keep this tab open, check browser downloads and try Save map again.');}
 }
 const picker=el('nw-open');
 function fileWarning(code){
  const message={
   locked:'This file is locked or access was denied. Close other apps using it or use Save As in a writable folder.',
   space:'Not enough disk space. Keep the map open and use Save As on another drive.',
   folder:'The folder is no longer available. Use Save As in another folder.',
   missing:'This file was moved or deleted. Use Open map to locate it or remove the recent entry.',
   backup:'Could not verify a backup. The original was not replaced. Try Save As with a new name.',
   conflict:'This file changed outside MappoStudio. Use Save As to keep both versions.',
   invalid:'Choose a valid Schema 12 map. Your current map is unchanged.',
   limit:'This file is empty or exceeds the 20 MiB map limit.',
   target:'Choose a regular map file in a writable folder outside the app.',
   unavailable:'Desktop file access is unavailable. Keep the map open.',
   busy:'Finish the current file operation first.',
   read:'Could not read the map. Check the file and its permissions.',
   write:'Save failed. Your changes are still open. Try Save As in another folder.'
  };
  warn(message[code]||message.unavailable);
 }
 async function saveNative(as){
  if(nativeBusy)return fileWarning('busy');
  if(!files)return fileWarning('unavailable');
  if(gesture)return blocked();
  const snapshot=host.view(),revision=snapshot.revision,excluded=pendingWork(),saveStart=win.performance.now();
  nativeBusy=true;
  try{
   if(layoutFitPending||!camera)paint();
   const text=integration.api.world.exportArchive(saveWorkspace());
   host.checkArchive(new TextEncoder().encode(text));
   if(host.view()!==snapshot)return warn('The map changed. Save again.');
   reading('Saving map…');
   files.timing?.('prepare',win.performance.now()-saveStart);
   const result=await files.save(text,revision,as);
   if(host.view().session!==snapshot.session)return;
   if(result?.cancelled)return status('Save cancelled',false,'warning');
   if(!result?.ok||result.revision!==revision)return fileWarning(result?.code||'write');
   if(!replacement.saved(snapshot))return;
   syncLeaveGuard();nwLedgerMeasure.watch?.accepted('save');
   const newer=host.view()!==snapshot;
   if(!newer)acknowledgeCheckpoint();
   const note=newer?' Newer edits are still open.':excluded||pendingWork()?' Pending edits were excluded.':'';
   status('Saved revision '+revision+' to '+result.name+'.'+note,false,note?'warning':'success','Saved '+result.name+note);
  }catch{fileWarning('write');}
  finally{nativeBusy=false;if(!picker.hasAttribute('aria-busy'))reading('');}
 }
 if(desktop){
  picker.addEventListener('click',event=>{event.preventDefault();openNative();});
  win.addEventListener('keydown',event=>{
   if(!(event.ctrlKey||event.metaKey)||event.altKey||event.isComposing)return;
   const key=event.key.toLowerCase();
   if(key!=='s'&&(key!=='o'||event.shiftKey))return;
   event.preventDefault();event.stopImmediatePropagation();
   if(event.repeat||starting||doc.querySelector('dialog[open]'))return;
   if(doc.activeElement?.matches('input,textarea'))doc.activeElement.blur();
   if(key==='o'){if(picker.disabled)blocked();else openNative();}
   else saveNative(event.shiftKey);
  },true);
 }
 async function openNative(id,previous=false){
  if(!files)return fileWarning('unavailable');
  if(nativeBusy)return fileWarning('busy');
  if(review||gesture)return blocked();
  nativeBusy=true;
  const request=replacement.begin();
  try{
   const result=await files.open(id,previous);
   if(!request.current())return warn('The map changed. Choose the file again.');
   if(result?.cancelled)return status('Open cancelled',false,'warning');
   if(!result?.ok)return fileWarning(result?.code||'read');
   await readMap(new win.File([result.text],result.name),result.ticket,request,result.copy===true);
  }catch{fileWarning('read');}
  finally{nativeBusy=false;}
 }
 function reading(label){
  // The compact footer is mounted after the file listeners are registered.
  const operation=el('nw-operation');
  if(!operation)return;
  operation.hidden=!label;
  el('nw-operation-label').textContent=label;
 }
 let latestRead=0;
 function stopReading(){
  ++latestRead;picker.removeAttribute('aria-busy');reading('');
 }
 picker.addEventListener('cancel',()=>{replacement.invalidate();stopReading();});
 picker.addEventListener('change',()=>{
  const file=picker.files?.[0];picker.value='';
  return readMap(file,null,null);
 });
 async function readMap(file,ticket,nativeRequest,backup=false){
  if(!file){replacement.invalidate();stopReading();return;}
  if(review||gesture){replacement.invalidate();stopReading();blocked();return;}
  // A focused text field can still owe a change event for an earlier edit.
  // Settle it before the read so showing the dialog cannot invalidate itself.
  const focused=doc.activeElement;
  if(focused!==picker&&focused?.matches('input,textarea'))focused.blur();
  const request=nativeRequest||replacement.begin();
  const read=++latestRead;picker.setAttribute('aria-busy','true');
  reading('Reading map file…');
  const failed=error=>openProblem(error,file);
  try{
   if(file.size>NW_ARCHIVE_LIMITS.bytes)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Native archive exceeds byte limit',{},'editor');
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(!request.current())return;
   reading('Checking the map…');
   await allowPaint();
   if(!request.current())return;
   const text=archiveText(bytes);
   // A canonical plain map needs no extra read. Escaped keys are legal,
   // so leave the decision for those files to the validated archive reader.
   const prepare=text.includes('"scatter"')||text.includes('\\u')?host.prepareGroveCopy(bytes):null;
   function offer(keepSites){
    if(!request.current()){warn('The map changed. Choose the file or action again.');return;}
    try{
     const selected=keepSites?prepare():bytes;
     const archive=keepSites?archiveText(selected):text;
     request.offer('Open '+file.name,()=>{
      openingGroveCopy=keepSites||backup;openingTarget=ticket;
      try{integration.api.world.importArchive({text:archive,replace:true});}
      finally{openingGroveCopy=false;openingTarget=null;}
      if(backup)status('Previous copy opened. Use Save As to keep it.',false,'success','Previous copy opened');
      else if(keepSites)status('Original forest sites preserved. Save a copy to keep this layout.',false,'success','Forest copy opened');
     },selected,failed);
    }catch(error){failed(error);}
   }
   if(!prepare)offer(false);
   else{chooseLayout=offer;grove.showModal();preserve.focus();}
  }catch(e){if(request.current())failed(e);}
  finally{
   if(read===latestRead)stopReading();
  }
 }
 win.addEventListener('error',event=>{integration.reportFault(event.error||new Error(event.message||'Unhandled runtime error'),{stage:'runtime'});});
 win.addEventListener('unhandledrejection',event=>{integration.reportFault(event.reason,{stage:'unhandled-rejection'});});
 function resizeMap(){
  const {width,height}=canvas.getBoundingClientRect();
  if(lastSize?.width===width&&lastSize.height===height&&lastSize.ratio===(win.devicePixelRatio||1))return;
  budget.reset();clearHover();cancelGesture();mapFrames.cancel();
  if(!width||!height){lastSize=null;return;}
  queuePaint();
 }
 win.addEventListener('resize',resizeMap);
 if(win.ResizeObserver)new win.ResizeObserver(resizeMap).observe(canvas);
 function watchDensity(){
  const query=win.matchMedia?.('(resolution: '+(win.devicePixelRatio||1)+'dppx)');
  query?.addEventListener?.('change',()=>{resizeMap();watchDensity();},{once:true});
 }
 watchDensity();
 canvas.addEventListener('contextlost',()=>{
  mapFrames.cancel();quality.hidden=false;
  quality.textContent='Map drawing interrupted. Waiting for the browser to restore the canvas.';
 });
 canvas.addEventListener('contextrestored',paint);
 let permissionView=null,permissionSelection=null,commandAuthority=null,permissionReasons=new Map();
 function permissionReason(action){
  const view=host.view();if(!view)return 'No accepted world';
  if(permissionView!==view||permissionSelection!==selectedIds){permissionView=view;permissionSelection=selectedIds;permissionReasons=new Map();commandAuthority=nwCreateAuthority(view.document.project.world);}
  if(!permissionReasons.has(action)){
   let reason='';try{for(const id of selectedIds){const d=commandAuthority.resolve({targetId:id,actor:'manual',action});if(!d.allowed){reason='Permission denied: '+d.reason;break;}}}catch{reason='Permission check unavailable';}
   permissionReasons.set(action,reason);
  }
  return permissionReasons.get(action);
 }
 // Use exactly the same filtered hit stack as ordinary picking.
 function contextOverlaps(){
  const start=insertContextPoint;
  return start&&start.base===host.view()&&!review&&!gesture?selectionHits(start.screen):[];
 }
 function settlementAtContext(){
  if(vertexMode()!=='off'||!settlementPicking())return null;
  if(selectedIds.length!==1||inspectorInfo?.kind!=='settlement')return null;
  return contextOverlaps().find(h=>h.id===selectedId&&h.kind==='settlement');
 }
 function selectContextOverlap(add){
  try{
   const hits=contextOverlaps();if(hits.length<2)return;
   const id=nwNextOverlap(hits,selectedIds,add);if(!id)return;
   const point=insertContextPoint.screen;
   inspectSelection(add?nwSelectionIds(selectedIds,[id],'add'):[id]);
   if(!add)overlapChoice=point;
  }catch(error){reportError(error);}
 }
 const playground=nwCreateApiPlayground(doc,win);
 const selected=c=>c.ids.length>0,area=c=>selected(c)&&inspectorRoots.every(e=>['parcel','building','region','settlement'].includes(e.kind));
 const structural=(id,reason)=>el(id).disabled?reason:'';
 const editorCommands=nwCreateEditorCommands({
  context:()=>({ids:[...selectedIds],session:host.view()?.session,revision:host.view()?.revision,gesture:!!gesture||(!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft),review:!!review}),
  onRefused:message=>warn(message),
  definitions:[
   {id:'select',label:'Edit',reviewSafe:true,run:()=>workbench.activate('select')},
   {id:'edit-settlement-boundary',label:'Edit settlement boundary',visible:()=>!!settlementAtContext(),run:()=>{
    const hit=settlementAtContext();if(!hit)return;
    inspect(hit.id);toggleVertexMode();
   }},
   {id:'select-overlap',label:'Select next overlapping object',visible:()=>contextOverlaps().length>1,run:()=>selectContextOverlap(false)},
   {id:'add-overlap',label:'Add overlapping object to selection',visible:()=>{const hits=contextOverlaps();return selectedIds.length>0&&hits.length>1&&nwNextOverlap(hits,selectedIds,true)!==null;},run:()=>selectContextOverlap(true)},
   ...['building','building-functional','parcel','region','settlement'].map(kind=>({id:'insert-'+kind,label:kind==='building'?'Building (decorative)':kind==='building-functional'?'Building (functional)':kind[0].toUpperCase()+kind.slice(1),visible:()=>!!insertContextPoint,run:()=>insertAtContext(kind)})),
   {id:'add-hole-context',label:'Add hole',visible:()=>{const p=currentRingContext();return !!p&&p.polygonIndex!==null;},run:()=>startContextRing(true)},
   {id:'add-part-context',label:'Add separate polygon part',visible:()=>!!currentRingContext()?.part,run:()=>startContextRing(false)},
   {id:'vertex-insert-context',label:'Insert vertex here',visible:()=>!!currentVertexContext(),run:insertContextVertex},
   {id:'split-road-context',label:'Split road here',visible:()=>!!currentRoadSplitContext(),reason:()=>currentRoadSplitContext()?.reason||permissionReason('reshape')||permissionReason('detach')||permissionReason('connect'),run:splitRoadAtContext},
   {id:'start-road',label:'Start road here',visible:()=>!!roadContextPoint&&!roadDraft,run:startRoadDraft},
   {id:'road-create',label:'Create road',reviewSafe:true,reason:c=>c.ids.length>1?'Clear the group selection to create roads':'',run:()=>workbench.activate('road-create')},
   {id:'road-shape',label:'Road shape',visible:()=>inspectorInfo?.kind==='road',reviewSafe:true,reason:()=>inspectorInfo?.kind!=='road'?'Select one road':permissionReason('reshape'),run:()=>workbench.activate('road-shape')},
   {id:'road-topology',label:'Topology',visible:()=>['road','junction'].includes(inspectorInfo?.kind),reviewSafe:true,reason:()=>!['road','junction'].includes(inspectorInfo?.kind)?'Select one road or junction':'',run:()=>workbench.activate('road-topology')},
   {id:'groups',label:'Groups',reviewSafe:true,run:()=>workbench.activate('groups')},
   {id:'vertices',label:'Vertices',visible:()=>['parcel','building','accessPath','region','settlement','waterBody','terrainBand'].includes(inspectorInfo?.kind),reviewSafe:true,reason:()=>!['parcel','building','accessPath','region','settlement','waterBody','terrainBand'].includes(inspectorInfo?.kind)?'Select one parcel, building, region, settlement, water or access path':permissionReason('reshape'),run:toggleVertexMode},
   {id:'frontage',label:'Edit entrance',visible:()=>inspectorInfo?.kind==='building'&&inspectorInfo.payload.functionalClass==='access-required',reviewSafe:true,reason:()=>structural('nw-frontage-pick','Choose a building that needs road access'),run:()=>workbench.activate('frontage')},
   {id:'land',label:'Land',reviewSafe:true,reason:c=>c.ids.length>1?'Clear the group selection to edit land':'',run:()=>workbench.activate('land')},
   {id:'measure',label:'Measure',run:(_,origin)=>startDistance(origin)},
   {id:'protections',label:'Protections',visible:selected,reviewSafe:true,reason:c=>c.ids.length!==1?'Select one object or its relationship':'',run:()=>workbench.activate('protections')},
   {id:'workspace',label:'Workspace',reviewSafe:true,run:()=>workbench.activate('workspace')},
   {id:'focus',label:'Focus selection',visible:selected,reviewSafe:true,reason:()=>structural('nw-focus-selection','Nothing to focus'),run:adminFocus},
   {id:'detach-stamp',label:'Detach to edit',visible:()=>selectedIds.length===1&&!!inspectorInfo?.payload.assetDefinitionId,reason:()=>permissionReason('detach'),run:()=>collection.detach()},
   {id:'create-stamp',label:'Create stamp',visible:()=>selectedIds.length===1&&inspectorInfo?.kind==='building',reason:()=>inspectorInfo?.payload.functionalClass==='access-required'&&inspectorInfo.payload.ports.length!==1?'Functional stamps require one entrance':permissionReason('create'),run:()=>collection.capture({reveal:true})},
   {id:'copy',label:'Copy selection',visible:area,reason:()=>structural('nw-copy','Select eligible area objects'),run:copySelection},
   {id:'stamp',label:'Paste on map',visible:()=>!!replicationClipboard,reason:()=>weldPick||surveyMode!=='off'||vertexMode()!=='off'||el('nw-frontage-pick').checked?'Finish current targeting first':structural('nw-paste-map','Copied source changed or missing; copy again'),run:()=>startStamp()},
   {id:'paste',label:'Preview numeric paste',visible:()=>!!replicationClipboard,reason:()=>structural('nw-paste','Copied source changed or missing; copy again'),run:pasteSelection},
   {id:'duplicate',label:'Preview a copy',visible:area,reason:()=>structural('nw-duplicate','Select eligible area objects'),run:()=>previewReplication(el('nw-copy-mode').value,selectedIds)},
   {id:'property',label:'Survey property',visible:()=>inspectorRoots.length===1&&['building','parcel'].includes(inspectorRoots[0].kind),
    reason:()=>vertexMode()!=='off'?'Exit vertex mode first':'',
    run:()=>{
     const view=host.view();
     try{
      nwShowPropertySurvey(doc,view.document.project,selectedId,view.revision,ids=>{
       const next=host.view();
       if(next?.session!==view.session||next?.revision!==view.revision)return warn('The map changed. Survey the property again.');
       if(adminIdle()&&selectionUnlocked())inspectSelection(ids);
      });
     }catch(error){reportError(error);}
    }},
   {id:'related',label:'Select related',visible:selected,reason:()=>vertexMode()!=='off'?'Exit vertex mode first':structural('nw-select-related','No related selection available'),run:()=>{if(selectionUnlocked()&&adminIdle())inspectSelection(nwAdminRelated(host.view().document.project,selectedIds));}},
   {id:'clear',label:'Clear selection',visible:selected,reviewSafe:true,reason:()=>vertexMode()!=='off'?'Exit vertex mode first':'',run:()=>{if(selectionUnlocked())inspect(null)}},
   {id:'retire',label:'Review deletion',visible:selected,reason:()=>imagery?.drawing||collection?.placing?'Finish or cancel drawing first':!selectedIds.length?'Select objects':selectedIds.length>1&&inspectorRoots.some(e=>['region','settlement','waterBody','bridgeSpan','accessPath','terrainBand'].includes(e.kind))?'Delete territories, water, bridges and pedestrian paths individually; dependencies are checked':inspectorRoots.some(e=>!['parcel','building','road','junction','region','settlement','waterBody','bridgeSpan','accessPath','terrainBand'].includes(e.kind))?'No supported deletion operation':permissionReason('retire'),run:()=>{try{
    const kind=el('nw-selected-kind').textContent,territory=['region','settlement','waterBody'].includes(kind),request=selectedIds.length>1?{operation:'group-retire',targetIds:[...selectedIds]}:{operation:kind==='terrainBand'?'terrain-retire':kind==='accessPath'?'bridge-carrier-retire':kind==='bridgeSpan'?'bridge-retire':territory?'container-retire':kind==='road'?'road-retire':kind==='junction'?'junction-retire':'retire',targetId:selectedId};
    previewEditorRequest(request);
    if(territory&&kind!=='waterBody'&&review){el('nw-preview-label').textContent='REVIEW — delete territory · preserve members';status('Review territory and administrative links to remove; member objects remain');}
   }catch(error){reportError(error);}}},
   {id:'api-playground',label:'API Playground',reason:()=>weldPick||surveyMode!=='off'||vertexMode()!=='off'||el('nw-frontage-pick').checked?'Finish or cancel current targeting first':'',run:()=>{moveKey=false;playground.open();}},
   {id:'fit',label:'Fit world',reviewSafe:true,run:fitCity}
  ]
 });
 workbench.setCommands(editorCommands);
 collection=nwMountAssetCollection({doc,canvas,labels:NW_TERRAIN_ADMISSION,repaint:queuePaint,getView:()=>host.view(),getSelection:()=>selectedIds.length===1?selectedId:null,getReview:()=>review,busy:()=>!!(review||gesture||insertionDraft||landDraft||roadDraft||stampDraft),clear:()=>{clearReview();el('nw-vertex-mode').value='off';surveyReset();paint();},preview:previewEditorRequest,point:e=>insertionPoint(local(e)),exportPack:ids=>integration.api.world.exportAssetPack(ids),apply:()=>el('nw-apply').click(),status,onError:reportError});
 imagery=nwMountImagery({doc,canvas,footprint:points=>nwLandRingAddition([],points,'outer'),getView:()=>host.view(),getSelection:()=>selectedIds.length===1?selectedId:null,busy:()=>!!(review||gesture||insertionDraft||landDraft||roadDraft||stampDraft),clear:()=>{collection?.cancelPlacement();clearReview();el('nw-vertex-mode').value='off';surveyReset();paint();},preview:previewEditorRequest,point:e=>insertionPoint(local(e)),repaint:queuePaint,editFootprint:()=>{if(beginVertexMode())status('Edit physical footprint vertices · artwork alignment stays fixed');},status,onError:reportError});
 const syncMountainDirection=mountainDirection(doc,delta=>{
  if(!landDraft?.mountain||gesture||review)return;
  landDraft.deltaMm=delta;
  canvas.focus({preventScroll:true});paint();
 });
 const paintDraftControls=doc.createElement('div');
 paintDraftControls.id='nw-paint-drawing';paintDraftControls.hidden=true;
 el('nw-preview-label').after(paintDraftControls);
 const paintDraftButton=(id,label,action)=>{
  const button=doc.createElement('button');button.type='button';button.id='nw-paint-draft-'+id;
  button.textContent=label;button.addEventListener('click',action);paintDraftControls.append(button);return button;
 };
 const paintDraftHole=paintDraftButton('hole','Start hole',()=>nextLandRing('hole'));
 const paintDraftPart=paintDraftButton('part','Start separate part',()=>nextLandRing('outer'));
 const paintDraftBack=paintDraftButton('back','Remove last point',()=>{
  if(landDraft?.groundPaint&&!gesture){landDraft.points.pop();landDraft.hover=null;clearDiagnostic();canvas.focus({preventScroll:true});paint();}
 });
 const paintDraftReview=paintDraftButton('review','Review fill',finishLandDraft);
 paintDraftButton('cancel','Cancel drawing',()=>{clearReview();paint();status('Ground paint canceled');});
 paletteDesk=nwMountPaletteDesk({doc,view:()=>host.view(),identity:nwSecureNamespace,selection:()=>selectedIds.length===1?selectedId:null,resolveStyle:q=>integration.api.world.resolvePaletteStyle(q),
  busy:paletteBusy,review:showPaletteReview,onError:reportError});
 groundPaint=nwMountGroundPaint({doc,view:()=>host.view(),busy:paletteBusy,identity:nwSecureNamespace,
  begin:startGroundDraft,beginBrush:startGroundBrush,review:showPaletteReview,onError:reportError});
 styleExchange=nwMountStyleExchange({doc,view:()=>host.view(),busy:paletteBusy,identity:nwSecureNamespace,
  review:showPaletteReview,onError:reportError});
 scatterEditor=nwMountScatterEditor({doc,canvas,view:()=>host.view(),camera:()=>camera,busy:paletteBusy,api:integration.api,currentReview:()=>review,cancel:cancelReviewedFromUI,repaint:paint,status,onError:reportError});
 themeEditor=nwMountThemeEditor({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!appearanceEditor?.open||!!artworkEditor?.open||!!matchingEditor?.open||!!scatterEditor?.open||!!scatterEditor?.dirty||!!artworkImporter?.open||!!artworkPacks?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,openScatter:key=>scatterEditor.openSource(key)});
 appearanceEditor=nwMountAppearanceEditor({doc,view:()=>host.view(),selection:()=>selectedIds.length===1?selectedId:null,busy:()=>paletteBusy()||!!themeEditor?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError});
 artworkEditor=nwMountArtworkEditor({doc,activeReview:()=>review&&integration.reviewIdFor(review),view:()=>host.view(),selection:()=>selectedIds.length===1?selectedId:null,busy:()=>paletteBusy()||!!themeEditor?.open||!!appearanceEditor?.open||!!scatterEditor?.open||!!matchingEditor?.open||!!artworkImporter?.open||!!artworkPacks?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError});
 matchingEditor=nwMountMatchingEditor({doc,view:()=>host.view(),selection:()=>selectedIds.length===1?selectedId:null,busy:()=>paletteBusy()||!!themeEditor?.open||!!appearanceEditor?.open||!!scatterEditor?.open||!!artworkImporter?.open||!!artworkPacks?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,catalogue:artworkEditor});
 artworkImporter=nwMountArtworkImporter({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!themeEditor?.open||!!appearanceEditor?.open||!!scatterEditor?.open||!!matchingEditor?.open||!!artworkPacks?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,catalogue:artworkEditor});
 artworkPacks=nwMountArtworkPackEditor({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!themeEditor?.open||!!appearanceEditor?.open||!!scatterEditor?.open||!!matchingEditor?.open||!!artworkImporter?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,catalogue:artworkEditor});
 artworkUpdatesEditor=nwMountArtworkUpdatesEditor({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!themeEditor?.open||!!appearanceEditor?.open||!!scatterEditor?.open||!!matchingEditor?.open||!!artworkImporter?.open||!!artworkPacks?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,catalogue:artworkEditor});
 presetUpdatesEditor=nwMountPresetUpdatesEditor({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!themeEditor?.open||!!artworkUpdatesEditor?.open||!!artworkEditor?.open||!!matchingEditor?.open||!!artworkImporter?.open||!!artworkPacks?.open||!!scatterEditor?.open||!!presetEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,appearance:appearanceEditor});
 presetEditor=nwMountCanvasPresetEditor({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!themeEditor?.open||!!artworkUpdatesEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open||!!artworkEditor?.open||!!matchingEditor?.open||!!artworkImporter?.open||!!artworkPacks?.open||!!scatterEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,appearance:appearanceEditor});
 // Paint only the selected geometry into the card's low-resolution placement mask.
 function selectionMask(mask){
  const view=host.view(),ids=new Set(selectedIds),{width,height}=dimensions();
  if(!view||!ids.size)return;
  const plan=view.plan,xy=p=>nwWorldToScreen(p,camera,width,height);
  function trace(points,closed){
   for(const [i,p] of points.entries()){
    const q=xy(p);
    if(i===0)mask.moveTo(q.x,q.y);else mask.lineTo(q.x,q.y);
   }
   if(closed)mask.closePath();
  }
  // When the entire viewport is inside an area, keep its editable outline accessible.
  mask.lineJoin=mask.lineCap='round';mask.lineWidth=88; // Include the offset rotation and scale grips.
  mask.fillStyle='rgba(0,0,0,.18)';
  for(const a of plan.areas)if(ids.has(a.id))for(const polygon of a.polygons){
   mask.beginPath();trace(polygon.outer,true);
   for(const hole of polygon.holes??[])trace(hole,true);
   mask.fill('evenodd');mask.stroke();
  }
  function corridor(row){
   mask.beginPath();trace(row.points,false);
   mask.lineWidth=44+(row.width??0)*camera.zoom;mask.stroke();
  }
  for(const rows of [plan.paths,plan.roads])for(const row of rows)if(ids.has(row.id))corridor(row);
  mask.fillStyle='black';
  for(const j of plan.junctions)if(ids.has(j.id)){
   const q=xy(j.position);mask.beginPath();mask.arc(q.x,q.y,28,0,2*Math.PI);mask.fill();
  }
  const entities=view.document.project.world.entities;
  let lookup;
  for(const e of entities)if(ids.has(e.id)&&e.kind==='bridgeSpan'){
   lookup??=new Map(entities.map(item=>[item.id,item]));
   for(const deck of nwBridgeDecks(e,lookup)??[])corridor(deck);
  }
 }
 // Card gestures draw a temporary scene. Only the checked editor request can
 // change the document, and changes to other records stay in review.
 function compactPlan(view){
  const q=cardDraft?.view===view&&cardDraft.id===selectedId&&!review?cardDraft.request:null;
  if(!q)return null;
  const plan=view.plan,id=selectedId;
  if(q.operation==='terrain-height'&&plan.paths.some(p=>p.kind==='bridgeSpan')){
   if(!('heightPlan' in cardDraft))cardDraft.heightPlan=bridgeHeightPreview(view,q);
   return cardDraft.heightPlan;
  }
  if(q.operation==='bridge-customize'){
   let points;
   if(q.length){
    const span=inspectorInfo.geometry.intervals[0];
    const interval={...span,toDistance:span.fromDistance+Math.sign(span.toDistance-span.fromDistance)*q.length};
    const bridge={...inspectorInfo,geometry:{...inspectorInfo.geometry,intervals:[interval]}};
    const carrier=view.document.project.world.entities.find(e=>e.id===span.carrierId);
    const ids=new Set([carrier.id,carrier.payload.startId,carrier.payload.endId]);
    const entities=new Map(view.document.project.world.entities.filter(e=>ids.has(e.id)).map(e=>[e.id,e]));
    try{points=nwBridgeDecks(bridge,entities)[0].points;}catch{return null;}
   }
   const paths=plan.paths.map(path=>path.id===id?{...path,width:q.deckWidth??path.width,points:points??path.points}:path);
   return {...plan,paths};
  }
  if(q.operation==='mountain-setting'||q.operation==='roof-setting'||q.operation==='character-setting')return null;
  const areas=plan.areas.map(a=>{
   if(a.id!==id)return a;
   if(q.operation==='terrain-slope')return {...a,slopePercent:q.slopePercent};
   if(q.operation==='terrain-height')return {...a,heightMm:a.heightMm-a.riseMm+q.deltaMm,riseMm:q.deltaMm};
   if(q.operation!=='scale')return a;
   const ring=points=>points.map(p=>({...p,x:q.pivot.x+(p.x-q.pivot.x)*q.factor,y:q.pivot.y+(p.y-q.pivot.y)*q.factor}));
   return {...a,polygons:a.polygons.map(p=>({...p,outer:ring(p.outer),holes:p.holes.map(ring)}))};
  });
  return {...plan,areas};
 }
 // Share the saved appearance editor's object-level override. Keep inherited
 // roof materials and all other scopes intact during preview and commit.
 function withRoofSetting(view,targetId,key,value){
  const canvas=view.document.canvas??nwEmptyCanvas(),objects=canvas.objects.slice();
  const index=objects.findIndex(row=>row.targetId===targetId);
  const settings={...objects[index]?.settings},roof={...settings.roof};
  nwMarkRoofOverride(settings,key);
  if(value===null)delete roof[key];else roof[key]=value;
  if(Object.keys(roof).length)settings.roof=roof;else delete settings.roof;
  if(Object.keys(settings).length)objects[index<0?objects.length:index]={targetId,settings};
  else if(index>=0)objects.splice(index,1);
  return {...canvas,objects};
 }
 function withCharacterSetting(view,targetId,key,value){
  const canvas=view.document.canvas??nwEmptyCanvas(),objects=canvas.objects.slice();
  const index=objects.findIndex(r=>r.targetId===targetId);
  const settings={...objects[index]?.settings},character={...settings.character};
  if(key==='all'||key==='preset'){
   for(const field of ['color','profile','material','visualHeightMetres'])delete character[field];
   if(key==='preset')Object.assign(character,nwCharacterCapture(value));
  }else if(value!==undefined)character[key]=value;
  else delete character[key];
  if(character.influence===100||!Object.keys(character).some(k=>k!=='influence'))delete character.influence;
  if(Object.keys(character).length)settings.character=character;else delete settings.character;
  if(Object.keys(settings).length)objects[index<0?objects.length:index]={targetId,settings};
  else if(index>=0)objects.splice(index,1);
  return {...canvas,objects};
 }
 const selectionCard={duplicateTerrain:id=>{
  if(vertexMode()!=='off')exitVertexMode();
  if(canDuplicate())startDuplicate(id);else blocked();
 },mountain:id=>mountainFor(host.view(),id),
  checkedPreset(id,settings){
   const view=host.view(),candidate=nwEmptyCanvas();
   candidate.objects.push({targetId:id,settings:{character:nwCharacterCapture(settings)}});
   return nwValidateCanvas(candidate,view.document.project).state.objects[0].settings.character;
  },
  character(id){return host.view().document.canvas?.objects.find(r=>r.targetId===id)?.settings.character??{};},
  roofHint(){
   const view=host.view();
   const plan=nwMatchingPlan(view.plan,view.document.project,view.document.artwork,view.document.matching);
   if(plan.areas.find(a=>a.id===selectedId)?.imagery)return 'Custom artwork covers this roof. Roof settings are saved underneath it.';
   if(el('nw-display-mode').value==='physical'||!el('nw-roof-detail').checked)return 'Use a detailed map view to see roof changes.';
   if(el('nw-preview-architecture').checked)return 'Turn off the temporary roof preview to see saved roof settings.';
   const light={...displayLighting(),...displayUI?.lighting};
   if(!light.roofShadows||light.lightIntensity===0)return 'Enable building shadows and lighting to see visual height.';
   return '';
  },
  smartSnap:()=>smartSnap,setSmartSnap:value=>{smartSnap=value;},
  roofSettings(){
   const {canvas,project,palette}=host.view().document;
   const context=nwCanvasContext(canvas,project,palette);
   const roof=context?nwAppearanceRoof(context,selectedId):{};
   const material=roof.material??'auto';
   return {material,profile:roof.profile??'auto',color:roof.color?.slice(0,7)??nwRoofMaterialHex(project.world.id,selectedId,material),
    custom:!!context?.objects.get(selectedId)?.roof?.color,
    height:roof.visualHeightMetres??(canvas?3:Number(el('nw-roof-height').value))};
  },
  describe:id=>editorCommands.describe(id),run:id=>editorCommands.run(id),vertices:toggleVertexMode,
  summary(){
   const plan=host.view().plan,stats=nwSurveySelection(plan,selectedIds);
   if(selectedIds.length!==1)return stats;
   const a=plan.areas.find(row=>row.id===selectedId);
   if(a)stats.level=a.heightMm/1000;
   if(['settlement','region'].includes(inspectorInfo?.kind))stats.buildings=nwCharacterCount(host.view().document.project,selectedId);
   if(inspectorInfo?.kind==='junction')stats.roads=host.view().document.project.world.entities.filter(
    e=>e.kind==='road'&&(e.payload.startId===selectedId||e.payload.endId===selectedId)).length;
   return stats;
  },
  preview(request){
   if(review||gesture||!selectedId)return;
   if(request.operation==='building-height')return;
   const view=host.view();
   if(request.targetId&&request.targetId!==selectedId)return;
   const character=request.operation==='character-setting'?withCharacterSetting(view,selectedId,request.key,request.value):null;
   const mountain=request.operation==='mountain-setting'?{root:mountainFor(view,selectedId).root,value:request.value}:null;
   cardDraft={view,id:selectedId,request,character,mountain};queuePaint();
  },
  cancel(){if(cardDraft){cardDraft=null;queuePaint();}},
  apply(request){
   const target=request.targetId??request.targetIds?.[0],view=host.view();
   this.cancel();
   if(review||gesture||!target||selectedId!==target)return 'Finish the current edit first.';
   try{
    if(request.operation==='mountain-setting'||request.operation==='roof-setting'||request.operation==='character-setting'){
     const mountain=request.operation==='mountain-setting',owner=mountain?mountainFor(view,target)?.root:target;
     if(appearanceEditor?.draftActive)return 'Finish editing the saved appearance first.';
     const canvas=mountain?mountainCanvas(view,target,request.value):request.operation==='character-setting'?withCharacterSetting(view,target,request.key,request.value):withRoofSetting(view,target,request.key,request.value);
     previewEditorRequest({operation:'canvas-appearance-edit',expectedRevision:view.revision,text:JSON.stringify(canvas)});
     const scopes=review?.appearance?.changedScopes;
     if(!review)return el('nw-feedback')?.textContent||'Try a different setting.';
     if(review.intent.operation!=='canvas-appearance-edit'||scopes?.length!==1||scopes[0]!=='object:'+owner||
        review.effects.length||!host.isReviewCurrent(review))return 'Check the changes below, then apply or cancel.';
     commitReview([]);
     if(host.view()===view)return el('nw-feedback')?.textContent||'Try a different setting.';
     return;
    }
    previewEditorRequest(request);
    if(!review)return el('nw-feedback')?.textContent||'Try a different setting.';
    const safe=!review.rerouted&&review.intent.operation===request.operation&&review.effects.length===1&&review.effects[0].id===target&&
     !review.connectivity?.authorizedLossIds?.length&&!review.policyTransfers?.length&&!review.allowClearance&&
     !review.intent.allowAccessLoss&&!review.intent.allowReconstruction&&!review.intent.allowClearance;
    if(!safe||!host.isReviewCurrent(review))return 'Check the changes below, then apply or cancel.';
    commitReview([target]);
    if(host.view()===view)return el('nw-feedback')?.textContent||'Try a different setting.';
   }catch(error){reportError(error);return nwPlacementReason(error.message,nwGetDiagnostic(error)?.code);}
  }
 };
 if(!workbench.fullControls){
  showControls=nwArrangeEditor(doc,name=>nwPreferenceLabel(editorPreferences.keys[name]),openNative);
  if(desktop)el('nw-file-save-as').addEventListener('click',()=>{
   el('nw-file-panel').hidePopover();el('nw-file').focus();saveNative(true);
  });
  nwSampleGallery(doc,{
   highPassProject,allowPaint,
   begin(){
    if(review||gesture){blocked();return null;}
    return replacement.begin();
   },
   open(request,sample,bytes){
    const failed=error=>fileProblem(error,'Could not open this sample. Try opening its file from the Examples folder.');
    try{
     request.offer('Open '+sample.name,()=>{
      requestPublicOpen(bytes);
      if(sample.startup)passZoom(passView);
     },bytes,failed);
    }catch(error){failed(error);}
   }
  });
  workbench.mountCard(selectionMask,roadWidth,selectionCard);
  const backups=doc.createElement('details'),heading=doc.createElement('summary');
  backups.id='nw-backups';heading.textContent='Map recovery';
  const enable=el('nw-recovery-enable').closest('label');
  enable.lastChild.textContent=desktop?' Automatically checkpoint edits on this device':' Save automatic checkpoints this session';
  consent.closest('label').lastChild.textContent=' Replace my open map with a checkpoint';
  el('nw-recovery-restore').textContent='Restore latest';
  el('nw-recovery-previous').textContent='Restore previous';
  enable.previousElementSibling?.remove();
  backups.append(heading,enable,recoveryPanel,consent.closest('label'),el('nw-recovery-restore'),
   el('nw-recovery-previous'),el('nw-recovery-clear'),recoveryHelp);
  el('nw-settings-panel').append(backups);
  backups.addEventListener('toggle',()=>{if(backups.open&&!recoveryEnabled)syncRecovery()});
  hideCursorTip=nwCursorTooltip(doc,win,canvas,()=>{
   if(plusHit&&!gesture)return 'Click + to add a vertex';
   if(handleHint&&guidesVisible()&&!gesture&&!moveKey)return handleHint;
   if(!hoverId||gesture||review||moveKey||vertexMode()!=='off'||workbench.active()!=='select'||
      roadDraft||landDraft||insertionDraft||stampDraft||weldPick||bridgePick||surveyMode!=='off'||
      imagery?.drawing||collection?.placing||!el('nw-context-menu').hidden)return null;
   const entity=host.view()?.document.project.world.entities.find(e=>e.id===hoverId);
   if(!entity||hoverCount<2)return entity;
   return {...entity,overlapHint:hoverCount+' overlapping · '+nwPreferenceLabel(editorPreferences.keys.cycle)+' to cycle'};
  });
  nwMountAddMenu(doc,kind=>{
   if(vertexMode()!=='off')exitVertexMode();
   if(surveyMode!=='off')surveyReset(true);
   el('nw-frontage-pick').checked=false;
   workbench.clearObject();clearHover();
   el('nw-tool-select').click();
   if(kind==='mountain'){
    if(layers.locked.has('terrainBand'))return warn('Unlock terrain before drawing a mountain.');
    if(layers.solo&&layers.solo!=='terrainBand')return warn('Leave layer isolation to draw a mountain.');
    if(layers.hidden.has('terrainBand'))changeLayer('show','terrainBand');
    startLandDraft('mountain');return;
   }
   if(kind==='forest'){
    if(el('nw-scatter-panel').hidden)el('nw-scatter-toggle').click();
    el('nw-scatter-new').focus();return;
   }
   if(kind==='lake'||kind==='river'){
    waterKind.value=kind;
    startLandDraft(kind==='river'?'river-route':'waterBody');return;
   }
   if(kind==='road'){startAutomaticDrawing(false);return;}
   insertAtContext(kind,{base:host.view(),point:{x:camera.x,y:camera.y}},true);
  },()=>{
   if(!camera||pendingWork()){blocked();return false;}
   return true;
  });
  layersUI=nwMountLayers(doc,canvas,layers,changeLayer);
  displayUI=nwMountDisplay(doc,canvas,layers,displayLighting,queuePaint,changeLayer);
  navigatorUI=nwMountNavigator(doc,win,canvas,{
   camera:()=>camera,plan:()=>layerPlan(host.view().plan),selected:()=>selectedIds.length>0,
   busy:()=>!!gesture||!camera||bridgePick?.dragging,
   set(next){clearHover();camera=next;mapFrames.queue(true);},
   focus:adminFocus,fit:fitCity,reposition:workbench.reposition
  });
 }
 if(opening){
  startupStage(2,'Opening High Pass…');
  await allowPaint();
 }
 requestPublicOpen(Uint8Array.from(atob(highPassProject),c=>c.charCodeAt(0)),'generate');
 starting=false;
 if(desktop){
  files?.timing?.('ready',win.performance.now());
  recoveryEnabled=preference(recoveryChoice)!=='off';
  el('nw-recovery-enable').checked=recoveryEnabled;
  if(resume&&!workbench.fullControls)offerCheckpoint();
  else syncRecovery();
 }
 {
 const original=host.view().document.project.world;
 const panel=doc.createElement('div');
 panel.id='rel10d-tour';
 panel.style.cssText='display:flex;gap:3px;position:fixed;bottom:36px;left:50%;transform:translateX(-50%);background:#fffdf4;padding:5px;border:1px solid #827e6540;box-shadow:0 2px 9px #14202328;border-radius:11px;white-space:nowrap;max-width:96vw;overflow:auto;z-index:3';
 function item(text,title,fn){
  const b=doc.createElement('button');b.type='button';b.textContent=text;b.title=title;
  b.style.cssText='border:none;border-radius:7px;background:#e8eee4;color:#193e38;font:bold 13px system-ui;padding:8px 11px;cursor:pointer';
  b.onclick=()=>{if(gesture||review)return;fn(b)};panel.append(b);return b;
 }
 item('World','Fit the entire map',fitCity);
 item('High Pass','Follow both roads from the village to the ridge',()=>passZoom(passView));
 item('Try switchback','Preview a short, steep climb. Apply to keep it or press Esc to cancel.',()=>{
  const view=host.view();
  if(view?.document.project.world.id!==original.id||roadDraft||landDraft||insertionDraft||stampDraft||weldPick||bridgePick||surveyMode!=='off'||imagery?.drawing||collection?.placing){blocked();return}
  if(vertexMode()!=='off')exitVertexMode();
  const world=view.document.project.world;
  if(world.name!=='High Pass'||!world.entities.some(e=>e.id.endsWith(':569')&&e.kind==='junction')||!world.entities.some(e=>e.id.endsWith(':567')&&e.kind==='junction')){warn('Open High Pass to try this route.');return}
  inspect(null);passZoom({minX:-260,maxX:-192,minY:43,maxY:111});
  if(world.entities.some(e=>e.kind==='junction'&&e.geometry.position.x===-224.5&&e.geometry.position.y===72)){status('The switchback is already on the map.');return}
  const j=n=>({junctionId:'e:f6b0abcd7d2d323c3ab79bdba9dda909:'+n});
  const sample={operation:'road-draw',nodes:[j(569),{x:-245,y:80},{x:-224.5,y:72},{x:-222,y:65},j(567)],width:3.5};
  try{previewEditorRequest(sample);canvas.focus({preventScroll:true});paint()}
  catch(error){reportError(error);paint()}
 });

 item('Driveways','Try a functional building directly below the lowest house west of the road',()=>passZoom({minX:-346,maxX:-252,minY:2,maxY:110}));

 item('Ramp pass','See how the hillside road follows the ground',()=>{
  navigatorUI?.stop();clearHover();
  const {width,height}=dimensions(),prior=camera;
  camera=nwFitCamera({minX:72,maxX:204,minY:54,maxY:150},width,height);
  layoutFitPending=false;paint();navigatorUI?.record(prior,camera);navigatorUI?.update();
 });
 item('West ridge','Inspect contours around the three summits',()=>{
  navigatorUI?.stop();clearHover();
  const {width,height}=dimensions(),prior=camera;
  camera=nwFitCamera({minX:-333,maxX:-57,minY:-269,maxY:99},width,height);
  layoutFitPending=false;paint();navigatorUI?.record(prior,camera);navigatorUI?.update();
 });
 original.entities.filter(e=>e.kind==='settlement').forEach((e,i)=>{
  const p=e.geometry.polygons[0].outer,x=p.map(v=>v.x),y=p.map(v=>v.y);
  item(i?'Hill village':'Valley town','Zoom to this settlement',()=>{
   navigatorUI?.stop();clearHover();
   const {width,height}=dimensions(),pad=i?36:22;
   const prior=camera;
   camera=nwFitCamera({minX:Math.min(...x)-pad,maxX:Math.max(...x)+pad,minY:Math.min(...y)-pad,maxY:Math.max(...y)+pad},width,height);
   layoutFitPending=false;paint();navigatorUI?.record(prior,camera);navigatorUI?.update();
  });
 });
 item('Contours on','Toggle 1 m contours. Bolder lines mark 5 m intervals.',b=>{
  rel10dContours=!rel10dContours;
  if(displayUI)displayUI.sync();
  else b.textContent=rel10dContours?'Contours on':'Contours off';
  paint();
 }).id='nw-tour-contours';
 const readout=doc.createElement('output');
 readout.style.cssText='display:flex;align-items:center;justify-content:center;min-width:114px;padding:0 6px;color:#16443e;font:600 13px system-ui;font-variant-numeric:tabular-nums';
 readout.title='Absolute ground height at the pointer. Move over a cliff edge to see both sides.';
 readout.textContent='Ground —';panel.append(readout);
 function measure(e){
  if(!camera||!rel10dState||panel.style.display==='none')return;
  const {width,height}=dimensions(),p=nwScreenToWorld(local(e),camera,width,height);
  const {model}=rel10dState,s=model.sample(p.x,p.y);
  let text=s?'Ground '+s.height.toFixed(2)+' m':'Ground —';
  if(s){
   let best=3/camera.zoom;
   for(const {a,u,v} of model.edges){
    const t=Math.min(1,Math.max(0,((p.x-a.x)*u+(p.y-a.y)*v)/(u*u+v*v)));
    const x=a.x+t*u,y=a.y+t*v,d=Math.hypot(x-p.x,y-p.y);
    if(d>=best)continue;
    const h=model.sample(x,y);
    if(h?.other!=null){
     best=d;text=Math.min(h.height,h.other).toFixed(1)+' ↔ '+Math.max(h.height,h.other).toFixed(1)+' m';
    }
   }
  }
  const roadZ=rel10dState.drape?.at(p);
  if(Number.isFinite(roadZ))text='Road '+roadZ.toFixed(2)+' m';
  if(readout.textContent!==text)readout.textContent=text;
 }
 canvas.addEventListener('pointermove',measure);
 canvas.addEventListener('pointerleave',()=>{readout.textContent='Ground —'});
 doc.body.append(panel);
 if(openingFit){
  navigatorUI?.record(openingFit,camera);navigatorUI?.update();
  openingFit=null;
 }else if(original.name==='High Pass')passZoom(passView);
 const identity=el('nw-identity');
 const tourLabel=doc.createElement('label'),tour=doc.createElement('input');
 tour.type='checkbox';tour.autocomplete='off';tour.id='nw-show-tour';tour.setAttribute('aria-controls',panel.id);
 tourLabel.append(tour,'Show High Pass tour');
 tourLabel.title='Show the sample map shortcuts, contour controls and elevation readout';
 if(!workbench.fullControls)el('nw-settings-panel').append(tourLabel);
 function showTour(){
  const active=identity.textContent===original.id;
  tourLabel.style.display=active?'flex':'none';
  panel.style.display=active&&tour.checked?'flex':'none';
 }
 tour.addEventListener('change',showTour);
 new MutationObserver(showTour).observe(identity,{childList:true,subtree:true});
 showTour();
 }
 if(opening){
  win.removeEventListener('error',startupFailed);
  win.removeEventListener('unhandledrejection',startupFailed);
  startupStage(3,'Preparing the first view…');
  // The whole-map fallback and detailed first view have been painted.
  // Reveal as soon as the first padded navigation image is reusable.
  const watch=new win.MutationObserver(check);
  let timeout;
  function reveal(){
   watch.disconnect();
   win.clearTimeout(timeout);
   win.removeEventListener('keydown',blockStartupKeys,true);
   opening.remove();
  }
  function check(){
   const {rwBase,rwPrimed}=canvas.dataset;
   if(!rwBase||rwPrimed==='true')reveal();
  }
  watch.observe(canvas,{attributes:true,attributeFilter:['data-rw-primed','data-rw-base']});
  // Hidden tabs may suspend frame callbacks. A lost preview context
  // or suspended callback must not strand the user on startup.
  timeout=win.setTimeout(reveal,2500);
  check();
}

}
