// selection · review · nwMountPreview
import {
  adminCloseMenu, bridgePick, cardDraft, clearDiagnostic, clearHover, collection, dropGesture,
  el, host, imagery, insertionDraft, landDraft, nudge, placement, review, roadContextPoint, roadDraft,
  roadSizing, stampDraft, surveyMode, surveyReset, weldPick,
} from "mappo:context";

export function clearReview(){placement.clear();roadSizing=null;cardDraft=null;if(imagery?.drawing)imagery.cancelDrawing();if(collection?.placing)collection.cancelPlacement();bridgePick=null;stampDraft=null;insertionDraft=null;el('nw-insert-panel').hidden=true;landDraft=null;roadDraft=null;roadContextPoint=null;weldPick=null;adminCloseMenu();if(surveyMode!=='off')surveyReset(true);clearDiagnostic();clearHover();dropGesture();host.cancelMove();review=null;nudge=null;el('nw-apply').disabled=true;el('nw-effects').textContent='';el('nw-preview-label').textContent='Accepted city';}
