// render · map · nwMountPreview
import {
  bridgePick, cardDraft, collection, diagnosticError, doc, dropCameraLayer, el, gesture, host,
  imagery, inkShown, insertionDraft, inspectorRoots, integration, landDraft, layerShown, layoutFitPending,
  navigationUI, paintScene, panInk, presentedConnectivity, presenting, review, roadDraft, roadNotice,
  roadSizing, selectedId, selectedIds, stampDraft, surveyMode, syncWaterControls, terrainInfo,
  vertexMode, weldPick, workbench,
} from "mappo:context";
import {
  nwEditorConnectivityText,
} from "../../elevation/editor/terrain-gestures.js";
import {
  nwRoadReviewMessage,
} from "mappo:native";

export function renderMap(navigating,queued=false,restoring=false,feedback=false){
  const cameraOnly=navigating&&!restoring&&!doc.hidden&&
   (!gesture||gesture.cameraPan)&&!review&&!diagnosticError&&!selectedId&&!selectedIds.length&&
   !inspectorRoots.length&&!roadDraft&&!landDraft&&!insertionDraft&&!stampDraft&&
   !cardDraft&&!roadSizing&&!bridgePick&&!weldPick&&!imagery?.drawing&&!collection?.placing&&
   surveyMode==='off'&&vertexMode()==='off'&&!layoutFitPending&&
   el('nw-adaptive-navigation').checked&&el('nw-display-mode').value==='artistic';
  const prior=navigationUI;
  navigationUI=null;
  const state=cameraOnly?{view:host.view(),gesture,tool:workbench.active(),expanded:doc.body.classList.contains('nw-show-all')}:null;
  const repeat=feedback||!!(state&&prior&&state.view===prior.view&&state.gesture===prior.gesture&&
   state.tool===prior.tool&&state.expanded===prior.expanded);
  layerShown=false;inkShown=false;
  if(!repeat){syncWaterControls();terrainInfo?.sync(review);}
  try{if(presentedConnectivity!==review){
   const notice=nwRoadReviewMessage(review?.roadContact);
   roadNotice.textContent=notice;roadNotice.hidden=!notice;
   const panel=el('nw-connectivity-review'),message=nwEditorConnectivityText(review);
   panel.textContent=workbench.fullControls?message:message.replace(/^Strict connectivity preservation/,'Keep buildings connected').replace(/ retired/g,' removed');panel.hidden=!message;panel.dataset.loss=String(!!review?.connectivity?.authorizedLossIds?.length);presentedConnectivity=review;}const pending=paintScene(navigating,queued,restoring,repeat);
   if(pending)navigationUI=state;
   return pending;}catch(error){if(presenting)throw error;integration.reportFault(error,{stage:'render'});}finally{if(!layerShown)dropCameraLayer();if(!inkShown&&panInk){panInk.box.remove();panInk=null;}}
 }
