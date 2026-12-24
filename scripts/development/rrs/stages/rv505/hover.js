 // A pure hover update has no new inspector, history, draft or tool state.
 // Keep all map-space elements live, including signs and road profiles.
 function paintFeedback(){
  if(!stillArt||gesture||review||cardDraft||roadSizing||diagnosticError||
     roadDraft||landDraft||insertionDraft||stampDraft||layoutFitPending||
     bridgePick||weldPick||imagery?.drawing||collection?.placing||yardUI.hasDraft()||
     surveyMode!=='off'||vertexMode()!=='off'||workbench.active()!=='select'||
     mapFrames.pending()||navigatorUI?.inMotion||workbench.fullControls)return paint();
  renderMap(false,false,false,true);
 }
