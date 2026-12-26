// editor · tooltip · nwMountPreview
import {
  bridgePick, canvas, collection, decorations, doc, editorPreferences, el, gesture, guidesVisible,
  handleHint, hideCursorTip, host, hoverCount, hoverId, imagery, insertionDraft, landDraft, moveKey,
  plusHit, review, roadDraft, stampDraft, surveyMode, vertexMode, weldPick, win, workbench,
} from "mappo:context";
import {
  nwCursorTooltip, nwPreferenceLabel,
} from "mappo:native";

hideCursorTip=nwCursorTooltip(doc,win,canvas,()=>{
   if(decorations.active())return null;
   if(plusHit&&!gesture)return 'Click + to add a vertex';
   if(handleHint&&guidesVisible()&&!gesture&&!moveKey)return handleHint;
   if(!hoverId||gesture||review||moveKey||vertexMode()!=='off'||workbench.active()!=='select'||
      roadDraft||landDraft||insertionDraft||stampDraft||weldPick||bridgePick||surveyMode!=='off'||
      imagery?.drawing||collection?.placing||!el('nw-context-menu').hidden)return null;
   const entity=host.view()?.document.project.world.entities.find(e=>e.id===hoverId);
   if(!entity||hoverCount<2)return entity;
   return {...entity,overlapHint:hoverCount+' overlapping · '+nwPreferenceLabel(editorPreferences.keys.cycle)+' to cycle'};
  });
