// picking · hover · nwMountPreview
import {
  bridgePick, bridgeWidgetLayout, camera, canvas, cardDraft, collection, diagnosticError, dimensions,
  edgePlus, editorPreferences, el, gesture, guidesVisible, halo, handleHint, hidePlus, host, hoverCount,
  hoverFrame, hoverId, hoverPoint, imagery, insertionDraft, landDraft, layoutFitPending, mapFrames,
  markHandle, moveKey, navigatorUI, paint, renderMap, review, roadDraft, roadSizing, selectedIds,
  selectionHits, showPlus, stampDraft, stillArt, surveyMode, vertexBase, vertexGuide, vertexMode,
  visibleAreaHandles, weldPick, workbench, yardUI,
} from "mappo:context";
import {
  nwHandleCursor, nwPickAreaHandle, nwPickBridgeHandle, nwPreferenceLabel, nwVertexPick, nwWorldToScreen,
} from "mappo:native";

export function paintFeedback(){
  if(!stillArt||gesture||review||cardDraft||roadSizing||diagnosticError||
     roadDraft||landDraft||insertionDraft||stampDraft||layoutFitPending||
     bridgePick||weldPick||imagery?.drawing||collection?.placing||yardUI.hasDraft()||
     surveyMode!=='off'||vertexMode()!=='off'||workbench.active()!=='select'||
     mapFrames.pending()||navigatorUI?.inMotion||workbench.fullControls)return paint();
  renderMap(false,false,false,true);
 }

export function updateHover(repaint){
   hoverFrame=null;if(gesture||!hoverPoint)return;
   hidePlus();handleHint=null;hoverCount=0;halo.hidden=true;
   const previous=hoverId;let hits=[];
   if(guidesVisible()&&!moveKey&&camera&&host.view()){
    const bridgeHandle=nwPickBridgeHandle(bridgeWidgetLayout(),hoverPoint);if(bridgeHandle){
     hoverId=null;markHandle(bridgeHandle,22);
     el('nw-hover').textContent=bridgeHandle.kind==='width'?'Bridge width · drag sideways · release to Review':(bridgeHandle.internal?'Section '+(bridgeHandle.intervalIndex+1)+' '+bridgeHandle.kind+' · shorten to separate bridge sections · release to Review':'Bridge '+bridgeHandle.kind+' · drag along its road or path · release to Review');handleHint=el('nw-hover').textContent;canvas.style.cursor='grab';
     if(repaint&&previous&&!selectedIds.includes(previous))paintFeedback();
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
     if(repaint&&previous&&!selectedIds.includes(previous))paintFeedback();
     return;
    }
   }
   if(!workbench.fullControls&&vertexMode()==='points'&&vertexGuide&&vertexBase===host.view()&&!review&&!moveKey&&camera){
    const {width,height}=dimensions(),point=nwVertexPick(vertexGuide,'points',hoverPoint,camera,width,height);
    if(point){
     hoverId=null;markHandle(nwWorldToScreen(point.point,camera,width,height),19);
     canvas.style.cursor='grab';
     if(repaint&&previous&&!selectedIds.includes(previous))paintFeedback();
     return;
    }
   }
   const add=edgePlus(hoverPoint);
   if(add){
    hoverId=null;showPlus(add);
    if(repaint&&previous&&!selectedIds.includes(previous))paintFeedback();
    return;
   }
   try{hits=selectionHits(hoverPoint);}catch{ /* A bounded inspection refusal is not an edit failure. */ }
   hoverCount=hits.length;hoverId=hits[0]?.id||null;
   el('nw-hover').textContent=hits.length?'Hover: '+hits[0].kind+(hits.length>1?' · '+hits.length+' overlapping · '+nwPreferenceLabel(editorPreferences.keys.cycle)+' to cycle':''):'';
   canvas.style.cursor=hoverId?'pointer':'crosshair';
   if(repaint&&previous!==hoverId&&(previous&&!selectedIds.includes(previous)||hoverId&&!selectedIds.includes(hoverId)))paintFeedback();
 }
